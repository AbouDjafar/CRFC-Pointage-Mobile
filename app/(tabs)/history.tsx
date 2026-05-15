import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ReportCard } from "@/components/ReportCard";
import { useAuth } from "@/contexts/AuthContext";
import { useData } from "@/contexts/DataContext";
import { useColors } from "@/hooks/useColors";
import { exportExcelToDownloads } from "@/utils/excelGenerator";

type FilterMode = "all" | "7d" | "30d" | "90d";

function subtractDays(days: number) {
  const value = new Date();
  value.setDate(value.getDate() - days);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(
    value.getDate(),
  ).padStart(2, "0")}`;
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, allUsers } = useAuth();
  const { ready, reports, employees, absenceReasons, deleteReport } = useData();

  const [filterMode, setFilterMode] = useState<FilterMode>("30d");
  const [filterStatus, setFilterStatus] = useState<"all" | "draft" | "finalized">("all");
  const [exporting, setExporting] = useState(false);

  const threshold = useMemo(() => {
    if (filterMode === "7d") return subtractDays(7);
    if (filterMode === "30d") return subtractDays(30);
    if (filterMode === "90d") return subtractDays(90);
    return null;
  }, [filterMode]);

  const filteredReports = useMemo(() => {
    let list = [...reports];
    if (threshold) {
      list = list.filter((report) => report.date >= threshold);
    }
    if (filterStatus === "draft") {
      list = list.filter((report) => !report.finalized);
    }
    if (filterStatus === "finalized") {
      list = list.filter((report) => report.finalized);
    }
    return list.sort((left, right) => right.date.localeCompare(left.date));
  }, [filterStatus, reports, threshold]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleDelete = (reportId: string) => {
    Alert.alert("Supprimer le rapport", "Ce rapport sera retire de l'historique.", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer",
        style: "destructive",
        onPress: async () => {
          await deleteReport(reportId);
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  const handleExport = async () => {
    if (filteredReports.length === 0) {
      Alert.alert("Aucune donnee", "Aucun rapport ne correspond a ce filtre.");
      return;
    }

    const sorted = [...filteredReports].sort((left, right) => left.date.localeCompare(right.date));
    const startLabel = sorted[0]?.date ?? "debut";
    const endLabel = sorted[sorted.length - 1]?.date ?? "fin";

    setExporting(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const result = await exportExcelToDownloads({
        reports: sorted,
        employees,
        absenceReasons,
        users: allUsers,
        startLabel,
        endLabel,
      });
      Alert.alert(
        "Synthese exportee",
        `${result.fileName} a ete enregistre dans Telechargements.`,
      );
    } catch (error: any) {
      Alert.alert(
        "Export impossible",
        error?.message || "Le fichier Excel n'a pas pu etre enregistre.",
      );
    } finally {
      setExporting(false);
    }
  };

  const periodOptions: { key: FilterMode; label: string }[] = [
    { key: "7d", label: "7 jours" },
    { key: "30d", label: "30 jours" },
    { key: "90d", label: "3 mois" },
    { key: "all", label: "Tout" },
  ];

  const statusOptions: { key: "all" | "draft" | "finalized"; label: string }[] = [
    { key: "all", label: "Tous" },
    { key: "draft", label: "Brouillons" },
    { key: "finalized", label: "Finalises" },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <Text
              style={[
                styles.headerTitle,
                { color: colors.text, fontFamily: "Inter_700Bold" },
              ]}
            >
              Historique
            </Text>
            <Text
              style={[
                styles.headerSubtitle,
                { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
              ]}
            >
              {filteredReports.length} rapport{filteredReports.length > 1 ? "s" : ""} visible
              {filteredReports.length > 1 ? "s" : ""}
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
            onPress={handleExport}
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
                  Excel
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.filterGroup}>
          <View style={styles.filterRow}>
            {periodOptions.map((option) => {
              const selected = option.key === filterMode;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? `${colors.primary}14` : colors.card,
                      borderColor: selected ? `${colors.primary}30` : colors.border,
                    },
                  ]}
                  onPress={() => setFilterMode(option.key)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color: selected ? colors.primary : colors.mutedForeground,
                        fontFamily: selected ? "Inter_600SemiBold" : "Inter_400Regular",
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.filterRow}>
            {statusOptions.map((option) => {
              const selected = option.key === filterStatus;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? `${colors.accent}20` : colors.card,
                      borderColor: selected ? `${colors.accent}45` : colors.border,
                    },
                  ]}
                  onPress={() => setFilterStatus(option.key)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color: selected ? colors.accentForeground : colors.mutedForeground,
                        fontFamily: selected ? "Inter_600SemiBold" : "Inter_400Regular",
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      {!ready ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : filteredReports.length === 0 ? (
        <View style={styles.centered}>
          <Feather name="archive" size={48} color={colors.border} />
          <Text
            style={[styles.emptyTitle, { color: colors.text, fontFamily: "Inter_700Bold" }]}
          >
            Aucun rapport
          </Text>
          <Text
            style={[
              styles.emptyText,
              { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
            ]}
          >
            Aucun rapport ne correspond aux filtres choisis.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredReports}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 24 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ReportCard
              report={item}
              onPress={() => router.push({ pathname: "/report/[id]", params: { id: item.id } })}
              onDelete={user?.role === "ADMIN" ? () => handleDelete(item.id) : undefined}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerTextWrap: {
    flex: 1,
    gap: 4,
  },
  headerTitle: {
    fontSize: 25,
  },
  headerSubtitle: {
    fontSize: 13,
  },
  exportButton: {
    minHeight: 42,
    borderRadius: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  exportButtonText: {
    fontSize: 13,
  },
  filterGroup: {
    gap: 8,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 12,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 20,
  },
  emptyText: {
    textAlign: "center",
    fontSize: 14,
    lineHeight: 20,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
});
