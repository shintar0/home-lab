CREATE TABLE "mail"."subject_filters" (
	"id" serial PRIMARY KEY NOT NULL,
	"keyword" text NOT NULL,
	"memo" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "subject_filters_keyword_unique" UNIQUE("keyword")
);
