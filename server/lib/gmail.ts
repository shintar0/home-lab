import { gmail } from "@googleapis/gmail";
import { OAuth2Client } from "google-auth-library";

// OAuth2 認証情報（環境変数）
const auth = new OAuth2Client(
	process.env.GMAIL_CLIENT_ID,
	process.env.GMAIL_CLIENT_SECRET,
	"urn:ietf:wg:oauth:2.0:oob",
);

// リフレッシュトークンを設定してアクセストークンを自動的に更新する
auth.setCredentials({
	refresh_token: process.env.GMAIL_REFRESH_TOKEN,
});

/**
 * Gmail API クライアント
 */
const gmailClient = gmail({ version: "v1", auth });

/**
 * Gmail API を使用して未読メッセージのリストを取得する
 * @returns 未読メッセージの配列（最大20件）
 */
export async function fetchUnreadMessages() {
	const res = await gmailClient.users.messages.list({
		userId: "me",
		q: "is:unread",
		maxResults: 20,
	});
	return res.data.messages ?? [];
}

/**
 * Gmail API を使用して指定したメッセージIDの詳細を取得する
 * @param messageId メッセージID
 * @returns メッセージの詳細情報（件名、送信者）
 */
export async function fetchMessageDetail(messageId: string) {
	const res = await gmailClient.users.messages.get({
		userId: "me",
		id: messageId,
		format: "metadata",
		metadataHeaders: ["Subject", "From"],
	});
	const headers = res.data.payload?.headers ?? [];
	const subject =
		headers.find((h) => h.name === "Subject")?.value ?? "(no subject)";
	const from = headers.find((h) => h.name === "From")?.value ?? "(unknown)";
	return { id: messageId, subject, from };
}
