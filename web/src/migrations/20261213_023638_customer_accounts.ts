import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_customers_saved_addresses_province" AS ENUM('Azuay', 'Bolívar', 'Cañar', 'Carchi', 'Chimborazo', 'Cotopaxi', 'El Oro', 'Esmeraldas', 'Galápagos', 'Guayas', 'Imbabura', 'Loja', 'Los Ríos', 'Manabí', 'Morona Santiago', 'Napo', 'Orellana', 'Pastaza', 'Pichincha', 'Santa Elena', 'Santo Domingo de los Tsáchilas', 'Sucumbíos', 'Tungurahua', 'Zamora Chinchipe');
  CREATE TYPE "public"."enum_customers_preferred_delivery_method" AS ENUM('servientrega', 'retiro');
  CREATE TYPE "public"."enum_customers_preferred_payment_method" AS ENUM('contra-entrega', 'deuna', 'transferencia', 'local', 'tarjeta');
  CREATE TABLE "customers_saved_addresses" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"recipient_name" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"province" "enum_customers_saved_addresses_province" NOT NULL,
  	"city" varchar NOT NULL,
  	"address" varchar NOT NULL,
  	"reference" varchar,
  	"is_default" boolean DEFAULT false
  );
  
  ALTER TABLE "customers" ADD COLUMN "preferred_delivery_method" "enum_customers_preferred_delivery_method";
  ALTER TABLE "customers" ADD COLUMN "preferred_payment_method" "enum_customers_preferred_payment_method";
  ALTER TABLE "customers" ADD COLUMN "has_account" boolean DEFAULT false;
  ALTER TABLE "customers" ADD COLUMN "email_verified" boolean DEFAULT false;
  ALTER TABLE "customers" ADD COLUMN "email_verified_at" timestamp(3) with time zone;
  ALTER TABLE "customers" ADD COLUMN "password_hash" varchar;
  ALTER TABLE "customers" ADD COLUMN "verification_token" varchar;
  ALTER TABLE "customers" ADD COLUMN "verification_expires" timestamp(3) with time zone;
  ALTER TABLE "customers_saved_addresses" ADD CONSTRAINT "customers_saved_addresses_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "customers_saved_addresses_order_idx" ON "customers_saved_addresses" USING btree ("_order");
  CREATE INDEX "customers_saved_addresses_parent_id_idx" ON "customers_saved_addresses" USING btree ("_parent_id");
  CREATE INDEX "customers_email_idx" ON "customers" USING btree ("email");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "customers_saved_addresses" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "customers_saved_addresses" CASCADE;
  DROP INDEX "customers_email_idx";
  ALTER TABLE "customers" DROP COLUMN "preferred_delivery_method";
  ALTER TABLE "customers" DROP COLUMN "preferred_payment_method";
  ALTER TABLE "customers" DROP COLUMN "has_account";
  ALTER TABLE "customers" DROP COLUMN "email_verified";
  ALTER TABLE "customers" DROP COLUMN "email_verified_at";
  ALTER TABLE "customers" DROP COLUMN "password_hash";
  ALTER TABLE "customers" DROP COLUMN "verification_token";
  ALTER TABLE "customers" DROP COLUMN "verification_expires";
  DROP TYPE "public"."enum_customers_saved_addresses_province";
  DROP TYPE "public"."enum_customers_preferred_delivery_method";
  DROP TYPE "public"."enum_customers_preferred_payment_method";`)
}
