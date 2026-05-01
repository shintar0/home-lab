import { pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const investmentSchema = pgSchema("investment");

/** 監視対象の投資信託テーブル */
export const investmentTrusts = investmentSchema.table("investment_trusts", {
	id: uuid("id").primaryKey().defaultRandom(),
	code: text("code").notNull().unique(),
	name: text("name").notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at")
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
