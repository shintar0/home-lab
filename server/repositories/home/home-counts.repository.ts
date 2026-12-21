import { and, count, eq } from "drizzle-orm";
import { bookmarks } from "../../../db/schema/bookmark.js";
import { mangas } from "../../../db/schema/manga.js";
import { movies } from "../../../db/schema/movie.js";
import type { HomeCounts } from "../../../types/home.js";

type DbType = typeof import("../../db.js").db;

/** Repository インターフェース */
export interface HomeCountsRepository {
	getCounts(): Promise<HomeCounts>;
}

/** DrizzleORM を使った Repository の実装 */
export const createHomeCountsRepository = (
	db: DbType,
): HomeCountsRepository => ({
	getCounts: async () => {
		const [[bookmarkRow], [mangaRow], [movieRow]] = await Promise.all([
			// ブックマーク：hidden=false のみ（super_secretカラムなし）
			db
				.select({ cnt: count() })
				.from(bookmarks)
				.where(eq(bookmarks.hidden, false)),
			// 漫画：hidden=false かつ super_secret=false
			db
				.select({ cnt: count() })
				.from(mangas)
				.where(and(eq(mangas.hidden, false), eq(mangas.super_secret, false))),
			// 動画：hidden=false かつ super_secret=false
			db
				.select({ cnt: count() })
				.from(movies)
				.where(and(eq(movies.hidden, false), eq(movies.super_secret, false))),
		]);

		return {
			bookmark: bookmarkRow.cnt,
			manga: mangaRow.cnt,
			movie: movieRow.cnt,
		};
	},
});
