import { Routes, Route, Navigate } from "react-router";
import Login from "./components/Login";
import Inscription from "./components/Inscription";
import ProtectedRoute from "./components/ProtectedRoute";
import RoleRoute from "./components/RoleRoute";
import Layout from "./components/Layout";
import Catalogue from "./components/Catalogue";
import Panier from "./components/Panier";
import Commande from "./components/Commande";
import Paiement from "./components/Paiement";
import MesReservations from "./components/MesReservations";
import Billets from "./components/Billets";
import MonCompte from "./components/MonCompte";
import AdminLayout from "./components/admin/AdminLayout";
import AdminCommandes from "./components/admin/AdminCommandes";
import AdminSejours from "./components/admin/AdminSejours";
import AdminUtilisateurs from "./components/admin/AdminUtilisateurs";

export default function App() {
  return (
    <Routes>
      {/* ---------- FrontOffice : espace client ---------- */}
      <Route path="/login" element={<Login key="client" role="client" />} />
      <Route path="/inscription" element={<Inscription />} />

      <Route element={<Layout />}>
        {/* Visiteurs et clients : consulter les séjours et remplir le panier */}
        <Route element={<RoleRoute role="client" visiteur />}>
          <Route path="/catalogue" element={<Catalogue />} />
          <Route path="/panier" element={<Panier />} />
        </Route>

        {/* Tunnel de réservation et espace personnel : client connecté uniquement */}
        <Route element={<ProtectedRoute redirection="/login" />}>
          <Route element={<RoleRoute role="client" />}>
            <Route path="/commande" element={<Commande />} />
            <Route path="/paiement/:id" element={<Paiement />} />
            <Route path="/mes-reservations" element={<MesReservations />} />
            <Route path="/billets/:id" element={<Billets />} />
            <Route path="/mon-compte" element={<MonCompte />} />
          </Route>
        </Route>
      </Route>

      {/* ---------- BackOffice : espace vendeur, sous /admin ---------- */}
      <Route path="/admin/login" element={<Login key="admin" role="admin" />} />

      <Route path="/admin" element={<ProtectedRoute redirection="/admin/login" />}>
        <Route element={<RoleRoute role="admin" />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/commandes" replace />} />
            <Route path="commandes" element={<AdminCommandes />} />
            <Route path="sejours" element={<AdminSejours />} />
            <Route path="utilisateurs" element={<AdminUtilisateurs />} />
          </Route>
        </Route>
      </Route>

      {/* Toute autre adresse */}
      <Route path="*" element={<Navigate to="/catalogue" replace />} />
    </Routes>
  );
}
