import {
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
	unique,
	varchar,
} from "drizzle-orm/pg-core";

export const chainSchema = pgSchema("chain");

// チェーン店テーブル
export const chainStores = chainSchema.table("chain_stores", {
	id: serial("id").primaryKey(),

	// 店名（必須）
	name: text("name").notNull(),

	// アイコン表示用ドメイン（例: www.hama-sushi.co.jp）
	domain: text("domain"),

	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// チェーン店タグテーブル（タグ名はschema内でユニーク）
export const chainTags = chainSchema.table(
	"chain_tags",
	{
		id: serial("id").primaryKey(),
		name: varchar("name", { length: 50 }).notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.name)],
);

// チェーン店とタグの中間テーブル
export const chainChainTags = chainSchema.table(
	"chain_chain_tags",
	{
		id: serial("id").primaryKey(),
		// 紐付け先のチェーン店ID
		chain_id: integer("chain_id")
			.references(() => chainStores.id, { onDelete: "cascade" })
			.notNull(),
		// 紐付けるタグID
		tag_id: integer("tag_id")
			.references(() => chainTags.id, { onDelete: "cascade" })
			.notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.chain_id, t.tag_id)],
);
