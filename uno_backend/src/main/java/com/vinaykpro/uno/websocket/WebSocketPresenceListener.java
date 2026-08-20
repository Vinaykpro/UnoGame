package com.vinaykpro.uno.websocket;

import com.vinaykpro.uno.service.GameService;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.web.socket.messaging.SessionSubscribeEvent;

import java.security.Principal;
import java.util.UUID;

@Component
public class WebSocketPresenceListener {

    private final WebSocketSessionRegistry registry;
    private final GameService gameService;

    public WebSocketPresenceListener(
            WebSocketSessionRegistry registry,
            GameService gameService
    ) {
        this.registry = registry;
        this.gameService = gameService;
    }

    @EventListener
    public void onSubscribe(SessionSubscribeEvent event) {

        StompHeaderAccessor accessor =
                StompHeaderAccessor.wrap(event.getMessage());

        Principal principal = accessor.getUser();

        if (principal == null) {
            return;
        }

        String destination = accessor.getDestination();

        if (destination == null) {
            return;
        }

        String prefix = "/topic/game/";

        if (!destination.startsWith(prefix)) {
            return;
        }

        String roomId = destination.substring(prefix.length());

        UUID userId = UUID.fromString(principal.getName());

        System.out.println("USER: "+userId+" SUBSCRIBED TO GAME "+destination);

        String sessionId = accessor.getSessionId();

        // Verify membership here
        if (!gameService.isPlayerInRoom(userId, roomId)) {
            return;
        }

        registry.register(
                userId,
                sessionId,
                roomId
        );

        if(gameService.getGameStatus(userId,roomId).getGameStatus().equals("WAITING"))
            gameService.broadcastRefresh(userId, roomId);
    }

    @EventListener
    public void onDisconnect(SessionDisconnectEvent event) {

        StompHeaderAccessor accessor =
                StompHeaderAccessor.wrap(event.getMessage());

        Principal principal = accessor.getUser();

        if (principal == null) {
            return;
        }

        UUID userId = UUID.fromString(principal.getName());

        String sessionId = accessor.getSessionId();

        var session = registry.get(userId);

        if (session == null ||
                !session.sessionId().equals(sessionId)) {
            return;
        }

        String roomId = session.roomId();

        registry.remove(userId, sessionId);

        System.out.println("USER: "+userId+" Left the game "+roomId);

        if(gameService.getGameStatus(userId,roomId).getGameStatus().equals("WAITING"))
            gameService.broadcastRefresh(userId, roomId);
    }
}