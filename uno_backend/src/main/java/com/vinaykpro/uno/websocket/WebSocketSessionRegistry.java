package com.vinaykpro.uno.websocket;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class WebSocketSessionRegistry {

    private final Map<UUID, SessionInfo> sessions =
            new ConcurrentHashMap<>();

    public void register(UUID userId, String sessionId, String roomId) {
        sessions.put(
                userId,
                new SessionInfo(sessionId, roomId)
        );
    }

    public SessionInfo get(UUID userId) {
        return sessions.get(userId);
    }

    public boolean isOnline(UUID userId) {
        return sessions.containsKey(userId);
    }

    public void remove(UUID userId, String sessionId) {
        sessions.computeIfPresent(userId, (id, session) ->
                session.sessionId().equals(sessionId)
                        ? null
                        : session
        );
    }

    public record SessionInfo(
            String sessionId,
            String roomId
    ) {}
}