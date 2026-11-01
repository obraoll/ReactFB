import { useState } from 'react';
import './App.css'



function compteur() {
    const [count, setCount] = useState(0);
    return (
        <>
            <p>Compteur: {count}</p>
            <button onClick={() => setCount(count + 1)}>
                Incrémenter
            </button>
        </>
    );
}
