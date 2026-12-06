import type { Category } from "./schema";

export type CatalogProduct = { id: string; name: string; category: Category };

/**
 * Busca productos del catálogo para un `productQuery`. Interfaz inyectable:
 * la implementación real será la herramienta MCP `buscar_producto` (#28).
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

/**
 * Resolución simple en memoria: un producto coincide si todas las palabras de su nombre
 * aparecen en la consulta (y es de la categoría indicada, si hay).
 * shortcut: sin sinónimos ni tolerancia a errores de tipeo; se reemplaza por buscar_producto (#28).
 */
export function inMemoryResolver(products: CatalogProduct[]): ProductResolver {
  return async (query, category) => {
    const asked = new Set(words(query));
    return products.filter(
      (p) =>
        (category === null || p.category === category) && words(p.name).every((w) => asked.has(w)),
    );
  };
}
