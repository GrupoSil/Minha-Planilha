import { describe, expect, it } from "vitest";
import { receiptToDraft, validateReceiptFile, receiptFailureRecovery } from "./receipt";

describe("receipt failure recovery", () => {
  it("requires credit replenishment for payment_required instead of retrying", () => {
    expect(receiptFailureRecovery("payment_required")).toBe("add_credits");
  });
  it.each(["rate_limited", "network_error", "timeout", "operation_failed"])(
    "does not mistake %s for credit exhaustion", (code) => {
      expect(receiptFailureRecovery(code)).toBe("retry_later");
    },
  );
});

describe("Payment receipt extraction", () => {
  it("preserves the paid status, value, date and recipient for review", () => {
    expect(
      receiptToDraft({
        status: "paid",
        amount: 54.2,
        date: "2026-11-24",
        recipient: "Mercado Teste",
      }),
    ).toEqual({ amount: 54.2, date: "2026-11-24", description: "Mercado Teste", status: "paid" });
  });

  it("accepts a scheduled payment and marks the expense as scheduled", () => {
    expect(
      receiptToDraft({
        status: "scheduled",
        amount: 54.2,
        date: "2026-11-27",
        recipient: "Energia SA",
      }),
    ).toEqual({ amount: 54.2, date: "2026-11-27", description: "Energia SA", status: "scheduled" });
  });

  it("rejects documents that do not prove a payment or scheduling", () => {
    expect(() =>
      receiptToDraft({
        status: "not_a_payment",
        amount: 54.2,
        date: "2026-11-24",
        recipient: "Mercado Teste",
      }),
    ).toThrow("Não foi identificado um pagamento ou agendamento");
  });

  it("leaves unreadable fields empty rather than inventing values", () => {
    expect(receiptToDraft({ status: "paid", amount: null, date: null, recipient: null })).toEqual({
      amount: null,
      date: "",
      description: "",
      status: "paid",
    });
  });

  it("rejects invalid calendar dates", () => {
    expect(() =>
      receiptToDraft({ status: "paid", amount: 54.2, date: "2026-02-30", recipient: null }),
    ).toThrow();
  });

  it("rejects nonpositive payment amounts", () => {
    expect(() =>
      receiptToDraft({ status: "paid", amount: 0, date: "2026-11-24", recipient: null }),
    ).toThrow();
  });

  it("limits accepted files to receipt images and PDFs", () => {
    expect(() => validateReceiptFile({ size: 100, type: "text/html" })).toThrow();
    expect(() => validateReceiptFile({ size: 100, type: "application/pdf" })).not.toThrow();
    expect(() => validateReceiptFile({ size: 100, type: "image/png" })).not.toThrow();
  });

  it("rejects empty or oversized files", () => {
    expect(() => validateReceiptFile({ size: 0, type: "application/pdf" })).toThrow();
    expect(() =>
      validateReceiptFile({ size: 10 * 1024 * 1024 + 1, type: "application/pdf" }),
    ).toThrow();
  });
});

describe("any completed payment type", () => {
  it("accepts a paid non-PIX receipt such as a boleto", () => {
    expect(
      receiptToDraft({ status: "paid", amount: 120.5, date: "2026-11-25", recipient: "Energia SA" }),
    ).toEqual({ amount: 120.5, date: "2026-11-25", description: "Energia SA", status: "paid" });
  });
});
