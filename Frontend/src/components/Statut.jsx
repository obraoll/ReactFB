import { tonStatut } from "../utils/statuts";

// Pastille de statut : « Paiement : Payée » en vert, « Billets : Échec d'envoi » en rouge...
export default function Statut({ libelle, valeur, textes }) {
  return (
    <span className={`statut ${tonStatut(valeur)}`}>
      {libelle} : {textes[valeur] ?? valeur}
    </span>
  );
}
