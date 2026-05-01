import { describe, expect, it } from "vitest";
import { parseFundHtml } from "./minkabu.js";

/** みんかぶの基準価額セクションを模したサンプルHTML */
const makeHtml = (price: string, change: string) => `
<html>
<body>
  <section>
    <h2>基準価額（04/30）</h2>
    <p>${price} 円 ${change}</p>
  </section>
</body>
</html>
`;

describe("minkabu.lib", () => {
	describe("parseFundHtml", () => {
		it("基準価格と前日比%を正しくパースできる", () => {
			const html = makeHtml("35,897", "-89 (-0.25%)");
			const result = parseFundHtml(html, "0331418A");

			expect(result.code).toBe("0331418A");
			expect(result.price).toBe(35897);
			expect(result.changePercent).toBe(-0.25);
		});

		it("プラスの前日比をパースできる", () => {
			const html = makeHtml("23,456", "+120 (+0.51%)");
			const result = parseFundHtml(html, "03311187");

			expect(result.price).toBe(23456);
			expect(result.changePercent).toBe(0.51);
		});

		it("大幅な下落（-5%超）をパースできる", () => {
			const html = makeHtml("20,000", "-1,100 (-5.22%)");
			const result = parseFundHtml(html, "0331418A");

			expect(result.price).toBe(20000);
			expect(result.changePercent).toBe(-5.22);
		});

		it("カンマなしの価格をパースできる", () => {
			const html = makeHtml("9876", "-50 (-0.50%)");
			const result = parseFundHtml(html, "0331418A");

			expect(result.price).toBe(9876);
			expect(result.changePercent).toBe(-0.5);
		});

		it("基準価額が見つからない場合はエラーを投げる", () => {
			const html = "<html><body><p>データなし</p></body></html>";

			expect(() => parseFundHtml(html, "0331418A")).toThrow(
				"基準価額が見つかりません",
			);
		});

		it("価格が見つからない場合はエラーを投げる", () => {
			const html =
				"<html><body><section>基準価額 データなし (-0.25%)</section></body></html>";

			expect(() => parseFundHtml(html, "0331418A")).toThrow(
				"基準価格の解析に失敗しました",
			);
		});

		it("前日比%が見つからない場合はエラーを投げる", () => {
			const html =
				"<html><body><section>基準価額 35,897 円 -89円</section></body></html>";

			expect(() => parseFundHtml(html, "0331418A")).toThrow(
				"前日比の解析に失敗しました",
			);
		});
	});
});
