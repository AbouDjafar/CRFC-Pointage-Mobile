import * as XLSX from "xlsx";

import { AbsenceReason, DailyReport, Employee, User } from "@/types";
import { saveBase64ToDownloads } from "@/utils/downloads";
import {
  getEmployeeLabel,
  getReasonLabel,
  getUserDisplayName,
} from "@/utils/report";

function formatShortDate(date: string) {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

export async function exportExcelToDownloads(params: {
  reports: DailyReport[];
  employees: Employee[];
  absenceReasons: AbsenceReason[];
  users: User[];
  startLabel: string;
  endLabel: string;
}) {
  const { reports, employees, absenceReasons, users, startLabel, endLabel } = params;

  const sortedReports = [...reports].sort((left, right) => left.date.localeCompare(right.date));

  const summaryRows = sortedReports.map((report) => ({
    Date: formatShortDate(report.date),
    Redacteur:
      getUserDisplayName(users.find((user) => user.id === report.createdBy)) ||
      "Agent",
    Statut: report.status === "FINALIZED" ? "Finalise" : "Brouillon",
    Retards: report.lateEntries.length,
    Absences: report.absenceEntries.length,
    Visiteurs: report.visitorCount,
  }));

  const lateRows = sortedReports.flatMap((report) =>
    report.lateEntries.map((entry) => ({
      Date: formatShortDate(report.date),
      Employe: getEmployeeLabel(entry.employeeId, employees),
      "Heure d'arrivee": entry.arrivalTime,
      "Minutes de retard": entry.minutesLate,
      Note: entry.note || "",
    })),
  );

  const absenceRows = sortedReports.flatMap((report) =>
    report.absenceEntries.map((entry) => ({
      Date: formatShortDate(report.date),
      Employe: getEmployeeLabel(entry.employeeId, employees),
      Motif: getReasonLabel(entry.reasonId, absenceReasons),
      Commentaire: entry.comment || "",
    })),
  );

  const totals = [
    {
      "Debut periode": startLabel,
      "Fin periode": endLabel,
      Rapports: sortedReports.length,
      Retards: sortedReports.reduce(
        (sum, report) => sum + report.lateEntries.length,
        0,
      ),
      Absences: sortedReports.reduce(
        (sum, report) => sum + report.absenceEntries.length,
        0,
      ),
      Visiteurs: sortedReports.reduce(
        (sum, report) => sum + report.visitorCount,
        0,
      ),
    },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      summaryRows.length ? summaryRows : [{ Message: "Aucun rapport sur cette periode." }],
    ),
    "Synthese",
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(totals),
    "Totaux",
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      lateRows.length ? lateRows : [{ Message: "Aucun retard sur cette periode." }],
    ),
    "Retards",
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      absenceRows.length ? absenceRows : [{ Message: "Aucune absence sur cette periode." }],
    ),
    "Absences",
  );

  const base64 = XLSX.write(workbook, {
    type: "base64",
    bookType: "xlsx",
  });

  const fileName = `synthese-rapports-${startLabel}_${endLabel}.xlsx`;
  const uri = await saveBase64ToDownloads({
    fileName,
    base64,
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  return { uri, fileName };
}
