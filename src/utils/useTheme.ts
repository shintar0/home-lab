/**
 * テーマの読み込み・適用を行うコンポーザブル
 * App.vue（初回ロード）と Settings.vue（設定変更後の即時反映）から共用する
 */
export const useTheme = () => {
	/**
	 * APIからテーマ設定を取得して <html> の data-theme に適用する
	 * @returns 適用したテーマ名（未設定の場合は null）
	 */
	const loadAndApplyTheme = async (): Promise<string | null> => {
		try {
			const response = await fetch("/api/common/settings");
			if (!response.ok) return null;
			const settings: { key: string; value: string | null }[] =
				await response.json();
			const themeSetting = settings.find((s) => s.key === "theme");
			if (themeSetting?.value) {
				document.documentElement.setAttribute("data-theme", themeSetting.value);
				return themeSetting.value;
			}
		} catch (error) {
			console.error("Failed to load theme:", error);
		}
		return null;
	};

	return { loadAndApplyTheme };
};
