package WebServerletLogic.Servlets.GameServlets;

import GameLogic.Managers.AiManager;
import GameLogic.Managers.ChessManager;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.PrintWriter;
import org.json.JSONObject;
import javax.servlet.http.HttpSession;
import java.security.SecureRandom;
import java.util.HashSet;
import java.util.Set;

public class SinglePlayerServlet extends HttpServlet {

    AiManager aiManager = new AiManager();


    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String servletPath = req.getServletPath();
        PrintWriter out = resp.getWriter();
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");
        try {
            switch (servletPath) {
                case "/diff":
                    String uniqueId = req.getParameter("uniqueId");
                    String challengeType = req.getParameter("difficulty");
                    validateTimeControl(challengeType);
                    HttpSession session = req.getSession(true);
                    if (uniqueId == null || (!"0".equals(uniqueId) && !isSignedInAs(session, uniqueId))) {
                        resp.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        out.print("{\"error\":\"Sign in again to start a game\"}");
                        return;
                    }
                    if ("0".equals(uniqueId)) {
                        String guestId = (String) session.getAttribute("guestId");
                        if (guestId == null) {
                            guestId = "g" + Long.toUnsignedString(new SecureRandom().nextLong(), 36);
                            session.setAttribute("guestId", guestId);
                        }
                        addGuestId(session, guestId);
                        uniqueId = guestId;
                    }
                    String response = aiManager.createAiGame(uniqueId, challengeType);
                    out.print(response);
                    break;

                case "/aiMove":
                    String FEN = req.getParameter("gameFEN");
                    String skill = req.getParameter("skillLevel");
                    String gameId = req.getParameter("gameId");
                    String playerId = req.getParameter("uniqueId");
                    HttpSession gameSession = req.getSession(false);
                    if (gameSession == null || !isPrincipal(gameSession, playerId) ||
                            !new ChessManager().isPlayerInGame(Long.parseLong(gameId), playerId)) {
                        resp.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        out.print("{\"error\":\"You are not a player in this game\"}");
                        return;
                    }
                    String responseStep = aiManager.getAiMove(FEN, Integer.parseInt(skill));
                    out.print(responseStep);
                    break;

                default:
                    resp.setStatus(HttpServletResponse.SC_NOT_FOUND);
                    out.print("{\"error\":\"Unknown computer game action\"}");
            }
        } catch (IllegalArgumentException exception) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            out.print(new JSONObject().put("error", "Invalid game request").toString());
        } catch (Exception exception) {
            getServletContext().log("Computer game request failed", exception);
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            out.print(new JSONObject().put("error", "Computer game request failed").toString());
        }
    }

    private boolean isSignedInAs(HttpSession session, String userId) {
        Object sessionId = session.getAttribute("uniqueId");
        return sessionId != null && String.valueOf(sessionId).equals(userId);
    }

    private boolean isPrincipal(HttpSession session, String userId) {
        Object guestIds = session.getAttribute("guestIds");
        return userId != null && (isSignedInAs(session, userId) ||
                (guestIds instanceof Set && ((Set<?>) guestIds).contains(userId)) || userId.equals(session.getAttribute("guestId")));
    }

    private void validateTimeControl(String value) {
        if (value == null || !(value.matches("[1-4]") || value.matches("5&[0-9]+&[0-9]+"))) {
            throw new IllegalArgumentException("Unknown time control");
        }
        if (value.startsWith("5&")) {
            String[] parts = value.split("&");
            int seconds = Integer.parseInt(parts[1]);
            int increment = Integer.parseInt(parts[2]);
            if (seconds < 60 || seconds > 1800 || increment < 0 || increment > 60) {
                throw new IllegalArgumentException("Custom time control is outside the allowed range");
            }
        }
    }

    @SuppressWarnings("unchecked")
    private void addGuestId(HttpSession session, String guestId) {
        Set<String> guestIds = (Set<String>) session.getAttribute("guestIds");
        if (guestIds == null) guestIds = new HashSet<String>();
        guestIds.add(guestId);
        session.setAttribute("guestIds", guestIds);
    }
}
