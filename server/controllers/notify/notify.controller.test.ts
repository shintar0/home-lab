import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dayGenres, days } from "../../../db/schema/anniversary.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import { sendDailyNotification } from "./notify.controller.js";

// Controller のみ登録したミニマムな Express アプリ
const app = express();
app.use(express.json());
app.post("/api/notify/daily", asyncHandler(sendDailyNotification));
app.use(errorHandler);

describe("notify.controller", () => {
	// テスト前後で環境変数・グローバルfetchを差し替える
	const originalWebhookUrl = process.env.SLACK_WEBHOOK_URL;
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(async () => {
		process.env.SLACK_WEBHOOK_URL = "https://hooks.slack.com/test";
		fetchMock = vi.fn().mockResolvedValue({ ok: true });
		vi.stubGlobal("fetch", fetchMock);

		// 記念日関連テーブルをクリア（FK制約に合わせた順序）
		await db.delete(dayGenres);
		await db.delete(days);
	});

	afterEach(async () => {
		process.env.SLACK_WEBHOOK_URL = originalWebhookUrl;
		vi.unstubAllGlobals();
		await db.delete(dayGenres);
		await db.delete(days);
	});

	describe("POST /api/notify/daily", () => {
		it("今日の記念日がない場合 → 未実行として記録しSlackは呼ばない", async () => {
			const res = await request(app).post("/api/notify/daily");
			expect(res.status).toBe(200);
			expect(res.body.results).toHaveLength(1);
			expect(res.body.results[0]).toEqual({
				job: "anniversary",
				executed: false,
				message: "今日の記念日はありません",
			});
			// 今日の記念日がないのでfetchは呼ばれない
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("今日の記念日が1件ある場合 → Slack通知を送信して実行済みと記録", async () => {
			const todayDate = new Date().toISOString().split("T")[0];
			await db.insert(days).values({ date: todayDate, name: "テスト記念日" });

			const res = await request(app).post("/api/notify/daily");
			expect(res.status).toBe(200);
			expect(res.body.results).toHaveLength(1);
			expect(res.body.results[0]).toEqual({
				job: "anniversary",
				executed: true,
				message: "1件の記念日を通知しました",
			});
			// Slack通知が1回呼ばれる
			expect(fetchMock).toHaveBeenCalledOnce();
			// 通知内容に記念日名が含まれることを確認
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("テスト記念日");
		});

		it("今日の記念日が複数ある場合 → 全件まとめて1回のみ通知", async () => {
			const todayDate = new Date().toISOString().split("T")[0];
			await db.insert(days).values([
				{ date: todayDate, name: "記念日A" },
				{ date: todayDate, name: "記念日B" },
			]);

			const res = await request(app).post("/api/notify/daily");
			expect(res.status).toBe(200);
			expect(res.body.results[0].executed).toBe(true);
			expect(res.body.results[0].message).toBe("2件の記念日を通知しました");
			// 複数あっても1回の送信にまとめる
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("記念日A");
			expect(body.text).toContain("記念日B");
		});

		it("SLACK_WEBHOOK_URL が未設定の場合 → 500エラー", async () => {
			delete process.env.SLACK_WEBHOOK_URL;
			const todayDate = new Date().toISOString().split("T")[0];
			await db.insert(days).values({ date: todayDate, name: "記念日" });

			const res = await request(app).post("/api/notify/daily");
			expect(res.status).toBe(500);
		});

		it("Slack送信が失敗した場合 → 500エラー", async () => {
			// fetch は ok: false を返すように上書き
			fetchMock.mockResolvedValue({ ok: false, status: 400 });
			const todayDate = new Date().toISOString().split("T")[0];
			await db.insert(days).values({ date: todayDate, name: "記念日" });

			const res = await request(app).post("/api/notify/daily");
			expect(res.status).toBe(500);
		});
	});
});
