import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { DailyReport } from "@/types";
import { formatLongFrenchDate } from "@/utils/date";

interface ReportCardProps {
  report: DailyReport & { finalized?: boolean };
  onPress: () => void;
  onDelete?: () => void;
}

export function ReportCard({ report, onPress, onDelete }: ReportCardProps) {
  const colors = useColors();
  const finalized = report.finalized ?? report.status === "FINALIZED";

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.82}
    >
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Text
            style={[styles.title, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}
          >
            {formatLongFrenchDate(report.date)}
          </Text>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: finalized ? `${colors.success}16` : `${colors.warning}20`,
                borderColor: finalized ? `${colors.success}30` : `${colors.warning}35`,
              },
            ]}
          >
            <Feather
              name={finalized ? "check-circle" : "edit-2"}
              size={12}
              color={finalized ? colors.success : colors.warning}
            />
            <Text
              style={[
                styles.badgeText,
                {
                  color: finalized ? colors.success : colors.warning,
                  fontFamily: "Inter_600SemiBold",
                },
              ]}
            >
              {finalized ? "Finalise" : "Brouillon"}
            </Text>
          </View>
        </View>
        {onDelete ? (
          <TouchableOpacity onPress={onDelete} hitSlop={8}>
            <Feather name="trash-2" size={16} color={colors.destructive} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.pillRow}>
        <View style={[styles.pill, { backgroundColor: `${colors.late}14` }]}>
          <Feather name="clock" size={12} color={colors.late} />
          <Text
            style={[styles.pillText, { color: colors.late, fontFamily: "Inter_600SemiBold" }]}
          >
            {report.lateEntries.length} retard{report.lateEntries.length > 1 ? "s" : ""}
          </Text>
        </View>
        <View style={[styles.pill, { backgroundColor: `${colors.absent}14` }]}>
          <Feather name="user-x" size={12} color={colors.absent} />
          <Text
            style={[
              styles.pillText,
              { color: colors.absent, fontFamily: "Inter_600SemiBold" },
            ]}
          >
            {report.absenceEntries.length} absence{report.absenceEntries.length > 1 ? "s" : ""}
          </Text>
        </View>
        <View style={[styles.pill, { backgroundColor: `${colors.primary}14` }]}>
          <Feather name="users" size={12} color={colors.primary} />
          <Text
            style={[
              styles.pillText,
              { color: colors.primary, fontFamily: "Inter_600SemiBold" },
            ]}
          >
            {report.visitorCount} visiteur{report.visitorCount > 1 ? "s" : ""}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    marginBottom: 10,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  titleWrap: {
    flex: 1,
    gap: 8,
  },
  title: {
    fontSize: 15,
    textTransform: "capitalize",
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
  badgeText: {
    fontSize: 12,
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  pillText: {
    fontSize: 12,
  },
});
