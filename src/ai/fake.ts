// Modo E2E (`LLM_MODE=fake`): la IA no sale a OpenRouter y resuelve contra el catálogo DEMO.
// Solo lo activan las pruebas de Playwright; en producción `LLM_MODE` no se define.
import { catalogId, DEMO_CATALOG_DIR, readCatalogDir } from "../db/catalog";
import { type CatalogProduct, inMemoryResolver, type ProductResolver } from "./catalog";
import type { LlmClient } from "./llm";

/** Un pedido que menciona "velo" coincide con los dos velos DEMO: flujo del selector (#53). */
const ambiguousVelo = {
  room: "Cuarto",
  productQuery: "Velo Demo hotelero o ripple fold",
  category: "curtain",
  productId: null,
  fabric: null,
  quantity: 1,
  widthCm: 152,
  heightCm: 244,
  notes: null,
  rail: null,
  motorized: false,
  motorHint: null,
  valance: false,
  twoWay: false,
  flags: [],
};

/** Línea fija [DEMO] para el flujo de AC-28: un roller de 127 × 152 cm (50" × 60"). */
export const fakeLlm: LlmClient = async (messages) =>
  /velo/i.test(messages.at(-1)?.content ?? "")
    ? JSON.stringify({ lines: [ambiguousVelo] })
    : JSON.stringify({
        lines: [
          {
            room: "Sala",
            productQuery: "Roller Línea Demo",
            category: "roller",
            productId: null,
            fabric: null,
            quantity: 1,
            widthCm: 127,
            heightCm: 152,
            notes: null,
            rail: null,
            motorized: false,
            motorHint: null,
            valance: false,
            twoWay: false,
            flags: [],
          },
        ],
      });

let demoProducts: Promise<CatalogProduct[]> | undefined;

/** Resuelve contra los productos del catálogo DEMO, con los mismos ids que importa `db:seed`. */
export const demoResolver: ProductResolver = async (query, category) => {
  demoProducts ??= readCatalogDir(DEMO_CATALOG_DIR).then((catalog) =>
    catalog.products.map((p) => ({ id: catalogId(p.key), name: p.name, category: p.category })),
  );
  return inMemoryResolver(await demoProducts)(query, category);
};
