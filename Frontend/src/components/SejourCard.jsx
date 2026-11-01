import { memo } from "react";
import { formatPrix } from "../utils/texte";

// memo : la carte n'est re-rendue que si ses props changent
function SejourCard({ sejour, quantite, max, onAjouter }) {
  console.log("[rendu] SejourCard", sejour.id);

  const complet = sejour.places === 0;
  const maximum = quantite >= max;

  return (
    <article className="product-card">
      <div className="product-visual">{sejour.emoji}</div>
      <div className="product-body">
        <span className="product-cat">
          {sejour.categorie} · {sejour.destination}
        </span>
        <h3>{sejour.nom}</h3>
        <p>{sejour.description}</p>
        <p className="product-meta">
          {sejour.duree} jours · {complet ? "Complet" : `${sejour.places} place(s)`}
        </p>
        <div className="product-footer">
          <span>
            <strong>{formatPrix(sejour.prix)}</strong> <small>/ pers.</small>
          </span>
          <button
            type="button"
            className="main"
            onClick={() => onAjouter(sejour)}
            disabled={complet || maximum}
          >
            {complet ? "Complet" : maximum ? "Maximum atteint" : "Réserver"}
            {quantite > 0 && ` (${quantite})`}
          </button>
        </div>
      </div>
    </article>
  );
}

export default memo(SejourCard);
