import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import express, { Request, Response } from "express";
import morgan from "morgan";
import { registerCrons } from "./cron/index.js";
import logger from "./logger.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import apiRoutes from "./routes/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// package.json からバージョンを取得
// dev: __dirname = /workspace/server → ../package.json
// prod: __dirname = /app/dist/server → ../../package.json
const pkgPath =
	process.env.NODE_ENV === "production"
		? join(__dirname, "../../package.json")
		: join(__dirname, "../package.json");
const { version } = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
	version: string;
};

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === "production";

// サムネイル画像のbase64を含むリクエストに対応するため制限を緩和
app.use(express.json({ limit: "5mb" }));

// HTTPリクエストログ（Morgan）: メソッド・パス・ステータス・レスポンスタイムのみ
app.use(
	morgan(":method :url :status :response-time ms", {
		skip: (req) => req.path === "/api/health",
		stream: {
			write: (message: string) => logger.info(message.trim()),
		},
	}),
);

// 本番環境では静的ファイルを配信
if (isProduction) {
	const distPath = join(__dirname, "..", "..", "dist-frontend");
	app.use(express.static(distPath));
}

// API Routes
app.use("/api", apiRoutes);

// エラーハンドリングミドルウェア
app.use(errorHandler);

// 本番環境ではSPAのフォールバック（Express 5 では * 単体は無効なため /{*path} を使用）
if (isProduction) {
	app.get("/{*path}", (_: Request, res: Response) => {
		const distPath = join(__dirname, "..", "..", "dist-frontend", "index.html");
		res.sendFile(distPath);
	});
}

app.listen(PORT, () => {
	logger.info(`Backend server running on http://localhost:${PORT}`);
	logger.info(`Environment: ${isProduction ? "production" : "development"}`);
	logger.info(`Version: ${version}`);
	if (process.env.AUTH_BYPASS === "true") {
		logger.warn(
			"AUTH_BYPASS=true: セッション認証を無効化しています。LAN 内専用の構成でのみ使用してください。",
		);
	}
});

// cron
registerCrons();
