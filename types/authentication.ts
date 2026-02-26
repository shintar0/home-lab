/** authentication スキーマのパスキー一覧エントリ */
export type PasskeyEntry = {
	id: number;
	name: string;
	createdAt: Date;
};

/** 認証セッション（クライアント側 sessionStorage で保持） */
export type AuthSession = {
	/** セッション期限（Unix ミリ秒） */
	expiry: number;
};
