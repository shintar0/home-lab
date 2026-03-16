CREATE SCHEMA "mail";
--> statement-breakpoint
CREATE TABLE "mail"."notified_mails" (
	"id" serial PRIMARY KEY NOT NULL,
	"message_id" text NOT NULL,
	"from" text NOT NULL,
	"subject" text NOT NULL,
	"notified_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "notified_mails_message_id_unique" UNIQUE("message_id")
);
