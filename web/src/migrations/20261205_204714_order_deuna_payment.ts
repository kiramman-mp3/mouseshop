import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ADD COLUMN "deuna_pay_transaction_id" varchar;
  ALTER TABLE "orders" ADD COLUMN "deuna_pay_reference" varchar;
  ALTER TABLE "orders" ADD COLUMN "deuna_pay_transfer_number" varchar;
  ALTER TABLE "orders" ADD COLUMN "deuna_pay_deeplink" varchar;
  ALTER TABLE "orders" ADD COLUMN "deuna_pay_qr" varchar;
  ALTER TABLE "orders" ADD COLUMN "deuna_pay_numeric_code" varchar;
  ALTER TABLE "orders" ADD COLUMN "deuna_pay_expires_at" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "deuna_pay_paid_at" timestamp(3) with time zone;
  CREATE INDEX "orders_deuna_pay_deuna_pay_transaction_id_idx" ON "orders" USING btree ("deuna_pay_transaction_id");
  CREATE INDEX "orders_deuna_pay_deuna_pay_reference_idx" ON "orders" USING btree ("deuna_pay_reference");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "orders_deuna_pay_deuna_pay_transaction_id_idx";
  DROP INDEX "orders_deuna_pay_deuna_pay_reference_idx";
  ALTER TABLE "orders" DROP COLUMN "deuna_pay_transaction_id";
  ALTER TABLE "orders" DROP COLUMN "deuna_pay_reference";
  ALTER TABLE "orders" DROP COLUMN "deuna_pay_transfer_number";
  ALTER TABLE "orders" DROP COLUMN "deuna_pay_deeplink";
  ALTER TABLE "orders" DROP COLUMN "deuna_pay_qr";
  ALTER TABLE "orders" DROP COLUMN "deuna_pay_numeric_code";
  ALTER TABLE "orders" DROP COLUMN "deuna_pay_expires_at";
  ALTER TABLE "orders" DROP COLUMN "deuna_pay_paid_at";`)
}
