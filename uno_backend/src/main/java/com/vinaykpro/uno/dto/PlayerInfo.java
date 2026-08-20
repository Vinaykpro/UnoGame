package com.vinaykpro.uno.dto;

import java.util.List;
import java.util.UUID;

public class PlayerInfo {
    private UUID playerId;
    private String playerName;
    private boolean isOnline;
    private int cardCount;

    public PlayerInfo(UUID playerId, String playerName, boolean isOnline, int cardCount) {
        this.playerId = playerId;
        this.playerName = playerName;
        this.isOnline = isOnline;
        this.cardCount = cardCount;
    }
    public UUID getPlayerId() {
        return playerId;
    }

    public void setPlayerId(UUID playerId) {
        this.playerId = playerId;
    }

    public String getPlayerName() {
        return playerName;
    }

    public boolean getIsOnline() {
        return isOnline;
    }

    public void setOnline(boolean online) {
        isOnline = online;
    }

    public int getCardCount() {
        return cardCount;
    }

    public void setCardCount(int cardCount) {
        this.cardCount = cardCount;
    }


}
