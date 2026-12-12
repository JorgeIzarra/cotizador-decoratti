import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readLogo } from "../../src/pdf/route";
import { PNG_1PX } from "./png";

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "decoratti-logo-"));
  await writeFile(join(dir, "logo.png"), PNG_1PX);
});
afterAll(() => rm(dir, { recursive: true, force: true }));

describe("AC-27: logo del encabezado desde $PRIVATE_DATA_DIR (P-08)", () => {
  test("AC-27: lee el archivo del logo de la carpeta privada", async () => {
    expect(await readLogo("logo.png", dir)).toEqual(new Uint8Array(PNG_1PX));
  });

  test("AC-27: sin logo configurado, sin carpeta privada o sin archivo → sin logo", async () => {
    expect(await readLogo(undefined, dir)).toBeUndefined();
    expect(await readLogo("logo.png", undefined)).toBeUndefined();
    expect(await readLogo("otro.png", dir)).toBeUndefined();
  });
});
