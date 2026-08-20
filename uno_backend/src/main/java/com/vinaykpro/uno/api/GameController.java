package com.vinaykpro.uno.api;

import com.vinaykpro.uno.dto.ActiveGameInfo;
import com.vinaykpro.uno.dto.ActiveGameStatus;
import com.vinaykpro.uno.dto.GameRequest;
import com.vinaykpro.uno.dto.GameResponse;
import com.vinaykpro.uno.service.GameService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/games")
public class GameController {
    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @PostMapping
    public GameResponse createGame(@RequestBody GameRequest gameRequest, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());
        System.out.println(":::::INSIDE THE CREATE GAME ENDPOINT METHOD");
        return gameService.createGame(userId, gameRequest.getGameType(), gameRequest.getMaxPlayers());
    }

    @GetMapping
    public List<GameResponse> getGames(Authentication authentication) {
        System.out.println(":::::INSIDE THE CREATE GAME ENDPOINT METHOD");
        UUID userId = UUID.fromString(authentication.getName());
        return gameService.getGames(userId);
    }

    @PostMapping("/{gameId}/join")
    @ResponseStatus(HttpStatus.CREATED)
    public HttpStatus joinGame(@PathVariable String gameId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());
        return gameService.joinGame(userId, gameId);
    }

    @PostMapping("/{gameId}/exit")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public HttpStatus exitGame(@PathVariable String gameId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());
        return gameService.exitGame(userId, gameId);
    }

    @GetMapping("/{gameId}/status")
    public ActiveGameStatus getGameStatus(@PathVariable String gameId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());
        return gameService.getGameStatus(userId, gameId);
    }

    @GetMapping("/{gameId}/info")
    public ActiveGameInfo getGameInfo(@PathVariable String gameId, Authentication authentication) {
        UUID userId = UUID.fromString(authentication.getName());
        return gameService.getGameInfo(userId, gameId);
    }
}