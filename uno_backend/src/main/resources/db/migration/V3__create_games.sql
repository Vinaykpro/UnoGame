CREATE TABLE games (
        id VARCHAR(8) PRIMARY KEY,
        host_id UUID NOT NULL,
        game_type INTEGER NOT NULL,
        status VARCHAR(15) NOT NULL,
        max_players INTEGER NOT NULL,
        created_at TIMESTAMPTZ NOT NULL
);