import { eq } from "drizzle-orm";
import { holes } from "../../../db/schema/golf.js";
import type { Holes } from "../../../types/golf.js";

type DbType = typeof import("../../db.js").db;
type HolesValues = Omit<Holes, "id" | "created_at" | "updated_at" | "yards"> & {
	yards?: number | null;
};

export interface HolesRepository {
	findAll(): Promise<Holes[]>;
	findById(id: number): Promise<Holes | undefined>;
	create(values: HolesValues): Promise<Holes>;
	update(id: number, values: HolesValues): Promise<Holes | undefined>;
	delete(id: number): Promise<boolean>;
}

export const createHolesRepository = (db: DbType): HolesRepository => ({
	findAll: async () => db.select().from(holes),

	findById: async (id) => {
		const result = await db
			.select()
			.from(holes)
			.where(eq(holes.id, id))
			.limit(1);
		return result[0];
	},

	create: async (values) => {
		const result = await db
			.insert(holes)
			.values({ ...values, yards: values.yards ?? null })
			.returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(holes)
			.set({
				course_id: values.course_id,
				hole_number: values.hole_number,
				par: values.par,
				yards: values.yards,
				updated_at: new Date(),
			})
			.where(eq(holes.id, id))
			.returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db.delete(holes).where(eq(holes.id, id)).returning();
		return result.length > 0;
	},
});
