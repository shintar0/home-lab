CREATE SCHEMA "growth";
--> statement-breakpoint
CREATE TABLE "growth"."children" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"birth_date" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "growth"."records" (
	"id" serial PRIMARY KEY NOT NULL,
	"child_id" integer NOT NULL,
	"record_date" timestamp NOT NULL,
	"height" double precision NOT NULL,
	"weight" double precision NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "growth"."records" ADD CONSTRAINT "records_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "growth"."children"("id") ON DELETE no action ON UPDATE no action;