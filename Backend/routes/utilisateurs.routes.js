import { Router } from "express";
import { listerUtilisateurs, changerRole } from "../controllers/utilisateurs.controller.js";
import { exigerRole } from "../middlewares/acces.js";

const router = Router();

// Le préfixe /api/utilisateurs est ajouté dans server.js : réservé au vendeur
router.get("/", exigerRole("admin"), listerUtilisateurs);
router.put("/:id/role", exigerRole("admin"), changerRole);

export default router;
