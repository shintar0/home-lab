import type {
	AnalyticsPeriod,
	ClubClubTag,
	Clubs,
	ClubTag,
	ClubWithTags,
	Companion,
	Courses,
	GolfAchievements,
	GolfAnalytics,
	GolfSummary,
	Holes,
	MyClubs,
	RoundBulkCreateResult,
	RoundBulkUpdateResult,
	RoundDetail,
	RoundWithCourses,
} from "../../types/golf";
import type {
	RoundBulkCreateInput,
	RoundBulkUpdateInput,
} from "../../validations/golf/round-bulk";
import { request } from "./client";

/**
 * ゴルフサマリー情報の取得
 *
 * @param params 期間指定（開始日、終了日）
 * @returns サマリー情報（ベストスコア、平均スコア、平均パット数）
 */
export const getSummary = async (params?: {
	start_date?: string;
	end_date?: string;
}): Promise<GolfSummary> => {
	return request<GolfSummary>("/golf/summary", { params });
};

export const getAchievements = async (): Promise<GolfAchievements> => {
	return request<GolfAchievements>("/golf/achievements");
};

/**
 * ゴルフ場一覧の取得（タグ付き）
 *
 * @returns ゴルフ場情報の配列
 */
export const getClubs = async (): Promise<ClubWithTags[]> => {
	return request<ClubWithTags[]>("/golf/clubs");
};

/**
 * ゴルフ場の作成
 *
 * @param data ゴルフ場データ
 * @returns 作成されたゴルフ場
 */
export const createClub = async (data: {
	name: string;
	address?: string;
	visited?: boolean;
}): Promise<Clubs> => {
	return request<Clubs>("/golf/clubs", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * ゴルフ場の更新（緯度経度・住所を編集できる）
 *
 * @param id ゴルフ場ID
 * @param data 更新データ
 * @returns 更新されたゴルフ場
 */
export const updateClub = async (
	id: number,
	data: {
		name: string;
		address?: string | null;
		latitude?: number | null;
		longitude?: number | null;
		visited?: boolean;
	},
): Promise<Clubs> => {
	return request<Clubs>(`/golf/clubs/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * ゴルフ場タグ一覧の取得
 *
 * @returns タグ情報の配列
 */
export const getClubTags = async (): Promise<ClubTag[]> => {
	return request<ClubTag[]>("/golf/clubs/tags");
};

/**
 * ゴルフ場タグの新規作成
 *
 * @param data タグデータ
 * @returns 作成されたタグ
 */
export const createClubTag = async (data: {
	name: string;
}): Promise<ClubTag> => {
	return request<ClubTag>("/golf/clubs/tags", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * ゴルフ場タグの削除
 *
 * @param tagId 削除するタグID
 */
export const deleteClubTag = async (tagId: number): Promise<void> => {
	await request<void>(`/golf/clubs/tags/${tagId}`, { method: "DELETE" });
};

/**
 * ゴルフ場にタグを付ける
 *
 * @param clubId ゴルフ場ID
 * @param tagId タグID
 * @returns 作成された紐付けレコード
 */
export const attachTagToClub = async (
	clubId: number,
	tagId: number,
): Promise<ClubClubTag> => {
	return request<ClubClubTag>(`/golf/clubs/${clubId}/tags`, {
		method: "POST",
		body: JSON.stringify({ tag_id: tagId }),
	});
};

/**
 * ゴルフ場からタグを外す
 *
 * @param clubId ゴルフ場ID
 * @param tagId タグID
 */
export const detachTagFromClub = async (
	clubId: number,
	tagId: number,
): Promise<void> => {
	await request<void>(`/golf/clubs/${clubId}/tags/${tagId}`, {
		method: "DELETE",
	});
};

/**
 * ゴルフ場の削除
 *
 * @param id 削除するゴルフ場ID
 */
export const deleteClub = async (id: number): Promise<void> => {
	await request<void>(`/golf/clubs/${id}`, { method: "DELETE" });
};

/**
 * コースの作成
 *
 * @param data コースデータ
 * @returns 作成されたコース
 */
export const createCourse = async (data: {
	club_id: number;
	name: string;
	hole_count?: number;
}): Promise<Courses> => {
	return request<Courses>("/golf/courses", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * コース情報の取得
 * クライアントサイドでのフィルタリングを含む
 *
 * @param clubId ゴルフ場ID（指定するとそのゴルフ場のコースのみ取得）
 * @returns コース情報の配列
 */
export const getCourses = async (clubId?: number): Promise<Courses[]> => {
	// バックエンドはフィルタリングに対応していないため全件取得
	const courses = await request<Courses[]>("/golf/courses");
	if (clubId) {
		return courses.filter((c) => c.club_id === clubId);
	}
	return courses;
};

/**
 * ホール情報の取得
 * クライアントサイドでのフィルタリングを含む
 *
 * @param courseId コースID（指定するとそのコースのホールのみ取得）
 * @returns ホール情報の配列
 */
export const getHoles = async (courseId?: number): Promise<Holes[]> => {
	const holes = await request<Holes[]>("/golf/holes");
	if (courseId) {
		return holes.filter((h) => h.course_id === courseId);
	}
	return holes;
};

/**
 * ラウンド履歴一覧の取得
 *
 * @returns ラウンド情報の配列（コース情報含む）
 */
export const getRounds = async (): Promise<RoundWithCourses[]> => {
	return request<RoundWithCourses[]>("/golf/rounds");
};

/**
 * ラウンド詳細情報の取得
 *
 * @param id ラウンドID
 * @returns ラウンド詳細情報
 */
export const getRoundById = async (id: number): Promise<RoundDetail> => {
	return request<RoundDetail>(`/golf/rounds/${id}`);
};

/**
 * ラウンド情報の一括登録
 *
 * @param data 一括登録するデータ（ゴルフ場、コース、スコアなど）
 * @returns 登録結果
 */
export const createRoundBulk = async (
	data: RoundBulkCreateInput,
): Promise<RoundBulkCreateResult> => {
	return request<RoundBulkCreateResult>("/golf/rounds/bulk", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * ラウンド情報の一括更新
 */
export const updateRoundBulk = async (
	id: number,
	data: RoundBulkUpdateInput,
): Promise<RoundBulkUpdateResult> => {
	return request<RoundBulkUpdateResult>(`/golf/rounds/bulk/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * ラウンド情報の一括削除
 */
export const deleteRoundBulk = async (id: number): Promise<void> => {
	return request<void>(`/golf/rounds/bulk/${id}`, {
		method: "DELETE",
	});
};

/**
 * ラウンド情報の更新
 *
 * @param id ラウンドID
 * @param data 更新データ
 */
export const updateRound = async (
	id: number,
	data: { played_at: string; course_ids: number[] },
): Promise<RoundWithCourses> => {
	return request<RoundWithCourses>(`/golf/rounds/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * スコア情報の更新
 *
 * @param id スコアID
 * @param data 更新データ
 */
export const updateScore = async (
	id: number,
	data: { strokes: number; putters: number },
): Promise<void> => {
	return request<void>(`/golf/scores/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * ホール情報の更新
 *
 * @param id ホールID
 * @param data 更新データ
 */
export const updateHole = async (
	id: number,
	data: { par: number },
): Promise<void> => {
	return request<void>(`/golf/holes/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * マイクラブ一覧の取得
 *
 * @returns マイクラブ情報の配列
 */
export const getMyClubs = async (): Promise<MyClubs[]> => {
	return request<MyClubs[]>("/golf/my-clubs");
};

/**
 * マイクラブの作成
 *
 * @param data マイクラブデータ
 * @returns 作成されたマイクラブ
 */
export const createMyClub = async (data: {
	name: string;
	product_name?: string | null;
	club_number: string;
	loft_angle?: number | null;
}): Promise<MyClubs> => {
	return request<MyClubs>("/golf/my-clubs", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * マイクラブの更新
 *
 * @param id マイクラブID
 * @param data 更新データ
 * @returns 更新されたマイクラブ
 */
export const updateMyClub = async (
	id: number,
	data: {
		name: string;
		product_name?: string | null;
		club_number: string;
		loft_angle?: number | null;
	},
): Promise<MyClubs> => {
	return request<MyClubs>(`/golf/my-clubs/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * マイクラブの削除
 *
 * @param id マイクラブID
 */
export const deleteMyClub = async (id: number): Promise<void> => {
	return request<void>(`/golf/my-clubs/${id}`, {
		method: "DELETE",
	});
};

/**
 * 同伴者一覧の取得
 *
 * @returns 同伴者情報の配列（名前順）
 */
export const getCompanions = async (): Promise<Companion[]> => {
	return request<Companion[]>("/golf/companions");
};

/**
 * 同伴者の作成
 *
 * @param data 同伴者データ（name必須、iconはbase64 WebP任意）
 * @returns 作成された同伴者
 */
export const createCompanion = async (data: {
	name: string;
	icon?: string | null;
}): Promise<Companion> => {
	return request<Companion>("/golf/companions", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * 同伴者の更新
 *
 * @param companionId 同伴者ID
 * @param data 更新データ
 * @returns 更新された同伴者
 */
export const updateCompanion = async (
	companionId: number,
	data: { name: string; icon?: string | null },
): Promise<Companion> => {
	return request<Companion>(`/golf/companions/${companionId}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * 同伴者の削除（紐づくラウンド関係もcascade削除）
 *
 * @param companionId 同伴者ID
 */
export const deleteCompanion = async (companionId: number): Promise<void> => {
	await request<void>(`/golf/companions/${companionId}`, { method: "DELETE" });
};

/**
 * ラウンドに同伴者を紐付ける
 *
 * @param roundId ラウンドID
 * @param companionId 同伴者ID
 */
export const attachCompanionToRound = async (
	roundId: number,
	companionId: number,
): Promise<void> => {
	await request<void>(`/golf/rounds/${roundId}/companions`, {
		method: "POST",
		body: JSON.stringify({ companion_id: companionId }),
	});
};

/**
 * ラウンドから同伴者を外す
 *
 * @param roundId ラウンドID
 * @param companionId 同伴者ID
 */
export const detachCompanionFromRound = async (
	roundId: number,
	companionId: number,
): Promise<void> => {
	await request<void>(`/golf/rounds/${roundId}/companions/${companionId}`, {
		method: "DELETE",
	});
};

/**
 * ゴルフ分析データの取得
 *
 * @param period 分析期間
 * @returns 分析データ
 */
export const getAnalytics = async (
	period: AnalyticsPeriod = "all",
): Promise<GolfAnalytics> => {
	return request<GolfAnalytics>("/golf/analytics", { params: { period } });
};
