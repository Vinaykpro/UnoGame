package com.vinaykpro.uno.websocket;

import com.vinaykpro.uno.redis.RedisGameSyncService;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class WebSocketSessionRegistry {

    // private final Map<UUID, SessionInfo> sessions = new ConcurrentHashMap<>();

    private final RedisGameSyncService redisService;

    public WebSocketSessionRegistry(RedisGameSyncService redisService) {
        this.redisService = redisService;
    }

    public void register(UUID userId, String sessionId, String roomId) {
        redisService.saveUser(
                userId,
                new SessionInfo(sessionId, roomId)
        );
    }

    public SessionInfo get(UUID userId) {
        return redisService.getUser(userId);
    }

    public boolean isOnline(UUID userId) {
        return redisService.getUser(userId) != null;
    }

    public void remove(UUID userId, String sessionId) {
        SessionInfo existing = redisService.getUser(userId);
        if (existing != null && existing.sessionId().equals(sessionId)) {
            redisService.deleteUser(userId);
        }
    }

    public record SessionInfo(
            String sessionId,
            String roomId
    ) {}
}