/** みんかぶの投資信託ページから取得した基準価格情報 */
export type FundPrice = {
	code: string;
	price: number;
	changePercent: number; // 前日比（%）
};

/**
 * みんかぶの投資信託ページHTMLをパースして基準価格と前日比を取得する
 * テスト用に fetch と分離した純粋関数
 */
export const parseFundHtml = (html: string, code: string): FundPrice => {
	// 「基準価額」文字列以降のセクションを抽出
	const baseIdx = html.indexOf("基準価額");
	if (baseIdx === -1) {
		throw new Error(`基準価額が見つかりません: ${code}`);
	}
	const section = html.slice(baseIdx, baseIdx + 500);

	// 基準価格を抽出: X,XXX 円 形式
	const priceMatch = section.match(/([\d,]+)\s*円/);
	if (!priceMatch) {
		throw new Error(`基準価格の解析に失敗しました: ${code}`);
	}
	const price = Number(priceMatch[1].replace(/,/g, ""));

	// 前日比%を抽出: (±X.XX%) 形式
	const changeMatch = section.match(/\(([+-]?\d+\.?\d*)%\)/);
	if (!changeMatch) {
		throw new Error(`前日比の解析に失敗しました: ${code}`);
	}
	const changePercent = Number(changeMatch[1]);

	return { code, price, changePercent };
};

/**
 * みんかぶから指定ファンドの基準価格と前日比を取得する
 * スクレイピング失敗時は null を返す（他ファンドの通知処理を止めないため）
 */
export const fetchFundPrice = async (code: string): Promise<FundPrice> => {
	const url = `https://itf.minkabu.jp/fund/${code}`;
	const res = await fetch(url, {
		headers: { "User-Agent": "Mozilla/5.0 (compatible; Homelab)" },
	});
	if (!res.ok) {
		throw new Error(`みんかぶへのリクエストが失敗しました: ${res.status}`);
	}
	const html = await res.text();
	return parseFundHtml(html, code);
};
