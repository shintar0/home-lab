import { ref } from "vue";

/**
 * ブックマークを開くモードの型
 * この設定は端末ごとに異なる（インストール済みブラウザが端末依存）ため localStorage に保存する
 */
export type BookmarkOpenMode = "inapp" | "chrome" | "firefox" | "edge";

const STORAGE_KEY = "bookmark.openMode";

const openMode = ref<BookmarkOpenMode>(
	(localStorage.getItem(STORAGE_KEY) as BookmarkOpenMode) ?? "inapp",
);

/** PWA（ホーム画面から起動したスタンドアロン）かどうかを判定する */
export const isPwa = (): boolean =>
	(navigator as { standalone?: boolean }).standalone === true ||
	window.matchMedia("(display-mode: standalone)").matches;

export const useBookmarkOpenMode = () => {
	const setOpenMode = (mode: BookmarkOpenMode) => {
		openMode.value = mode;
		localStorage.setItem(STORAGE_KEY, mode);
	};

	/**
	 * URL をブックマーク設定に従って開くための変換済み URL を返す
	 * - inapp: null を返す（呼び出し側でモーダルを開く）
	 * - 外部ブラウザ: URL scheme に変換した文字列を返す
	 * - http/https 以外の URL は変換せず null を返す（デフォルト動作に委ねる）
	 */
	const resolveOpenUrl = (url: string): string | null => {
		// http/https 以外（mailto: 等）はブラウザ固有の scheme 変換できないためスキップ
		if (!url.startsWith("http://") && !url.startsWith("https://")) {
			return null;
		}

		const isHttps = url.startsWith("https://");

		switch (openMode.value) {
			case "chrome":
				// Chrome iOS URL scheme
				return isHttps
					? url.replace("https://", "googlechromes://")
					: url.replace("http://", "googlechrome://");
			case "firefox":
				// Firefox iOS URL scheme
				return `firefox://open-url?url=${encodeURIComponent(url)}`;
			case "edge":
				// Edge iOS URL scheme
				return isHttps
					? url.replace("https://", "microsoft-edge-https://")
					: url.replace("http://", "microsoft-edge-http://");
			default:
				// inapp: モーダルで開く
				return null;
		}
	};

	return { openMode, setOpenMode, resolveOpenUrl };
};
