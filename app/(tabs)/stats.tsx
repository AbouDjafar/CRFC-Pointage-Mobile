import { Feather } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatCard } from '@/components/StatCard';
import { useData } from '@/contexts/DataContext';
import { useColors } from '@/hooks/useColors';

type PeriodMode = 'all' | '7d' | '30d' | '90d';

function subtractDays(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function StatsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { reports, employees, absenceReasons } = useData();

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const [period, setPeriod] = useState<PeriodMode>('30d');

  const threshold = useMemo(() => {
    if (period === '7d') return subtractDays(7);
    if (period === '30d') return subtractDays(30);
    if (period === '90d') return subtractDays(90);
    return null;
  }, [period]);

  const filteredReports = useMemo(() => {
    if (!threshold) return reports;
    return reports.filter((r) => r.date >= threshold);
  }, [reports, threshold]);

  const stats = useMemo(() => {
    const totalLate = filteredReports.reduce((s, r) => s + r.lateEntries.length, 0);
    const totalAbsent = filteredReports.reduce((s, r) => s + r.absenceEntries.length, 0);
    const totalVisitors = filteredReports.reduce((s, r) => s + r.visitorCount, 0);
    const totalDays = filteredReports.length;
    const totalLateMin = filteredReports.reduce((s, r) => s + r.lateEntries.reduce((a, e) => a + e.minutesLate, 0), 0);
    const finalized = filteredReports.filter((r) => r.status === 'FINALIZED').length;

    const lateCountByEmp: Record<string, number> = {};
    const absentCountByEmp: Record<string, number> = {};
    const reasonCounts: Record<string, number> = {};

    for (const r of filteredReports) {
      for (const e of r.lateEntries) {
        lateCountByEmp[e.employeeId] = (lateCountByEmp[e.employeeId] ?? 0) + 1;
      }
      for (const e of r.absenceEntries) {
        absentCountByEmp[e.employeeId] = (absentCountByEmp[e.employeeId] ?? 0) + 1;
        reasonCounts[e.reasonId] = (reasonCounts[e.reasonId] ?? 0) + 1;
      }
    }

    const topLate = Object.entries(lateCountByEmp).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([id, count]) => ({ id, name: employees.find((e) => e.id === id)?.fullName ?? 'Inconnu', count }));
    const topAbsent = Object.entries(absentCountByEmp).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([id, count]) => ({ id, name: employees.find((e) => e.id === id)?.fullName ?? 'Inconnu', count }));
    const topReasons = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([id, count]) => ({ id, name: absenceReasons.find((r) => r.id === id)?.label ?? 'Inconnu', count }));

    const last7 = [...filteredReports].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7).reverse();

    return {
      totalLate,
      totalAbsent,
      totalVisitors,
      totalDays,
      totalLateMin,
      finalized,
      topLate,
      topAbsent,
      topReasons,
      maxLateCount: Math.max(...topLate.map((e) => e.count), 1),
      maxAbsentCount: Math.max(...topAbsent.map((e) => e.count), 1),
      maxReasonCount: Math.max(...topReasons.map((e) => e.count), 1),
      maxVisitors: Math.max(...last7.map((r) => r.visitorCount), 1),
      maxEvents: Math.max(...last7.map((r) => r.lateEntries.length + r.absenceEntries.length), 1),
      last7,
      avgLate: totalDays > 0 ? (totalLate / totalDays).toFixed(1) : '0.0',
      avgAbsent: totalDays > 0 ? (totalAbsent / totalDays).toFixed(1) : '0.0',
      avgLateMin: totalLate > 0 ? Math.round(totalLateMin / totalLate) : 0,
    };
  }, [filteredReports, employees, absenceReasons]);

  const periodFilters: { key: PeriodMode; label: string }[] = [
    { key: '7d', label: '7 jours' },
    { key: '30d', label: '30 jours' },
    { key: '90d', label: '3 mois' },
    { key: 'all', label: 'Tout' },
  ];

  const globalTotal = Math.max(stats.totalLate + stats.totalAbsent + stats.totalVisitors, 1);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: topPad + 12 }]}>
        <Text style={[styles.title, { color: '#fff', fontFamily: 'Inter_700Bold' }]}>Statistiques</Text>
        <Text style={[styles.subtitle, { color: 'rgba(255,255,255,0.6)', fontFamily: 'Inter_400Regular' }]}>
          {stats.totalDays} rapport{stats.totalDays !== 1 ? 's' : ''} analyse{stats.totalDays !== 1 ? 's' : ''} · {stats.finalized} finalise{stats.finalized !== 1 ? 's' : ''}
        </Text>
        <View style={styles.periodRow}>
          {periodFilters.map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[styles.periodChip, {
                backgroundColor: period === f.key ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.1)',
                borderColor: period === f.key ? 'rgba(255,255,255,0.6)' : 'transparent',
                borderWidth: 1,
              }]}
              onPress={() => setPeriod(f.key)}
              activeOpacity={0.7}
            >
              <Text style={[styles.periodText, { color: period === f.key ? '#fff' : 'rgba(255,255,255,0.65)', fontFamily: period === f.key ? 'Inter_600SemiBold' : 'Inter_400Regular' }]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 104 }]}>
        <View style={styles.kpiRow}>
          <StatCard label="Retards" value={stats.totalLate} color={colors.late} icon={<Feather name="clock" size={16} color={colors.late} />} />
          <StatCard label="Absences" value={stats.totalAbsent} color={colors.absent} icon={<Feather name="user-x" size={16} color={colors.absent} />} />
          <StatCard label="Visiteurs" value={stats.totalVisitors} color={colors.primary} icon={<Feather name="users" size={16} color={colors.primary} />} />
          <StatCard label="Jours" value={stats.totalDays} color={colors.brand} icon={<Feather name="calendar" size={16} color={colors.brand} />} />
        </View>

        <View style={styles.row2}>
          <InfoCard label="Moy. retards/jour" value={stats.avgLate} color={colors.late} colors={colors} />
          <InfoCard label="Moy. absences/jour" value={stats.avgAbsent} color={colors.absent} colors={colors} />
          <InfoCard label="Retard moy. (min)" value={`${stats.avgLateMin}`} color={colors.warning} colors={colors} />
        </View>

        {stats.totalLateMin > 0 && (
          <View style={[styles.infoRow, { backgroundColor: colors.late + '10', borderColor: colors.late + '25' }]}>
            <Feather name="alert-circle" size={16} color={colors.late} />
            <Text style={[styles.infoText, { color: colors.late, fontFamily: 'Inter_500Medium' }]}>
              Total retard cumule : {stats.totalLateMin} min ({Math.floor(stats.totalLateMin / 60)}h{stats.totalLateMin % 60 > 0 ? `${stats.totalLateMin % 60}min` : ''})
            </Text>
          </View>
        )}

        {stats.last7.length > 0 && (
          <ChartCard title="Activite recente" colors={colors}>
            <View style={styles.chartArea}>
              {stats.last7.map((r) => {
                const [, month, day] = r.date.split('-');
                return (
                  <View key={r.id} style={styles.barCol}>
                    <View style={styles.barGroup}>
                      <View style={[styles.bar, { height: Math.max(4, 80 * (r.lateEntries.length / stats.maxEvents)), backgroundColor: colors.late }]} />
                      <View style={[styles.bar, { height: Math.max(4, 80 * (r.absenceEntries.length / stats.maxEvents)), backgroundColor: colors.absent }]} />
                    </View>
                    <Text style={[styles.barLabel, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{day}/{month}</Text>
                  </View>
                );
              })}
            </View>
            <View style={styles.legend}>
              <Legend label="Retards" color={colors.late} colors={colors} />
              <Legend label="Absences" color={colors.absent} colors={colors} />
            </View>
          </ChartCard>
        )}

        {stats.last7.length > 0 && (
          <ChartCard title="Visiteurs recents" colors={colors}>
            <View style={styles.visitorChartArea}>
              {stats.last7.map((r) => {
                const [, month, day] = r.date.split('-');
                return (
                  <View key={`${r.id}-visitors`} style={styles.barCol}>
                    <View style={[styles.visitorBar, { height: Math.max(6, 92 * (r.visitorCount / stats.maxVisitors)), backgroundColor: colors.primary }]} />
                    <Text style={[styles.barLabel, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{day}/{month}</Text>
                  </View>
                );
              })}
            </View>
          </ChartCard>
        )}

        <ChartCard title="Repartition globale" colors={colors}>
          <StackMetric label="Retards" value={stats.totalLate} total={globalTotal} color={colors.late} colors={colors} />
          <StackMetric label="Absences" value={stats.totalAbsent} total={globalTotal} color={colors.absent} colors={colors} />
          <StackMetric label="Visiteurs" value={stats.totalVisitors} total={globalTotal} color={colors.primary} colors={colors} />
        </ChartCard>

        {stats.topLate.length > 0 && (
          <RankCard title="Top retardataires" data={stats.topLate} maxCount={stats.maxLateCount} color={colors.late} label="retards" colors={colors} />
        )}
        {stats.topAbsent.length > 0 && (
          <RankCard title="Top absents" data={stats.topAbsent} maxCount={stats.maxAbsentCount} color={colors.absent} label="absences" colors={colors} />
        )}
        {stats.topReasons.length > 0 && (
          <RankCard title="Motifs d'absence" data={stats.topReasons} maxCount={stats.maxReasonCount} color={colors.primary} label="fois" colors={colors} />
        )}

        {filteredReports.length === 0 && (
          <View style={styles.emptyState}>
            <Feather name="bar-chart-2" size={52} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}>Aucune donnee</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
              Aucun rapport disponible pour cette periode
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Legend({ label, color, colors }: { label: string; color: string; colors: any }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={[styles.legendText, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{label}</Text>
    </View>
  );
}

function InfoCard({ label, value, color, colors }: { label: string; value: string; color: string; colors: any }) {
  return (
    <View style={[infoStyles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[infoStyles.value, { color, fontFamily: 'Inter_700Bold' }]}>{value}</Text>
      <Text style={[infoStyles.label, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{label}</Text>
    </View>
  );
}

function ChartCard({ title, children, colors }: { title: string; children: React.ReactNode; colors: any }) {
  return (
    <View style={[chartStyles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[chartStyles.title, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}>{title}</Text>
      {children}
    </View>
  );
}

function RankCard({ title, data, maxCount, color, label, colors }: { title: string; data: { id: string; name: string; count: number }[]; maxCount: number; color: string; label: string; colors: any }) {
  return (
    <View style={[rankStyles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[rankStyles.title, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}>{title}</Text>
      {data.map((item, i) => (
        <View key={item.id} style={rankStyles.row}>
          <Text style={[rankStyles.rank, { color: colors.mutedForeground, fontFamily: 'Inter_700Bold' }]}>{i + 1}</Text>
          <View style={rankStyles.nameCol}>
            <Text style={[rankStyles.name, { color: colors.text, fontFamily: 'Inter_500Medium' }]} numberOfLines={1}>{item.name}</Text>
            <View style={[rankStyles.bar, { backgroundColor: colors.border }]}>
              <View style={[rankStyles.fill, { backgroundColor: color, width: `${(item.count / maxCount) * 100}%` as any }]} />
            </View>
          </View>
          <Text style={[rankStyles.count, { color, fontFamily: 'Inter_700Bold' }]}>{item.count} {label}</Text>
        </View>
      ))}
    </View>
  );
}

function StackMetric({ label, value, total, color, colors }: { label: string; value: number; total: number; color: string; colors: any }) {
  return (
    <View style={styles.stackMetric}>
      <View style={styles.stackMetricRow}>
        <Text style={{ color: colors.text, fontFamily: 'Inter_500Medium', fontSize: 14 }}>{label}</Text>
        <Text style={{ color, fontFamily: 'Inter_700Bold', fontSize: 14 }}>{value}</Text>
      </View>
      <View style={[styles.stackRail, { backgroundColor: colors.border }]}>
        <View style={[styles.stackFill, { width: `${Math.max(8, Math.round((value / total) * 100))}%` as any, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 22 },
  subtitle: { fontSize: 13, marginTop: 2 },
  periodRow: { flexDirection: 'row', gap: 6, marginTop: 12, flexWrap: 'wrap' },
  periodChip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16 },
  periodText: { fontSize: 13 },
  scroll: { padding: 16, gap: 12 },
  kpiRow: { flexDirection: 'row', gap: 8 },
  row2: { flexDirection: 'row', gap: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, padding: 14 },
  infoText: { fontSize: 13, flex: 1 },
  chartArea: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 100, marginBottom: 8 },
  visitorChartArea: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 112, marginBottom: 8 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barGroup: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, flex: 1, width: '100%', justifyContent: 'center' },
  bar: { width: 10, borderRadius: 4, minHeight: 4 },
  visitorBar: { width: 18, borderRadius: 6, minHeight: 6 },
  barLabel: { fontSize: 10 },
  legend: { flexDirection: 'row', gap: 16, justifyContent: 'center', marginTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12 },
  stackMetric: { gap: 6, marginBottom: 14 },
  stackMetricRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stackRail: { height: 10, borderRadius: 999, overflow: 'hidden' },
  stackFill: { height: '100%', borderRadius: 999 },
  emptyState: { alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 40 },
  emptyTitle: { fontSize: 18 },
  emptyText: { fontSize: 14, textAlign: 'center' },
});

const infoStyles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 1, padding: 14, alignItems: 'center', flex: 1 },
  value: { fontSize: 20 },
  label: { fontSize: 11, marginTop: 2, textAlign: 'center' },
});

const chartStyles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 1, padding: 16 },
  title: { fontSize: 15, marginBottom: 14 },
});

const rankStyles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 1, padding: 16 },
  title: { fontSize: 15, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  rank: { fontSize: 16, width: 20, textAlign: 'center' },
  nameCol: { flex: 1, gap: 4 },
  name: { fontSize: 14 },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  count: { fontSize: 13, minWidth: 58, textAlign: 'right' },
});
