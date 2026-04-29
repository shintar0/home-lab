import { eq } from "drizzle-orm";
import { courses, holes } from "../../../db/schema/golf.js";
import type { Courses } from "../../../types/golf.js";

type DbType = typeof import("../../db.js").db;
type CoursesValues = Omit<Courses, "id" | "created_at" | "updated_at">;

export interface CoursesRepository {
	findAll(): Promise<Courses[]>;
	findById(id: number): Promise<Courses | undefined>;
	create(values: CoursesValues): Promise<Courses>;
	update(id: number, values: CoursesValues): Promise<Courses | undefined>;
	delete(id: number): Promise<boolean>;
}

export const createCoursesRepository = (db: DbType): CoursesRepository => ({
	findAll: async () => db.select().from(courses),

	findById: async (id) => {
		const result = await db
			.select()
			.from(courses)
			.where(eq(courses.id, id))
			.limit(1);
		return result[0];
	},

	/** コース作成時にデフォルトホール（Par4）も同時にトランザクションで作成する */
	create: async (values) => {
		return db.transaction(async (tx) => {
			const result = await tx.insert(courses).values(values).returning();
			const course = result[0];
			const holeCount = values.hole_count || 9;
			const newHoles = Array.from({ length: holeCount }, (_, i) => ({
				course_id: course.id,
				hole_number: i + 1,
				par: 4,
			}));
			if (newHoles.length > 0) {
				await tx.insert(holes).values(newHoles);
			}
			return course;
		});
	},

	update: async (id, values) => {
		const result = await db
			.update(courses)
			.set({
				club_id: values.club_id,
				name: values.name,
				hole_count: values.hole_count,
				updated_at: new Date(),
			})
			.where(eq(courses.id, id))
			.returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db
			.delete(courses)
			.where(eq(courses.id, id))
			.returning();
		return result.length > 0;
	},
});
