package com.vinaykpro.uno.entity;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "games")
public class Game {
    @Id
    private String id;

    @Column(nullable = false)
    private UUID hostId;

    @Column(nullable = false)
    private int gameType;

    public void setStatus(String status) {
        this.status = status;
    }

    public void setHostId(UUID hostId) {
        this.hostId = hostId;
    }

    @Column(nullable = false)
    private String status;

    @Column(nullable = false)
    private int maxPlayers;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public Game() {}

    public Game(String id, UUID hostId, int gameType,
                String status, int maxPlayers, Instant createdAt) {
        this.id = id;
        this.hostId = hostId;
        this.gameType = gameType;
        this.status = status;
        this.maxPlayers = maxPlayers;
        this.createdAt = createdAt;
    }

    public String getId() {
        return id;
    }

    public UUID getHostId() {
        return hostId;
    }

    public int getGameType() {
        return gameType;
    }

    public String getStatus() {
        return status;
    }

    public int getMaxPlayers() {
        return maxPlayers;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
