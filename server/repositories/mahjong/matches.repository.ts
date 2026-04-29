import { eq, inArray } from "drizzle-orm";
import {
	gameScores,
	games,
	matches,
	matchPlayers,
	players,
} from "../../../db/schema/mahjong.js";
import type { Matches } from "../../../types/mahjong.js";

type DbType = typeof import("../../db.js").db;

export type MatchPlayerRow = {
	match_id: number;
	player_id: number;
	player_name: string;
	chip: number;
};

export type MatchGameRow = {
	match_id: number;
	id: number;
};

export type MatchScoreRow = {
	game_id: number;
	player_id: number;
	score: number;
};

export type MatchPlayerWithChip = {
	player_id: number;
	chip: number;
};

export interface MatchesRepository {
	findAll(): Promise<Matches[]>;
	findById(id: number): Promise<Matches | null>;
	findMatchPlayersByMatchIds(matchIds: number[]): Promise<MatchPlayerRow[]>;
	findGamesByMatchIds(matchIds: number[]): Promise<MatchGameRow[]>;
	findScoresByGameIds(gameIds: number[]): Promise<MatchScoreRow[]>;
	findMatchPlayersByMatchId(matchId: number): Promise<MatchPlayerWithChip[]>;
	findPlayersByIds(
		playerIds: number[],
	): Promise<(typeof players.$inferSelect)[]>;
	createWithPlayers(
		matchData: Omit<Matches, "id" | "created_at" | "updated_at">,
		playerIds: number[],
		chips?: number[],
	): Promise<Matches>;
	updateWithPlayers(
		id: number,
		matchData: Omit<Matches, "id" | "created_at" | "updated_at">,
		playerIds: number[],
		chips?: number[],
	): Promise<Matches>;
	deleteWithRelated(id: number): Promise<boolean>;
}

export const createMatchesRepository = (db: DbType): MatchesRepository => ({
	findAll: async () => {
		return await db.select().from(matches).orderBy(matches.played_at);
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(matches)
			.where(eq(matches.id, id))
			.limit(1);
		return result[0] ?? null;
	},

	findMatchPlayersByMatchIds: async (matchIds) => {
		if (matchIds.length === 0) return [];
		return await db
			.select({
				match_id: matchPlayers.match_id,
				player_id: matchPlayers.player_id,
				player_name: players.name,
				chip: matchPlayers.chip,
			})
			.from(matchPlayers)
			.innerJoin(players, eq(matchPlayers.player_id, players.id))
			.where(inArray(matchPlayers.match_id, matchIds));
	},

	findGamesByMatchIds: async (matchIds) => {
		if (matchIds.length === 0) return [];
		return await db
			.select({ match_id: games.match_id, id: games.id })
			.from(games)
			.where(inArray(games.match_id, matchIds));
	},

	findScoresByGameIds: async (gameIds) => {
		if (gameIds.length === 0) return [];
		return await db
			.select({
				game_id: gameScores.game_id,
				player_id: gameScores.player_id,
				score: gameScores.score,
			})
			.from(gameScores)
			.where(inArray(gameScores.game_id, gameIds));
	},

	findMatchPlayersByMatchId: async (matchId) => {
		return await db
			.select({
				player_id: matchPlayers.player_id,
				chip: matchPlayers.chip,
			})
			.from(matchPlayers)
			.where(eq(matchPlayers.match_id, matchId));
	},

	findPlayersByIds: async (playerIds) => {
		if (playerIds.length === 0) return [];
		return await db
			.select()
			.from(players)
			.where(inArray(players.id, playerIds));
	},

	createWithPlayers: async (matchData, playerIds, chips) => {
		return await db.transaction(async (tx) => {
			const matchResult = await tx
				.insert(matches)
				.values(matchData)
				.returning();
			const createdMatch = matchResult[0];

			await tx.insert(matchPlayers).values(
				playerIds.map((player_id, i) => ({
					match_id: createdMatch.id,
					player_id,
					chip: chips?.[i] ?? 0,
				})),
			);

			return createdMatch;
		});
	},

	updateWithPlayers: async (id, matchData, playerIds, chips) => {
		return await db.transaction(async (tx) => {
			const matchResult = await tx
				.update(matches)
				.set({ ...matchData, updated_at: new Date() })
				.where(eq(matches.id, id))
				.returning();
			const updatedMatch = matchResult[0];
			if (!updatedMatch) return null as never;

			await tx.delete(matchPlayers).where(eq(matchPlayers.match_id, id));
			await tx.insert(matchPlayers).values(
				playerIds.map((player_id, i) => ({
					match_id: id,
					player_id,
					chip: chips?.[i] ?? 0,
				})),
			);

			return updatedMatch;
		});
	},

	deleteWithRelated: async (id) => {
		return await db.transaction(async (tx) => {
			const gameRows = await tx
				.select({ id: games.id })
				.from(games)
				.where(eq(games.match_id, id));

			if (gameRows.length > 0) {
				const gameIds = gameRows.map((g) => g.id);
				await tx
					.delete(gameScores)
					.where(inArray(gameScores.game_id, gameIds));
			}
			await tx.delete(games).where(eq(games.match_id, id));
			await tx.delete(matchPlayers).where(eq(matchPlayers.match_id, id));

			const result = await tx
				.delete(matches)
				.where(eq(matches.id, id))
				.returning();
			return result.length > 0;
		});
	},
});
