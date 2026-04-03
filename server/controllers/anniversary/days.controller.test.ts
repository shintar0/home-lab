import { sql } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { dayGenres, days, genres } from "../../../db/schema/anniversary.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createAnniversaryDay,
	deleteAnniversaryDay,
	getAllAnniversaryDays,
	getAnniversaryDayById,
	getAnniversaryDaysByMonth,
	getNextAnniversaryDay,
	updateAnniversaryDay,
} from "./days.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

// monthルートは:idより先に登録する必要がある
app.get("/api/anniversary/next", asyncHandler(getNextAnniversaryDay));
app.get(
	"/api/anniversary/days/month/:month",
	asyncHandler(getAnniversaryDaysByMonth),
);
app.get("/api/anniversary/days", asyncHandler(getAllAnniversaryDays));
app.get("/api/anniversary/days/:id", asyncHandler(getAnniversaryDayById));
app.post("/api/anniversary/days", asyncHandler(createAnniversaryDay));
app.put("/api/anniversary/days/:id", asyncHandler(updateAnniversaryDay));
app.delete("/api/anniversary/days/:id", asyncHandler(deleteAnniversaryDay));
app.use(errorHandler);

describe("anniversary.days.controller", () => {
	beforeEach(async () => {
		await db.delete(dayGenres);
		await db.delete(days);
		await db.delete(genres);
	});

	describe("GET /api/anniversary/days", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/anniversary/days");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("記念日一覧をジャンル付きで返す", async () => {
			await db.insert(days).values([
				{ date: "2020-03-15", name: "結婚記念日" },
				{ date: "2021-06-10", name: "出会い記念日" },
			]);
			const res = await request(app).get("/api/anniversary/days");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			// ジャンル付き形式であることを確認
			expect(res.body[0]).toHaveProperty("day");
			expect(res.body[0]).toHaveProperty("genres");
		});
	});

	describe("GET /api/anniversary/days/month/:month", () => {
		it("yearly（デフォルト）: 指定月なら年を問わず返す", async () => {
			await db.insert(days).values([
				{
					date: "2020-03-15",
					name: "3月の記念日（2020年）",
					repeat_type: "yearly",
				},
				{
					date: "2021-03-20",
					name: "3月の記念日（2021年）",
					repeat_type: "yearly",
				},
				{ date: "2021-06-10", name: "6月の記念日" },
			]);
			const res = await request(app).get(
				"/api/anniversary/days/month/3?year=2024",
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("repeat_type=none: 月と年が完全一致する場合のみ返す", async () => {
			await db.insert(days).values([
				{ date: "2020-03-15", name: "2020年3月のみ", repeat_type: "none" },
				{ date: "2024-03-20", name: "2024年3月のみ", repeat_type: "none" },
			]);
			const res = await request(app).get(
				"/api/anniversary/days/month/3?year=2024",
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].day.name).toBe("2024年3月のみ");
		});

		it("repeat_type=monthly: 毎月表示", async () => {
			await db
				.insert(days)
				.values([
					{ date: "2020-01-10", name: "毎月10日", repeat_type: "monthly" },
				]);
			const res = await request(app).get(
				"/api/anniversary/days/month/6?year=2024",
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
		});

		it("repeat_type=null（後方互換）: yearlyとして扱う", async () => {
			await db
				.insert(days)
				.values([{ date: "2020-03-15", name: "旧データ（repeatType未設定）" }]);
			const res = await request(app).get(
				"/api/anniversary/days/month/3?year=2024",
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
		});

		it("year省略時も動作する", async () => {
			await db
				.insert(days)
				.values([{ date: "2020-03-15", name: "3月の記念日" }]);
			const res = await request(app).get("/api/anniversary/days/month/3");
			expect(res.status).toBe(200);
		});

		it("不正な月パラメーター → 400", async () => {
			const res = await request(app).get("/api/anniversary/days/month/13");
			expect(res.status).toBe(400);
		});

		it("0を指定 → 400", async () => {
			const res = await request(app).get("/api/anniversary/days/month/0");
			expect(res.status).toBe(400);
		});
	});

	describe("GET /api/anniversary/days/:id", () => {
		it("指定IDの記念日をジャンル付きで返す", async () => {
			const rows = await db
				.insert(days)
				.values({ date: "2020-03-15", name: "結婚記念日" })
				.returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/anniversary/days/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.day.name).toBe("結婚記念日");
			expect(res.body).toHaveProperty("genres");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/anniversary/days/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/anniversary/days/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/anniversary/days", () => {
		it("新規作成できる", async () => {
			const res = await request(app)
				.post("/api/anniversary/days")
				.send({ date: "2020-03-15", name: "結婚記念日" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("結婚記念日");
			expect(res.body.date).toBe("2020-03-15");
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/anniversary/days")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});

		it("dateなし → 400", async () => {
			const res = await request(app)
				.post("/api/anniversary/days")
				.send({ name: "名前だけ" });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/anniversary/days/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(days)
				.values({ date: "2020-03-15", name: "旧名前" })
				.returning();
			const id = rows[0].id;

			const res = await request(app)
				.put(`/api/anniversary/days/${id}`)
				.send({ date: "2020-03-16", name: "新名前" });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("新名前");
			expect(res.body.date).toBe("2020-03-16");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/anniversary/days/999")
				.send({ date: "2020-03-15", name: "テスト" });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/anniversary/days/abc")
				.send({ date: "2020-03-15", name: "テスト" });
			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/anniversary/days/1")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/anniversary/days/:id", () => {
		it("削除できる（関連するジャンル紐付けも削除）", async () => {
			const dayRows = await db
				.insert(days)
				.values({ date: "2020-03-15", name: "削除予定" })
				.returning();
			const dayId = dayRows[0].id;
			const genreRows = await db
				.insert(genres)
				.values({ name: "テストジャンル" })
				.returning();
			await db.insert(dayGenres).values({
				day_id: dayId,
				genre_id: genreRows[0].id,
			});

			const res = await request(app).delete(`/api/anniversary/days/${dayId}`);
			expect(res.status).toBe(204);

			// ジャンル紐付けも削除されていることを確認
			const dgCheck = await db
				.select()
				.from(dayGenres)
				.where(sql`${dayGenres.day_id} = ${dayId}`);
			expect(dgCheck.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/anniversary/days/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/anniversary/days/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("GET /api/anniversary/next", () => {
		// 今日から相対的に日数を計算するヘルパー（JST基準）
		const getRelativeDate = (deltaDays: number): string => {
			const todayJST = new Date().toLocaleDateString("sv-SE", {
				timeZone: "Asia/Tokyo",
			});
			const d = new Date(`${todayJST}T00:00:00+09:00`);
			d.setDate(d.getDate() + deltaDays);
			return d.toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
		};

		it("登録なし → 空配列を返す", async () => {
			const res = await request(app).get("/api/anniversary/next");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("将来の記念日を返す", async () => {
			const futureDate = getRelativeDate(10);
			await db.insert(days).values({ date: futureDate, name: "未来記念日" });

			const res = await request(app).get("/api/anniversary/next");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].day.name).toBe("未来記念日");
			expect(res.body[0].days_until).toBe(10);
			expect(res.body[0]).toHaveProperty("upcoming_date");
			expect(res.body[0]).toHaveProperty("genres");
		});

		it("今日の記念日はdays_until=0", async () => {
			const todayDate = getRelativeDate(0);
			await db.insert(days).values({ date: todayDate, name: "本日記念日" });

			const res = await request(app).get("/api/anniversary/next");
			expect(res.status).toBe(200);
			expect(res.body[0].day.name).toBe("本日記念日");
			expect(res.body[0].days_until).toBe(0);
		});

		it("近い順に3件返す", async () => {
			await db.insert(days).values([
				{ date: getRelativeDate(5), name: "5日後" },
				{ date: getRelativeDate(2), name: "2日後" },
				{ date: getRelativeDate(20), name: "20日後" },
			]);

			const res = await request(app).get("/api/anniversary/next");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(3);
			expect(res.body[0].day.name).toBe("2日後");
			expect(res.body[1].day.name).toBe("5日後");
			expect(res.body[2].day.name).toBe("20日後");
		});

		it("4件以上あっても最大3件だけ返す", async () => {
			await db.insert(days).values([
				{ date: getRelativeDate(1), name: "1日後" },
				{ date: getRelativeDate(2), name: "2日後" },
				{ date: getRelativeDate(3), name: "3日後" },
				{ date: getRelativeDate(4), name: "4日後" },
			]);

			const res = await request(app).get("/api/anniversary/next");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(3);
			expect(res.body[0].day.name).toBe("1日後");
			expect(res.body[1].day.name).toBe("2日後");
			expect(res.body[2].day.name).toBe("3日後");
		});

		it("同一日の記念日も別々のアイテムとして戟まる", async () => {
			const sameDate = getRelativeDate(3);
			await db.insert(days).values([
				{ date: sameDate, name: "同日A" },
				{ date: sameDate, name: "同日B" },
				{ date: getRelativeDate(10), name: "遠い日" },
			]);

			const res = await request(app).get("/api/anniversary/next");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(3);
			const names = res.body.map((i: { day: { name: string } }) => i.day.name);
			expect(names).toContain("同日A");
			expect(names).toContain("同日B");
			expect(names).toContain("遠い日");
		});
	});
});
