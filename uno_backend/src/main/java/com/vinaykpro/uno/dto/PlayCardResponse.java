package com.vinaykpro.uno.dto;

import java.util.UUID;

public class PlayCardResponse {
    private UUID playerId;
    private String card;
    private String color; // if power played with color change
    private int penality;
    private int direction;
    private UUID nextPlayer;
    private UUID winner;

    public PlayCardResponse(UUID playerId, String card, String color, int penality, int direction, UUID nextPlayer, UUID winner) {
        this.playerId = playerId;
        this.card = card;
        this.color = color;
        this.penality = penality;
        this.direction = direction;
        this.nextPlayer = nextPlayer;
        this.winner = winner;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public String getCard() {
        return card;
    }

    public String getColor() {
        return color;
    }

    public int getPenality() {
        return penality;
    }

    public int getDirection() { return direction; }

    public UUID getNextPlayer() {
        return nextPlayer;
    }

    public UUID getWinner() {
        return winner;
    }
}
