import type { Children, Records } from "../../types/growth";
import { request } from "./client";

export const getChildren = async (): Promise<Children[]> => {
	return request<Children[]>("/growth/children");
};

export const getRecords = async (params?: {
	child_id?: number;
}): Promise<Records[]> => {
	return request<Records[]>("/growth/records", { params });
};
