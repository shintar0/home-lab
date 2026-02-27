CREATE TABLE "authentication"."auth_challenges" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL
);
