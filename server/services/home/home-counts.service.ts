import { and, count, eq } from "drizzle-orm";
import { bookmarks } from "../../../db/schema/bookmark.js";
import { mailBlacklist } from "../../../db/schema/mail.js";
import { mangas } from "../../../db/schema/manga.js";
import { movies } from "../../../db/schema/movie.js";
import { files as noteFiles } from "../../../db/schema/note.js";
import { entries as passwordEntries } from "../../../db/schema/password.js";
import { spots } from "../../../db/schema/spot.js";
import type { HomeCounts } from "../../../types/home.js";

/**
 * HOMEページ用の各機能の登録件数を一括取得する
 * MANGA/MOVIE/BOOKMARKはsecret（hidden）・top-secret（super_secret）を除外した件数を返す
 */
export const getHomeCounts = async (
	db: typeof import("../../db.js").db,
): Promise<HomeCounts> => {
	const [
		[bookmarkRow],
		[mangaRow],
		[movieRow],
		[passwordRow],
		[noteRow],
		[spotRow],
		[mailBlacklistRow],
	] = await Promise.all([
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
		// パスワード：全件
		db
			.select({ cnt: count() })
			.from(passwordEntries),
		// ノート：全件
		db
			.select({ cnt: count() })
			.from(noteFiles),
		// スポット：全件
		db
			.select({ cnt: count() })
			.from(spots),
		// メール通知ブラックリスト：全件
		db
			.select({ cnt: count() })
			.from(mailBlacklist),
	]);

	return {
		bookmark: bookmarkRow.cnt,
		manga: mangaRow.cnt,
		movie: movieRow.cnt,
		password: passwordRow.cnt,
		note: noteRow.cnt,
		spot: spotRow.cnt,
		mailBlacklist: mailBlacklistRow.cnt,
	};
};
