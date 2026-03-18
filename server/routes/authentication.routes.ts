import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as passkeyController from "../controllers/authentication/passkey.controller.js";

const router: Router = Router();

// パスキー存在確認（認証不要・初回セットアップ判定用）
router.get(
	"/passkey/exists",
	asyncHandler(passkeyController.checkPasskeyExists),
);

// パスキー管理
router.get("/passkey", asyncHandler(passkeyController.listPasskeys));
router.delete("/passkey/:id", asyncHandler(passkeyController.deletePasskey));

// パスキー登録フロー
router.get(
	"/passkey/register/begin",
	asyncHandler(passkeyController.beginRegister),
);
router.post(
	"/passkey/register/finish",
	asyncHandler(passkeyController.finishRegister),
);

// 初回パスキー登録フロー（管理者コード検証付き）
router.post(
	"/passkey/register/begin-initial",
	asyncHandler(passkeyController.beginInitialRegister),
);

// パスキー認証フロー
router.get(
	"/passkey/verify/begin",
	asyncHandler(passkeyController.beginVerify),
);
router.post(
	"/passkey/verify/finish",
	asyncHandler(passkeyController.finishVerify),
);

export default router;
