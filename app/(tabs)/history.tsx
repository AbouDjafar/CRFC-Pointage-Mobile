import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert, FlatList, Platform, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReportCard } from '@/components/ReportCard';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { useColors } from '@/hooks/useColors';
import { exportExcel } from '@/utils/excelGenerator';

type FilterMode = 'all' | '7d' | '30d' | '90d';

function subtractDays(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { reports, employees, absenceReasons, deleteReport } = useData();
  const router = useRouter();

  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'finalized' | 'draft'>('all');
  const [exportLoading, setExportLoading] = useState(false);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const dateThreshold = useMemo(() => {
    if (filterMode === '7d') return subtractDays(7);
    if (filterMode === '30d') return subtractDays(30);
    if (filterMode === '90d') return subtractDays(90);
    return null;
  }, [filterMode]);

  const filtered = useMemo(() => {
    let list = [...reports];
    if (dateThreshold) list = list.filter((r) => r.date >= dateThreshold!);
    if (filterStatus === 'finalized') list = list.filter((r) => r.status === 'FINALIZED');
    if (filterStatus === 'draft') list = list.filter((r) => r.status === 'DRAFT');
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [reports, dateThreshold, filterStatus]);

  const periodStart = dateThreshold ?? (reports.length > 0 ? [...reports].sort((a, b) => a.date.localeCompare(b.date))[0]?.date ?? today() : today());
  const periodEnd = today();

  const handleDelete = (id: string) => {
    Alert.alert('Supprimer', 'Supprimer ce rapport définitivement ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: async () => { await deleteReport(id); await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); },
      },
    ]);
  };

  const handleExportExcel = async () => {
    if (filtered.length === 0) {
      Alert.alert('Aucune donnée', 'Aucun rapport à exporter pour cette période.');
      return;
    }
    if (!user) return;
    setExportLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const result = await exportExcel({ reports: filtered, employees, absenceReasons, author: user, periodStart, periodEnd });
    setExportLoading(false);
    if (!result.success && result.error) Alert.alert('Erreur', result.error);
  };

  const periodFilters: { key: FilterMode; label: string }[] = [
    { key: 'all', label: 'Tout' },
    { key: '7d', label: '7j' },
    { key: '30d', label: '30j' },
    { key: '90d', label: '3 mois' },
  ];

  const statusFilters: { key: 'all' | 'finalized' | 'draft'; label: string }[] = [
    { key: 'all', label: 'Tous' },
    { key: 'finalized', label: 'Finalisés' },
    { key: 'draft', label: 'Brouillons' },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: topPad + 12 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: '#fff', fontFamily: 'Inter_700Bold' }]}>Historique</Text>
            <Text style={[styles.subtitle, { color: 'rgba(255,255,255,0.6)', fontFamily: 'Inter_400Regular' }]}>
              {filtered.length} rapport{filtered.length !== 1 ? 's' : ''} affiché{filtered.length !== 1 ? 's' : ''}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.exportBtn, { backgroundColor: 'rgba(255,255,255,0.15)', opacity: exportLoading ? 0.6 : 1 }]}
            onPress={handleExportExcel} disabled={exportLoading} activeOpacity={0.8}
          >
            <Feather name="download" size={16} color="#fff" />
            <Text style={[styles.exportBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>
              {exportLoading ? '...' : 'Excel'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.filtersContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.filterRow}>
          {periodFilters.map((f) => (
            <TouchableOpacity key={f.key}
              style={[styles.filterChip, { borderColor: filterMode === f.key ? colors.primary : 'transparent', backgroundColor: filterMode === f.key ? colors.primary + '12' : colors.muted }]}
              onPress={() => setFilterMode(f.key)} activeOpacity={0.7}
            >
              <Text style={[styles.filterText, { color: filterMode === f.key ? colors.primary : colors.mutedForeground, fontFamily: filterMode === f.key ? 'Inter_600SemiBold' : 'Inter_400Regular' }]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          {statusFilters.map((f) => (
            <TouchableOpacity key={f.key}
              style={[styles.filterChip, { borderColor: filterStatus === f.key ? colors.accent : 'transparent', backgroundColor: filterStatus === f.key ? colors.accent + '15' : colors.muted }]}
              onPress={() => setFilterStatus(f.key)} activeOpacity={0.7}
            >
              <Text style={[styles.filterText, { color: filterStatus === f.key ? colors.accent : colors.mutedForeground, fontFamily: filterStatus === f.key ? 'Inter_600SemiBold' : 'Inter_400Regular' }]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="archive" size={52} color={colors.border} />
          <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}>Aucun rapport</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
            Aucun rapport ne correspond aux filtres sélectionnés
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(r) => r.id}
          contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 96 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ReportCard
              report={item} employees={employees}
              onPress={() => router.push({ pathname: '/report/[id]', params: { id: item.id } })}
              onDelete={user?.role === 'ADMIN' ? () => handleDelete(item.id) : undefined}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 22 },
  subtitle: { fontSize: 13, marginTop: 2 },
  exportBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  exportBtnText: { fontSize: 13 },
  filtersContainer: { borderBottomWidth: StyleSheet.hairlineWidth },
  filterRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, gap: 6, flexWrap: 'wrap' },
  filterChip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, borderWidth: 1.5 },
  filterText: { fontSize: 13 },
  divider: { width: 1, height: 20, marginHorizontal: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 40 },
  emptyTitle: { fontSize: 18 },
  emptyText: { fontSize: 14, textAlign: 'center' },
  list: { padding: 16 },
});
