import type { RandomRecommendation } from "../../types/recipe";
import { request } from "./client";

export const getRecommendation = async (): Promise<RandomRecommendation> => {
	return request<RandomRecommendation>("/recipe/recommendation");
};
