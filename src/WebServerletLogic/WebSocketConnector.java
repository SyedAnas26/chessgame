package WebServerletLogic;

import GameLogic.Managers.DbConnector;
import org.json.JSONObject;

import javax.websocket.*;
import javax.websocket.server.PathParam;
import javax.websocket.server.ServerEndpoint;
import javax.servlet.http.HttpSession;
import java.io.IOException;
import java.sql.ResultSet;
import java.util.Set;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

@ServerEndpoint(value = "/socket/{path}/{gameId}/{userId}", configurator = HttpSessionConfigurator.class)
public class WebSocketConnector {

    private static final Set<Session> allSessions = Collections.synchronizedSet(new HashSet<Session>());

    @OnOpen
    public void onOpen(@PathParam("gameId") String gameId, @PathParam("path") String path, @PathParam("userId") String userId, Session session) throws IOException {
        try {
            long parsedGameId = Long.parseLong(gameId);
            HttpSession httpSession = (HttpSession) session.getUserProperties().get(HttpSession.class.getName());
            String loggedInId = httpSession == null ? null : String.valueOf(httpSession.getAttribute("uniqueId"));
            String guestId = httpSession == null ? null : String.valueOf(httpSession.getAttribute("guestId"));
            Object guestIds = httpSession == null ? null : httpSession.getAttribute("guestIds");
            String inviteToken = session.getRequestParameterMap().containsKey("token") ? session.getRequestParameterMap().get("token").get(0) : null;
            boolean authenticatedAccount = userId.equals(loggedInId);
            boolean invitedGuest = userId.startsWith("g") &&
                    (userId.equals(guestId) || guestIds instanceof Set && ((Set<?>) guestIds).contains(userId)) &&
                    validInvite(parsedGameId, inviteToken);
            if ((!authenticatedAccount && !invitedGuest) || !new GameLogic.Managers.ChessManager().isPlayerInGame(parsedGameId, userId)) {
                session.close(new CloseReason(CloseReason.CloseCodes.VIOLATED_POLICY, "Not a participant in this game"));
                return;
            }
        } catch (Exception e) {
            session.close(new CloseReason(CloseReason.CloseCodes.VIOLATED_POLICY, "Game connection could not be authorized"));
            return;
        }
        session.getUserProperties().put("gameId", gameId);
        session.getUserProperties().put("userId", userId);
        allSessions.add(session);
        if (!path.equals("waiting")) {
            boolean opponentPresent = false;
            synchronized (allSessions) { for (Session allSession : allSessions) {
                if (allSession.getUserProperties().get("gameId").equals(gameId)) {
                    if (!allSession.getId().equals(session.getId()) && !allSession.getUserProperties().get("userId").equals(userId)) {
                        opponentPresent = true;
                        allSession.getBasicRemote().sendText("{\"type\":\"status\",\"content\":\"start\"}");
                    }
                }
            } }
            if (opponentPresent) session.getBasicRemote().sendText("{\"type\":\"status\",\"content\":\"start\"}");
        }

    }

    private boolean validInvite(long gameId, String token) throws Exception {
        if (token == null || token.length() != 10) return false;
        return (boolean) DbConnector.get("SELECT 1 FROM challengetable WHERE gameID=? AND ChallengeToken=?", ResultSet::next, gameId, token);
    }

    @OnClose
    public void onClose(@PathParam("gameId") String gameId,@PathParam("userId") String userId, @PathParam("path") String path, Session session) throws IOException {
        allSessions.remove(session);
        if (!path.equals("waiting")) {
            synchronized (allSessions) { for (Session allSession : allSessions) {
                if (allSession.getUserProperties().get("gameId").equals(gameId)) {
                    if (!allSession.getId().equals(session.getId()) && !allSession.getUserProperties().get("userId").equals(userId)) {
                        allSession.getBasicRemote().sendText("{\"type\":\"status\",\"content\":\"oppleft\"}");
                    }
                }
            } }
        }
    }

    @OnMessage
    public void onMessage(@PathParam("gameId") String gameId, @PathParam("userId") String userId, String message, Session session) throws Exception {
        JSONObject envelope;
        try { envelope = new JSONObject(message); }
        catch (RuntimeException e) { return; }
        String type = envelope.optString("type", "");
        String content = envelope.optString("content", "");
        if ("message".equals(type) && content.length() > 500) return;
        if ("move".equals(type) && content.length() > 12) return;
        if ("status".equals(type) && "start".equals(content)) {
            DbConnector.update("UPDATE challengetable SET Status='2' WHERE gameID=?", gameId);
        }
        boolean leaving = "status".equals(type) && "left".equals(content);
        synchronized (allSessions) {
            for (Session target : allSessions) {
                if (target.isOpen() && target.getUserProperties().get("gameId").equals(gameId) &&
                        !target.getId().equals(session.getId()) &&
                        (!leaving || !target.getUserProperties().get("userId").equals(userId))) {
                    target.getBasicRemote().sendText(message);
                }
            }
        }
    }

    @OnError
    public void onError(Throwable t) {
        System.err.println("WebSocket error: " + t.getMessage());
    }

    public void sendMove(String move, long gameId) throws IOException {
        String gamId = "" + gameId;
        synchronized (allSessions) { for (Session allSession : allSessions) {
            if (allSession.getUserProperties().get("gameId").equals(gamId)) {
                System.out.println(move);
                allSession.getBasicRemote().sendText(move);
                System.out.println(" Hurray Move Sent!");
            }
        } }
    }

    public void sendStatus(String status, long gameId) throws IOException {
        String gamId = "" + gameId;
        synchronized (allSessions) { for (Session allSession : allSessions) {
            System.out.println("inside Session");
            System.out.println("sess GameId " + allSession.getUserProperties().get("gameId"));
            if (allSession.getUserProperties().get("gameId").equals(gamId)) {
                allSession.getBasicRemote().sendText(status);
                System.out.println(" Hurray Status Sent!");
            }
        } }
    }

}
