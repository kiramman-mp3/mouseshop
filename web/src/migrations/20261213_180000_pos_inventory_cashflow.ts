import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_in_store_sales_status" AS ENUM('completada', 'anulada');
  CREATE TYPE "public"."enum_in_store_sales_payment_method" AS ENUM('efectivo', 'deuna', 'transferencia', 'tarjeta');
  CREATE TYPE "public"."enum_inventory_movements_type" AS ENUM('venta-local', 'anulacion-local', 'venta-web', 'cancelacion-web', 'ingreso', 'ajuste', 'merma');
  CREATE TYPE "public"."enum_cashflow_entries_type" AS ENUM('ingreso', 'egreso');
  CREATE TYPE "public"."enum_cashflow_entries_category" AS ENUM('venta-local', 'venta-web', 'compra-mercaderia', 'envio-courier', 'gasto-local', 'retiro-caja', 'otro');
  CREATE TYPE "public"."enum_cashflow_entries_payment_method" AS ENUM('efectivo', 'deuna', 'transferencia', 'tarjeta');

  CREATE TABLE "in_store_sales_items" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "product_id" integer NOT NULL,
    "variant" varchar,
    "variant_id" varchar,
    "quantity" numeric DEFAULT 1 NOT NULL,
    "list_price" numeric NOT NULL,
    "sold_price" numeric NOT NULL,
    "line_discount" numeric,
    "line_total" numeric
  );

  CREATE TABLE "in_store_sales" (
    "id" serial PRIMARY KEY NOT NULL,
    "sale_number" varchar,
    "sold_at" timestamp(3) with time zone NOT NULL,
    "status" "enum_in_store_sales_status" DEFAULT 'completada' NOT NULL,
    "list_subtotal" numeric,
    "extra_discount" numeric DEFAULT 0,
    "total_discount" numeric,
    "total" numeric,
    "payment_method" "enum_in_store_sales_payment_method" DEFAULT 'efectivo' NOT NULL,
    "customer_name" varchar DEFAULT 'Consumidor final',
    "sold_by_id" integer,
    "notes" varchar,
    "stock_deducted" boolean DEFAULT false,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "inventory_movements" (
    "id" serial PRIMARY KEY NOT NULL,
    "product_id" integer NOT NULL,
    "variant_label" varchar,
    "variant_id" varchar,
    "type" "enum_inventory_movements_type" NOT NULL,
    "quantity_delta" numeric NOT NULL,
    "previous_stock" numeric NOT NULL,
    "new_stock" numeric NOT NULL,
    "unit_value" numeric,
    "reference" varchar,
    "performed_by_id" integer,
    "notes" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "cashflow_entries" (
    "id" serial PRIMARY KEY NOT NULL,
    "entry_date" timestamp(3) with time zone NOT NULL,
    "type" "enum_cashflow_entries_type" DEFAULT 'egreso' NOT NULL,
    "category" "enum_cashflow_entries_category" DEFAULT 'gasto-local' NOT NULL,
    "amount" numeric NOT NULL,
    "payment_method" "enum_cashflow_entries_payment_method" DEFAULT 'efectivo' NOT NULL,
    "reference" varchar,
    "description" varchar NOT NULL,
    "recorded_by_id" integer,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "in_store_sales_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "inventory_movements_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "cashflow_entries_id" integer;

  ALTER TABLE "in_store_sales_items" ADD CONSTRAINT "in_store_sales_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "in_store_sales_items" ADD CONSTRAINT "in_store_sales_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."in_store_sales"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "in_store_sales" ADD CONSTRAINT "in_store_sales_sold_by_id_users_id_fk" FOREIGN KEY ("sold_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_performed_by_id_users_id_fk" FOREIGN KEY ("performed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cashflow_entries" ADD CONSTRAINT "cashflow_entries_recorded_by_id_users_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_in_store_sales_fk" FOREIGN KEY ("in_store_sales_id") REFERENCES "public"."in_store_sales"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_inventory_movements_fk" FOREIGN KEY ("inventory_movements_id") REFERENCES "public"."inventory_movements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cashflow_entries_fk" FOREIGN KEY ("cashflow_entries_id") REFERENCES "public"."cashflow_entries"("id") ON DELETE cascade ON UPDATE no action;

  CREATE INDEX "in_store_sales_items_order_idx" ON "in_store_sales_items" USING btree ("_order");
  CREATE INDEX "in_store_sales_items_parent_id_idx" ON "in_store_sales_items" USING btree ("_parent_id");
  CREATE INDEX "in_store_sales_items_product_idx" ON "in_store_sales_items" USING btree ("product_id");
  CREATE UNIQUE INDEX "in_store_sales_sale_number_idx" ON "in_store_sales" USING btree ("sale_number");
  CREATE INDEX "in_store_sales_sold_at_idx" ON "in_store_sales" USING btree ("sold_at");
  CREATE INDEX "in_store_sales_status_idx" ON "in_store_sales" USING btree ("status");
  CREATE INDEX "in_store_sales_sold_by_idx" ON "in_store_sales" USING btree ("sold_by_id");
  CREATE INDEX "in_store_sales_updated_at_idx" ON "in_store_sales" USING btree ("updated_at");
  CREATE INDEX "in_store_sales_created_at_idx" ON "in_store_sales" USING btree ("created_at");
  CREATE INDEX "inventory_movements_product_idx" ON "inventory_movements" USING btree ("product_id");
  CREATE INDEX "inventory_movements_type_idx" ON "inventory_movements" USING btree ("type");
  CREATE INDEX "inventory_movements_reference_idx" ON "inventory_movements" USING btree ("reference");
  CREATE INDEX "inventory_movements_performed_by_idx" ON "inventory_movements" USING btree ("performed_by_id");
  CREATE INDEX "inventory_movements_updated_at_idx" ON "inventory_movements" USING btree ("updated_at");
  CREATE INDEX "inventory_movements_created_at_idx" ON "inventory_movements" USING btree ("created_at");
  CREATE INDEX "cashflow_entries_entry_date_idx" ON "cashflow_entries" USING btree ("entry_date");
  CREATE INDEX "cashflow_entries_type_idx" ON "cashflow_entries" USING btree ("type");
  CREATE INDEX "cashflow_entries_recorded_by_idx" ON "cashflow_entries" USING btree ("recorded_by_id");
  CREATE INDEX "cashflow_entries_updated_at_idx" ON "cashflow_entries" USING btree ("updated_at");
  CREATE INDEX "cashflow_entries_created_at_idx" ON "cashflow_entries" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_in_store_sales_id_idx" ON "payload_locked_documents_rels" USING btree ("in_store_sales_id");
  CREATE INDEX "payload_locked_documents_rels_inventory_movements_id_idx" ON "payload_locked_documents_rels" USING btree ("inventory_movements_id");
  CREATE INDEX "payload_locked_documents_rels_cashflow_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("cashflow_entries_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_in_store_sales_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_inventory_movements_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_cashflow_entries_fk";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_in_store_sales_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_inventory_movements_id_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_cashflow_entries_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "in_store_sales_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "inventory_movements_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "cashflow_entries_id";
  DROP TABLE IF EXISTS "in_store_sales_items" CASCADE;
  DROP TABLE IF EXISTS "in_store_sales" CASCADE;
  DROP TABLE IF EXISTS "inventory_movements" CASCADE;
  DROP TABLE IF EXISTS "cashflow_entries" CASCADE;
  DROP TYPE IF EXISTS "public"."enum_in_store_sales_status";
  DROP TYPE IF EXISTS "public"."enum_in_store_sales_payment_method";
  DROP TYPE IF EXISTS "public"."enum_inventory_movements_type";
  DROP TYPE IF EXISTS "public"."enum_cashflow_entries_type";
  DROP TYPE IF EXISTS "public"."enum_cashflow_entries_category";
  DROP TYPE IF EXISTS "public"."enum_cashflow_entries_payment_method";`)
}
