import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import {
  DEFAULT_ABSENCE_REASON_LABEL,
  SEED_ABSENCE_REASONS,
  SEED_EMPLOYEES,
  SEED_RECURRING_ABSENCES,
} from "@/constants/seed";
import { useAuth } from "@/contexts/AuthContext";
import {
  AbsenceEntry,
  AbsenceReason,
  DailyReport,
  Employee,
  LateEntry,
  RecurringAbsence,
} from "@/types";
import { minutesLateFromArrival, todayKey } from "@/utils/date";
import {
  buildReportIntroduction,
  getDefaultAbsenceReasonId,
  normalizeReport,
} from "@/utils/report";
import { ensureStorageVersion, STORAGE_KEYS } from "@/utils/storage";

function genId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeEmployee(employee: Employee): Employee {
  return {
    ...employee,
    fullName: employee.fullName.trim(),
    firstName: employee.firstName.trim(),
    lastName: employee.lastName.trim(),
    isActive: employee.isActive ?? true,
    needsReview: employee.needsReview ?? false,
  };
}

function normalizeReason(reason: AbsenceReason): AbsenceReason {
  return {
    ...reason,
    label: reason.label.trim(),
  };
}

function normalizeRecurringAbsence(entry: RecurringAbsence): RecurringAbsence {
  return {
    ...entry,
    comment: entry.comment?.trim() || undefined,
  };
}

function normalizeLateEntry(entry: LateEntry): LateEntry {
  return {
    ...entry,
    minutesLate:
      typeof entry.minutesLate === "number"
        ? entry.minutesLate
        : minutesLateFromArrival(entry.arrivalTime),
    note: entry.note?.trim() || undefined,
  };
}

function normalizeAbsenceEntry(entry: AbsenceEntry): AbsenceEntry {
  return {
    ...entry,
    comment: entry.comment?.trim() || undefined,
  };
}

function normalizeStoredReport(report: DailyReport): DailyReport {
  return {
    ...report,
    introText: report.introText || buildReportIntroduction(report.date),
    status: report.status || ("DRAFT" as const),
    lateEntries: report.lateEntries.map(normalizeLateEntry),
    absenceEntries: report.absenceEntries.map(normalizeAbsenceEntry),
  };
}

interface DataContextType {
  ready: boolean;
  employees: Employee[];
  absenceReasons: AbsenceReason[];
  recurringAbsences: RecurringAbsence[];
  reports: (DailyReport & { finalized: boolean })[];
  allReports: (DailyReport & { finalized: boolean })[];
  addEmployee: (values: { firstName: string; lastName: string }) => Promise<void>;
  updateEmployee: (id: string, values: Partial<Employee>) => Promise<void>;
  toggleEmployeeActive: (id: string) => Promise<void>;
  createRecurringAbsence: (
    values: Omit<RecurringAbsence, "id">,
  ) => Promise<{ success: boolean; error?: string }>;
  updateRecurringAbsence: (
    id: string,
    values: Omit<RecurringAbsence, "id">,
  ) => Promise<{ success: boolean; error?: string }>;
  deleteRecurringAbsence: (id: string) => Promise<void>;
  getReportByDate: (date: string) => (DailyReport & { finalized: boolean }) | undefined;
  getReportById: (id: string) => (DailyReport & { finalized: boolean }) | undefined;
  createOrUpdateReport: (
    date: string,
    updates: Partial<DailyReport>,
  ) => Promise<DailyReport & { finalized: boolean }>;
  addLateEntry: (
    reportId: string,
    entry: Omit<LateEntry, "id" | "minutesLate">,
  ) => Promise<{ success: boolean; error?: string }>;
  removeLateEntry: (reportId: string, entryId: string) => Promise<void>;
  addAbsenceEntry: (
    reportId: string,
    entry: Omit<AbsenceEntry, "id">,
  ) => Promise<{ success: boolean; error?: string }>;
  removeAbsenceEntry: (reportId: string, entryId: string) => Promise<void>;
  setVisitorCount: (reportId: string, count: number) => Promise<void>;
  finalizeReport: (reportId: string) => Promise<void>;
  reopenReport: (reportId: string) => Promise<void>;
  deleteReport: (reportId: string) => Promise<void>;
}

const DataContext = createContext<DataContextType>({} as DataContextType);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [ready, setReady] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [absenceReasons, setAbsenceReasons] = useState<AbsenceReason[]>([]);
  const [recurringAbsences, setRecurringAbsences] = useState<RecurringAbsence[]>([]);
  const [rawReports, setRawReports] = useState<DailyReport[]>([]);

  useEffect(() => {
    const initialize = async () => {
      await ensureStorageVersion();

      const [storedEmployees, storedReasons, storedRecurring, storedReports] =
        await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.employees),
          AsyncStorage.getItem(STORAGE_KEYS.absenceReasons),
          AsyncStorage.getItem(STORAGE_KEYS.recurringAbsences),
          AsyncStorage.getItem(STORAGE_KEYS.reports),
        ]);

      const nextEmployees = storedEmployees
        ? (JSON.parse(storedEmployees) as Employee[]).map(normalizeEmployee)
        : SEED_EMPLOYEES.map(normalizeEmployee);
      const nextReasons = storedReasons
        ? (JSON.parse(storedReasons) as AbsenceReason[]).map(normalizeReason)
        : SEED_ABSENCE_REASONS.map(normalizeReason);
      const nextRecurring = storedRecurring
        ? (JSON.parse(storedRecurring) as RecurringAbsence[]).map(
            normalizeRecurringAbsence,
          )
        : SEED_RECURRING_ABSENCES.map(normalizeRecurringAbsence);
      const nextReports = storedReports
        ? (JSON.parse(storedReports) as DailyReport[]).map(normalizeStoredReport)
        : [];

      setEmployees(nextEmployees);
      setAbsenceReasons(nextReasons);
      setRecurringAbsences(nextRecurring);
      setRawReports(nextReports);

      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.employees, JSON.stringify(nextEmployees)),
        AsyncStorage.setItem(
          STORAGE_KEYS.absenceReasons,
          JSON.stringify(nextReasons),
        ),
        AsyncStorage.setItem(
          STORAGE_KEYS.recurringAbsences,
          JSON.stringify(nextRecurring),
        ),
        AsyncStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(nextReports)),
      ]);

      setReady(true);
    };

    void initialize();
  }, []);

  const saveEmployees = useCallback(async (data: Employee[]) => {
    const normalized = data.map(normalizeEmployee);
    setEmployees(normalized);
    await AsyncStorage.setItem(STORAGE_KEYS.employees, JSON.stringify(normalized));
  }, []);

  const saveRecurringAbsences = useCallback(async (data: RecurringAbsence[]) => {
    const normalized = data.map(normalizeRecurringAbsence);
    setRecurringAbsences(normalized);
    await AsyncStorage.setItem(
      STORAGE_KEYS.recurringAbsences,
      JSON.stringify(normalized),
    );
  }, []);

  const saveReports = useCallback(async (data: DailyReport[]) => {
    const normalized = data.map(normalizeStoredReport);
    setRawReports(normalized);
    await AsyncStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(normalized));
  }, []);

  const allReports = useMemo(
    () => rawReports.map((report) => normalizeReport(report)),
    [rawReports],
  );

  const reports = useMemo(() => {
    if (!user) {
      return [];
    }

    const visible =
      user.role === "ADMIN"
        ? rawReports
        : rawReports.filter((report) => report.createdBy === user.id);

    return visible.map((report) => normalizeReport(report));
  }, [rawReports, user]);

  const getReportByDate = useCallback(
    (date: string) => reports.find((report) => report.date === date),
    [reports],
  );

  const getReportById = useCallback(
    (id: string) => reports.find((report) => report.id === id),
    [reports],
  );

  const addEmployee = useCallback(
    async (values: { firstName: string; lastName: string }) => {
      const firstName = values.firstName.trim();
      const lastName = values.lastName.trim();
      if (!firstName || !lastName) {
        return;
      }

      const nextEmployee = normalizeEmployee({
        id: genId(),
        firstName,
        lastName,
        fullName: `${lastName} ${firstName}`.trim(),
        isActive: true,
        needsReview: false,
        importSource: "Ajout mobile",
        importedAt: new Date().toISOString(),
      });

      await saveEmployees([nextEmployee, ...employees]);
    },
    [employees, saveEmployees],
  );

  const updateEmployee = useCallback(
    async (id: string, values: Partial<Employee>) => {
      await saveEmployees(
        employees.map((employee) => {
          if (employee.id !== id) {
            return employee;
          }

          const firstName = values.firstName?.trim() ?? employee.firstName;
          const lastName = values.lastName?.trim() ?? employee.lastName;

          return normalizeEmployee({
            ...employee,
            ...values,
            firstName,
            lastName,
            fullName: values.fullName?.trim() || `${lastName} ${firstName}`.trim(),
          });
        }),
      );
    },
    [employees, saveEmployees],
  );

  const toggleEmployeeActive = useCallback(
    async (id: string) => {
      await saveEmployees(
        employees.map((employee) =>
          employee.id === id
            ? { ...employee, isActive: !employee.isActive }
            : employee,
        ),
      );
    },
    [employees, saveEmployees],
  );

  const createRecurringAbsence = useCallback(
    async (values: Omit<RecurringAbsence, "id">) => {
      const employeeId = values.employeeId.trim();
      const reasonId = values.reasonId.trim();
      if (!employeeId || !reasonId) {
        return { success: false, error: "Employe et motif obligatoires." };
      }

      if (recurringAbsences.some((entry) => entry.employeeId === employeeId)) {
        return {
          success: false,
          error: "Cet employe est deja configure parmi les absents recurrents.",
        };
      }

      await saveRecurringAbsences([
        ...recurringAbsences,
        normalizeRecurringAbsence({
          id: genId(),
          employeeId,
          reasonId,
          comment: values.comment,
        }),
      ]);

      return { success: true };
    },
    [recurringAbsences, saveRecurringAbsences],
  );

  const updateRecurringAbsence = useCallback(
    async (id: string, values: Omit<RecurringAbsence, "id">) => {
      const employeeId = values.employeeId.trim();
      const reasonId = values.reasonId.trim();
      if (!employeeId || !reasonId) {
        return { success: false, error: "Employe et motif obligatoires." };
      }

      if (
        recurringAbsences.some(
          (entry) => entry.id !== id && entry.employeeId === employeeId,
        )
      ) {
        return {
          success: false,
          error: "Cet employe existe deja parmi les absents recurrents.",
        };
      }

      await saveRecurringAbsences(
        recurringAbsences.map((entry) =>
          entry.id === id
            ? normalizeRecurringAbsence({ id, ...values })
            : entry,
        ),
      );

      return { success: true };
    },
    [recurringAbsences, saveRecurringAbsences],
  );

  const deleteRecurringAbsence = useCallback(
    async (id: string) => {
      await saveRecurringAbsences(
        recurringAbsences.filter((entry) => entry.id !== id),
      );
    },
    [recurringAbsences, saveRecurringAbsences],
  );

  const createOrUpdateReport = useCallback(
    async (date: string, updates: Partial<DailyReport>) => {
      if (!user) {
        throw new Error("Utilisateur non connecte.");
      }

      const existing = rawReports.find((report) => report.date === date);

      if (existing) {
        const updatedReport = normalizeStoredReport({
          ...existing,
          ...updates,
          introText: buildReportIntroduction(date),
          updatedAt: new Date().toISOString(),
        });
        await saveReports(
          rawReports.map((report) =>
            report.id === existing.id ? updatedReport : report,
          ),
        );
        return normalizeReport(updatedReport);
      }

      const recurringByEmployee = new Map<string, RecurringAbsence>();
      recurringAbsences.forEach((entry) => recurringByEmployee.set(entry.employeeId, entry));
      const defaultAbsenceReasonId =
        getDefaultAbsenceReasonId(absenceReasons) ||
        absenceReasons.find((reason) => reason.label === DEFAULT_ABSENCE_REASON_LABEL)?.id ||
        "";

      const defaultAbsences = Array.from(recurringByEmployee.values()).map((entry) =>
        normalizeAbsenceEntry({
          id: genId(),
          employeeId: entry.employeeId,
          reasonId: entry.reasonId || defaultAbsenceReasonId,
          comment: entry.comment,
        }),
      );

      const nextReport = normalizeStoredReport({
        id: genId(),
        date,
        lateEntries: [],
        absenceEntries: defaultAbsences,
        visitorCount: 0,
        introText: buildReportIntroduction(date),
        status: "DRAFT",
        createdBy: user.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...updates,
      });

      await saveReports([...rawReports, nextReport]);
      return normalizeReport(nextReport);
    },
    [absenceReasons, rawReports, recurringAbsences, saveReports, user],
  );

  const addLateEntry = useCallback(
    async (reportId: string, entry: Omit<LateEntry, "id" | "minutesLate">) => {
      const report = rawReports.find((candidate) => candidate.id === reportId);
      if (!report) {
        return { success: false, error: "Rapport introuvable." };
      }

      if (report.status === "FINALIZED") {
        return { success: false, error: "Le rapport est deja finalise." };
      }

      if (report.lateEntries.some((candidate) => candidate.employeeId === entry.employeeId)) {
        return { success: false, error: "Cet employe est deja dans les retards." };
      }

      if (
        report.absenceEntries.some((candidate) => candidate.employeeId === entry.employeeId)
      ) {
        return {
          success: false,
          error: "Un employe ne peut pas etre absent et en retard le meme jour.",
        };
      }

      const nextEntry = normalizeLateEntry({
        id: genId(),
        employeeId: entry.employeeId,
        arrivalTime: entry.arrivalTime,
        minutesLate: minutesLateFromArrival(entry.arrivalTime),
        note: entry.note,
      });

      await saveReports(
        rawReports.map((candidate) =>
          candidate.id !== reportId
            ? candidate
            : {
                ...candidate,
                lateEntries: [...candidate.lateEntries, nextEntry],
                updatedAt: new Date().toISOString(),
              },
        ),
      );

      return { success: true };
    },
    [rawReports, saveReports],
  );

  const removeLateEntry = useCallback(
    async (reportId: string, entryId: string) => {
      await saveReports(
        rawReports.map((report) =>
          report.id !== reportId
            ? report
            : {
                ...report,
                lateEntries: report.lateEntries.filter(
                  (entry) => entry.id !== entryId,
                ),
                updatedAt: new Date().toISOString(),
              },
        ),
      );
    },
    [rawReports, saveReports],
  );

  const addAbsenceEntry = useCallback(
    async (reportId: string, entry: Omit<AbsenceEntry, "id">) => {
      const report = rawReports.find((candidate) => candidate.id === reportId);
      if (!report) {
        return { success: false, error: "Rapport introuvable." };
      }

      if (report.status === "FINALIZED") {
        return { success: false, error: "Le rapport est deja finalise." };
      }

      if (
        report.absenceEntries.some((candidate) => candidate.employeeId === entry.employeeId)
      ) {
        return { success: false, error: "Cet employe est deja dans les absences." };
      }

      if (report.lateEntries.some((candidate) => candidate.employeeId === entry.employeeId)) {
        return {
          success: false,
          error: "Un employe ne peut pas etre absent et en retard le meme jour.",
        };
      }

      const nextEntry = normalizeAbsenceEntry({
        id: genId(),
        employeeId: entry.employeeId,
        reasonId: entry.reasonId,
        comment: entry.comment,
      });

      await saveReports(
        rawReports.map((candidate) =>
          candidate.id !== reportId
            ? candidate
            : {
                ...candidate,
                absenceEntries: [...candidate.absenceEntries, nextEntry],
                updatedAt: new Date().toISOString(),
              },
        ),
      );

      return { success: true };
    },
    [rawReports, saveReports],
  );

  const removeAbsenceEntry = useCallback(
    async (reportId: string, entryId: string) => {
      await saveReports(
        rawReports.map((report) =>
          report.id !== reportId
            ? report
            : {
                ...report,
                absenceEntries: report.absenceEntries.filter(
                  (entry) => entry.id !== entryId,
                ),
                updatedAt: new Date().toISOString(),
              },
        ),
      );
    },
    [rawReports, saveReports],
  );

  const setVisitorCount = useCallback(
    async (reportId: string, count: number) => {
      await saveReports(
        rawReports.map((report) =>
          report.id !== reportId
            ? report
            : {
                ...report,
                visitorCount: Math.max(0, count),
                updatedAt: new Date().toISOString(),
              },
        ),
      );
    },
    [rawReports, saveReports],
  );

  const finalizeReport = useCallback(
    async (reportId: string) => {
      await saveReports(
        rawReports.map((report) =>
          report.id !== reportId
            ? report
            : {
                ...report,
                status: "FINALIZED",
                updatedAt: new Date().toISOString(),
              },
        ),
      );
    },
    [rawReports, saveReports],
  );

  const reopenReport = useCallback(
    async (reportId: string) => {
      await saveReports(
        rawReports.map((report) =>
          report.id !== reportId
            ? report
            : {
                ...report,
                status: "DRAFT",
                updatedAt: new Date().toISOString(),
              },
        ),
      );
    },
    [rawReports, saveReports],
  );

  const deleteReport = useCallback(
    async (reportId: string) => {
      await saveReports(rawReports.filter((report) => report.id !== reportId));
    },
    [rawReports, saveReports],
  );

  const value = useMemo(
    () => ({
      ready,
      employees,
      absenceReasons,
      recurringAbsences,
      reports,
      allReports,
      addEmployee,
      updateEmployee,
      toggleEmployeeActive,
      createRecurringAbsence,
      updateRecurringAbsence,
      deleteRecurringAbsence,
      getReportByDate,
      getReportById,
      createOrUpdateReport,
      addLateEntry,
      removeLateEntry,
      addAbsenceEntry,
      removeAbsenceEntry,
      setVisitorCount,
      finalizeReport,
      reopenReport,
      deleteReport,
    }),
    [
      absenceReasons,
      addAbsenceEntry,
      addEmployee,
      addLateEntry,
      allReports,
      createOrUpdateReport,
      createRecurringAbsence,
      deleteRecurringAbsence,
      deleteReport,
      employees,
      finalizeReport,
      getReportByDate,
      getReportById,
      ready,
      recurringAbsences,
      removeAbsenceEntry,
      removeLateEntry,
      reopenReport,
      reports,
      setVisitorCount,
      toggleEmployeeActive,
      updateEmployee,
      updateRecurringAbsence,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  return useContext(DataContext);
}
