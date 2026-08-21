import { Routes, Route, Navigate } from "react-router-dom";
import React, { useState, useEffect, createContext } from "react";

import LoginPage from "./pages/LoginPage.js";
import SignupPage from "./pages/RegisterPage.js";
import HomePage from "./pages/HomePage.js";
import ProtectedRoute from "./routes/ProtectedRoute.js";
import GamesPage from "./pages/GamesPage.js";
import Game2Clean from "./pages/Game2Clean.js";
import NewGame from "./pages/NewGame.js";
import { AuthProvider } from "./context/AuthContext.js";

export const BackendContext = createContext<string | null>(null);


export default function App() {

  const [backendUrl, setBackendUrl] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  async function fetchLiveBackend() {
    try {
      const BIN_ID = "6a87eeabf5f4af5e292ffcb6";
      const targetUrl = `https://api.jsonbin.io/v3/b/${BIN_ID}/latest`;

      const response = await fetch(targetUrl, {
        method: "GET",
        headers: {
          "X-Master-Key":
            "$2a$10$ns/3fd1zTM/YMn0SLqpE9ORh31JMB3c8caSgbbXuuNtVehW08t8x6",
          "X-Bin-Meta": "false",
        },
      });

      const data = await response.json();

      if (data?.url) {
        setBackendUrl(data.url.trim());
      }
    } catch (error) {
      console.error("Error retrieving backend address:", error);
    } finally {
      setLoading(false);
    }
  }

  fetchLiveBackend();
}, []);

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", fontFamily: "sans-serif" }}>
        Connecting to game servers...
      </div>
    );
  }

  if (loading) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        fontFamily: "sans-serif",
      }}
    >
      Connecting to game servers...
    </div>
  );
}

  if (!backendUrl) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          fontFamily: "sans-serif",
        }}
      >
        Unable to connect to game servers.
      </div>
    );
  }

  return (
    <BackendContext.Provider value={backendUrl}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<SignupPage />} />
          <Route path="*" element={<Navigate to="/home" replace/> } />

          {/* Protected */}
          <Route element={<ProtectedRoute />}>
            <Route path="/home" element={<HomePage />} />
            <Route path="/games" element={<GamesPage />}/>
            <Route path="/game/new" element={<NewGame />}/>
            <Route path="/game/:gameId" element={<Game2Clean />}/>
          </Route>
        </Routes>
      </AuthProvider>
    </BackendContext.Provider>
  );
}