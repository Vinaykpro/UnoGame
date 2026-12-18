package com.vinaykpro.uno.redis;

import com.vinaykpro.uno.websocket.WebSocketEvent;

public class RedisSocketEnvelope {
    private String destination; // e.g., "/topic/game/ABC123" or "/queue/game"
    private String userId;      // null for public topic broadcasts, set for private user messages
    private WebSocketEvent event;

    public RedisSocketEnvelope() {}

    public RedisSocketEnvelope(String destination, String userId, WebSocketEvent event) {
        this.destination = destination;
        this.userId = userId;
        this.event = event;
    }

    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public WebSocketEvent getEvent() { return event; }
    public void setEvent(WebSocketEvent event) { this.event = event; }
}
