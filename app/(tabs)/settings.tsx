import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { UserRole } from "@/types";
import { getUserDisplayName } from "@/utils/report";

type ModalType = "profile" | "password" | "user" | null;

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, allUsers, logout, updateProfile, createUser, deleteUser } = useAuth();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const isAdmin = user?.role === "ADMIN";

  const [modal, setModal] = useState<ModalType>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [jobTitle, setJobTitle] = useState(user?.jobTitle ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [userFirstName, setUserFirstName] = useState("");
  const [userLastName, setUserLastName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userJobTitle, setUserJobTitle] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userRole, setUserRole] = useState<UserRole>("AGENT");

  const openModal = (value: ModalType) => {
    setError("");
    setModal(value);
    if (value === "profile" && user) {
      setFirstName(user.firstName);
      setLastName(user.lastName);
      setJobTitle(user.jobTitle);
    }
    if (value === "password") {
      setCurrentPassword("");
      setNewPassword("");
    }
    if (value === "user") {
      setUserFirstName("");
      setUserLastName("");
      setUserEmail("");
      setUserJobTitle("");
      setUserPassword("");
      setUserRole("AGENT");
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    setError("");
    try {
      const result = await updateProfile({ firstName, lastName, jobTitle });
      if (!result.success) {
        setError(result.error || "Mise a jour impossible.");
        return;
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSavePassword = async () => {
    setSaving(true);
    setError("");
    try {
      const result = await updateProfile({
        firstName: user?.firstName ?? "",
        lastName: user?.lastName ?? "",
        jobTitle: user?.jobTitle ?? "",
        currentPassword,
        newPassword,
      });
      if (!result.success) {
        setError(result.error || "Modification impossible.");
        return;
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateUser = async () => {
    setSaving(true);
    setError("");
    try {
      const result = await createUser({
        firstName: userFirstName,
        lastName: userLastName,
        email: userEmail,
        jobTitle: userJobTitle,
        password: userPassword,
        role: userRole,
      });
      if (!result.success) {
        setError(result.error || "Creation impossible.");
        return;
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Se deconnecter", "Voulez-vous fermer votre session ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Deconnexion",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Text style={[styles.title, { color: colors.text, fontFamily: "Inter_700Bold" }]}>
          Reglages
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          Compte, securite et administration locale
        </Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 24 }]} showsVerticalScrollIndicator={false}>
        <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: `${colors.secondary}14` }]}>
            <Text style={[styles.avatarText, { color: colors.secondary, fontFamily: "Inter_700Bold" }]}>
              {getUserDisplayName(user).charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.profileText}>
            <Text style={[styles.profileName, { color: colors.text, fontFamily: "Inter_700Bold" }]}>
              {getUserDisplayName(user)}
            </Text>
            <Text style={[styles.profileMeta, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              {user?.email}
            </Text>
            <Text style={[styles.profileMeta, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              {user?.jobTitle}
            </Text>
          </View>
          <View style={[styles.roleBadge, { backgroundColor: `${colors.primary}14`, borderColor: `${colors.primary}28` }]}>
            <Text style={[styles.roleText, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>
              {user?.role === "ADMIN" ? "Admin" : "Agent"}
            </Text>
          </View>
        </View>

        <SectionTitle title="Mon profil" />
        <ActionRow icon="edit-2" label="Modifier mon identite" onPress={() => openModal("profile")} />
        <ActionRow icon="lock" label="Changer mon mot de passe" onPress={() => openModal("password")} />

        {isAdmin ? (
          <>
            <SectionTitle title="Utilisateurs" />
            <ActionRow icon="user-plus" label="Creer un utilisateur" onPress={() => openModal("user")} />
            <View style={[styles.listCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {allUsers.map((account) => (
                <View key={account.id} style={[styles.userRow, { borderBottomColor: colors.border }]}>
                  <View style={styles.userText}>
                    <Text style={[styles.userName, { color: colors.text, fontFamily: "Inter_500Medium" }]}>
                      {getUserDisplayName(account)}
                    </Text>
                    <Text style={[styles.userMeta, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                      {account.email} · {account.jobTitle}
                    </Text>
                  </View>
                  {account.id !== user?.id && account.id !== "crfc-admin-001" ? (
                    <TouchableOpacity onPress={() => deleteUser(account.id)} hitSlop={8}>
                      <Feather name="trash-2" size={16} color={colors.destructive} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))}
            </View>
          </>
        ) : null}

        <SectionTitle title="Session" />
        <TouchableOpacity style={[styles.logoutButton, { backgroundColor: `${colors.destructive}12`, borderColor: `${colors.destructive}28` }]} onPress={handleLogout}>
          <Feather name="log-out" size={16} color={colors.destructive} />
          <Text style={[styles.logoutText, { color: colors.destructive, fontFamily: "Inter_600SemiBold" }]}>Se deconnecter</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={modal !== null} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text, fontFamily: "Inter_700Bold" }]}>
                {modal === "profile" ? "Modifier mon identite" : modal === "password" ? "Changer le mot de passe" : "Nouvel utilisateur"}
              </Text>
              <TouchableOpacity onPress={() => setModal(null)} hitSlop={8}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
              {modal === "profile" ? (
                <>
                  <Field label="Prenom" value={firstName} onChangeText={setFirstName} />
                  <Field label="Nom" value={lastName} onChangeText={setLastName} />
                  <Field label="Fonction" value={jobTitle} onChangeText={setJobTitle} />
                  <SaveButton label="Enregistrer" loading={saving} onPress={handleSaveProfile} />
                </>
              ) : modal === "password" ? (
                <>
                  <Field label="Mot de passe actuel" value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry />
                  <Field label="Nouveau mot de passe" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
                  <SaveButton label="Modifier le mot de passe" loading={saving} onPress={handleSavePassword} />
                </>
              ) : (
                <>
                  <Field label="Prenom" value={userFirstName} onChangeText={setUserFirstName} />
                  <Field label="Nom" value={userLastName} onChangeText={setUserLastName} />
                  <Field label="Email / login" value={userEmail} onChangeText={setUserEmail} autoCapitalize="none" />
                  <Field label="Fonction" value={userJobTitle} onChangeText={setUserJobTitle} />
                  <Field label="Mot de passe" value={userPassword} onChangeText={setUserPassword} secureTextEntry />
                  <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>Role</Text>
                  <View style={styles.roleRow}>
                    {(["AGENT", "ADMIN"] as UserRole[]).map((role) => {
                      const selected = role === userRole;
                      return (
                        <TouchableOpacity
                          key={role}
                          style={[styles.roleOption, { backgroundColor: selected ? `${colors.primary}14` : colors.muted, borderColor: selected ? `${colors.primary}28` : colors.border }]}
                          onPress={() => setUserRole(role)}
                        >
                          <Text style={[styles.roleOptionText, { color: selected ? colors.primary : colors.text, fontFamily: "Inter_500Medium" }]}>
                            {role === "ADMIN" ? "Administrateur" : "Agent"}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <SaveButton label="Creer l'utilisateur" loading={saving} onPress={handleCreateUser} />
                </>
              )}
              {error ? <Text style={[styles.errorText, { color: colors.destructive, fontFamily: "Inter_500Medium" }]}>{error}</Text> : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function SectionTitle({ title }: { title: string }) {
  const colors = useColors();
  return (
    <Text style={[styles.sectionTitle, { color: colors.mutedForeground, fontFamily: "Inter_600SemiBold" }]}>
      {title.toUpperCase()}
    </Text>
  );
}

function ActionRow({ icon, label, onPress }: { icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <TouchableOpacity style={[styles.actionRow, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={onPress}>
      <View style={[styles.actionIcon, { backgroundColor: `${colors.primary}14` }]}>
        <Feather name={icon} size={16} color={colors.primary} />
      </View>
      <Text style={[styles.actionLabel, { color: colors.text, fontFamily: "Inter_500Medium" }]}>{label}</Text>
      <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
    </TouchableOpacity>
  );
}

function Field(props: React.ComponentProps<typeof TextInput> & { label: string }) {
  const colors = useColors();
  return (
    <View style={styles.fieldBlock}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>{props.label}</Text>
      <TextInput
        {...props}
        style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text, fontFamily: "Inter_400Regular" }]}
        placeholderTextColor={colors.mutedForeground}
      />
    </View>
  );
}

function SaveButton({ label, loading, onPress }: { label: string; loading: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <TouchableOpacity style={[styles.saveButton, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]} onPress={onPress} disabled={loading}>
      {loading ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={[styles.saveText, { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" }]}>{label}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12, gap: 4 },
  title: { fontSize: 25 },
  subtitle: { fontSize: 13 },
  content: { paddingHorizontal: 16, gap: 12 },
  profileCard: { borderRadius: 22, borderWidth: 1, padding: 16, flexDirection: "row", gap: 12, alignItems: "center" },
  avatar: { width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 24 },
  profileText: { flex: 1, gap: 3 },
  profileName: { fontSize: 17 },
  profileMeta: { fontSize: 12, lineHeight: 17 },
  roleBadge: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6 },
  roleText: { fontSize: 12 },
  sectionTitle: { fontSize: 11, marginTop: 8 },
  actionRow: { borderRadius: 18, borderWidth: 1, padding: 14, flexDirection: "row", alignItems: "center", gap: 12 },
  actionIcon: { width: 38, height: 38, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  actionLabel: { flex: 1, fontSize: 14 },
  listCard: { borderRadius: 22, borderWidth: 1, paddingHorizontal: 16 },
  userRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  userText: { flex: 1, gap: 2 },
  userName: { fontSize: 14 },
  userMeta: { fontSize: 12, lineHeight: 17 },
  logoutButton: { borderRadius: 18, borderWidth: 1, paddingVertical: 14, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
  logoutText: { fontSize: 15 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderBottomWidth: 0, maxHeight: "84%" },
  modalHandle: { width: 44, height: 5, borderRadius: 999, alignSelf: "center", marginTop: 10 },
  modalHeader: { paddingHorizontal: 18, paddingVertical: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  modalTitle: { fontSize: 18 },
  modalBody: { paddingHorizontal: 18, paddingBottom: 24 },
  fieldBlock: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, marginBottom: 8 },
  input: { height: 50, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, fontSize: 14 },
  roleRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  roleOption: { flex: 1, borderWidth: 1, borderRadius: 16, paddingVertical: 12, alignItems: "center" },
  roleOptionText: { fontSize: 13 },
  saveButton: { minHeight: 52, borderRadius: 18, alignItems: "center", justifyContent: "center", marginTop: 4 },
  saveText: { fontSize: 15 },
  errorText: { fontSize: 13, marginTop: 12, lineHeight: 18 },
});
