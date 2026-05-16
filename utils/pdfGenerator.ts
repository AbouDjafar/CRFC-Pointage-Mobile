import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { AbsenceReason, DailyReport, Employee, User } from '@/types';

function buildCityLine(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const obj = new Date(y, m - 1, d);
  const monthName = obj.toLocaleDateString('fr-FR', { month: 'long' });
  return `Yaoundé, le ${d} ${monthName} ${y}`;
}

function numberToFrench(n: number): string {
  const units = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
  if (n <= 16) return units[n];
  if (n < 20) return `dix-${units[n - 10]}`;
  if (n < 70) {
    const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
    const ten = Math.floor(n / 10);
    const rest = n % 10;
    if (rest === 0) return tens[ten];
    if (rest === 1) return `${tens[ten]} et un`;
    return `${tens[ten]}-${numberToFrench(rest)}`;
  }
  if (n < 80) {
    if (n === 71) return 'soixante et onze';
    return `soixante-${numberToFrench(n - 60)}`;
  }
  if (n < 100) {
    if (n === 80) return 'quatre-vingts';
    return `quatre-vingt-${numberToFrench(n - 80)}`;
  }
  if (n < 1000) {
    const hundred = Math.floor(n / 100);
    const rest = n % 100;
    const prefix = hundred === 1 ? 'cent' : `${units[hundred]} cent`;
    if (rest === 0) return hundred > 1 ? `${prefix}s` : prefix;
    return `${prefix} ${numberToFrench(rest)}`;
  }
  const thousand = Math.floor(n / 1000);
  const rest = n % 1000;
  const prefix = thousand === 1 ? 'mille' : `${numberToFrench(thousand)} mille`;
  if (rest === 0) return prefix;
  return `${prefix} ${numberToFrench(rest)}`;
}

function buildVisitorsSentence(count: number): string {
  return `Les visiteurs enregistrés en ce jour sont au nombre ${numberToFrench(Math.max(0, count))} (${count}) personnes.`;
}

function formatArrival(time: string): string {
  const [hh, mm] = time.split(':');
  return `${hh}h${mm}`;
}

function buildIntroParagraphs(date: string): string[] {
  const [y, m, d] = date.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const fullDate = dateObj.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  return [
    'Dans le cadre des missions qui sont à ma charge, je viens par la présente vous faire le point sur les présences du jour.',
    `Vous trouverez-ci après la liste des retards, des absences et des visiteurs de la journée du ${fullDate}.`,
  ];
}

async function loadLetterheadBase64(): Promise<string | null> {
  try {
    const asset = Asset.fromModule(require('@/assets/images/crfc_template_background.jpg'));
    await asset.downloadAsync();
    if (!asset.localUri) return null;
    const b64 = await FileSystem.readAsStringAsync(asset.localUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return `data:image/jpeg;base64,${b64}`;
  } catch {
    return null;
  }
}

function buildHTML(params: {
  report: DailyReport;
  employees: Employee[];
  absenceReasons: AbsenceReason[];
  author: User;
  letterheadDataUri: string | null;
}): string {
  const { report, employees, absenceReasons, author, letterheadDataUri } = params;
  const getEmpName = (id: string) => employees.find((e) => e.id === id)?.fullName ?? 'Inconnu';
  const getReasonLabel = (id: string) => absenceReasons.find((r) => r.id === id)?.label ?? 'Inconnu';

  const lateRows = report.lateEntries.length > 0
    ? report.lateEntries.map((e, i) => `
      <tr>
        <td class="ci">${i + 1}</td>
        <td class="cn">${getEmpName(e.employeeId)}</td>
        <td class="cv">${formatArrival(e.arrivalTime)}</td>
      </tr>`).join('')
    : '<tr><td class="ci"></td><td class="cn"></td><td class="cv"></td></tr>';

  const absenceRows = report.absenceEntries.length > 0
    ? report.absenceEntries.map((e, i) => `
      <tr>
        <td class="ci">${i + 1}</td>
        <td class="cn">${getEmpName(e.employeeId)}</td>
        <td class="cv">${getReasonLabel(e.reasonId)}</td>
      </tr>`).join('')
    : '<tr><td class="ci"></td><td class="cn"></td><td class="cv"></td></tr>';

  const introParagraphs = buildIntroParagraphs(report.date)
    .map((p) => `<p class="para">${p}</p>`).join('');

  const bgStyle = letterheadDataUri
    ? `<img src="${letterheadDataUri}" class="bg" />`
    : `<div class="bg-fallback"></div>`;

  const authorName = `${author.firstName} ${author.lastName}`.trim();
  const authorTitle = author.jobTitle || 'Agent';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 210mm;
    height: 297mm;
    font-family: 'Times New Roman', Times, serif;
    font-size: 11pt;
    color: #161616;
    position: relative;
    overflow: hidden;
  }
  .bg {
    position: absolute;
    top: 0; left: 0;
    width: 210mm; height: 297mm;
    z-index: 0;
  }
  .bg-fallback {
    position: absolute;
    top: 0; left: 0;
    width: 100%; height: 100%;
    background: #fff;
    z-index: 0;
  }
  .content {
    position: absolute;
    top: 38.8mm;
    left: 22.5mm;
    right: 22.5mm;
    bottom: 31.75mm;
    z-index: 1;
    overflow: hidden;
  }
  .date-line {
    text-align: right;
    font-size: 11pt;
    line-height: 1.25;
    margin-bottom: 5pt;
  }
  .addressee-row {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 8pt;
  }
  .addressee-box {
    width: 74%;
    text-align: center;
  }
  .addressee-box p {
    font-size: 11pt;
    line-height: 1.25;
  }
  .addressee-box .bold { font-weight: bold; }
  .subject {
    margin-bottom: 8pt;
    font-size: 11pt;
    font-weight: bold;
  }
  .subject span { text-decoration: underline; font-weight: bold; }
  .para {
    font-size: 11pt;
    line-height: 1.3;
    margin-bottom: 4pt;
    text-align: justify;
    text-indent: 28pt;
  }
  .section-title {
    margin-top: 7pt;
    margin-bottom: 3pt;
    font-weight: bold;
    font-size: 11pt;
    text-align: center;
    text-decoration: underline;
  }
  table {
    border-collapse: collapse;
    width: 100%;
    margin-bottom: 6pt;
  }
  table, th, td { border: 1pt solid #1f1f1f; }
  th {
    background: #d9d9d9;
    font-weight: bold;
    font-size: 10pt;
    text-align: center;
    padding: 1pt 3pt;
  }
  td { font-size: 10pt; padding: 1pt 3pt; }
  .ci { width: 9%; text-align: center; }
  .cn { width: 61%; }
  .cv { width: 30%; }
  .visitors-title {
    margin-top: 4pt;
    margin-bottom: 2pt;
    font-weight: bold;
    font-size: 11pt;
    text-align: center;
    text-decoration: underline;
  }
  .closing {
    font-size: 11pt;
    line-height: 1.3;
    margin-top: 4pt;
    text-align: justify;
    text-indent: 28pt;
  }
  .signature {
    text-align: right;
    margin-top: 14pt;
    padding-right: 8pt;
  }
  .signature .name { font-weight: bold; font-size: 11pt; }
  .signature .title { font-size: 10pt; color: #444; }
</style>
</head>
<body>
  ${bgStyle}
  <div class="content">
    <div class="date-line">${buildCityLine(report.date)}</div>

    <div class="addressee-row">
      <div class="addressee-box">
        <p>A</p>
        <p class="bold">L’attention de Monsieur le Coordonnateur National</p>
        <p class="bold">du Centre de Réseaux des Filières de Croissance (CRFC) au Cameroun</p>
      </div>
    </div>

    <div class="subject">
      <span>Objet</span> : Compte rendu de la journée
    </div>

    <p class="para" style="font-weight: bold; margin-bottom: 8pt;">Monsieur le Coordonnateur National,</p>

    ${introParagraphs}

    <div class="section-title">Retards</div>
    <table>
      <thead>
        <tr>
          <th class="ci">N°</th>
          <th class="cn">NOMS ET PRÉNOMS</th>
          <th class="cv">HEURE D’ARRIVÉE</th>
        </tr>
      </thead>
      <tbody>${lateRows}</tbody>
    </table>

    <div class="section-title">Absents</div>
    <table>
      <thead>
        <tr>
          <th class="ci">N°</th>
          <th class="cn">NOMS ET PRÉNOMS</th>
          <th class="cv">MOTIF</th>
        </tr>
      </thead>
      <tbody>${absenceRows}</tbody>
    </table>

    <div class="visitors-title">Visiteurs enregistrés</div>
    <p class="para">${buildVisitorsSentence(report.visitorCount)}</p>

    <p class="closing">
      Dans l’attente de vos instructions, je vous prie d’agréer Monsieur le Coordonnateur National, l’expression de mon profond respect.
    </p>

    <div class="signature">
      <div class="name">${authorName}</div>
      <div class="title">${authorTitle}</div>
    </div>
  </div>
</body>
</html>`;
}

export async function generateAndSharePDF(params: {
  report: DailyReport;
  employees: Employee[];
  absenceReasons: AbsenceReason[];
  author: User;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const letterheadDataUri = await loadLetterheadBase64();
    const html = buildHTML({ ...params, letterheadDataUri });
    const { uri } = await Print.printToFileAsync({ html, base64: false });

    const dateStr = params.report.date;
    const fileName = `rapport-pointage-${dateStr}.pdf`;
    const destUri = `${FileSystem.documentDirectory}${fileName}`;
    await FileSystem.copyAsync({ from: uri, to: destUri });

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(destUri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Partager le rapport PDF',
        UTI: 'com.adobe.pdf',
      });
    } else {
      return { success: false, error: 'Le partage n’est pas disponible sur cette plateforme.' };
    }
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e?.message ?? 'Erreur lors de la génération PDF.' };
  }
}
