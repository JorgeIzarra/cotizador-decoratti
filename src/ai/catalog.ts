import { eq } from "drizzle-orm";
import type { db as defaultDb } from "../db/client";
import { products } from "../db/schema";
import type { Category } from "./schema";

/** `partial`: sugerencia sin coincidencia exacta; la dueña la elige, nunca se fija sola. */
export type CatalogProduct = { id: string; name: string; category: Category; partial?: true };

/**
 * Busca productos del catálogo para un `productQuery`. Interfaz inyectable: en producción
 * `dbResolver` (también detrás de la herramienta MCP `buscar_producto`).
 */
export type ProductResolver = (
  query: string,
  category: Category | null,
) => Promise<CatalogProduct[]>;

const STOPWORDS = new Set(["linea", "riel", "de", "del", "la", "el", "los", "las", "y", "e"]);

const words = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));

const MAX_SUGGESTIONS = 10;

/**
 * Resolución simple en memoria: un producto coincide si todas las palabras de su nombre
 * aparecen en la consulta (y es de la categoría indicada, si hay). Sin ninguna coincidencia
 * exacta devuelve como sugerencias (`partial`) los que comparten alguna palabra, los de más
 * palabras en común primero: "roller blackout" no nombra la línea, pero la dueña puede elegirla.
 * shortcut: sin sinónimos ni tolerancia a errores de tipeo; mejorar si las consultas reales fallan.
 */
export function inMemoryResolver(products: CatalogProduct[]): ProductResolver {
  return async (query, category) => {
    const asked = new Set(words(query));
    const inCategory = products.filter((p) => category === null || p.category === category);
    const exact = inCategory.filter((p) => words(p.name).every((w) => asked.has(w)));
    if (exact.length) return exact;
    return inCategory
      .map((p) => ({ p, hits: words(p.name).filter((w) => asked.has(w)).length }))
      .filter(({ hits }) => hits > 0)
      .sort((a, b) => b.hits - a.hits)
      .slice(0, MAX_SUGGESTIONS)
      .map(({ p }) => ({ ...p, partial: true as const }));
  };
}

/** Productos activos de la BD, leídos en cada búsqueda: una edición del catálogo se ve de inmediato. */
export function dbResolver(database: typeof defaultDb): ProductResolver {
  return async (query, category) => {
    const rows = await database
      .select({ id: products.id, name: products.name, category: products.category })
      .from(products)
      .where(eq(products.active, true));
    return inMemoryResolver(rows)(query, category);
  };
}
