import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { DailyReport, Employee } from '@/types';
import { useColors } from '@/hooks/useColors';

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

interface ReportCardProps {
  report: DailyReport;
  employees: Employee[];
  onPress: () => void;
  onDelete?: () => void;
}

export function ReportCard({ report, employees, onPress, onDelete }: ReportCardProps) {
  const colors = useColors();
  const isFinalized = report.status === 'FINALIZED';
  const totalLateMin = report.lateEntries.reduce((s, e) => s + e.minutesLate, 0);

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: isFinalized ? colors.success + '30' : colors.border }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.header}>
        <View style={styles.dateRow}>
          <Text style={[styles.date, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}>
            {formatDate(report.date)}
          </Text>
          <View style={[
            styles.badge,
            isFinalized
              ? { backgroundColor: colors.success + '20', borderColor: colors.success + '40' }
              : { backgroundColor: colors.warning + '20', borderColor: colors.warning + '40' },
          ]}>
            <Feather name={isFinalized ? 'check-circle' : 'edit-2'} size={11} color={isFinalized ? colors.success : colors.warning} />
            <Text style={[styles.badgeText, { color: isFinalized ? colors.success : colors.warning, fontFamily: 'Inter_600SemiBold' }]}>
              {isFinalized ? 'Finalisé' : 'Brouillon'}
            </Text>
          </View>
        </View>
        {onDelete && (
          <TouchableOpacity onPress={onDelete} hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}>
            <Feather name="trash-2" size={16} color={colors.destructive} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.stats}>
        <StatPill icon="clock" label={`${report.lateEntries.length} retard${report.lateEntries.length !== 1 ? 's' : ''}`} color={colors.late} />
        {totalLateMin > 0 && (
          <StatPill icon="alert-circle" label={`${totalLateMin} min`} color={colors.late} />
        )}
        <StatPill icon="user-x" label={`${report.absenceEntries.length} absent${report.absenceEntries.length !== 1 ? 's' : ''}`} color={colors.absent} />
        <StatPill icon="users" label={`${report.visitorCount} visiteur${report.visitorCount !== 1 ? 's' : ''}`} color={colors.primary} />
      </View>
    </TouchableOpacity>
  );
}

function StatPill({ icon, label, color }: { icon: string; label: string; color: string }) {
  const colors = useColors();
  return (
    <View style={[styles.statPill, { backgroundColor: color + '15' }]}>
      <Feather name={icon as any} size={12} color={color} />
      <Text style={[styles.statText, { color, fontFamily: 'Inter_600SemiBold' }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, padding: 14, borderWidth: 1, marginBottom: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  dateRow: { flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  date: { fontSize: 14, textTransform: 'capitalize' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, borderWidth: 1 },
  badgeText: { fontSize: 11 },
  stats: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  statPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  statText: { fontSize: 12 },
});
