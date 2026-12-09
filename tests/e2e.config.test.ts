import { describe, expect, test } from "bun:test";
import { e2eDatabaseUrl } from "../e2e/config";

describe("e2eDatabaseUrl", () => {
  test("deriva decoratti_e2e del DATABASE_URL de desarrollo", () => {
    expect(e2eDatabaseUrl({ DATABASE_URL: "postgres://u:p@localhost:5433/decoratti" })).toBe(
      "postgres://u:p@localhost:5433/decoratti_e2e",
    );
  });

  test("E2E_DATABASE_URL manda y debe tener e2e en el nombre", () => {
    expect(e2eDatabaseUrl({ E2E_DATABASE_URL: "postgres://u:p@localhost:5433/otra_e2e" })).toBe(
      "postgres://u:p@localhost:5433/otra_e2e",
    );
    expect(() =>
      e2eDatabaseUrl({ E2E_DATABASE_URL: "postgres://u:p@localhost:5433/decoratti" }),
    ).toThrow(/e2e/);
  });

  test("sin DATABASE_URL ni E2E_DATABASE_URL falla con un mensaje claro", () => {
    expect(() => e2eDatabaseUrl({})).toThrow(/Falta DATABASE_URL o E2E_DATABASE_URL/);
  });
});
