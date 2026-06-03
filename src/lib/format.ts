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
