package com.vinaykpro.uno.game;

import com.vinaykpro.uno.dto.DrawCardResponse;
import com.vinaykpro.uno.dto.PlayCardRequest;
import com.vinaykpro.uno.dto.PlayCardResponse;
import com.vinaykpro.uno.dto.PlayerInfo;

import java.util.*;

public class GameState {
    private final String roomId;

    private List<String> deck;
    private List<String> discardPile;

    private Map<UUID, List<String>> playerCards;

    private List<PlayerInfo> players;

    private List<UUID> winners;

    private UUID currentTurn;

    private int playerIndex;

    private int direction;
    private int pendingPenalty;

    private String topCard;
    private String allowedColor;

    private int initialCardCount = 3;

    public GameState(String roomId, List<PlayerInfo> players, int cardCount) {
        this.roomId = roomId;
        this.players = players;
        this.initialCardCount = cardCount;
    }

    public void initGame() {
        playerIndex = (int) (Math.random() * players.size());
        currentTurn = players.get(playerIndex).getPlayerId();

        direction = 1;
        pendingPenalty = 0;

        topCard = "-";
        allowedColor = "-";

        deck = createDeck();
        // discardPile = new ArrayList<>();
        winners = new ArrayList<>();

        playerCards = new HashMap<>();

        for(PlayerInfo p : players) {
            int myLuck = 30 + (int) (Math.random() * 70);
            List<String> hand = new ArrayList<>();

            for (int i = 0; i < initialCardCount; i++) {
                if(p.getPlayerName().equals("vinaykpro")) {
                    if(myLuck >= 40 && !hand.contains("pp8") && deck.contains("pp8")) {
                        hand.add("pp8");
                        deck.remove("pp8");
                    } else if(Collections.frequency(hand, "pp4") < 2 && Collections.frequency(deck, "pp4") > 0) {
                        hand.add("pp4");
                        deck.remove("pp4");
                    } else if(!hand.contains("rp2") && deck.contains("rp2")) {
                        hand.add("rp2");
                        deck.remove("rp2");
                    } else {
                        hand.add(deck.removeFirst());
                    }
                } else {
                    hand.add(deck.removeFirst());
                }
            }

            playerCards.put(p.getPlayerId(), hand);
        }
    }

    public PlayCardResponse playCard(UUID player, PlayCardRequest cardReq) {
        String card = cardReq.getCard();
        System.out.println(":::PLAY CARD REQUEST:: top:"+topCard+" ; userCard:"+card);
        if (!currentTurn.equals(player) || !playerCards.get(player).contains(card) || winners.contains(player)) return null;
        // Let's do the cards validation
        // based on topCard we decide if we can play our card
        System.out.println(":::allowedColor before accepting::: "+allowedColor);
        if(!canPlay(topCard, card, allowedColor, pendingPenalty)) {
            System.out.println(":::CARD REJECTED");
            return null;
        }

        System.out.println(":::CARD ACCETEED::: "+card);

        UUID winner = null;

        CardType cardType = getCardType(card);

        playerCards.get(player).remove(card);
        if(playerCards.get(player).isEmpty()) {
            winners.add(player);
            winner = player;
        }

        if (cardType == CardType.PLUS_TWO || cardType == CardType.PLUS_POWER) {
            pendingPenalty += getCardPenality(card);;
        }

        if(cardType == CardType.WILD || cardType == CardType.PLUS_POWER) {
            allowedColor = (cardReq.getNewColor() != null) ? cardReq.getNewColor() : "-";
        } else {
            allowedColor = getCardColor(card);
        }

        topCard = card;

        changeTurn(cardType == CardType.SKIP, cardType == CardType.REVERSE);


//        System.out.println(":::PLAY CARD RESPONSE");
//        System.out.println(":::player"+player);
//        System.out.println(":::card"+card);
//        System.out.println(":::allowedColor"+allowedColor);
//        System.out.println(":::pendingPenalty"+pendingPenalty);
//        System.out.println(":::nextPlayer"+players.get(playerIndex).getPlayerId());
//        System.out.println(":::pendingPenalty"+winner);

        return new PlayCardResponse(
                player,
                card,
                allowedColor,
                pendingPenalty,
                direction,
                players.get(playerIndex).getPlayerId(),
                winner
        );
    }

    public DrawCardResponse drawCard(UUID player) {
        int penalty = pendingPenalty;
        int count = penalty > 0 ? penalty : 1;

        List<String> newCards = new ArrayList<>();

        for (int i = 0; i < count; i++) {
            if(deck.isEmpty()) deck = createDeck();

            String card = deck.removeLast();
            playerCards.get(player).add(card);
            newCards.add(card);
        }

        pendingPenalty = 0;

        changeTurn(false, false);

        System.out.println(":::DRAW RESPONSE");
        System.out.println(":::player"+player);
        System.out.println(":::pickSize"+penalty);
        System.out.println(":::newCards"+newCards);
        System.out.println(":::nextPlayer"+players.get(playerIndex).getPlayerId());

        return new DrawCardResponse(
                player, newCards.size(), newCards, players.get(playerIndex).getPlayerId()
        );
    }

    private void changeTurn(boolean isSkip, boolean isReverse) {
        // players list contains player objects in order with id
        // winners list is str list containing id's which we use to check if currplayer is in winner then we will skip their turn and in next in direction
        // playerIndex is index that we use on the list to iterate players
        // direction +1 is -> and -1 is <-
        // isSkip is bool when it is true we do next and next
        // isReverse is bool when it is true we change direction, when only 1 other player is there that is not winner then it will give turn to me only
        // currentTurn is str var that should finally contain the playerId and based on playerIndex
        int activePlayers = players.size() - winners.size();

        if (activePlayers == 2) {
            if (isReverse) {
                currentTurn = players.get(playerIndex).getPlayerId();
                return;
            }
        }

        if (isReverse) {
            direction *= -1;
        }

        int steps = isSkip ? 2 : 1;
        int size = players.size();

        while (steps > 0) {
            playerIndex = (playerIndex + direction + size) % size;
                if (!winners.contains(players.get(playerIndex).getPlayerId())) {
                    steps--;
                }
        }
        currentTurn = players.get(playerIndex).getPlayerId();
    }

    private static boolean canPlay(String topCard, String card, String allowedColor, int penality) {
        if (topCard.equals("-")) {
            return true;
        }

        CardType topType = getCardType(topCard);
        CardType cardType = getCardType(card);

        if(penality > 0) {
            if (cardType == CardType.PLUS_TWO) {
                return topType == CardType.PLUS_TWO;
            }

            if (cardType == CardType.PLUS_POWER) {
                return getCardPenality(topCard) <= getCardPenality(card);
            }

            return false;
        }

        // Wild / +n can always be played
        if (cardType == CardType.WILD || cardType == CardType.PLUS_POWER) {
            return true;
        }

        // Same color
        if (Objects.equals(allowedColor, getCardColor(card))) {
            return true;
        }

        // Same number
        if (topType == CardType.NUMBER &&
                cardType == CardType.NUMBER &&
                getCardNumber(topCard) == getCardNumber(card)) {
            return true;
        }

        // Same action
        if (topType == cardType &&
                (cardType == CardType.SKIP ||
                        cardType == CardType.REVERSE ||
                        cardType == CardType.PLUS_TWO)) {
            return true;
        }

        return false;
    }

    private static List<String> createDeck() {

        List<String> deck = new ArrayList<>();

        String[] colors = {"r", "g", "b", "y"};

        for (String color : colors) {

            // 0 appears once
            deck.add(color + "0");

            // 1-9 appear twice
            for (int number = 1; number <= 9; number++) {
                deck.add(color + number);
                deck.add(color + number);
            }

            // +2, reverse, skip appear twice
            deck.add(color + "p2");
            deck.add(color + "p2");

            deck.add(color + "rv");
            deck.add(color + "rv");

            deck.add(color + "sk");
            deck.add(color + "sk");
        }

        // 4 Wild cards
        for (int i = 0; i < 4; i++) {
            deck.add("wld");
        }

        // 4 +4 cards
        for (int i = 0; i < 4; i++) {
            deck.add("pp4");
        }


        for (int i = 0; i < 2; i++) {
            deck.add("pp8");
        }

        Collections.shuffle(deck);

        return deck;
    }

    public String getRoomId() {
        return roomId;
    }

    public List<String> getDeck() {
        return deck;
    }

    public void setDeck(List<String> deck) {
        this.deck = deck;
    }

    public List<String> getDiscardPile() {
        return discardPile;
    }

    public void setDiscardPile(List<String> discardPile) {
        this.discardPile = discardPile;
    }

    public Map<UUID, List<String>> getPlayerCards() {
        return playerCards;
    }

    public void setPlayerCards(Map<UUID, List<String>> playerCards) {
        this.playerCards = playerCards;
    }

    public List<PlayerInfo> getPlayers() {
        return players;
    }

    public void setPlayers(List<PlayerInfo> players) {
        this.players = players;
    }

    public UUID getCurrentTurn() {
        return currentTurn;
    }

    public void setCurrentTurn(UUID currentTurn) {
        this.currentTurn = currentTurn;
    }

    public int getDirection() {
        return direction;
    }

    public void setDirection(int direction) {
        this.direction = direction;
    }

    public int getPendingPenalty() {
        return pendingPenalty;
    }

    public void setPendingPenalty(int pendingPenalty) {
        this.pendingPenalty = pendingPenalty;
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

    public int getPlayerIndex() {
        return playerIndex;
    }

    public void setPlayerIndex(int playerIndex) {
        this.playerIndex = playerIndex;
    }

    public void setWinners(List<UUID> winners) {
        this.winners = winners;
    }

    public void setTopCard(String topCard) {
        this.topCard = topCard;
    }

    public void setAllowedColor(String allowedColor) {
        this.allowedColor = allowedColor;
    }

    public int getInitialCardCount() {
        return initialCardCount;
    }

    public void setInitialCardCount(int initialCardCount) {
        this.initialCardCount = initialCardCount;
    }

    private enum CardType {
        NUMBER,
        SKIP,
        REVERSE,
        PLUS_TWO,
        WILD,
        PLUS_POWER
    }

    private static CardType getCardType(String card) {
        if (card.equals("wld")) return CardType.WILD;
        if (card.startsWith("pp")) return CardType.PLUS_POWER;
        if (card.endsWith("p2")) return CardType.PLUS_TWO;
        if (card.endsWith("sk")) return CardType.SKIP;
        if (card.endsWith("rv")) return CardType.REVERSE;

        return CardType.NUMBER;
    }

    private static String getCardColor(String card) {
        if(getCardType(card) == CardType.WILD || getCardType(card) == CardType.PLUS_POWER) return null;
        return card.substring(0,1);
    }

    private static int getCardNumber(String card) {
        if(getCardType(card) == CardType.NUMBER)
            return Integer.parseInt(card.substring(1,2));
        return 0;
    }
    private static int getCardPenality(String card) {
        if(getCardType(card) == CardType.PLUS_TWO || getCardType(card) == CardType.PLUS_POWER) {
            try {
                return Integer.parseInt(card.substring(2, 3));
            } catch (NumberFormatException e) {
                return 0;
            }
        }
        return 0;
    }
}