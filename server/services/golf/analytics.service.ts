import type { AnalyticsPeriod, GolfAnalytics } from "../../../types/golf.js";
import type { AnalyticsRepository } from "../../repositories/golf/analytics.repository.js";

/** 小数点以下を指定桁数で丸める */
const roundNum = (value: number, decimals: number): number =>
	Math.round(value * 10 ** decimals) / 10 ** decimals;

const EMPTY_ANALYTICS: GolfAnalytics = {
	round_count: 0,
	hole_count: 0,
	primary: {
		avg_score: null,
		avg_putts: null,
		par_on_rate: null,
		bogey_on_rate: null,
		double_bogey_on_rate: null,
		one_two_putt_rate: null,
	},
	detail: {
		avg_ob: null,
		avg_penalty: null,
		avg_bunker: null,
		fairway_hit_rate: null,
		fairway_data_count: 0,
		clean_hit_rate: null,
		clean_hit_data_count: 0,
		par3_on_rate: null,
		par3_data_count: 0,
		direction_distribution: {},
		result_distribution: {},
	},
};

/**
 * [分析取得] 指定期間のゴルフ分析データを取得
 */
export const getAnalytics = async (
	period: AnalyticsPeriod,
	repo: AnalyticsRepository,
): Promise<GolfAnalytics> => {
	const allRounds = await repo.findAllRounds();

	if (allRounds.length === 0) return EMPTY_ANALYTICS;

	// 期間フィルタリング
	const now = new Date();
	let filteredRounds = allRounds;

	if (period === "last_6_months") {
		const cutoff = new Date(now);
		cutoff.setMonth(cutoff.getMonth() - 6);
		filteredRounds = allRounds.filter((r) => r.played_at >= cutoff);
	} else if (period === "last_1_year") {
		const cutoff = new Date(now);
		cutoff.setFullYear(cutoff.getFullYear() - 1);
		filteredRounds = allRounds.filter((r) => r.played_at >= cutoff);
	} else if (period === "last_5_rounds") {
		filteredRounds = allRounds.slice(0, 5);
	} else if (period === "last_10_rounds") {
		filteredRounds = allRounds.slice(0, 10);
	}

	const roundIds = filteredRounds.map((r) => r.id);
	if (roundIds.length === 0) return EMPTY_ANALYTICS;

	const scoreRows = await repo.findScoreRowsByRoundIds(roundIds);

	if (scoreRows.length === 0) return EMPTY_ANALYTICS;

	const holeCount = scoreRows.length;

	// ラウンドごとの合計を集計
	const roundMap = new Map<
		number,
		{
			strokes: number;
			putters: number;
			ob: number;
			bunker: number;
			penalty: number;
		}
	>();
	for (const row of scoreRows) {
		const existing = roundMap.get(row.round_id) ?? {
			strokes: 0,
			putters: 0,
			ob: 0,
			bunker: 0,
			penalty: 0,
		};
		existing.strokes += row.strokes;
		existing.putters += row.putters;
		existing.ob += row.ob ?? 0;
		existing.bunker += row.bunker ?? 0;
		existing.penalty += row.penalty ?? 0;
		roundMap.set(row.round_id, existing);
	}

	const roundTotals = [...roundMap.values()];
	const roundCount = roundTotals.length;

	const totalStrokes = roundTotals.reduce((s, r) => s + r.strokes, 0);
	const totalPutters = roundTotals.reduce((s, r) => s + r.putters, 0);

	// オン率計算
	const parOnCount = scoreRows.filter(
		(r) => r.strokes - r.putters <= r.par - 2,
	).length;
	const bogeyOnCount = scoreRows.filter(
		(r) => r.strokes - r.putters <= r.par - 1,
	).length;
	const doubleOnCount = scoreRows.filter(
		(r) => r.strokes - r.putters <= r.par,
	).length;
	const oneTwoPuttCount = scoreRows.filter((r) => r.putters <= 2).length;

	// フェアウェイ率
	const fairwayEligible = scoreRows.filter(
		(r) => r.par > 3 && r.tee_shot_direction !== null,
	);
	const fairwayHitCount = fairwayEligible.filter(
		(r) => r.tee_shot_direction === "FW",
	).length;

	// クリーンヒット率
	const cleanResults = new Set(["ストレート", "ドロー", "フェード"]);
	const resultEligible = scoreRows.filter((r) => r.tee_shot_result !== null);
	const cleanHitCount = resultEligible.filter(
		(r) => r.tee_shot_result !== null && cleanResults.has(r.tee_shot_result),
	).length;

	// par3 ワンオン率
	const par3Eligible = scoreRows.filter(
		(r) => r.par === 3 && r.tee_shot_direction !== null,
	);
	const par3OnCount = par3Eligible.filter(
		(r) => r.tee_shot_direction === "ワンオン",
	).length;

	// 打球方向・当たりの分布
	const directionDist: Record<string, number> = {};
	const resultDist: Record<string, number> = {};
	for (const row of scoreRows) {
		if (row.tee_shot_direction) {
			directionDist[row.tee_shot_direction] =
				(directionDist[row.tee_shot_direction] ?? 0) + 1;
		}
		if (row.tee_shot_result) {
			resultDist[row.tee_shot_result] =
				(resultDist[row.tee_shot_result] ?? 0) + 1;
		}
	}

	const totalOB = roundTotals.reduce((s, r) => s + r.ob, 0);
	const totalPenalty = roundTotals.reduce((s, r) => s + r.penalty, 0);
	const totalBunker = roundTotals.reduce((s, r) => s + r.bunker, 0);

	return {
		round_count: roundCount,
		hole_count: holeCount,
		primary: {
			avg_score: roundNum(totalStrokes / roundCount, 1),
			avg_putts: roundNum(totalPutters / roundCount, 1),
			par_on_rate: roundNum((parOnCount / holeCount) * 100, 1),
			bogey_on_rate: roundNum((bogeyOnCount / holeCount) * 100, 1),
			double_bogey_on_rate: roundNum((doubleOnCount / holeCount) * 100, 1),
			one_two_putt_rate: roundNum((oneTwoPuttCount / holeCount) * 100, 1),
		},
		detail: {
			avg_ob: roundNum(totalOB / roundCount, 2),
			avg_penalty: roundNum(totalPenalty / roundCount, 2),
			avg_bunker: roundNum(totalBunker / roundCount, 2),
			fairway_hit_rate:
				fairwayEligible.length > 0
					? roundNum((fairwayHitCount / fairwayEligible.length) * 100, 1)
					: null,
			fairway_data_count: fairwayEligible.length,
			clean_hit_rate:
				resultEligible.length > 0
					? roundNum((cleanHitCount / resultEligible.length) * 100, 1)
					: null,
			clean_hit_data_count: resultEligible.length,
			par3_on_rate:
				par3Eligible.length > 0
					? roundNum((par3OnCount / par3Eligible.length) * 100, 1)
					: null,
			par3_data_count: par3Eligible.length,
			direction_distribution: directionDist,
			result_distribution: resultDist,
		},
	};
};
