import "./MonStyle.css"
import { useState } from "react";

export default function Inscription({ switchPage }) {
    const [from, setForm] = useState({
        name: "",
        email: "",
        motDePasse: "",
        confirmMotDePasse: "",
    });
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setForm({ ...from, [e.target.name]: e.target.value });
    }

    const handleSubmit = (e) => {
        e.preventDefault();
        if (from.motDePasse !== from.confirmMotDePasse) {
            setError("Les mots de passe ne correspondent pas");
            return;
        }
        setError("");
        console.log('Inscription:', from);
    };

    return (
        <form onSubmit={handleSubmit}>
            <h1>Inscription</h1>
            <input
                type="text"
                name="name"
                placeholder="Nom"
                value={from.name}
                onChange={handleChange}
                required
            />
            <input
                type="email"
                name="email"
                placeholder="Email"
                value={from.email}
                onChange={handleChange}
                required
            />
            <input
                type="password"
                name="motDePasse"
                placeholder="Mot de passe"
                value={from.motDePasse}
                onChange={handleChange}
                required
            />
            <input
                type="password"
                name="confirmMotDePasse"
                placeholder="Confirmer le mot de passe"
                value={from.confirmMotDePasse}
                onChange={handleChange}
                required
            />
            {error && <p style={{ color: "red" }}>{error}</p>}
            <button className="main" type="submit">
                S'inscrire
            </button>
            <p className="switch">
                Déjà un compte ?{' '}
                <button type="button" onClick={switchPage}>
                    Connexion
                </button>
            </p>
        </form>
    );
}