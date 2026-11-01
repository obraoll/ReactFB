import { useState, useRef, useEffect } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { usePanier } from "../context/PanierContext";
import { post } from "../api";
import { ajouterJours, formatDate, formatPrix } from "../utils/texte";

const LONGUEUR_MAX = 256;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Un champ nom/prénom par personne indiquée dans le panier : { idSejour: [{ nom, prenom }, ...] }
function voyageursVides(lignes) {
  const resultat = {};
  for (const l of lignes) {
    resultat[l.id] = Array.from({ length: l.personnes }, () => ({ nom: "", prenom: "" }));
  }
  return resultat;
}

// Étape 2 du tunnel : identité des voyageurs et mode de réception des billets
export default function Commande() {
  const { utilisateur } = useAuth();
  const { lignes, total, panierValide } = usePanier();
  const navigate = useNavigate();

  const [voyageurs, setVoyageurs] = useState(() => voyageursVides(lignes));
  const [mode, setMode] = useState("");
  const [email, setEmail] = useState(utilisateur.email);
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const premierChampRef = useRef(null);

  // Focus sur le premier voyageur à l'ouverture
  useEffect(() => {
    premierChampRef.current?.focus();
  }, []);

  // Panier vide ou incohérent : retour au panier
  if (!panierValide) {
    return <Navigate to="/panier" replace />;
  }

  const changerVoyageur = (idSejour, index, champ, valeur) => {
    setVoyageurs({
      ...voyageurs,
      [idSejour]: voyageurs[idSejour].map((v, i) => (i === index ? { ...v, [champ]: valeur } : v)),
    });
  };

  // Validation front avant envoi (le serveur revérifie tout)
  const verifier = () => {
    for (const l of lignes) {
      const liste = voyageurs[l.id] ?? [];
      if (liste.length !== l.personnes) {
        return `« ${l.nom} » : le nombre de voyageurs ne correspond pas au panier.`;
      }
      if (liste.some((v) => !v.nom.trim() || !v.prenom.trim())) {
        return "Renseignez le nom et le prénom de chaque voyageur.";
      }
    }
    if (!mode) return "Choisissez un mode de réception des billets.";
    if (mode === "email" && !emailRegex.test(email.trim())) return "Email de réception invalide.";
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const probleme = verifier();
    setErreur(probleme);
    if (probleme) return;

    setEnvoi(true);
    try {
      const { commande } = await post("/commande/voyageurs", {
        modeReception: mode,
        emailReception: email.trim(),
        lignes: lignes.map((l) => ({
          sejourId: l.id,
          dateDepart: l.dateDepart,
          personnes: l.personnes,
          voyageurs: voyageurs[l.id],
        })),
      });
      // Étape suivante : le paiement (le panier est gardé tant que le paiement n'a pas réussi)
      navigate(`/paiement/${commande.id}`, { replace: true });
    } catch (err) {
      setErreur(err.message);
      setEnvoi(false);
    }
  };

  return (
    <div className="etroit">
      <h1 className="page-title">Voyageurs</h1>
      <p className="etapes">Panier → <strong>Voyageurs</strong> → Paiement</p>

      <form onSubmit={handleSubmit}>
        {lignes.map((l) => (
          <fieldset key={l.id} className="bloc">
            <legend>
              {l.emoji} {l.nom}
            </legend>
            <p className="info-ligne">
              Du {formatDate(l.dateDepart)} au {formatDate(ajouterJours(l.dateDepart, l.duree))} ·{" "}
              {l.personnes} personne(s) · {formatPrix(l.prix * l.personnes)}
            </p>

            {voyageurs[l.id].map((v, index) => (
                <div key={index} className="form-ligne">
                  <input
                    ref={l.id === lignes[0].id && index === 0 ? premierChampRef : null}
                    placeholder={`Nom du voyageur ${index + 1}`}
                    maxLength={LONGUEUR_MAX}
                    value={v.nom}
                    onChange={(e) => changerVoyageur(l.id, index, "nom", e.target.value)}
                  />
                  <input
                    placeholder="Prénom"
                    maxLength={LONGUEUR_MAX}
                    value={v.prenom}
                    onChange={(e) => changerVoyageur(l.id, index, "prenom", e.target.value)}
                  />
                </div>
            ))}
          </fieldset>
        ))}

        <fieldset className="bloc">
          <legend>Réception des billets</legend>
          <label className="choix">
            <input
              type="radio"
              name="mode"
              value="email"
              checked={mode === "email"}
              onChange={(e) => setMode(e.target.value)}
            />
            Par email
          </label>
          {mode === "email" && (
            <input
              type="email"
              placeholder="Email de réception"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
          <label className="choix">
            <input
              type="radio"
              name="mode"
              value="pdf"
              checked={mode === "pdf"}
              onChange={(e) => setMode(e.target.value)}
            />
            Téléchargement direct (PDF)
          </label>
        </fieldset>

        {erreur && <p className="error">{erreur}</p>}

        <div className="panier-total">
          <strong>Total : {formatPrix(total)}</strong>
          <div className="form-ligne">
            <Link to="/panier">Modifier le panier</Link>
            <button className="main" type="submit" disabled={envoi}>
              {envoi ? "Validation..." : "Valider et payer"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
