// Estados y vigencia de la cotización (BR-11, BR-12). Fechas como "YYYY-MM-DD" (columnas date).

export const quoteStatuses = ["draft", "sent", "accepted", "rejected", "expired"] as const;
export type QuoteStatus = (typeof quoteStatuses)[number];

const NEXT: Partial<Record<QuoteStatus, readonly QuoteStatus[]>> = {
  draft: ["sent", "expired"],
  sent: ["accepted", "rejected", "expired"],
};

/** BR-12: accepted, rejected y expired son finales. */
export const canTransition = (from: QuoteStatus, to: QuoteStatus): boolean =>
  NEXT[from]?.includes(to) ?? false;

export const addDays = (date: string, days: number): string =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** valid_until es el último día válido (BR-11). */
export const isExpired = (validUntil: string, today: string): boolean => validUntil < today;

/** Fecha de hoy en Panamá: el servidor corre en UTC (BR-11). */
export const todayInPanama = (now = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Panama" }).format(now);

const MONTHS = "ene. feb. mar. abr. may. jun. jul. ago. sept. oct. nov. dic.".split(" ");

/** "2026-11-23" → "23 nov. 2026" (se parte el texto: sin Date, sin zona horaria). */
export function dateEs(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[(m as number) - 1]} ${y}`;
}

export const pruebaAny = (x: any) => x;
