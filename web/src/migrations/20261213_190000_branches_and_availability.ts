import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_branches_province" AS ENUM('Azuay', 'Bolívar', 'Cañar', 'Carchi', 'Chimborazo', 'Cotopaxi', 'El Oro', 'Esmeraldas', 'Galápagos', 'Guayas', 'Imbabura', 'Loja', 'Los Ríos', 'Manabí', 'Morona Santiago', 'Napo', 'Orellana', 'Pastaza', 'Pichincha', 'Santa Elena', 'Santo Domingo de los Tsáchilas', 'Sucumbíos', 'Tungurahua', 'Zamora Chinchipe');

  CREATE TABLE "branches" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar NOT NULL,
    "slug" varchar,
    "city" varchar NOT NULL,
    "province" "enum_branches_province" DEFAULT 'Tungurahua' NOT NULL,
    "address" varchar,
    "phone" varchar,
    "hours" varchar,
    "is_primary" boolean DEFAULT false,
    "active" boolean DEFAULT true,
    "order" numeric DEFAULT 0,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "products_rels" ADD COLUMN "branches_id" integer;
  ALTER TABLE "in_store_sales" ADD COLUMN "branch_id" integer;
  ALTER TABLE "inventory_movements" ADD COLUMN "branch_id" integer;
  ALTER TABLE "cashflow_entries" ADD COLUMN "branch_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "branches_id" integer;

  CREATE UNIQUE INDEX "branches_name_idx" ON "branches" USING btree ("name");
  CREATE UNIQUE INDEX "branches_slug_idx" ON "branches" USING btree ("slug");
  CREATE INDEX "branches_active_idx" ON "branches" USING btree ("active");
  CREATE INDEX "branches_updated_at_idx" ON "branches" USING btree ("updated_at");
  CREATE INDEX "branches_created_at_idx" ON "branches" USING btree ("created_at");

  ALTER TABLE "products_rels" ADD CONSTRAINT "products_rels_branches_fk" FOREIGN KEY ("branches_id") REFERENCES "public"."branches"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "in_store_sales" ADD CONSTRAINT "in_store_sales_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cashflow_entries" ADD CONSTRAINT "cashflow_entries_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_branches_fk" FOREIGN KEY ("branches_id") REFERENCES "public"."branches"("id") ON DELETE cascade ON UPDATE no action;

  CREATE INDEX "products_rels_branches_id_idx" ON "products_rels" USING btree ("branches_id");
  CREATE INDEX "in_store_sales_branch_idx" ON "in_store_sales" USING btree ("branch_id");
  CREATE INDEX "inventory_movements_branch_idx" ON "inventory_movements" USING btree ("branch_id");
  CREATE INDEX "cashflow_entries_branch_idx" ON "cashflow_entries" USING btree ("branch_id");
  CREATE INDEX "payload_locked_documents_rels_branches_id_idx" ON "payload_locked_documents_rels" USING btree ("branches_id");

  -- Semilla inicial: sucursal matriz Quero + disponibilidad por defecto en los productos existentes.
  INSERT INTO "branches" ("name", "slug", "city", "province", "address", "phone", "hours", "is_primary", "active", "order")
  SELECT
    'Quero',
    'quero',
    'Quero',
    'Tungurahua',
    COALESCE((SELECT "address" FROM "settings" LIMIT 1), 'Av. Eloy Alfaro y Montalvo, a 50 m de la gasolinera Más Gas, Quero, Tungurahua'),
    COALESCE((SELECT "whatsapp" FROM "settings" LIMIT 1), '0996440430'),
    COALESCE((SELECT "hours" FROM "settings" LIMIT 1), 'Lunes a sábado, 9:00 a 19:00'),
    true,
    true,
    1
  WHERE NOT EXISTS (SELECT 1 FROM "branches" WHERE "slug" = 'quero');

  INSERT INTO "products_rels" ("order", "parent_id", "path", "branches_id")
  SELECT 1, p."id", 'branches', b."id"
  FROM "products" p
  CROSS JOIN (SELECT "id" FROM "branches" WHERE "slug" = 'quero' LIMIT 1) b
  WHERE NOT EXISTS (
    SELECT 1 FROM "products_rels" r
    WHERE r."parent_id" = p."id" AND r."path" = 'branches'
  );`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "products_rels" DROP CONSTRAINT IF EXISTS "products_rels_branches_fk";
  ALTER TABLE "in_store_sales" DROP CONSTRAINT IF EXISTS "in_store_sales_branch_id_branches_id_fk";
  ALTER TABLE "inventory_movements" DROP CONSTRAINT IF EXISTS "inventory_movements_branch_id_branches_id_fk";
  ALTER TABLE "cashflow_entries" DROP CONSTRAINT IF EXISTS "cashflow_entries_branch_id_branches_id_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_branches_fk";
  DROP INDEX IF EXISTS "products_rels_branches_id_idx";
  DROP INDEX IF EXISTS "in_store_sales_branch_idx";
  DROP INDEX IF EXISTS "inventory_movements_branch_idx";
  DROP INDEX IF EXISTS "cashflow_entries_branch_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_branches_id_idx";
  DELETE FROM "products_rels" WHERE "path" = 'branches';
  ALTER TABLE "products_rels" DROP COLUMN IF EXISTS "branches_id";
  ALTER TABLE "in_store_sales" DROP COLUMN IF EXISTS "branch_id";
  ALTER TABLE "inventory_movements" DROP COLUMN IF EXISTS "branch_id";
  ALTER TABLE "cashflow_entries" DROP COLUMN IF EXISTS "branch_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "branches_id";
  DROP TABLE IF EXISTS "branches" CASCADE;
  DROP TYPE IF EXISTS "public"."enum_branches_province";`)
}
