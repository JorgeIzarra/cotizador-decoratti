CREATE TABLE "accessories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"pricing" text NOT NULL,
	"list_price_cents" integer NOT NULL,
	"tier_max_width_cm" integer,
	"applies_to" text,
	"discount_group_id" uuid,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "accessories_kind" CHECK ("accessories"."kind" IN ('valance','motor','control','charger','awning_motor','awning_control','profile','two_way_rail','baton')),
	CONSTRAINT "accessories_pricing" CHECK ("accessories"."pricing" IN ('fixed','per_linear_m','tier_by_width')),
	CONSTRAINT "accessories_applies_to" CHECK ("accessories"."applies_to" IN ('roller','curtain','awning')),
	CONSTRAINT "accessories_price_nonneg" CHECK ("accessories"."list_price_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"address" text,
	"tax_id" text
);
--> statement-breakpoint
CREATE TABLE "discount_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"standard_bp" integer NOT NULL,
	"max_bp" integer NOT NULL,
	CONSTRAINT "discount_groups_bp_range" CHECK ("discount_groups"."standard_bp" >= 0 AND "discount_groups"."max_bp" <= 10000),
	CONSTRAINT "discount_groups_standard_le_max" CHECK ("discount_groups"."standard_bp" <= "discount_groups"."max_bp")
);
--> statement-breakpoint
CREATE TABLE "install_services" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"price_cents" integer NOT NULL,
	"unit" text NOT NULL,
	CONSTRAINT "install_services_unit" CHECK ("install_services"."unit" IN ('piece','set')),
	CONSTRAINT "install_services_price_nonneg" CHECK ("install_services"."price_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "price_grids" (
	"product_id" uuid PRIMARY KEY NOT NULL,
	"unit" text NOT NULL,
	"widths" jsonb NOT NULL,
	"heights" jsonb NOT NULL,
	"cells" jsonb NOT NULL,
	"derived_from" uuid,
	"derived_markup_bp" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_grids_unit" CHECK ("price_grids"."unit" IN ('inch','meter')),
	CONSTRAINT "price_grids_markup_nonneg" CHECK ("price_grids"."derived_markup_bp" >= 0)
);
--> statement-breakpoint
CREATE TABLE "product_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"name" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category" text NOT NULL,
	"name" text NOT NULL,
	"pricing_model" text NOT NULL,
	"price_per_m2_cents" integer,
	"min_area_cm2" integer,
	"includes_installation" boolean DEFAULT false NOT NULL,
	"install_service_code" text,
	"install_service_motor_code" text,
	"discount_group_id" uuid,
	"notes" text,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "products_category" CHECK ("products"."category" IN ('roller','roller_volume','curtain','awning','film','mesh')),
	CONSTRAINT "products_pricing_model" CHECK ("products"."pricing_model" IN ('grid','per_m2','fixed')),
	CONSTRAINT "products_per_m2_price" CHECK ("products"."pricing_model" <> 'per_m2' OR "products"."price_per_m2_cents" IS NOT NULL),
	CONSTRAINT "products_price_per_m2_nonneg" CHECK ("products"."price_per_m2_cents" >= 0),
	CONSTRAINT "products_min_area_nonneg" CHECK ("products"."min_area_cm2" >= 0)
);
--> statement-breakpoint
CREATE TABLE "quote_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quote_id" uuid NOT NULL,
	"product_id" uuid,
	"position" integer NOT NULL,
	"room" text,
	"description" text NOT NULL,
	"unit" text NOT NULL,
	"quantity" integer NOT NULL,
	"area_cm2" integer,
	"width_cm" integer,
	"height_cm" integer,
	"motorized" boolean DEFAULT false NOT NULL,
	"valance" boolean DEFAULT false NOT NULL,
	"two_way" boolean DEFAULT false NOT NULL,
	"unit_price_cents" integer NOT NULL,
	"extra_discount_bp" integer DEFAULT 0 NOT NULL,
	"extra_discount_cents" integer DEFAULT 0 NOT NULL,
	"line_total_cents" integer NOT NULL,
	"manual_price" boolean DEFAULT false NOT NULL,
	"price_snapshot" jsonb,
	"ai_flags" jsonb,
	CONSTRAINT "quote_lines_unit" CHECK ("quote_lines"."unit" IN ('piece','m2')),
	CONSTRAINT "quote_lines_width_range" CHECK ("quote_lines"."width_cm" BETWEEN 1 AND 2000),
	CONSTRAINT "quote_lines_quantity_pos" CHECK ("quote_lines"."quantity" > 0),
	CONSTRAINT "quote_lines_extra_discount_bp" CHECK ("quote_lines"."extra_discount_bp" BETWEEN 0 AND 10000),
	CONSTRAINT "quote_lines_unit_price_nonneg" CHECK ("quote_lines"."unit_price_cents" >= 0),
	CONSTRAINT "quote_lines_total_nonneg" CHECK ("quote_lines"."line_total_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "quotes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer NOT NULL,
	"user_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"zone_id" uuid,
	"status" text DEFAULT 'draft' NOT NULL,
	"extra_visits" integer DEFAULT 0 NOT NULL,
	"lines_total_cents" integer DEFAULT 0 NOT NULL,
	"zone_surcharge_cents" integer DEFAULT 0 NOT NULL,
	"visits_cents" integer DEFAULT 0 NOT NULL,
	"subtotal_cents" integer DEFAULT 0 NOT NULL,
	"itbms_cents" integer DEFAULT 0 NOT NULL,
	"total_cents" integer DEFAULT 0 NOT NULL,
	"source_text" text,
	"issued_at" date NOT NULL,
	"valid_until" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quotes_number_unique" UNIQUE("number"),
	CONSTRAINT "quotes_status" CHECK ("quotes"."status" IN ('draft','sent','accepted','rejected','expired')),
	CONSTRAINT "quotes_extra_visits_nonneg" CHECK ("quotes"."extra_visits" >= 0),
	CONSTRAINT "quotes_total_nonneg" CHECK ("quotes"."total_cents" >= 0),
	CONSTRAINT "quotes_valid_after_issued" CHECK ("quotes"."valid_until" >= "quotes"."issued_at")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_role" CHECK ("users"."role" IN ('admin','staff'))
);
--> statement-breakpoint
CREATE TABLE "zones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"surcharge_cents" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "zones_surcharge_nonneg" CHECK ("zones"."surcharge_cents" >= 0)
);
--> statement-breakpoint
ALTER TABLE "accessories" ADD CONSTRAINT "accessories_discount_group_id_discount_groups_id_fk" FOREIGN KEY ("discount_group_id") REFERENCES "public"."discount_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_grids" ADD CONSTRAINT "price_grids_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_grids" ADD CONSTRAINT "price_grids_derived_from_products_id_fk" FOREIGN KEY ("derived_from") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_install_service_code_install_services_code_fk" FOREIGN KEY ("install_service_code") REFERENCES "public"."install_services"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_install_service_motor_code_install_services_code_fk" FOREIGN KEY ("install_service_motor_code") REFERENCES "public"."install_services"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_discount_group_id_discount_groups_id_fk" FOREIGN KEY ("discount_group_id") REFERENCES "public"."discount_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_lines" ADD CONSTRAINT "quote_lines_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_lines" ADD CONSTRAINT "quote_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE no action ON UPDATE no action;