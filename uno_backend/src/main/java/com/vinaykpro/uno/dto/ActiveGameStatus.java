package com.vinaykpro.uno.dto;

import java.util.List;
import java.util.UUID;

public class ActiveGameStatus {
    private String roomId;
    private UUID hostId;
    private int maxPlayers;
    private int gameType;
    private String gameStatus;
    private List<PlayerInfo> players;

    public ActiveGameStatus(String roomId, UUID hostId, int maxPlayers, int gameType, String gameStatus, List<PlayerInfo> players) {
        this.roomId = roomId;
        this.hostId = hostId;
        this.maxPlayers = maxPlayers;
        this.gameType = gameType;
        this.gameStatus = gameStatus;
        this.players = players;
    }

    public String getRoomId() {
        return roomId;
    }

    public int getMaxPlayers() {
        return maxPlayers;
    }

    public int getGameType() {
        return gameType;
    }

    public String getGameStatus() {
        return gameStatus;
    }

    public List<PlayerInfo> getPlayers() {
        return players;
    }

    public UUID getHostId() { return hostId; }

    public void setHostId(UUID hostId) { this.hostId = hostId; }
}
