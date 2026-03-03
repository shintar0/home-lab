import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { executeMoneyJob } from "./notify.service.js";

describe("notify.service", () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		process.env.SLACK_WEBHOOK_URL = "https://hooks.slack.com/test";
		fetchMock = vi.fn().mockResolvedValue({ ok: true });
		vi.stubGlobal("fetch", fetchMock);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.useRealTimers();
		delete process.env.SLACK_WEBHOOK_URL;
	});

	describe("executeMoneyJob", () => {
		it("第二月曜日の場合 → Slack通知を送信して executed:true を返す", async () => {
			// 2026年3月9日 = 月曜日かつ第二週（9日）
			vi.useFakeTimers();
			vi.setSystemTime(new Date("2026-03-09T09:00:00"));

			const result = await executeMoneyJob();

			expect(result).toEqual({
				job: "money",
				executed: true,
				message: "先月分の収支入力を通知しました",
			});
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("第二月曜日");
		});

		it("第二月曜日でない場合（通常の月曜日）→ Slackを呼ばずに executed:false を返す", async () => {
			// 2026年3月2日 = 月曜日だが第一週（2日）
			vi.useFakeTimers();
			vi.setSystemTime(new Date("2026-03-02T09:00:00"));

			const result = await executeMoneyJob();

			expect(result).toEqual({
				job: "money",
				executed: false,
				message: "今日は毎月第二月曜日ではありません",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("月曜日以外の場合 → Slackを呼ばずに executed:false を返す", async () => {
			// 2026年3月3日 = 火曜日
			vi.useFakeTimers();
			vi.setSystemTime(new Date("2026-03-03T09:00:00"));

			const result = await executeMoneyJob();

			expect(result).toEqual({
				job: "money",
				executed: false,
				message: "今日は毎月第二月曜日ではありません",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});
	});
});
