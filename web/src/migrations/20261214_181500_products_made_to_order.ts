import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "made_to_order" boolean DEFAULT false;
  ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "lead_time" varchar;
  CREATE INDEX IF NOT EXISTS "products_made_to_order_idx" ON "products" USING btree ("made_to_order");
  ALTER TABLE "orders_items" ADD COLUMN IF NOT EXISTS "made_to_order" boolean DEFAULT false;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP INDEX IF EXISTS "products_made_to_order_idx";
  ALTER TABLE "products" DROP COLUMN IF EXISTS "made_to_order";
  ALTER TABLE "products" DROP COLUMN IF EXISTS "lead_time";
  ALTER TABLE "orders_items" DROP COLUMN IF EXISTS "made_to_order";`)
}
