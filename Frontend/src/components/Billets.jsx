import { useState, useEffect } from "react";
import { Link, useParams } from "react-router";
import { get } from "../api";
import { formatDate } from "../utils/texte";

// Billets d'une commande confirmée, un par voyageur.
// « Télécharger » ouvre l'impression du navigateur : choisir « Enregistrer au format PDF ».
export default function Billets() {
  const { id } = useParams();
  const [commande, setCommande] = useState(null);
  const [erreur, setErreur] = useState("");

  // Le serveur ne renvoie les billets qu'au propriétaire de la commande
  useEffect(() => {
    get(`/commande/${id}/billets`)
      .then((data) => setCommande(data.commande))
      .catch((err) => setErreur(err.message));
  }, [id]);

  if (erreur) return <p className="error info">{erreur}</p>;
  if (!commande) return <p className="info">Chargement...</p>;

  return (
    <div className="etroit">
      <div className="sans-impression">
        <h1 className="page-title">Billets — réservation n°{commande.id}</h1>
        <div className="form-ligne actions">
          <button type="button" className="main" onClick={() => window.print()}>
            Télécharger (PDF)
          </button>
          <Link to="/mes-reservations">Retour à mes réservations</Link>
        </div>
      </div>

      {commande.lignes.map((l) =>
        l.voyageurs.map((v) => (
          <article key={v.id} className="billet">
            <div className="billet-entete">
              <strong>ReactFB Voyages</strong>
              <span>Billet n°{commande.id}-{v.id}</span>
            </div>
            <h2>{l.nom}</h2>
            <dl>
              <dt>Voyageur</dt>
              <dd>
                {v.prenom} {v.nom}
              </dd>
              <dt>Départ</dt>
              <dd>{formatDate(l.date_depart)}</dd>
              <dt>Retour</dt>
              <dd>{formatDate(l.date_retour)}</dd>
              <dt>Réservation</dt>
              <dd>n°{commande.id} — confirmée</dd>
            </dl>
          </article>
        ))
      )}
    </div>
  );
}
