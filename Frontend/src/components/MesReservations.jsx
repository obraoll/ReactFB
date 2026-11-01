import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router";
import { get, post } from "../api";
import { formatDateHeure, formatPrix } from "../utils/texte";
import { STATUT_BILLETS, STATUT_COMMANDE, STATUT_PAIEMENT, tonStatut } from "../utils/statuts";
import Statut from "./Statut";

// Une réservation du client, avec ses actions (payer, billets, renvoi)
function Reservation({ commande, onMiseAJour }) {
  const [email, setEmail] = useState(commande.email_reception ?? "");
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const confirmee = commande.statut === "confirmee";
  const aPayer = commande.statut === "en_attente" && commande.statut_paiement !== "payee";
  const dernierEnvoi = commande.envois[0];

  const renvoyer = async () => {
    setEnvoi(true);
    setMessage("");
    try {
      const data = await post(`/commande/${commande.id}/billets/renvoyer`, { email });
      setMessage(data.message);
      onMiseAJour(data.commande);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <li className="bloc">
      <div className="reservation-entete">
        <strong>Réservation n°{commande.id}</strong>
        <small>{formatDateHeure(commande.cree_le)}</small>
      </div>

      <p className="info-ligne">
        {commande.lignes.map((l) => l.nom).join(", ")} · {commande.nombre_voyageurs} voyageur(s) ·{" "}
        {formatPrix(commande.montant)}
      </p>

      <div className="statuts">
        <Statut libelle="Réservation" valeur={commande.statut} textes={STATUT_COMMANDE} />
        <Statut libelle="Paiement" valeur={commande.statut_paiement} textes={STATUT_PAIEMENT} />
        <Statut libelle="Billets" valeur={commande.statut_billets} textes={STATUT_BILLETS} />
      </div>

      {dernierEnvoi && (
        <p className={`info-ligne ${tonStatut(dernierEnvoi.statut) === "ko" ? "error" : ""}`}>
          {dernierEnvoi.message} ({formatDateHeure(dernierEnvoi.cree_le)})
        </p>
      )}

      <div className="form-ligne actions">
        {aPayer && (
          <Link className="bouton main" to={`/paiement/${commande.id}`}>
            Payer avant le {formatDateHeure(commande.expire_le)}
          </Link>
        )}
        {confirmee && (
          <Link className="bouton secondary" to={`/billets/${commande.id}`}>
            Télécharger les billets (PDF)
          </Link>
        )}
      </div>

      {confirmee && commande.mode_reception === "email" && (
        <div className="form-ligne actions">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Email de réception"
          />
          <button type="button" className="secondary" onClick={renvoyer} disabled={envoi}>
            {envoi ? "Envoi..." : "Renvoyer les billets"}
          </button>
        </div>
      )}
      {message && <p className="info-ligne">{message}</p>}
    </li>
  );
}

// Espace personnel du client : notifications et suivi des réservations
export default function MesReservations() {
  const [commandes, setCommandes] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    Promise.all([get("/commandes/mes"), get("/notifications")])
      .then(([dataCommandes, dataNotifs]) => {
        setCommandes(dataCommandes.commandes);
        setNotifications(dataNotifs.notifications);
        // Les messages sont affichés : on les marque comme lus sur le serveur
        if (dataNotifs.nonLues > 0) post("/notifications/lues", {});
      })
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false));
  }, []);

  // Remplace une commande de la liste après un renvoi de billets
  const mettreAJour = useCallback((commande) => {
    setCommandes((prev) => prev.map((c) => (c.id === commande.id ? commande : c)));
  }, []);

  return (
    <div className="etroit">
      <h1 className="page-title">Mes réservations</h1>
      {chargement && <p className="info">Chargement...</p>}
      {erreur && <p className="error info">{erreur}</p>}

      {notifications.length > 0 && (
        <ul className="notifications">
          {notifications.map((n) => (
            <li key={n.id} className={n.lu ? "" : "non-lue"}>
              <small>{formatDateHeure(n.cree_le)}</small> {n.message}
            </li>
          ))}
        </ul>
      )}

      {!chargement && commandes.length === 0 && (
        <p className="info">
          Aucune réservation pour le moment. <Link to="/catalogue">Voir les séjours</Link>
        </p>
      )}

      <ul className="liste">
        {commandes.map((c) => (
          <Reservation key={c.id} commande={c} onMiseAJour={mettreAJour} />
        ))}
      </ul>
    </div>
  );
}
