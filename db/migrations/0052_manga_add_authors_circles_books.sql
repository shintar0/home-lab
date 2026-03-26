CREATE TABLE "manga"."authors" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manga"."book_thumbnails" (
	"id" serial PRIMARY KEY NOT NULL,
	"book_id" integer NOT NULL,
	"thumbnail" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "book_thumbnails_book_id_unique" UNIQUE("book_id")
);
--> statement-breakpoint
CREATE TABLE "manga"."books" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"author_id" integer,
	"circle_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manga"."circles" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manga"."mangas" ADD COLUMN "author_id" integer;--> statement-breakpoint
ALTER TABLE "manga"."mangas" ADD COLUMN "circle_id" integer;--> statement-breakpoint
ALTER TABLE "manga"."mangas" ADD COLUMN "book_id" integer;--> statement-breakpoint
ALTER TABLE "manga"."book_thumbnails" ADD CONSTRAINT "book_thumbnails_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "manga"."books"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manga"."books" ADD CONSTRAINT "books_author_id_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "manga"."authors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manga"."books" ADD CONSTRAINT "books_circle_id_circles_id_fk" FOREIGN KEY ("circle_id") REFERENCES "manga"."circles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manga"."mangas" ADD CONSTRAINT "mangas_author_id_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "manga"."authors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manga"."mangas" ADD CONSTRAINT "mangas_circle_id_circles_id_fk" FOREIGN KEY ("circle_id") REFERENCES "manga"."circles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manga"."mangas" ADD CONSTRAINT "mangas_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "manga"."books"("id") ON DELETE set null ON UPDATE no action;