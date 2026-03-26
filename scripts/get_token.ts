// get_token.ts
// Gmail APIのOAuthリフレッシュトークンを取得するスクリプト
// 実行コマンド: `npx dotenv -e .env.prod -- node --import tsx scripts/get_token.ts`
// 取得したリフレッシュトークンは下記コマンドでfly.ioのsecretsに設定してください。
// `flyctl secrets set GMAIL_REFRESH_TOKEN=<取得したリフレッシュトークン>`

import "dotenv/config";
import readline from "node:readline";
import { OAuth2Client } from "google-auth-library";

const CLIENT_ID = process.env.GMAIL_CLIENT_ID;
const CLIENT_SECRET = process.env.GMAIL_CLIENT_SECRET;

if (!CLIENT_ID || !CLIENT_SECRET) {
	console.error(
		"GMAIL_CLIENT_ID または GMAIL_CLIENT_SECRET が .env.prod にありません。",
	);
	process.exit(1);
}

const auth = new OAuth2Client(
	CLIENT_ID,
	CLIENT_SECRET,
	"urn:ietf:wg:oauth:2.0:oob",
);

// 認可URLを表示
const url = auth.generateAuthUrl({
	access_type: "offline",
	scope: ["https://www.googleapis.com/auth/gmail.readonly"],
});
console.log("以下のURLをブラウザで開いてください:\n", url);

// 表示されたコードを入力
const rl = readline.createInterface({ input: process.stdin });
rl.question("\n認証コードを入力: ", async (code) => {
	const { tokens } = await auth.getToken(code);
	console.log("\nRefresh Token:", tokens.refresh_token);
	rl.close();
});
