import type { GolfSummary } from "../../types/golf";
import { request } from "./client";

export const getSummary = async (params?: {
	start_date?: string;
	end_date?: string;
}): Promise<GolfSummary> => {
	return request<GolfSummary>("/golf/summary", { params });
};
