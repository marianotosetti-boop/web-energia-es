/**
 * Exportación 100% client-side sin librerías externas pesadas (0 KB dependencias):
 * 1. CSV con BOM UTF-8 compatible con Excel / LibreOffice / Google Sheets.
 * 2. XLSX nativo (Office Open XML Stored ZIP CRC32) que abre directamente en Excel / Sheets.
 * 3. PDF 1.4 vectorial con cabecera corporativa FocoEnergía ES, parámetros, desglose y sello energia.focofinancieroes.com.
 */

export interface ReportKeyValue {
  label: string;
  value: string;
}

export interface ReportTableSection {
  heading: string;
  headers: string[];
  rows: (string | number)[][];
}

export interface ClientReportPayload {
  filenameBase: string;
  reportTitle: string;
  reportSubtitle: string;
  parameters: ReportKeyValue[];
  highlights: ReportKeyValue[];
  tables: ReportTableSection[];
  verdictNote?: string;
}

const BRAND_DOMAIN = 'energia.focofinancieroes.com';
const BRAND_TITLE = 'FocoEnergia ES by FocoFinanciero';

function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof window === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ============================================================================
 * 1. CSV EXPORT (UTF-8 BOM, separador ';' o ',' compatible; usamos ',' estándar RFC 4180)
 * ========================================================================== */
function escapeCsv(val: string | number): string {
  const s = typeof val === 'number' ? (Number.isFinite(val) ? val.toFixed(2) : '0.00') : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportReportCsv(payload: ClientReportPayload): void {
  const dateStr = new Date().toISOString().slice(0, 10);
  const lines: string[] = [];

  lines.push([`FocoEnergía ES (${BRAND_DOMAIN})`, payload.reportTitle].map(escapeCsv).join(','));
  lines.push(['Fecha de generación', dateStr, 'Web oficial', `https://${BRAND_DOMAIN}`].map(escapeCsv).join(','));
  lines.push('');

  lines.push(['PARÁMETROS SELECCIONADOS', 'VALOR'].map(escapeCsv).join(','));
  for (const p of payload.parameters) {
    lines.push([p.label, p.value].map(escapeCsv).join(','));
  }
  lines.push('');

  lines.push(['RESUMEN DE RESULTADOS CLAVE', 'VALOR'].map(escapeCsv).join(','));
  for (const h of payload.highlights) {
    lines.push([h.label, h.value].map(escapeCsv).join(','));
  }
  lines.push('');

  for (const t of payload.tables) {
    lines.push([t.heading].map(escapeCsv).join(','));
    lines.push(t.headers.map(escapeCsv).join(','));
    for (const r of t.rows) {
      lines.push(r.map(escapeCsv).join(','));
    }
    lines.push('');
  }

  if (payload.verdictNote) {
    lines.push(['VEREDICTO / NOTA', payload.verdictNote].map(escapeCsv).join(','));
  }
  lines.push([
    'AVISO LEGAL',
    `Simulación orientativa generada localmente en https://${BRAND_DOMAIN}. No constituye oferta contractual vinculante ni asesoramiento fiscal.`,
  ].map(escapeCsv).join(','));

  const content = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, `${payload.filenameBase}-${dateStr}.csv`);
}

/* ============================================================================
 * 2. NATIVE XLSX EXPORT (Pure JS Stored-ZIP Office Open XML Workbook)
 * ========================================================================== */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildStoredZip(files: { name: string; data: Uint8Array }[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data = file.data;
    const crc = crc32(data);

    const local = new Uint8Array(30 + nameBytes.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5821, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    local.set(data, 30 + nameBytes.length);
    localParts.push(local);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5821, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralParts.push(central);

    offset += local.length;
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts as BlobPart[], ...centralParts as BlobPart[], eocd as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colLetter(colIdx: number): string {
  let n = colIdx + 1;
  let s = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function exportReportXlsx(payload: ClientReportPayload): void {
  const dateStr = new Date().toISOString().slice(0, 10);
  const encoder = new TextEncoder();

  type SheetCell = { val: string | number; style?: number };
  const sheetRows: SheetCell[][] = [];

  sheetRows.push([{ val: `FocoEnergía ES — ${payload.reportTitle}`, style: 1 }]);
  sheetRows.push([{ val: `${payload.reportSubtitle} | Web: https://${BRAND_DOMAIN} | Fecha: ${dateStr}`, style: 2 }]);
  sheetRows.push([]);

  sheetRows.push([
    { val: 'Parámetro Seleccionado', style: 3 },
    { val: 'Valor', style: 3 },
  ]);
  for (const p of payload.parameters) {
    sheetRows.push([{ val: p.label, style: 0 }, { val: p.value, style: 0 }]);
  }
  sheetRows.push([]);

  sheetRows.push([
    { val: 'Resumen Ejecutivo de Resultados', style: 3 },
    { val: 'Importe / Indicador', style: 3 },
  ]);
  for (const h of payload.highlights) {
    sheetRows.push([{ val: h.label, style: 4 }, { val: h.value, style: 4 }]);
  }
  sheetRows.push([]);

  for (const t of payload.tables) {
    sheetRows.push([{ val: t.heading, style: 1 }]);
    sheetRows.push(t.headers.map((hdr) => ({ val: hdr, style: 3 })));
    for (const r of t.rows) {
      sheetRows.push(r.map((cell) => ({ val: cell, style: 0 })));
    }
    sheetRows.push([]);
  }

  if (payload.verdictNote) {
    sheetRows.push([{ val: 'Veredicto / Conclusión:', style: 4 }, { val: payload.verdictNote, style: 0 }]);
  }
  sheetRows.push([
    {
      val: `Simulación orientativa generada en https://${BRAND_DOMAIN}. No constituye presupuesto vinculante ni asesoría fiscal.`,
      style: 2,
    },
  ]);

  const rowsXml = sheetRows
    .map((cells, rIdx) => {
      const rowNum = rIdx + 1;
      if (cells.length === 0) return `<row r="${rowNum}"/>`;
      const cellsXml = cells
        .map((c, cIdx) => {
          const ref = `${colLetter(cIdx)}${rowNum}`;
          const st = c.style ?? 0;
          if (typeof c.val === 'number' && Number.isFinite(c.val)) {
            return `<c r="${ref}" s="${st}"><v>${Number(c.val.toFixed(4))}</v></c>`;
          }
          return `<c r="${ref}" s="${st}" t="inlineStr"><is><t>${escapeXml(String(c.val))}</t></is></c>`;
        })
        .join('');
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join('');

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="40" customWidth="1"/>
    <col min="2" max="6" width="22" customWidth="1"/>
  </cols>
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="4">
    <font><sz val="11"/><color rgb="FF0B1528"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FF0B1528"/><name val="Calibri"/></font>
    <font><i/><sz val="10"/><color rgb="FF64748B"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0B1528"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="5">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="FocoEnergia ES 2026" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const zipBlob = buildStoredZip([
    { name: '[Content_Types].xml', data: encoder.encode(contentTypesXml) },
    { name: '_rels/.rels', data: encoder.encode(rootRelsXml) },
    { name: 'xl/workbook.xml', data: encoder.encode(workbookXml) },
    { name: 'xl/_rels/workbook.xml.rels', data: encoder.encode(workbookRelsXml) },
    { name: 'xl/styles.xml', data: encoder.encode(stylesXml) },
    { name: 'xl/worksheets/sheet1.xml', data: encoder.encode(sheetXml) },
  ]);

  triggerBlobDownload(zipBlob, `${payload.filenameBase}-${dateStr}.xlsx`);
}

/* ============================================================================
 * 3. NATIVE VECTOR PDF 1.4 SUMMARY EXPORT (WinAnsi / Euro octal \200 support)
 * ========================================================================== */
function toPdfWinAnsi(input: string): string {
  const normalized = input
    .replace(/\u20AC/g, '\x80') // Símbolo € en WinAnsiEncoding es byte 0x80 (\200)
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2192/g, '->')
    .replace(/\u2265/g, '>=')
    .replace(/\u00A0/g, ' ')
    .replace(/\u202F/g, ' ');

  let out = '';
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if (code === 40 || code === 41 || code === 92) {
      out += '\\' + normalized[i];
    } else if (code >= 32 && code <= 126) {
      out += normalized[i];
    } else if (code === 128 || (code >= 160 && code <= 255)) {
      out += '\\' + code.toString(8).padStart(3, '0');
    } else {
      out += ' ';
    }
  }
  return out;
}

function truncateText(text: string, maxLen: number): string {
  return text.length > maxLen ? text.slice(0, maxLen - 1) + '...' : text;
}

export function exportSummaryPdf(payload: ClientReportPayload): void {
  const dateStr = new Date().toISOString().slice(0, 10);
  const pageWidth = 595; // A4 width pt
  const pageHeight = 842; // A4 height pt
  const margin = 38;

  const ops: string[] = [];

  // Cabecera corporativa oscura (#0B1528)
  ops.push('0.043 0.082 0.157 rg');
  ops.push(`0 ${pageHeight - 88} ${pageWidth} 88 re f`);

  // Línea acento verde energía (#16A34A)
  ops.push('0.086 0.639 0.290 rg');
  ops.push(`0 ${pageHeight - 91} ${pageWidth} 3 re f`);

  // Títulos cabecera
  ops.push('1 1 1 rg');
  ops.push(`BT /F2 14 Tf ${margin} ${pageHeight - 35} Td (${toPdfWinAnsi(truncateText(payload.reportTitle, 68))}) Tj ET`);
  ops.push('0.80 0.86 0.94 rg');
  ops.push(`BT /F1 9 Tf ${margin} ${pageHeight - 53} Td (${toPdfWinAnsi(truncateText(payload.reportSubtitle, 90))}) Tj ET`);
  ops.push('0.29 0.87 0.50 rg');
  ops.push(`BT /F2 8.8 Tf ${margin} ${pageHeight - 71} Td (${toPdfWinAnsi(`${BRAND_TITLE}  |  https://${BRAND_DOMAIN}  |  ${dateStr}`)}) Tj ET`);

  let y = pageHeight - 118;

  // Columnas superiores: Parámetros y Resumen Ejecutivo
  ops.push('0.043 0.082 0.157 rg');
  ops.push(`BT /F2 10 Tf ${margin} ${y} Td (${toPdfWinAnsi('1. PARAMETROS SELECCIONADOS')}) Tj ET`);
  ops.push(`BT /F2 10 Tf 306 ${y} Td (${toPdfWinAnsi('2. RESUMEN DE RESULTADOS (EUR)')}) Tj ET`);
  y -= 8;

  ops.push('0.886 0.910 0.941 RG 0.8 w');
  ops.push(`${margin} ${y} m 286 ${y} l S`);
  ops.push(`306 ${y} m ${pageWidth - margin} ${y} l S`);
  y -= 15;

  const maxRowsTop = Math.max(payload.parameters.length, payload.highlights.length);
  for (let i = 0; i < maxRowsTop; i++) {
    if (y < 115) break;
    const p = payload.parameters[i];
    const h = payload.highlights[i];

    if (p) {
      ops.push('0.39 0.45 0.55 rg');
      ops.push(`BT /F1 8.5 Tf ${margin} ${y} Td (${toPdfWinAnsi(truncateText(p.label, 30))}) Tj ET`);
      ops.push('0.043 0.082 0.157 rg');
      ops.push(`BT /F2 8.5 Tf 186 ${y} Td (${toPdfWinAnsi(truncateText(p.value, 18))}) Tj ET`);
    }

    if (h) {
      ops.push('0.941 0.992 0.957 rg');
      ops.push(`304 ${y - 3} 253 13 re f`);
      ops.push('0.12 0.25 0.18 rg');
      ops.push(`BT /F1 8.5 Tf 308 ${y} Td (${toPdfWinAnsi(truncateText(h.label, 28))}) Tj ET`);
      ops.push('0.086 0.500 0.230 rg');
      ops.push(`BT /F2 8.8 Tf 456 ${y} Td (${toPdfWinAnsi(truncateText(h.value, 17))}) Tj ET`);
    }
    y -= 15;
  }

  y -= 10;

  // Tablas de desglose numérico
  for (let tIdx = 0; tIdx < payload.tables.length; tIdx++) {
    const table = payload.tables[tIdx];
    if (y < 115) break;

    ops.push('0.043 0.082 0.157 rg');
    ops.push(`BT /F2 10 Tf ${margin} ${y} Td (${toPdfWinAnsi(`${tIdx + 3}. ${table.heading.toUpperCase()}`)}) Tj ET`);
    y -= 16;

    const tableW = pageWidth - margin * 2;
    const colCount = Math.max(1, table.headers.length);
    const firstColW = Math.round(tableW * 0.36);
    const restColW = colCount > 1 ? Math.floor((tableW - firstColW) / (colCount - 1)) : tableW;

    ops.push('0.043 0.082 0.157 rg');
    ops.push(`${margin} ${y - 4} ${tableW} 16 re f`);
    ops.push('1 1 1 rg');

    table.headers.forEach((hdr, cIdx) => {
      const colX = cIdx === 0 ? margin + 6 : margin + firstColW + (cIdx - 1) * restColW + 4;
      const maxChars = cIdx === 0 ? 30 : 16;
      ops.push(`BT /F2 8 Tf ${colX} ${y} Td (${toPdfWinAnsi(truncateText(hdr, maxChars))}) Tj ET`);
    });
    y -= 16;

    table.rows.forEach((row, rIdx) => {
      if (y < 85) return;
      if (rIdx % 2 === 1) {
        ops.push('0.973 0.980 0.988 rg');
        ops.push(`${margin} ${y - 4} ${tableW} 14 re f`);
      }
      row.forEach((cell, cIdx) => {
        const colX = cIdx === 0 ? margin + 6 : margin + firstColW + (cIdx - 1) * restColW + 4;
        const txt = typeof cell === 'number' ? cell.toFixed(2) : String(cell);
        const maxChars = cIdx === 0 ? 32 : 16;
        ops.push(cIdx === 0 ? '0.043 0.082 0.157 rg' : '0.20 0.25 0.33 rg');
        const font = cIdx === 0 ? '/F2' : '/F1';
        ops.push(`BT ${font} 8 Tf ${colX} ${y} Td (${toPdfWinAnsi(truncateText(txt, maxChars))}) Tj ET`);
      });
      y -= 14;
    });

    y -= 12;
  }

  if (payload.verdictNote && y >= 78) {
    ops.push('0.941 0.992 0.957 rg');
    ops.push(`${margin} ${y - 8} ${pageWidth - margin * 2} 22 re f`);
    ops.push('0.07 0.40 0.20 rg');
    ops.push(`BT /F2 8.3 Tf ${margin + 8} ${y} Td (${toPdfWinAnsi(truncateText(payload.verdictNote, 96))}) Tj ET`);
  }

  // Pie de página
  ops.push('0.886 0.910 0.941 RG 0.8 w');
  ops.push(`${margin} 48 m ${pageWidth - margin} 48 l S`);
  ops.push('0.39 0.45 0.55 rg');
  ops.push(
    `BT /F1 7.6 Tf ${margin} 34 Td (${toPdfWinAnsi(
      `Informe generado en tu navegador por https://${BRAND_DOMAIN}  |  Espana 2026 (CNMC / IDAE / AEAT)`
    )}) Tj ET`
  );
  ops.push(
    `BT /F1 7.3 Tf ${margin} 22 Td (${toPdfWinAnsi(
      'Aviso: Simulacion orientativa e independiente en EUR. Verifica tarifas, CEE y ordenanzas municipales vigentes.'
    )}) Tj ET`
  );

  const streamContent = ops.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }

  const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
  triggerBlobDownload(blob, `${payload.filenameBase}-${dateStr}.pdf`);
}
