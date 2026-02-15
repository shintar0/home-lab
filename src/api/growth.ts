import type { Children, Records } from "../../types/growth";
import { request } from "./client";

export const getChildren = async (): Promise<Children[]> => {
	return request<Children[]>("/growth/children");
};

export const createChild = async (
	data: Omit<Children, "id" | "created_at" | "updated_at">,
): Promise<Children> => {
	return request<Children>("/growth/children", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

export const getRecords = async (params?: {
	child_id?: number;
}): Promise<Records[]> => {
	return request<Records[]>("/growth/records", { params });
};

export const createRecord = async (
	data: Omit<Records, "id" | "created_at" | "updated_at">,
): Promise<Records> => {
	return request<Records>("/growth/records", {
		method: "POST",
		body: JSON.stringify(data),
	});
};
