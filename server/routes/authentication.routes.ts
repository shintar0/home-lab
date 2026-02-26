import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as passkeyController from "../controllers/authentication/passkey.controller.js";
import * as pinController from "../controllers/authentication/pin.controller.js";

const router = Router();

// 認証設定ステータス
router.get("/status", asyncHandler(pinController.getAuthenticationStatus));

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

// パスキー認証フロー
router.get(
	"/passkey/verify/begin",
	asyncHandler(passkeyController.beginVerify),
);
router.post(
	"/passkey/verify/finish",
	asyncHandler(passkeyController.finishVerify),
);

// PIN 管理
router.post("/pin/setup", asyncHandler(pinController.setupPin));
router.post("/pin/verify", asyncHandler(pinController.verifyPin));

export default router;
