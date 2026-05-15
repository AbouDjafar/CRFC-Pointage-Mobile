import * as Print from "expo-print";

import { AbsenceReason, DailyReport, Employee } from "@/types";
import { assetToDataUri } from "@/utils/assets";
import {
  buildReportMeta,
  buildVisitorsSentence,
  getEmployeeLabel,
  getReasonLabel,
} from "@/utils/report";
import { formatArrivalForDocument } from "@/utils/date";
import { saveFileUriToDownloads } from "@/utils/downloads";

async function getPdfAssets() {
  const [background, logo] = await Promise.all([
    assetToDataUri(
      require("@/assets/images/crfc_template_background.jpg"),
      "image/jpeg",
    ),
    assetToDataUri(require("@/assets/images/logo-crfc.jpg"), "image/jpeg"),
  ]);

  return { background, logo };
}

function splitParagraphs(text: string) {
  return text.split("\n").filter(Boolean);
}

export async function generateReportHtml(params: {
  report: DailyReport;
  employees: Employee[];
  absenceReasons: AbsenceReason[];
  authorName: string;
  authorJobTitle: string;
}) {
  const { report, employees, absenceReasons, authorName, authorJobTitle } = params;
  const assets = await getPdfAssets();
  const meta = buildReportMeta(report.date);

  const lateRows =
    report.lateEntries.length > 0
      ? report.lateEntries
          .map(
            (entry, index) => `
        <tr>
          <td class="cell-index">${index + 1}</td>
          <td class="cell-name">${getEmployeeLabel(entry.employeeId, employees)}</td>
          <td class="cell-value">${formatArrivalForDocument(entry.arrivalTime)}</td>
        </tr>`,
          )
          .join("")
      : `
        <tr>
          <td class="cell-index"></td>
          <td class="cell-name"></td>
          <td class="cell-value"></td>
        </tr>`;

  const absenceRows =
    report.absenceEntries.length > 0
      ? report.absenceEntries
          .map(
            (entry, index) => `
        <tr>
          <td class="cell-index">${index + 1}</td>
          <td class="cell-name">${getEmployeeLabel(entry.employeeId, employees)}</td>
          <td class="cell-value">${getReasonLabel(entry.reasonId, absenceReasons)}</td>
        </tr>`,
          )
          .join("")
      : `
        <tr>
          <td class="cell-index"></td>
          <td class="cell-name"></td>
          <td class="cell-value"></td>
        </tr>`;

  const introParagraphs = splitParagraphs(report.introText)
    .map((paragraph) => `<p class="paragraph">${paragraph}</p>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      @page {
        size: A4;
        margin: 0;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        font-family: "Times New Roman", serif;
        color: #161616;
        background: #ffffff;
      }

      .page {
        position: relative;
        width: 210mm;
        min-height: 297mm;
        padding: 29mm 16.2mm 23mm 16.2mm;
      }

      .page::before {
        content: "";
        position: absolute;
        inset: 0;
        background: url("${assets.background}") center / cover no-repeat;
        z-index: 0;
      }

      .content {
        position: relative;
        z-index: 1;
      }

      .date-line {
        text-align: right;
        font-size: 11pt;
        line-height: 1.3;
        margin-bottom: 6px;
      }

      .addressee-row {
        display: flex;
        justify-content: flex-end;
        margin-bottom: 10px;
      }

      .addressee-box {
        width: 55%;
        text-align: center;
        font-size: 11pt;
        line-height: 1.25;
      }

      .addressee-box strong {
        font-weight: 700;
      }

      .subject {
        margin-bottom: 10px;
        font-size: 11pt;
      }

      .subject .underline {
        text-decoration: underline;
      }

      .paragraph {
        margin: 0 0 5px;
        font-size: 11pt;
        line-height: 1.3;
        text-align: justify;
        text-indent: 28px;
      }

      .section-title {
        margin: 8px 0 4px;
        font-size: 11pt;
        font-weight: 700;
        text-align: center;
        text-decoration: underline;
      }

      table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 8px;
        border: 1px solid #1f1f1f;
      }

      thead th {
        background: #d9d9d9;
        font-size: 10pt;
        font-weight: 700;
        text-align: center;
      }

      th,
      td {
        border-bottom: 1px solid #1f1f1f;
        padding: 2px 5px;
        vertical-align: top;
      }

      tr:last-child td {
        border-bottom: none;
      }

      .cell-index,
      .cell-index-head {
        width: 9%;
        text-align: center;
        border-right: 1px solid #1f1f1f;
      }

      .cell-name,
      .cell-name-head {
        width: 61%;
        border-right: 1px solid #1f1f1f;
      }

      .cell-value,
      .cell-value-head {
        width: 30%;
      }

      .cell-index,
      .cell-name,
      .cell-value {
        font-size: 10pt;
      }

      .visitors-title {
        margin-top: 4px;
        margin-bottom: 3px;
        font-size: 11pt;
        font-weight: 700;
        text-align: center;
        text-decoration: underline;
      }

      .closing {
        margin-top: 5px;
        font-size: 11pt;
        line-height: 1.3;
        text-align: justify;
        text-indent: 28px;
      }

      .signature-block {
        margin-top: 18px;
        padding-right: 10px;
        text-align: right;
      }

      .signature-name {
        font-weight: 700;
        font-size: 11pt;
      }

      .signature-role {
        margin-top: 2px;
        font-size: 10pt;
      }

      .top-logo {
        position: absolute;
        top: 13mm;
        left: 13mm;
        width: 28mm;
        height: auto;
        z-index: 1;
        opacity: 0.001;
      }
    </style>
  </head>
  <body>
    <div class="page">
      <img class="top-logo" src="${assets.logo}" alt="CRFC" />
      <div class="content">
        <div class="date-line">${meta.cityLine}</div>

        <div class="addressee-row">
          <div class="addressee-box">
            <div>A</div>
            <div><strong>L'attention de Monsieur le Coordonnateur National</strong></div>
            <div><strong>du Centre de Reseaux des Filieres de Croissance (CRFC)</strong></div>
            <div><strong>au Cameroun</strong></div>
          </div>
        </div>

        <div class="subject">
          <span class="underline">Objet</span> : Compte rendu de la journee
        </div>

        ${introParagraphs}

        <div class="section-title">Retards</div>
        <table>
          <thead>
            <tr>
              <th class="cell-index-head">N°</th>
              <th class="cell-name-head">NOMS ET PRENOMS</th>
              <th class="cell-value-head">HEURE D'ARRIVEE</th>
            </tr>
          </thead>
          <tbody>${lateRows}</tbody>
        </table>

        <div class="section-title">Absents</div>
        <table>
          <thead>
            <tr>
              <th class="cell-index-head">N°</th>
              <th class="cell-name-head">NOMS ET PRENOMS</th>
              <th class="cell-value-head">MOTIF</th>
            </tr>
          </thead>
          <tbody>${absenceRows}</tbody>
        </table>

        <div class="visitors-title">Visiteurs enregistres</div>
        <p class="paragraph">${buildVisitorsSentence(report.visitorCount)}</p>

        <p class="closing">
          Dans l'attente de vos instructions, je vous prie d'agreer Monsieur le
          Coordonnateur National, l'expression de mon profond respect.
        </p>

        <div class="signature-block">
          <div class="signature-name">${authorName}</div>
          <div class="signature-role">${authorJobTitle}</div>
        </div>
      </div>
    </div>
  </body>
</html>`;
}

export async function exportReportPdfToDownloads(params: {
  report: DailyReport;
  employees: Employee[];
  absenceReasons: AbsenceReason[];
  authorName: string;
  authorJobTitle: string;
}) {
  const html = await generateReportHtml(params);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  const fileName = `rapport-pointage-${params.report.date}.pdf`;
  const savedUri = await saveFileUriToDownloads({
    fileName,
    sourceUri: uri,
    mimeType: "application/pdf",
  });

  return { uri: savedUri, fileName };
}
