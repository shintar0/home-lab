/** 花粉飛散予報の1地点のデータ */
export type PollenEntry = {
	prefecture: string;
	city: string;
	level: string;
};

/** スクレイピング結果 */
export type KantoPollenForecast = {
	/** 明日の日付ラベル（例: "19日(木)"） */
	dateLabel: string;
	/** 各観測地点の花粉レベル */
	entries: PollenEntry[];
};

/** 花粉飛散レベルに対応する絵文字（Slack通知用） */
export const POLLEN_LEVEL_EMOJI: Record<string, string> = {
	飛散開始前: "⚪",
	少ない: "🟢",
	やや多い: "🟡",
	多い: "🟠",
	非常に多い: "🔴",
	極めて多い: "🆘",
};

/**
 * tenki.jp の関東・甲信地方 週間花粉飛散情報を取得してパースする
 */
export const fetchKantoPollenForecast =
	async (): Promise<KantoPollenForecast> => {
		const res = await fetch("https://tenki.jp/pollen/week/3/", {
			headers: {
				"User-Agent": "Mozilla/5.0 (compatible; Homelab)",
			},
		});
		if (!res.ok) {
			throw new Error(`tenki.jp へのリクエストが失敗しました: ${res.status}`);
		}
		const html = await res.text();
		return parsePollenHtml(html);
	};

/**
 * HTML をパースして翌日の関東・甲信の花粉飛散情報を返す
 * ※テスト用に分離した純粋関数
 */
export const parsePollenHtml = (html: string): KantoPollenForecast => {
	// forecast-point-week-wrap セクションを抽出
	const sectionMatch = html.match(
		/<section class="forecast-point-week-wrap">([\s\S]*?)<\/section>/,
	);
	if (!sectionMatch) {
		throw new Error("花粉予報セクションが見つかりません");
	}
	const section = sectionMatch[1];

	// <th> 要素から日付ラベルを取得（th[0]=「日付」, th[1]=今日, th[2]=明日）
	const thMatches = [...section.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)];
	const rawTomorrowDate = thMatches[2]?.[1] ?? "";
	const dateLabel = rawTomorrowDate
		.replace(/<[^>]+>/g, "")
		.replace(/\s+/g, "")
		.trim();

	// <tr> を解析して各都市の明日の花粉レベルを取得（最初の tr はヘッダーのためスキップ）
	const trMatches = [...section.matchAll(/<tr>([\s\S]*?)<\/tr>/g)];
	const entries: PollenEntry[] = [];

	for (const tr of trMatches.slice(1)) {
		const row = tr[1];

		// 都道府県名・市区町村名を取得
		const prefMatch = row.match(/class="area-name"><a[^>]+>([^<]+)<\/a>/);
		const cityMatch = row.match(/class="point-name">([^<]+)<\/span>/);
		const prefecture = prefMatch?.[1]?.trim() ?? "";
		const city = cityMatch?.[1]?.trim() ?? "";

		// <p> タグから花粉レベルを順番に取得（index 0=今日, index 1=明日）
		const pLevels = [...row.matchAll(/<p>([^<]+)<\/p>/g)].map((m) =>
			m[1].trim(),
		);
		const tomorrowLevel = pLevels[1] ?? "";

		if (prefecture && tomorrowLevel) {
			entries.push({ prefecture, city, level: tomorrowLevel });
		}
	}

	return { dateLabel, entries };
};
