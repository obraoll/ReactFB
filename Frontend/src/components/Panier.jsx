import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { usePanier } from "../context/PanierContext";
import { formatPrix } from "../utils/texte";
import DetailPanier from "./DetailPanier";

export default function Panier() {
  const { lignes, total, erreurs, panierValide, erreurAction, modifier, retirer, vider, actualiser, QUANTITE_MAX } =
    usePanier();
  const navigate = useNavigate();
  console.log("[rendu] Panier");

  // Vérifie la disponibilité réelle : prix et places à jour depuis le serveur
  useEffect(() => {
    actualiser();
  }, [actualiser]);

  const handleVider = () => {
    if (window.confirm("Vider le panier ?")) {
      vider();
    }
  };

  if (lignes.length === 0) {
    return (
      <div>
        <h1 className="page-title">Panier</h1>
        <p className="info">Votre panier est vide.</p>
        <Link to="/catalogue">Voir les séjours</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">Panier</h1>
      {/* Modification refusée par le serveur (date invalide, places insuffisantes...) */}
      {erreurAction && <p className="error info">{erreurAction}</p>}

      <ul className="panier">
        {lignes.map((l) => (
          <DetailPanier
            key={l.id}
            ligne={l}
            max={QUANTITE_MAX}
            erreur={erreurs[l.id]}
            onModifier={modifier}
            onRetirer={retirer}
          />
        ))}
      </ul>

      <div className="panier-total">
        <strong>Total : {formatPrix(total)}</strong>
        <div className="form-ligne">
          <button type="button" className="secondary" onClick={handleVider}>
            Vider le panier
          </button>
          <button
            type="button"
            className="main"
            disabled={!panierValide}
            onClick={() => navigate("/commande")}
          >
            Passer commande
          </button>
        </div>
      </div>
      {!panierValide && (
        <p className="info">Corrigez les lignes signalées pour passer commande.</p>
      )}
    </div>
  );
}
