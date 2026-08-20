package com.vinaykpro.uno.websocket;

public class WebSocketEvent {

    private WebSocketEventType type;
    private Object data;

    public WebSocketEvent(WebSocketEventType type, Object data) {
        this.type = type;
        this.data = data;
    }

    public WebSocketEventType getType() {
        return type;
    }

    public Object getData() {
        return data;
    }
}