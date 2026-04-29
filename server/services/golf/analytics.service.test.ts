import { describe, expect, it, vi } from "vitest";
import type {
	AnalyticsRepository,
	AnalyticsRoundRow,
	AnalyticsScoreRow,
} from "../../repositories/golf/analytics.repository.js";
import { getAnalytics } from "./analytics.service.js";

const NOW = new Date();

/** N日前の Date を返すヘルパー */
const daysAgo = (n: number): Date => {
	const d = new Date(NOW);
	d.setDate(d.getDate() - n);
	return d;
};

/** テスト用ラウンドを生成するヘルパー */
const makeRound = (
	id: number,
	played_at: Date = daysAgo(1),
): AnalyticsRoundRow => ({
	id,
	played_at,
});

/** テスト用スコア行を生成するヘルパー */
const makeScoreRow = (
	overrides: Partial<AnalyticsScoreRow> & { round_id: number },
): AnalyticsScoreRow => ({
	strokes: 4,
	putters: 2,
	par: 4,
	tee_shot_direction: null,
	tee_shot_result: null,
	ob: 0,
	bunker: 0,
	penalty: 0,
	...overrides,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	rounds: AnalyticsRoundRow[],
	scoreRows: AnalyticsScoreRow[],
): AnalyticsRepository => ({
	findAllRounds: vi.fn().mockResolvedValue(rounds),
	findScoreRowsByRoundIds: vi.fn().mockResolvedValue(scoreRows),
});

describe("getAnalytics", () => {
	describe("ラウンドが0件の場合", () => {
		it("EMPTY_ANALYTICS を返す（round_count=0）", async () => {
			const repo = mockRepo([], []);
			const result = await getAnalytics("all", repo);
			expect(result.round_count).toBe(0);
			expect(result.hole_count).toBe(0);
			expect(result.primary.avg_score).toBeNull();
			expect(result.primary.avg_putts).toBeNull();
		});

		it("findScoreRowsByRoundIds は呼ばれない", async () => {
			const repo = mockRepo([], []);
			await getAnalytics("all", repo);
			expect(repo.findScoreRowsByRoundIds).not.toHaveBeenCalled();
		});
	});

	describe("期間フィルタリング", () => {
		it("all: 全ラウンドを使用する", async () => {
			const rounds = [makeRound(1, daysAgo(400)), makeRound(2, daysAgo(200))];
			const scoreRows = [
				makeScoreRow({ round_id: 1 }),
				makeScoreRow({ round_id: 2 }),
			];
			const repo = mockRepo(rounds, scoreRows);
			const result = await getAnalytics("all", repo);
			expect(result.round_count).toBe(2);
		});

		it("last_6_months: 6ヶ月以内のラウンドのみ使用する", async () => {
			const rounds = [
				makeRound(1, daysAgo(300)), // 6ヶ月以上前 → 除外
				makeRound(2, daysAgo(30)), // 6ヶ月以内 → 含む
			];
			const scoreRows = [makeScoreRow({ round_id: 2 })];
			const repo = mockRepo(rounds, scoreRows);
			await getAnalytics("last_6_months", repo);
			// round_id=2 のみが使われる
			expect(repo.findScoreRowsByRoundIds).toHaveBeenCalledWith([2]);
		});

		it("last_1_year: 1年以内のラウンドのみ使用する", async () => {
			const rounds = [
				makeRound(1, daysAgo(400)), // 1年以上前 → 除外
				makeRound(2, daysAgo(100)), // 1年以内 → 含む
			];
			const scoreRows = [makeScoreRow({ round_id: 2 })];
			const repo = mockRepo(rounds, scoreRows);
			await getAnalytics("last_1_year", repo);
			expect(repo.findScoreRowsByRoundIds).toHaveBeenCalledWith([2]);
		});

		it("last_5_rounds: 最初の5件のラウンドを使用する", async () => {
			const rounds = Array.from({ length: 8 }, (_, i) =>
				makeRound(i + 1, daysAgo(i * 10)),
			);
			const scoreRows = rounds
				.slice(0, 5)
				.map((r) => makeScoreRow({ round_id: r.id }));
			const repo = mockRepo(rounds, scoreRows);
			await getAnalytics("last_5_rounds", repo);
			expect(repo.findScoreRowsByRoundIds).toHaveBeenCalledWith([
				1, 2, 3, 4, 5,
			]);
		});

		it("last_10_rounds: 最初の10件のラウンドを使用する", async () => {
			const rounds = Array.from({ length: 15 }, (_, i) =>
				makeRound(i + 1, daysAgo(i * 10)),
			);
			const scoreRows = rounds
				.slice(0, 10)
				.map((r) => makeScoreRow({ round_id: r.id }));
			const repo = mockRepo(rounds, scoreRows);
			await getAnalytics("last_10_rounds", repo);
			expect(repo.findScoreRowsByRoundIds).toHaveBeenCalledWith([
				1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
			]);
		});

		it("フィルタ後にラウンドが0件 → EMPTY_ANALYTICS を返す", async () => {
			// last_6_months で対象外のラウンドのみ
			const rounds = [makeRound(1, daysAgo(300))];
			const repo = mockRepo(rounds, []);
			const result = await getAnalytics("last_6_months", repo);
			expect(result.round_count).toBe(0);
			expect(repo.findScoreRowsByRoundIds).not.toHaveBeenCalled();
		});
	});

	describe("スコアが0件の場合", () => {
		it("EMPTY_ANALYTICS を返す", async () => {
			const repo = mockRepo([makeRound(1)], []);
			const result = await getAnalytics("all", repo);
			expect(result.round_count).toBe(0);
			expect(result.primary.avg_score).toBeNull();
		});
	});

	describe("スコア計算", () => {
		it("round_count と hole_count が正しく計算される", async () => {
			const rounds = [makeRound(1), makeRound(2)];
			const scoreRows = [
				makeScoreRow({ round_id: 1 }),
				makeScoreRow({ round_id: 1 }),
				makeScoreRow({ round_id: 2 }),
			];
			const repo = mockRepo(rounds, scoreRows);
			const result = await getAnalytics("all", repo);
			expect(result.round_count).toBe(2);
			expect(result.hole_count).toBe(3);
		});

		it("avg_score が正しく計算される（1ラウンド5打）", async () => {
			const rounds = [makeRound(1)];
			// 1ラウンドに3ホール: 合計15打
			const scoreRows = [
				makeScoreRow({ round_id: 1, strokes: 5, putters: 2 }),
				makeScoreRow({ round_id: 1, strokes: 5, putters: 2 }),
				makeScoreRow({ round_id: 1, strokes: 5, putters: 2 }),
			];
			const repo = mockRepo(rounds, scoreRows);
			const result = await getAnalytics("all", repo);
			// avg_score = 15 / 1 = 15.0
			expect(result.primary.avg_score).toBe(15);
		});

		it("avg_putts が正しく計算される", async () => {
			const rounds = [makeRound(1)];
			const scoreRows = [
				makeScoreRow({ round_id: 1, strokes: 4, putters: 2 }),
				makeScoreRow({ round_id: 1, strokes: 5, putters: 3 }),
			];
			const repo = mockRepo(rounds, scoreRows);
			const result = await getAnalytics("all", repo);
			// total_putters = 5, roundCount = 1
			expect(result.primary.avg_putts).toBe(5);
		});

		it("one_two_putt_rate が正しく計算される", async () => {
			const rounds = [makeRound(1)];
			const scoreRows = [
				makeScoreRow({ round_id: 1, strokes: 4, putters: 2 }), // 2パット → ○
				makeScoreRow({ round_id: 1, strokes: 5, putters: 3 }), // 3パット → ✕
			];
			const repo = mockRepo(rounds, scoreRows);
			const result = await getAnalytics("all", repo);
			// 1/2 * 100 = 50.0
			expect(result.primary.one_two_putt_rate).toBe(50);
		});

		it("par3 ワンオン率が正しく計算される", async () => {
			const rounds = [makeRound(1)];
			const scoreRows = [
				makeScoreRow({
					round_id: 1,
					par: 3,
					strokes: 1,
					putters: 1,
					tee_shot_direction: "ワンオン",
				}),
				makeScoreRow({
					round_id: 1,
					par: 3,
					strokes: 4,
					putters: 2,
					tee_shot_direction: "左",
				}),
			];
			const repo = mockRepo(rounds, scoreRows);
			const result = await getAnalytics("all", repo);
			expect(result.detail.par3_data_count).toBe(2);
			expect(result.detail.par3_on_rate).toBe(50);
		});

		it("フェアウェイヒット率が正しく計算される（par3は除外）", async () => {
			const rounds = [makeRound(1)];
			const scoreRows = [
				makeScoreRow({
					round_id: 1,
					par: 4,
					strokes: 4,
					putters: 2,
					tee_shot_direction: "FW",
				}),
				makeScoreRow({
					round_id: 1,
					par: 4,
					strokes: 5,
					putters: 2,
					tee_shot_direction: "左",
				}),
				// par3 は FW 対象外
				makeScoreRow({
					round_id: 1,
					par: 3,
					strokes: 3,
					putters: 2,
					tee_shot_direction: "FW",
				}),
			];
			const repo = mockRepo(rounds, scoreRows);
			const result = await getAnalytics("all", repo);
			// fairwayEligible = par > 3 で direction がある2ホール、FW は1つ
			expect(result.detail.fairway_data_count).toBe(2);
			expect(result.detail.fairway_hit_rate).toBe(50);
		});

		it("tee_shot_direction がない場合 fairway_hit_rate は null", async () => {
			const rounds = [makeRound(1)];
			const scoreRows = [
				makeScoreRow({
					round_id: 1,
					par: 4,
					strokes: 4,
					putters: 2,
					tee_shot_direction: null,
				}),
			];
			const repo = mockRepo(rounds, scoreRows);
			const result = await getAnalytics("all", repo);
			expect(result.detail.fairway_hit_rate).toBeNull();
			expect(result.detail.fairway_data_count).toBe(0);
		});

		it("打球方向・当たりの分布が正しく集計される", async () => {
			const rounds = [makeRound(1)];
			const scoreRows = [
				makeScoreRow({
					round_id: 1,
					tee_shot_direction: "FW",
					tee_shot_result: "ストレート",
				}),
				makeScoreRow({
					round_id: 1,
					tee_shot_direction: "FW",
					tee_shot_result: "ドロー",
				}),
				makeScoreRow({
					round_id: 1,
					tee_shot_direction: "左",
					tee_shot_result: null,
				}),
			];
			const repo = mockRepo(rounds, scoreRows);
			const result = await getAnalytics("all", repo);
			expect(result.detail.direction_distribution["FW"]).toBe(2);
			expect(result.detail.direction_distribution["左"]).toBe(1);
			expect(result.detail.result_distribution["ストレート"]).toBe(1);
			expect(result.detail.result_distribution["ドロー"]).toBe(1);
		});

		it("ob / penalty / bunker の平均が正しく計算される", async () => {
			const rounds = [makeRound(1)];
			const scoreRows = [
				makeScoreRow({ round_id: 1, ob: 1, penalty: 0, bunker: 2 }),
				makeScoreRow({ round_id: 1, ob: 1, penalty: 1, bunker: 0 }),
			];
			const repo = mockRepo(rounds, scoreRows);
			const result = await getAnalytics("all", repo);
			// roundCount=1, total ob=2 → avg_ob=2
			expect(result.detail.avg_ob).toBe(2);
			expect(result.detail.avg_penalty).toBe(1);
			expect(result.detail.avg_bunker).toBe(2);
		});
	});
});
