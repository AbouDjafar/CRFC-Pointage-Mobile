import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AbsenceEntry, AbsenceReason, DailyReport, Employee, LateEntry, RecurringAbsence } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

const LATE_REF_MINUTES = 8 * 60 + 15; // 08h15

function calcMinutesLate(arrivalTime: string): number {
  const [hh, mm] = arrivalTime.split(':').map(Number);
  if (isNaN(hh) || isNaN(mm)) return 0;
  return Math.max(0, hh * 60 + mm - LATE_REF_MINUTES);
}

function generateIntroText(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const full = dateObj.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return `Monsieur le Coordonnateur National,\n\nJ'ai l'honneur de vous rendre compte de la situation journalière du personnel ce ${full}.\n\nEn effet, le pointage du personnel a permis de relever les faits ci-après.`;
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// ─── Seed employees from CSV ─────────────────────────────────────────────────
type EmpSeed = { fn: string; ln: string; review?: boolean };
const SEED_DEFS: [string, EmpSeed][] = [
  ['emp-001', { fn: 'Simon François', ln: 'YONGA BAKALAG' }],
  ['emp-002', { fn: 'Jean Marie', ln: 'AWOUMOU ETOGA' }],
  ['emp-003', { fn: 'Martin Christian', ln: 'MANDIO BAMBOCK' }],
  ['emp-004', { fn: 'Philippe Louis', ln: 'BITJOKA' }],
  ['emp-005', { fn: 'Patrick Michel Ange', ln: 'NEKE MPONG' }],
  ['emp-006', { fn: 'Débora', ln: 'NGO TONYE' }],
  ['emp-007', { fn: 'Olive', ln: 'NAA MENFOUNG' }],
  ['emp-008', { fn: 'Joseph', ln: 'OMGBA AWA' }],
  ['emp-009', { fn: 'Suzanne Ida', ln: 'MBES' }],
  ['emp-010', { fn: 'Yvonne', ln: 'MAGNITOUO' }],
  ['emp-011', { fn: 'Jacques Duclos', ln: 'DINGONG A BOULL' }],
  ['emp-012', { fn: 'Stéphanie épouse BITJOKA', ln: 'WOLIBWON A BETSEN', review: true }],
  ['emp-013', { fn: 'André Cédric', ln: 'YASSI' }],
  ['emp-014', { fn: 'David Yvan', ln: 'NGUESSI DIFFO' }],
  ['emp-015', { fn: 'Chantal', ln: 'NGONDI' }],
  ['emp-016', { fn: 'Albert', ln: 'GWETH MBOCK' }],
  ['emp-017', { fn: 'Boris', ln: 'NGUEFACK ATEUFACK' }],
  ['emp-018', { fn: 'Abel', ln: 'KOBEWO' }],
  ['emp-019', { fn: 'Valery', ln: 'ONONO' }],
  ['emp-020', { fn: 'Yves Mathieu', ln: 'TONYE MVOGO' }],
  ['emp-021', { fn: 'Michelle Laure', ln: 'BEKONO' }],
  ['emp-022', { fn: 'Majolie', ln: 'KAPSOU' }],
  ['emp-023', { fn: 'Leslie', ln: 'DOKEM' }],
  ['emp-024', { fn: 'Ismael', ln: 'NDJIDDA', review: true }],
  ['emp-025', { fn: 'Yves Bertrand', ln: 'MESSI AKINI' }],
  ['emp-026', { fn: 'Véronique', ln: 'DILU SUMBU' }],
  ['emp-027', { fn: 'Mireille', ln: 'PEHM MAMA' }],
  ['emp-028', { fn: 'Karl', ln: 'MBALLA ONGOLO' }],
  ['emp-029', { fn: 'Régine épouse EBODE', ln: 'NOUBISSIE', review: true }],
  ['emp-030', { fn: 'Clarisse', ln: 'OLANG AMOUGUI' }],
  ['emp-031', { fn: 'Régine', ln: 'BALLA NNANGA' }],
  ['emp-032', { fn: 'Jean Charles', ln: 'ABEGA' }],
  ['emp-033', { fn: '', ln: 'IKENG BINDO', review: true }],
  ['emp-034', { fn: 'François', ln: 'BAMBOCK' }],
  ['emp-035', { fn: 'Simon', ln: 'NKOK' }],
  ['emp-036', { fn: 'David', ln: 'ANDEGUE' }],
  ['emp-037', { fn: 'Florent', ln: 'EZEMZE' }],
  ['emp-038', { fn: 'Yanick Durant', ln: 'ESSIMI' }],
  ['emp-039', { fn: 'Karl', ln: 'TCHOUFO TAKAM' }],
  ['emp-040', { fn: '', ln: 'ABDOULRAMANE ABOU DJAFAR', review: true }],
  ['emp-041', { fn: 'Hypolite Myriam', ln: 'FONKEU' }],
];

const NOW = '2024-01-01T00:00:00.000Z';
const SEED_EMPLOYEES: Employee[] = SEED_DEFS.map(([id, s]) => ({
  id,
  fullName: s.fn ? `${s.ln} ${s.fn}` : s.ln,
  firstName: s.fn,
  lastName: s.ln,
  isActive: true,
  needsReview: s.review ?? false,
  importSource: 'CSV',
  importedAt: '2024-01-01',
  createdAt: NOW,
}));

const SEED_REASONS: AbsenceReason[] = [
  { id: 'r1', label: 'Absence injustifiée' },
  { id: 'r2', label: 'Maladie' },
  { id: 'r3', label: 'Congé' },
  { id: 'r4', label: 'Mission' },
  { id: 'r5', label: 'Permission' },
  { id: 'r6', label: 'Formation' },
  { id: 'r7', label: 'Déplacement' },
  { id: 'r8', label: 'Autre' },
];

interface DataContextType {
  employees: Employee[];
  absenceReasons: AbsenceReason[];
  reports: DailyReport[];
  allReports: DailyReport[];
  recurringAbsences: RecurringAbsence[];
  addEmployee: (fullName: string, firstName: string, lastName: string) => Promise<void>;
  updateEmployee: (id: string, updates: Partial<Employee>) => Promise<void>;
  toggleEmployeeActive: (id: string) => Promise<void>;
  getReportByDate: (date: string) => DailyReport | undefined;
  createOrUpdateReport: (date: string, updates?: Partial<DailyReport>) => Promise<DailyReport>;
  addLateEntry: (reportId: string, entry: { employeeId: string; arrivalTime: string; note?: string }) => Promise<void>;
  removeLateEntry: (reportId: string, entryId: string) => Promise<void>;
  addAbsenceEntry: (reportId: string, entry: Omit<AbsenceEntry, 'id'>) => Promise<void>;
  removeAbsenceEntry: (reportId: string, entryId: string) => Promise<void>;
  setVisitorCount: (reportId: string, count: number) => Promise<void>;
  finalizeReport: (reportId: string) => Promise<void>;
  reopenReport: (reportId: string) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
  setRecurringAbsence: (employeeId: string, reasonId: string, comment?: string) => Promise<void>;
  removeRecurringAbsence: (employeeId: string) => Promise<void>;
  getRecurringAbsence: (employeeId: string) => RecurringAbsence | undefined;
}

const DataContext = createContext<DataContextType>({} as DataContextType);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [absenceReasons] = useState<AbsenceReason[]>(SEED_REASONS);
  const [rawReports, setRawReports] = useState<DailyReport[]>([]);
  const [recurringAbsences, setRecurringAbsences] = useState<RecurringAbsence[]>([]);

  useEffect(() => {
    const init = async () => {
      const [rawEmps, rawReps, rawRecurring] = await Promise.all([
        AsyncStorage.getItem('CRFC_EMPLOYEES_V2'),
        AsyncStorage.getItem('CRFC_REPORTS_V2'),
        AsyncStorage.getItem('CRFC_RECURRING_V2'),
      ]);
      setEmployees(rawEmps ? JSON.parse(rawEmps) : SEED_EMPLOYEES);
      setRawReports(rawReps ? JSON.parse(rawReps) : []);
      setRecurringAbsences(rawRecurring ? JSON.parse(rawRecurring) : []);
      if (!rawEmps) await AsyncStorage.setItem('CRFC_EMPLOYEES_V2', JSON.stringify(SEED_EMPLOYEES));
    };
    init();
  }, []);

  const reports = useMemo(() => {
    if (!user) return [];
    if (user.role === 'ADMIN') return rawReports;
    return rawReports.filter((r) => r.createdBy === user.id);
  }, [rawReports, user]);

  const allReports = rawReports;

  const saveEmployees = useCallback(async (data: Employee[]) => {
    setEmployees(data);
    await AsyncStorage.setItem('CRFC_EMPLOYEES_V2', JSON.stringify(data));
  }, []);

  const saveReports = useCallback(async (data: DailyReport[]) => {
    setRawReports(data);
    await AsyncStorage.setItem('CRFC_REPORTS_V2', JSON.stringify(data));
  }, []);

  const saveRecurring = useCallback(async (data: RecurringAbsence[]) => {
    setRecurringAbsences(data);
    await AsyncStorage.setItem('CRFC_RECURRING_V2', JSON.stringify(data));
  }, []);

  const addEmployee = useCallback(async (fullName: string, firstName: string, lastName: string) => {
    const e: Employee = {
      id: genId(), fullName: fullName.trim(),
      firstName: firstName.trim(), lastName: lastName.trim(),
      isActive: true, needsReview: false,
      importSource: 'manual', importedAt: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
    };
    await saveEmployees([...employees, e]);
  }, [employees, saveEmployees]);

  const updateEmployee = useCallback(async (id: string, updates: Partial<Employee>) => {
    await saveEmployees(employees.map((e) => e.id === id ? { ...e, ...updates } : e));
  }, [employees, saveEmployees]);

  const toggleEmployeeActive = useCallback(async (id: string) => {
    await saveEmployees(employees.map((e) => e.id === id ? { ...e, isActive: !e.isActive } : e));
  }, [employees, saveEmployees]);

  const getReportByDate = useCallback((date: string) => {
    if (!user) return undefined;
    return rawReports.find((r) => r.date === date &&
      (user.role === 'ADMIN' || r.createdBy === user.id));
  }, [rawReports, user]);

  const createOrUpdateReport = useCallback(async (date: string, updates: Partial<DailyReport> = {}): Promise<DailyReport> => {
    const existing = rawReports.find((r) => r.date === date &&
      (user?.role === 'ADMIN' || r.createdBy === user?.id));
    if (existing) {
      const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
      await saveReports(rawReports.map((r) => r.id === existing.id ? updated : r));
      return updated;
    }
    const defaultAbsences: AbsenceEntry[] = recurringAbsences.map((ra) => ({
      id: genId(), employeeId: ra.employeeId, reasonId: ra.reasonId, comment: ra.comment,
    }));
    const newReport: DailyReport = {
      id: genId(),
      date,
      status: 'DRAFT',
      lateEntries: [],
      absenceEntries: defaultAbsences,
      visitorCount: 0,
      introText: generateIntroText(date),
      createdBy: user?.id ?? '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...updates,
    };
    await saveReports([...rawReports, newReport]);
    return newReport;
  }, [rawReports, recurringAbsences, user, saveReports]);

  const addLateEntry = useCallback(async (reportId: string, entry: { employeeId: string; arrivalTime: string; note?: string }) => {
    const minutesLate = calcMinutesLate(entry.arrivalTime);
    await saveReports(rawReports.map((r) => r.id !== reportId ? r : {
      ...r,
      lateEntries: [...r.lateEntries, { id: genId(), ...entry, minutesLate }],
      updatedAt: new Date().toISOString(),
    }));
  }, [rawReports, saveReports]);

  const removeLateEntry = useCallback(async (reportId: string, entryId: string) => {
    await saveReports(rawReports.map((r) => r.id !== reportId ? r : {
      ...r, lateEntries: r.lateEntries.filter((e) => e.id !== entryId), updatedAt: new Date().toISOString(),
    }));
  }, [rawReports, saveReports]);

  const addAbsenceEntry = useCallback(async (reportId: string, entry: Omit<AbsenceEntry, 'id'>) => {
    await saveReports(rawReports.map((r) => r.id !== reportId ? r : {
      ...r, absenceEntries: [...r.absenceEntries, { id: genId(), ...entry }], updatedAt: new Date().toISOString(),
    }));
  }, [rawReports, saveReports]);

  const removeAbsenceEntry = useCallback(async (reportId: string, entryId: string) => {
    await saveReports(rawReports.map((r) => r.id !== reportId ? r : {
      ...r, absenceEntries: r.absenceEntries.filter((e) => e.id !== entryId), updatedAt: new Date().toISOString(),
    }));
  }, [rawReports, saveReports]);

  const setVisitorCount = useCallback(async (reportId: string, count: number) => {
    await saveReports(rawReports.map((r) => r.id !== reportId ? r : {
      ...r, visitorCount: Math.max(0, count), updatedAt: new Date().toISOString(),
    }));
  }, [rawReports, saveReports]);

  const finalizeReport = useCallback(async (reportId: string) => {
    await saveReports(rawReports.map((r) => r.id !== reportId ? r : {
      ...r, status: 'FINALIZED' as const, updatedAt: new Date().toISOString(),
    }));
  }, [rawReports, saveReports]);

  const reopenReport = useCallback(async (reportId: string) => {
    await saveReports(rawReports.map((r) => r.id !== reportId ? r : {
      ...r, status: 'DRAFT' as const, updatedAt: new Date().toISOString(),
    }));
  }, [rawReports, saveReports]);

  const deleteReport = useCallback(async (reportId: string) => {
    await saveReports(rawReports.filter((r) => r.id !== reportId));
  }, [rawReports, saveReports]);

  const setRecurringAbsence = useCallback(async (employeeId: string, reasonId: string, comment?: string) => {
    const existing = recurringAbsences.find((ra) => ra.employeeId === employeeId);
    const updated = existing
      ? recurringAbsences.map((ra) => ra.employeeId === employeeId ? { ...ra, reasonId, comment } : ra)
      : [...recurringAbsences, { id: genId(), employeeId, reasonId, comment }];
    await saveRecurring(updated);
  }, [recurringAbsences, saveRecurring]);

  const removeRecurringAbsence = useCallback(async (employeeId: string) => {
    await saveRecurring(recurringAbsences.filter((ra) => ra.employeeId !== employeeId));
  }, [recurringAbsences, saveRecurring]);

  const getRecurringAbsence = useCallback((employeeId: string) => {
    return recurringAbsences.find((ra) => ra.employeeId === employeeId);
  }, [recurringAbsences]);

  return (
    <DataContext.Provider value={{
      employees, absenceReasons, reports, allReports, recurringAbsences,
      addEmployee, updateEmployee, toggleEmployeeActive,
      getReportByDate, createOrUpdateReport,
      addLateEntry, removeLateEntry,
      addAbsenceEntry, removeAbsenceEntry,
      setVisitorCount, finalizeReport, reopenReport, deleteReport,
      setRecurringAbsence, removeRecurringAbsence, getRecurringAbsence,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  return useContext(DataContext);
}
