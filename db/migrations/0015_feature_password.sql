CREATE SCHEMA "password";
--> statement-breakpoint
CREATE TABLE "password"."entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"service_name" text NOT NULL,
	"url" text,
	"login_type" text NOT NULL,
	"login_id" text,
	"password" text,
	"provider" text,
	"linked_account" text,
	"description" text,
	"memo" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
