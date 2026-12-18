// Usuarios (solo admin; la guardia de rol y el CSRF están en createApp). Fragmentos htmx con 200
// también en error, como el catálogo (htmx no muestra 4xx).
import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { PgUpdateSetSource } from "drizzle-orm/pg-core";
import { type Context, Hono } from "hono";
import { html } from "hono/html";
import type { Child } from "hono/jsx";
import { z } from "zod";
import { type AuthDeps, type AuthEnv, generateTempPassword, normalizeEmail } from "../api/auth";
import { users } from "../db/schema";
import { roleLabels } from "./auth/account";
import { BackLink, PageHeader } from "./components";
import { Layout } from "./layout";

type Db = AuthDeps["db"];
type UserRow = typeof users.$inferSelect;
type Role = UserRow["role"];
type Created = { name: string; password: string };

const roleHints: Record<Role, string> = {
  admin: "cotiza y además edita el catálogo y los usuarios.",
  staff: "cotiza, pero no edita el catálogo ni los usuarios.",
};
const LAST_ADMIN = "Debe quedar al menos una cuenta de Administración activa.";

const Alert = ({ children }: { children: Child }) => (
  <p class="alert" role="alert">
    {children}
  </p>
);
const Done = ({ children }: { children: Child }) => (
  <p class="notice" role="status">
    {children}
  </p>
);

/** Se muestra una sola vez, en la respuesta del POST: no se guarda ni se puede volver a ver. */
const TempPassword = ({ name, password }: Created) => (
  // hx-history="false": htmx no guarda esta página en su caché de historial (localStorage).
  <div class="temp-password" role="status" hx-history="false">
    <p>
      Contraseña temporal de <strong>{name}</strong>:
    </p>
    <div class="temp-password-row">
      <code class="temp-password-value">{password}</code>
      {/* Tras el swap htmx enfoca el autofocus: el foco no cae al <body>. */}
      <button class="button button-secondary" type="button" data-copy={password} autofocus>
        Copiar
      </button>
    </div>
    <p class="temp-password-hint">
      Pásasela por WhatsApp o en persona. Solo se muestra esta vez: al entrar, elegirá su propia
      contraseña.
    </p>
  </div>
);

const RoleOptions = ({ selected }: { selected: Role }) => (
  <>
    {(["staff", "admin"] as const).map((role) => (
      <option value={role} selected={role === selected}>
        {roleLabels[role]}
      </option>
    ))}
  </>
);

const statusLabel = (row: UserRow) =>
  !row.active ? "Desactivada" : row.mustChangePassword ? "Contraseña temporal pendiente" : "Activa";

type RowProps = {
  row: UserRow;
  me: string;
  alert?: string;
  done?: string;
  temp?: Created;
};

const UserItem = ({ row, me, alert, done, temp }: RowProps) => {
  const self = row.id === me;
  const swap = { "hx-target": "closest details", "hx-swap": "outerHTML" };
  return (
    <details class="group user" open={!!(alert || done || temp)}>
      {/* Tras un cambio, htmx enfoca el autofocus del swap: el foco no cae al <body>. */}
      <summary autofocus={!!(alert || done) && !temp}>
        <span class="group-name">
          {row.name}
          {self ? " (tú)" : ""}
        </span>
        <span class="group-values">
          {roleLabels[row.role]} · {statusLabel(row)}
        </span>
        <span class="user-email">{row.email}</span>
      </summary>
      <div class="group-form">
        {alert ? <Alert>{alert}</Alert> : null}
        {done ? <Done>{done}</Done> : null}
        {temp ? <TempPassword {...temp} /> : null}
        {self ? (
          <p class="user-self">
            Es tu cuenta. Tu contraseña se cambia en <a href="/account">Mi cuenta</a>.
          </p>
        ) : (
          <>
            <form class="user-role" hx-post={`/users/${row.id}/role`} {...swap}>
              <div class="field">
                <label for={`role-${row.id}`}>Rol</label>
                <select id={`role-${row.id}`} name="role">
                  <RoleOptions selected={row.role} />
                </select>
              </div>
              <button class="button button-secondary" type="submit">
                Guardar rol
              </button>
            </form>
            <div class="user-buttons">
              <form
                hx-post={`/users/${row.id}/reset`}
                hx-confirm={`¿Generar una contraseña temporal nueva para ${row.name}? La actual deja de servir y se cierra su sesión.`}
                {...swap}
              >
                <button class="button button-secondary" type="submit">
                  Nueva contraseña temporal
                </button>
              </form>
              <form
                hx-post={`/users/${row.id}/active`}
                hx-confirm={
                  row.active
                    ? `¿Desactivar a ${row.name}? No podrá entrar; sus cotizaciones se conservan.`
                    : undefined
                }
                {...swap}
              >
                <input type="hidden" name="active" value={row.active ? "false" : "true"} />
                <button
                  class={
                    row.active ? "button button-secondary button-danger" : "button button-secondary"
                  }
                  type="submit"
                >
                  {row.active ? "Desactivar" : "Reactivar"}
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </details>
  );
};

type NewUserValues = { name: string; email: string; role: Role };

type PanelProps = {
  rows: UserRow[];
  me: string;
  alert?: string;
  /** Campo con el error: recibe el foco tras el swap. */
  invalid?: "name" | "email";
  created?: Created;
  values?: NewUserValues;
};

const UsersPanel = ({ rows, me, alert, invalid, created, values }: PanelProps) => (
  <div id="users-panel">
    {created ? <TempPassword {...created} /> : null}
    <section class="catalog-section" aria-labelledby="users-list">
      <h2 id="users-list">Cuentas</h2>
      <div class="group-list">
        {rows.map((row) => (
          <UserItem row={row} me={me} />
        ))}
      </div>
    </section>
    <section class="catalog-section" aria-labelledby="users-new">
      <h2 id="users-new">Agregar usuario</h2>
      <form
        class="auth-form"
        hx-post="/users"
        hx-target="#users-panel"
        hx-swap="outerHTML"
        autocomplete="off"
      >
        {alert ? <Alert>{alert}</Alert> : null}
        <div class="field">
          <label for="new-name">Nombre</label>
          <input
            id="new-name"
            name="name"
            maxlength={80}
            value={values?.name}
            aria-invalid={invalid === "name" ? "true" : undefined}
            autofocus={invalid === "name"}
            required
          />
        </div>
        <div class="field">
          <label for="new-email">Correo</label>
          <input
            id="new-email"
            aria-invalid={invalid === "email" ? "true" : undefined}
            autofocus={invalid === "email"}
            name="email"
            type="email"
            maxlength={254}
            value={values?.email}
            required
          />
        </div>
        <div class="field">
          <label for="new-role">Rol</label>
          <select id="new-role" name="role" aria-describedby="new-role-hint">
            <RoleOptions selected={values?.role ?? "staff"} />
          </select>
          <p id="new-role-hint" class="field-hint">
            Ventas: {roleHints.staff} Administración: {roleHints.admin}
          </p>
        </div>
        <button class="button button-primary" type="submit">
          Crear y generar contraseña
        </button>
      </form>
    </section>
  </div>
);

const newUser = z.object({
  name: z.string().trim().min(1, "Escribe el nombre").max(80, "El nombre es muy largo"),
  email: normalizeEmail,
  role: z.enum(["admin", "staff"], { error: "Elige un rol" }),
});

const text = (body: Record<string, unknown>, key: string) =>
  typeof body[key] === "string" ? body[key] : "";

// La contraseña temporal va en la respuesta: que ningún caché la guarde.
const noStore = (c: Context) => c.header("Cache-Control", "no-store");

export function createUsersAdmin(db: Db) {
  const route = new Hono<AuthEnv>();
  const userId = z.uuid();

  const list = () =>
    db.select().from(users).orderBy(desc(users.active), asc(users.name), asc(users.email));

  route.get("/users", async (c) =>
    c.html(
      html`<!DOCTYPE html>${(
        <Layout title="Usuarios" current="account">
          <BackLink href="/account" label="Mi cuenta" />
          <PageHeader
            title="Usuarios"
            lead="Crea las cuentas de tu equipo. Cada persona entra con una contraseña temporal y elige la suya."
          />
          <UsersPanel rows={await list()} me={c.get("user").id} />
        </Layout>
      )}`,
    ),
  );

  route.post("/users", async (c) => {
    const me = c.get("user").id;
    const body: Record<string, unknown> = await c.req.parseBody().catch(() => ({}));
    const values = {
      name: text(body, "name"),
      email: text(body, "email"),
      role: text(body, "role") === "admin" ? "admin" : "staff",
    } as const;
    const parsed = newUser.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const invalid = issue?.path[0] === "email" ? "email" : "name";
      const alert = invalid === "email" ? "Escribe un correo válido." : issue?.message;
      return c.html(
        <UsersPanel rows={await list()} me={me} alert={alert} invalid={invalid} values={values} />,
      );
    }
    const password = generateTempPassword();
    const [created] = await db
      .insert(users)
      .values({
        ...parsed.data,
        passwordHash: await Bun.password.hash(password),
        mustChangePassword: true,
      })
      .onConflictDoNothing({ target: users.email })
      .returning({ name: users.name });
    if (!created) {
      const alert = "Ya hay una cuenta con ese correo.";
      return c.html(
        <UsersPanel rows={await list()} me={me} alert={alert} invalid="email" values={values} />,
      );
    }
    noStore(c);
    return c.html(
      <UsersPanel rows={await list()} me={me} created={{ name: created.name, password }} />,
    );
  });

  route.post("/users/:id/:action{role|active|reset}", async (c) => {
    const id = c.req.param("id");
    const action = c.req.param("action");
    if (!userId.safeParse(id).success) return c.notFound();
    const me = c.get("user").id;
    const body: Record<string, unknown> = await c.req.parseBody().catch(() => ({}));
    const password = action === "reset" ? generateTempPassword() : undefined;
    const passwordHash = password ? await Bun.password.hash(password) : undefined;
    const bump = sql`${users.sessionVersion} + 1`;

    const result = await db.transaction(async (tx) => {
      // Bloquea las cuentas de Administración activas: dos cambios simultáneos no pueden dejar
      // el sistema sin ninguna.
      const admins = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, "admin"), eq(users.active, true)))
        .for("update");
      const [row] = await tx.select().from(users).where(eq(users.id, id)).for("update");
      if (!row) return undefined;
      const keep = (alert: string) => ({ row, alert, done: undefined });
      if (row.id === me) return keep("Tu propia cuenta se maneja en Mi cuenta.");
      const lastAdmin = row.role === "admin" && row.active && admins.length <= 1;

      let set: PgUpdateSetSource<typeof users>;
      let done: string;
      if (action === "role") {
        const role = z.enum(["admin", "staff"]).safeParse(body.role);
        if (!role.success) return keep("Elige un rol.");
        if (role.data === row.role) return { row, alert: undefined, done: "Sin cambios." };
        if (lastAdmin) return keep(LAST_ADMIN);
        set = { role: role.data };
        done = `Rol cambiado a ${roleLabels[role.data]}.`;
      } else if (action === "active") {
        if (body.active !== "true" && body.active !== "false") return keep("Acción no válida.");
        const active = body.active === "true";
        if (active === row.active) return { row, alert: undefined, done: "Sin cambios." };
        if (!active && lastAdmin) return keep(LAST_ADMIN);
        set = active ? { active } : { active, sessionVersion: bump };
        done = active
          ? "Cuenta reactivada: puede volver a entrar."
          : "Cuenta desactivada y sesiones cerradas.";
      } else {
        set = { passwordHash, mustChangePassword: true, sessionVersion: bump };
        done = "Contraseña anterior anulada y sesiones cerradas.";
      }
      const [saved] = await tx.update(users).set(set).where(eq(users.id, id)).returning();
      return { row: saved ?? row, alert: undefined, done };
    });
    if (!result) return c.notFound();
    const temp = password && !result.alert ? { name: result.row.name, password } : undefined;
    if (temp) noStore(c);
    return c.html(
      <UserItem row={result.row} me={me} alert={result.alert} done={result.done} temp={temp} />,
    );
  });

  return route;
}
