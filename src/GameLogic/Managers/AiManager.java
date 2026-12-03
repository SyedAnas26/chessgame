package GameLogic.Managers;

import org.json.JSONObject;

public class AiManager extends ChessManager {

    public String getAiMove(String FEN,int skill){

        StockfishConnector stockfishAI = new StockfishConnector();
        String aiMove = stockfishAI.getAiMove(FEN,skill);
        return new JSONObject().put("aiMove", aiMove.trim()).toString();

    }

    public String createAiGame(String uniqueId, String challengeType) throws Exception {
        long gameId=createGameId();
        String id = uniqueId;
        DbConnector.update("insert into gamelog (GameType,UserID1,GameFormat,MatchResult,GameId,GameinPgn) values(?,?,?,?,?,?)", 1, id, challengeType, 0, gameId, "null");
        return new JSONObject().put("gameId", String.valueOf(gameId)).put("uniqueId", id).toString();
    }
}
