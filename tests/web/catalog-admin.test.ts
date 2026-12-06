import { describe, expect, test } from "bun:test";
import { adjustCents } from "../../src/domain/pricing";
import { formatCents, parseMoney, parsePercent } from "../../src/web/catalog-admin";

describe("administración del catálogo: entradas y ajuste (sin BD)", () => {
  test("parseMoney: dólares con hasta 2 decimales → centavos enteros, sin float", () => {
    expect(parseMoney("45.50")).toBe(4550);
    expect(parseMoney("45.5")).toBe(4550);
    expect(parseMoney("45")).toBe(4500);
    expect(parseMoney(" $1,234.07 ")).toBe(123407);
    expect(parseMoney("0.29")).toBe(29); // 0.29 * 100 en float da 28.999…
    expect(parseMoney("0")).toBe(0);
    expect(parseMoney("21474836.47")).toBe(2_147_483_647);
    expect(parseMoney("21,474,836.47")).toBe(2_147_483_647);
    expect(parseMoney("1,000")).toBe(100000);
    // Coma decimal de los teclados en español: se rechaza, nunca se lee como miles.
    for (const bad of ["45,50", "45,5", "1,00", "1,0000", ",500", "1,000,00", "12,345.678"])
      expect(parseMoney(bad)).toBeNull();
    for (const bad of ["", "abc", "-1", "1.234", "1e3", "21474836.48", "1..2", "."])
      expect(parseMoney(bad)).toBeNull();
  });

  test("parsePercent: porcentaje con hasta 2 decimales → puntos básicos, con signo", () => {
    expect(parsePercent("5")).toBe(500);
    expect(parsePercent("+16.67")).toBe(1667);
    expect(parsePercent("-2.5")).toBe(-250);
    expect(parsePercent("0.01")).toBe(1);
    expect(parsePercent(" 10 % ")).toBe(1000);
    for (const bad of ["", "abc", "1.234", "--1", "1e2", "10000"])
      expect(parsePercent(bad)).toBeNull();
  });

  test("formatCents: centavos → dólares con separador de miles", () => {
    expect(formatCents(4550)).toBe("$45.50");
    expect(formatCents(5)).toBe("$0.05");
    expect(formatCents(123407)).toBe("$1,234.07");
  });

  test("AC-16: adjustCents sube o baja X % al centavo, half-up (BR-10)", () => {
    expect(adjustCents(4950, 500)).toBe(5198); // 5197.5 → 5198
    expect(adjustCents(4000, 500)).toBe(4200);
    expect(adjustCents(3000, -1000)).toBe(2700);
    expect(adjustCents(5, -1000)).toBe(5); // 4.5 → 5
    expect(adjustCents(0, 10000)).toBe(0);
    expect(adjustCents(4000, 0)).toBe(4000);
  });
});
