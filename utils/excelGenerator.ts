import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import { AbsenceReason, DailyReport, Employee, User } from '@/types';

function fmt(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export async function exportExcel(params: {
  reports: DailyReport[];
  employees: Employee[];
  absenceReasons: AbsenceReason[];
  author: User;
  periodStart: string;
  periodEnd: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const { reports, employees, absenceReasons, author, periodStart, periodEnd } = params;

    const getEmpName = (id: string) => employees.find((e) => e.id === id)?.fullName ?? 'Inconnu';
    const getReasonLabel = (id: string) => absenceReasons.find((r) => r.id === id)?.label ?? 'Inconnu';
    const sorted = [...reports].sort((a, b) => a.date.localeCompare(b.date));

    const totalLate = sorted.reduce((s, r) => s + r.lateEntries.length, 0);
    const totalAbsent = sorted.reduce((s, r) => s + r.absenceEntries.length, 0);
    const totalVisitors = sorted.reduce((s, r) => s + r.visitorCount, 0);
    const totalLateMin = sorted.reduce((s, r) => s + r.lateEntries.reduce((a, e) => a + e.minutesLate, 0), 0);
    const avgLateMin = totalLate > 0 ? Math.round(totalLateMin / totalLate) : 0;

    const synthData: (string | number)[][] = [
      [`CRFC - Synthèse des Rapports de Pointage`],
      [`Période : ${fmt(periodStart)} — ${fmt(periodEnd)}`],
      [`Généré par : ${author.firstName} ${author.lastName} (${author.jobTitle})`],
      [`Date d'export : ${new Date().toLocaleDateString('fr-FR')}`],
      [],
      ['Date', 'Retards', 'Absences', 'Visiteurs', 'Minutes de retard', 'Statut'],
      ...sorted.map((r) => [
        fmt(r.date),
        r.lateEntries.length,
        r.absenceEntries.length,
        r.visitorCount,
        r.lateEntries.reduce((s, e) => s + e.minutesLate, 0),
        r.status === 'FINALIZED' ? 'Finalisé' : 'Brouillon',
      ]),
      [],
      ['TOTAL', totalLate, totalAbsent, totalVisitors, totalLateMin, `${sorted.filter((r) => r.status === 'FINALIZED').length}/${sorted.length} finalisés`],
    ];

    const totauxData: (string | number)[][] = [
      ['Indicateur', 'Valeur'],
      ['Nombre de rapports', sorted.length],
      ['Total retards', totalLate],
      ['Total absences', totalAbsent],
      ['Total incidents (retards + absences)', totalLate + totalAbsent],
      ['Total visiteurs', totalVisitors],
      ['Total minutes de retard', totalLateMin],
      ['Retard moyen (min)', avgLateMin],
      ['Rapports finalisés', sorted.filter((r) => r.status === 'FINALIZED').length],
    ];

    const lateData: (string | number)[][] = [
      ['Date', 'Noms et Prénoms', 'Heure d\'arrivée', 'Minutes de retard'],
      ...sorted.flatMap((r) =>
        r.lateEntries.map((e) => [fmt(r.date), getEmpName(e.employeeId), e.arrivalTime, e.minutesLate])
      ),
    ];

    const absenceData: (string | number)[][] = [
      ['Date', 'Noms et Prénoms', 'Motif', 'Observations'],
      ...sorted.flatMap((r) =>
        r.absenceEntries.map((e) => [fmt(r.date), getEmpName(e.employeeId), getReasonLabel(e.reasonId), e.comment ?? ''])
      ),
    ];

    const wb = XLSX.utils.book_new();
    const wsSynth = XLSX.utils.aoa_to_sheet(synthData);
    wsSynth['!cols'] = [{ wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 18 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, wsSynth, 'Synthèse');

    const wsTotaux = XLSX.utils.aoa_to_sheet(totauxData);
    wsTotaux['!cols'] = [{ wch: 36 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, wsTotaux, 'Totaux');

    const wsLate = XLSX.utils.aoa_to_sheet(lateData);
    wsLate['!cols'] = [{ wch: 14 }, { wch: 34 }, { wch: 16 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, wsLate, 'Retards');

    const wsAbsence = XLSX.utils.aoa_to_sheet(absenceData);
    wsAbsence['!cols'] = [{ wch: 14 }, { wch: 34 }, { wch: 24 }, { wch: 32 }];
    XLSX.utils.book_append_sheet(wb, wsAbsence, 'Absences');

    const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
    const fileName = `synthese-rapports-${periodStart}_${periodEnd}.xlsx`;
    const fileUri = `${FileSystem.documentDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, base64, { encoding: FileSystem.EncodingType.Base64 });

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) return { success: false, error: 'Le partage n\'est pas disponible sur cette plateforme.' };
    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: 'Exporter la synthèse Excel',
      UTI: 'com.microsoft.excel.xlsx',
    });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e?.message ?? 'Erreur lors de la génération Excel.' };
  }
}
