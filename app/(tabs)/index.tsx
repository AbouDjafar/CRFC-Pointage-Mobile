import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Modal, Platform,
  ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { useColors } from '@/hooks/useColors';
import { generateAndSharePDF } from '@/utils/pdfGenerator';

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function calcMinutesLate(t: string): number {
  const [hh, mm] = t.split(':').map(Number);
  if (isNaN(hh) || isNaN(mm)) return 0;
  return Math.max(0, hh * 60 + mm - (8 * 60 + 15));
}

type ModalType = 'late' | 'absent' | null;

export default function ReportScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, allUsers } = useAuth();
  const {
    employees, absenceReasons,
    getReportByDate, createOrUpdateReport,
    addLateEntry, removeLateEntry,
    addAbsenceEntry, removeAbsenceEntry,
    setVisitorCount, finalizeReport, reopenReport,
  } = useData();

  const dateStr = today();
  const report = getReportByDate(dateStr);

  const [modalType, setModalType] = useState<ModalType>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [arrivalTime, setArrivalTime] = useState('08:30');
  const [selectedReasonId, setSelectedReasonId] = useState('');
  const [absenceComment, setAbsenceComment] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [pdfLoading, setPdfLoading] = useState(false);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const activeEmployees = useMemo(() => employees.filter((e) => e.isActive), [employees]);

  const employeesAvailableForLate = useMemo(() => {
    if (!report) return activeEmployees;
    const absentIds = new Set(report.absenceEntries.map((a) => a.employeeId));
    const lateIds = new Set(report.lateEntries.map((l) => l.employeeId));
    return activeEmployees.filter((e) => !absentIds.has(e.id) && !lateIds.has(e.id));
  }, [report, activeEmployees]);

  const employeesAvailableForAbsent = useMemo(() => {
    if (!report) return activeEmployees;
    const lateIds = new Set(report.lateEntries.map((l) => l.employeeId));
    const absentIds = new Set(report.absenceEntries.map((a) => a.employeeId));
    return activeEmployees.filter((e) => !lateIds.has(e.id) && !absentIds.has(e.id));
  }, [report, activeEmployees]);

  const getEmployeeName = useCallback((id: string) => employees.find((e) => e.id === id)?.fullName ?? 'Inconnu', [employees]);
  const getReasonLabel = useCallback((id: string) => absenceReasons.find((r) => r.id === id)?.label ?? 'Inconnu', [absenceReasons]);

  const handleCreateReport = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await createOrUpdateReport(dateStr);
  };

  const openModal = (type: ModalType) => {
    setSelectedEmployeeId('');
    setArrivalTime('08:30');
    setSelectedReasonId(absenceReasons[0]?.id ?? '');
    setAbsenceComment('');
    setStep(1);
    setModalType(type);
  };

  const closeModal = () => setModalType(null);
  const handleSelectEmployee = (id: string) => { setSelectedEmployeeId(id); setStep(2); };

  const handleConfirmLate = async () => {
    if (!report || !selectedEmployeeId) return;
    if (report.status === 'FINALIZED') return;
    await addLateEntry(report.id, { employeeId: selectedEmployeeId, arrivalTime });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeModal();
  };

  const handleConfirmAbsent = async () => {
    if (!report || !selectedEmployeeId || !selectedReasonId) return;
    if (report.status === 'FINALIZED') return;
    await addAbsenceEntry(report.id, { employeeId: selectedEmployeeId, reasonId: selectedReasonId, comment: absenceComment || undefined });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeModal();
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

  const handleFinalize = () => {
    if (!report) return;
    Alert.alert('Finaliser le rapport', 'Cette action verrouillera le rapport. Confirmer ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Finaliser', onPress: async () => {
          await finalizeReport(report.id);
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  const handleReopen = () => {
    if (!report || user?.role !== 'ADMIN') return;
    Alert.alert('Réouvrir le rapport', 'Le rapport repassera en brouillon. Confirmer ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Réouvrir', onPress: async () => {
          await reopenReport(report.id);
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  const handleSharePDF = async () => {
    if (!report || !user) return;
    setPdfLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const result = await generateAndSharePDF({ report, employees, absenceReasons, author: user });
    setPdfLoading(false);
    if (!result.success) Alert.alert('Erreur', result.error ?? 'Impossible de générer le PDF.');
  };

  const isFinalized = report?.status === 'FINALIZED';
  const employees4select = modalType === 'late' ? employeesAvailableForLate : employeesAvailableForAbsent;
  const totalLateMin = report?.lateEntries.reduce((s, e) => s + e.minutesLate, 0) ?? 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: topPad + 12 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={[styles.headerSub, { color: 'rgba(255,255,255,0.6)', fontFamily: 'Inter_500Medium' }]}>Rapport du jour</Text>
            <Text style={[styles.headerDate, { color: '#fff', fontFamily: 'Inter_700Bold' }]}>{formatDate(dateStr)}</Text>
            {report && (
              <View style={styles.headerBadgeRow}>
                <View style={[styles.headerBadge, isFinalized
                  ? { backgroundColor: colors.success + '30', borderColor: colors.success + '60' }
                  : { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.25)' }
                ]}>
                  <Feather name={isFinalized ? 'check-circle' : 'edit-2'} size={11} color={isFinalized ? colors.success : '#fff'} />
                  <Text style={[styles.headerBadgeText, { color: isFinalized ? colors.success : '#fff', fontFamily: 'Inter_600SemiBold' }]}>
                    {isFinalized ? 'Finalisé' : 'Brouillon'}
                  </Text>
                </View>
              </View>
            )}
          </View>
          {report && (
            <TouchableOpacity
              style={[styles.pdfBtn, { backgroundColor: 'rgba(255,255,255,0.15)', opacity: pdfLoading ? 0.6 : 1 }]}
              onPress={handleSharePDF} disabled={pdfLoading} activeOpacity={0.8}
            >
              {pdfLoading ? <ActivityIndicator size="small" color="#fff" /> : (
                <>
                  <Feather name="share-2" size={18} color="#fff" />
                  <Text style={[styles.pdfBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>Partager PDF</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>

      {!report ? (
        <View style={styles.empty}>
          <Feather name="file-text" size={56} color={colors.border} />
          <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}>Aucun rapport aujourd'hui</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
            Créez le rapport du jour pour commencer la saisie
          </Text>
          <TouchableOpacity style={[styles.createBtn, { backgroundColor: colors.primary }]} onPress={handleCreateReport} activeOpacity={0.85}>
            <Feather name="plus" size={18} color="#fff" />
            <Text style={[styles.createBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>Créer le rapport</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView style={styles.flex} contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 112 }]} showsVerticalScrollIndicator={false}>
          <Section title="Retardataires" count={report.lateEntries.length} color={colors.late} onAdd={isFinalized ? undefined : () => openModal('late')} icon="clock">
            {report.lateEntries.length === 0
              ? <EmptySection text="Aucun retardataire enregistré" />
              : report.lateEntries.map((entry) => (
                <EntryRow key={entry.id}
                  primary={getEmployeeName(entry.employeeId)}
                  secondary={`Arrivée : ${entry.arrivalTime}${entry.minutesLate > 0 ? `  •  ${entry.minutesLate} min de retard` : ''}`}
                  color={colors.late} onDelete={isFinalized ? undefined : () => handleDeleteLate(entry.id)} colors={colors}
                />
              ))}
          </Section>

          {totalLateMin > 0 && (
            <View style={[styles.infoChip, { backgroundColor: colors.late + '10', borderColor: colors.late + '30' }]}>
              <Feather name="alert-circle" size={13} color={colors.late} />
              <Text style={[styles.infoChipText, { color: colors.late, fontFamily: 'Inter_500Medium' }]}>
                Total retard du jour : {totalLateMin} min
              </Text>
            </View>
          )}

          <Section title="Absents" count={report.absenceEntries.length} color={colors.absent} onAdd={isFinalized ? undefined : () => openModal('absent')} icon="user-x">
            {report.absenceEntries.length === 0
              ? <EmptySection text="Aucun absent enregistré" />
              : report.absenceEntries.map((entry) => (
                <EntryRow key={entry.id}
                  primary={getEmployeeName(entry.employeeId)}
                  secondary={getReasonLabel(entry.reasonId)}
                  note={entry.comment}
                  color={colors.absent} onDelete={isFinalized ? undefined : () => handleDeleteAbsent(entry.id)} colors={colors}
                />
              ))}
          </Section>

          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIcon, { backgroundColor: colors.primary + '15' }]}>
                <Feather name="users" size={14} color={colors.primary} />
              </View>
              <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}>Visiteurs</Text>
            </View>
            <View style={styles.visitorRow}>
              <TouchableOpacity style={[styles.visitorBtn, { borderColor: colors.border }]} onPress={() => !isFinalized && setVisitorCount(report.id, report.visitorCount - 1)} disabled={isFinalized} activeOpacity={0.7}>
                <Feather name="minus" size={20} color={isFinalized ? colors.mutedForeground : colors.primary} />
              </TouchableOpacity>
              <Text style={[styles.visitorCount, { color: colors.primary, fontFamily: 'Inter_700Bold' }]}>{report.visitorCount}</Text>
              <TouchableOpacity style={[styles.visitorBtn, { borderColor: colors.border }]} onPress={() => !isFinalized && setVisitorCount(report.id, report.visitorCount + 1)} disabled={isFinalized} activeOpacity={0.7}>
                <Feather name="plus" size={20} color={isFinalized ? colors.mutedForeground : colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {!isFinalized ? (
            <TouchableOpacity style={[styles.finalizeBtn, { backgroundColor: colors.success }]} onPress={handleFinalize} activeOpacity={0.85}>
              <Feather name="check-circle" size={18} color="#fff" />
              <Text style={[styles.finalizeBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>Finaliser le rapport</Text>
            </TouchableOpacity>
          ) : user?.role === 'ADMIN' && (
            <TouchableOpacity style={[styles.finalizeBtn, { backgroundColor: colors.warning }]} onPress={handleReopen} activeOpacity={0.85}>
              <Feather name="unlock" size={18} color="#fff" />
              <Text style={[styles.finalizeBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>Réouvrir le rapport</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      )}

      <Modal visible={modalType !== null} animationType="slide" transparent>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text, fontFamily: 'Inter_700Bold' }]}>
                {step === 1
                  ? (modalType === 'late' ? 'Sélectionner un retardataire' : 'Sélectionner un absent')
                  : (modalType === 'late' ? "Heure d'arrivée" : "Motif d'absence")}
              </Text>
              <TouchableOpacity onPress={closeModal} hitSlop={8}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
            </View>

            {step === 1 ? (
              employees4select.length === 0 ? (
                <View style={styles.modalEmpty}>
                  <Text style={[styles.modalEmptyText, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>Tous les employés actifs ont déjà été saisis.</Text>
                </View>
              ) : (
                <FlatList
                  data={employees4select}
                  keyExtractor={(e) => e.id}
                  style={styles.modalList}
                  renderItem={({ item }) => (
                    <TouchableOpacity style={[styles.employeeItem, { borderBottomColor: colors.border }]} onPress={() => handleSelectEmployee(item.id)} activeOpacity={0.7}>
                      <View style={[styles.avatarCircle, { backgroundColor: colors.primary + '15' }]}>
                        <Text style={[styles.avatarText, { color: colors.primary, fontFamily: 'Inter_600SemiBold' }]}>{item.fullName.charAt(0).toUpperCase()}</Text>
                      </View>
                      <Text style={[styles.employeeName, { color: colors.text, fontFamily: 'Inter_500Medium' }]}>{item.fullName}</Text>
                      <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
                    </TouchableOpacity>
                  )}
                />
              )
            ) : modalType === 'late' ? (
              <ScrollView style={styles.modalBody} contentContainerStyle={styles.modalBodyContent} keyboardShouldPersistTaps="handled">
                <Text style={[styles.selectedName, { color: colors.primary, fontFamily: 'Inter_600SemiBold' }]}>{getEmployeeName(selectedEmployeeId)}</Text>
                <Text style={[styles.fieldLabel2, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>Heure d'arrivée (HH:MM)</Text>
                <View style={[styles.timeInputWrapper, { borderColor: colors.border, backgroundColor: colors.muted }]}>
                  <Feather name="clock" size={18} color={colors.late} />
                  <TextInput
                    style={[styles.timeInput, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}
                    value={arrivalTime} onChangeText={setArrivalTime}
                    keyboardType="numbers-and-punctuation" placeholder="08:30"
                    placeholderTextColor={colors.mutedForeground} maxLength={5}
                  />
                  <View style={[styles.minutesBadge, { backgroundColor: colors.late + '15' }]}>
                    <Text style={[styles.minutesBadgeText, { color: colors.late, fontFamily: 'Inter_600SemiBold' }]}>
                      {calcMinutesLate(arrivalTime)} min
                    </Text>
                  </View>
                </View>
                <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: colors.late }]} onPress={handleConfirmLate} activeOpacity={0.85}>
                  <Text style={[styles.confirmBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>Confirmer le retard</Text>
                </TouchableOpacity>
              </ScrollView>
            ) : (
              <ScrollView style={styles.modalBody} contentContainerStyle={styles.modalBodyContent} keyboardShouldPersistTaps="handled">
                <Text style={[styles.selectedName, { color: colors.primary, fontFamily: 'Inter_600SemiBold' }]}>{getEmployeeName(selectedEmployeeId)}</Text>
                <Text style={[styles.fieldLabel2, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>Motif d'absence</Text>
                <View style={styles.reasonList}>
                  {absenceReasons.map((r) => (
                    <TouchableOpacity key={r.id}
                      style={[styles.reasonItem, { borderColor: selectedReasonId === r.id ? colors.absent : colors.border, backgroundColor: selectedReasonId === r.id ? colors.absent + '15' : colors.muted }]}
                      onPress={() => setSelectedReasonId(r.id)} activeOpacity={0.7}
                    >
                      {selectedReasonId === r.id && <Feather name="check-circle" size={14} color={colors.absent} />}
                      <Text style={[styles.reasonText, { color: selectedReasonId === r.id ? colors.absent : colors.text, fontFamily: 'Inter_500Medium' }]}>{r.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={[styles.fieldLabel2, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium', marginTop: 12 }]}>Commentaire (optionnel)</Text>
                <TextInput
                  style={[styles.commentInput, { borderColor: colors.border, backgroundColor: colors.muted, color: colors.text, fontFamily: 'Inter_400Regular' }]}
                  value={absenceComment} onChangeText={setAbsenceComment}
                  placeholder="Ajouter un commentaire..." placeholderTextColor={colors.mutedForeground}
                  multiline numberOfLines={3}
                />
                <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: colors.absent }]} onPress={handleConfirmAbsent} activeOpacity={0.85}>
                  <Text style={[styles.confirmBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>Confirmer l'absence</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function Section({ title, count, color, onAdd, icon, children }: { title: string; count: number; color: string; onAdd?: () => void; icon: string; children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={[sStyles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={sStyles.header}>
        <View style={sStyles.left}>
          <View style={[sStyles.iconBox, { backgroundColor: color + '15' }]}><Feather name={icon as any} size={14} color={color} /></View>
          <Text style={[sStyles.title, { color: colors.text, fontFamily: 'Inter_600SemiBold' }]}>{title}</Text>
          <View style={[sStyles.countBadge, { backgroundColor: color + '20' }]}>
            <Text style={[sStyles.countText, { color, fontFamily: 'Inter_700Bold' }]}>{count}</Text>
          </View>
        </View>
        {onAdd && (
          <TouchableOpacity style={[sStyles.addBtn, { backgroundColor: color + '15', borderColor: color + '30' }]} onPress={onAdd} activeOpacity={0.7}>
            <Feather name="plus" size={14} color={color} />
          </TouchableOpacity>
        )}
      </View>
      <View style={sStyles.body}>{children}</View>
    </View>
  );
}
const sStyles = StyleSheet.create({
  section: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, paddingBottom: 0 },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBox: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15 },
  countBadge: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: 12 },
  addBtn: { width: 32, height: 32, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 12, paddingTop: 8 },
});

function EmptySection({ text }: { text: string }) {
  const colors = useColors();
  return <Text style={[{ fontSize: 13, paddingVertical: 8, textAlign: 'center', color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{text}</Text>;
}

function EntryRow({ primary, secondary, note, color, onDelete, colors }: { primary: string; secondary: string; note?: string; color: string; onDelete?: () => void; colors: any }) {
  return (
    <View style={[rowStyles.row, { borderBottomColor: colors.border }]}>
      <View style={[rowStyles.dot, { backgroundColor: color }]} />
      <View style={rowStyles.text}>
        <Text style={[rowStyles.primary, { color: colors.text, fontFamily: 'Inter_500Medium' }]}>{primary}</Text>
        <Text style={[rowStyles.secondary, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{secondary}</Text>
        {note && <Text style={[rowStyles.note, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>{note}</Text>}
      </View>
      {onDelete && <TouchableOpacity onPress={onDelete} hitSlop={8}><Feather name="x" size={16} color={colors.mutedForeground} /></TouchableOpacity>}
    </View>
  );
}
const rowStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, gap: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  text: { flex: 1 },
  primary: { fontSize: 14 },
  secondary: { fontSize: 12, marginTop: 1 },
  note: { fontSize: 12, fontStyle: 'italic', marginTop: 1 },
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerLeft: { flex: 1 },
  headerSub: { fontSize: 13, marginBottom: 2 },
  headerDate: { fontSize: 17, textTransform: 'capitalize' },
  headerBadgeRow: { marginTop: 8 },
  headerBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  headerBadgeText: { fontSize: 12 },
  pdfBtn: { minWidth: 136, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginLeft: 8, paddingHorizontal: 14, flexDirection: 'row', gap: 8 },
  pdfBtnText: { fontSize: 13 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 12 },
  emptyTitle: { fontSize: 18, textAlign: 'center' },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  createBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12, marginTop: 8 },
  createBtnText: { fontSize: 16 },
  content: { padding: 16, gap: 12 },
  infoChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  infoChipText: { fontSize: 13 },
  section: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, paddingBottom: 0 },
  sectionIcon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 15 },
  visitorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, paddingBottom: 16, paddingTop: 8 },
  visitorBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  visitorCount: { fontSize: 36, minWidth: 60, textAlign: 'center' },
  finalizeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 14, paddingVertical: 16, marginTop: 4 },
  finalizeBtnText: { fontSize: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%', minHeight: 300, paddingBottom: 32 },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#D0D5DD', alignSelf: 'center', marginTop: 10, marginBottom: 4 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14 },
  modalTitle: { fontSize: 17 },
  modalList: { maxHeight: 400 },
  modalEmpty: { padding: 24, alignItems: 'center' },
  modalEmptyText: { fontSize: 14, textAlign: 'center' },
  employeeItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  avatarCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16 },
  employeeName: { flex: 1, fontSize: 15 },
  modalBody: { paddingHorizontal: 20, paddingTop: 4 },
  modalBodyContent: { paddingBottom: 28 },
  selectedName: { fontSize: 16, marginBottom: 16 },
  fieldLabel2: { fontSize: 13, marginBottom: 8 },
  timeInputWrapper: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 14, height: 52, marginBottom: 20 },
  timeInput: { flex: 1, fontSize: 22, letterSpacing: 2 },
  minutesBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  minutesBadgeText: { fontSize: 13 },
  confirmBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginBottom: 16 },
  confirmBtnText: { fontSize: 16 },
  reasonList: { gap: 8, marginBottom: 4 },
  reasonItem: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10, borderWidth: 1.5 },
  reasonText: { fontSize: 14, flex: 1 },
  commentInput: { borderWidth: 1.5, borderRadius: 10, padding: 12, fontSize: 14, minHeight: 80, textAlignVertical: 'top', marginBottom: 20 },
});
