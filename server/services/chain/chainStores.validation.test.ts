import { describe, expect, it } from "vitest";
import { normalizeDomain } from "../../../validations/chain/normalizeDomain.js";

describe("normalizeDomain", () => {
	it("プロトコルなし・パスなし → ホスト名のみ", () => {
		expect(normalizeDomain("www.mcdonalds.com")).toBe("www.mcdonalds.com");
	});

	it("https付き・パスなし → ホスト名のみ", () => {
		expect(normalizeDomain("https://www.mcdonalds.com")).toBe(
			"www.mcdonalds.com",
		);
	});

	it("http付き・パスなし → ホスト名のみ", () => {
		expect(normalizeDomain("http://www.example.com")).toBe("www.example.com");
	});

	it("プロトコルなし・パスあり → ホスト名+パスを保持", () => {
		// issue #206 の再現ケース
		expect(normalizeDomain("www.arclandservice.co.jp/katsuya")).toBe(
			"www.arclandservice.co.jp/katsuya",
		);
	});

	it("https付き・パスあり → プロトコル除去しパスを保持", () => {
		expect(normalizeDomain("https://www.arclandservice.co.jp/katsuya")).toBe(
			"www.arclandservice.co.jp/katsuya",
		);
	});

	it("末尾スラッシュのみのパスは除去する", () => {
		expect(normalizeDomain("https://www.example.com/")).toBe("www.example.com");
	});

	it("前後の空白はトリムされる", () => {
		expect(normalizeDomain("  www.mcdonalds.com  ")).toBe("www.mcdonalds.com");
	});

	it("前後の空白があってもパスは保持される", () => {
		expect(normalizeDomain("  www.arclandservice.co.jp/katsuya  ")).toBe(
			"www.arclandservice.co.jp/katsuya",
		);
	});

	it("大文字プロトコル（HTTPS://）も正しく処理する", () => {
		expect(normalizeDomain("HTTPS://www.example.com/path")).toBe(
			"www.example.com/path",
		);
	});

	it("サブパスの末尾スラッシュを除去する", () => {
		expect(normalizeDomain("www.arclandservice.co.jp/katsuya/")).toBe(
			"www.arclandservice.co.jp/katsuya",
		);
	});
});
