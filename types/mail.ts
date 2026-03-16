import { notifiedMails } from "../db/schema/mail";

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
