-- One-time schema migration for databases created from the previous queries.sql.
-- Back up first. Remove duplicate usernames, challenge tokens, game IDs, or duplicate
-- (GameID, MoveNo) rows before applying the corresponding unique indexes.
USE chessgame_database;

ALTER TABLE login MODIFY username VARCHAR(45) NOT NULL;
ALTER TABLE login MODIFY password VARCHAR(255) NOT NULL;
ALTER TABLE login ADD UNIQUE KEY uq_login_username (username);

ALTER TABLE gamemoves ADD COLUMN MovedBy VARCHAR(255) NOT NULL DEFAULT '0';
ALTER TABLE gamemoves ADD UNIQUE KEY uq_gamemoves_game_move (GameID, MoveNo);

ALTER TABLE gamelog MODIFY UserID1 VARCHAR(255) NULL;
ALTER TABLE gamelog MODIFY UserID2 VARCHAR(255) NULL;
ALTER TABLE gamelog MODIFY GameFormat VARCHAR(20) NOT NULL;
ALTER TABLE gamelog MODIFY GameId BIGINT NOT NULL;
ALTER TABLE gamelog ADD UNIQUE KEY uq_gamelog_game (GameId);

ALTER TABLE challengetable MODIFY ChallengeType VARCHAR(20) NOT NULL;
ALTER TABLE challengetable MODIFY Status TINYINT NOT NULL DEFAULT 0;
ALTER TABLE challengetable ADD UNIQUE KEY uq_challenge_token (ChallengeToken);
ALTER TABLE challengetable ADD UNIQUE KEY uq_challenge_game (gameID);

ALTER TABLE pgnlog MODIFY fileName VARCHAR(255) NOT NULL;
