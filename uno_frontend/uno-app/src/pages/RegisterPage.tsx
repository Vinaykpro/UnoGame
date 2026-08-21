import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
// Import your logo asset
import logo from "../assets/logo.png";

export default function RegisterPage() {
  const { register } = useAuth(); // Assumes your AuthContext has a register function
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    setError("");
    setSuccess(false);

    if (!username || !password) {
        setError("Please fill in all fields.");
        return;
    }

    if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
    }

    setLoading(true);

    try {
        await register(username.toLowerCase(), password);
        setSuccess(true);

        setTimeout(() => {
            navigate("/home");
        }, 1800);

    } catch (err) {
        setError(
        err instanceof Error
            ? err.message
            : "Registration failed"
        );
    } finally {
        setLoading(false);
    }
    }

  return (
    <div style={{ backgroundColor: '#0f0f1a', minHeight: '100dvh', fontFamily: 'system-ui, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {/* Embedded CSS for Responsiveness and Animations */}
      <style>{`
        html, body {
          margin: 0;
          padding: 0;
          background-color: #0f0f1a;
          width: 100%;
          height: 100%;
        }
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
          100% { transform: translateY(0px); }
        }
        .register-card {
          width: 90%;
          max-width: 420px;
          background: rgba(20, 20, 35, 0.65);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
          border-radius: 24px;
          padding: 2.5rem;
          box-sizing: border-box;
          text-align: center;
        }
        .input-field {
          width: 100%;
          padding: 0.85rem 1rem;
          margin-bottom: 1.25rem;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          color: #fff;
          font-size: 1rem;
          outline: none;
          transition: all 0.2s ease;
          box-sizing: border-box;
        }
        .input-field:focus {
          border-color: #ffcc00;
          background: rgba(255, 255, 255, 0.08);
          box-shadow: 0 0 10px rgba(255, 204, 0, 0.2);
        }
        .btn-submit {
          width: 100%;
          background: linear-gradient(135deg, #ffcc00 0%, #ffaa00 100%);
          color: #0f0f1a;
          border: none;
          padding: 1rem;
          border-radius: 12px;
          font-size: 1.1rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
          margin-top: 0.5rem;
        }
        .btn-submit:hover {
          filter: brightness(1.1);
          transform: translateY(-2px);
          box-shadow: 0 0 15px rgba(255, 204, 0, 0.4);
        }
        .btn-navigate {
          background: transparent;
          border: none;
          color: #ff0055;
          font-weight: 600;
          cursor: pointer;
          text-decoration: underline;
          padding: 0;
          margin-left: 0.25rem;
        }
        .btn-navigate:hover {
          color: #ff3377;
        }
        .btn-submit:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
          filter: none;
        }
        @media (max-width: 480px) {
          .register-card {
            padding: 1.75rem;
          }
        }
      `}</style>

      {/* Main Register Card */}
      <div className="register-card">
        
        {/* UNO Logo Container */}
        <div style={{ display:'flex', justifyContent:'center', animation: 'float 4s ease-in-out infinite', marginBottom: '1.5rem' }}>
          <img 
            src={logo} 
            alt="UNO Logo" 
            style={{
              maxWidth: '100%',
              height: '120px',
              objectFit: 'contain'
            }}
          />
        </div>

        <h2 style={{
          color: '#fff',
          fontSize: '1.75rem',
          fontWeight: '800',
          margin: '0 0 1.5rem 0',
          letterSpacing: '0.5px'
        }}>
          Create Account
        </h2>

        {/* Input Fields */}
        <input
          className="input-field"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <input
          className="input-field"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <input
          className="input-field"
          type="password"
          placeholder="Confirm Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleRegister()}
        />

        {/* Error Alert Display */}
        {error && (
          <div style={{
            backgroundColor: 'rgba(255, 68, 68, 0.1)',
            border: '1px solid rgba(255, 68, 68, 0.3)',
            color: '#ff6666',
            padding: '0.75rem',
            borderRadius: '8px',
            fontSize: '0.9rem',
            marginBottom: '1.25rem',
            textAlign: 'left'
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* Success Alert Display */}
        {success && (
          <div style={{
            backgroundColor: 'rgba(0, 204, 136, 0.1)',
            border: '1px solid rgba(0, 204, 136, 0.3)',
            color: '#00ffaa',
            padding: '0.75rem',
            borderRadius: '8px',
            fontSize: '0.9rem',
            marginBottom: '1.25rem',
            textAlign: 'left'
          }}>
            🎉 Account created! Logging in...
          </div>
        )}

        {/* Action Button */}
        <button
        className="btn-submit"
        onClick={handleRegister}
        disabled={loading}>
            {loading ? "Creating Account..." : "Register Player"}
        </button>

        {/* Login Redirect Footer */}
        <p style={{ color: '#a0a0b8', fontSize: '0.9rem', marginTop: '2rem', marginBottom: '0' }}>
          Already have an account?
          <button className="btn-navigate" onClick={() => navigate("/login")}>
            Sign In
          </button>
        </p>

      </div>
    </div>
  );
}
