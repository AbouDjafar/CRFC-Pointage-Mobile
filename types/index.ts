export type UserRole = "ADMIN" | "AGENT";
export type ReportStatus = "DRAFT" | "FINALIZED";

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  jobTitle: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  createdBy?: string;
}

export interface Employee {
  id: string;
  fullName: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  needsReview: boolean;
  importSource?: string | null;
  importedAt?: string | null;
}

export interface AbsenceReason {
  id: string;
  label: string;
}

export interface RecurringAbsence {
  id: string;
  employeeId: string;
  reasonId: string;
  comment?: string;
}

export interface LateEntry {
  id: string;
  employeeId: string;
  arrivalTime: string;
  minutesLate: number;
  note?: string;
}

export interface AbsenceEntry {
  id: string;
  employeeId: string;
  reasonId: string;
  comment?: string;
}

export interface DailyReport {
  id: string;
  date: string;
  lateEntries: LateEntry[];
  absenceEntries: AbsenceEntry[];
  visitorCount: number;
  introText: string;
  status: ReportStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  pdfPath?: string | null;
}

export interface ReportSummaryMetrics {
  totalLate: number;
  totalAbsence: number;
  totalVisitors: number;
  totalIncidents: number;
  totalLateMinutes: number;
  uniqueLateEmployees: number;
  uniqueAbsentEmployees: number;
  averageLateMinutes: number;
  averageArrivalMinutes: number;
}
