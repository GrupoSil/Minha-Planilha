import { describe, expect, it } from "vitest";
import { addDays, messagesFor } from "./reminders";

const items = [
  { user_id: "a", date: "2026-12-01", amount: 10, description: "Luz", category: "Energia Elétrica" },
  { user_id: "a", date: "2026-12-02", amount: 20, description: "Internet", category: "Internet" },
  { user_id: "a", date: "2026-12-04", amount: 30, description: "Condomínio", category: "Condomínio" },
  { user_id: "a", date: "2026-11-28", amount: 40, description: "Gás", category: "Outras Despesas" },
  { user_id: "b", date: "2026-12-02", amount: 99, description: "Outro", category: "Compras" },
];
const today = "2026-12-01";

describe("lembretes", () => {
  it("avisa no dia", () => {
    const m = messagesFor({ user_id: "a", remind_days_before: 0, notify_overdue: false }, items, today);
    expect(m).toEqual([expect.stringContaining("Luz, vence hoje!")]);
  });
  it("avisa 1 dia antes só do próprio usuário", () => {
    const m = messagesFor({ user_id: "a", remind_days_before: 1, notify_overdue: false }, items, today);
    expect(m).toEqual([expect.stringContaining("Internet, vence amanhã!")]);
  });
  it("avisa 3 dias antes", () => {
    const m = messagesFor({ user_id: "a", remind_days_before: 3, notify_overdue: false }, items, today);
    expect(m).toEqual([expect.stringContaining("Condomínio, vence em 3 dias!")]);
  });
  it("avisa agendadas vencidas quando ativado", () => {
    const m = messagesFor({ user_id: "a", remind_days_before: 3, notify_overdue: true }, items, today);
    expect(m[1]).toContain("venceu em 28/11/2026");
  });
  it("soma dias atravessando o mês", () => expect(addDays("2026-12-30", 3)).toBe("2027-01-02"));
});
