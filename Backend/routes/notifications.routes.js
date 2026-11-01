import { Router } from "express";
import { listerNotifications, marquerLues } from "../controllers/notifications.controller.js";
import { exigerConnexion } from "../middlewares/acces.js";

const router = Router();

// Le préfixe /api/notifications est ajouté dans server.js
router.get("/", exigerConnexion, listerNotifications);
router.post("/lues", exigerConnexion, marquerLues);

export default router;
