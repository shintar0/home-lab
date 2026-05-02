import type { gmail_v1 } from "@googleapis/gmail";

// @googleapis/gmail は起動時ロードで27MB以上のRSSを消費するため、初回使用時に遅延ロードする
// Promise自体をキャッシュすることで、並列呼び出し時でも初期化処理を1度だけ実行する
let _gmailClientPromise: Promise<gmail_v1.Gmail> | null = null;

function getGmailClient(): Promise<gmail_v1.Gmail> {
	if (!_gmailClientPromise) {
		_gmailClientPromise = (async () => {
			const [{ gmail }, { OAuth2Client }] = await Promise.all([
				import("@googleapis/gmail"),
				import("google-auth-library"),
			]);
			const auth = new OAuth2Client(
				process.env.GMAIL_CLIENT_ID,
				process.env.GMAIL_CLIENT_SECRET,
				"urn:ietf:wg:oauth:2.0:oob",
			);
			auth.setCredentials({ refresh_token: process.env.GMAIL_REFRESH_TOKEN });
			return gmail({ version: "v1", auth });
		})();
	}
	return _gmailClientPromise;
}

/**
 * Gmail API を使用して未読メッセージのリストを取得する
 * @returns 未読メッセージの配列（最大20件）
 */
export async function fetchUnreadMessages() {
	const gmailClient = await getGmailClient();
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
	const gmailClient = await getGmailClient();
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
