import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";
import { get, post } from "../../api";
import { formatDateHeure } from "../../utils/texte";
import { STATUT_BILLETS, STATUT_COMMANDE, STATUT_PAIEMENT } from "../../utils/statuts";
import Statut from "../Statut";
import RecapCommande from "../RecapCommande";

// Une commande sur le dashboard vendeur, avec ses actions
function CommandeVendeur({ commande, onAction }) {
  const enAttente = commande.statut === "en_attente";
  const payee = commande.statut_paiement === "payee";
  const confirmee = commande.statut === "confirmee";

  return (
    <li className={`bloc ${enAttente && !payee ? "non-traitable" : ""}`}>
      <div className="reservation-entete">
        <strong>
          Commande n°{commande.id} — {commande.client_nom}
        </strong>
        <small>{formatDateHeure(commande.cree_le)}</small>
      </div>

      <RecapCommande commande={commande} />

      <div className="statuts">
        <Statut libelle="Réservation" valeur={commande.statut} textes={STATUT_COMMANDE} />
        <Statut libelle="Paiement" valeur={commande.statut_paiement} textes={STATUT_PAIEMENT} />
        <Statut libelle="Billets" valeur={commande.statut_billets} textes={STATUT_BILLETS} />
      </div>

      {enAttente && !payee && (
        <p className="info-ligne">
          Non traitable tant que le paiement n'est pas validé. Annulation automatique le{" "}
          {formatDateHeure(commande.expire_le)}.
        </p>
      )}

      <p className="info-ligne">
        Contact client : <a href={`mailto:${commande.client_email}`}>{commande.client_email}</a> ·
        Réception : {commande.mode_reception === "email" ? `email (${commande.email_reception})` : "PDF"}
      </p>

      <div className="form-ligne actions">
        {enAttente && (
          <>
            <button
              type="button"
              className="main"
              disabled={!payee}
              title={payee ? "" : "Paiement non validé"}
              onClick={() => onAction(commande, "confirmer")}
            >
              Confirmer la réservation
            </button>
            <button type="button" className="danger" onClick={() => onAction(commande, "refuser")}>
              Refuser
            </button>
          </>
        )}
        {confirmee && (
          <button
            type="button"
            className="secondary"
            onClick={() => onAction(commande, "renvoyer")}
          >
            Renvoyer les billets
          </button>
        )}
      </div>

      {(commande.envois.length > 0 || commande.paiements.length > 0) && (
        <details>
          <summary>Journal ({commande.paiements.length} paiement(s), {commande.envois.length} envoi(s))</summary>
          <ul className="journal">
            {commande.paiements.map((p) => (
              <li key={`p${p.id}`}>
                {formatDateHeure(p.cree_le)} — Paiement {p.statut === "reussi" ? "réussi" : `échoué : ${p.motif}`}
              </li>
            ))}
            {commande.envois.map((e) => (
              <li key={`e${e.id}`}>
                {formatDateHeure(e.cree_le)} — {e.message} ({e.declenche_par})
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

// Dashboard vendeur : commandes reçues, filtre par statut de paiement, confirmation et billets
export default function AdminCommandes() {
  const [params, setParams] = useSearchParams();
  const filtre = params.get("statut_paiement") ?? "";

  const [commandes, setCommandes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  const charger = useCallback(async () => {
    try {
      const data = await get(`/commandes${filtre ? `?statut_paiement=${filtre}` : ""}`);
      setCommandes(data.commandes);
      setErreur("");
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  }, [filtre]);

  // Recharge au changement de filtre, puis toutes les 15 s pour voir arriver les nouvelles commandes
  useEffect(() => {
    charger();
    const id = setInterval(charger, 15000);
    return () => clearInterval(id);
  }, [charger]);

  // Confirmer, refuser ou renvoyer les billets ; le message du serveur est affiché
  const agir = async (commande, action) => {
    if (action === "refuser" && !window.confirm(`Refuser la commande n°${commande.id} ?`)) return;
    setMessage("");
    setErreur("");
    try {
      // Adresses des cartes Trello : POST /commande/confirmer, /commande/refuser,
      // POST /commande/:id/billets/renvoyer
      const data =
        action === "renvoyer"
          ? await post(`/commande/${commande.id}/billets/renvoyer`, {})
          : await post(`/commande/${action}`, { commandeId: commande.id });
      setMessage(data.message ?? `Commande n°${commande.id} : ${STATUT_COMMANDE[data.commande.statut]}.`);
      await charger();
    } catch (err) {
      setErreur(err.message);
    }
  };

  // Notification vendeur : commandes payées qui attendent une confirmation
  const aTraiter = useMemo(
    () => commandes.filter((c) => c.statut === "en_attente" && c.statut_paiement === "payee").length,
    [commandes]
  );

  return (
    <section>
      <h1 className="page-title">Commandes</h1>

      {aTraiter > 0 && (
        <p className="alerte">{aTraiter} commande(s) payée(s) en attente de votre confirmation.</p>
      )}

      <div className="form-ligne filtres">
        <label>
          Statut du paiement
          <select
            value={filtre}
            onChange={(e) => setParams(e.target.value ? { statut_paiement: e.target.value } : {})}
          >
            <option value="">Tous</option>
            <option value="payee">Payée</option>
            <option value="en_attente">En attente</option>
            <option value="echouee">Échouée</option>
          </select>
        </label>
      </div>

      {chargement && <p className="info">Chargement...</p>}
      {erreur && <p className="error info">{erreur}</p>}
      {message && <p className="success info">{message}</p>}
      {!chargement && commandes.length === 0 && <p className="info">Aucune commande.</p>}

      <ul className="liste">
        {commandes.map((c) => (
          <CommandeVendeur key={c.id} commande={c} onAction={agir} />
        ))}
      </ul>
    </section>
  );
}
