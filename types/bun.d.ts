// Bun 固有グローバルの型定義（bun-types パッケージ全体を tsconfig.types に追加すると
// @types/* の自動読み込みが制限されるため、使用する API のみを宣言する）
declare const Bun: {
	/** ガベージコレクションを実行する。sync=true で同期的に強制実行。 */
	gc(sync: boolean): void;
};
