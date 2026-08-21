import React, {
  forwardRef,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  motion,
} from "motion/react";
import {
  useNavigate,
  useParams,
} from "react-router-dom";
import { Client } from "@stomp/stompjs";

import { useAuth } from "../context/AuthContext.js";
import Logo from "../assets/logo.png";
import UnoCard from "../assets/UnoCard.js";

import n0 from "../assets/c0.png";
import n1 from "../assets/c1.png";
import n2 from "../assets/c2.png";
import n3 from "../assets/c3.png";
import n4 from "../assets/c4.png";
import n5 from "../assets/c5.png";
import n6 from "../assets/c6.png";
import n7 from "../assets/c7.png";
import n8 from "../assets/c8.png";
import n9 from "../assets/c9.png";

import psk from "../assets/psk.png";
import prv from "../assets/prv.png";
import wld from "../assets/wld.png";
import p2 from "../assets/p2.png";
import pp4 from "../assets/pp4.png";
import pp8 from "../assets/pp8.png";

import card_back from "../assets/card_back.png";
import { BackendContext } from "../App.js";

const cardImages = [
  n0,
  n1,
  n2,
  n3,
  n4,
  n5,
  n6,
  n7,
  n8,
  n9,
  psk,
  prv,
  wld,
  p2,
  pp4,
  pp8,
  card_back,
];

type Player = {
  playerId: string;
  playerName: string;
  isOnline: boolean;
  cardCount: number;
};

type LobbyInfo = {
  roomId: string;
  hostId: string;
  maxPlayers: number;
  gameType: number;
  gameStatus: string;
  players: Player[];
};

type GameInfo = {
  roomId: string;
  you: string;
  players: Player[];
  cards: string[];
  topCard: string;
  allowedColor: string;
  currentTurn: string;
  direction: number;
  pendingPenalty: number;
  winners: string[];
};

type PlayResponse = {
  playerId: string;
  card: string;
  color: string | null;
  penality: number;
  direction: number,
  nextPlayer: string;
  winner: string | null;
};

type DrawResponse = {
  playerId: string;
  count: number;
  cards: string[] | null;
  nextPlayer: string;
};

type PendingPlay = {
  card: string;
  index: number;
  origin: DOMRect;
};

type FlyingAnimation = {
  id: string;
  type: "PLAY" | "DRAW";
  card: string;
  from: DOMRect;
  to: DOMRect;
  playerId: string;
};

const COLOR_OPTIONS = [
  { id: "red", label: "Red", className: "bg-red-500 hover:bg-red-400" },
  { id: "yellow", label: "Yellow", className: "bg-yellow-400 hover:bg-yellow-300 text-black" },
  { id: "green", label: "Green", className: "bg-green-500 hover:bg-green-400" },
  { id: "blue", label: "Blue", className: "bg-blue-500 hover:bg-blue-400" },
];

export default function Game2Clean() {

  const backendUrl = useContext(BackendContext);
  const API_BASE_URL = backendUrl ? `${backendUrl}/api` : import.meta.env.VITE_API_URL + "/api";
  const WS_BASE_URL = backendUrl ? `${backendUrl.replace(/^https:/, "wss:")}/ws`
                      : `${import.meta.env.VITE_WS_URL}/ws`;

  const { gameId } = useParams<{ gameId: string }>();
  const { accessToken, user } = useAuth();
  const navigate = useNavigate();

  const [lobby, setLobby] = useState<LobbyInfo | null>(null);
  const [game, setGame] = useState<GameInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [animation, setAnimation] = useState<FlyingAnimation | null>(null);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<{ card: string; index: number } | null>(null);
  const [topCardImpact, setTopCardImpact] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  const stompClientRef = useRef<Client | null>(null);
  const youRef = useRef(user?.id ?? "");
  const pendingPlayRef = useRef<PendingPlay | null>(null);
  const animationIdRef = useRef<string | null>(null);

  const deckRef = useRef<HTMLDivElement>(null);
  const topCardRef = useRef<HTMLDivElement>(null);
  const myHandRef = useRef<HTMLDivElement>(null);
  const opponentRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const colorMap: Record<string, string> = {
    r: "#ff3030",
    y: "#ffd21f",
    g: "#20d66b",
    b: "#268cff",
  };

  useEffect(() => {
    cardImages.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  useEffect(() => {
    youRef.current = game?.you ?? user?.id ?? "";
  }, [game?.you, user?.id]);

  useEffect(() => {
    if (!error) return;

    const timer = window.setTimeout(() => {
      setError(null);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!gameId || !accessToken) return;

    let cancelled = false;

    const load = async () => {
      try {
        const headers = { Authorization: `Bearer ${accessToken}` };

        const [statusResult, infoResult] = await Promise.allSettled([
          fetch(`${API_BASE_URL}/games/${gameId}/status`, { headers }),
          fetch(`${API_BASE_URL}/games/${gameId}/info`, { headers }),
        ]);

        if (cancelled) return;

        let status: LobbyInfo | null = null;
        let info: GameInfo | null = null;

        if (statusResult.status === "fulfilled" && statusResult.value.ok) {
          status = await statusResult.value.json();
          setLobby(status);
        }

        if (infoResult.status === "fulfilled" && infoResult.value.ok) {
          info = await infoResult.value.json();
          youRef.current = info.you;
          setGame(info);
        }

        if (!status && !info) {
          throw new Error("Failed to load game.");
        }

        if (!info && status?.gameStatus !== "WAITING") {
          throw new Error("Failed to load game info.");
        }
      } catch (err: any) {
        if (!cancelled) setError(err.message || "Failed to initialize game.");
      }
    };

    load();

    return () => {
      cancelled = true;
      stompClientRef.current?.deactivate();
      stompClientRef.current = null;
    };
  }, [gameId, accessToken]);

  useEffect(() => {
    if (!gameId || !accessToken) return;
    if (stompClientRef.current?.active) return;

    const client = new Client({
      brokerURL: WS_BASE_URL,
      connectHeaders: { Authorization: `Bearer ${accessToken}` },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      debug: () => {},
    });

    const showAnimation = (
      type: "PLAY" | "DRAW",
      card: string,
      playerId: string,
      from: DOMRect | undefined,
      to: DOMRect | undefined,
    ) => {
      if (!from || !to) return;

      const id = `${type}-${Date.now()}-${Math.random()}`;
      animationIdRef.current = id;
      setAnimation({ id, type, card, from, to, playerId });
    };

    const applyPlay = (response: PlayResponse) => {
      const me = youRef.current;
      const pending = pendingPlayRef.current;
      const top = topCardRef.current?.getBoundingClientRect();
      const from =
        response.playerId === me
          ? pending?.origin
          : opponentRefs.current[response.playerId]?.getBoundingClientRect();

      setGame(prev => {
        if (!prev) return prev;

        let cards = prev.cards;
        if (response.playerId === me) {
          const index =
            pending && cards[pending.index] === pending.card
              ? pending.index
              : cards.indexOf(response.card === pending?.card ? response.card : pending?.card ?? "");
          if (index >= 0) cards = cards.filter((_, i) => i !== index);
        }

        const players = prev.players.map(player =>
          player.playerId === response.playerId
            ? { ...player, cardCount: Math.max(0, player.cardCount - 1) }
            : player
        );

        const winners =
          response.winner && !prev.winners.includes(response.winner)
            ? [...prev.winners, response.winner]
            : prev.winners;

        return {
          ...prev,
          cards,
          topCard: response.card,
          allowedColor: response.color ?? prev.allowedColor,
          pendingPenalty: response.penality,
          currentTurn: response.nextPlayer,
          direction: response.direction,
          players,
          winners,
        };
      });

      pendingPlayRef.current = null;
      setSelectedCard(null);
      setColorPickerOpen(false);

      showAnimation("PLAY", response.card, response.playerId, from, top);

      setTopCardImpact(true);
      window.setTimeout(() => setTopCardImpact(false), 220);
    };

    const applyDraw = (response: DrawResponse) => {
      const me = youRef.current;
      const deck = deckRef.current?.getBoundingClientRect();
      const target =
        response.playerId === me
          ? myHandRef.current?.getBoundingClientRect()
          : opponentRefs.current[response.playerId]?.getBoundingClientRect();

      const cards = response.cards ?? [];

      setGame(prev => {
        if (!prev) return prev;

        return {
          ...prev,
          cards:
            response.playerId === me && cards.length
              ? [...prev.cards, ...cards]
              : prev.cards,
          currentTurn: response.nextPlayer,
          pendingPenalty: 0,
          players: prev.players.map(player =>
            player.playerId === response.playerId
              ? { ...player, cardCount: player.cardCount + response.count }
              : player
          ),
        };
      });

      showAnimation(
        "DRAW",
        response.playerId === me ? cards[0] ?? "card_back" : "card_back",
        response.playerId,
        deck,
        target,
      );
    };

    const handleEvent = (raw: any) => {
      const payload = raw?.data ?? raw;

      if (raw?.type === "INVALID_MOVE") {
        pendingPlayRef.current = null;
        setSelectedCard(null);
        setColorPickerOpen(false);
        setError(payload?.data || raw?.data || "Invalid move.");
        setActionLoading(false);
        return;
      }

      if (raw?.type === "GAME_STARTED") {
        setActionLoading(false);

        const loadGameInfo = async () => {
          try {
            const response = await fetch(
              `${API_BASE_URL}/games/${gameId}/info`,
              {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                },
              }
            );

            if (!response.ok) {
              throw new Error("Failed to load game info.");
            }

            const info: GameInfo = await response.json();

            youRef.current = info.you;
            setGame(info);
            setLobby(prev =>
              prev ? { ...prev, gameStatus: "PLAYING" } : prev
            );
          } catch (err: any) {
            setError(err.message || "Failed to load game info.");
          }
        };

        loadGameInfo();
        return;
      }

      if (
        raw?.type === "REFRESH_LOBBY" ||
        raw?.type === "PLAYER_JOINED" ||
        raw?.type === "PLAYER_LEFT"
      ) {
        if (payload?.players) {
          setLobby(prev => prev ? { ...prev, ...payload } : payload as LobbyInfo);
        }
        return;
      }

      if (
        payload?.playerId &&
        payload?.card !== undefined &&
        payload?.nextPlayer !== undefined
      ) {
        applyPlay(payload as PlayResponse);
        return;
      }

      if (
        payload?.playerId &&
        payload?.count !== undefined &&
        payload?.nextPlayer !== undefined
      ) {
        applyDraw(payload as DrawResponse);
      }
    };

    client.onConnect = () => {
      client.subscribe(`/topic/game/${gameId}`, message => {
        try {
          handleEvent(JSON.parse(message.body));
        } catch (err) {
          console.error("Failed to parse game event", err);
        }
      });

      client.subscribe("/user/queue/game", message => {
        try {
          handleEvent(JSON.parse(message.body));
        } catch (err) {
          console.error("Failed to parse private game event", err);
        }
      });
    };

    client.onStompError = frame => {
      setError(frame.headers["message"] || "WebSocket error.");
    };

    client.onWebSocketError = () => {
      setError("Unable to connect to game server.");
    };

    stompClientRef.current = client;
    client.activate();

    return () => {
      client.deactivate();
      if (stompClientRef.current === client) stompClientRef.current = null;
    };
  }, [gameId, accessToken]);

  
  

  const sendPlay = (
    card: string,
    index: number,
    element: HTMLDivElement,
    newColor: string | null,
  ) => {
    const client = stompClientRef.current;
    if (!client?.connected || !game) {
      setError("Game connection is not ready.");
      return;
    }

    pendingPlayRef.current = {
      card,
      index,
      origin: element.getBoundingClientRect(),
    };

    setError(null);
    client.publish({
      destination: `/app/game/${gameId}/play`,
      body: JSON.stringify({ card, newColor }),
    });
  };

  const handleCardClick = (card: string, index: number, element: HTMLDivElement) => {
    if (!game || game.currentTurn !== game.you) return;

    if (card === "wld" || card === "pp4" || card === "pp8") {
      setSelectedCard({ card, index });
      setColorPickerOpen(true);
      return;
    }

    sendPlay(card, index, element, null);
  };

  const chooseColor = (color: string) => {
    if (!selectedCard) return;

    const element = myHandRef.current?.querySelector(
      `[data-card-index="${selectedCard.index}"]`,
    );

    if (element instanceof HTMLDivElement) {
      sendPlay(selectedCard.card, selectedCard.index, element, color.substring(0,1));
    }
  };

  const handleDraw = () => {
    if (!game || game.currentTurn !== game.you) return;

    const client = stompClientRef.current;
    if (!client?.connected) {
      setError("Game connection is not ready.");
      return;
    }

    client.publish({
      destination: `/app/game/${gameId}/draw`,
      body: JSON.stringify({}),
    });
  };

  const handleStartGame = () => {
    const client = stompClientRef.current;
    if (!client?.connected) {
      setError("Game connection is not ready.");
      return;
    }

    setActionLoading(true);
    setError(null);
    client.publish({
      destination: `/app/game/${gameId}/start`,
      body: JSON.stringify({}),
    });
  };

  const handleLeaveRoom = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/games/${gameId}/exit`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        // throw new Error("Failed to leave room.");
        let res = await response.json()
        console.log(res);
      }

      setLeaveConfirmOpen(false);
      navigate("/home");
    } catch (err: any) {
      setError(err.message || "Failed to leave room.");
    }
  };

  const finishAnimation = (id: string) => {
    if (animationIdRef.current !== id) return;
    animationIdRef.current = null;
    setAnimation(null);
  };

  const clearGameProps = () => {
    setAnimation(null);
    animationIdRef.current = null;

    pendingPlayRef.current = null;

    setSelectedCard(null);
    setColorPickerOpen(false);
    setTopCardImpact(false);
  };

  const backToLobby = () => {
    setAnimation(null);
    animationIdRef.current = null;
    pendingPlayRef.current = null;

    setSelectedCard(null);
    setColorPickerOpen(false);
    setTopCardImpact(false);

    setGame(null);
    setError(null);
    setActionLoading(false);
  };

  const screen =
    game && game.winners.length >= Math.max(1, game.players.length - 1)
      ? "WINNERS"
      : game
        ? "PLAYING"
        : lobby
          ? "WAITING"
          : "LOADING";

  useEffect(() => {
    if (screen === "WINNERS") {
      clearGameProps();
      }
  }, [screen]);

  return (
    <div className="min-h-dvh overflow-hidden bg-[#0d0d16] text-white">
      <AnimatePresence mode="wait" initial={false}>
        {screen === "LOADING" && <LoadingScreen key="loading" />}

        {screen === "WAITING" && lobby && (
          <Lobby
            key="waiting"
            lobby={lobby}
            userId={user?.id}
            isHost={lobby.hostId === user?.id}
            loading={actionLoading}
            error={error}
            onStart={handleStartGame}
            onLeave={() => setLeaveConfirmOpen(true)}
          />
        )}

        {screen === "PLAYING" && game && (
          <GameBoard
            key="playing"
            game={game}
            animation={animation}
            topCardImpact={topCardImpact}
            opponentRefs={opponentRefs}
            deckRef={deckRef}
            topCardRef={topCardRef}
            myHandRef={myHandRef}
            onCardClick={handleCardClick}
            onDraw={handleDraw}
            onAnimationComplete={finishAnimation}
            onLeave={() => setLeaveConfirmOpen(true)}
          />
        )}

        {screen === "WINNERS" && game && (
          <Winners
            key="winners"
            game={game}
            onLeave={backToLobby}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {colorPickerOpen && (
          <ColorPicker
            onSelect={chooseColor}
            onClose={() => {
              setColorPickerOpen(false);
              setSelectedCard(null);
              pendingPlayRef.current = null;
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 10, x: "-50%" }}
            className="fixed bottom-5 left-1/2 z-[3000] w-[calc(100vw-6rem)] max-w-md rounded-xl border border-red-400/20 bg-red-500/10 px-5 py-3 text-sm text-red-300 text-center shadow-2xl backdrop-blur-xl"
            >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {leaveConfirmOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/60 p-5 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 15 }}
              className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#171722] p-6 shadow-2xl"
            >
              <h2 className="text-center text-xl font-black">
                Leave Room?
              </h2>

              <p className="mt-2 text-center text-sm text-white/40">
                Are you sure you want to leave the room?
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  onClick={() => setLeaveConfirmOpen(false)}
                  className="rounded-xl border border-white/10 py-3 text-sm font-semibold text-white/50 transition hover:bg-white/5 hover:text-white"
                >
                  No
                </button>

                <button
                  onClick={handleLeaveRoom}
                  className="rounded-xl bg-red-500 py-3 text-sm font-bold transition hover:bg-red-400"
                >
                  Yes
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ================================================================
   LOADING
   ================================================================ */

function LoadingScreen({
  key,
}: {
  key?: string;
}) {
  return (
    <motion.div
      className="flex min-h-dvh items-center justify-center"
      initial={{
        opacity: 0,
      }}
      animate={{
        opacity: 1,
      }}
      exit={{
        opacity: 0,
        scale: 0.98,
      }}
    >
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] px-10 py-8 text-center shadow-2xl backdrop-blur-xl">
        <img
          src={Logo}
          className="mx-auto mb-5 h-14"
          alt="UNO"
        />

        <div className="text-sm font-semibold text-cyan-300">
          Synchronizing game...
        </div>
      </div>
    </motion.div>
  );
}

/* ================================================================
   LOBBY
   ================================================================ */

function Lobby({
  lobby,
  userId,
  isHost,
  loading,
  error,
  onStart,
  onLeave,
}: {
  lobby: LobbyInfo;
  userId?: string;
  isHost: boolean;
  loading: boolean;
  error: string | null;
  onStart: () => void;
  onLeave: () => void;
}) {
  return (
    <motion.div
      className="min-h-dvh"
      initial={{
        opacity: 0,
        y: 20,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      exit={{
        opacity: 0,
        y: -20,
      }}
    >
      <nav className="flex items-center justify-between border-b border-white/5 bg-black/20 px-5 py-4">
        <button
          onClick={onLeave}
          className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/50 transition hover:bg-white/5 hover:text-white"
        >
          ← Leave
        </button>

        <span className="text-xs text-white/30">
          ROOM{" "}
          <b className="text-cyan-300">
            {lobby.roomId}
          </b>
        </span>
      </nav>

      <main className="mx-auto flex max-w-md flex-col px-4 py-12">
        <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-7 shadow-2xl backdrop-blur-2xl">
          <div className="mb-8 text-center">
            <img
              src={Logo}
              alt="UNO"
              className="mx-auto mb-4 h-16"
            />

            <h1 className="text-2xl font-black">
              Game Lobby
            </h1>

            <p className="mt-1 text-xs text-white/30">
              {lobby.players.length} /{" "}
              {lobby.maxPlayers} players
            </p>
          </div>

          <div className="space-y-2">
            {lobby.players.map(
              (player) => {
                const isMe =
                  player.playerId ===
                  userId;

                const isPlayerHost =
                  player.playerId ===
                  lobby.hostId;

                return (
                  <motion.div
                    layout
                    key={
                      player.playerId
                    }
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-black/20 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          player.isOnline
                            ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,.7)]"
                            : "bg-red-400"
                        }`}
                      />

                      <span
                        className={
                          isMe
                            ? "font-bold text-cyan-300"
                            : "text-white/70"
                        }
                      >
                        {
                          player.playerName.substring(0,1).toUpperCase() + player.playerName.substring(1, player.playerName.length)
                        }

                        {isMe && (
                          <span className="ml-1 text-[10px] text-white/30">
                            YOU
                          </span>
                        )}
                      </span>
                    </div>

                    {isPlayerHost && (
                      <span className="rounded bg-amber-400 px-2 py-1 text-[9px] font-black text-black">
                        HOST
                      </span>
                    )}
                  </motion.div>
                );
              }
            )}
          </div>

          <div className="mt-7">
            {isHost ? (
              <motion.button
                whileHover={{
                  scale: 1.015,
                }}
                whileTap={{
                  scale: 0.98,
                }}
                disabled={loading}
                onClick={onStart}
                className="w-full rounded-xl bg-gradient-to-r from-pink-500 to-orange-500 py-3.5 font-bold shadow-xl shadow-pink-500/20 disabled:opacity-50"
              >
                {loading
                  ? "Starting..."
                  : "⚔ Start Match"}
              </motion.button>
            ) : (
              <div className="rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3 text-center text-xs italic text-white/25">
                Waiting for host to start...
              </div>
            )}
          </div>
        </div>
      </main>
    </motion.div>
  );
}

/* ================================================================
   GAME BOARD
   ================================================================ */

function GameBoard({
  game,
  animation,
  topCardImpact,
  opponentRefs,
  deckRef,
  topCardRef,
  myHandRef,
  onCardClick,
  onDraw,
  onAnimationComplete,
  onLeave,
}: {
  game: GameInfo;
  animation: FlyingAnimation | null;
  topCardImpact: boolean;
  opponentRefs: React.MutableRefObject<
    Record<
      string,
      HTMLDivElement | null
    >
  >;
  deckRef: React.RefObject<HTMLDivElement>;
  topCardRef: React.RefObject<HTMLDivElement>;
  myHandRef: React.RefObject<HTMLDivElement>;
  onCardClick: (
    card: string,
    index: number,
    element: HTMLDivElement
  ) => void;
  onDraw: () => void;
  onAnimationComplete: (id: string) => void;
  onLeave: () => void
}) {
    const colorInfo: Record<string, { label: string; className: string }> = {
    r: {
      label: "Red",
      className: "bg-red-400 shadow-[0_0_18px_rgba(248,113,113,0.75)]",
    },
    g: {
      label: "Green",
      className: "bg-green-400 shadow-[0_0_18px_rgba(74,222,128,0.75)]",
    },
    b: {
      label: "Blue",
      className: "bg-blue-400 shadow-[0_0_18px_rgba(96,165,250,0.75)]",
    },
    y: {
      label: "Yellow",
      className: "bg-yellow-300 shadow-[0_0_18px_rgba(253,224,71,0.75)]",
    },
  };

  const activeColor =
    game.allowedColor &&
    game.allowedColor !== "-" &&
    colorInfo[game.allowedColor.toLowerCase()];

  const penalty = game.pendingPenalty;

  const isMyTurn =
    game.currentTurn === game.you;

  const opponents =
    game.players.filter(
      (player) =>
        player.playerId !==
        game.you
    );

  return (
    <motion.div
      className="flex h-dvh flex-col overflow-hidden"
      initial={{
        opacity: 0,
        scale: 0.98,
      }}
      animate={{
        opacity: 1,
        scale: 1,
      }}
      exit={{
        opacity: 0,
        scale: 0.98,
      }}
    >
      {/* TOP PLAYER BAR */}

      <div className="flex shrink-0 items-center justify-center gap-2 px-3 pt-4">
  {game.players.map((player, index) => {
    const active = player.playerId === game.currentTurn;
    const winner = game.winners.includes(player.playerId);

    return (
      <React.Fragment key={player.playerId}>
        {/* PLAYER */}
        <motion.div
          animate={{
            y: active ? [0, -3, 0] : 0,
            scale: active ? [1, 1.035, 1.02] : 1,
          }}
          transition={{
            duration: active ? 1.35 : 0.2,
            repeat: active ? Infinity : 0,
            ease: "easeInOut",
          }}
          className={`relative min-w-[82px] rounded-2xl border px-3 py-2.5 text-center backdrop-blur-xl ${
            active
              ? 
              player.playerId === game.you ? 
                  "border-emerald-400/50 bg-emerald-400/[0.10] shadow-[0_0_28px_rgba(52,211,153,0.18)]"
                : "border-red-400/50 bg-red-400/[0.10] shadow-[0_0_28px_rgba(52,211,153,0.18)]"
              : "border-white/10 bg-white/[0.035] shadow-[0_0_14px_rgba(255,255,255,0.025)]"
          }`}
        >
          <div
            className={`truncate text-[10px] font-bold ${
              active
                ? player.playerId === game.you ? "text-emerald-300" : "text-red-300"
                : "text-white/45"
            }`}
          >
            {player.playerName.substring(0,1).toUpperCase() + player.playerName.substring(1, player.playerName.length)}
            {winner && " 👑"}
          </div>

          {active && (
            <motion.div
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-1 text-[8px] font-black uppercase tracking-[0.18em] text-emerald-300
                ${active
                ? player.playerId === game.you ? "text-emerald-300" : "text-red-300"
                : "text-white/45"}
                `}
            >
              {player.playerId === game.you ? "Your Turn" : "Turn"}
            </motion.div>
          )}
        </motion.div>

        {/* DIRECTION ARROW */}
        {index < game.players.length - 1 && (
          <motion.div
            key={`direction-${game.direction}`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              type: "spring",
              stiffness: 350,
              damping: 22,
            }}
            className="flex h-10 w-10 shrink-0 items-center justify-center"
          >
            <span
              className={`select-none text-[32px] font-black leading-none ${
                game.direction === 1
                  ? "text-white/80 drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]"
                  : "text-white/80 drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]"
              }`}
            >
              {game.direction === 1 ? "→" : "←"}
            </span>
          </motion.div>
        )}
      </React.Fragment>
      );
    })}
  </div>

      {/* TABLE */}

      <div className="relative flex min-h-0 flex-1 flex-col px-3 pt-6">

        {/* OPPONENT HANDS */}

        <div className="flex shrink-0 justify-evenly gap-5">
          {opponents.map(
            (player) => (
              <OpponentHand
                key={
                  player.playerId
                }
                player={player}
                ref={(element) => {
                  opponentRefs.current[
                    player.playerId
                  ] = element;
                }}
              />
            )
          )}
        </div>

        {/* CENTER */}
        <div className="flex flex-1 flex-col items-center justify-center">

          {/* DECK + TOP CARD */}
          <div className="flex">
            <div className="flex items-center gap-7">

            {/* DECK */}

            <motion.button
              ref={deckRef}
              onClick={onDraw}
              disabled={!isMyTurn}
              whileHover={
                isMyTurn
                  ? {
                      y: -5,
                      scale: 1.03,
                    }
                  : undefined
              }
              whileTap={
                isMyTurn
                  ? {
                      scale: 0.93,
                      y: 2,
                    }
                  : undefined
              }
              animate={
                isMyTurn
                  ? {
                      y: [0, -2, 0],
                      rotate: [0, -0.5, 0.5, 0],
                    }
                  : {
                      y: 0,
                      rotate: 0,
                    }
              }
              transition={{
                duration: 1.8,
                repeat: isMyTurn ? Infinity : 0,
                repeatDelay: 1.2,
                ease: "easeInOut",
              }}
              className="rounded-xl disabled:cursor-default disabled:opacity-70"
            >
              <UnoCard
                card="card_back"
                width={78}
              />
            </motion.button>

            {/* TOP CARD */}

            <motion.div
              ref={topCardRef}
              animate={
                topCardImpact
                  ? {
                      scale: [1, 1.055, 0.985, 1],
                      rotate: [0, -2.2, 1.4, 0],
                      y: [0, -4, 2, 0],
                    }
                  : {
                      scale: 1,
                      rotate: 0,
                      y: 0,
                    }
              }
              transition={{
                duration: 0.34,
                times: [0, 0.28, 0.62, 1],
                ease: "easeOut",
              }}
            >
              <UnoCard
                card={
                  game.topCard
                }
                width={78}
              />
            </motion.div>
            </div>
          </div>
          
          {/* COLOR AND PENALITY INDICATOR */}
          <AnimatePresence mode="popLayout">
            {(activeColor || penalty !== 0) && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{
                  type: "spring",
                  stiffness: 420,
                  damping: 28,
                }}
                className="mb-2 m-5 flex min-h-9 items-center justify-center gap-3"
              >
                {/* ALLOWED COLOR */}
                {activeColor && (
                  <motion.div
                    layout
                    className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.045] px-3 py-1.5 shadow-lg backdrop-blur-xl"
                  >
                    <motion.span
                      key={activeColor.label}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className={`h-3 w-3 rounded-full ${activeColor.className}`}
                    />

                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/45">
                      Color
                    </span>

                    <span className="text-[11px] font-black text-white/80">
                      {activeColor.label}
                    </span>
                  </motion.div>
                )}

                {/* PENALTY */}
                {penalty !== 0 && (
                  <motion.div
                    layout
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center gap-2 rounded-full border border-orange-400/20 bg-orange-400/[0.07] px-3 py-1.5 shadow-[0_0_20px_rgba(251,146,60,0.08)] backdrop-blur-xl"
                  >
                    <span className="text-sm">⚡</span>

                    <span className="text-[10px] font-bold uppercase tracking-wider text-orange-300/60">
                      Penalty
                    </span>

                    <motion.span
                      key={penalty}
                      initial={{ scale: 1.35, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-sm font-black text-orange-300"
                    >
                      +{penalty}
                    </motion.span>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          
        </div>

        {/* EXIT GAME */}
        <div className="flex items-center justify-center py-2">
          <button
            onClick={onLeave}
            className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/40 transition hover:border-red-400/20 hover:bg-red-400/[0.06] hover:text-red-300"
          >
            Exit Game
          </button>
        </div>

        {/* TURN MESSAGE */}

        <AnimatePresence
          mode="wait"
        >
          <motion.div
            key={game.currentTurn}
            initial={{
              opacity: 0,
              y: 5,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            className={`mb-2 text-center text-xs font-semibold ${
              isMyTurn
                ? "text-emerald-300"
                : "text-white/35"
            }`}
          >
            {isMyTurn
              ? "Tap on a card to play"
              : `${
                  (game.players.find(
                    (p) =>
                      p.playerId ===
                      game.currentTurn
                  )?.playerName ||
                  "Opponent")
                } is playing`}
          </motion.div>
        </AnimatePresence>

        {/* PLAYER HAND */}

        <PlayerHand
          ref={myHandRef}
          cards={game.cards}
          disabled={
            !isMyTurn ||
            !!animation
          }
          onCardClick={
            onCardClick
          }
        />
      </div>

      {/* FLYING CARD */}

      <AnimatePresence>
        {animation && (
          <FlyingCard
            key={animation.id}
            animation={
              animation
            }
            onComplete={
              onAnimationComplete
            }
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ================================================================
   OPPONENT HAND
   ================================================================ */

const OpponentHand =
  forwardRef<
    HTMLDivElement,
    {
      player: Player;
    }
  >(function OpponentHand(
    { player },
    ref
  ) {
    const visible =
      Math.min(
        player.cardCount,
        7
      );

    return (
      <div
        ref={ref}
        className="flex min-w-28 flex-col items-center"
      >
        <div className="mb-1 flex items-center gap-1.5">
          <span className="max-w-24 truncate text-[11px] font-bold text-white/60">
            {
              player.playerName.substring(0,1).toUpperCase() + player.playerName.substring(1, player.playerName.length)
            }
          </span>

          {/* <span
            className={`h-1.5 w-1.5 rounded-full ${
              player.isOnline
                ? "bg-emerald-400"
                : "bg-red-400"
            }`}
          /> */}
        </div>

        <div className="relative flex h-14 justify-center pl-4">
          {Array.from({
            length: visible,
          }).map(
            (_, index) => (
              <motion.div
                key={index}
                className="relative shrink-0"
                style={{
                  width: 40,
                  marginLeft:
                    index === 0
                      ? 0
                      : -27,
                  zIndex: index,
                }}
                animate={{
                  rotate:
                    (index -
                      (visible -
                        1) /
                        2) *
                    2,
                }}
              >
                <UnoCard
                  card="card_back"
                  width={42}
                />
              </motion.div>
            )
          )}

          <motion.div
            key={player.cardCount}
            initial={{
              scale: 1.45,
              y: -2,
              opacity: 0.6,
            }}
            animate={{
              scale: 1,
              y: 0,
              opacity: 1,
            }}
            transition={{
              type: "spring",
              stiffness: 520,
              damping: 22,
              mass: 0.5,
            }}
            className="absolute left-1/2 top-2 z-50 flex h-7 min-w-7 -translate-x-1/2 items-center justify-center rounded-full border border-white/70 bg-black/80 px-1.5 text-[10px] font-black"
          >
            {player.cardCount}
          </motion.div>
        </div>
      </div>
    );
  });

/* ================================================================
   PLAYER HAND
   ================================================================ */

const PlayerHand =
  forwardRef<
    HTMLDivElement,
    {
      cards: string[];
      disabled: boolean;
      onCardClick: (
        card: string,
        index: number,
        element: HTMLDivElement
      ) => void;
    }
  >(function PlayerHand(
    {
      cards,
      disabled,
      onCardClick,
    },
    ref
  ) {
    return (
      <div
        ref={ref}
        className="w-full overflow-x-auto overflow-y-hidden px-2 pb-4 pt-2"
      >
        <div className="flex min-w-max items-end justify-center px-4">
          {cards.map(
            (card, index) => {
              return (
                <motion.div
                  key={`${card}-${index}`}
                  layout
                  data-card-index={
                    index
                  }
                  onClick={(event) => {
                    if (disabled) return;

                    onCardClick(
                      card,
                      index,
                      event.currentTarget
                    );
                  }}
                  initial={{
                    opacity: 0,
                    y: 28,
                    scale: 0.88,
                    rotate: index % 2 ? 2 : -2,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    rotate: 0,
                  }}
                  whileHover={
                    disabled
                      ? undefined
                      : {
                          y: -18,
                          scale: 1.055,
                          rotate: 0,
                          zIndex: 100,
                          transition: {
                            type: "spring",
                            stiffness: 520,
                            damping: 26,
                          },
                        }
                  }
                  whileTap={
                    disabled
                      ? undefined
                      : {
                          y: -8,
                          scale: 0.965,
                          rotate: index % 2 ? -1 : 1,
                          transition: {
                            duration: 0.08,
                          },
                        }
                  }
                  transition={{
                    layout: {
                      type: "spring",
                      stiffness: 360,
                      damping: 28,
                      mass: 0.65,
                    },
                    type: "spring",
                    stiffness: 430,
                    damping: 27,
                    mass: 0.55,
                  }}
                  className={`relative shrink-0 cursor-pointer select-none ${
                    disabled
                      ? "cursor-default brightness-75"
                      : ""
                  }`}
                  style={{
                    width: 72,
                    height: 104,
                    marginLeft:
                      index === 0
                        ? 0
                        : -23,
                  }}
                >
                  <UnoCard
                    card={card}
                    width={72}
                  />

                </motion.div>
              );
            }
          )}
        </div>
      </div>
    );
  });

/* ================================================================
   FLYING CARD
   ================================================================ */

function FlyingCard({
  animation,
  onComplete,
}: {
  animation: FlyingAnimation;
  onComplete: (id: string) => void;
}) {
  const { from, to, card, type } = animation;

  const width = 70;
  const height = 100;

  const startX = from.left + from.width / 2 - width / 2;
  const startY = from.top + from.height / 2 - height / 2;
  const endX = to.left + to.width / 2 - width / 2;
  const endY = to.top + to.height / 2 - height / 2;

  const dx = endX - startX;
  const dy = endY - startY;
  const distance = Math.hypot(dx, dy);

  const duration = Math.min(
    0.72,
    Math.max(0.42, 0.38 + distance / 1500)
  );

  const forward = dx >= 0 ? 1 : -1;

  // A real card toss: quick lift, controlled arc, slight spin,
  // then a soft settle into the destination.
  const lift =
    type === "PLAY"
      ? Math.min(125, Math.max(55, distance * 0.22))
      : Math.min(75, Math.max(30, distance * 0.12));

  const midX = startX + dx * 0.5;
  const midY = startY + dy * 0.5 - lift;

  const shadowOpacity = type === "PLAY" ? 0.52 : 0.4;

  return (
    <motion.div
      initial={{
        x: startX,
        y: startY,
        scale: 0.9,
        rotate: 0,
        opacity: 0.98,
      }}
      animate={{
        x: [startX, startX + dx * 0.18, midX, startX + dx * 0.82, endX],
        y: [startY, startY - lift * 0.52, midY, endY - lift * 0.2, endY],
        scale: [0.9, 1.04, 1.075, 1.025, 0.96, 1],
        rotate: [0, -8 * forward, 10 * forward, -5 * forward, 2 * forward, 0],
        opacity: [0.98, 1, 1, 1, 1, 0.98],
      }}
      transition={{
        duration,
        times: [0, 0.16, 0.5, 0.78, 0.93, 1],
        ease: "easeInOut",
      }}
      onAnimationComplete={() => onComplete(animation.id)}
      className="pointer-events-none fixed left-0 top-0 z-[2000]"
      style={{
        width,
        height,
        transformOrigin: "50% 50%",
        filter: `drop-shadow(0 16px 18px rgba(0,0,0,${shadowOpacity}))`,
        willChange: "transform, opacity",
      }}
    >
      <motion.div
        animate={{
          rotateY: type === "DRAW" && card !== "card_back"
            ? [0, 0, 180, 360]
            : 0,
        }}
        transition={{
          duration: Math.min(0.62, duration),
          times: [0, 0.48, 0.72, 1],
          ease: "easeInOut",
        }}
        style={{
          width: "100%",
          height: "100%",
          transformStyle: "preserve-3d",
        }}
      >
        <UnoCard
          card={type === "DRAW" ? card : card}
          width={width}
        />
      </motion.div>
    </motion.div>
  );
}

/* ================================================================
   COLOR PICKER
   ================================================================ */

function ColorPicker({
  onSelect,
  onClose,
}: {
  onSelect: (
    color: string
  ) => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{
        opacity: 0,
      }}
      animate={{
        opacity: 1,
      }}
      exit={{
        opacity: 0,
      }}
      className="fixed inset-0 z-[2500] flex items-center justify-center bg-black/60 p-5 backdrop-blur-md"
    >
      <motion.div
        initial={{
          opacity: 0,
          scale: 0.8,
          y: 20,
        }}
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
        }}
        exit={{
          opacity: 0,
          scale: 0.9,
        }}
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 24,
        }}
        className="w-full max-w-sm rounded-[2rem] border border-white/10 bg-[#171722] p-6 shadow-2xl"
      >
        <h2 className="text-center text-xl font-black">
          Choose a color
        </h2>

        <p className="mt-1 text-center text-xs text-white/30">
          Select the color for your
          power card
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          {COLOR_OPTIONS.map(
            (color) => (
              <motion.button
                key={color.id}
                whileHover={{
                  scale: 1.04,
                }}
                whileTap={{
                  scale: 0.95,
                }}
                onClick={() =>
                  onSelect(
                    color.id
                  )
                }
                className={`rounded-2xl px-4 py-5 font-black transition ${color.className}`}
              >
                {color.label}
              </motion.button>
            )
          )}
        </div>

        <button
          onClick={onClose}
          className="mt-4 w-full rounded-xl border border-white/10 py-3 text-sm text-white/40 hover:bg-white/5 hover:text-white"
        >
          Cancel
        </button>
      </motion.div>
    </motion.div>
  );
}

/* ================================================================
   WINNERS
   ================================================================ */

function Winners({
  game,
  onLeave,
}: {
  game: GameInfo;
  onLeave: () => void;
}) {
  return (
    <motion.div
      className="flex min-h-dvh items-center justify-center px-5"
      initial={{
        opacity: 0,
        scale: 0.94,
      }}
      animate={{
        opacity: 1,
        scale: 1,
      }}
      exit={{
        opacity: 0,
      }}
    >
      <div className="w-full max-w-lg rounded-[2rem] border border-white/10 bg-white/[0.04] p-8 shadow-2xl backdrop-blur-2xl">
        <motion.div
          initial={{
            scale: 0,
            rotate: -12,
          }}
          animate={{
            scale: 1,
            rotate: 0,
          }}
          transition={{
            type: "spring",
            stiffness: 220,
            damping: 15,
          }}
          className="mb-4 text-center text-6xl"
        >
          🏆
        </motion.div>

        <h1 className="text-center text-3xl font-black">
          Game Over
        </h1>

        <p className="mt-1 text-center text-xs text-white/30">
          Final standings
        </p>

        <div className="mt-8 space-y-3">
          {game.winners.map(
            (winnerId, index) => {
              const player =
                game.players.find(
                  (p) =>
                    p.playerId ===
                    winnerId
                );

              return (
                <motion.div
                  key={winnerId}
                  initial={{
                    opacity: 0,
                    x: 30,
                  }}
                  animate={{
                    opacity: 1,
                    x: 0,
                  }}
                  transition={{
                    delay:
                      index * 0.1,
                  }}
                  className={`flex items-center gap-4 rounded-2xl border px-5 py-4 ${
                    index === 0
                      ? "border-amber-300/40 bg-amber-300/10"
                      : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/30 text-sm font-black">
                    {index === 0
                      ? "👑"
                      : `#${index + 1}`}
                  </div>

                  <div>
                    <div className="font-bold">
                      {player?.playerName ??
                        winnerId}
                    </div>

                    {index === 0 && (
                      <div className="text-xs text-amber-300">
                        Winner
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            }
          )}
        </div>

        <button
          onClick={onLeave}
          className="mt-8 w-full rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-semibold text-white/50 transition hover:bg-white/10 hover:text-white"
        >
          Back to lobby
        </button>
      </div>
    </motion.div>
  );
}