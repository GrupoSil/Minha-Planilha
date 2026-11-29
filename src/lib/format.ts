export const brl = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const monthLabel = (year: number, month: number) => {
  const name = new Date(year, month, 1).toLocaleDateString("pt-BR", {
    month: "long",
  });
  const capitalized = name.charAt(0).toUpperCase() + name.slice(1);
  return `${capitalized}/${year}`;
};

export const formatDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("pt-BR");

/** Data de hoje (YYYY-MM-DD) no fuso de Brasília (America/Sao_Paulo). */
export function todaySaoPaulo(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}
