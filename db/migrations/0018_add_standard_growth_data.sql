CREATE TABLE "growth"."standard_growth_data" (
	"id" serial PRIMARY KEY NOT NULL,
	"sex" text NOT NULL,
	"age_months" integer NOT NULL,
	"height_mean" double precision NOT NULL,
	"height_sd" double precision NOT NULL,
	"weight_mean" double precision NOT NULL,
	"weight_sd" double precision NOT NULL
);
