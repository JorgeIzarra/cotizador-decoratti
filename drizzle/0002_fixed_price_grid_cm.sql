ALTER TABLE "price_grids" DROP CONSTRAINT "price_grids_unit";--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "list_price_cents" integer;--> statement-breakpoint
ALTER TABLE "price_grids" ADD CONSTRAINT "price_grids_unit" CHECK ("price_grids"."unit" IN ('inch','cm'));--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_fixed_price" CHECK ("products"."pricing_model" <> 'fixed' OR "products"."list_price_cents" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_list_price_nonneg" CHECK ("products"."list_price_cents" >= 0);