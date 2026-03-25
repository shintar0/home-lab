CREATE TABLE "golf"."club_club_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"club_id" integer NOT NULL,
	"tag_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "club_club_tags_club_id_tag_id_unique" UNIQUE("club_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "golf"."club_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(50) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "club_tags_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "golf"."club_club_tags" ADD CONSTRAINT "club_club_tags_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "golf"."clubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "golf"."club_club_tags" ADD CONSTRAINT "club_club_tags_tag_id_club_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "golf"."club_tags"("id") ON DELETE cascade ON UPDATE no action;