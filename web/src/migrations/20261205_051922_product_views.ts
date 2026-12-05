import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "views" numeric DEFAULT 0;
  CREATE INDEX "products_views_idx" ON "products" USING btree ("views");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "products_views_idx";
  ALTER TABLE "products" DROP COLUMN "views";`)
}
