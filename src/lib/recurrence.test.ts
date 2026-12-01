import { describe, expect, it } from "vitest";
import { monthlyDates, occurrenceStatus, RECURRENCE_MONTHS } from "./recurrence";

describe("monthlyDates", () => {
  it("cria 12 lançamentos mensais", () => {
    const d = monthlyDates("2026-01-10");
    expect(d).toHaveLength(RECURRENCE_MONTHS);
    expect(d[0]).toBe("2026-01-10");
    expect(d[11]).toBe("2026-12-10");
  });
  it("usa o último dia em meses curtos e volta ao dia original", () => {
    const d = monthlyDates("2026-01-31", 4);
    expect(d).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
  });
  it("respeita ano bissexto e virada de ano", () => {
    expect(monthlyDates("2027-12-31", 3)).toEqual(["2027-12-31", "2028-01-31", "2028-02-29"]);
  });
});

describe("occurrenceStatus", () => {
  it("marca como agendada a despesa de data futura", () => {
    expect(occurrenceStatus("2026-12-10", "2026-12-01", "paid")).toBe("scheduled");
    expect(occurrenceStatus("2026-12-01", "2026-12-01", "paid")).toBe("paid");
  });
});
