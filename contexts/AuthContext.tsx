import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User, UserRole } from '@/types';

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

export function userFullName(u: User): string {
  return `${u.firstName} ${u.lastName}`.trim();
}

const SEED_ADMIN: User = {
  id: 'crfc-admin-001',
  firstName: 'Administrateur',
  lastName: 'CRFC',
  email: 'admin@crfc.cm',
  jobTitle: 'Administrateur Système',
  password: 'shazam!2023',
  role: 'ADMIN',
  isActive: true,
  createdAt: '2024-01-01T00:00:00.000Z',
};

const STORAGE_USERS = 'CRFC_USERS_V2';
const STORAGE_SESSION = 'CRFC_SESSION_V2';
const STORAGE_FIRST_LAUNCH = 'CRFC_FIRST_LAUNCH_V2';

interface AuthContextType {
  user: User | null;
  allUsers: User[];
  loading: boolean;
  isFirstLaunch: boolean;
  login: (loginId: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  register: (data: {
    firstName: string;
    lastName: string;
    email: string;
    jobTitle: string;
    password: string;
  }) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: {
    firstName?: string;
    lastName?: string;
    jobTitle?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  createUser: (data: {
    firstName: string;
    lastName: string;
    email: string;
    jobTitle: string;
    password: string;
    role: UserRole;
  }) => Promise<{ success: boolean; error?: string }>;
  deleteUser: (id: string) => Promise<void>;
  toggleUserActive: (id: string) => Promise<void>;
  getUserById: (id: string) => User | undefined;
  userFullName: typeof userFullName;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFirstLaunch, setIsFirstLaunch] = useState(false);

  useEffect(() => {
    const init = async () => {
      const [rawUsers, sessionRaw, firstLaunchRaw] = await Promise.all([
        AsyncStorage.getItem(STORAGE_USERS),
        AsyncStorage.getItem(STORAGE_SESSION),
        AsyncStorage.getItem(STORAGE_FIRST_LAUNCH),
      ]);
      let users: User[] = rawUsers ? JSON.parse(rawUsers) : [];
      if (!users.some((u) => u.id === SEED_ADMIN.id)) {
        users = [SEED_ADMIN, ...users];
        await AsyncStorage.setItem(STORAGE_USERS, JSON.stringify(users));
      }
      setAllUsers(users);
      if (!firstLaunchRaw) {
        setIsFirstLaunch(true);
        await AsyncStorage.setItem(STORAGE_FIRST_LAUNCH, 'done');
      }
      if (sessionRaw) {
        const found = users.find((u) => u.id === sessionRaw && u.isActive);
        if (found) setUser(found);
      }
      setLoading(false);
    };
    init();
  }, []);

  const saveUsers = useCallback(async (users: User[]) => {
    setAllUsers(users);
    await AsyncStorage.setItem(STORAGE_USERS, JSON.stringify(users));
  }, []);

  const login = useCallback(async (loginId: string, password: string): Promise<boolean> => {
    const id = loginId.trim().toLowerCase();
    const found = allUsers.find((u) => {
      const emailLower = u.email.toLowerCase();
      const shortLogin = emailLower.split('@')[0];
      return (emailLower === id || shortLogin === id) && u.password === password && u.isActive;
    });
    if (found) {
      await AsyncStorage.setItem(STORAGE_SESSION, found.id);
      setUser(found);
      return true;
    }
    return false;
  }, [allUsers]);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_SESSION);
    setUser(null);
  }, []);

  const register = useCallback(async (data: {
    firstName: string; lastName: string; email: string; jobTitle: string; password: string;
  }): Promise<{ success: boolean; error?: string }> => {
    const email = data.email.trim().toLowerCase();
    if (!email.includes('@') || email.length < 5) return { success: false, error: 'Email invalide.' };
    if (data.password.length < 6) return { success: false, error: 'Mot de passe trop court (6 caractères min).' };
    if (!data.firstName.trim() || !data.lastName.trim() || !data.jobTitle.trim())
      return { success: false, error: 'Tous les champs sont obligatoires.' };
    if (allUsers.some((u) => u.email.toLowerCase() === email))
      return { success: false, error: 'Cet email est déjà utilisé.' };
    const newUser: User = {
      id: genId(),
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email,
      jobTitle: data.jobTitle.trim(),
      password: data.password,
      role: 'AGENT',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    await saveUsers([...allUsers, newUser]);
    return { success: true };
  }, [allUsers, saveUsers]);

  const updateProfile = useCallback(async (updates: {
    firstName?: string; lastName?: string; jobTitle?: string; currentPassword?: string; newPassword?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'Non connecté.' };
    if (updates.newPassword) {
      if (updates.currentPassword !== user.password) return { success: false, error: 'Mot de passe actuel incorrect.' };
      if (updates.newPassword.length < 6) return { success: false, error: 'Nouveau mot de passe trop court.' };
    }
    const updated: User = {
      ...user,
      firstName: updates.firstName?.trim() || user.firstName,
      lastName: updates.lastName?.trim() || user.lastName,
      jobTitle: updates.jobTitle?.trim() || user.jobTitle,
      password: updates.newPassword || user.password,
    };
    const newUsers = allUsers.map((u) => u.id === user.id ? updated : u);
    await saveUsers(newUsers);
    setUser(updated);
    return { success: true };
  }, [user, allUsers, saveUsers]);

  const createUser = useCallback(async (data: {
    firstName: string; lastName: string; email: string; jobTitle: string; password: string; role: UserRole;
  }): Promise<{ success: boolean; error?: string }> => {
    if (!user || user.role !== 'ADMIN') return { success: false, error: 'Accès refusé.' };
    const email = data.email.trim().toLowerCase();
    if (!email.includes('@') || email.length < 5) return { success: false, error: 'Email invalide.' };
    if (data.password.length < 6) return { success: false, error: 'Mot de passe trop court.' };
    if (!data.firstName.trim() || !data.lastName.trim() || !data.jobTitle.trim())
      return { success: false, error: 'Tous les champs sont obligatoires.' };
    if (allUsers.some((u) => u.email.toLowerCase() === email))
      return { success: false, error: 'Cet email est déjà utilisé.' };
    const newUser: User = {
      id: genId(),
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email,
      jobTitle: data.jobTitle.trim(),
      password: data.password,
      role: data.role,
      isActive: true,
      createdAt: new Date().toISOString(),
      createdBy: user.id,
    };
    await saveUsers([...allUsers, newUser]);
    return { success: true };
  }, [user, allUsers, saveUsers]);

  const deleteUser = useCallback(async (id: string) => {
    if (!user || user.role !== 'ADMIN') return;
    if (id === SEED_ADMIN.id || id === user.id) return;
    await saveUsers(allUsers.filter((u) => u.id !== id));
  }, [user, allUsers, saveUsers]);

  const toggleUserActive = useCallback(async (id: string) => {
    if (!user || user.role !== 'ADMIN') return;
    if (id === SEED_ADMIN.id || id === user.id) return;
    await saveUsers(allUsers.map((u) => u.id === id ? { ...u, isActive: !u.isActive } : u));
  }, [user, allUsers, saveUsers]);

  const getUserById = useCallback((id: string) => allUsers.find((u) => u.id === id), [allUsers]);

  return (
    <AuthContext.Provider value={{
      user, allUsers, loading, isFirstLaunch,
      login, logout, register, updateProfile,
      createUser, deleteUser, toggleUserActive, getUserById,
      userFullName,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
