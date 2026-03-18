import { describe, expect, it } from "vitest";
import { parsePollenHtml } from "./pollen.js";

// テスト用HTML（実際のtenki.jpのHTML構造に基づく最小構成）
const MOCK_HTML_NORMAL = `
<section class="forecast-point-week-wrap">
  <table>
    <thead>
      <tr>
        <th>日付</th>
        <th>18日
        (水)</th>
        <th>19日
        (木)</th>
        <th>20日
        (金)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="area-name"><a href="/pollen/week/3/16/">東京都</a><span class="point-name">千代田区</span></td>
        <td class="pollen-icon"><picture></picture><p>多い</p></td>
        <td class="pollen-icon"><picture></picture><p>非常に多い</p></td>
        <td class="pollen-icon"><picture></picture><p>非常に多い</p></td>
      </tr>
      <tr>
        <td class="area-name"><a href="/pollen/week/3/14/">神奈川県</a><span class="point-name">横浜市</span></td>
        <td class="pollen-icon"><picture></picture><p>多い</p></td>
        <td class="pollen-icon"><picture></picture><p>やや多い</p></td>
        <td class="pollen-icon"><picture></picture><p>多い</p></td>
      </tr>
      <tr>
        <td class="area-name"><a href="/pollen/week/3/11/">長野県</a><span class="point-name">長野市</span></td>
        <td class="pollen-icon"><picture></picture><p>飛散開始前</p></td>
        <td class="pollen-icon"><picture></picture><p>少ない</p></td>
        <td class="pollen-icon"><picture></picture><p>少ない</p></td>
      </tr>
    </tbody>
  </table>
</section>
`;

describe("parsePollenHtml", () => {
	it("翌日の花粉予報を正しく解析できる", () => {
		const result = parsePollenHtml(MOCK_HTML_NORMAL);

		expect(result.dateLabel).toBe("19日(木)");
		expect(result.entries).toHaveLength(3);
		expect(result.entries[0]).toEqual({
			prefecture: "東京都",
			city: "千代田区",
			level: "非常に多い",
		});
		expect(result.entries[1]).toEqual({
			prefecture: "神奈川県",
			city: "横浜市",
			level: "やや多い",
		});
		expect(result.entries[2]).toEqual({
			prefecture: "長野県",
			city: "長野市",
			level: "少ない",
		});
	});

	it("forecast-point-week-wrap セクションが見つからない場合はエラーをスロー", () => {
		expect(() =>
			parsePollenHtml("<html><body>no section</body></html>"),
		).toThrow("花粉予報セクションが見つかりません");
	});
});
