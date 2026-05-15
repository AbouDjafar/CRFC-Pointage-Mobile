import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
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
import { useData } from "@/contexts/DataContext";
import { useColors } from "@/hooks/useColors";
import { getEmployeeLabel, getReasonLabel } from "@/utils/report";

type EmployeeModalState = { id?: string; firstName: string; lastName: string } | null;
type RecurringModalState = { employeeId: string; reasonId: string; comment: string } | null;

export default function EmployeesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const {
    ready,
    employees,
    absenceReasons,
    recurringAbsences,
    addEmployee,
    updateEmployee,
    toggleEmployeeActive,
    createRecurringAbsence,
    deleteRecurringAbsence,
  } = useData();

  const [query, setQuery] = useState("");
  const [employeeModal, setEmployeeModal] = useState<EmployeeModalState>(null);
  const [recurringModal, setRecurringModal] = useState<RecurringModalState>(null);
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === "ADMIN";
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const filteredEmployees = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const base = [...employees].sort((left, right) => left.fullName.localeCompare(right.fullName));
    if (!normalizedQuery) {
      return base;
    }
    return base.filter((employee) =>
      employee.fullName.toLowerCase().includes(normalizedQuery),
    );
  }, [employees, query]);

  const availableForRecurring = useMemo(() => {
    const used = new Set(recurringAbsences.map((entry) => entry.employeeId));
    return employees
      .filter((employee) => employee.isActive && !used.has(employee.id))
      .sort((left, right) => left.fullName.localeCompare(right.fullName));
  }, [employees, recurringAbsences]);

  const activeCount = employees.filter((employee) => employee.isActive).length;

  const openEmployeeModal = (employeeId?: string) => {
    if (!employeeId) {
      setEmployeeModal({ firstName: "", lastName: "" });
      return;
    }
    const employee = employees.find((item) => item.id === employeeId);
    if (!employee) return;
    setEmployeeModal({
      id: employee.id,
      firstName: employee.firstName,
      lastName: employee.lastName,
    });
  };

  const handleSaveEmployee = async () => {
    if (!employeeModal) return;
    const firstName = employeeModal.firstName.trim();
    const lastName = employeeModal.lastName.trim();
    if (!firstName || !lastName) {
      Alert.alert("Informations manquantes", "Nom et prenom sont obligatoires.");
      return;
    }

    setSaving(true);
    try {
      if (employeeModal.id) {
        await updateEmployee(employeeModal.id, { firstName, lastName });
      } else {
        await addEmployee({ firstName, lastName });
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEmployeeModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleAddRecurring = async () => {
    if (!recurringModal) return;
    if (!recurringModal.employeeId || !recurringModal.reasonId) {
      Alert.alert("Informations manquantes", "Employe et motif sont obligatoires.");
      return;
    }

    setSaving(true);
    try {
      const result = await createRecurringAbsence({
        employeeId: recurringModal.employeeId,
        reasonId: recurringModal.reasonId,
        comment: recurringModal.comment.trim() || undefined,
      });
      if (!result.success) {
        Alert.alert("Impossible d'ajouter", result.error || "Erreur.");
        return;
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setRecurringModal(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <Text style={[styles.headerTitle, { color: colors.text, fontFamily: "Inter_700Bold" }]}>
              Employes
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              {activeCount} actif{activeCount > 1 ? "s" : ""} · {recurringAbsences.length} absent{recurringAbsences.length > 1 ? "s" : ""} recurrent{recurringAbsences.length > 1 ? "s" : ""}
            </Text>
          </View>
          {isAdmin ? (
            <TouchableOpacity style={[styles.headerButton, { backgroundColor: `${colors.primary}14`, borderColor: `${colors.primary}28` }]} onPress={() => openEmployeeModal()} activeOpacity={0.82}>
              <Feather name="user-plus" size={18} color={colors.primary} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={[styles.searchShell, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.text, fontFamily: "Inter_400Regular" }]}
            value={query}
            onChangeText={setQuery}
            placeholder="Rechercher un employe"
            placeholderTextColor={colors.mutedForeground}
          />
        </View>
      </View>

      {!ready ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 24 }]} showsVerticalScrollIndicator={false}>
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconWrap, { backgroundColor: `${colors.primary}14` }]}>
                <Feather name="users" size={16} color={colors.primary} />
              </View>
              <View style={styles.sectionText}>
                <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>Liste des employes</Text>
              </View>
            </View>
            {filteredEmployees.map((employee) => (
              <View key={employee.id} style={[styles.employeeRow, { borderBottomColor: colors.border }]}>
                <View style={styles.employeeMain}>
                  <Text style={[styles.employeeName, { color: employee.isActive ? colors.text : colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
                    {employee.fullName}
                  </Text>
                  <View style={styles.badges}>
                    {!employee.isActive ? <Badge label="Inactif" tone={colors.mutedForeground} background={colors.muted} /> : null}
                    {employee.needsReview ? <Badge label="A verifier" tone={colors.warning} background={`${colors.warning}18`} /> : null}
                  </View>
                </View>
                {isAdmin ? (
                  <View style={styles.employeeActions}>
                    <TouchableOpacity onPress={() => openEmployeeModal(employee.id)} hitSlop={8}>
                      <Feather name="edit-2" size={16} color={colors.secondary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => toggleEmployeeActive(employee.id)} hitSlop={8}>
                      <Feather name={employee.isActive ? "toggle-right" : "toggle-left"} size={20} color={employee.isActive ? colors.success : colors.mutedForeground} />
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ))}
          </View>

          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconWrap, { backgroundColor: `${colors.absent}14` }]}>
                <Feather name="repeat" size={16} color={colors.absent} />
              </View>
              <View style={styles.sectionText}>
                <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>Absents recurrents</Text>
                <Text style={[styles.sectionHint, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Charges automatiquement dans le rapport du jour</Text>
              </View>
              {isAdmin && availableForRecurring.length > 0 ? (
                <TouchableOpacity
                  style={[styles.smallButton, { backgroundColor: `${colors.absent}14`, borderColor: `${colors.absent}28` }]}
                  onPress={() => setRecurringModal({ employeeId: availableForRecurring[0]?.id ?? "", reasonId: absenceReasons[0]?.id ?? "", comment: "" })}
                >
                  <Feather name="plus" size={16} color={colors.absent} />
                </TouchableOpacity>
              ) : null}
            </View>
            {recurringAbsences.length === 0 ? (
              <Text style={[styles.emptyLine, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                Aucun absent recurrent configure.
              </Text>
            ) : (
              recurringAbsences.map((entry) => (
                <View key={entry.id} style={[styles.employeeRow, { borderBottomColor: colors.border }]}>
                  <View style={styles.employeeMain}>
                    <Text style={[styles.employeeName, { color: colors.text, fontFamily: "Inter_500Medium" }]}>
                      {getEmployeeLabel(entry.employeeId, employees)}
                    </Text>
                    <Text style={[styles.employeeMeta, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                      {getReasonLabel(entry.reasonId, absenceReasons)}
                      {entry.comment ? ` · ${entry.comment}` : ""}
                    </Text>
                  </View>
                  {isAdmin ? (
                    <TouchableOpacity onPress={() => deleteRecurringAbsence(entry.id)} hitSlop={8}>
                      <Feather name="trash-2" size={16} color={colors.destructive} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))
            )}
          </View>
        </ScrollView>
      )}

      <Modal visible={employeeModal !== null} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text, fontFamily: "Inter_700Bold" }]}>
                {employeeModal?.id ? "Modifier l'employe" : "Nouvel employe"}
              </Text>
              <TouchableOpacity onPress={() => setEmployeeModal(null)} hitSlop={8}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>Prenom</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text, fontFamily: "Inter_400Regular" }]}
                value={employeeModal?.firstName ?? ""}
                onChangeText={(value) => setEmployeeModal((current) => current ? { ...current, firstName: value } : current)}
                placeholder="Prenom"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>Nom</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text, fontFamily: "Inter_400Regular" }]}
                value={employeeModal?.lastName ?? ""}
                onChangeText={(value) => setEmployeeModal((current) => current ? { ...current, lastName: value } : current)}
                placeholder="Nom"
                placeholderTextColor={colors.mutedForeground}
              />
              <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: saving ? 0.7 : 1 }]} onPress={handleSaveEmployee} disabled={saving}>
                {saving ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={[styles.primaryButtonText, { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" }]}>Enregistrer</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={recurringModal !== null} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text, fontFamily: "Inter_700Bold" }]}>Ajouter un absent recurrent</Text>
              <TouchableOpacity onPress={() => setRecurringModal(null)} hitSlop={8}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>Employe</Text>
              <View style={styles.optionList}>
                {availableForRecurring.map((employee) => {
                  const selected = employee.id === recurringModal?.employeeId;
                  return (
                    <TouchableOpacity
                      key={employee.id}
                      style={[styles.optionChip, { backgroundColor: selected ? `${colors.primary}14` : colors.muted, borderColor: selected ? `${colors.primary}30` : colors.border }]}
                      onPress={() => setRecurringModal((current) => current ? { ...current, employeeId: employee.id } : current)}
                    >
                      <Text style={[styles.optionChipText, { color: selected ? colors.primary : colors.text, fontFamily: "Inter_500Medium" }]}>
                        {employee.fullName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium", marginTop: 8 }]}>Motif</Text>
              <View style={styles.optionList}>
                {absenceReasons.map((reason) => {
                  const selected = reason.id === recurringModal?.reasonId;
                  return (
                    <TouchableOpacity
                      key={reason.id}
                      style={[styles.optionChip, { backgroundColor: selected ? `${colors.absent}14` : colors.muted, borderColor: selected ? `${colors.absent}30` : colors.border }]}
                      onPress={() => setRecurringModal((current) => current ? { ...current, reasonId: reason.id } : current)}
                    >
                      <Text style={[styles.optionChipText, { color: selected ? colors.absent : colors.text, fontFamily: "Inter_500Medium" }]}>
                        {reason.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium", marginTop: 8 }]}>Commentaire</Text>
              <TextInput
                style={[styles.textarea, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text, fontFamily: "Inter_400Regular" }]}
                value={recurringModal?.comment ?? ""}
                onChangeText={(value) => setRecurringModal((current) => current ? { ...current, comment: value } : current)}
                placeholder="Commentaire optionnel"
                placeholderTextColor={colors.mutedForeground}
                multiline
                numberOfLines={4}
              />
              <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.absent, opacity: saving ? 0.7 : 1 }]} onPress={handleAddRecurring} disabled={saving}>
                {saving ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={[styles.primaryButtonText, { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" }]}>Ajouter</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Badge({ label, tone, background }: { label: string; tone: string; background: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Text style={[styles.badgeText, { color: tone, fontFamily: "Inter_500Medium" }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12, gap: 14 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  headerTextWrap: { flex: 1, gap: 4 },
  headerTitle: { fontSize: 25 },
  headerSubtitle: { fontSize: 13 },
  headerButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  searchShell: {
    height: 48,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: { flex: 1, height: "100%", fontSize: 14 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  content: { paddingHorizontal: 16, gap: 12 },
  section: { borderRadius: 22, borderWidth: 1, padding: 16, gap: 12 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconWrap: { width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  sectionText: { flex: 1, gap: 2 },
  sectionTitle: { fontSize: 16 },
  sectionHint: { fontSize: 12, lineHeight: 17 },
  smallButton: { width: 36, height: 36, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  employeeRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  employeeMain: { flex: 1, gap: 4 },
  employeeName: { fontSize: 14 },
  employeeMeta: { fontSize: 12, lineHeight: 17 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { fontSize: 11 },
  employeeActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  emptyLine: { fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderBottomWidth: 0, maxHeight: "84%" },
  modalHandle: { width: 44, height: 5, borderRadius: 999, alignSelf: "center", marginTop: 10 },
  modalHeader: { paddingHorizontal: 18, paddingVertical: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  modalTitle: { fontSize: 18 },
  modalBody: { paddingHorizontal: 18, paddingBottom: 24 },
  fieldLabel: { fontSize: 13, marginBottom: 8 },
  input: { height: 50, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, fontSize: 14, marginBottom: 14 },
  textarea: { minHeight: 108, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, textAlignVertical: "top", marginBottom: 14 },
  optionList: { gap: 8 },
  optionChip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 12 },
  optionChipText: { fontSize: 14 },
  primaryButton: { minHeight: 52, borderRadius: 18, alignItems: "center", justifyContent: "center", marginTop: 2 },
  primaryButtonText: { fontSize: 15 },
});
