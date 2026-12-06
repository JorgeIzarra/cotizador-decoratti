// Copia el .env del checkout principal a un worktree nuevo (Git ignora .env, así que no viaja solo).
// Lo ejecuta Orca al crear cada worktree (orca.yaml → scripts.setup). Nunca imprime el contenido.
import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const porcelain = Bun.spawnSync(["git", "worktree", "list", "--porcelain"]).stdout.toString();
// La primera entrada de `git worktree list` es siempre el checkout principal.
const mainCheckout = porcelain
  .split("\n")[0]
  ?.replace(/^worktree /, "")
  .trim();
if (!mainCheckout) throw new Error("No se pudo ubicar el checkout principal con git worktree list");

const source = join(mainCheckout, ".env");
if (existsSync(".env")) {
  console.log("setup-worktree: .env ya existe, no se toca");
} else if (existsSync(source)) {
  copyFileSync(source, ".env");
  console.log("setup-worktree: .env copiado del checkout principal");
} else {
  console.warn("setup-worktree: el checkout principal no tiene .env; crea uno desde .env.example");
}
