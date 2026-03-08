import winston from "winston";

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

// Winstonロガーの作成（コンソール出力のみ。Portainerで確認する）
const logger = winston.createLogger({
	level,
	transports: [
		new winston.transports.Console({
			format: consoleFormat,
		}),
	],
});

export default logger;
