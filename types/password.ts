import { entries } from "../db/schema/password.js";

/**
 * エントリ（schema: password, table: entries）
 * @param id - エントリID（主キー）
 * @param service_name - サービス名
 * @param url - サービスURL
 * @param login_type - ログイン方式（"id_pw" | "social" | "other"）
 * @param login_id - ID/PW方式のログインID
 * @param password - ID/PW方式のパスワード（暗号化して保存）
 * @param provider - ソーシャルログインのプロバイダー（例: "google", "apple", "github"）
 * @param linked_account - ソーシャルログインで紐づいているアカウント情報（例: メールアドレス）
 * @param description - その他のログイン方式の説明
 * @param memo - メモ
 * @param created_at - 作成日時
 * @param updated_at - 更新日時
 */
export type Entries = typeof entries.$inferSelect;

/**
 * ログイン方式の種類
 * "id_pw" - IDとパスワードを使用する方式
 * "social" - ソーシャルログイン方式（Google、Apple、GitHubなど）
 * "other" - その他のログイン方式（例: ワンタイムパスワード、ハードウェアトークンなど）
 */
export type LoginType = "id_pw" | "social" | "other";

/**
 * ソーシャルログインのプロバイダー
 * "google" - Googleアカウント
 * "apple" - Apple ID
 * "github" - GitHubアカウント
 * "twitter" - Twitterアカウント
 * "facebook" - Facebookアカウント
 * "line" - LINEアカウント
 * "microsoft" - Microsoftアカウント
 * "yahoo" - Yahooアカウント
 * */
export type SocialProvider =
	| "google"
	| "apple"
	| "github"
	| "twitter"
	| "facebook"
	| "line"
	| "microsoft"
	| "yahoo";

/**
 * ID/パスワード方式の認証情報
 * loginType が "id_pw" の場合に使用するフィールドをまとめた型
 * loginId と password は両方とも必須で、serviceName と url は任意で使用する想定
 * @param loginType - ログイン方式（"id_pw"）
 * @param loginId - ログインID（例: ユーザー名、メールアドレスなど）
 * @param password - パスワード（暗号化して保存する前の値）
 * */
export interface IdPwCredential {
	loginType: "id_pw";
	loginId: string;
	password: string;
}

/**
 * ソーシャルログイン方式の認証情報
 * loginType が "social" の場合に使用するフィールドをまとめた型
 * provider は必須で、linkedAccount は任意で使用する想定
 * @param loginType - ログイン方式（"social"）
 * @param provider - ソーシャルログインのプロバイダー
 * @param linkedAccount - 紐づいているアカウントのメールアドレスなど（任意）
 */
export interface SocialCredential {
	loginType: "social";
	provider: SocialProvider;
	linkedAccount?: string;
}

/**
 * その他のログイン方式の認証情報
 * loginType が "other" の場合に使用するフィールドをまとめた型
 * description は必須で、その他の情報は任意で使用する想定
 * @param loginType - ログイン方式（"other"）
 * @param description - その他のログイン方式の説明
 */
export interface OtherCredential {
	loginType: "other";
	description: string;
}

export type Credential = IdPwCredential | SocialCredential | OtherCredential;

/**
 * パスワード管理エントリ
 * @param id - エントリID（主キー）
 * @param serviceName - サービス名
 * @param url - サービスURL
 * @param credential - 認証情報
 * @param memo - メモ
 * @param createdAt - 作成日時
 * @param updatedAt - 更新日時
 */
export interface PasswordEntry {
	id: number;
	serviceName: string;
	url?: string;
	credential: Credential;
	memo?: string;
	createdAt: string;
	updatedAt: string;
}
