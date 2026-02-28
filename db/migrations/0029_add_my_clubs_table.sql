CREATE TABLE "golf"."my_clubs" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"product_name" text,
	"club_number" text NOT NULL,
	"loft_angle" double precision,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
