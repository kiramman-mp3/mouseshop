import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "payment_proofs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"prefix" varchar DEFAULT 'comprobantes',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar
  );
  
  ALTER TABLE "orders" DROP CONSTRAINT "orders_payment_proof_id_media_id_fk";
  
  ALTER TABLE "miami_requests_payments" DROP CONSTRAINT "miami_requests_payments_proof_id_media_id_fk";
  
  ALTER TABLE "miami_requests" DROP CONSTRAINT "miami_requests_product_photo_id_media_id_fk";
  
  UPDATE "orders" SET "payment_proof_id" = NULL WHERE "payment_proof_id" IS NOT NULL;
  UPDATE "miami_requests_payments" SET "proof_id" = NULL WHERE "proof_id" IS NOT NULL;
  UPDATE "miami_requests" SET "product_photo_id" = NULL WHERE "product_photo_id" IS NOT NULL;

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payment_proofs_id" integer;
  CREATE INDEX "payment_proofs_updated_at_idx" ON "payment_proofs" USING btree ("updated_at");
  CREATE INDEX "payment_proofs_created_at_idx" ON "payment_proofs" USING btree ("created_at");
  CREATE UNIQUE INDEX "payment_proofs_filename_idx" ON "payment_proofs" USING btree ("filename");
  CREATE INDEX "payment_proofs_sizes_thumb_sizes_thumb_filename_idx" ON "payment_proofs" USING btree ("sizes_thumb_filename");
  ALTER TABLE "orders" ADD CONSTRAINT "orders_payment_proof_id_payment_proofs_id_fk" FOREIGN KEY ("payment_proof_id") REFERENCES "public"."payment_proofs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "miami_requests_payments" ADD CONSTRAINT "miami_requests_payments_proof_id_payment_proofs_id_fk" FOREIGN KEY ("proof_id") REFERENCES "public"."payment_proofs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "miami_requests" ADD CONSTRAINT "miami_requests_product_photo_id_payment_proofs_id_fk" FOREIGN KEY ("product_photo_id") REFERENCES "public"."payment_proofs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_proofs_fk" FOREIGN KEY ("payment_proofs_id") REFERENCES "public"."payment_proofs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_payment_proofs_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_proofs_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" DROP CONSTRAINT IF EXISTS "orders_payment_proof_id_payment_proofs_id_fk";
  ALTER TABLE "miami_requests_payments" DROP CONSTRAINT IF EXISTS "miami_requests_payments_proof_id_payment_proofs_id_fk";
  ALTER TABLE "miami_requests" DROP CONSTRAINT IF EXISTS "miami_requests_product_photo_id_payment_proofs_id_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_payment_proofs_fk";
  DROP TABLE "payment_proofs" CASCADE;
  DROP INDEX IF EXISTS "payload_locked_documents_rels_payment_proofs_id_idx";
  UPDATE "orders" SET "payment_proof_id" = NULL WHERE "payment_proof_id" IS NOT NULL;
  UPDATE "miami_requests_payments" SET "proof_id" = NULL WHERE "proof_id" IS NOT NULL;
  UPDATE "miami_requests" SET "product_photo_id" = NULL WHERE "product_photo_id" IS NOT NULL;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_payment_proof_id_media_id_fk" FOREIGN KEY ("payment_proof_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "miami_requests_payments" ADD CONSTRAINT "miami_requests_payments_proof_id_media_id_fk" FOREIGN KEY ("proof_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "miami_requests" ADD CONSTRAINT "miami_requests_product_photo_id_media_id_fk" FOREIGN KEY ("product_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payment_proofs_id";`)
}
