import { Router } from "express";
import settingsRoutes from "./settings.routes.js";

const router = Router();

router.use("/settings", settingsRoutes);

export default router;
