import { useState, useEffect, useCallback } from "react";
import { get, post, put, del } from "../../api";
import { formatPrix } from "../../utils/texte";
import FormSejour from "./FormSejour";

export default function AdminSejours() {
  const [sejours, setSejours] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  // Séjour en cours de modification (null = formulaire d'ajout)
  const [enEdition, setEnEdition] = useState(null);

  // Recharge la liste depuis la base (après chaque ajout, modification, suppression)
  const charger = useCallback(async () => {
    try {
      const data = await get("/sejours");
      setSejours(data.sejours);
      setErreur("");
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  // Appelée par FormSejour : une erreur lancée ici s'affiche dans le formulaire
  const enregistrer = async (form) => {
    if (enEdition) {
      await put(`/sejours/${enEdition.id}`, form);
    } else {
      await post("/sejours", form);
    }
    setEnEdition(null);
    await charger();
  };

  const supprimer = async (sejour) => {
    if (!window.confirm(`Supprimer « ${sejour.nom} » ?`)) return;
    try {
      await del(`/sejours/${sejour.id}`);
      if (enEdition?.id === sejour.id) setEnEdition(null);
      await charger();
    } catch (err) {
      setErreur(err.message);
    }
  };

  return (
    <>
    <h1 className="page-title">Séjours</h1>
    <div className="admin-grille">
      <FormSejour
        key={enEdition ? enEdition.id : "nouveau"}
        sejour={enEdition}
        onEnregistrer={enregistrer}
        onAnnuler={() => setEnEdition(null)}
      />

      <section>
        <h2>{sejours.length} séjour(s)</h2>
        {chargement && <p className="info">Chargement...</p>}
        {erreur && <p className="error info">{erreur}</p>}

        <table className="admin-table">
          <thead>
            <tr>
              <th></th>
              <th>Nom</th>
              <th>Destination</th>
              <th>Durée</th>
              <th>Places</th>
              <th>Prix / pers.</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sejours.map((p) => (
              <tr key={p.id} className={enEdition?.id === p.id ? "selection" : ""}>
                <td>{p.emoji}</td>
                <td>{p.nom}</td>
                <td>{p.destination}</td>
                <td>{p.duree} j</td>
                <td>{p.places}</td>
                <td>{formatPrix(p.prix)}</td>
                <td className="admin-actions">
                  <button type="button" className="secondary" onClick={() => setEnEdition(p)}>
                    Modifier
                  </button>
                  <button type="button" className="danger" onClick={() => supprimer(p)}>
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
    </>
  );
}
