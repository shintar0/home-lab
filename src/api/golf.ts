import type {
	Clubs,
	Courses,
	DistanceNote,
	GolfSummary,
	Holes,
	MyClubs,
	PracticeNote,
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

/**
 * ゴルフ場一覧の取得
 *
 * @returns ゴルフ場情報の配列
 */
export const getClubs = async (): Promise<Clubs[]> => {
	return request<Clubs[]>("/golf/clubs");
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
 * 練習日記一覧の取得
 *
 * @returns 練習日記の配列（練習日降順）
 */
export const getPracticeNotes = async (): Promise<PracticeNote[]> => {
	return request<PracticeNote[]>("/golf/practice-notes");
};

/**
 * 練習日記の個別取得
 *
 * @param id 練習日記ID
 * @returns 練習日記
 */
export const getPracticeNoteById = async (
	id: number,
): Promise<PracticeNote> => {
	return request<PracticeNote>(`/golf/practice-notes/${id}`);
};

/**
 * 練習日記の作成
 *
 * @param data 練習日記データ
 * @returns 作成された練習日記
 */
export const createPracticeNote = async (data: {
	title: string;
	content?: string;
	practiced_at: string;
}): Promise<PracticeNote> => {
	return request<PracticeNote>("/golf/practice-notes", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * 練習日記の更新
 *
 * @param id 練習日記ID
 * @param data 更新データ
 * @returns 更新された練習日記
 */
export const updatePracticeNote = async (
	id: number,
	data: { title: string; content: string; practiced_at: string },
): Promise<PracticeNote> => {
	return request<PracticeNote>(`/golf/practice-notes/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * 練習日記の削除
 *
 * @param id 練習日記ID
 */
export const deletePracticeNote = async (id: number): Promise<void> => {
	return request<void>(`/golf/practice-notes/${id}`, {
		method: "DELETE",
	});
};

/**
 * 距離メモ一覧の取得
 *
 * @param q キーワード検索（省略時は全件取得）
 * @returns 距離メモの配列（作成日降順）
 */
export const getDistanceNotes = async (q?: string): Promise<DistanceNote[]> => {
	return request<DistanceNote[]>("/golf/distance-notes", {
		params: q ? { q } : undefined,
	});
};

/**
 * 距離メモの個別取得
 *
 * @param id 距離メモID
 * @returns 距離メモ
 */
export const getDistanceNoteById = async (
	id: number,
): Promise<DistanceNote> => {
	return request<DistanceNote>(`/golf/distance-notes/${id}`);
};

/**
 * 距離メモの作成
 *
 * @param data 距離メモデータ
 * @returns 作成された距離メモ
 */
export const createDistanceNote = async (data: {
	title: string;
	yards?: number | null;
	content?: string;
}): Promise<DistanceNote> => {
	return request<DistanceNote>("/golf/distance-notes", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * 距離メモの更新
 *
 * @param id 距離メモID
 * @param data 更新データ
 * @returns 更新された距離メモ
 */
export const updateDistanceNote = async (
	id: number,
	data: { title: string; yards: number | null; content: string },
): Promise<DistanceNote> => {
	return request<DistanceNote>(`/golf/distance-notes/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * 距離メモの削除
 *
 * @param id 距離メモID
 */
export const deleteDistanceNote = async (id: number): Promise<void> => {
	return request<void>(`/golf/distance-notes/${id}`, {
		method: "DELETE",
	});
};
