/** 4麻・3麻の返し点（精算基準点） */
export const KAESHI_SCORES: Record<number, number> = {
	4: 30000,
	3: 40000,
};

/** 4麻・3麻の配給原点（各自がゲーム開始時に持つ点数） */
export const BASE_SCORES: Record<number, number> = {
	4: 25000,
	3: 35000,
};

/** 順位ウマテーブル（uma_typeをキー、人数をサブキーとして順位順の値） */
export const UMA_TABLE: Record<string, Record<number, number[]>> = {
	"10-20": {
		4: [20, 10, -10, -20],
		3: [20, 0, -20],
	},
};

/** チップの基準枚数（全員がゲーム開始時に持つ枚数） */
export const BASE_CHIP = 20;

/**
 * 入力点数から返し後の精算点数（差引き）を算出する
 * 精算点数 = 入力点数 - 返し点 例: 40000 - 30000 = 10000、 19000 - 30000 = -11000
 */
export const calcKaeshiScore = (score: number, matchType: number): number => {
	const kaeshi = KAESHI_SCORES[matchType] ?? KAESHI_SCORES[4];
	return score - kaeshi;
};

/**
 * 現在持っているチップ枚数からチップ収支（P）を算出する
 * chip_profit = (現在枚数 - 基準枚数) × チップレート
 */
export const calcChipProfit = (chip: number, chipRate: number): number =>
	(chip - BASE_CHIP) * chipRate;
