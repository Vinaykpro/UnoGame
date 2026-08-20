package com.vinaykpro.uno.websocket;

public enum WebSocketEventType {
    REFRESH_LOBBY,

    GAME_STARTED,
    PLAYER_JOINED,
    PLAYER_LEFT,

    CARD_PLAYED,
    CARD_DRAWN,

    TURN_CHANGED,

    INVALID_MOVE,

    GAME_OVER
}