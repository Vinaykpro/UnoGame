import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";

import Logo from "../assets/logo.png";
import { BackendContext } from "../App.js";

export default function NewGame() {
    const { accessToken } = useAuth();
    const navigate = useNavigate();

    const backendUrl = useContext(BackendContext);
    const API_BASE_URL = backendUrl ? `${backendUrl}/api` : import.meta.env.VITE_API_URL + "/api";

    const [maxPlayers, setMaxPlayers] = useState(2);
    const [gameType, setGameType] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const cardOptions = [
        { type: 1, cards: 10 },
        { type: 2, cards: 15 },
        { type: 3, cards: 20 },
        { type: 4, cards: 25 },
    ];

    const selectedCards =
        cardOptions.find((option) => option.type === gameType)?.cards ?? 10;

    const createGame = async () => {
        try {
            setLoading(true);
            setError(null);

            const response = await fetch(`${API_BASE_URL}/games`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${accessToken}`,
                },
                body: JSON.stringify({
                    gameType,
                    maxPlayers,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));

                throw new Error(
                    errorData.message ||
                        `Failed to create game (${response.status})`
                );
            }

            const data = await response.json();

            navigate(`/game/${data.roomId}`);
        } catch (err: any) {
            console.error("Error creating game:", err);
            setError(err.message || "Failed to create game");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-dvh bg-[#0f0f1a] font-sans text-white">
            <button
                onClick={() => navigate("/home")}
                className="absolute top-4 left-4 rounded-lg border border-white/10 bg-transparent px-3 py-1.5 text-sm text-[#a0a0b8] transition hover:border-white/20 hover:text-white sm:left-6"
            >
                ← Back
            </button>
            <nav className="flex items-center justify-center border-b border-white/5 bg-[#0a0a14]/50 px-6 py-4">
                <img
                    src={Logo}
                    alt="UNO"
                    className="h-10 w-auto object-contain"
                />
            </nav>

            {/* Main */}
            <main className="flex justify-center px-4 py-8 sm:py-12">
                <div className="w-full max-w-xl rounded-3xl border border-white/[0.08] bg-[#141423]/70 p-6 shadow-[0_25px_70px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:p-8">

                    {/* Container header */}
                    <div className="mb-7 flex items-center gap-4 border-b border-white/[0.06] pb-5">
                        <img
                            src={Logo}
                            alt="UNO"
                            className="h-11 w-auto object-contain"
                        />

                        <div>
                            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                                Create Room
                            </h1>

                            <p className="mt-1 text-sm text-[#777792]">
                                Choose your game settings
                            </p>
                        </div>
                    </div>

                    {/* Players */}
                    <section>
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-sm font-bold tracking-wide text-[#c5c5d5]">
                                PLAYERS
                            </span>

                            <span className="text-sm font-bold text-[#00ccff]">
                                {maxPlayers}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            {[2, 3].map((players) => {
                                const selected = maxPlayers === players;

                                return (
                                    <button
                                        key={players}
                                        onClick={() => setMaxPlayers(players)}
                                        className={`
                                            rounded-2xl border px-4 py-4
                                            text-base font-bold
                                            transition-all duration-200
                                            ${
                                                selected
                                                    ? "border-[#00ccff] bg-[#00ccff]/10 text-[#00ccff] shadow-[0_0_22px_rgba(0,204,255,0.14)]"
                                                    : "border-white/[0.08] bg-white/[0.025] text-white hover:border-[#00ccff]/30 hover:bg-white/[0.05]"
                                            }
                                        `}
                                    >
                                        {players} Players
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    {/* Cards */}
                    <section className="mt-7">
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-sm font-bold tracking-wide text-[#c5c5d5]">
                                CARDS PER HAND
                            </span>

                            <span className="text-sm font-bold text-[#00ccff]">
                                {selectedCards}
                            </span>
                        </div>

                        <div className="grid grid-cols-4 gap-3">
                            {cardOptions.map((option) => {
                                const selected = gameType === option.type;

                                return (
                                    <button
                                        key={option.type}
                                        onClick={() =>
                                            setGameType(option.type)
                                        }
                                        className={`
                                            rounded-2xl border py-4
                                            text-lg font-extrabold
                                            transition-all duration-200
                                            ${
                                                selected
                                                    ? "border-[#00ccff] bg-[#00ccff]/10 text-[#00ccff] shadow-[0_0_22px_rgba(0,204,255,0.14)]"
                                                    : "border-white/[0.08] bg-white/[0.025] text-white hover:border-[#00ccff]/30 hover:bg-white/[0.05]"
                                            }
                                        `}
                                    >
                                        {option.cards}
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    {/* Error */}
                    {error && (
                        <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/[0.08] px-4 py-3 text-center text-sm text-red-400">
                            {error}
                        </div>
                    )}

                    {/* Setup summary */}
                    <div className="mt-6 flex items-center justify-between rounded-2xl border border-white/[0.05] bg-white/[0.025] px-4 py-3.5">
                        <div>
                            <div className="text-xs font-semibold tracking-wide text-[#666681]">
                                GAME SETUP
                            </div>

                            <div className="mt-1 text-sm font-bold text-white">
                                {maxPlayers} players · {selectedCards} cards
                            </div>
                        </div>

                        <div className="h-2.5 w-2.5 rounded-full bg-[#00ccff] shadow-[0_0_14px_rgba(0,204,255,0.8)]" />
                    </div>

                    {/* Create */}
                    <button
                        disabled={loading}
                        onClick={createGame}
                        className="
                            mt-4 w-full rounded-2xl
                            bg-gradient-to-r from-[#00ccff] to-[#0055ff]
                            py-4
                            text-base font-extrabold
                            text-white
                            shadow-[0_10px_30px_rgba(0,102,255,0.22)]
                            transition-all duration-200
                            hover:-translate-y-0.5
                            hover:brightness-110
                            hover:shadow-[0_12px_35px_rgba(0,102,255,0.38)]
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >
                        {loading ? "Creating Game..." : "Create Game →"}
                    </button>
                </div>
            </main>
        </div>
    );
}