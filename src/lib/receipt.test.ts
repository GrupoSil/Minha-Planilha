import { describe, expect, it } from "vitest";
import { receiptToDraft, validateReceiptFile } from "./receipt";

describe("PIX receipt extraction", () => {
  it("preserves the payment value, date and recipient for review", () => {
    expect(
      receiptToDraft({
        isPaidPix: true,
        amount: 54.2,
        date: "2026-11-24",
        recipient: "Mercado Teste",
      }),
    ).toEqual({ amount: 54.2, date: "2026-11-24", description: "Mercado Teste" });
  });
  it("does not turn scheduled or unsuccessful payments into paid expenses", () => {
    expect(() =>
      receiptToDraft({
        isPaidPix: false,
        amount: 54.2,
        date: "2026-11-24",
        recipient: "Mercado Teste",
      }),
    ).toThrow();
  });
  it("leaves unreadable fields empty rather than inventing values", () => {
    expect(receiptToDraft({ isPaidPix: true, amount: null, date: null, recipient: null })).toEqual({
      amount: null,
      date: "",
      description: "",
    });
  });
  it("rejects invalid calendar dates", () => {
    expect(() =>
      receiptToDraft({ isPaidPix: true, amount: 54.2, date: "2026-02-30", recipient: null }),
    ).toThrow();
  });
  it("rejects nonpositive payment amounts", () => {
    expect(() =>
      receiptToDraft({ isPaidPix: true, amount: 0, date: "2026-11-24", recipient: null }),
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
