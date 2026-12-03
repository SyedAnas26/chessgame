package GameLogic.Managers;

import GameLogic.PureLogic.PgnLogic.PgnConverter;

import java.text.DateFormat;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.TimeZone;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class PlayPgnFileManager {

    PgnConverter pgnConverter = null;

    public String playGame(String log, int logId, int step, int uniqueId) throws Exception {

        try {
            System.out.println("Step = " + step);
            String gamePlay = getGamePlay(log, logId, uniqueId);
            pgnConverter = new PgnConverter(gamePlay);
            for (int i = 1; i <= step; i++) {
                pgnConverter.conductGameForPgnFile(i);
            }
            String responseStatus = this.pgnConverter.getLastMovementAsStringForJSON();
            int checkStep = (step + step / 2 - (step % 2 == 0 ? 1 : 0)) + 1;

            switch (pgnConverter.gamePlayAsArray[checkStep]) {
                case "1/2-1/2":
                    responseStatus = responseStatus + ",\"checkStatus\":\"Draw\"}";
                    break;

                case "0-1":
                    responseStatus = responseStatus + ",\"checkStatus\":\"Player2\"}";
                    break;

                case "1-0":
                    responseStatus = responseStatus + ",\"checkStatus\":\"Player1\"}";
                    break;

                default:
                    responseStatus = responseStatus + ",\"checkStatus\":\"0\"}";
                    break;

            }
            return responseStatus;
        } catch (Exception e) {
            e.printStackTrace();
        }
        throw new Exception("response Status error");
    }

    public String getGamePlay(String log, int logId, int uniqueId) throws Exception {

        String column;
        String userColumn;
        if (log.equals("gamelog")) {
            column = "idGameLog";
            userColumn = "(UserID1=? OR UserID2=?)";
        } else if (log.equals("pgnlog")) {
            column = "idPgnLog";
            userColumn = "createdBy=?";
        } else {
            throw new IllegalArgumentException("Unsupported game history type");
        }
        String sql = "select * from " + log + " WHERE " + userColumn + " AND " + column + "=?";
        String string = (String) DbConnector.get(sql, rs -> {
            if (rs.next()) {
                return rs.getString("GameinPgn");
            }
            return null;
        }, log.equals("gamelog") ? new Object[]{uniqueId, uniqueId, logId} : new Object[]{uniqueId, logId});
        if (string == null) throw new IllegalArgumentException("Game record was not found for this account");
        String gamePlay = regexElimination(string);
        gamePlay = gamePlay.replace("\n", " ").replace("\r", "");
        return gamePlay;
    }

    private String regexElimination(String string) {

        String regex = "\\[.*]";
        Pattern pattern = Pattern.compile(regex);
        Matcher matcher = pattern.matcher(string);
        String tmp = matcher.replaceAll(" ");
        String regex2 = "\\{.*?}";
        Pattern pattern2 = Pattern.compile(regex2);
        Matcher matcher2 = pattern2.matcher(tmp.trim());
        String tmp2 = matcher2.replaceAll(" ");
        String regex3 = " \"\\\\(.*?)\"";
        Pattern pattern3 = Pattern.compile(regex3);
        Matcher matcher3 = pattern3.matcher(tmp2.trim());
        String tmp3 = matcher3.replaceAll(" ");

        return tmp3.trim();

    }

    public List<String> getHistoryOfGames(int uniqueId) {
        String sql = "SELECT * FROM gamelog WHERE UserID1=? OR UserID2=? ORDER BY GameId DESC";
        List<String> games = new ArrayList<>();
        try {
            DbConnector.get(sql, rs -> {
                while (rs.next()) {
                    String gameInPgn = rs.getString("GameinPgn");
                    if (gameInPgn != null && !gameInPgn.equals("null")){
                        long millis = rs.getLong("GameId");
                        Date matchDate = new Date(millis);
                        DateFormat formatter = new SimpleDateFormat("yyyy/MM/dd HH:mm:ss");
                        formatter.setTimeZone(TimeZone.getTimeZone("Asia/Kolkata"));
                        String indFormat = formatter.format(matchDate);
                        games.add(indFormat);
                        String gameLogId = rs.getString("idGameLog");
                        games.add(gameLogId);
                        String userId1=rs.getString("UserID1");
                        String userId2=rs.getString("UserID2");
                        for(int i=0;i<2;i++) {
                            if(i>=1){
                                userId1=userId2;
                            }
                            if (userId1 == null) {
                                games.add("AI");
                            }else if(userId1.contains("g") || userId1.equals("0")){
                                games.add("Guest");
                            }
                            else{
                                DbConnector.get(
                                        "SELECT * FROM login WHERE UserId=?", res -> {
                                            if (res.next()) {
                                                String name = res.getString("fullname");
                                                games.add(name);
                                            }
                                            return null;
                                        }, userId1);
                            }
                        }
                    }
                }
                return games;
        }, uniqueId, uniqueId);
        } catch (Exception exception) {
            exception.printStackTrace();
        }
        return games;
    }

    public int storePgn(String gamPlay, int uniqueId, String fileName) throws Exception {
        long createdTime = System.currentTimeMillis();
        if (gamPlay == null || gamPlay.trim().isEmpty() || gamPlay.length() > 16_000_000) {
            throw new IllegalArgumentException("PGN file is empty or too large");
        }
        String safeName = fileName == null ? "game" : fileName.replaceAll("[^A-Za-z0-9._ -]", "_");
        return DbConnector.insertAndGetId("insert into pgnlog (createdBy,createdTime,fileName,GameinPgn) values(?,?,?,?)", uniqueId, createdTime, safeName, gamPlay);
    }
}
