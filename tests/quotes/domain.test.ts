import { describe, expect, test } from "bun:test";
import { addDays, canTransition, isExpired, todayInPanama } from "../../src/domain/quotes";

describe("estados y vigencia de la cotización (BR-11, BR-12)", () => {
  test("AC-20: solo las transiciones de BR-12 son válidas", () => {
    expect(canTransition("draft", "sent")).toBe(true);
    expect(canTransition("sent", "accepted")).toBe(true);
    expect(canTransition("sent", "rejected")).toBe(true);
    expect(canTransition("draft", "expired")).toBe(true);
    expect(canTransition("sent", "expired")).toBe(true);
    for (const [from, to] of [
      ["draft", "accepted"],
      ["draft", "rejected"],
      ["sent", "draft"],
      ["accepted", "rejected"],
      ["rejected", "sent"],
      ["expired", "draft"],
      ["expired", "sent"],
      ["draft", "draft"],
    ] as const) {
      expect(canTransition(from, to)).toBe(false);
    }
  });

  test("AC-19: la vigencia suma días de calendario, también al cambiar de mes y de año", () => {
    expect(addDays("2026-12-06", 15)).toBe("2026-12-21");
    expect(addDays("2026-12-20", 15)).toBe("2027-01-04");
    expect(addDays("2027-02-20", 15)).toBe("2027-03-07");
  });

  test("AC-19: vence el día después de valid_until, no el mismo día", () => {
    expect(isExpired("2026-12-21", "2026-12-21")).toBe(false);
    expect(isExpired("2026-12-21", "2026-12-22")).toBe(true);
  });

  test("AC-19: la fecha de emisión es la de Panamá aunque el servidor esté en UTC", () => {
    // 2026-12-07 03:00 UTC = 2026-12-06 22:00 en Panamá (UTC−5).
    expect(todayInPanama(new Date("2026-12-07T03:00:00Z"))).toBe("2026-12-06");
    expect(todayInPanama(new Date("2026-12-07T05:00:00Z"))).toBe("2026-12-07");
  });
});
