import {
  Banknote, Briefcase, Building2, CreditCard, Dices, Fuel, HeartPulse, Home, Landmark, Pill, ReceiptText,
  ShoppingCart, Smartphone, Tag, UtensilsCrossed, Wifi, Wrench, Zap, Flower2, Wallet, PiggyBank,
  Ticket, Tv, GraduationCap, Scissors, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  "Salário": Briefcase, "Outras Receitas": Banknote, "Recarga Celular": Smartphone, "Cartão de Crédito": CreditCard,
  "Condomínio": Home, "Plano de Saúde": HeartPulse, "Remédios": Pill, "Energia Elétrica": Zap, "Internet": Wifi,
  "DAS MEI": Building2, "Combustível": Fuel, "Impostos": Landmark, "Compras": ShoppingCart, "Manutenção": Wrench,
  "Cemitério": Flower2, "Investimento": PiggyBank, "Apostas": Dices, "Alimentação": UtensilsCrossed, "Outras Despesas": ReceiptText,
  "Moradia / Aluguel": Home, "Lazer e Passeios": Ticket, "Assinaturas e Streaming": Tv,
  "Educação e Cursos": GraduationCap, "Cuidados Pessoais": Scissors, "Investimentos e Reserva": PiggyBank,
};

export function categoryIcon(category: string | undefined, type: "income" | "expense"): LucideIcon {
  if (category && ICONS[category]) return ICONS[category];
  return type === "income" ? Wallet : Tag;
}
