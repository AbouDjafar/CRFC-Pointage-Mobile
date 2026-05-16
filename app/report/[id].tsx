import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator, Alert, Platform, ScrollView,
  StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth, userFullName } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { useColors } from '@/hooks/useColors';
import { generateAndSharePDF } from '@/utils/pdfGenerator';

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export default function ReportDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { reports, employees, absenceReasons, removeLateEntry, removeAbsenceEntry, finalizeReport, reopenReport, deleteReport } = useData();
  const { user, getUserById } = useAuth();

  const [pdfLoading, setPdfLoading] = useState(false);

  const report = useMemo(() => reports.find((r) => r.id === id), [reports, id]);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const getEmployeeName = (empId: string) => employees.find((e) => e.id === empId)?.fullName ?? 'Inconnu';
  const getReasonLabel = (rId: string) => absenceReasons.find((r) => r.id === rId)?.label ?? 'Inconnu';

  const author = useMemo(() => report ? getUserById(report.createdBy) : undefined, [report, getUserById]);
  const authorName = author ? userFullName(author) : 'Agent';

  const handleSharePDF = async () => {
    if (!report || !user) return;
    setPdfLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const pdfAuthor = author ?? user;
    const result = await generateAndSharePDF({ report, employees, absenceReasons, author: pdfAuthor });
    setPdfLoading(false);
    if (!result.success) Alert.alert('Erreur', result.error ?? 'Impossible de générer le PDF.');
  };

  const handleFinalize = () => {
    if (!report) return;
    Alert.alert('Finaliser', 'Confirmer la finalisation de ce rapport ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Finaliser', onPress: async () => { await finalizeReport(report.id); await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } },
    ]);
  };

  const handleReopen = () => {
    if (!report || user?.role !== 'ADMIN') return;
    Alert.alert('Réouvrir', 'Remettre ce rapport en brouillon ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Réouvrir', onPress: async () => { await reopenReport(report.id); await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } },
    ]);
  };

  const handleDelete = () => {
    if (!report || user?.role !== 'ADMIN') return;
    Alert.alert('Supprimer', 'Supprimer ce rapport définitivement ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: async () => { await deleteReport(report.id); router.back(); },
      },
    ]);
  };

  const handleDeleteLate = (entryId: string) => {
    if (!report || report.status === 'FINALIZED') return;
    Alert.alert('Supprimer', 'Retirer ce retardataire ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => removeLateEntry(report.id, entryId) },
    ]);
  };

  const handleDeleteAbsent = (entryId: string) => {
    if (!report || report.status === 'FINALIZED') return;
    Alert.alert('Supprimer', 'Retirer cet absent ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => removeAbsenceEntry(report.id, entryId) },
    ]);
  };

  if (!report) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Feather name="alert-circle" size={48} color={colors.border} />
        <Text style={[styles.notFound, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}>Rapport introuvable</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[{ color: colors.primary, fontFamily: 'Inter_500Medium', fontSize: 16 }]}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isFinalized = report.status === 'FINALIZED';
  const totalLateMin = report.lateEntries.reduce((s, e) => s + e.minutesLate, 0);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: topPad + 8 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} hitSlop={8}>
            <Feather name="arrow-left" size={20} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerDate, { color: '#fff', fontFamily: 'Inter_700Bold' }]} numberOfLines={2}>
              {formatDate(report.date)}
            </Text>
            <View style={styles.headerBadgeRow}>
              <View style={[styles.headerBadge, isFinalized
                ? { backgroundColor: colors.success + '30', borderColor: colors.success + '60' }
                : { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.3)' }
              ]}>
                <Feather name={isFinalized ? 'check-circle' : 'edit-2'} size={10} color={isFinalized ? colors.success : '#fff'} />
                <Text style={[styles.headerBadgeText, { color: isFinalized ? colors.success : '#fff', fontFamily: 'Inter_600SemiBold' }]}>
                  {isFinalized ? 'Finalisé' : 'Brouillon'}
                </Text>
              </View>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.pdfBtn, { backgroundColor: 'rgba(255,255,255,0.15)', opacity: pdfLoading ? 0.6 : 1 }]}
            onPress={handleSharePDF} disabled={pdfLoading} activeOpacity={0.8}
          >
            {pdfLoading ? <ActivityIndicator size="small" color="#fff" /> : <Feather name="share-2" size={18} color="#fff" />}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 96 }]}>
        <View style={[styles.metaCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <MetaRow icon="user" label="Rédigé par" value={authorName} colors={colors} />
          {author?.jobTitle ? <MetaRow icon="briefcase" label="Fonction" value={author.jobTitle} colors={colors} /> : null}
          <MetaRow icon="clock" label="Modifié le" value={new Date(report.updatedAt).toLocaleString('fr-FR')} colors={colors} />
        </View>

        <SectionCard title="Retardataires" count={report.lateEntries.length} color={colors.late} icon="clock" colors={colors}>
          {report.lateEntries.length === 0 ? (
            <EmptySection text="Aucun retardataire" colors={colors} />
          ) : report.lateEntries.map((entry) => (
            <EntryRow key={entry.id}
              primary={getEmployeeName(entry.employeeId)}
              secondary={`Arrivée : ${entry.arrivalTime}${entry.minutesLate > 0 ? `  •  ${entry.minutesLate} min de retard` : ''}`}
              color={colors.late} colors={colors}
              onDelete={isFinalized ? undefined : () => handleDeleteLate(entry.id)}
            />
          ))}
          {totalLateMin > 0 && (
            <Text style={[styles.totalLate, { color: colors.late, fontFamily: 'Inter_500Medium' }]}>
              Total retard : {totalLateMin} min
            </Text>
          )}
        </SectionCard>

        <SectionCard title="Absents" count={report.absenceEntries.length} color={colors.absent} icon="user-x" colors={colors}>
          {report.absenceEntries.length === 0 ? (
            <EmptySection text="Aucun absent" colors={colors} />
          ) : report.absenceEntries.map((entry) => (
            <EntryRow key={entry.id}
              primary={getEmployeeName(entry.employeeId)}
              secondary={getReasonLabel(entry.reasonId)}
              note={entry.comment}
              color={colors.absent} colors={colors}
              onDelete={isFinalized ? undefined : () => handleDeleteAbsent(entry.id)}
            />
          ))}
        </SectionCard>

        <View style={[styles.visitorsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.visitorsHeader}>
            <Feather name="users" size={16} color={colors.primary} />
            <Text style={[styles.visitorsLabel, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}>Visiteurs</Text>
          </View>
          <Text style={[styles.visitorsCount, { color: colors.primary, fontFamily: 'Inter_700Bold' }]}>
            {report.visitorCount}
          </Text>
        </View>

        {!isFinalized ? (
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.success }]} onPress={handleFinalize} activeOpacity={0.85}>
            <Feather name="check-circle" size={18} color="#fff" />
            <Text style={[styles.actionBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>Finaliser le rapport</Text>
          </TouchableOpacity>
        ) : user?.role === 'ADMIN' ? (
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.warning }]} onPress={handleReopen} activeOpacity={0.85}>
            <Feather name="unlock" size={18} color="#fff" />
            <Text style={[styles.actionBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>Réouvrir le rapport</Text>
          </TouchableOpacity>
        ) : null}

        {user?.role === 'ADMIN' && (
          <TouchableOpacity style={[styles.deleteBtn, { borderColor: colors.destructive }]} onPress={handleDelete} activeOpacity={0.8}>
            <Feather name="trash-2" size={16} color={colors.destructive} />
            <Text style={[styles.deleteBtnText, { color: colors.destructive, fontFamily: 'Inter_500Medium' }]}>Supprimer ce rapport</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

function MetaRow({ icon, label, value, colors }: { icon: string; label: string; value: string; colors: any }) {
  return (
    <View style={mStyles.row}>
      <Feather name={icon as any} size={14} color={colors.mutedForeground} />
      <Text style={[mStyles.label, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{label} :</Text>
      <Text style={[mStyles.value, { color: colors.text, fontFamily: 'Inter_500Medium' }]}>{value}</Text>
    </View>
  );
}
const mStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  label: { fontSize: 13 },
  value: { fontSize: 13, flex: 1 },
});

function SectionCard({ title, count, color, icon, children, colors }: { title: string; count: number; color: string; icon: string; children: React.ReactNode; colors: any }) {
  return (
    <View style={[scStyles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={scStyles.header}>
        <View style={[scStyles.iconBox, { backgroundColor: color + '15' }]}>
          <Feather name={icon as any} size={14} color={color} />
        </View>
        <Text style={[scStyles.title, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}>{title}</Text>
        <View style={[scStyles.badge, { backgroundColor: color + '20' }]}>
          <Text style={[scStyles.badgeText, { color, fontFamily: 'Inter_700Bold' }]}>{count}</Text>
        </View>
      </View>
      <View style={scStyles.body}>{children}</View>
    </View>
  );
}
const scStyles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, paddingBottom: 0 },
  iconBox: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 15 },
  badge: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 12 },
  body: { padding: 12, paddingTop: 8 },
});

function EmptySection({ text, colors }: { text: string; colors: any }) {
  return (
    <Text style={[{ fontSize: 13, paddingVertical: 8, textAlign: 'center', color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
      {text}
    </Text>
  );
}

function EntryRow({ primary, secondary, note, color, colors, onDelete }: { primary: string; secondary: string; note?: string; color: string; colors: any; onDelete?: () => void }) {
  return (
    <View style={[erStyles.row, { borderBottomColor: colors.border }]}>
      <View style={[erStyles.dot, { backgroundColor: color }]} />
      <View style={erStyles.text}>
        <Text style={[erStyles.primary, { color: colors.text, fontFamily: 'Inter_500Medium' }]}>{primary}</Text>
        <Text style={[erStyles.secondary, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{secondary}</Text>
        {note && <Text style={[erStyles.note, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{note}</Text>}
      </View>
      {onDelete && (
        <TouchableOpacity onPress={onDelete} hitSlop={8}>
          <Feather name="x" size={16} color={colors.mutedForeground} />
        </TouchableOpacity>
      )}
    </View>
  );
}
const erStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  text: { flex: 1 },
  primary: { fontSize: 14 },
  secondary: { fontSize: 12, marginTop: 1 },
  note: { fontSize: 12, fontStyle: 'italic', marginTop: 1 },
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  notFound: { fontSize: 18 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flex: 1 },
  headerDate: { fontSize: 15, textTransform: 'capitalize' },
  headerBadgeRow: { marginTop: 4 },
  headerBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, borderWidth: 1 },
  headerBadgeText: { fontSize: 11 },
  pdfBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 12 },
  metaCard: { borderRadius: 12, borderWidth: 1, padding: 14 },
  visitorsCard: { borderRadius: 12, borderWidth: 1, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  visitorsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  visitorsLabel: { fontSize: 15 },
  visitorsCount: { fontSize: 32 },
  totalLate: { fontSize: 12, marginTop: 6, textAlign: 'right' },
  actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 14, paddingVertical: 16 },
  actionBtnText: { fontSize: 16 },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderRadius: 12, paddingVertical: 12 },
  deleteBtnText: { fontSize: 14 },
});
