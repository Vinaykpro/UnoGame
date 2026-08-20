package com.vinaykpro.uno.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(
        name = "game_players",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"game_id", "user_id"}),
                @UniqueConstraint(columnNames = {"game_id", "position"})
        }
)
public class GamePlayer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id", nullable = false)
    private Game game;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private int position;

    @Column(nullable = false, updatable = false)
    private Instant joinedAt;

    public GamePlayer() {}

    public GamePlayer(Game game, User user, int position, Instant joinedAt) {
        this.game = game;
        this.user = user;
        this.position = position;
        this.joinedAt = joinedAt;
    }

    public Game getGame() {
        return game;
    }

    public int getPosition() {
        return position;
    }

    public User getUser() {
        return user;
    }
}