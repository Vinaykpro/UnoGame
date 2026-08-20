package com.vinaykpro.uno.dto;

import java.util.List;
import java.util.UUID;

public class DrawCardResponse {
    private UUID playerId;
    private int count;
    private List<String> cards;
    private UUID nextPlayer;

    public DrawCardResponse(UUID playerId, int count, List<String> cards, UUID nextPlayer) {
        this.playerId = playerId;
        this.count = count;
        this.cards = cards;
        this.nextPlayer = nextPlayer;
    }

    public UUID getPlayerId() {
        return playerId;
    }

    public int getCount() {
        return count;
    }

    public UUID getNextPlayer() {
        return nextPlayer;
    }

    public List<String> getCards() {
        return cards;
    }

    public void setCards(List<String> cards) {
        this.cards = cards;
    }
}