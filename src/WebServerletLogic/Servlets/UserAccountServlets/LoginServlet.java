package WebServerletLogic.Servlets.UserAccountServlets;

import GameLogic.Managers.DbConnector;
import org.json.JSONObject;
import util.PasswordHasher;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

import java.io.IOException;
import java.io.PrintWriter;

public class LoginServlet extends HttpServlet {

    public void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {

    }

    public void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException, ServletException {
        if (request.getServletPath().equals("/getUserId")) {

            HttpSession sess = request.getSession();
            Object sessionUserId = sess.getAttribute("userId");
            Object sessionUserName = sess.getAttribute("userName");
            Object sessionUniqueId = sess.getAttribute("uniqueId");
            JSONObject user = new JSONObject()
                    .put("user_id", sessionUserId == null ? "null" : sessionUserId)
                    .put("user_name", sessionUserName == null ? "null" : sessionUserName)
                    .put("unique_id", sessionUniqueId == null ? "null" : String.valueOf(sessionUniqueId));
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            PrintWriter out = response.getWriter();
            out.print(user.toString());

        } else {
            response.setHeader("Cache-Control", "private, no-store, no-cache, must-revalidate");
            String name = null;
            int uniqueId = 0;
            boolean success = false;
            HttpSession session = request.getSession(true);
            String thisName = request.getParameter("user_id");
            String thisPwd = request.getParameter("password");
            String query = "SELECT UserId, fullname, password FROM login WHERE username=?";

            try {
                Object[] account = (Object[]) DbConnector.get(query, res -> {
                    if (!res.next()) return null;
                    return new Object[]{res.getInt("UserId"), res.getString("fullname"), res.getString("password")};
                }, thisName);
                if (account != null && thisPwd != null && PasswordHasher.verify(thisPwd, (String) account[2])) {
                    uniqueId = (Integer) account[0];
                    name = (String) account[1];
                    success = true;
                    if (!((String) account[2]).startsWith("pbkdf2$")) {
                        DbConnector.update("UPDATE login SET password=? WHERE UserId=?", PasswordHasher.hash(thisPwd), uniqueId);
                    }
                }

            } catch (Exception e) {
                System.out.println("Exception in Login Servlet " + e);
            }

            String next = safeNext(request.getParameter("next"), "");
            if (success) {
				session.invalidate();
				session = request.getSession(true);
                session.setAttribute("userId", request.getParameter("user_id"));
                session.setAttribute("userName", name);
                session.setAttribute("uniqueId", uniqueId);
                response.sendRedirect(next.isEmpty() ? "/homepage/" + uniqueId : next);

            } else {
                session.invalidate();
                String back = "/loginpage/signin?notice=bad-login";
                if (!next.isEmpty()) back += "&next=" + java.net.URLEncoder.encode(next, "UTF-8");
                response.sendRedirect(back);
            }
        }
    }

    private static String safeNext(String next, String fallback) {
        if (next == null || !next.startsWith("/") || next.startsWith("//") || next.indexOf('\\') >= 0
                || next.indexOf('\r') >= 0 || next.indexOf('\n') >= 0) return fallback;
        if (next.startsWith("/vs?") || next.startsWith("/homepage/") || next.startsWith("/waitingforopponent/")) return next;
        return fallback;
    }
}
