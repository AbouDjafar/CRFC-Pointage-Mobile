import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, G, Rect, Text as SvgText } from "react-native-svg";

import { StatCard } from "@/components/StatCard";
import { useData } from "@/contexts/DataContext";
import { useColors } from "@/hooks/useColors";
import { buildReportAnalytics, formatMinutesToClock } from "@/utils/stats";

type PeriodMode = "7d" | "30d" | "90d" | "all";

function subtractDays(days: number) {
  const value = new Date();
  value.setDate(value.getDate() - days);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(
    value.getDate(),
  ).padStart(2, "0")}`;
}

export default function StatsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { reports, employees, absenceReasons } = useData();
  const [period, setPeriod] = useState<PeriodMode>("30d");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const threshold = useMemo(() => {
    if (period === "7d") return subtractDays(7);
    if (period === "30d") return subtractDays(30);
    if (period === "90d") return subtractDays(90);
    return null;
  }, [period]);

  const filteredReports = useMemo(() => {
    if (!threshold) return reports;
    return reports.filter((report) => report.date >= threshold);
  }, [reports, threshold]);

  const analytics = useMemo(
    () =>
      buildReportAnalytics({
        reports: filteredReports,
        employees,
        absenceReasons,
      }),
    [absenceReasons, employees, filteredReports],
  );

  const periodOptions: { key: PeriodMode; label: string }[] = [
    { key: "7d", label: "7 jours" },
    { key: "30d", label: "30 jours" },
    { key: "90d", label: "3 mois" },
    { key: "all", label: "Tout" },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Text style={[styles.title, { color: colors.text, fontFamily: "Inter_700Bold" }]}>
          Statistiques
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          Lecture consolidée des retards, absences et visiteurs
        </Text>
        <View style={styles.filterRow}>
          {periodOptions.map((option) => {
            const selected = option.key === period;
            return (
              <TouchableOpacity
                key={option.key}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: selected ? `${colors.primary}14` : colors.card,
                    borderColor: selected ? `${colors.primary}30` : colors.border,
                  },
                ]}
                onPress={() => setPeriod(option.key)}
              >
                <Text
                  style={[
                    styles.filterText,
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
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 24 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.kpiGrid}>
          <StatCard label="Rapports" value={analytics.reportCount} color={colors.primary} icon={<Feather name="file-text" size={16} color={colors.primary} />} />
          <StatCard label="Retards" value={analytics.totalLate} color={colors.late} icon={<Feather name="clock" size={16} color={colors.late} />} />
          <StatCard label="Absences" value={analytics.totalAbsence} color={colors.absent} icon={<Feather name="user-x" size={16} color={colors.absent} />} />
          <StatCard label="Visiteurs" value={analytics.totalVisitors} color={colors.secondary} icon={<Feather name="users" size={16} color={colors.secondary} />} />
          <StatCard label="Employes en retard" value={analytics.uniqueLateEmployees} color={colors.warning} icon={<Feather name="alert-circle" size={16} color={colors.warning} />} />
          <StatCard label="Employes absents" value={analytics.uniqueAbsentEmployees} color={colors.destructive} icon={<Feather name="user-minus" size={16} color={colors.destructive} />} />
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>Indicateurs clés</Text>
          <InsightRow label="Incidents totaux" value={`${analytics.totalIncidents}`} />
          <InsightRow label="Retard moyen" value={`${Math.round(analytics.averageLateMinutes)} min`} />
          <InsightRow label="Heure moyenne d'arrivée" value={formatMinutesToClock(analytics.averageArrivalMinutes)} />
          <InsightRow label="Volume cumule de retard" value={`${analytics.totalLateMinutes} min`} />
          <InsightRow
            label="Pic d'incidents"
            value={analytics.peakIncidentDay ? `${analytics.peakIncidentDay.incidentCount} le ${analytics.peakIncidentDay.date}` : "Aucune donnée"}
          />
        </View>

        {analytics.dailySeries.length > 0 ? (
          <ChartCard title="Retards et absences par jour">
            <GroupedBarChart
              points={analytics.dailySeries.slice(-10)}
              lateColor={colors.late}
              absenceColor={colors.absent}
              axisColor={colors.border}
              labelColor={colors.mutedForeground}
            />
          </ChartCard>
        ) : null}

        {analytics.reasonBreakdown.length > 0 ? (
          <ChartCard title="Répartition des motifs d'absence">
            <DonutCard
              items={analytics.reasonBreakdown.slice(0, 5).map((item, index) => ({
                label: item.label,
                value: item.count,
                color: [colors.absent, colors.secondary, colors.primary, colors.accent, colors.warning][index % 5],
              }))}
            />
          </ChartCard>
        ) : null}

        {analytics.topLateEmployees.length > 0 ? (
          <RankCard
            title="Employés les plus souvent en retard"
            items={analytics.topLateEmployees.slice(0, 5).map((item) => ({
              label: item.label,
              value: `${item.lateCount} fois`,
              subvalue: `Moyenne ${Math.round(item.averageLateMinutes)} min · Arrivée ${formatMinutesToClock(item.averageArrivalMinutes)}`,
              ratio: item.lateCount / analytics.topLateEmployees[0].lateCount,
            }))}
            barColor={colors.late}
          />
        ) : null}

        {analytics.topAbsentEmployees.length > 0 ? (
          <RankCard
            title="Employés les plus souvent absents"
            items={analytics.topAbsentEmployees.slice(0, 5).map((item) => ({
              label: item.label,
              value: `${item.absenceCount} fois`,
              subvalue: "Absences sur la période",
              ratio: item.absenceCount / analytics.topAbsentEmployees[0].absenceCount,
            }))}
            barColor={colors.absent}
          />
        ) : null}

        {analytics.reportCount === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="bar-chart-2" size={48} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: "Inter_700Bold" }]}>Aucune donnée</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Créez ou finalisez des rapports pour alimenter les graphiques.</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function InsightRow({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={styles.insightRow}>
      <Text style={[styles.insightLabel, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{label}</Text>
      <Text style={[styles.insightValue, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>{value}</Text>
    </View>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.cardTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>{title}</Text>
      {children}
    </View>
  );
}

function GroupedBarChart({
  points,
  lateColor,
  absenceColor,
  axisColor,
  labelColor,
}: {
  points: { date: string; lateCount: number; absenceCount: number }[];
  lateColor: string;
  absenceColor: string;
  axisColor: string;
  labelColor: string;
}) {
  const height = 180;
  const width = 320;
  const maxValue = Math.max(...points.map((point) => Math.max(point.lateCount, point.absenceCount)), 1);
  const columnWidth = width / points.length;
  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Rect x={0} y={height - 24} width={width} height={1} fill={axisColor} />
        {points.map((point, index) => {
          const xBase = index * columnWidth + 12;
          const lateHeight = (point.lateCount / maxValue) * 110;
          const absenceHeight = (point.absenceCount / maxValue) * 110;
          const label = point.date.slice(5).replace("-", "/");
          return (
            <G key={`${point.date}-${index}`}>
              <Rect x={xBase} y={height - 24 - lateHeight} width={10} height={lateHeight} rx={4} fill={lateColor} />
              <Rect x={xBase + 14} y={height - 24 - absenceHeight} width={10} height={absenceHeight} rx={4} fill={absenceColor} />
              <SvgText x={xBase + 12} y={height - 8} fontSize="9" fill={labelColor} textAnchor="middle">
                {label}
              </SvgText>
            </G>
          );
        })}
      </Svg>
      <View style={styles.legendRow}>
        <LegendDot label="Retards" color={lateColor} />
        <LegendDot label="Absences" color={absenceColor} />
      </View>
    </View>
  );
}

function DonutCard({
  items,
}: {
  items: { label: string; value: number; color: string }[];
}) {
  const colors = useColors();
  const total = items.reduce((sum, item) => sum + item.value, 0);
  let rotation = -90;
  return (
    <View style={styles.donutWrap}>
      <Svg width={150} height={150} viewBox="0 0 120 120">
        {items.map((item) => {
          const angle = total ? (item.value / total) * 360 : 0;
          const dash = `${(angle / 360) * 251.2} 251.2`;
          const currentRotation = rotation;
          rotation += angle;
          return (
            <Circle
              key={item.label}
              cx={60}
              cy={60}
              r={40}
              stroke={item.color}
              strokeWidth={16}
              fill="none"
              strokeDasharray={dash}
              strokeLinecap="round"
              transform={`rotate(${currentRotation} 60 60)`}
            />
          );
        })}
        <Circle cx={60} cy={60} r={26} fill={colors.card} />
        <SvgText x={60} y={58} fontSize="14" fill={colors.text} textAnchor="middle" fontWeight="700">
          {total}
        </SvgText>
        <SvgText x={60} y={73} fontSize="8" fill={colors.mutedForeground} textAnchor="middle">
          total
        </SvgText>
      </Svg>
      <View style={styles.donutLegend}>
        {items.map((item) => (
          <View key={item.label} style={styles.donutLegendRow}>
            <LegendDot label={item.label} color={item.color} />
            <Text style={[styles.donutLegendValue, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>{item.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function LegendDot({ label, color }: { label: string; color: string }) {
  const colors = useColors();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={[styles.legendText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{label}</Text>
    </View>
  );
}

function RankCard({
  title,
  items,
  barColor,
}: {
  title: string;
  items: { label: string; value: string; subvalue: string; ratio: number }[];
  barColor: string;
}) {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.cardTitle, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>{title}</Text>
      {items.map((item) => (
        <View key={`${title}-${item.label}`} style={styles.rankRow}>
          <View style={styles.rankText}>
            <Text style={[styles.rankLabel, { color: colors.text, fontFamily: "Inter_500Medium" }]} numberOfLines={1}>{item.label}</Text>
            <Text style={[styles.rankMeta, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{item.subvalue}</Text>
            <View style={[styles.progressTrack, { backgroundColor: colors.muted }]}>
              <View style={[styles.progressFill, { backgroundColor: barColor, width: `${Math.max(item.ratio * 100, 8)}%` }]} />
            </View>
          </View>
          <Text style={[styles.rankValue, { color: barColor, fontFamily: "Inter_700Bold" }]}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  title: { fontSize: 25 },
  subtitle: { fontSize: 13 },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filterChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  filterText: { fontSize: 12 },
  content: { paddingHorizontal: 16, gap: 12 },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: { borderRadius: 22, borderWidth: 1, padding: 16, gap: 12 },
  cardTitle: { fontSize: 16 },
  insightRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  insightLabel: { flex: 1, fontSize: 13 },
  insightValue: { fontSize: 13, textAlign: "right" },
  legendRow: { flexDirection: "row", gap: 16, justifyContent: "center", marginTop: 8 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 999 },
  legendText: { fontSize: 12 },
  donutWrap: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" },
  donutLegend: { flex: 1, gap: 8, minWidth: 150 },
  donutLegendRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  donutLegendValue: { fontSize: 13 },
  rankRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  rankText: { flex: 1, gap: 4 },
  rankLabel: { fontSize: 14 },
  rankMeta: { fontSize: 12, lineHeight: 17 },
  progressTrack: { height: 7, borderRadius: 999, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 999 },
  rankValue: { fontSize: 13, minWidth: 62, textAlign: "right" },
  emptyState: { alignItems: "center", justifyContent: "center", paddingVertical: 34, gap: 10 },
  emptyTitle: { fontSize: 20 },
  emptyText: { fontSize: 14, textAlign: "center", lineHeight: 20 },
});
