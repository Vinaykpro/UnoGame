import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import React from 'react';

import Logo from "../assets/logo.png";
import { BackendContext } from "../App.js";

export default function GamesPage() {
    const { logout, accessToken } = useAuth();
    const navigate = useNavigate();

    const backendUrl = useContext(BackendContext);
    const API_BASE_URL = backendUrl ? `${backendUrl}/api` : import.meta.env.VITE_API_URL + "/api";
    
    // State management for games array, loaders, and network errors
    interface GameRoom {
      roomId: string;
      username: string;
      gameType: number;
      maxPlayers: number;
      createdAt: string;
    }

    const [games, setGames] = useState<GameRoom[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<String | null>(null);

    // Fetch rooms from Spring Boot backend on mount
    useEffect(() => {
      const fetchGames = async () => {
        try {
          setLoading(true);

          const response = await fetch(`${API_BASE_URL}/games`, {
            method: "GET",
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          });

          if (!response.ok) {
            let errorMessage = `Server error: ${response.status}`;
            try {
              const errorData = await response.json();
              console.log(errorData);
              errorMessage = errorData.message || errorMessage; 
              let msg: String = errorData.message;
              console.log(msg);
              if(msg && typeof msg === 'string' && msg.includes("Already in room")) {
                const parts = msg.split(" "); 
                const gameId = parts.at(-1);
                if (gameId) navigate(`/game/${gameId}`);
              }
            } catch (parseError) {
              throw new Error(`Server responded with status: ${response.status}`);
            }
          }

          const data = await response.json();
              console.log(data);
          setGames(data);
          setError(null);
        } catch (err) {
          console.error("Error fetching games:", err);
          setError("Failed to load active games");
        } finally {
          setLoading(false);
        }
      };

      fetchGames();
    }, []);


    const onJoinGameRoom = async (gameId: string) => {
      try {
          setLoading(true); // Re-use your loading state if you want a visual lock during network activity
          setError(null);   // Clear out old errors

          const response = await fetch(`${API_BASE_URL}/games/${gameId}/join`, {
              method: "POST",
              headers: {
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${accessToken}` // Re-uses the token from your context
              }
          });

          // If backend rejects the join (e.g., room full, game started, or invalid token)
          if (!response.ok) {
              // Check if backend sent a custom error message, otherwise fallback
              const errorData = await response.json().catch(() => ({}));
              throw new Error(errorData.message || `Failed to join room. Status: ${response.status}`);
          }

          // Success! Proceed to the dynamic game path
          navigate(`/game/${gameId}`);

      } catch (err: any) {
          console.error("Error joining game room:", err);
          setError(err.message || "An error occurred while trying to join the game room.");
      } finally {
          setLoading(false);
      }
    };


    const onGoBack = () => {
        navigate('/home');
    };

    async function handleLogout() {
        await logout();
        navigate("/login");
    }

    return (
        <div style={{ backgroundColor: '#0f0f1a', minHeight: '100dvh', fontFamily: 'system-ui, sans-serif' }}>
          <style>{`
            @keyframes pulse {
              0% { transform: scale(1); box-shadow: 0 0 15px rgba(0, 204, 255, 0.4); }
              50% { transform: scale(1.01); box-shadow: 0 0 25px rgba(0, 204, 255, 0.7); }
              100% { transform: scale(1); box-shadow: 0 0 15px rgba(0, 204, 255, 0.4); }
            }
            .btn-join {
              background: linear-gradient(135deg, #00ccff 0%, #0055ff 100%);
              color: #fff;
              border: none;
              padding: 0.6rem 1.2rem;
              borderRadius: '8px';
              fontWeight: '700';
              cursor: pointer;
              transition: all 0.2s ease;
            }
            .btn-join:hover {
              filter: brightness(1.2);
              transform: translateY(-1px);
              box-shadow: 0 0 15px rgba(0, 204, 255, 0.5);
            }
            .btn-secondary {
              background: rgba(255, 255, 255, 0.05);
              border: 2px solid rgba(255, 255, 255, 0.1);
              backdrop-filter: blur(10px);
            }
            .btn-secondary:hover {
              background: rgba(255, 255, 255, 0.15);
              border-color: #ff0055;
              box-shadow: 0 0 15px rgba(255, 0, 85, 0.4);
              transform: translateY(-2px);
            }
            .game-card {
              background: rgba(20, 20, 35, 0.65);
              backdrop-filter: blur(20px);
              border: 1px solid rgba(255, 255, 255, 0.08);
              box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
            }
            .room-item {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 1rem;
              background: rgba(255, 255, 255, 0.02);
              border: 1px solid rgba(255, 255, 255, 0.05);
              border-radius: 12px;
              transition: all 0.2s ease;
            }
            .room-item:hover {
              background: rgba(255, 255, 255, 0.04);
              border-color: rgba(0, 204, 255, 0.2);
            }
          `}</style>
    
          {/* Top Navbar */}
          <nav style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1.5rem 2rem',
            background: 'rgba(10, 10, 20, 0.5)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
          }}>
            <button 
              onClick={onGoBack}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#a0a0b8',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              ← Back
            </button>
            <button 
              onClick={handleLogout}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#a0a0b8',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              Logout
            </button>
          </nav>
    
          {/* Main Layout Container */}
          <main style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '3rem 1rem',
            width: '100%',
            maxWidth: '600px',
            margin: '0 auto'
          }}>
            
            <div className="game-card" style={{
              width: '100%',
              borderRadius: '24px',
              padding: '2.5rem',
              marginTop: '25px'
            }}>
              
              {/* Header section with small brand image */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '1rem' }}>
                <img src={Logo} alt="Logo" style={{ height: '40px' }} />
                <h2 style={{ color: '#fff', margin: 0, fontSize: '1.5rem', fontWeight: '700' }}>Active Rooms</h2>
              </div>
    
              {/* Conditional States: Loading */}
              {loading && (
                <div style={{ color: '#00ccff', textAlign: 'center', padding: '2rem', fontSize: '1.1rem' }}>
                  Locating operational game grids...
                </div>
              )}
    
              {/* Conditional States: Network Error */}
              {error && (
                <div style={{ color: '#ff4444', textAlign: 'center', padding: '1rem', background: 'rgba(255,68,68,0.1)', borderRadius: '12px', border: '1px solid rgba(255,68,68,0.2)' }}>
                  {error}
                </div>
              )}
    
              {/* Conditional States: Empty Grid array */}
              {!loading && !error && games.length === 0 && (
                <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                  <p style={{ color: '#656580', marginBottom: '2rem' }}>No active servers found. Create your own lobby to begin.</p>
                  <button className="btn-secondary" onClick={onGoBack} style={{ color: '#fff', padding: '0.8rem 1.5rem', borderRadius: '12px', cursor: 'pointer' }}>
                    Setup New Room
                  </button>
                </div>
              )}
    
              {/* Data Render List */}
              {!loading && !error && games.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {games.map((game) => (
                  <div key={game.roomId} className="room-item">
                    <div>
                      <div style={{ color: '#fff', fontWeight: '600', marginBottom: '0.25rem' }}>
                        {`Room #${game.roomId}`}
                      </div>
                      <div style={{ color: '#656580', fontSize: '0.85rem' }}>
                        Host: <span style={{ color: '#a0a0b8', marginRight: '0.5rem' }}>{game.username}</span> 
                        • Max Players: <span style={{ color: '#a0a0b8' }}>{game.maxPlayers}</span>
                      </div>
                    </div>
                    <button 
                      className="btn-join"
                      onClick={() => onJoinGameRoom(game.roomId)}
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            )}

    
            </div>
          </main>
        </div>
    );
}
