ALTER TABLE "quote_lines" ADD CONSTRAINT "quote_lines_extra_discount_cents_nonneg" CHECK ("quote_lines"."extra_discount_cents" >= 0);--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_lines_total_nonneg" CHECK ("quotes"."lines_total_cents" >= 0);--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_zone_surcharge_nonneg" CHECK ("quotes"."zone_surcharge_cents" >= 0);--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_visits_nonneg" CHECK ("quotes"."visits_cents" >= 0);--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_subtotal_nonneg" CHECK ("quotes"."subtotal_cents" >= 0);--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_itbms_nonneg" CHECK ("quotes"."itbms_cents" >= 0);