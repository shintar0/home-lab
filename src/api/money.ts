import type {
	Assets,
	Categories,
	CategoryGroups,
	MoneyRecords,
	MonthlyMemos,
} from "../../types/money";
import { request } from "./client";

export const getAssets = async (params?: {
	start_year?: number;
	start_month?: number;
	end_year?: number;
	end_month?: number;
}): Promise<Assets[]> => {
	return request<Assets[]>("/money/assets", { params });
};

export const getRecords = async (params?: {
	start_year?: number;
	start_month?: number;
	end_year?: number;
	end_month?: number;
}): Promise<MoneyRecords[]> => {
	return request<MoneyRecords[]>("/money/records", { params });
};

export const getCategories = async (): Promise<Categories[]> => {
	return request<Categories[]>("/money/categories");
};

export const getCategoryGroups = async (): Promise<CategoryGroups[]> => {
	return request<CategoryGroups[]>("/money/category-groups");
};

export const getMonthlyMemos = async (params?: {
	start_year?: number;
	start_month?: number;
	end_year?: number;
	end_month?: number;
}): Promise<MonthlyMemos[]> => {
	return request<MonthlyMemos[]>("/money/monthly-memos", { params });
};
