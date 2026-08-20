package com.vinaykpro.uno.api;

import com.vinaykpro.uno.dto.PlayCardRequest;
import com.vinaykpro.uno.service.GameService;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestBody;

import java.security.Principal;
import java.util.UUID;

@Controller
public class WebSocketController {
    private final GameService gameService;

    public WebSocketController(GameService gameService) {
        this.gameService = gameService;
    }

    @MessageMapping("/game/{roomId}/start")
    public void startGame(
            @DestinationVariable String roomId,
            Principal principal
    ) {
        UUID userId = UUID.fromString(principal.getName());
        gameService.startGame(userId, roomId);
    }

    @MessageMapping("/game/{roomId}/play")
    public void playCard(@DestinationVariable String roomId,
                         @RequestBody PlayCardRequest request,
                         Principal principal) {
        UUID userId = UUID.fromString(principal.getName());
        gameService.playCard(userId, roomId, request);
    }

    @MessageMapping("/game/{roomId}/draw")
    public void drawCard(
            @DestinationVariable String roomId,
            Principal principal) {
        UUID userId = UUID.fromString(principal.getName());
        gameService.drawCard(userId, roomId);
    }

    @MessageMapping("/game/{roomId}/react")
    public void react(@DestinationVariable String roomId) {
//        gameService.react(gameId);
    }
}
