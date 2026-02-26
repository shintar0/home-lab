CREATE SCHEMA "vault";
--> statement-breakpoint
CREATE TABLE "vault"."passkeys" (
	"id" serial PRIMARY KEY NOT NULL,
	"credential_id" text NOT NULL,
	"public_key" text NOT NULL,
	"counter" bigint DEFAULT 0 NOT NULL,
	"name" text DEFAULT 'デバイス' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "passkeys_credential_id_unique" UNIQUE("credential_id")
);
--> statement-breakpoint
DROP TABLE "auth"."passkeys" CASCADE;--> statement-breakpoint
DROP SCHEMA "auth";
