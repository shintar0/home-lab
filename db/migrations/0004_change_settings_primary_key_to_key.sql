ALTER TABLE "common"."settings" DROP CONSTRAINT settings_pkey;
ALTER TABLE "common"."settings" DROP COLUMN id;
ALTER TABLE "common"."settings" ADD PRIMARY KEY ("key");