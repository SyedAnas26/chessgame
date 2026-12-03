package WebServerletLogic.Servlets.GameServlets;

import GameLogic.Managers.PlayPgnFileManager;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import java.io.IOException;
import java.io.PrintWriter;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

public class PgnGameServlet extends HttpServlet {


    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        PlayPgnFileManager playPgnFileManager = new PlayPgnFileManager();
        String responseStep = null;
        String servletPath = req.getServletPath();
        PrintWriter out = resp.getWriter();
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");
        HttpSession session = req.getSession();
        Object sessionId = session.getAttribute("uniqueId");
        int uniqueId = sessionId instanceof Number ? ((Number) sessionId).intValue() : 0;
        try {
            if (servletPath.equals("/getHistory")) {
                List<String> games = playPgnFileManager.getHistoryOfGames(uniqueId);
                out.print(new JSONArray(games).toString());
            } else {
                int step = Integer.parseInt(req.getParameter("step"));
                int logId = Integer.parseInt(req.getParameter("logid"));
                String log = req.getParameter("log");
                if (step < 1 || step > 600 || logId < 1) throw new IllegalArgumentException("Invalid replay step");
                responseStep = playPgnFileManager.playGame(log, logId, step, uniqueId);
            }
        } catch (IllegalArgumentException exception) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            responseStep = new JSONObject().put("error", "Invalid PGN replay request").toString();
        } catch (Exception exception) {
            getServletContext().log("PGN replay failed", exception);
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            responseStep = new JSONObject().put("error", "PGN replay failed").toString();
        }
        if (!servletPath.equals("/getHistory")) out.print(responseStep == null ? "null" : responseStep);
    }
}

