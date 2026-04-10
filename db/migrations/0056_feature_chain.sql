CREATE SCHEMA "chain";
--> statement-breakpoint
CREATE TABLE "chain"."chain_chain_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"chain_id" integer NOT NULL,
	"tag_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "chain_chain_tags_chain_id_tag_id_unique" UNIQUE("chain_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "chain"."chain_stores" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"icon" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chain"."chain_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(50) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "chain_tags_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "chain"."chain_chain_tags" ADD CONSTRAINT "chain_chain_tags_chain_id_chain_stores_id_fk" FOREIGN KEY ("chain_id") REFERENCES "chain"."chain_stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chain"."chain_chain_tags" ADD CONSTRAINT "chain_chain_tags_tag_id_chain_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "chain"."chain_tags"("id") ON DELETE cascade ON UPDATE no action;