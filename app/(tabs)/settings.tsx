import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth, userFullName } from '@/contexts/AuthContext';
import { useColors } from '@/hooks/useColors';
import { UserRole } from '@/types';

type ActiveModal = 'editProfile' | 'changePassword' | 'createUser' | null;

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, allUsers, logout, updateProfile, createUser, deleteUser, toggleUserActive } = useAuth();
  const router = useRouter();

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editJobTitle, setEditJobTitle] = useState('');

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');

  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newUserPwd, setNewUserPwd] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('AGENT');

  const [modalError, setModalError] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  const isAdmin = user?.role === 'ADMIN';
  const otherUsers = allUsers.filter((u) => u.id !== user?.id);

  const openModal = (type: ActiveModal) => {
    setModalError('');
    if (type === 'editProfile') {
      setEditFirstName(user?.firstName ?? '');
      setEditLastName(user?.lastName ?? '');
      setEditJobTitle(user?.jobTitle ?? '');
    }
    if (type === 'changePassword') {
      setCurrentPwd(''); setNewPwd(''); setConfirmPwd('');
    }
    if (type === 'createUser') {
      setNewFirstName(''); setNewLastName(''); setNewEmail('');
      setNewJobTitle(''); setNewUserPwd(''); setNewUserRole('AGENT');
    }
    setActiveModal(type);
  };

  const handleSaveProfile = async () => {
    setModalError('');
    if (!editFirstName.trim() || !editLastName.trim() || !editJobTitle.trim()) {
      setModalError('Tous les champs sont obligatoires.');
      return;
    }
    setModalLoading(true);
    const result = await updateProfile({ firstName: editFirstName, lastName: editLastName, jobTitle: editJobTitle });
    setModalLoading(false);
    if (result.success) { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); setActiveModal(null); }
    else setModalError(result.error ?? 'Erreur');
  };

  const handleSavePassword = async () => {
    setModalError('');
    if (!currentPwd || !newPwd || !confirmPwd) { setModalError('Tous les champs sont requis.'); return; }
    if (newPwd !== confirmPwd) { setModalError('Les nouveaux mots de passe ne correspondent pas.'); return; }
    setModalLoading(true);
    const result = await updateProfile({ currentPassword: currentPwd, newPassword: newPwd });
    setModalLoading(false);
    if (result.success) { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); setActiveModal(null); }
    else setModalError(result.error ?? 'Erreur');
  };

  const handleCreateUser = async () => {
    setModalError('');
    setModalLoading(true);
    const result = await createUser({ firstName: newFirstName, lastName: newLastName, email: newEmail, jobTitle: newJobTitle, password: newUserPwd, role: newUserRole });
    setModalLoading(false);
    if (result.success) { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); setActiveModal(null); }
    else setModalError(result.error ?? 'Erreur');
  };

  const handleDeleteUser = (id: string, name: string) => {
    Alert.alert('Supprimer', `Supprimer l'utilisateur "${name}" ?`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { await deleteUser(id); await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } },
    ]);
  };

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnecter', onPress: async () => { await logout(); router.replace('/login'); } },
    ]);
  };

  const roleColor = (role: UserRole) => role === 'ADMIN' ? colors.primary : colors.brand;
  const fullName = user ? userFullName(user) : '?';

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: topPad + 12 }]}>
        <Text style={[styles.title, { color: '#fff', fontFamily: 'Inter_700Bold' }]}>Réglages</Text>
        <Text style={[styles.subtitle, { color: 'rgba(255,255,255,0.6)', fontFamily: 'Inter_400Regular' }]}>Compte et préférences</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 96 }]} showsVerticalScrollIndicator={false}>
        <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary + '15' }]}>
            <Text style={[styles.avatarText, { color: colors.primary, fontFamily: 'Inter_700Bold' }]}>
              {fullName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.displayName, { color: colors.text, fontFamily: 'Inter_700Bold' }]}>{fullName}</Text>
            <Text style={[styles.userEmail, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{user?.email}</Text>
            {user?.jobTitle && (
              <Text style={[styles.userJobTitle, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{user.jobTitle}</Text>
            )}
          </View>
          <View style={[styles.roleBadge, { backgroundColor: roleColor(user?.role ?? 'AGENT') + '20', borderColor: roleColor(user?.role ?? 'AGENT') + '40' }]}>
            <Text style={[styles.roleText, { color: roleColor(user?.role ?? 'AGENT'), fontFamily: 'Inter_600SemiBold' }]}>
              {user?.role === 'ADMIN' ? 'Admin' : 'Agent'}
            </Text>
          </View>
        </View>

        <SectionHeader title="Mon profil" colors={colors} />
        <SettingsGroup colors={colors}>
          <SettingsRow icon="edit-2" label="Modifier le profil" onPress={() => openModal('editProfile')} colors={colors} />
          <SettingsRow icon="lock" label="Changer le mot de passe" onPress={() => openModal('changePassword')} colors={colors} last />
        </SettingsGroup>

        {isAdmin && (
          <>
            <SectionHeader title="Gestion des utilisateurs" colors={colors} />
            <SettingsGroup colors={colors}>
              <TouchableOpacity
                style={[styles.addUserRow, { borderColor: colors.brand }]}
                onPress={() => openModal('createUser')} activeOpacity={0.8}
              >
                <View style={[styles.addUserIcon, { backgroundColor: colors.brand + '15' }]}>
                  <Feather name="user-plus" size={16} color={colors.brand} />
                </View>
                <Text style={[styles.addUserText, { color: colors.brand, fontFamily: 'Inter_600SemiBold' }]}>Nouvel utilisateur</Text>
              </TouchableOpacity>
            </SettingsGroup>

            {otherUsers.length > 0 && (
              <View style={[styles.usersList, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {otherUsers.map((u, i) => (
                  <View key={u.id} style={[styles.userRow, { borderBottomColor: colors.border }, i === otherUsers.length - 1 && { borderBottomWidth: 0 }]}>
                    <View style={[styles.userAvatar, { backgroundColor: roleColor(u.role) + '15' }]}>
                      <Text style={[styles.userAvatarText, { color: roleColor(u.role), fontFamily: 'Inter_700Bold' }]}>
                        {userFullName(u).charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.userInfo}>
                      <Text style={[styles.userName, { color: u.isActive ? colors.text : colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>
                        {userFullName(u)} {!u.isActive && '(inactif)'}
                      </Text>
                      <Text style={[styles.userSub, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
                        {u.email} · {u.role === 'ADMIN' ? 'Admin' : 'Agent'}
                      </Text>
                      {u.jobTitle ? <Text style={[styles.userSub, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{u.jobTitle}</Text> : null}
                    </View>
                    {u.id !== 'crfc-admin-001' && (
                      <View style={styles.userActions}>
                        <TouchableOpacity onPress={() => toggleUserActive(u.id)} hitSlop={8}>
                          <Feather name={u.isActive ? 'toggle-right' : 'toggle-left'} size={20} color={u.isActive ? colors.success : colors.mutedForeground} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => handleDeleteUser(u.id, userFullName(u))} hitSlop={8}>
                          <Feather name="trash-2" size={16} color={colors.destructive} />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        <SectionHeader title="Session" colors={colors} />
        <SettingsGroup colors={colors}>
          <TouchableOpacity style={styles.logoutRow} onPress={handleLogout} activeOpacity={0.8}>
            <View style={[styles.logoutIcon, { backgroundColor: colors.destructive + '15' }]}>
              <Feather name="log-out" size={16} color={colors.destructive} />
            </View>
            <Text style={[styles.logoutText, { color: colors.destructive, fontFamily: 'Inter_600SemiBold' }]}>Se déconnecter</Text>
          </TouchableOpacity>
        </SettingsGroup>

        <SectionHeader title="Developpeur" colors={colors} />
        <SettingsGroup colors={colors}>
          <View style={styles.devBlock}>
            <DevRow label="Nom developpeur" value="A. A. Djafar" colors={colors} />
            <DevRow label="Role" value="Cadre Informaticien au CRFC" colors={colors} />
            <DevRow label="Mail" value="djafar@crfc.cm" colors={colors} last />
          </View>
        </SettingsGroup>
      </ScrollView>

      {activeModal !== null && (
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text, fontFamily: 'Inter_700Bold' }]}>
                {activeModal === 'editProfile' && 'Modifier le profil'}
                {activeModal === 'changePassword' && 'Changer le mot de passe'}
                {activeModal === 'createUser' && 'Nouvel utilisateur'}
              </Text>
              <TouchableOpacity onPress={() => setActiveModal(null)} hitSlop={8}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} contentContainerStyle={styles.modalBodyContent} keyboardShouldPersistTaps="handled">
              {activeModal === 'editProfile' && (
                <>
                  <MField label="Prénom" colors={colors}>
                    <MInput value={editFirstName} onChange={setEditFirstName} placeholder="Prénom" colors={colors} />
                  </MField>
                  <MField label="Nom" colors={colors}>
                    <MInput value={editLastName} onChange={setEditLastName} placeholder="Nom" colors={colors} />
                  </MField>
                  <MField label="Fonction" colors={colors}>
                    <MInput value={editJobTitle} onChange={setEditJobTitle} placeholder="Votre fonction" colors={colors} />
                  </MField>
                  <MError error={modalError} colors={colors} />
                  <MBtn label="Enregistrer" onPress={handleSaveProfile} loading={modalLoading} color={colors.primary} colors={colors} />
                </>
              )}

              {activeModal === 'changePassword' && (
                <>
                  <MField label="Mot de passe actuel" colors={colors}>
                    <MInput value={currentPwd} onChange={setCurrentPwd} placeholder="Mot de passe actuel" secure colors={colors} />
                  </MField>
                  <MField label="Nouveau mot de passe" colors={colors}>
                    <MInput value={newPwd} onChange={setNewPwd} placeholder="Minimum 6 caractères" secure colors={colors} />
                  </MField>
                  <MField label="Confirmer" colors={colors}>
                    <MInput value={confirmPwd} onChange={setConfirmPwd} placeholder="Répéter le nouveau mot de passe" secure colors={colors} />
                  </MField>
                  <MError error={modalError} colors={colors} />
                  <MBtn label="Modifier le mot de passe" onPress={handleSavePassword} loading={modalLoading} color={colors.primary} colors={colors} />
                </>
              )}

              {activeModal === 'createUser' && (
                <>
                  <MField label="Prénom" colors={colors}>
                    <MInput value={newFirstName} onChange={setNewFirstName} placeholder="Prénom" colors={colors} />
                  </MField>
                  <MField label="Nom" colors={colors}>
                    <MInput value={newLastName} onChange={setNewLastName} placeholder="Nom" colors={colors} />
                  </MField>
                  <MField label="Email" colors={colors}>
                    <MInput value={newEmail} onChange={setNewEmail} placeholder="email@crfc.cm" autoCapitalize="none" colors={colors} />
                  </MField>
                  <MField label="Fonction" colors={colors}>
                    <MInput value={newJobTitle} onChange={setNewJobTitle} placeholder="Fonction dans l'organisation" colors={colors} />
                  </MField>
                  <MField label="Mot de passe" colors={colors}>
                    <MInput value={newUserPwd} onChange={setNewUserPwd} placeholder="Minimum 6 caractères" secure colors={colors} />
                  </MField>
                  <View style={{ marginBottom: 14 }}>
                    <Text style={[{ color: colors.mutedForeground, fontFamily: 'Inter_500Medium', fontSize: 13, marginBottom: 8 }]}>Rôle</Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      {(['AGENT', 'ADMIN'] as UserRole[]).map((r) => (
                        <TouchableOpacity key={r}
                          style={[styles.roleChip, {
                            backgroundColor: newUserRole === r ? roleColor(r) + '20' : colors.muted,
                            borderColor: newUserRole === r ? roleColor(r) : colors.border,
                            borderWidth: 1.5,
                          }]}
                          onPress={() => setNewUserRole(r)} activeOpacity={0.7}
                        >
                          <Text style={[styles.roleChipText, { color: newUserRole === r ? roleColor(r) : colors.mutedForeground, fontFamily: 'Inter_600SemiBold' }]}>
                            {r === 'ADMIN' ? 'Administrateur' : 'Agent'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                  <MError error={modalError} colors={colors} />
                  <MBtn label="Créer l'utilisateur" onPress={handleCreateUser} loading={modalLoading} color={colors.brand} colors={colors} />
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

function SectionHeader({ title, colors }: { title: string; colors: any }) {
  return <Text style={[shStyles.text, { color: colors.mutedForeground, fontFamily: 'Inter_600SemiBold' }]}>{title.toUpperCase()}</Text>;
}
const shStyles = StyleSheet.create({ text: { fontSize: 11, letterSpacing: 0.8, marginBottom: 8, marginTop: 20, marginLeft: 4 } });

function SettingsGroup({ children, colors }: { children: React.ReactNode; colors: any }) {
  return <View style={[sgStyles.group, { backgroundColor: colors.card, borderColor: colors.border }]}>{children}</View>;
}
const sgStyles = StyleSheet.create({ group: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' } });

function SettingsRow({ icon, label, onPress, last, colors }: { icon: string; label: string; onPress: () => void; last?: boolean; colors: any }) {
  return (
    <TouchableOpacity style={[srStyles.row, { borderBottomColor: colors.border, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth }]} onPress={onPress} activeOpacity={0.7}>
      <View style={[srStyles.iconBox, { backgroundColor: colors.primary + '12' }]}>
        <Feather name={icon as any} size={15} color={colors.primary} />
      </View>
      <Text style={[srStyles.label, { color: colors.text, fontFamily: 'Inter_400Regular' }]}>{label}</Text>
      <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
    </TouchableOpacity>
  );
}
const srStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  iconBox: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, fontSize: 15 },
});

function MField({ label, children, colors }: { label: string; children: React.ReactNode; colors: any }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={[{ color: colors.mutedForeground, fontFamily: 'Inter_500Medium', fontSize: 13, marginBottom: 6 }]}>{label}</Text>
      {children}
    </View>
  );
}

function MInput({ value, onChange, placeholder, secure, autoCapitalize, colors }: { value: string; onChange: (v: string) => void; placeholder: string; secure?: boolean; autoCapitalize?: 'none' | 'sentences'; colors: any }) {
  return (
    <TextInput
      style={[{ borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, height: 48, fontSize: 15, borderColor: colors.border, backgroundColor: colors.muted, color: colors.text, fontFamily: 'Inter_400Regular' }]}
      value={value} onChangeText={onChange} placeholder={placeholder}
      placeholderTextColor={colors.mutedForeground}
      secureTextEntry={secure} autoCapitalize={autoCapitalize}
    />
  );
}

function MError({ error, colors }: { error: string; colors: any }) {
  if (!error) return null;
  return (
    <View style={[mErrStyles.banner, { backgroundColor: colors.destructive + '15', borderColor: colors.destructive + '30' }]}>
      <Feather name="alert-circle" size={13} color={colors.destructive} />
      <Text style={[mErrStyles.text, { color: colors.destructive, fontFamily: 'Inter_500Medium' }]}>{error}</Text>
    </View>
  );
}
const mErrStyles = StyleSheet.create({ banner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 8, borderWidth: 1, marginBottom: 14 }, text: { fontSize: 13, flex: 1 } });

function MBtn({ label, onPress, loading, color, colors }: { label: string; onPress: () => void; loading: boolean; color: string; colors: any }) {
  return (
    <TouchableOpacity style={[{ borderRadius: 12, height: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 16, backgroundColor: color, opacity: loading ? 0.7 : 1 }]} onPress={onPress} disabled={loading} activeOpacity={0.85}>
      <Text style={[{ color: '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 15 }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function DevRow({ label, value, colors, last }: { label: string; value: string; colors: any; last?: boolean }) {
  return (
    <View style={[styles.devRow, { borderBottomColor: colors.border, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth }]}>
      <Text style={[styles.devLabel, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>{label}</Text>
      <Text style={[styles.devValue, { color: colors.text, fontFamily: 'Inter_400Regular' }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  title: { fontSize: 22 },
  subtitle: { fontSize: 13, marginTop: 2 },
  content: { padding: 16 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 14, borderWidth: 1, padding: 16, marginBottom: 4 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 22 },
  profileInfo: { flex: 1 },
  displayName: { fontSize: 16 },
  userEmail: { fontSize: 12, marginTop: 2 },
  userJobTitle: { fontSize: 12, marginTop: 1, fontStyle: 'italic' },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1 },
  roleText: { fontSize: 12 },
  addUserRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: 12, padding: 14, borderStyle: 'dashed' },
  addUserIcon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  addUserText: { fontSize: 15 },
  usersList: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  userRow: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  userAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  userAvatarText: { fontSize: 14 },
  userInfo: { flex: 1 },
  userName: { fontSize: 14 },
  userSub: { fontSize: 12, marginTop: 1 },
  userActions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  logoutRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  logoutIcon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  logoutText: { fontSize: 15 },
  devBlock: { paddingHorizontal: 14 },
  devRow: { paddingVertical: 12, gap: 4 },
  devLabel: { fontSize: 12 },
  devValue: { fontSize: 14 },
  modalOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%' },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#D0D5DD', alignSelf: 'center', marginTop: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16 },
  modalTitle: { fontSize: 18 },
  modalBody: { paddingHorizontal: 20, paddingBottom: 32 },
  modalBodyContent: { paddingBottom: 28 },
  roleChip: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  roleChipText: { fontSize: 14 },
});
