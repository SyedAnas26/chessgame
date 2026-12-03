-- Fresh-install schema for LiChessPro.
-- MySQL 8.0+, InnoDB, utf8mb4.
CREATE DATABASE IF NOT EXISTS chessgame_database CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE chessgame_database;

CREATE TABLE login (
    UserId INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(45) NOT NULL,
    fullname VARCHAR(150) NOT NULL,
    password VARCHAR(255) NOT NULL,
    email_id VARCHAR(150) NOT NULL,
    UNIQUE KEY uq_login_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE gamemoves (
    GameMoveId INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    GameID BIGINT NOT NULL,
    MoveNo INT NOT NULL,
    Moves VARCHAR(45) NOT NULL,
    MovedBy VARCHAR(255) NOT NULL,
    TimeTaken INT NOT NULL DEFAULT 0,
    GameStatus INT NULL,
    GameTillNow LONGTEXT NULL,
    UNIQUE KEY uq_gamemoves_game_move (GameID, MoveNo),
    KEY idx_gamemoves_game (GameID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE gamelog (
    idGameLog INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    GameType TINYINT NOT NULL,
    UserID1 VARCHAR(255) NULL,
    UserID2 VARCHAR(255) NULL,
    GameFormat VARCHAR(20) NOT NULL,
    MatchResult INT NOT NULL DEFAULT 0,
    GameId BIGINT NOT NULL,
    GameinPgn LONGTEXT NULL,
    UNIQUE KEY uq_gamelog_game (GameId),
    KEY idx_gamelog_player_one (UserID1),
    KEY idx_gamelog_player_two (UserID2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE challengetable (
    idChallengeTable INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    ChallengeToken VARCHAR(10) NOT NULL,
    CreatedByUserID INT NOT NULL,
    CreatedByPlayAs VARCHAR(1) NOT NULL,
    ChallengeType VARCHAR(20) NOT NULL,
    Status TINYINT NOT NULL DEFAULT 0,
    gameID BIGINT NOT NULL,
    UNIQUE KEY uq_challenge_token (ChallengeToken),
    UNIQUE KEY uq_challenge_game (gameID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pgnlog (
    idPgnLog INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    createdBy INT NULL,
    createdTime BIGINT NULL,
    fileName VARCHAR(255) NOT NULL,
    GameinPgn LONGTEXT NOT NULL,
    KEY idx_pgnlog_owner (createdBy)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
