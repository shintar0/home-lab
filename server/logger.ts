import winston from "winston";

const logDir = "logs";

// ログレベルの設定
const level =
	process.env.LOG_LEVEL ||
	(process.env.NODE_ENV === "production" ? "info" : "debug");

// カスタムフォーマット
const consoleFormat = winston.format.combine(
	winston.format.colorize(),
	winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
	winston.format.printf(({ timestamp, level, message, ...meta }) => {
		const metaStr = Object.keys(meta).length
			? JSON.stringify(meta, null, 2)
			: "";
		return `[${timestamp}] ${level}: ${message} ${metaStr}`;
	}),
);

const fileFormat = winston.format.combine(
	winston.format.timestamp(),
	winston.format.errors({ stack: true }),
	winston.format.json(),
);

// Winstonロガーの作成
const logger = winston.createLogger({
	level,
	transports: [
		// コンソール出力（Portainerで確認可能）
		new winston.transports.Console({
			format: consoleFormat,
		}),
		// エラーログファイル
		new winston.transports.File({
			filename: `${logDir}/error.log`,
			level: "error",
			format: fileFormat,
			maxsize: 5242880, // 5MB
			maxFiles: 5,
		}),
		// 統合ログファイル
		new winston.transports.File({
			filename: `${logDir}/combined.log`,
			format: fileFormat,
			maxsize: 5242880, // 5MB
			maxFiles: 5,
		}),
	],
});

// 開発環境では追加の詳細情報を出力
if (process.env.NODE_ENV !== "production") {
	logger.debug("Logger initialized", {
		level,
		logDir,
		nodeEnv: process.env.NODE_ENV,
	});
}

export default logger;
