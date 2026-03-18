CREATE TABLE "bookmark"."bookmark_bookmark_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"bookmark_id" integer NOT NULL,
	"tag_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "bookmark_bookmark_tags_bookmark_id_tag_id_unique" UNIQUE("bookmark_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "bookmark"."bookmark_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(50) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "bookmark_tags_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "bookmark"."bookmark_bookmark_tags" ADD CONSTRAINT "bookmark_bookmark_tags_bookmark_id_bookmarks_id_fk" FOREIGN KEY ("bookmark_id") REFERENCES "bookmark"."bookmarks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmark"."bookmark_bookmark_tags" ADD CONSTRAINT "bookmark_bookmark_tags_tag_id_bookmark_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "bookmark"."bookmark_tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmark"."bookmarks" DROP COLUMN "tags";