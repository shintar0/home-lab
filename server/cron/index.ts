import { registerDailyCron } from "./daily.js";
import { registerMinutelyCron } from "./minutely.js";

/**
 * cronジョブを実行し、完了後に同期GCでメモリを解放するラッパー
 * 256MB制限環境でGCが遅延してメモリが逼迫するのを防ぐ
 */
export async function runWithGC(fn: () => Promise<unknown>): Promise<void> {
	try {
		await fn();
	} finally {
		Bun.gc(true);
	}
}

export function registerCrons() {
	registerMinutelyCron();
	registerDailyCron();
}
