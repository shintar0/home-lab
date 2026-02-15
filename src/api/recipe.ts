import type {
	Histories,
	Menus,
	RandomRecommendation,
	Stores,
} from "../../types/recipe";
import { request } from "./client";

export const getRecommendation = async (): Promise<RandomRecommendation> => {
	return request<RandomRecommendation>("/recipe/recommendation");
};

export const getMenus = async (): Promise<Menus[]> => {
	return request<Menus[]>("/recipe/menus");
};

export const createMenu = async (
	data: Omit<Menus, "id" | "created_at" | "updated_at">,
): Promise<Menus> => {
	return request<Menus>("/recipe/menus", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

export const getStores = async (): Promise<Stores[]> => {
	return request<Stores[]>("/recipe/stores");
};

export const createStore = async (
	data: Omit<Stores, "id" | "created_at" | "updated_at">,
): Promise<Stores> => {
	return request<Stores>("/recipe/stores", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

export const getHistories = async (params?: {
	start_date?: string;
	end_date?: string;
}): Promise<Histories[]> => {
	return request<Histories[]>("/recipe/histories", { params });
};

export const createHistory = async (
	data: Omit<Histories, "id" | "created_at" | "updated_at">,
): Promise<Histories> => {
	return request<Histories>("/recipe/histories", {
		method: "POST",
		body: JSON.stringify(data),
	});
};
