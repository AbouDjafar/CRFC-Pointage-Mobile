import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Modal, Platform, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { useColors } from '@/hooks/useColors';
import { Employee } from '@/types';

type ModalType = 'add' | 'edit' | 'recurring' | null;

export default function EmployeesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { employees, absenceReasons, addEmployee, updateEmployee, toggleEmployeeActive, setRecurringAbsence, removeRecurringAbsence, getRecurringAbsence } = useData();

  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [modalType, setModalType] = useState<ModalType>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

  const [addFullName, setAddFullName] = useState('');
  const [addFirstName, setAddFirstName] = useState('');
  const [addLastName, setAddLastName] = useState('');

  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');

  const [recurringReasonId, setRecurringReasonId] = useState('');
  const [recurringComment, setRecurringComment] = useState('');

  const isAdmin = user?.role === 'ADMIN';
  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees
      .filter((e) => showInactive ? true : e.isActive)
      .filter((e) => !q || e.fullName.toLowerCase().includes(q))
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'fr'));
  }, [employees, search, showInactive]);

  const activeCount = employees.filter((e) => e.isActive).length;
  const reviewCount = employees.filter((e) => e.needsReview && e.isActive).length;

  const openAdd = () => {
    setAddFullName(''); setAddFirstName(''); setAddLastName('');
    setModalType('add');
  };

  const openEdit = (emp: Employee) => {
    setSelectedEmployee(emp);
    setEditFirstName(emp.firstName);
    setEditLastName(emp.lastName);
    setModalType('edit');
  };

  const openRecurring = (emp: Employee) => {
    setSelectedEmployee(emp);
    const existing = getRecurringAbsence(emp.id);
    setRecurringReasonId(existing?.reasonId ?? absenceReasons[0]?.id ?? '');
    setRecurringComment(existing?.comment ?? '');
    setModalType('recurring');
  };

  const closeModal = () => { setModalType(null); setSelectedEmployee(null); };

  const handleAdd = async () => {
    const firstName = addFirstName.trim();
    const lastName = addLastName.trim();
    const fullName = `${lastName} ${firstName}`.trim();
    if (!firstName || !lastName) { Alert.alert('Erreur', 'Le prénom et le nom sont requis.'); return; }
    await addEmployee(fullName, firstName, lastName);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeModal();
  };

  const handleEdit = async () => {
    if (!selectedEmployee) return;
    const fn = `${editLastName.trim()} ${editFirstName.trim()}`.trim();
    await updateEmployee(selectedEmployee.id, {
      firstName: editFirstName.trim(),
      lastName: editLastName.trim(),
      fullName: fn || selectedEmployee.fullName,
      needsReview: false,
    });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeModal();
  };

  const handleToggleActive = (emp: Employee) => {
    Alert.alert(emp.isActive ? 'Désactiver' : 'Activer', `${emp.isActive ? 'Désactiver' : 'Activer'} "${emp.fullName}" ?`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Confirmer', onPress: async () => { await toggleEmployeeActive(emp.id); await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } },
    ]);
  };

  const handleSaveRecurring = async () => {
    if (!selectedEmployee || !recurringReasonId) return;
    await setRecurringAbsence(selectedEmployee.id, recurringReasonId, recurringComment || undefined);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeModal();
  };

  const handleRemoveRecurring = async () => {
    if (!selectedEmployee) return;
    await removeRecurringAbsence(selectedEmployee.id);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    closeModal();
  };

  const renderEmployee = ({ item }: { item: Employee }) => {
    const recurring = getRecurringAbsence(item.id);
    const recurringLabel = recurring ? absenceReasons.find((r) => r.id === recurring.reasonId)?.label : null;

    return (
      <View style={[styles.empRow, { backgroundColor: colors.card, borderColor: item.isActive ? colors.border : colors.border + '60' }]}>
        <View style={[styles.empAvatar, { backgroundColor: (item.isActive ? colors.primary : colors.mutedForeground) + '15' }]}>
          <Text style={[styles.empAvatarText, { color: item.isActive ? colors.primary : colors.mutedForeground, fontFamily: 'Inter_700Bold' }]}>
            {item.fullName.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.empInfo}>
          <View style={styles.empNameRow}>
            <Text style={[styles.empName, { color: item.isActive ? colors.text : colors.mutedForeground, fontFamily: 'Inter_500Medium' }]} numberOfLines={1}>
              {item.fullName}
            </Text>
            {item.needsReview && (
              <View style={[styles.reviewBadge, { backgroundColor: colors.warning + '20', borderColor: colors.warning + '40' }]}>
                <Feather name="alert-triangle" size={10} color={colors.warning} />
              </View>
            )}
          </View>
          {recurringLabel && (
            <Text style={[styles.recurringLabel, { color: colors.absent, fontFamily: 'Inter_400Regular' }]}>
              <Feather name="repeat" size={11} color={colors.absent} /> {recurringLabel}
            </Text>
          )}
          {!item.isActive && (
            <Text style={[styles.inactiveLabel, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>Inactif</Text>
          )}
        </View>
        {isAdmin && (
          <View style={styles.empActions}>
            {item.isActive && (
              <TouchableOpacity onPress={() => openRecurring(item)} hitSlop={8}>
                <Feather name="repeat" size={16} color={recurring ? colors.absent : colors.mutedForeground} />
              </TouchableOpacity>
            )}
            {item.isActive && (
              <TouchableOpacity onPress={() => openEdit(item)} hitSlop={8}>
                <Feather name="edit-2" size={16} color={colors.primary} />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => handleToggleActive(item)} hitSlop={8}>
              <Feather name={item.isActive ? 'toggle-right' : 'toggle-left'} size={20} color={item.isActive ? colors.success : colors.mutedForeground} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: topPad + 12 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.headerTitle, { color: '#fff', fontFamily: 'Inter_700Bold' }]}>Employés</Text>
            <Text style={[styles.headerSub, { color: 'rgba(255,255,255,0.6)', fontFamily: 'Inter_400Regular' }]}>
              {activeCount} actifs · {employees.length} au total
            </Text>
          </View>
          {isAdmin && (
            <TouchableOpacity style={[styles.addBtn, { backgroundColor: 'rgba(255,255,255,0.2)' }]} onPress={openAdd} activeOpacity={0.8}>
              <Feather name="user-plus" size={18} color="#fff" />
            </TouchableOpacity>
          )}
        </View>

        {reviewCount > 0 && (
          <View style={[styles.reviewBanner, { backgroundColor: colors.warning + '20', borderColor: colors.warning + '40' }]}>
            <Feather name="alert-triangle" size={13} color={colors.warning} />
            <Text style={[styles.reviewBannerText, { color: colors.warning, fontFamily: 'Inter_500Medium' }]}>
              {reviewCount} employé{reviewCount > 1 ? 's' : ''} à vérifier
            </Text>
          </View>
        )}

        <View style={[styles.searchBar, { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.2)' }]}>
          <Feather name="search" size={16} color="rgba(255,255,255,0.7)" />
          <TextInput
            style={[styles.searchInput, { color: '#fff', fontFamily: 'Inter_400Regular' }]}
            value={search} onChangeText={setSearch}
            placeholder="Rechercher..." placeholderTextColor="rgba(255,255,255,0.5)"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={8}>
              <Feather name="x" size={16} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[styles.toggleBtn, { backgroundColor: !showInactive ? 'rgba(255,255,255,0.25)' : 'transparent' }]}
            onPress={() => setShowInactive(false)} activeOpacity={0.7}
          >
            <Text style={[styles.toggleBtnText, { color: '#fff', fontFamily: !showInactive ? 'Inter_600SemiBold' : 'Inter_400Regular' }]}>Actifs</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, { backgroundColor: showInactive ? 'rgba(255,255,255,0.25)' : 'transparent' }]}
            onPress={() => setShowInactive(true)} activeOpacity={0.7}
          >
            <Text style={[styles.toggleBtnText, { color: '#fff', fontFamily: showInactive ? 'Inter_600SemiBold' : 'Inter_400Regular' }]}>Tous</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(e) => e.id}
        contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 96 }]}
        renderItem={renderEmployee}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="users" size={40} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>Aucun employé trouvé</Text>
          </View>
        }
      />

      <Modal visible={modalType !== null} animationType="slide" transparent>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text, fontFamily: 'Inter_700Bold' }]}>
                {modalType === 'add' && 'Ajouter un employé'}
                {modalType === 'edit' && `Modifier — ${selectedEmployee?.fullName}`}
                {modalType === 'recurring' && `Absence récurrente — ${selectedEmployee?.fullName}`}
              </Text>
              <TouchableOpacity onPress={closeModal} hitSlop={8}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} contentContainerStyle={styles.modalBodyContent} keyboardShouldPersistTaps="handled">
              {(modalType === 'add' || modalType === 'edit') && (
                <>
                  <MField label="Prénom(s)" colors={colors}>
                    <MInput
                      value={modalType === 'add' ? addFirstName : editFirstName}
                      onChange={modalType === 'add' ? setAddFirstName : setEditFirstName}
                      placeholder="Prénom(s)" colors={colors}
                    />
                  </MField>
                  <MField label="Nom de famille" colors={colors}>
                    <MInput
                      value={modalType === 'add' ? addLastName : editLastName}
                      onChange={modalType === 'add' ? setAddLastName : setEditLastName}
                      placeholder="NOM (en majuscules)" colors={colors}
                    />
                  </MField>
                  <TouchableOpacity
                    style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
                    onPress={modalType === 'add' ? handleAdd : handleEdit} activeOpacity={0.85}
                  >
                    <Text style={[styles.confirmBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>
                      {modalType === 'add' ? 'Ajouter' : 'Enregistrer'}
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              {modalType === 'recurring' && (
                <>
                  <Text style={[styles.recurringInfo, { color: colors.mutedForeground, fontFamily: 'Inter_400Regular' }]}>
                    Une absence récurrente sera automatiquement pré-remplie lors de la création de chaque nouveau rapport.
                  </Text>
                  <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: 'Inter_500Medium' }]}>Motif</Text>
                  <View style={styles.reasonList}>
                    {absenceReasons.map((r) => (
                      <TouchableOpacity key={r.id}
                        style={[styles.reasonItem, { borderColor: recurringReasonId === r.id ? colors.absent : colors.border, backgroundColor: recurringReasonId === r.id ? colors.absent + '15' : colors.muted }]}
                        onPress={() => setRecurringReasonId(r.id)} activeOpacity={0.7}
                      >
                        {recurringReasonId === r.id && <Feather name="check-circle" size={14} color={colors.absent} />}
                        <Text style={[styles.reasonText, { color: recurringReasonId === r.id ? colors.absent : colors.text, fontFamily: 'Inter_500Medium' }]}>{r.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <MField label="Commentaire (optionnel)" colors={colors}>
                    <TextInput
                      style={[styles.commentInput, { borderColor: colors.border, backgroundColor: colors.muted, color: colors.text, fontFamily: 'Inter_400Regular' }]}
                      value={recurringComment} onChangeText={setRecurringComment}
                      placeholder="Ex: En mission longue durée" placeholderTextColor={colors.mutedForeground}
                      multiline numberOfLines={3}
                    />
                  </MField>
                  <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: colors.absent }]} onPress={handleSaveRecurring} activeOpacity={0.85}>
                    <Text style={[styles.confirmBtnText, { color: '#fff', fontFamily: 'Inter_600SemiBold' }]}>Enregistrer l'absence récurrente</Text>
                  </TouchableOpacity>
                  {getRecurringAbsence(selectedEmployee?.id ?? '') && (
                    <TouchableOpacity style={[styles.removeBtn, { borderColor: colors.destructive }]} onPress={handleRemoveRecurring} activeOpacity={0.8}>
                      <Feather name="trash-2" size={14} color={colors.destructive} />
                      <Text style={[styles.removeBtnText, { color: colors.destructive, fontFamily: 'Inter_500Medium' }]}>Supprimer l'absence récurrente</Text>
                    </TouchableOpacity>
                  )}
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function MField({ label, children, colors }: { label: string; children: React.ReactNode; colors: any }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={[{ color: colors.mutedForeground, fontFamily: 'Inter_500Medium', fontSize: 13, marginBottom: 6 }]}>{label}</Text>
      {children}
    </View>
  );
}

function MInput({ value, onChange, placeholder, colors }: { value: string; onChange: (v: string) => void; placeholder: string; colors: any }) {
  return (
    <TextInput
      style={[{ borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, height: 48, fontSize: 15, borderColor: colors.border, backgroundColor: colors.muted, color: colors.text, fontFamily: 'Inter_400Regular' }]}
      value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.mutedForeground}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  headerTitle: { fontSize: 22 },
  headerSub: { fontSize: 13, marginTop: 2 },
  addBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  reviewBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, marginBottom: 8 },
  reviewBannerText: { fontSize: 12 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, height: 40, marginBottom: 8 },
  searchInput: { flex: 1, fontSize: 14 },
  toggleRow: { flexDirection: 'row', gap: 6 },
  toggleBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 },
  toggleBtnText: { fontSize: 13 },
  list: { padding: 12, gap: 8 },
  empRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, padding: 12 },
  empAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  empAvatarText: { fontSize: 15 },
  empInfo: { flex: 1, minWidth: 0 },
  empNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  empName: { fontSize: 14, flexShrink: 1 },
  reviewBadge: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  recurringLabel: { fontSize: 11, marginTop: 2 },
  inactiveLabel: { fontSize: 11, fontStyle: 'italic', marginTop: 2 },
  empActions: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 10 },
  emptyText: { fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%', paddingBottom: 32 },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#D0D5DD', alignSelf: 'center', marginTop: 10, marginBottom: 4 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14 },
  modalTitle: { fontSize: 16, flex: 1 },
  modalBody: { paddingHorizontal: 20, paddingTop: 4 },
  modalBodyContent: { paddingBottom: 28 },
  recurringInfo: { fontSize: 13, lineHeight: 18, marginBottom: 14 },
  fieldLabel: { fontSize: 13, marginBottom: 8 },
  reasonList: { gap: 8, marginBottom: 14 },
  reasonItem: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10, borderWidth: 1.5 },
  reasonText: { fontSize: 14, flex: 1 },
  commentInput: { borderWidth: 1.5, borderRadius: 10, padding: 12, fontSize: 14, minHeight: 80, textAlignVertical: 'top' },
  confirmBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginBottom: 12 },
  confirmBtnText: { fontSize: 16 },
  removeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, marginBottom: 16 },
  removeBtnText: { fontSize: 14 },
});
