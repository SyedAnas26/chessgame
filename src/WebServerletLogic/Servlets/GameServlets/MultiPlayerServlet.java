package WebServerletLogic.Servlets.GameServlets;

import GameLogic.Managers.MultiPlayerManager;
import org.json.JSONObject;
import util.MailAgentService;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import java.io.IOException;
import java.io.PrintWriter;
import java.util.HashSet;
import java.util.Set;

public class MultiPlayerServlet extends HttpServlet {
    private final MultiPlayerManager manager = new MultiPlayerManager();

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");
        PrintWriter out = resp.getWriter();
        String path = req.getServletPath();
        try {
            switch (path) {
                case "/createChallenge": {
                    int userId = Integer.parseInt(req.getParameter("uniqueId"));
                    String color = req.getParameter("createdPlayAs");
                    if (!isSignedInAs(req, userId) || !("w".equals(color) || "b".equals(color))) {
                        resp.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        out.print(new JSONObject().put("error", "Sign in to create a match").toString());
                        return;
                    }
                    out.print(manager.createChallenge(userId, color, req.getParameter("challengeType")));
                    break;
                }
                case "/joinGame": {
                    String joiner = req.getParameter("uniqueId");
                    if (joiner == null || (!"0".equals(joiner) && !joiner.startsWith("g") &&
                            !isSignedInAs(req, Integer.parseInt(joiner)))) {
                        resp.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        out.print("{\"invalid\":\"true\"}");
                        return;
                    }
                    String joinResponse = manager.acceptChallenge(req.getParameter("tokenId"), joiner);
                    JSONObject joined = new JSONObject(joinResponse);
                    if ("false".equals(joined.optString("invalid")) && joined.optString("joinedUser").startsWith("g")) {
                        addGuestId(req.getSession(true), joined.getString("joinedUser"));
                    }
                    out.print(joinResponse);
                    break;
                }
                case "/sendMail": {
                    int userId = Integer.parseInt(req.getParameter("uniqueId"));
                    if (!isSignedInAs(req, userId)) {
                        resp.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        out.print("{\"sendStatus\":\"failed\"}");
                        return;
                    }
                    String senderName = manager.getUserNameOf(userId);
                    out.print(MailAgentService.sendMail(req.getParameter("mailTo"), req.getParameter("challengeLink"), senderName));
                    break;
                }
                default:
                    resp.setStatus(HttpServletResponse.SC_NOT_FOUND);
                    out.print("{\"error\":\"Unknown game action\"}");
            }
        } catch (IllegalArgumentException e) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            out.print("{\"error\":\"Invalid game request\"}");
        } catch (Exception e) {
            getServletContext().log("Multiplayer request failed", e);
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            out.print("{\"error\":\"Multiplayer request failed\"}");
        }
    }

    private boolean isSignedInAs(HttpServletRequest request, int userId) {
        HttpSession session = request.getSession(false);
        Object sessionId = session == null ? null : session.getAttribute("uniqueId");
        return sessionId != null && String.valueOf(sessionId).equals(String.valueOf(userId));
    }

    @SuppressWarnings("unchecked")
    private void addGuestId(HttpSession session, String guestId) {
        Set<String> guestIds = (Set<String>) session.getAttribute("guestIds");
        if (guestIds == null) guestIds = new HashSet<String>();
        guestIds.add(guestId);
        session.setAttribute("guestIds", guestIds);
    }
}
