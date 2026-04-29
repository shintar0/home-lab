import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { CoursesRepository } from "../../repositories/golf/courses.repository.js";
import type { Courses } from "../../../types/golf.js";
import {
	createCourse,
	deleteCourse,
	getCourseById,
	getCourses,
	updateCourse,
} from "./courses.service.js";

const NOW = new Date("2024-01-01T00:00:00.000Z");

/** テスト用コースを生成するヘルパー */
const makeCourse = (id: number, name = `コース${id}`): Courses => ({
	id,
	club_id: 1,
	name,
	hole_count: 9,
	created_at: NOW,
	updated_at: NOW,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<CoursesRepository> = {},
): CoursesRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(makeCourse(1)),
	update: vi.fn().mockResolvedValue(makeCourse(1)),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getCourses
// ----------------------------------------------------------------
describe("getCourses", () => {
	it("コース一覧を返す", async () => {
		const courses = [makeCourse(1), makeCourse(2)];
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue(courses) });
		const result = await getCourses(repo);
		expect(result).toHaveLength(2);
		expect(result[0].name).toBe("コース1");
	});

	it("0件の場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getCourses(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getCourseById
// ----------------------------------------------------------------
describe("getCourseById", () => {
	it("指定IDのコースを返す", async () => {
		const course = makeCourse(1);
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(course) });
		const result = await getCourseById(1, repo);
		expect(result.id).toBe(1);
		expect(result.name).toBe("コース1");
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getCourseById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createCourse
// ----------------------------------------------------------------
describe("createCourse", () => {
	it("作成されたコースを返す", async () => {
		const course = makeCourse(1, "新コース");
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(course) });
		const input = { club_id: 1, name: "新コース", hole_count: 9 };
		const result = await createCourse(input, repo);
		expect(result.name).toBe("新コース");
		expect(repo.create).toHaveBeenCalledWith(input);
	});
});

// ----------------------------------------------------------------
// updateCourse
// ----------------------------------------------------------------
describe("updateCourse", () => {
	it("更新されたコースを返す", async () => {
		const updated = makeCourse(1, "更新後コース");
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const input = { club_id: 1, name: "更新後コース", hole_count: 18 };
		const result = await updateCourse(1, input, repo);
		expect(result.name).toBe("更新後コース");
	});

	it("リポジトリが undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		const input = { club_id: 1, name: "x", hole_count: 9 };
		await expect(updateCourse(999, input, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteCourse
// ----------------------------------------------------------------
describe("deleteCourse", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteCourse(1, repo)).resolves.toBeUndefined();
	});

	it("リポジトリが false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteCourse(999, repo)).rejects.toThrow(NotFoundError);
	});
});
