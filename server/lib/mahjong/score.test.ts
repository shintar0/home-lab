import { describe, expect, it } from "vitest";
import {
	BASE_CHIP,
	calcChipProfit,
	calcKaeshiScore,
	KAESHI_SCORES,
} from "./score.js";

describe("mahjong.score", () => {
	describe("KAESHI_SCORES", () => {
		it("4麻の返し点は30000", () => {
			expect(KAESHI_SCORES[4]).toBe(30000);
		});

		it("3麻の返し点は40000", () => {
			expect(KAESHI_SCORES[3]).toBe(40000);
		});
	});

	describe("BASE_CHIP", () => {
		it("基準枚数は20", () => {
			expect(BASE_CHIP).toBe(20);
		});
	});

	describe("calcKaeshiScore", () => {
		describe("4麻（25000点持ち / 30000点返し）", () => {
			it("持ち点ちょうど（25000）→ -5000", () => {
				expect(calcKaeshiScore(25000, 4)).toBe(-5000);
			});

			it("返し点ちょうど（30000）→ 0", () => {
				expect(calcKaeshiScore(30000, 4)).toBe(0);
			});

			it("トップ（例: 40000）→ 10000", () => {
				expect(calcKaeshiScore(40000, 4)).toBe(10000);
			});

			it("ラス（例: 19000）→ -11000", () => {
				expect(calcKaeshiScore(19000, 4)).toBe(-11000);
			});
		});

		describe("3麻（35000点持ち / 40000点返し）", () => {
			it("持ち点ちょうど（35000）→ -5000", () => {
				expect(calcKaeshiScore(35000, 3)).toBe(-5000);
			});

			it("返し点ちょうど（40000）→ 0", () => {
				expect(calcKaeshiScore(40000, 3)).toBe(0);
			});

			it("トップ（例: 60000）→ 20000", () => {
				expect(calcKaeshiScore(60000, 3)).toBe(20000);
			});
		});
	});

	describe("calcChipProfit", () => {
		it("基準枚数と同じ（20枚）→ 0P", () => {
			expect(calcChipProfit(20, 100)).toBe(0);
		});

		it("基準より5枚多い（25枚）→ +500P（レート100）", () => {
			expect(calcChipProfit(25, 100)).toBe(500);
		});

		it("基準より5枚少ない（15枚）→ -500P（レート100）", () => {
			expect(calcChipProfit(15, 100)).toBe(-500);
		});

		it("レートが50の場合 10枚差引き→ +500P", () => {
			expect(calcChipProfit(30, 50)).toBe(500);
		});
	});
});

describe("mahjong.score", () => {
	describe("KAESHI_SCORES", () => {
		it("4麻の返し点は30000", () => {
			expect(KAESHI_SCORES[4]).toBe(30000);
		});

		it("3麻の返し点は40000", () => {
			expect(KAESHI_SCORES[3]).toBe(40000);
		});
	});

	describe("calcKaeshiScore", () => {
		describe("4麻（25000点持ち / 30000点返し）", () => {
			it("持ち点ちょうど（25000）→ -5000", () => {
				expect(calcKaeshiScore(25000, 4)).toBe(-5000);
			});

			it("返し点ちょうど（30000）→ 0", () => {
				expect(calcKaeshiScore(30000, 4)).toBe(0);
			});

			it("トップ（例: 40000）→ 10000", () => {
				expect(calcKaeshiScore(40000, 4)).toBe(10000);
			});

			it("ラス（例: 19000）→ -11000", () => {
				expect(calcKaeshiScore(19000, 4)).toBe(-11000);
			});
		});

		describe("3麻（35000点持ち / 40000点返し）", () => {
			it("持ち点ちょうど（35000）→ -5000", () => {
				expect(calcKaeshiScore(35000, 3)).toBe(-5000);
			});

			it("返し点ちょうど（40000）→ 0", () => {
				expect(calcKaeshiScore(40000, 3)).toBe(0);
			});

			it("トップ（例: 60000）→ 20000", () => {
				expect(calcKaeshiScore(60000, 3)).toBe(20000);
			});
		});
	});
});
