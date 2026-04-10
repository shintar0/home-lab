import {
	boolean,
	date,
	doublePrecision,
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { chainStores } from "./chain.js";

export const spotSchema = pgSchema("spot");

// スポット（お店・施設）テーブル
export const spots = spotSchema.table("spots", {
	id: serial("id").primaryKey(),

	// 基本情報
	name: text("name").notNull(),
	tags: text("tags").array(), // グルメ・レジャーなどのジャンルを含むタグ

	// チェーン店との紐付け（例: マクドナルド渋谷店 → マクドナルド）
	chain_id: integer("chain_id").references(() => chainStores.id, {
		onDelete: "set null",
	}),

	// 位置情報
	lat: doublePrecision("lat"),
	lng: doublePrecision("lng"),
	address: text("address"),

	// 外部リンク・メモ
	url: text("url"), // 食べログ・公式サイトなど
	memo: text("memo"),

	// 訪問情報
	visited: boolean("visited").notNull().default(false),
	visited_date: date("visited_date"),
	rating: integer("rating"), // 1〜5（訪問済みの場合のみ）

	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
