import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import React from 'react';

import Logo from "../assets/logo.png"

export default function Home() {
    const API_BASE_URL = import.meta.env.VITE_API_URL + "/api";

    const { user, logout, accessToken } = useAuth();
    
    const navigate = useNavigate();
    

    const onCreateRoom = async () => {
      navigate('/game/new');
    };
    const onJoinRoom = () => {
      navigate('/games');
    };

    async function handleLogout() {
        await logout();
        navigate("/login");
    }
  return (
    <div style={{ backgroundColor: '#0f0f1a', minHeight: '100dvh', fontFamily: 'system-ui, sans-serif' }}>
      <style>{`
        @keyframes pulse {
          0% { transform: scale(1); box-shadow: 0 0 15px rgba(255, 0, 85, 0.4); }
          50% { transform: scale(1.02); box-shadow: 0 0 25px rgba(255, 0, 85, 0.7); }
          100% { transform: scale(1); box-shadow: 0 0 15px rgba(255, 0, 85, 0.4); }
        }
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
          100% { transform: translateY(0px); }
        }
        .btn-primary {
          background: linear-gradient(135deg, #ff0055 0%, #ff5500 100%);
          animation: pulse 3s infinite ease-in-out;
        }
        .btn-primary:hover {
          filter: brightness(1.2);
          transform: translateY(-2px);
        }
        .btn-secondary {
          background: rgba(255, 255, 255, 0.05);
          border: 2px solid rgba(255, 255, 255, 0.1);
          backdrop-filter: blur(10px);
        }
        .btn-secondary:hover {
          background: rgba(255, 255, 255, 0.15);
          border-color: #00ccff;
          box-shadow: 0 0 15px rgba(0, 204, 255, 0.4);
          transform: translateY(-2px);
        }
        .game-card {
          background: rgba(20, 20, 35, 0.65);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
        }
        img { pointer-events: none; }
      `}</style>

      {/* Top Navbar / User Status */}
      <nav style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1.5rem 2rem',
        background: 'rgba(10, 10, 20, 0.5)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
      }}>
        <div style={{ color: '#a0a0b8', fontSize: '0.95rem' }}>
          Logged in as: <strong style={{ color: '#fff', marginLeft: '0.25rem' }}>{user?.username ?? user?.id ?? 'Player'}</strong>
        </div>
        <button 
          onClick={handleLogout}
          style={{
            background: 'transparent',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#a0a0b8',
            padding: '0.5rem 1rem',
            borderRadius: '8px',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = '#ff4444'; e.currentTarget.style.borderColor = '#ff4444'; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = '#a0a0b8'; e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)'; }}
        >
          Logout
        </button>
      </nav>

      {/* Main Content Container */}
      <main style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3rem 1rem',
        width: '100%',
        maxWidth: '500px',
        margin: '0 auto'
      }}>
        
        {/* Game Lobby Card */}
        <div className="game-card" style={{
          width: '100%',
          borderRadius: '24px',
          padding: '2.5rem',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: '25px'
        }}>
          
          {/* Header Image / Logo Placeholder */}
          <div style={{ width: '100%', display: 'flex', justifyContent: 'center', marginBottom: '2rem', animation: 'float 4s ease-in-out infinite' }}>
            <img 
              src={Logo} 
              alt="UNO Cards Header" 
              style={{
                height: '150px'
              }}
            />
          </div>
          
          <p style={{ color: '#656580', fontSize: '1rem', marginBottom: '2.5rem' }}>
            Create a custom party or join your friends online.
          </p>

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
            <button 
              className="btn-primary"
              onClick={onCreateRoom}
              style={{
                color: '#fff',
                border: 'none',
                padding: '1rem 2rem',
                borderRadius: '12px',
                fontSize: '1.1rem',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              🔗 Create Room
            </button>

            <button 
              className="btn-secondary"
              onClick={onJoinRoom}
              style={{
                color: '#fff',
                padding: '1rem 2rem',
                borderRadius: '12px',
                fontSize: '1.1rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              🎮 Join Room
            </button>
          </div>

        </div>
      </main>
    </div>
  );
}
