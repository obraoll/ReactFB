// Libellés affichés pour les statuts envoyés par le serveur

export const STATUT_COMMANDE = {
  en_attente: "En attente du vendeur",
  confirmee: "Confirmée",
  refusee: "Refusée",
  annulee: "Annulée",
};

export const STATUT_PAIEMENT = {
  en_attente: "En attente",
  payee: "Payée",
  echouee: "Échouée",
};

export const STATUT_BILLETS = {
  non_emis: "Non émis",
  emis: "Émis",
  envoye: "Envoyés",
  echec: "Échec d'envoi",
};

// Classe CSS de la pastille selon le statut (vert, rouge ou neutre)
export function tonStatut(statut) {
  if (["confirmee", "payee", "emis", "envoye"].includes(statut)) return "ok";
  if (["refusee", "annulee", "echouee", "echec"].includes(statut)) return "ko";
  return "";
}
