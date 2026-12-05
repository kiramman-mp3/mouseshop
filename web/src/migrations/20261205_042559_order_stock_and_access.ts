import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders_items" ADD COLUMN "variant_id" varchar;
  ALTER TABLE "orders" ADD COLUMN "coupon_code" varchar;
  ALTER TABLE "orders" ADD COLUMN "stock_reserved" boolean DEFAULT false;
  ALTER TABLE "orders" ADD COLUMN "access_token" varchar;
  CREATE INDEX "orders_access_token_idx" ON "orders" USING btree ("access_token");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "orders_access_token_idx";
  ALTER TABLE "orders_items" DROP COLUMN "variant_id";
  ALTER TABLE "orders" DROP COLUMN "coupon_code";
  ALTER TABLE "orders" DROP COLUMN "stock_reserved";
  ALTER TABLE "orders" DROP COLUMN "access_token";`)
}
