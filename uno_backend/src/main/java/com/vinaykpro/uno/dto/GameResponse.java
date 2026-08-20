package com.vinaykpro.uno.dto;

import java.time.Instant;

public class GameResponse {
    private String status;
    private String roomId;
    private String username;
    private int gameType;
    private int maxPlayers;
    private Instant createdAt;

    public GameResponse(String status, String roomId, String username, int gameType, int maxPlayers, Instant createdAt) {
        this.status = status;
        this.roomId = roomId;
        this.username = username;
        this.gameType = gameType;
        this.maxPlayers = maxPlayers;
        this.createdAt = createdAt;
    }

    public String getRoomId() {
        return roomId;
    }

    public void setRoomId(String roomId) {
        this.roomId = roomId;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public int getGameType() {
        return gameType;
    }

    public void setGameType(int gameType) {
        this.gameType = gameType;
    }

    public int getMaxPlayers() {
        return maxPlayers;
    }

    public void setMaxPlayers(int maxPlayers) {
        this.maxPlayers = maxPlayers;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public String getStatus() {
        return status;
    }

    public void setCreatedAt(Instant createAt) {
        this.createdAt = createAt;
    }
}
