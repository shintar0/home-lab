CREATE TABLE "golf"."companions" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"icon" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "golf"."round_companions" (
	"id" serial PRIMARY KEY NOT NULL,
	"round_id" integer NOT NULL,
	"companion_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "round_companions_round_id_companion_id_unique" UNIQUE("round_id","companion_id")
);
--> statement-breakpoint
ALTER TABLE "golf"."round_companions" ADD CONSTRAINT "round_companions_round_id_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "golf"."rounds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "golf"."round_companions" ADD CONSTRAINT "round_companions_companion_id_companions_id_fk" FOREIGN KEY ("companion_id") REFERENCES "golf"."companions"("id") ON DELETE cascade ON UPDATE no action;