package GameLogic.Managers;

import org.json.JSONObject;

import java.security.SecureRandom;
import java.sql.ResultSet;

public class MultiPlayerManager extends ChessManager {

    static final String AB = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

    public String createChallenge(int uniqueId, String createdByPlayAs, String challengeType) throws Exception {

        if (!"w".equals(createdByPlayAs) && !"b".equals(createdByPlayAs)) throw new IllegalArgumentException("Choose white or black");
        if (challengeType == null || !(challengeType.matches("[1-4]") || challengeType.matches("5&[0-9]+&[0-9]+"))) {
            throw new IllegalArgumentException("Unknown time control");
        }
        if (challengeType.startsWith("5&")) {
            String[] values = challengeType.split("&");
            int baseSeconds = Integer.parseInt(values[1]);
            int increment = Integer.parseInt(values[2]);
            if (baseSeconds < 60 || baseSeconds > 1800 || increment < 0 || increment > 60) {
                throw new IllegalArgumentException("Custom time control is outside the allowed range");
            }
        }

        long gameId=createGameId();
        String token = randomString(10);
        DbConnector.update("insert into challengetable (ChallengeToken,CreatedByUserID,CreatedByPlayAs,ChallengeType,status,gameID) values (?,?,?,?,?,?)", token, uniqueId, createdByPlayAs, challengeType, 0, gameId);
        DbConnector.update("insert into gamelog (GameType,UserID1,GameFormat,MatchResult,GameId,GameinPgn) values(?,?,?,?,?,?)", 2, uniqueId, challengeType, 0, gameId, "null");
        return "{\"gameId\":\""+gameId+"\",\"token\":\""+token+"\"}";

    }

    public String acceptChallenge(String token, String uniqueId) throws Exception {
        if (token == null || !token.matches("[A-Za-z0-9]{10}") || uniqueId == null) return "{\"invalid\":\"true\"}";
        JSONObject challenge = (JSONObject) DbConnector.get(
                "SELECT gameID,ChallengeType,Status,CreatedByPlayAs,CreatedByUserID FROM challengetable WHERE ChallengeToken=?",
                rs -> rs.next() ? new JSONObject().put("gameId", String.valueOf(rs.getLong("gameID")))
                        .put("challengeType", rs.getString("ChallengeType")).put("status", rs.getString("Status"))
                        .put("createdByPlayAs", rs.getString("CreatedByPlayAs"))
                        .put("createdUser", rs.getString("CreatedByUserID")) : null, token);
        if (challenge == null) return "{\"invalid\":\"true\"}";

        long gameId = Long.parseLong(challenge.getString("gameId"));
        String creator = challenge.getString("createdUser");
        String status = challenge.optString("status", "0");
        if (uniqueId.equals(creator)) {
            if (!"2".equals(status)) DbConnector.update("UPDATE challengetable SET Status='1' WHERE ChallengeToken=?", token);
        } else if ("0".equals(status) || "1".equals(status)) {
            String opponentId = uniqueId;
            if ("0".equals(uniqueId)) {
                opponentId = "g" + randomString(12);
            }
            boolean alreadyJoined = checkOtherPlayer(gameId, opponentId);
            if (!alreadyJoined) {
                int assigned = DbConnector.update("UPDATE gamelog SET UserID2=? WHERE GameId=? AND UserID2 IS NULL", opponentId, gameId);
                if (assigned != 1) return "{\"invalid\":\"true\"}";
            }
            uniqueId = opponentId;
        } else if (!checkOtherPlayer(gameId, uniqueId)) {
            return "{\"invalid\":\"true\"}";
        }

        challenge.put("invalid", "false").put("createdUser", creator).put("joinedUser", uniqueId);
        return challenge.toString();
    }

    private boolean checkOtherPlayer(long gameId, String uniqueI) throws Exception {
        String sql="SELECT * from gamelog WHERE GameId=?";
        return (boolean) DbConnector.get(sql,rs->{
            if(rs.next()) {
                String user1 = rs.getString("UserID1");
                String user2 = rs.getString("UserID2");
                System.out.println(user1+","+user2+","+uniqueI);
                return uniqueI.equals(user1) || uniqueI.equals(user2);
            }
            return false;
        }, gameId);
    }

    private String randomString(int len) throws Exception {
        SecureRandom rnd = new SecureRandom();
        StringBuilder sb = new StringBuilder(len);
        for (int i = 0; i < len; i++)
            sb.append(AB.charAt(rnd.nextInt(AB.length())));
        String rand = sb.toString();
        String sql1 = "SELECT *  FROM challengetable WHERE ChallengeToken=?";
        Boolean alreadyExist = (Boolean) DbConnector.get(sql1, ResultSet::next, rand);
        if (alreadyExist) {
            return randomString(10);
        }
        return rand;
    }

    public String getUserNameOf(int uniqueId) throws Exception {
        String sql="Select * FROM login WHERE UserId=?";
        return (String)DbConnector.get(sql,rs->{
           if(rs.next()){
               return rs.getString("fullname");
           }
           return null;
        }, uniqueId);
    }
}
