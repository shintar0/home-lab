import type {
	GameWithScores,
	MatchDetail,
	MatchWithPlayers,
	Players,
} from "../../types/mahjong.js";
import { request } from "./client.js";

export const getPlayers = (): Promise<Players[]> => request("/mahjong/players");

export const createPlayer = (
	data: Omit<Players, "id" | "created_at" | "updated_at">,
): Promise<Players> =>
	request("/mahjong/players", {
		method: "POST",
		body: JSON.stringify(data),
	});

export const updatePlayer = (
	id: number,
	data: Omit<Players, "id" | "created_at" | "updated_at">,
): Promise<Players> =>
	request(`/mahjong/players/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});

export const deletePlayer = (id: number): Promise<void> =>
	request(`/mahjong/players/${id}`, { method: "DELETE" });

export const getMatches = (): Promise<MatchWithPlayers[]> =>
	request("/mahjong/matches");

export const getMatchById = (id: number): Promise<MatchDetail> =>
	request(`/mahjong/matches/${id}`);

export const createMatch = (data: {
	played_at: string;
	name?: string | null;
	location?: string | null;
	match_type: number;
	game_fee: number;
	fly_threshold: number;
	rate: number;
	chip_rate: number;
	uma_type: string;
	bottom_uma: number;
	player_ids: number[];
	chips?: number[];
}): Promise<{ id: number }> =>
	request("/mahjong/matches", {
		method: "POST",
		body: JSON.stringify(data),
	});

export const updateMatch = (
	id: number,
	data: {
		played_at: string;
		name?: string | null;
		location?: string | null;
		match_type: number;
		game_fee: number;
		fly_threshold: number;
		rate: number;
		chip_rate: number;
		uma_type: string;
		bottom_uma: number;
		player_ids: number[];
		chips?: number[];
	},
): Promise<{ id: number }> =>
	request(`/mahjong/matches/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});

export const deleteMatch = (id: number): Promise<void> =>
	request(`/mahjong/matches/${id}`, { method: "DELETE" });

export const createGame = (data: {
	match_id: number;
	scores: { player_id: number; score: number }[];
}): Promise<GameWithScores> =>
	request("/mahjong/games", {
		method: "POST",
		body: JSON.stringify(data),
	});

export const updateGame = (
	id: number,
	data: {
		scores: { player_id: number; score: number }[];
	},
): Promise<GameWithScores> =>
	request(`/mahjong/games/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});

export const deleteGame = (id: number): Promise<void> =>
	request(`/mahjong/games/${id}`, { method: "DELETE" });
