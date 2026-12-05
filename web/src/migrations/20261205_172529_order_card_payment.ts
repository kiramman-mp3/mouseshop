import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ADD COLUMN "card_transaction_id" varchar;
  ALTER TABLE "orders" ADD COLUMN "card_authorization_code" varchar;
  ALTER TABLE "orders" ADD COLUMN "card_brand" varchar;
  ALTER TABLE "orders" ADD COLUMN "card_last_digits" varchar;
  ALTER TABLE "orders" ADD COLUMN "card_client_transaction_id" varchar;
  ALTER TABLE "orders" ADD COLUMN "card_paid_at" timestamp(3) with time zone;
  CREATE INDEX "orders_card_card_client_transaction_id_idx" ON "orders" USING btree ("card_client_transaction_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "orders_card_card_client_transaction_id_idx";
  ALTER TABLE "orders" DROP COLUMN "card_transaction_id";
  ALTER TABLE "orders" DROP COLUMN "card_authorization_code";
  ALTER TABLE "orders" DROP COLUMN "card_brand";
  ALTER TABLE "orders" DROP COLUMN "card_last_digits";
  ALTER TABLE "orders" DROP COLUMN "card_client_transaction_id";
  ALTER TABLE "orders" DROP COLUMN "card_paid_at";`)
}
