package com.vinaykpro.uno.repository;

import com.vinaykpro.uno.entity.GamePlayer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

public interface GamePlayerRepository extends JpaRepository<GamePlayer, Integer> {
    int countByGameId(String gameId);

    GamePlayer findByUserId(UUID userId) ;

    List<GamePlayer> findByGameId(String gameId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("DELETE FROM GamePlayer gp WHERE gp.game.id = :gameId")
    void deleteByGameId(String gameId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("DELETE FROM GamePlayer gp WHERE gp.user.id = :userId")
    void deleteByUserId(UUID userId);
}
