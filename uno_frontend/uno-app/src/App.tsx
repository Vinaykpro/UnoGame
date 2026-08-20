import { Routes, Route, Navigate } from "react-router-dom";

import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/RegisterPage";
import HomePage from "./pages/HomePage";
import ProtectedRoute from "./routes/ProtectedRoute";
import GamesPage from "./pages/GamesPage";
import Game2Clean from "./pages/Game2Clean";
import NewGame from "./pages/NewGame.js";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<SignupPage />} />
      <Route path="/cards" element={<Game2Clean />} />
      <Route path="/test" element={<Game2Clean />} />

      {/* Protected */}
      <Route element={<ProtectedRoute />}>
        <Route path="/home" element={<HomePage />} />
        <Route path="/games" element={<GamesPage />}/>
        <Route path="/game/new" element={<NewGame />}/>
        <Route path="/game/:gameId" element={<Game2Clean />}/>
      </Route>

    </Routes>
  );
}