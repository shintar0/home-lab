CREATE SCHEMA "investment";
--> statement-breakpoint
CREATE TABLE "investment"."investment_trusts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "investment_trusts_code_unique" UNIQUE("code")
);
