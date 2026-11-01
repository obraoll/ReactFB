import { useState, useEffect, useMemo } from "react";
import { get, put } from "../../api";
import { useAuth } from "../../context/AuthContext";

// Gestion des comptes et des rôles (client / vendeur)
export default function AdminUtilisateurs() {
  const { utilisateur: moi } = useAuth();
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    get("/utilisateurs")
      .then((data) => setUtilisateurs(data.utilisateurs))
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false));
  }, []);

  // Valeur dérivée : recalculée seulement quand la liste change
  const nombreAdmins = useMemo(
    () => utilisateurs.filter((u) => u.role === "admin").length,
    [utilisateurs]
  );

  const changerRole = async (u, role) => {
    const libelle = role === "admin" ? "vendeur" : "client";
    if (!window.confirm(`Passer ${u.nom} en ${libelle} ?`)) return;
    try {
      const { utilisateur } = await put(`/utilisateurs/${u.id}/role`, { role });
      setUtilisateurs((prev) => prev.map((x) => (x.id === utilisateur.id ? utilisateur : x)));
      setErreur("");
    } catch (err) {
      setErreur(err.message);
    }
  };

  return (
    <section>
      <h1 className="page-title">Utilisateurs</h1>
      <h2>
        {utilisateurs.length} utilisateur(s) dont {nombreAdmins} vendeur(s)
      </h2>
      {chargement && <p className="info">Chargement...</p>}
      {erreur && <p className="error info">{erreur}</p>}

      <table className="admin-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Nom</th>
            <th>Email</th>
            <th>Rôle</th>
            <th>Inscrit le</th>
          </tr>
        </thead>
        <tbody>
          {utilisateurs.map((u) => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.nom}</td>
              <td>{u.email}</td>
              <td>
                {/* On ne peut pas changer son propre rôle (le serveur le refuse aussi) */}
                <select
                  value={u.role}
                  disabled={u.id === moi.id}
                  onChange={(e) => changerRole(u, e.target.value)}
                  aria-label={`Rôle de ${u.nom}`}
                >
                  <option value="client">Client</option>
                  <option value="admin">Vendeur</option>
                </select>
              </td>
              {/* SQLite stocke la date en UTC : on ajoute "Z" pour l'afficher à l'heure locale */}
              <td>{new Date(u.cree_le.replace(" ", "T") + "Z").toLocaleDateString("fr-FR")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
