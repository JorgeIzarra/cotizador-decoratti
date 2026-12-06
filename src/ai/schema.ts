import { z } from "zod";

export const categories = ["roller", "roller_volume", "curtain", "awning", "film", "mesh"] as const;
export type Category = (typeof categories)[number];

const optional = <T extends z.ZodType>(schema: T) => schema.nullable().default(null);
const positiveInt = z.number().int().positive();

/**
 * ExtractedLine (specs/api.md). `z.object` descarta las claves desconocidas:
 * así se eliminan precios o descuentos que devuelva el LLM (BR-15, AC-25).
 */
export const extractedLineSchema = z.object({
  room: optional(z.string()),
  productQuery: z.string().min(1),
  category: optional(z.enum(categories)),
  productId: optional(z.string()),
  fabric: optional(z.string()),
  rail: optional(z.enum(["grabber", "hotelero", "ripple_fold"])),
  quantity: optional(positiveInt),
  widthCm: optional(positiveInt),
  heightCm: optional(positiveInt),
  motorized: optional(z.boolean()),
  motorHint: optional(z.string()),
  valance: optional(z.boolean()),
  twoWay: optional(z.boolean()),
  notes: optional(z.string()),
  flags: z
    .array(
      z.object({
        field: z.string(),
        kind: z.enum(["missing", "uncertain"]),
        reason: z.string(),
      }),
    )
    .default([]),
});

export const extractionSchema = z.object({ lines: z.array(extractedLineSchema) });

export type ExtractedLine = z.infer<typeof extractedLineSchema>;
