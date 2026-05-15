import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { DEFAULT_ADMIN_USER } from "@/constants/seed";
import { User, UserRole } from "@/types";
import { ensureStorageVersion, STORAGE_KEYS } from "@/utils/storage";

function genId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeUser(user: User): User {
  return {
    ...user,
    firstName: user.firstName.trim(),
    lastName: user.lastName.trim(),
    email: user.email.trim().toLowerCase(),
    jobTitle: user.jobTitle.trim(),
    isActive: user.isActive ?? true,
  };
}

function buildDisplayName(user?: Pick<User, "firstName" | "lastName"> | null) {
  if (!user) {
    return "Agent";
  }

  return `${user.lastName} ${user.firstName}`.trim();
}

type CreateUserPayload = {
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
  password: string;
  role: UserRole;
};

type UpdateProfilePayload = {
  firstName: string;
  lastName: string;
  jobTitle: string;
  currentPassword?: string;
  newPassword?: string;
};

interface AuthContextType {
  user: User | null;
  allUsers: User[];
  loading: boolean;
  login: (identifier: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  createUser: (payload: CreateUserPayload) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (
    payload: UpdateProfilePayload,
  ) => Promise<{ success: boolean; error?: string }>;
  deleteUser: (id: string) => Promise<void>;
  getUserById: (id: string) => User | undefined;
  getDisplayName: (target?: User | null) => string;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initialize = async () => {
      await ensureStorageVersion();

      const [storedUsers, storedSession] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.users),
        AsyncStorage.getItem(STORAGE_KEYS.session),
      ]);

      let users = storedUsers
        ? (JSON.parse(storedUsers) as User[]).map(normalizeUser)
        : [normalizeUser(DEFAULT_ADMIN_USER)];

      if (!users.some((candidate) => candidate.id === DEFAULT_ADMIN_USER.id)) {
        users = [normalizeUser(DEFAULT_ADMIN_USER), ...users];
      }

      await AsyncStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
      setAllUsers(users);

      if (storedSession) {
        const currentUser = users.find(
          (candidate) => candidate.id === storedSession && candidate.isActive,
        );
        if (currentUser) {
          setUser(currentUser);
        }
      }

      setLoading(false);
    };

    void initialize();
  }, []);

  const saveUsers = useCallback(async (users: User[]) => {
    const normalized = users.map(normalizeUser);
    setAllUsers(normalized);
    await AsyncStorage.setItem(STORAGE_KEYS.users, JSON.stringify(normalized));
    return normalized;
  }, []);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const normalizedIdentifier = identifier.trim().toLowerCase();
      const found = allUsers.find((candidate) => {
        const email = candidate.email.toLowerCase();
        const localPart = email.split("@")[0];
        return (
          candidate.isActive &&
          candidate.password === password &&
          (email === normalizedIdentifier || localPart === normalizedIdentifier)
        );
      });

      if (!found) {
        return false;
      }

      await AsyncStorage.setItem(STORAGE_KEYS.session, found.id);
      setUser(found);
      return true;
    },
    [allUsers],
  );

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEYS.session);
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload) => {
      if (!user) {
        return { success: false, error: "Utilisateur non connecte." };
      }

      const firstName = payload.firstName.trim();
      const lastName = payload.lastName.trim();
      const jobTitle = payload.jobTitle.trim();

      if (!firstName || !lastName || jobTitle.length < 2) {
        return { success: false, error: "Nom, prenom et fonction sont obligatoires." };
      }

      if (payload.newPassword) {
        if (payload.currentPassword !== user.password) {
          return { success: false, error: "Mot de passe actuel incorrect." };
        }
        if (payload.newPassword.length < 6) {
          return {
            success: false,
            error: "Le nouveau mot de passe doit contenir au moins 6 caracteres.",
          };
        }
      }

      const updatedUser = normalizeUser({
        ...user,
        firstName,
        lastName,
        jobTitle,
        password: payload.newPassword || user.password,
      });

      const users = await saveUsers(
        allUsers.map((candidate) =>
          candidate.id === user.id ? updatedUser : candidate,
        ),
      );

      setUser(updatedUser);
      await AsyncStorage.setItem(STORAGE_KEYS.session, updatedUser.id);

      return { success: true };
    },
    [allUsers, saveUsers, user],
  );

  const createUser = useCallback(
    async (payload: CreateUserPayload) => {
      if (!user || user.role !== "ADMIN") {
        return { success: false, error: "Acces reserve a l'administrateur." };
      }

      const email = payload.email.trim().toLowerCase();
      if (!email.includes("@")) {
        return { success: false, error: "Adresse email invalide." };
      }

      if (allUsers.some((candidate) => candidate.email.toLowerCase() === email)) {
        return { success: false, error: "Cet email est deja utilise." };
      }

      if (payload.password.trim().length < 6) {
        return {
          success: false,
          error: "Le mot de passe doit contenir au moins 6 caracteres.",
        };
      }

      const firstName = payload.firstName.trim();
      const lastName = payload.lastName.trim();
      const jobTitle = payload.jobTitle.trim();

      if (!firstName || !lastName || jobTitle.length < 2) {
        return { success: false, error: "Nom, prenom et fonction sont obligatoires." };
      }

      const nextUser = normalizeUser({
        id: genId(),
        firstName,
        lastName,
        email,
        password: payload.password,
        jobTitle,
        role: payload.role,
        isActive: true,
        createdAt: new Date().toISOString(),
        createdBy: user.id,
      });

      await saveUsers([...allUsers, nextUser]);
      return { success: true };
    },
    [allUsers, saveUsers, user],
  );

  const deleteUser = useCallback(
    async (id: string) => {
      if (!user || user.role !== "ADMIN") {
        return;
      }

      if (id === DEFAULT_ADMIN_USER.id || id === user.id) {
        return;
      }

      await saveUsers(allUsers.filter((candidate) => candidate.id !== id));
    },
    [allUsers, saveUsers, user],
  );

  const getUserById = useCallback(
    (id: string) => allUsers.find((candidate) => candidate.id === id),
    [allUsers],
  );

  const getDisplayName = useCallback((target?: User | null) => buildDisplayName(target), []);

  const value = useMemo(
    () => ({
      user,
      allUsers,
      loading,
      login,
      logout,
      createUser,
      updateProfile,
      deleteUser,
      getUserById,
      getDisplayName,
    }),
    [
      allUsers,
      createUser,
      deleteUser,
      getDisplayName,
      getUserById,
      loading,
      login,
      logout,
      updateProfile,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
