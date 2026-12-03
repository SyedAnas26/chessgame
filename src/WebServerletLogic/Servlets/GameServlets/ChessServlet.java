package WebServerletLogic.Servlets.GameServlets;

import GameLogic.Managers.ChessManager;
import GameLogic.Managers.StockfishConnector;

import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.PrintWriter;
import org.json.JSONObject;
import javax.servlet.http.HttpSession;
import java.util.Set;

public class ChessServlet extends HttpServlet {
    ChessManager chessManager = new ChessManager();
    StockfishConnector stockfishConnector=new StockfishConnector();

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws  IOException {
        String servletPath = req.getServletPath();
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");
        PrintWriter out = resp.getWriter();
        String uniqueId; long gameId;
        try {
            switch (servletPath)
            {
            case "/storeMove" :
            case "/gamestatus":
                String timeTaken = req.getParameter("timeTaken");
                String move = req.getParameter("move");
                String gameStatus = req.getParameter("gameStatus");
                String gamePgn = req.getParameter("gamePgn");
                gameId = Long.parseLong(req.getParameter("gameId"));
                int moveNo = Integer.parseInt(req.getParameter("moveNo"));
                if (gameId <= 0 || moveNo < 1 || gamePgn == null || gamePgn.length() > 200000) throw new IllegalArgumentException("Invalid move data");
                if (gameStatus == null && (move == null || move.trim().isEmpty() || move.length() > 16)) throw new IllegalArgumentException("Invalid chess move");
                if (gameStatus != null && !gameStatus.matches("[123]")) throw new IllegalArgumentException("Invalid game result");
                if (gameStatus == null) {
                    int remaining = Integer.parseInt(timeTaken);
                    if (remaining < 0 || remaining > 86400) throw new IllegalArgumentException("Invalid clock value");
                }
                if (!isGameParticipant(req, gameId, req.getParameter("uniqueId"))) {
                    resp.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    out.print(new JSONObject().put("error", "You are not a player in this game").toString());
                    return;
                }
                chessManager.addMove(gameId, moveNo, move, gameStatus, req.getParameter("uniqueId"), timeTaken, gamePgn);
                String res = chessManager.opponentRemainingTime(req.getParameter("uniqueId"), gameId,moveNo);
                out.print(res);
                break;

                case "/analyseBoard":
                    String Fen=req.getParameter("fen");
                    String Score = stockfishConnector.getEvalScore(Fen);
                    out.print(new JSONObject().put("Score", Score).toString());
                    break;

                case "/getGamePosition":
                uniqueId = req.getParameter("uniqueId");
                gameId = Long.parseLong(req.getParameter("gameId"));
                if (!isGameParticipant(req, gameId, uniqueId)) {
                    resp.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    out.print(new JSONObject().put("error", "You are not a player in this game").toString());
                    return;
                }
                String response = chessManager.getGamePosition(gameId, uniqueId);
                out.print(response == null ? "null" : response);
                break;
                default:
                    throw new IllegalStateException("Unexpected value: " + servletPath);
            }
        } catch (IllegalArgumentException e) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            out.print(new JSONObject().put("error", "Invalid game request").toString());
        } catch (Exception e) {
            getServletContext().log("Chess request failed", e);
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            out.print(new JSONObject().put("error", "Game request failed").toString());
        }
    }

    private boolean isGameParticipant(HttpServletRequest request, long gameId, String userId) throws Exception {
        HttpSession session = request.getSession(false);
        if (session == null || userId == null) return false;
        Object accountId = session.getAttribute("uniqueId");
        Object guestId = session.getAttribute("guestId");
        Object guestIds = session.getAttribute("guestIds");
        boolean principalMatches = (accountId != null && userId.equals(String.valueOf(accountId))) ||
                (guestId != null && userId.equals(String.valueOf(guestId))) ||
                (guestIds instanceof Set && ((Set<?>) guestIds).contains(userId));
        return principalMatches && chessManager.isPlayerInGame(gameId, userId);
    }
}
