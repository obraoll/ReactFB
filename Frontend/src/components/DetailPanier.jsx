import { memo } from "react";
import { ajouterJours, demain, formatDate, formatPrix } from "../utils/texte";

// memo : modifier une ligne ne re-rend que cette ligne
function DetailPanier({ ligne, max, erreur, onModifier, onRetirer }) {
  console.log("[rendu] DetailPanier", ligne.id);

  const maxPersonnes = Math.max(1, Math.min(max, ligne.places));

  // Le nombre saisi est ramené entre 1 et le maximum autorisé
  const changerPersonnes = (valeur) => {
    const n = Math.min(maxPersonnes, Math.max(1, Number(valeur) || 1));
    onModifier(ligne.id, { personnes: n });
  };

  return (
    <li className="panier-ligne">
      <div className="panier-info">
        <span className="panier-nom">
          {ligne.emoji} {ligne.nom}
        </span>
        <small>
          {formatPrix(ligne.prix)} / pers. · {ligne.duree} jours
          {ligne.dateDepart && ` · retour le ${formatDate(ajouterJours(ligne.dateDepart, ligne.duree))}`}
        </small>
        {erreur && <p className="error">{erreur}</p>}
      </div>

      <div className="panier-actions">
        <label>
          Départ
          <input
            type="date"
            min={demain()}
            value={ligne.dateDepart}
            onChange={(e) => onModifier(ligne.id, { dateDepart: e.target.value })}
          />
        </label>
        <label>
          Personnes
          <input
            type="number"
            min="1"
            max={maxPersonnes}
            value={ligne.personnes}
            onChange={(e) => changerPersonnes(e.target.value)}
          />
        </label>
        <strong>{formatPrix(ligne.prix * ligne.personnes)}</strong>
        <button type="button" className="danger" onClick={() => onRetirer(ligne.id)}>
          Retirer
        </button>
      </div>
    </li>
  );
}

export default memo(DetailPanier);
