CREATE TABLE "golf"."clubs" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"latitude" double precision,
	"longitude" double precision,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "clubs_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "golf"."round_courses" (
	"id" serial PRIMARY KEY NOT NULL,
	"round_id" integer NOT NULL,
	"course_id" integer NOT NULL,
	"order" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "golf"."courses" DROP CONSTRAINT "courses_name_unique";--> statement-breakpoint
ALTER TABLE "golf"."rounds" DROP CONSTRAINT "rounds_course_id_courses_id_fk";
--> statement-breakpoint
ALTER TABLE "golf"."courses" ADD COLUMN "club_id" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "golf"."courses" ADD COLUMN "hole_count" integer DEFAULT 9 NOT NULL;--> statement-breakpoint
ALTER TABLE "golf"."round_courses" ADD CONSTRAINT "round_courses_round_id_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "golf"."rounds"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "golf"."round_courses" ADD CONSTRAINT "round_courses_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "golf"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "golf"."courses" ADD CONSTRAINT "courses_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "golf"."clubs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "golf"."courses" DROP COLUMN "address";--> statement-breakpoint
ALTER TABLE "golf"."courses" DROP COLUMN "latitude";--> statement-breakpoint
ALTER TABLE "golf"."courses" DROP COLUMN "longitude";--> statement-breakpoint
ALTER TABLE "golf"."rounds" DROP COLUMN "course_id";