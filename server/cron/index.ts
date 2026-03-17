import { registerDailyCron } from "./daily.js";
import { registerMinutelyCron } from "./minutely.js";

export function registerCrons() {
	registerMinutelyCron();
	registerDailyCron();
}
