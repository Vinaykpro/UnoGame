package com.vinaykpro.uno.service;

import com.vinaykpro.uno.dto.*;
import com.vinaykpro.uno.entity.Game;
import com.vinaykpro.uno.entity.GamePlayer;
import com.vinaykpro.uno.entity.User;
import com.vinaykpro.uno.game.GameState;
import com.vinaykpro.uno.redis.RedisGameSyncService;
import com.vinaykpro.uno.repository.GamePlayerRepository;
import com.vinaykpro.uno.repository.GameRepository;
import com.vinaykpro.uno.repository.UserRepository;
import com.vinaykpro.uno.websocket.WebSocketEvent;
import com.vinaykpro.uno.websocket.WebSocketEventType;
import com.vinaykpro.uno.websocket.WebSocketSessionRegistry;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class GameService {
    private final UserRepository userRepository;
    private final GameRepository gameRepository;
    private final GamePlayerRepository gamePlayerRepository;

    private final SimpMessagingTemplate messagingTemplate;

    private final WebSocketSessionRegistry sessionRegistry;

    private final RedisGameSyncService redisSync;

    // private final Map<String, GameState> activeGames;


    public GameService(
            UserRepository userRepository,
            GameRepository gameRepository,
            GamePlayerRepository gamePlayerRepository,
            SimpMessagingTemplate messagingTemplate,
            WebSocketSessionRegistry sessionRegistry,
            RedisGameSyncService redisSync
    ) {
        this.userRepository = userRepository;
        this.gameRepository = gameRepository;
        this.gamePlayerRepository = gamePlayerRepository;
        this.messagingTemplate = messagingTemplate;
        this.sessionRegistry = sessionRegistry;
        this.redisSync = redisSync;

        // this.activeGames = new HashMap<>();
    }

    @Transactional
    public GameResponse createGame(UUID userId, int gameType, int maxPlayers) {
        System.out.println("::: GAME CREATION REQUEST");
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("User not found"));

        GamePlayer player = gamePlayerRepository.findByUserId(userId);
        if(player != null) throw new UnsupportedOperationException("User already in a room");

        Instant timestamp = Instant.now();

        String roomId = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();

        Game game = new Game(
                roomId,
                userId,
                gameType,
                "WAITING",
                maxPlayers,
                timestamp
        );


        System.out.println("::: GAME CREDTED "+roomId);

        game = gameRepository.saveAndFlush(game);

        System.out.println("::: GAME SAVED "+roomId);

        GamePlayer player1 = new GamePlayer(
                game,
                user,
                1,
                timestamp
        );

        gamePlayerRepository.saveAndFlush(player1);
        return new GameResponse("CREATED", roomId, user.getUsername(), gameType, maxPlayers, timestamp);
    }

    public List<GameResponse> getGames(UUID userId) {

        userRepository.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("User not found"));

        GamePlayer player = gamePlayerRepository.findByUserId(userId);
        if(player != null) {
            String gameId = player.getGame().getId();
            Game game = gameRepository.findById(gameId).orElse(null);
            if(game != null) {
                throw new UnsupportedOperationException("Already in room "+gameId);
            }
        }

        List<Game> games = gameRepository.findByStatus("WAITING");
        List<GameResponse> freeGames = new ArrayList<>();

        for(Game g : games) {
            userRepository.findById(g.getHostId()).ifPresent(host -> freeGames.add(
                    new GameResponse(
                            "AVAILABLE",
                            g.getId(),
                            host.getUsername(),
                            g.getGameType(),
                            g.getMaxPlayers(),
                            g.getCreatedAt()
                    )
            ));
        }
        return freeGames;
    }

    @Transactional
    public ActiveGameStatus getGameStatus(UUID userId, String gameId) {
        GameState activeGame = redisSync.getGame(gameId);

        Game game = gameRepository.findById(gameId)
                .orElseThrow(() -> new NoSuchElementException("Game not found"));

        if(activeGame != null) {
            for(PlayerInfo p : activeGame.getPlayers()) {
                if(p.getPlayerId().equals(userId)) {
                    return new ActiveGameStatus(
                            activeGame.getRoomId(),
                            game.getHostId(),
                            game.getMaxPlayers(),
                            game.getGameType(),
                            game.getStatus(),
                            activeGame.getPlayers()
                    );
                }
            }
        }

        List<PlayerInfo> playersInfo = getRoomPlayers(gameId);
        boolean isPlayerInThisRoom = false;
        for(PlayerInfo p : playersInfo) {
            if (p.getPlayerId().equals(userId)) {
                isPlayerInThisRoom = true;
                break;
            }
        }
        if(!isPlayerInThisRoom) throw new UnsupportedOperationException("Player does not belong to this room");

        return new ActiveGameStatus(
                gameId,
                game.getHostId(),
                game.getMaxPlayers(),
                game.getGameType(),
                game.getStatus(),
                playersInfo
        );
    }

    @Transactional
    public ActiveGameInfo getGameInfo(UUID userId, String gameId) {
        GameState activeGame = redisSync.getGame(gameId);

        gameRepository.findById(gameId)
                .orElseThrow(() -> new NoSuchElementException("Game not found"));

        if(activeGame != null) {
            List<PlayerInfo> players = new ArrayList<>();

            for(PlayerInfo p : activeGame.getPlayers()) {
                players.add(new PlayerInfo(
                        p.getPlayerId(),
                        p.getPlayerName(),
                        sessionRegistry.isOnline(p.getPlayerId()),
                        activeGame.getPlayerCards().get(p.getPlayerId()).size()));
            }

            return new ActiveGameInfo(
                    activeGame.getRoomId(),
                    userId,
                    players,
                    activeGame.getPlayerCards().get(userId),
                    activeGame.getTopCard(),
                    activeGame.getAllowedColor(),
                    activeGame.getCurrentTurn(),
                    activeGame.getDirection(),
                    activeGame.getPendingPenalty(),
                    activeGame.getWinners());
        }
        throw new UnsupportedOperationException("Game not started yet");
    }

    @Transactional
    public HttpStatus joinGame(UUID userId, String gameId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("User not found"));

        Game game = gameRepository.findById(gameId)
                .orElseThrow(() -> new NoSuchElementException("Game not found"));

        GamePlayer player = gamePlayerRepository.findByUserId(userId);
        if(player != null) {
            if (player.getGame().getId().equals(gameId))
                return HttpStatus.ALREADY_REPORTED;
            throw new IllegalStateException("Player already in another room");
        }

        int playerCount = gamePlayerRepository.countByGameId(gameId);

        if(playerCount >= game.getMaxPlayers()) {
            throw new UnsupportedOperationException("Room already full");
        }

        GamePlayer playerX = new GamePlayer(
                game,
                user,
                playerCount + (int) (Math.random() * 100),
                Instant.now()
        );

        gamePlayerRepository.save(playerX);

        redisSync.sendToRoom(
                gameId,
                new WebSocketEvent(
                        WebSocketEventType.REFRESH_LOBBY,
                        getGameStatus(userId, gameId)
                )
        );
        // messagingTemplate.convertAndSend(
        //         "/topic/game/" + gameId,
        //         new WebSocketEvent(
        //                 WebSocketEventType.REFRESH_LOBBY,
        //                 getGameStatus(userId, gameId)
        //         )
        // );

        return HttpStatus.CREATED;
    }

    @Transactional
    public HttpStatus exitGame(UUID userId, String gameId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("User not found"));

        Game game = gameRepository.findById(gameId)
                .orElseThrow(() -> new NoSuchElementException("Game not found"));

        GamePlayer player = gamePlayerRepository.findByUserId(userId);
        if(player == null)
            throw new IllegalStateException("Player already left room");

        if (player.getGame().getId().equals(gameId)) { // same game

            UUID hostId = game.getHostId();

            if (hostId.equals(userId)) {
                gamePlayerRepository.deleteByGameId(gameId);
                gameRepository.delete(game);
                redisSync.removeGame(gameId);
                hostId = null;
            } else {
                gamePlayerRepository.deleteByUserId(player.getUser().getId());
            }

            redisSync.sendToRoom(
                    gameId,
                    new WebSocketEvent(
                            WebSocketEventType.REFRESH_LOBBY,
                            hostId != null && !hostId.equals(userId)
                                    ? getGameStatus(hostId, gameId)
                                    : "Host left, the room had been closed"
                    )
            );
            // messagingTemplate.convertAndSend(
            //         "/topic/game/" + gameId,
            //         new WebSocketEvent(
            //                 WebSocketEventType.REFRESH_LOBBY,
            //                 hostId != null && !hostId.equals(userId) ? getGameStatus(hostId, gameId) : "Host left, the room had been closed"
            //         )
            // );
        }

        return HttpStatus.CREATED;
    }

    @Transactional
    public void startGame(UUID userId, String gameId) {
        Game game = gameRepository.findById(gameId)
                .orElseThrow(() -> new NoSuchElementException("Game not found"));

        if(!game.getHostId().equals(userId)) {
            throw new UnsupportedOperationException("Player is not the host to start");
        }

        List<PlayerInfo> players = getRoomPlayers(gameId);

        if(players.size() != game.getMaxPlayers()) {
            redisSync.sendToRoom(
                    gameId,
                    new WebSocketEvent(WebSocketEventType.INVALID_MOVE, "Not enough players to start")
            );
            // messagingTemplate.convertAndSend(
            //         "/topic/game/" + gameId,
            //         new WebSocketEvent(
            //                 WebSocketEventType.INVALID_MOVE,
            //                 "Not enough players to start"
            //         )
            // );
            throw new UnsupportedOperationException("Not enough players to start");
        }

        GameState gameObject = new GameState(
                gameId,
                players,
                5 + game.getGameType() * 5
        );

        gameObject.initGame();

        redisSync.saveGame(gameId, gameObject);
        // activeGames.put(gameId ,gameObject);

        game.setStatus("PLAYING");
        gameRepository.save(game);

        redisSync.sendToRoom(
                gameId,
                new WebSocketEvent(WebSocketEventType.GAME_STARTED, null)
        );
        // messagingTemplate.convertAndSend(
        //         "/topic/game/" + gameId,
        //         new WebSocketEvent(
        //                 WebSocketEventType.GAME_STARTED,
        //                 null
        //         )
        // );
    }

    public boolean isPlayerInRoom(UUID userId, String roomId) {
        GameState activeGame = redisSync.getGame(roomId);//activeGames.getOrDefault(roomId, null);

        if(activeGame != null) {
            for (PlayerInfo gp : activeGame.getPlayers())
                if(userId.equals(gp.getPlayerId())) return true;
        } else {
            List<GamePlayer> players = gamePlayerRepository.findByGameId(roomId);
            for(GamePlayer gp : players) {
                if(userId.equals(gp.getUser().getId())) return true;
            }
        }
        return false;
    }

    @Transactional
    public List<PlayerInfo> getRoomPlayers(String roomId) {
        GameState activeGame = redisSync.getGame(roomId);
        if(activeGame != null) {
            List<PlayerInfo> players = activeGame.getPlayers();
            for (var p : players) {
                p.setOnline(sessionRegistry.isOnline(p.getPlayerId()));
            }
            return players;
        }

        List<GamePlayer> players = gamePlayerRepository.findByGameId(roomId);
        players.sort(Comparator.comparingInt(GamePlayer::getPosition));

        List<PlayerInfo> playersInfo = new ArrayList<>();
        for (var p : players) {
            UUID playerId = p.getUser().getId();
            String playerName = p.getUser().getUsername();
            playersInfo.add(
                    new PlayerInfo(
                            playerId,
                            playerName,
                            sessionRegistry.isOnline(playerId),
                            0
                    )
            );
        }
        return playersInfo;
    }

    @Transactional
    public void broadcastRefresh(UUID userId, String roomId) {
        var players = getRoomPlayers(roomId);

        redisSync.sendToRoom(
            roomId,
            new WebSocketEvent(
                WebSocketEventType.REFRESH_LOBBY,
                getGameStatus(userId, roomId)
            )
        );
        // messagingTemplate.convertAndSend(
        //         "/topic/game/" + roomId,
        //         new WebSocketEvent(
        //                 WebSocketEventType.REFRESH_LOBBY,
        //                 getGameStatus(userId, roomId)
        //         )
        // );
    }

    public void playCard(UUID userId, String roomId, PlayCardRequest card) {
        GameState game = redisSync.getGame(roomId);
        if(game != null) {
            PlayCardResponse res = game.playCard(userId, card);
            if(res != null) {
                // messagingTemplate.convertAndSend(
                //         "/topic/game/" + roomId,
                //         new WebSocketEvent(
                //                 WebSocketEventType.CARD_PLAYED,
                //                 res
                //         )
                // );
                if (game.getPlayers().size() - 1 == game.getWinners().size()) {
                    game.initGame();
                    Game thisGame = gameRepository.findById(roomId).orElse(null);
                    if (thisGame != null) {
                        System.out.println("::::: GAME OVER :::::");
                        redisSync.removeGame(roomId);
                        thisGame.setStatus("WAITING");
                        gameRepository.save(thisGame);
                    }
                } else {
                    redisSync.saveGame(roomId, game);
                }
                redisSync.sendToRoom(
                        roomId,
                        new WebSocketEvent(WebSocketEventType.CARD_PLAYED, res)
                );
                return;
            }
        }
        redisSync.sendToUser(
                userId,
                new WebSocketEvent(WebSocketEventType.INVALID_MOVE, null)
        );
        // messagingTemplate.convertAndSendToUser(
        //         userId.toString(),
        //         "/queue/game",
        //         new WebSocketEvent(
        //                 WebSocketEventType.INVALID_MOVE,
        //                 null
        //         )
        // );
    }

    public void drawCard(UUID userId, String roomId) {
        GameState game = redisSync.getGame(roomId);
        if(game != null) {
            DrawCardResponse res = game.drawCard(userId);
            if(res != null) {
                redisSync.saveGame(roomId, game);
                redisSync.sendToUser(
                        userId,
                        new WebSocketEvent(WebSocketEventType.CARD_DRAWN, res)
                );

                // Broadcast public draw event (with cards stripped) to the room
                res.setCards(null);
                redisSync.sendToRoom(
                        roomId,
                        new WebSocketEvent(WebSocketEventType.CARD_DRAWN, res)
                );
                // messagingTemplate.convertAndSendToUser(
                //         userId.toString(),
                //         "/queue/game",
                //         new WebSocketEvent(
                //                 WebSocketEventType.CARD_DRAWN,
                //                 res
                //         )
                // );
                // res.setCards(null);
                // messagingTemplate.convertAndSend(
                //         "/topic/game/" + roomId,
                //         new WebSocketEvent(
                //                 WebSocketEventType.CARD_DRAWN,
                //                 res
                //         )
                // );
                return;
            }
        }
        redisSync.sendToRoom(
                roomId,
                new WebSocketEvent(WebSocketEventType.INVALID_MOVE, null)
        );
        // messagingTemplate.convertAndSend(
        //         "/topic/game/" + roomId,
        //         new WebSocketEvent(
        //                 WebSocketEventType.INVALID_MOVE,
        //                 null
        //         )
        // );
    }
}
