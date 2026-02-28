CREATE TABLE "golf"."distance_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"yards" integer,
	"content" text DEFAULT '' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
