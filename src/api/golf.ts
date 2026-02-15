import type {
	Clubs,
	Courses,
	GolfSummary,
	Holes,
	RoundBulkCreateResult,
	RoundWithCourses,
} from "../../types/golf";
import type { RoundBulkCreateInput } from "../../validations/golf/round-bulk";
import { request } from "./client";

export const getSummary = async (params?: {
	start_date?: string;
	end_date?: string;
}): Promise<GolfSummary> => {
	return request<GolfSummary>("/golf/summary", { params });
};

export const getClubs = async (): Promise<Clubs[]> => {
	return request<Clubs[]>("/golf/clubs");
};

export const getCourses = async (clubId?: number): Promise<Courses[]> => {
	// バックエンドはフィルタリングに対応していないため全件取得
	const courses = await request<Courses[]>("/golf/courses");
	if (clubId) {
		return courses.filter((c) => c.club_id === clubId);
	}
	return courses;
};

export const getHoles = async (courseId?: number): Promise<Holes[]> => {
	const holes = await request<Holes[]>("/golf/holes");
	if (courseId) {
		return holes.filter((h) => h.course_id === courseId);
	}
	return holes;
};

export const getRounds = async (): Promise<RoundWithCourses[]> => {
	return request<RoundWithCourses[]>("/golf/rounds");
};

export const createRoundBulk = async (
	data: RoundBulkCreateInput,
): Promise<RoundBulkCreateResult> => {
	return request<RoundBulkCreateResult>("/golf/rounds/bulk", {
		method: "POST",
		body: JSON.stringify(data),
	});
};
