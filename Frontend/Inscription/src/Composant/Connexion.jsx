import "./MonStyle.css"
import { useState } from "react";

export default function Connexion({ switchPage }) {
    const [from, setForm] = useState({
        email: "",
        password: "",
    });

    const handleChange = (e) => {
        setForm({ ...from, [e.target.name]: e.target.value });
    }

    const handleSubmit = (e) => {
        e.preventDefault();
        console.log('Connexion:', from);
    }

    return (
        <form onSubmit={handleSubmit}>
            <h1>Connexion</h1>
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
                name="password"
                placeholder="Mot de passe"
                value={from.password}
                onChange={handleChange}
                required
            />
            <button className="main" type="submit">Se connecter</button>
            <p className="switch">
                Pas encore de compte ?{' '}
                <button type="button" onClick={switchPage}>Inscription</button>
            </p>
        </form>
    );
}