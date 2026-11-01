import { formatDate, formatPrix } from "../utils/texte";

// Détail d'une commande : séjours, dates, voyageurs et montant
export default function RecapCommande({ commande }) {
  return (
    <div className="recap">
      {commande.lignes.map((l) => (
        <div key={l.id} className="recap-ligne">
          <div>
            <strong>{l.nom}</strong>
            <small>
              Du {formatDate(l.date_depart)} au {formatDate(l.date_retour)} · {l.personnes} pers.
            </small>
            <small>{l.voyageurs.map((v) => `${v.prenom} ${v.nom}`).join(", ")}</small>
          </div>
          <span>{formatPrix(l.prix * l.personnes)}</span>
        </div>
      ))}
      <div className="recap-ligne recap-total">
        <strong>Montant total</strong>
        <strong>{formatPrix(commande.montant)}</strong>
      </div>
    </div>
  );
}
