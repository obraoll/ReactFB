import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import Banner from './Composant/Banner'
import Connexion from "./Composant/Connexion";
import Inscription from './Composant/Inscription'

export default function App() {
  const [page, setpage] = useState('Connexion');

  return (
    <div className="card">
      {page === 'Connexion' ? (
        <Connexion switchPage={() => setpage('Inscription')} />
      ) : (
        <Inscription switchPage={() => setpage('Connexion')} />
      )}
    </div>
  );
}