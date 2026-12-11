ALTER TABLE "sale_items" ADD COLUMN "size_id" integer;--> statement-breakpoint
ALTER TABLE "sale_items" ADD COLUMN "color_id" integer;--> statement-breakpoint
ALTER TABLE "sales_returns" ADD COLUMN "credit_amount" numeric(12, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "sales_returns" ADD COLUMN "credit_used" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sales_returns" ADD COLUMN "credit_used_sale_id" integer;--> statement-breakpoint
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_size_id_sizes_id_fk" FOREIGN KEY ("size_id") REFERENCES "public"."sizes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_color_id_colors_id_fk" FOREIGN KEY ("color_id") REFERENCES "public"."colors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_returns" ADD CONSTRAINT "sales_returns_credit_used_sale_id_sales_id_fk" FOREIGN KEY ("credit_used_sale_id") REFERENCES "public"."sales"("id") ON DELETE set null ON UPDATE no action;