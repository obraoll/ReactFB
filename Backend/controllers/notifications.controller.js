import db from "../db.js";

// GET /api/notifications : les 20 derniers messages du client connecté
export function listerNotifications(req, res) {
  const notifications = db
    .prepare("SELECT * FROM notifications WHERE utilisateur_id = ? ORDER BY id DESC LIMIT 20")
    .all(req.utilisateur.id);
  const nonLues = notifications.filter((n) => n.lu === 0).length;
  res.json({ notifications, nonLues });
}

// POST /api/notifications/lues : marque tous les messages comme lus
export function marquerLues(req, res) {
  db.prepare("UPDATE notifications SET lu = 1 WHERE utilisateur_id = ?").run(req.utilisateur.id);
  res.json({ message: "Notifications lues" });
}
