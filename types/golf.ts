import { Rounds } from "../db/schema/golf";

/**
 * ラウンドとコース情報を含むレスポンス型
 */
export type RoundWithCourses = Rounds & {
	course_ids: number[];
};
