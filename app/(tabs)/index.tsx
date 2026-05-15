import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { formatLongFrenchDate, isValidTime, todayKey } from "@/utils/date";
import { exportReportPdfToDownloads } from "@/utils/pdfGenerator";
import {
  getDefaultAbsenceReasonId,
  getEmployeeLabel,
  getReasonLabel,
  getReportAuthorSummary,
} from "@/utils/report";

type ModalType = "late" | "absence" | null;

export default function ReportScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const {
    ready,
    employees,
    absenceReasons,
    getReportByDate,
    createOrUpdateReport,
    addLateEntry,
    removeLateEntry,
    addAbsenceEntry,
    removeAbsenceEntry,
    setVisitorCount,
    finalizeReport,
  } = useData();

  const dateKey = todayKey();
  const report = getReportByDate(dateKey);
  const activeEmployees = useMemo(
    () => employees.filter((employee) => employee.isActive),
    [employees],
  );
  const defaultReasonId = useMemo(
    () => getDefaultAbsenceReasonId(absenceReasons),
    [absenceReasons],
  );

  const [modalType, setModalType] = useState<ModalType>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [arrivalTime, setArrivalTime] = useState("08:30");
  const [selectedReasonId, setSelectedReasonId] = useState(defaultReasonId);
  const [comment, setComment] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [finalizing, setFinalizing] = useState(false);

  const authorSummary = getReportAuthorSummary(user);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const lateUnavailable = new Set(report?.absenceEntries.map((entry) => entry.employeeId));
  const alreadyLate = new Set(report?.lateEntries.map((entry) => entry.employeeId));
  const absentUnavailable = new Set(report?.lateEntries.map((entry) => entry.employeeId));
  const alreadyAbsent = new Set(report?.absenceEntries.map((entry) => entry.employeeId));

  const modalEmployees = useMemo(() => {
    const source =
      modalType === "late"
        ? activeEmployees.filter(
            (employee) => !lateUnavailable.has(employee.id) && !alreadyLate.has(employee.id),
          )
        : activeEmployees.filter(
            (employee) =>
              !absentUnavailable.has(employee.id) && !alreadyAbsent.has(employee.id),
          );

    if (!query.trim()) {
      return source;
    }

    const normalizedQuery = query.trim().toLowerCase();
    return source.filter((employee) =>
      employee.fullName.toLowerCase().includes(normalizedQuery),
    );
  }, [
    activeEmployees,
    alreadyAbsent,
    alreadyLate,
    absentUnavailable,
    lateUnavailable,
    modalType,
    query,
  ]);

  const resetModal = () => {
    setStep(1);
    setSelectedEmployeeId("");
    setArrivalTime("08:30");
    setSelectedReasonId(defaultReasonId);
    setComment("");
    setQuery("");
  };

  const openModal = (nextType: ModalType) => {
    resetModal();
    setModalType(nextType);
  };

  const closeModal = () => {
    resetModal();
    setModalType(null);
  };

  const ensureReport = async () => {
    if (report) {
      return report;
    }

    return createOrUpdateReport(dateKey, {});
  };

  const handleCreateReport = async () => {
    setBusy(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await createOrUpdateReport(dateKey, {});
      Alert.alert(
        "Rapport cree",
        "Le rapport du jour a ete initialise avec les absents recurrents.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAddLate = async () => {
    if (!selectedEmployeeId) {
      Alert.alert("Employe requis", "Selectionnez un employe.");
      return;
    }
    if (!isValidTime(arrivalTime)) {
      Alert.alert("Heure invalide", "Utilisez le format HH:MM, par exemple 08:30.");
      return;
    }

    const currentReport = await ensureReport();
    const result = await addLateEntry(currentReport.id, {
      employeeId: selectedEmployeeId,
      arrivalTime,
    });

    if (!result.success) {
      Alert.alert("Impossible d'ajouter", result.error || "Erreur de saisie.");
      return;
    }

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeModal();
  };

  const handleAddAbsence = async () => {
    if (!selectedEmployeeId) {
      Alert.alert("Employe requis", "Selectionnez un employe.");
      return;
    }
    if (!selectedReasonId) {
      Alert.alert("Motif requis", "Selectionnez un motif d'absence.");
      return;
    }

    const currentReport = await ensureReport();
    const result = await addAbsenceEntry(currentReport.id, {
      employeeId: selectedEmployeeId,
      reasonId: selectedReasonId,
      comment: comment.trim() || undefined,
    });

    if (!result.success) {
      Alert.alert("Impossible d'ajouter", result.error || "Erreur de saisie.");
      return;
    }

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeModal();
  };

  const handleFinalize = async () => {
    if (!report) {
      return;
    }

    setFinalizing(true);
    try {
      await finalizeReport(report.id);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        "Rapport finalise",
        "Le rapport a bien ete finalise. Vous pouvez maintenant l'exporter en PDF.",
      );
    } finally {
      setFinalizing(false);
    }
  };

  const handleExportPdf = async () => {
    if (!report) {
      return;
    }

    setExporting(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const result = await exportReportPdfToDownloads({
        report,
        employees,
        absenceReasons,
        authorName: authorSummary.authorName,
        authorJobTitle: authorSummary.authorJobTitle,
      });
      Alert.alert(
        "PDF enregistre",
        `${result.fileName} a ete enregistre dans le dossier Telechargements.`,
      );
    } catch (error: any) {
      Alert.alert(
        "Export impossible",
        error?.message ||
          "Le fichier PDF n'a pas pu etre enregistre dans Telechargements.",
      );
    } finally {
      setExporting(false);
    }
  };

  const isFinalized = report?.finalized ?? false;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Text
          style={[
            styles.headerKicker,
            { color: colors.secondary, fontFamily: "Inter_600SemiBold" },
          ]}
        >
          Pointage quotidien
        </Text>
        <Text
          style={[
            styles.headerTitle,
            { color: colors.text, fontFamily: "Inter_700Bold" },
          ]}
        >
          {formatLongFrenchDate(dateKey)}
        </Text>
        <Text
          style={[
            styles.headerText,
            { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
          ]}
        >
          Redacteur : {authorSummary.authorName}
        </Text>
      </View>
      {!ready ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : !report ? (
        <View style={styles.centered}>
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: `${colors.primary}14` },
              ]}
            >
              <Feather name="file-text" size={28} color={colors.primary} />
            </View>
            <Text
              style={[
                styles.emptyTitle,
                { color: colors.text, fontFamily: "Inter_700Bold" },
              ]}
            >
              Aucun rapport cree aujourd'hui
            </Text>
            <Text
              style={[
                styles.emptyText,
                { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
              ]}
            >
              Creez le rapport du jour pour commencer la saisie des retards et des
              absences.
            </Text>
            <TouchableOpacity
              style={[
                styles.primaryButton,
                { backgroundColor: colors.primary, opacity: busy ? 0.7 : 1 },
              ]}
              onPress={handleCreateReport}
              disabled={busy}
              activeOpacity={0.85}
            >
              {busy ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Feather name="plus-circle" size={18} color="#FFFFFF" />
                  <Text
                    style={[
                      styles.primaryButtonText,
                      { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" },
                    ]}
                  >
                    Creer le rapport
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: bottomPad + 28 },
          ]}
        >
          <View
            style={[
              styles.heroCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.heroTopRow}>
              <View style={styles.heroStatusGroup}>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: isFinalized
                        ? `${colors.success}15`
                        : `${colors.warning}20`,
                      borderColor: isFinalized
                        ? `${colors.success}30`
                        : `${colors.warning}35`,
                    },
                  ]}
                >
                  <Feather
                    name={isFinalized ? "check-circle" : "edit-2"}
                    size={14}
                    color={isFinalized ? colors.success : colors.warning}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color: isFinalized ? colors.success : colors.warning,
                        fontFamily: "Inter_600SemiBold",
                      },
                    ]}
                  >
                    {isFinalized ? "Finalise" : "Brouillon"}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.heroMeta,
                    { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
                  ]}
                >
                  Fonction : {authorSummary.authorJobTitle}
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.exportButton,
                  {
                    backgroundColor: `${colors.secondary}10`,
                    borderColor: `${colors.secondary}22`,
                    opacity: exporting ? 0.6 : 1,
                  },
                ]}
                onPress={handleExportPdf}
                disabled={exporting}
                activeOpacity={0.82}
              >
                {exporting ? (
                  <ActivityIndicator color={colors.secondary} size="small" />
                ) : (
                  <>
                    <Feather name="download" size={16} color={colors.secondary} />
                    <Text
                      style={[
                        styles.exportButtonText,
                        { color: colors.secondary, fontFamily: "Inter_600SemiBold" },
                      ]}
                    >
                      PDF
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
            <View style={styles.kpiRow}>
              <MetricCard icon="clock" label="Retards" value={report.lateEntries.length} color={colors.late} />
              <MetricCard icon="user-x" label="Absences" value={report.absenceEntries.length} color={colors.absent} />
              <MetricCard icon="users" label="Visiteurs" value={report.visitorCount} color={colors.primary} />
            </View>
          </View>

          <SectionCard title="Retardataires" icon="clock" count={report.lateEntries.length} color={colors.late} onAdd={!isFinalized ? () => openModal("late") : undefined}>
            {report.lateEntries.length === 0 ? (
              <EmptyLine text="Aucun retardataire enregistre." />
            ) : (
              report.lateEntries.map((entry) => (
                <EntryRow
                  key={entry.id}
                  title={getEmployeeLabel(entry.employeeId, employees)}
                  subtitle={`Arrivee : ${entry.arrivalTime} - ${entry.minutesLate} min`}
                  color={colors.late}
                  onDelete={!isFinalized ? () => removeLateEntry(report.id, entry.id) : undefined}
                />
              ))
            )}
          </SectionCard>

          <SectionCard title="Absents" icon="user-x" count={report.absenceEntries.length} color={colors.absent} onAdd={!isFinalized ? () => openModal("absence") : undefined}>
            {report.absenceEntries.length === 0 ? (
              <EmptyLine text="Aucun absent enregistre." />
            ) : (
              report.absenceEntries.map((entry) => (
                <EntryRow
                  key={entry.id}
                  title={getEmployeeLabel(entry.employeeId, employees)}
                  subtitle={getReasonLabel(entry.reasonId, absenceReasons)}
                  note={entry.comment}
                  color={colors.absent}
                  onDelete={!isFinalized ? () => removeAbsenceEntry(report.id, entry.id) : undefined}
                />
              ))
            )}
          </SectionCard>

          <View style={[styles.visitorsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sectionHeaderRow}>
              <View style={[styles.sectionIconWrap, { backgroundColor: `${colors.primary}14` }]}>
                <Feather name="users" size={16} color={colors.primary} />
              </View>
              <View style={styles.sectionTitleWrap}>
                <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>Visiteurs</Text>
                <Text style={[styles.sectionHint, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Nombre de visiteurs recus aujourd'hui</Text>
              </View>
            </View>

            <View style={styles.visitorCounterRow}>
              <TouchableOpacity style={[styles.counterButton, { borderColor: colors.border, backgroundColor: colors.muted }]} onPress={() => setVisitorCount(report.id, report.visitorCount - 1)} disabled={isFinalized}>
                <Feather name="minus" size={18} color={isFinalized ? colors.mutedForeground : colors.primary} />
              </TouchableOpacity>
              <Text style={[styles.counterValue, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>{report.visitorCount}</Text>
              <TouchableOpacity style={[styles.counterButton, { borderColor: colors.border, backgroundColor: colors.muted }]} onPress={() => setVisitorCount(report.id, report.visitorCount + 1)} disabled={isFinalized}>
                <Feather name="plus" size={18} color={isFinalized ? colors.mutedForeground : colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {!isFinalized && (
            <TouchableOpacity
              style={[
                styles.finalizeButton,
                { backgroundColor: colors.success, opacity: finalizing ? 0.7 : 1 },
              ]}
              onPress={handleFinalize}
              activeOpacity={0.85}
              disabled={finalizing}
            >
              {finalizing ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Feather name="check-circle" size={18} color="#FFFFFF" />
                  <Text style={[styles.finalizeButtonText, { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" }]}>Finaliser le rapport</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </ScrollView>
      )}

      <Modal visible={modalType !== null} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text, fontFamily: "Inter_700Bold" }]}>
                {step === 1 ? (modalType === "late" ? "Choisir un retardataire" : "Choisir un absent") : (modalType === "late" ? "Heure d'arrivee" : "Motif d'absence")}
              </Text>
              <TouchableOpacity onPress={closeModal} hitSlop={8}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
            {step === 1 ? (
              <>
                <View style={[styles.searchShell, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                  <Feather name="search" size={16} color={colors.mutedForeground} />
                  <TextInput
                    style={[styles.searchInput, { color: colors.text, fontFamily: "Inter_400Regular" }]}
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Rechercher un employe"
                    placeholderTextColor={colors.mutedForeground}
                  />
                </View>
                {modalEmployees.length === 0 ? (
                  <View style={styles.modalEmpty}>
                    <Text style={[styles.modalEmptyText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                      Aucun employe disponible pour cette action.
                    </Text>
                  </View>
                ) : (
                  <FlatList
                    data={modalEmployees}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.modalList}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={[styles.employeeRow, { borderBottomColor: colors.border }]}
                        onPress={() => {
                          setSelectedEmployeeId(item.id);
                          setStep(2);
                        }}
                      >
                        <View style={[styles.employeeAvatar, { backgroundColor: `${colors.primary}14` }]}>
                          <Text style={[styles.employeeAvatarText, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>
                            {item.fullName.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.employeeTextWrap}>
                          <Text style={[styles.employeeName, { color: colors.text, fontFamily: "Inter_500Medium" }]}>
                            {item.fullName}
                          </Text>
                          {item.needsReview ? (
                            <Text style={[styles.employeeMeta, { color: colors.warning, fontFamily: "Inter_400Regular" }]}>
                              A verifier
                            </Text>
                          ) : null}
                        </View>
                        <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
                      </TouchableOpacity>
                    )}
                  />
                )}
              </>
            ) : modalType === "late" ? (
              <View style={styles.modalBody}>
                <Text style={[styles.selectedEmployee, { color: colors.secondary, fontFamily: "Inter_600SemiBold" }]}>
                  {getEmployeeLabel(selectedEmployeeId, employees)}
                </Text>
                <Text style={[styles.fieldCaption, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
                  Heure d'arrivee
                </Text>
                <View style={[styles.timeShell, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                  <Feather name="clock" size={18} color={colors.late} />
                  <TextInput
                    style={[styles.timeInput, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}
                    value={arrivalTime}
                    onChangeText={setArrivalTime}
                    placeholder="08:30"
                    placeholderTextColor={colors.mutedForeground}
                    maxLength={5}
                    keyboardType="numbers-and-punctuation"
                  />
                </View>
                <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.late }]} onPress={handleAddLate}>
                  <Feather name="check" size={18} color="#FFFFFF" />
                  <Text style={[styles.primaryButtonText, { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" }]}>Ajouter le retard</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <Text style={[styles.selectedEmployee, { color: colors.secondary, fontFamily: "Inter_600SemiBold" }]}>
                  {getEmployeeLabel(selectedEmployeeId, employees)}
                </Text>
                <Text style={[styles.fieldCaption, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
                  Motif d'absence
                </Text>
                <View style={styles.reasonList}>
                  {absenceReasons.map((reason) => {
                    const selected = reason.id === selectedReasonId;
                    return (
                      <TouchableOpacity
                        key={reason.id}
                        style={[
                          styles.reasonChip,
                          {
                            backgroundColor: selected ? `${colors.absent}14` : colors.muted,
                            borderColor: selected ? `${colors.absent}35` : colors.border,
                          },
                        ]}
                        onPress={() => setSelectedReasonId(reason.id)}
                        activeOpacity={0.75}
                      >
                        {selected ? <Feather name="check-circle" size={14} color={colors.absent} /> : null}
                        <Text style={[styles.reasonChipText, { color: selected ? colors.absent : colors.text, fontFamily: "Inter_500Medium" }]}>
                          {reason.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <Text style={[styles.fieldCaption, { color: colors.mutedForeground, fontFamily: "Inter_500Medium", marginTop: 10 }]}>
                  Commentaire
                </Text>
                <TextInput
                  style={[styles.commentInput, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text, fontFamily: "Inter_400Regular" }]}
                  value={comment}
                  onChangeText={setComment}
                  placeholder="Maladie, mission, conge, observation..."
                  placeholderTextColor={colors.mutedForeground}
                  multiline
                  numberOfLines={4}
                />
                <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.absent }]} onPress={handleAddAbsence}>
                  <Feather name="check" size={18} color="#FFFFFF" />
                  <Text style={[styles.primaryButtonText, { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" }]}>Ajouter l'absence</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function MetricCard({
  icon,
  label,
  value,
  color,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={[styles.metricCard, { backgroundColor: `${color}12` }]}>
      <Feather name={icon} size={16} color={color} />
      <Text style={[styles.metricValue, { color, fontFamily: "Inter_700Bold" }]}>
        {value}
      </Text>
      <Text
        style={[
          styles.metricLabel,
          { color: "#6F6971", fontFamily: "Inter_500Medium" },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

function SectionCard({
  title,
  icon,
  count,
  color,
  onAdd,
  children,
}: {
  title: string;
  icon: keyof typeof Feather.glyphMap;
  count: number;
  color: string;
  onAdd?: () => void;
  children: React.ReactNode;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.sectionCard,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.sectionIconWrap, { backgroundColor: `${color}14` }]}>
          <Feather name={icon} size={16} color={color} />
        </View>
        <View style={styles.sectionTitleWrap}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontFamily: "Inter_600SemiBold" },
            ]}
          >
            {title}
          </Text>
          <Text
            style={[
              styles.sectionHint,
              { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
            ]}
          >
            {count} element{count > 1 ? "s" : ""}
          </Text>
        </View>
        {onAdd ? (
          <TouchableOpacity
            style={[
              styles.addButton,
              { backgroundColor: `${color}12`, borderColor: `${color}30` },
            ]}
            onPress={onAdd}
          >
            <Feather name="plus" size={16} color={color} />
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function EmptyLine({ text }: { text: string }) {
  const colors = useColors();
  return (
    <Text
      style={[
        styles.emptyLine,
        { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
      ]}
    >
      {text}
    </Text>
  );
}

function EntryRow({
  title,
  subtitle,
  note,
  color,
  onDelete,
}: {
  title: string;
  subtitle: string;
  note?: string;
  color: string;
  onDelete?: () => void;
}) {
  const colors = useColors();
  return (
    <View style={[styles.entryRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.entryDot, { backgroundColor: color }]} />
      <View style={styles.entryText}>
        <Text
          style={[
            styles.entryTitle,
            { color: colors.text, fontFamily: "Inter_500Medium" },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            styles.entrySubtitle,
            { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
          ]}
        >
          {subtitle}
        </Text>
        {note ? (
          <Text
            style={[
              styles.entryNote,
              { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
            ]}
          >
            {note}
          </Text>
        ) : null}
      </View>
      {onDelete ? (
        <TouchableOpacity onPress={onDelete} hitSlop={8}>
          <Feather name="trash-2" size={16} color={colors.destructive} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  header: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    gap: 4,
  },
  headerKicker: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  headerTitle: {
    fontSize: 25,
    lineHeight: 30,
    textTransform: "capitalize",
  },
  headerText: {
    fontSize: 13,
    lineHeight: 18,
  },
  emptyCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    gap: 12,
    width: "100%",
    maxWidth: 420,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 21,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 18,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  primaryButtonText: {
    fontSize: 15,
  },
  scroll: {
    paddingHorizontal: 16,
    gap: 12,
  },
  heroCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 16,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  heroStatusGroup: {
    flex: 1,
    gap: 8,
  },
  heroMeta: {
    fontSize: 13,
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
  },
  statusText: {
    fontSize: 12,
  },
  exportButton: {
    height: 42,
    borderRadius: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  exportButtonText: {
    fontSize: 13,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 10,
  },
  metricCard: {
    flex: 1,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: "center",
    gap: 4,
  },
  metricValue: {
    fontSize: 26,
  },
  metricLabel: {
    fontSize: 12,
  },
  sectionCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sectionIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitleWrap: {
    flex: 1,
    gap: 2,
  },
  sectionTitle: {
    fontSize: 16,
  },
  sectionHint: {
    fontSize: 12,
  },
  addButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionBody: {
    paddingTop: 10,
  },
  emptyLine: {
    fontSize: 13,
    textAlign: "center",
    paddingVertical: 10,
  },
  entryRow: {
    flexDirection: "row",
    gap: 10,
    paddingVertical: 12,
    alignItems: "flex-start",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  entryDot: {
    width: 9,
    height: 9,
    borderRadius: 999,
    marginTop: 6,
  },
  entryText: {
    flex: 1,
    gap: 2,
  },
  entryTitle: {
    fontSize: 14,
  },
  entrySubtitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  entryNote: {
    fontSize: 12,
    lineHeight: 16,
  },
  visitorsCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 16,
  },
  visitorCounterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
  },
  counterButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  counterValue: {
    fontSize: 34,
    minWidth: 64,
    textAlign: "center",
  },
  finalizeButton: {
    minHeight: 54,
    borderRadius: 18,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  finalizeButtonText: {
    fontSize: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: "84%",
  },
  modalHandle: {
    width: 44,
    height: 5,
    borderRadius: 999,
    alignSelf: "center",
    marginTop: 10,
  },
  modalHeader: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalTitle: {
    fontSize: 18,
  },
  searchShell: {
    marginHorizontal: 18,
    marginBottom: 8,
    borderWidth: 1,
    borderRadius: 16,
    height: 48,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontSize: 14,
  },
  modalList: {
    paddingBottom: 18,
  },
  modalEmpty: {
    paddingHorizontal: 18,
    paddingVertical: 32,
  },
  modalEmptyText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  employeeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  employeeAvatar: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  employeeAvatarText: {
    fontSize: 15,
  },
  employeeTextWrap: {
    flex: 1,
    gap: 2,
  },
  employeeName: {
    fontSize: 14,
  },
  employeeMeta: {
    fontSize: 12,
  },
  modalBody: {
    paddingHorizontal: 18,
    paddingBottom: 22,
  },
  selectedEmployee: {
    fontSize: 16,
    marginBottom: 16,
  },
  fieldCaption: {
    fontSize: 13,
    marginBottom: 8,
  },
  timeShell: {
    height: 54,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 18,
  },
  timeInput: {
    flex: 1,
    fontSize: 22,
    letterSpacing: 1.2,
  },
  reasonList: {
    gap: 8,
  },
  reasonChip: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  reasonChipText: {
    flex: 1,
    fontSize: 14,
  },
  commentInput: {
    borderWidth: 1,
    borderRadius: 16,
    minHeight: 108,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    textAlignVertical: "top",
    marginBottom: 18,
  },
});
