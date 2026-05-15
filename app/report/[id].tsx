import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { useColors } from "@/hooks/useColors";
import { formatLongFrenchDate } from "@/utils/date";
import { exportReportPdfToDownloads } from "@/utils/pdfGenerator";
import { getEmployeeLabel, getReasonLabel, getReportAuthorSummary } from "@/utils/report";

export default function ReportDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getUserById, user } = useAuth();
  const {
    reports,
    employees,
    absenceReasons,
    removeLateEntry,
    removeAbsenceEntry,
    finalizeReport,
    reopenReport,
  } = useData();

  const [exporting, setExporting] = useState(false);
  const report = useMemo(() => reports.find((item) => item.id === id), [id, reports]);
  const author = report ? getUserById(report.createdBy) : user;
  const authorSummary = getReportAuthorSummary(author);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  if (!report) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Feather name="alert-circle" size={52} color={colors.border} />
        <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: "Inter_700Bold" }]}>
          Rapport introuvable
        </Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backText, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>
            Retour
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isFinalized = report.finalized ?? report.status === "FINALIZED";

  const handleExport = async () => {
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
        `${result.fileName} a ete enregistre dans Telechargements.`,
      );
    } catch (error: any) {
      Alert.alert("Export impossible", error?.message || "Le PDF n'a pas pu etre cree.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 10 }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8} style={styles.backButton}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { color: colors.text, fontFamily: "Inter_700Bold" }]}>
            {formatLongFrenchDate(report.date)}
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            {authorSummary.authorName} · {authorSummary.authorJobTitle}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.exportButton, { backgroundColor: `${colors.secondary}10`, borderColor: `${colors.secondary}22` }]}
          onPress={handleExport}
          disabled={exporting}
        >
          {exporting ? <ActivityIndicator size="small" color={colors.secondary} /> : <Feather name="download" size={16} color={colors.secondary} />}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 22 }]} showsVerticalScrollIndicator={false}>
        <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.badge, { backgroundColor: isFinalized ? `${colors.success}16` : `${colors.warning}22`, borderColor: isFinalized ? `${colors.success}32` : `${colors.warning}36` }]}>
            <Feather name={isFinalized ? "check-circle" : "edit-2"} size={13} color={isFinalized ? colors.success : colors.warning} />
            <Text style={[styles.badgeText, { color: isFinalized ? colors.success : colors.warning, fontFamily: "Inter_600SemiBold" }]}>
              {isFinalized ? "Finalise" : "Brouillon"}
            </Text>
          </View>
          <Text style={[styles.meta, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Cree le {new Date(report.createdAt).toLocaleDateString("fr-FR")} · Modifie le {new Date(report.updatedAt).toLocaleDateString("fr-FR")}
          </Text>
        </View>

        <Section title="Retardataires" icon="clock" color={colors.late}>
          {report.lateEntries.length === 0 ? (
            <Text style={[styles.emptyLine, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Aucun retard enregistre.</Text>
          ) : (
            report.lateEntries.map((entry) => (
              <Row
                key={entry.id}
                title={getEmployeeLabel(entry.employeeId, employees)}
                subtitle={`Arrivee : ${entry.arrivalTime} · ${entry.minutesLate} min`}
                destructive={!isFinalized ? () => removeLateEntry(report.id, entry.id) : undefined}
              />
            ))
          )}
        </Section>

        <Section title="Absents" icon="user-x" color={colors.absent}>
          {report.absenceEntries.length === 0 ? (
            <Text style={[styles.emptyLine, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Aucune absence enregistree.</Text>
          ) : (
            report.absenceEntries.map((entry) => (
              <Row
                key={entry.id}
                title={getEmployeeLabel(entry.employeeId, employees)}
                subtitle={getReasonLabel(entry.reasonId, absenceReasons)}
                note={entry.comment}
                destructive={!isFinalized ? () => removeAbsenceEntry(report.id, entry.id) : undefined}
              />
            ))
          )}
        </Section>

        <View style={[styles.visitorsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.visitorsValue, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>
            {report.visitorCount}
          </Text>
          <Text style={[styles.visitorsLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            visiteur{report.visitorCount > 1 ? "s" : ""} enregistre{report.visitorCount > 1 ? "s" : ""}
          </Text>
        </View>

        {!isFinalized ? (
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.success }]} onPress={() => finalizeReport(report.id)}>
            <Feather name="check-circle" size={18} color="#FFFFFF" />
            <Text style={[styles.actionText, { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" }]}>Finaliser</Text>
          </TouchableOpacity>
        ) : user?.role === "ADMIN" ? (
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.secondary }]} onPress={() => reopenReport(report.id)}>
            <Feather name="rotate-ccw" size={18} color="#FFFFFF" />
            <Text style={[styles.actionText, { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" }]}>Reouvrir le rapport</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Section({
  title,
  icon,
  color,
  children,
}: {
  title: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  children: React.ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIcon, { backgroundColor: `${color}14` }]}>
          <Feather name={icon} size={16} color={color} />
        </View>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

function Row({
  title,
  subtitle,
  note,
  destructive,
}: {
  title: string;
  subtitle: string;
  note?: string;
  destructive?: () => void;
}) {
  const colors = useColors();
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: colors.text, fontFamily: "Inter_500Medium" }]}>{title}</Text>
        <Text style={[styles.rowSubtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{subtitle}</Text>
        {note ? <Text style={[styles.rowNote, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{note}</Text> : null}
      </View>
      {destructive ? (
        <TouchableOpacity onPress={destructive} hitSlop={8}>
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
    gap: 12,
    padding: 24,
  },
  emptyTitle: { fontSize: 20 },
  backText: { fontSize: 15 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTextWrap: { flex: 1, gap: 4 },
  title: { fontSize: 22, textTransform: "capitalize" },
  subtitle: { fontSize: 13 },
  exportButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { padding: 16, gap: 12 },
  statusCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  badge: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  badgeText: { fontSize: 12 },
  meta: { fontSize: 12 },
  section: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: { fontSize: 16 },
  emptyLine: { fontSize: 13 },
  row: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 14 },
  rowSubtitle: { fontSize: 12, lineHeight: 17 },
  rowNote: { fontSize: 12, lineHeight: 16 },
  visitorsCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
    alignItems: "center",
    gap: 6,
  },
  visitorsValue: { fontSize: 36 },
  visitorsLabel: { fontSize: 13, textAlign: "center" },
  actionButton: {
    minHeight: 52,
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  actionText: { fontSize: 15 },
});
