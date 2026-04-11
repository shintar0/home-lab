import type { Request, Response } from "express";
import { z } from "zod";
import {
	karaokeSituationAttachBodySchema,
	karaokeSituationCreateBodySchema,
} from "../../../validations/karaoke/situation.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as karaokeSituationService from "../../services/karaoke/karaokeSituation.service.js";

/** :id と :situationId を両方持つルートパラメータスキーマ */
const idAndSituationIdParamSchema = z.object({
	id: z.coerce.number().int().positive(),
	situationId: z.coerce.number().int().positive(),
});

/** situationId のみのルートパラメータスキーマ */
const situationIdParamSchema = z.object({
	situationId: z.coerce.number().int().positive(),
});

/**
 * GET /api/karaoke/situations - シチュエーション一覧を取得
 * @returns シチュエーションの配列
 */
export const getAllKaraokeSituations = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const result = await karaokeSituationService.getKaraokeSituations(db);
	res.json(result);
};

/**
 * POST /api/karaoke/situations - シチュエーションを新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成されたシチュエーション
 */
export const createKaraokeSituation = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = karaokeSituationCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid situation data");
	}
	const situation = await karaokeSituationService.createKaraokeSituation(
		body.data.name,
		db,
	);
	res.status(201).json(situation);
};

/**
 * DELETE /api/karaoke/situations/:situationId - シチュエーションを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} シチュエーションが見つからない場合
 */
export const deleteKaraokeSituation = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = situationIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid situation ID parameter");
	}
	await karaokeSituationService.deleteKaraokeSituation(
		params.data.situationId,
		db,
	);
	res.status(204).send();
};

/**
 * GET /api/karaoke/:id/situations - 指定曲のシチュエーション一覧を取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @returns シチュエーションの配列
 */
export const getSituationsByKaraokeSongId = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const situations = await karaokeSituationService.getSituationsBySongId(
		params.data.id,
		db,
	);
	res.json(situations);
};

/**
 * POST /api/karaoke/:id/situations - 曲にシチュエーションを付ける
 * @throws {BadRequestError} 無効なIDパラメータまたはリクエストボディの場合
 * @returns 作成された紐付けレコード
 */
export const attachSituationToKaraokeSong = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = karaokeSituationAttachBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid situation data");
	}
	const relation = await karaokeSituationService.attachSituationToSong(
		params.data.id,
		body.data.situation_id,
		db,
	);
	res.status(201).json(relation);
};

/**
 * DELETE /api/karaoke/:id/situations/:situationId - 曲からシチュエーションを外す
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachSituationFromKaraokeSong = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idAndSituationIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await karaokeSituationService.detachSituationFromSong(
		params.data.id,
		params.data.situationId,
		db,
	);
	res.status(204).send();
};
