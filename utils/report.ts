import { DEFAULT_ABSENCE_REASON_LABEL } from "@/constants/seed";
import { AbsenceReason, DailyReport, Employee, User } from "@/types";
import {
  formatLongFrenchDate,
  formatReportFrenchDate,
  formatArrivalForDocument,
  minutesLateFromArrival,
} from "@/utils/date";

export function buildReportIntroduction(date: string) {
  return [
    "Monsieur le Coordonnateur National,",
    "",
    "Dans le cadre des missions qui sont a ma charge, je viens par la presente vous faire le point sur les presences du jour.",
    "",
    `Vous trouverez-ci apres la liste des retards, des absences et des visiteurs de la journee du ${formatReportFrenchDate(
      date,
    )}.`,
  ].join("\n");
}

export function buildVisitorsSentence(count: number) {
  return `Les visiteurs enregistres en ce jour sont au nombre de ${count} personne${
    count > 1 ? "s" : ""
  }.`;
}

export function buildReportMeta(date: string) {
  return {
    cityLine: `Yaounde, le ${formatLongFrenchDate(date)}`,
    subject: "Objet : Compte rendu de la journee",
  };
}

export function getDefaultAbsenceReasonId(absenceReasons: AbsenceReason[]) {
  return (
    absenceReasons.find((reason) => reason.label === DEFAULT_ABSENCE_REASON_LABEL)?.id ??
    absenceReasons[0]?.id ??
    ""
  );
}

export function getEmployeeLabel(employeeId: string, employees: Employee[]) {
  return employees.find((employee) => employee.id === employeeId)?.fullName ?? "Inconnu";
}

export function getReasonLabel(reasonId: string, reasons: AbsenceReason[]) {
  return reasons.find((reason) => reason.id === reasonId)?.label ?? "Inconnu";
}

export function getUserDisplayName(user?: Pick<User, "firstName" | "lastName"> | null) {
  if (!user) {
    return "Agent";
  }

  return `${user.lastName} ${user.firstName}`.trim();
}

export function getReportAuthorSummary(user?: User | null) {
  if (!user) {
    return {
      authorName: "Agent",
      authorJobTitle: "Agent de saisie",
    };
  }

  return {
    authorName: getUserDisplayName(user),
    authorJobTitle: user.jobTitle,
  };
}

export function normalizeLateEntry(
  entry: Pick<DailyReport["lateEntries"][number], "employeeId" | "arrivalTime" | "note"> & {
    id: string;
    minutesLate?: number;
  },
) {
  return {
    ...entry,
    minutesLate:
      typeof entry.minutesLate === "number"
        ? entry.minutesLate
        : minutesLateFromArrival(entry.arrivalTime),
    note: entry.note?.trim() || undefined,
  };
}

export function normalizeReport<T extends DailyReport>(report: T): T & { finalized: boolean } {
  return {
    ...report,
    introText: report.introText || buildReportIntroduction(report.date),
    lateEntries: report.lateEntries.map(normalizeLateEntry),
    finalized: report.status === "FINALIZED",
  };
}

export function formatLateDetail(arrivalTime: string, minutesLate: number) {
  return `${formatArrivalForDocument(arrivalTime)} · ${minutesLate} min`;
}
