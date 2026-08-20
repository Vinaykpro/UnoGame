package com.vinaykpro.uno.dto;

import java.util.List;
import java.util.UUID;

public class ActiveGameInfo {
    private String roomId;

    private UUID you;

    private List<PlayerInfo> players;

    private List<String> cards;

    private String topCard;

    private String allowedColor;

    private UUID currentTurn;

    private int direction;

    private int pendingPenalty;

    private List<UUID> winners;

    public ActiveGameInfo(String roomId, UUID you, List<PlayerInfo> players, List<String> cards, String topCard, String allowedColor, UUID currentTurn, int direction, int pendingPenalty, List<UUID> winners) {
        this.roomId = roomId;
        this.you = you;
        this.players = players;
        this.cards = cards;
        this.topCard = topCard;
        this.allowedColor = allowedColor;
        this.currentTurn = currentTurn;
        this.direction = direction;
        this.pendingPenalty = pendingPenalty;
        this.winners = winners;
    }

    public String getRoomId() {
        return roomId;
    }

    public UUID getYou() {
        return you;
    }

    public List<PlayerInfo> getPlayers() {
        return players;
    }

    public List<String> getCards() {
        return cards;
    }

    public UUID getCurrentTurn() {
        return currentTurn;
    }

    public int getDirection() {
        return direction;
    }

    public int getPendingPenalty() {
        return pendingPenalty;
    }

    public String getTopCard() {
        return topCard;
    }

    public String getAllowedColor() {
        return allowedColor;
    }

    public List<UUID> getWinners() {
        return winners;
    }
}
