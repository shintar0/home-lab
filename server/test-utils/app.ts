import express from "express";
import type { Express } from "express";
import apiRoutes from "../routes/index.js";

/**
 * テスト用のExpressアプリを作成
 */
export function createTestApp(): Express {
	const app = express();
	app.use(express.json());
	app.use("/api", apiRoutes);
	return app;
}
