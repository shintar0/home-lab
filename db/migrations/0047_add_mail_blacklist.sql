CREATE TABLE "mail"."mail_blacklist" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"memo" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "mail_blacklist_email_unique" UNIQUE("email")
);
