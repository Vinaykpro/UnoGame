package com.vinaykpro.uno.redis;

import com.vinaykpro.uno.game.GameState;
import com.vinaykpro.uno.websocket.WebSocketEvent;
import com.vinaykpro.uno.websocket.WebSocketSessionRegistry;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.UUID;

@Service
public class RedisGameSyncService {

    private static final String ROOM_PREFIX = "uno:room:";
    private static final String CHANNEL = "uno-ws-events";

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public RedisGameSyncService(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    public void saveGame(String roomId, GameState state) {
        try {
            String json = objectMapper.writeValueAsString(state);
            // Auto-expire after 2 hours so abandoned games never fill Upstash
            redisTemplate.opsForValue().set(ROOM_PREFIX + roomId, json, Duration.ofHours(4));
        } catch (Exception e) {
            throw new RuntimeException("Error saving GameState to Redis", e);
        }
    }

    public GameState getGame(String roomId) {
        String json = redisTemplate.opsForValue().get(ROOM_PREFIX + roomId);
        if (json == null) return null;
        try {
            return objectMapper.readValue(json, GameState.class);
        } catch (Exception e) {
            throw new RuntimeException("Error reading GameState from Redis", e);
        }
    }

    public void removeGame(String roomId) {
        redisTemplate.delete(ROOM_PREFIX + roomId);
    }

    // --- 2. Cross-Instance WebSocket Publishing ---

    public void sendToRoom(String roomId, WebSocketEvent event) {
        publish(new RedisSocketEnvelope("/topic/game/" + roomId, null, event));
    }

    public void sendToUser(UUID userId, WebSocketEvent event) {
        publish(new RedisSocketEnvelope("/queue/game", userId.toString(), event));
    }

    private void publish(RedisSocketEnvelope envelope) {
        try {
            String payload = objectMapper.writeValueAsString(envelope);
            redisTemplate.convertAndSend(CHANNEL, payload);
        } catch (Exception e) {
            throw new RuntimeException("Error publishing WebSocket event to Redis", e);
        }
    }

    private static final String USER_SESSION_PREFIX = "user:session:";

    public void saveUser(UUID userId, WebSocketSessionRegistry.SessionInfo sessionInfo) {
        String key = USER_SESSION_PREFIX + userId.toString();
        try {
            String json = objectMapper.writeValueAsString(sessionInfo);
            redisTemplate.opsForValue().set(key, json);
        } catch (Exception e) {
            throw new RuntimeException("Failed to serialize SessionInfo", e);
        }
    }

    public WebSocketSessionRegistry.SessionInfo getUser(UUID userId) {
        String key = USER_SESSION_PREFIX + userId.toString();
        String json = redisTemplate.opsForValue().get(key);
        if (json == null) {
            return null;
        }
        try {
            return objectMapper.readValue(json, WebSocketSessionRegistry.SessionInfo.class);
        } catch (Exception e) {
            throw new RuntimeException("Failed to deserialize SessionInfo", e);
        }
    }

    public void deleteUser(UUID userId) {
        String key = USER_SESSION_PREFIX + userId.toString();
        redisTemplate.delete(key);
    }

}
