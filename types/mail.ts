import {
	mailBlacklist,
	notifiedMails,
	subjectFilters,
} from "../db/schema/mail.js";

/**
 * 通知済みメール（schema: mail, table: notified_mails）
 * @property id - レコードID（主キー）
 * @property message_id - GmailのMessage ID（base64urlエンコード）
 * @property from - 送信元メールアドレス
 * @property subject - メール件名
 * @property notified_at - 通知日時
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type NotifiedMail = typeof notifiedMails.$inferSelect;

/**
 * メール通知ブラックリスト（schema: mail, table: mail_blacklist）
 * @property id - レコードID（主キー）
 * @property email - ブラックリスト登録メールアドレス
 * @property memo - メモ（任意）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type MailBlacklist = typeof mailBlacklist.$inferSelect;

/**
 * 件名フィルター（schema: mail, table: subject_filters）
 * @property id - レコードID（主キー）
 * @property keyword - ブロックするキーワード（件名に含まれるかで判定）
 * @property memo - メモ（任意）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type SubjectFilter = typeof subjectFilters.$inferSelect;
