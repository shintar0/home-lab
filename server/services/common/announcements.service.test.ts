import { describe, expect, it } from "vitest";
import { getAnnouncements } from "./announcements.service.js";

describe("getAnnouncements", () => {
	it("アクティブなアナウンスがない場合は空配列を返す", async () => {
		const result = await getAnnouncements();
		expect(result).toEqual([]);
	});
});
