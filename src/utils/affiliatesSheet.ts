import type { AffiliateCategory, AffiliateOffer } from '../types/affiliates';

const VALID_CATEGORIES: readonly AffiliateCategory[] = [
  'solar',
  'luz',
  'cargadores',
  'aerotermia',
];

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const cleanText = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell !== '')) rows.push(row);
  }

  return rows;
}

function parseBoolean(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'si' || normalized === 'sí';
}

/**
 * Parsea un CSV publicado de Google Sheets con columnas:
 * id, name, category, headline, numericRate, badge, bullet1, bullet2, bullet3, baseUrl, active, priority
 */
export function parseAffiliatesCsv(csvText: string): AffiliateOffer[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const colIndex = (name: string) => headers.indexOf(name.toLowerCase());

  const idxId = colIndex('id');
  const idxName = colIndex('name');
  const idxCategory = colIndex('category');
  const idxHeadline = colIndex('headline');
  const idxRate = colIndex('numericRate');
  const idxBadge = colIndex('badge');
  const idxB1 = colIndex('bullet1');
  const idxB2 = colIndex('bullet2');
  const idxB3 = colIndex('bullet3');
  const idxUrl = colIndex('baseUrl');
  const idxActive = colIndex('active');
  const idxPriority = colIndex('priority');

  if (idxId === -1 || idxName === -1 || idxCategory === -1 || idxUrl === -1) {
    return [];
  }

  const offers: AffiliateOffer[] = [];

  for (let r = 1; r < rows.length; r += 1) {
    const cells = rows[r];
    const get = (idx: number) => (idx >= 0 && idx < cells.length ? cells[idx].trim() : '');

    const id = get(idxId);
    const name = get(idxName);
    const rawCategory = get(idxCategory).toLowerCase() as AffiliateCategory;
    const baseUrl = get(idxUrl);

    if (!id || !name || !baseUrl || !VALID_CATEGORIES.includes(rawCategory)) {
      continue;
    }

    const numericRate = Number(get(idxRate).replace(',', '.').replace('%', ''));
    const priority = Number(get(idxPriority));
    const bullets = [get(idxB1), get(idxB2), get(idxB3)].filter((b) => b !== '');

    offers.push({
      id,
      name,
      category: rawCategory,
      headline: get(idxHeadline),
      numericRate: Number.isFinite(numericRate) ? numericRate : 0,
      badge: get(idxBadge) || 'Destacado',
      bullets,
      baseUrl,
      active: idxActive === -1 ? true : parseBoolean(get(idxActive)),
      priority: Number.isFinite(priority) && priority > 0 ? priority : r,
    });
  }

  return offers;
}
