import { useState, useEffect, useRef } from "react";
import { Link, useParams } from "react-router";
import { usePanier } from "../context/PanierContext";
import { get, post } from "../api";
import { formatDateHeure } from "../utils/texte";
import RecapCommande from "./RecapCommande";

const VIDE = { titulaire: "", numero: "", expiration: "", cvc: "" };

// Étape 3 du tunnel : paiement SIMULÉ (aucun vrai prestataire, aucune carte enregistrée)
export default function Paiement() {
  const { id } = useParams();
  const { actualiser } = usePanier();

  const [commande, setCommande] = useState(null);
  const [erreurChargement, setErreurChargement] = useState("");
  const [carte, setCarte] = useState(VIDE);
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const titulaireRef = useRef(null);

  // Charge la commande à payer (le serveur vérifie qu'elle appartient au client)
  useEffect(() => {
    get(`/commande/${id}`)
      .then((data) => setCommande(data.commande))
      .catch((err) => setErreurChargement(err.message));
  }, [id]);

  // Focus sur le premier champ dès que le formulaire apparaît
  useEffect(() => {
    titulaireRef.current?.focus();
  }, [commande]);

  const handleChange = (e) => setCarte({ ...carte, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErreur("");
    setEnvoi(true);
    try {
      const data = await post("/commande/paiement", { commandeId: id, ...carte });
      setCommande(data.commande);
      // Paiement réussi : le serveur a vidé le panier, on relit le panier (désormais vide)
      actualiser();
    } catch (err) {
      // Échec : on affiche le motif, le panier et la commande sont conservés pour réessayer
      setErreur(err.message);
    } finally {
      // Les données de carte ne sont jamais gardées, même dans le navigateur
      setCarte(VIDE);
      setEnvoi(false);
    }
  };

  if (erreurChargement) return <p className="error info">{erreurChargement}</p>;
  if (!commande) return <p className="info">Chargement...</p>;

  const payee = commande.statut_paiement === "payee";
  const payable = commande.statut === "en_attente" && !payee;

  return (
    <div className="etroit">
      <h1 className="page-title">Paiement</h1>
      <p className="etapes">Panier → Voyageurs → <strong>Paiement</strong></p>

      <RecapCommande commande={commande} />

      {payee && (
        <div className="bloc">
          <p className="success">
            Paiement accepté. Votre réservation n°{commande.id} est transmise au vendeur pour
            confirmation. Vos billets seront émis dès sa validation.
          </p>
          <Link to="/mes-reservations">Suivre mes réservations</Link>
        </div>
      )}

      {!payee && !payable && (
        <div className="bloc">
          <p className="error">Cette réservation ne peut plus être payée.</p>
          <Link to="/mes-reservations">Voir mes réservations</Link>
        </div>
      )}

      {payable && (
        <form className="bloc" onSubmit={handleSubmit}>
          <h2>Carte bancaire</h2>
          <p className="info-ligne">
            À payer avant le {formatDateHeure(commande.expire_le)}, sinon la réservation est annulée.
          </p>

          <input
            ref={titulaireRef}
            name="titulaire"
            placeholder="Titulaire de la carte"
            value={carte.titulaire}
            onChange={handleChange}
            autoComplete="off"
          />
          <input
            name="numero"
            placeholder="Numéro de carte (16 chiffres)"
            inputMode="numeric"
            maxLength={19}
            value={carte.numero}
            onChange={handleChange}
            autoComplete="off"
          />
          <div className="form-ligne">
            <input
              name="expiration"
              placeholder="MM/AA"
              maxLength={5}
              value={carte.expiration}
              onChange={handleChange}
              autoComplete="off"
            />
            <input
              name="cvc"
              placeholder="CVC"
              inputMode="numeric"
              maxLength={3}
              value={carte.cvc}
              onChange={handleChange}
              autoComplete="off"
            />
          </div>

          {erreur && (
            <p className="error">
              Paiement refusé : {erreur} Vous pouvez réessayer, votre panier est conservé.
            </p>
          )}

          <button className="main" type="submit" disabled={envoi}>
            {envoi ? "Paiement en cours..." : "Payer"}
          </button>

          <p className="aide">
            Paiement simulé (mode test). Carte acceptée : 4242 4242 4242 4242. Carte refusée :
            4000 0000 0000 0002. Délai dépassé : 4000 0000 0000 0119. Aucune donnée de carte
            n'est enregistrée.
          </p>
        </form>
      )}
    </div>
  );
}
