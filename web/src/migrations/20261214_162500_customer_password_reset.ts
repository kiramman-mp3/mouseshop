import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "customers" ADD COLUMN "reset_password_token" varchar;
  ALTER TABLE "customers" ADD COLUMN "reset_password_expires" timestamp(3) with time zone;
  CREATE INDEX "customers_reset_password_token_idx" ON "customers" USING btree ("reset_password_token");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP INDEX IF EXISTS "customers_reset_password_token_idx";
  ALTER TABLE "customers" DROP COLUMN IF EXISTS "reset_password_token";
  ALTER TABLE "customers" DROP COLUMN IF EXISTS "reset_password_expires";`)
}
