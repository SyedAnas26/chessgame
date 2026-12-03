package GameLogic.Managers;

import org.json.JSONObject;
import java.sql.SQLException;
import java.security.SecureRandom;

public class ChessManager {
    private static final SecureRandom GAME_IDS = new SecureRandom();

    public void addMove(long gameId, int moveNo, String userMove, String status, String uniqueId, String userTime, String gamePgn) throws Exception {

        try {
            long time = 0;
            int gameStatus = 0;
            if (status != null) {
                gameStatus = Integer.parseInt(status);
                if (gameStatus == 1) {
                    gamePgn = gamePgn + " 1-0";
                } else if (gameStatus == 2) {
                    gamePgn = gamePgn + " 0-1";
                } else if (gameStatus == 3) {
                    gamePgn = gamePgn + " 1/2-1/2";
                }
				DbConnector.update("UPDATE gamelog SET MatchResult=?,GameinPgn=? WHERE GameId=?", gameStatus, gamePgn, gameId);
				DbConnector.update("UPDATE gamemoves SET GameStatus=?,GameTillNow=? WHERE GameID=?", gameStatus, gamePgn, gameId);

            } else {
                time = Integer.parseInt(userTime);
                System.out.println("UserMove : " + userMove);
				DbConnector.update("insert into gamemoves (GameID,MoveNo,Moves,MovedBy,TimeTaken,GameStatus,GameTillNow) values(?,?,?,?,?,?,?)", gameId, moveNo, userMove, uniqueId, time, gameStatus, gamePgn);
            }
		} catch (NumberFormatException e) {
			throw new IllegalArgumentException("Invalid game time or status", e);
		}
    }

    public int getMaxMoveOf(long gameId, String user, String addQuery) throws Exception {
		String sql;
        if (user.equals("*")) {
			sql = "SELECT MAX(MoveNo) AS moveNo FROM gamemoves WHERE GameID=?";

        } else {
			String comparison = addQuery.equals("NOT") ? "<>" : "=";
			sql = "SELECT MAX(MoveNo) AS moveNo FROM gamemoves WHERE GameID=? AND MovedBy " + comparison + " ?";
        }
		return (int) DbConnector.get(sql, rs -> {
            if (rs.next()) {
                return rs.getInt("moveNo");
            }
            return 0;
		}, user.equals("*") ? new Object[]{gameId} : new Object[]{gameId, user});
    }

    public Object getValue(long gameId, int moveNo, String columnLabel) throws Exception {
		String sql2 = "SELECT * FROM gamemoves WHERE GameID=? AND MoveNo=?";
        return DbConnector.get(sql2, rs -> {
            if (rs.next()) {
                return rs.getString(columnLabel);
            }
            return null;
		}, gameId, moveNo);
    }

    public String getGamePosition(long gameId, String uniqueId) throws Exception {
        JSONObject out = new JSONObject();
        DbConnector.get("SELECT GameType, GameFormat, MatchResult FROM gamelog WHERE GameId=?", rs -> {
            if (rs.next()) {
                out.put("gameType", rs.getInt("GameType"));
                out.put("gameFormat", rs.getString("GameFormat"));
                out.put("result", rs.getInt("MatchResult"));
            }
            return null;
        }, gameId);
        DbConnector.get("SELECT CreatedByUserID, CreatedByPlayAs FROM challengetable WHERE gameID=?", rs -> {
            if (rs.next()) {
                String color = rs.getString("CreatedByPlayAs");
                if (!uniqueId.equals(String.valueOf(rs.getInt("CreatedByUserID")))) {
                    color = "w".equals(color) ? "b" : "w";
                }
                out.put("yourColor", color);
            }
            return null;
        }, gameId);

        int lastMoveNo = getMaxMoveOf(gameId, "*", "");
        String gameTillNow = lastMoveNo > 0 ? (String) getValue(gameId, lastMoveNo, "GameTillNow") : null;
        if (gameTillNow != null && !"null".equals(gameTillNow)) {
            out.put("gamePosition", gameTillNow);
            int player1MoveNo = getMaxMoveOf(gameId, uniqueId, "");
            int player2MoveNo = getMaxMoveOf(gameId, uniqueId, "NOT");
            if (player1MoveNo > 0) out.put("player1Time", String.valueOf(getValue(gameId, player1MoveNo, "TimeTaken")));
            if (player2MoveNo > 0) out.put("player2Time", String.valueOf(getValue(gameId, player2MoveNo, "TimeTaken")));
        }
        return out.toString();
    }

    public String opponentRemainingTime(String uniqueId, long gameId, int moveNo) throws Exception {
        int oppMoveNo = moveNo - 1;
        System.out.println("moveNo " + moveNo);
		String sql = "SELECT * FROM gamemoves WHERE MoveNo=? AND GameID=?";
        int remainingTime = (int) DbConnector.get(sql, rs -> {
            if (rs.next()) {
                return rs.getInt("TimeTaken");
            }
            return 0;
		}, oppMoveNo, gameId);
        System.out.println("remTime " + remainingTime);
        return "{\"opponentRemainingTime\":\"" + remainingTime + "\"}";
    }

    public long createGameId() {
        // Stay inside JavaScript's safe integer range. A larger id is rounded by the
        // browser and then no longer matches the game stored on the server.
        long gameId = GAME_IDS.nextLong() & 0x1FFFFFFFFFFFFFL;
        return gameId == 0 ? 1 : gameId;
    }

    public String getNextMove(String gameId, String moveNo) throws Exception {

		String sql = "SELECT Moves FROM gamemoves WHERE GameID=? AND MoveNo=?";
		for (int attempt = 0; attempt < 100; attempt++) {
			String move = (String) DbConnector.get(sql, rs -> {
                if (rs.next()) {
                    return rs.getString("Moves");
                }
                return null;
			}, gameId, Integer.parseInt(moveNo));
			if (move != null) return move;
			Thread.sleep(100L);
        }
		throw new SQLException("Timed out waiting for move " + moveNo + " in game " + gameId);
    }

	public boolean isPlayerInGame(long gameId, String userId) throws Exception {
		if (userId == null || userId.trim().isEmpty()) return false;
		return (boolean) DbConnector.get("SELECT 1 FROM gamelog WHERE GameId=? AND (UserID1=? OR UserID2=?)",
				java.sql.ResultSet::next, gameId, userId, userId);
	}
}

