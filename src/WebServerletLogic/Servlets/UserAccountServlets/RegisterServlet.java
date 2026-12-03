package WebServerletLogic.Servlets.UserAccountServlets;

import GameLogic.Managers.DbConnector;
import util.PasswordHasher;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import java.io.IOException;
import java.sql.SQLException;

public class RegisterServlet extends HttpServlet {

    public void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
    }

    public void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException, ServletException {
        String username = request.getParameter("userId");
        String fullname = request.getParameter("name");
        String password = request.getParameter("Password");
        String email_id = request.getParameter("email");
        String rePass = request.getParameter("rePassword");
        if (username == null || fullname == null || password == null || email_id == null ||
                !password.equals(rePass) || password.length() < 8 || password.length() > 256 ||
                username.trim().isEmpty() || username.length() > 45 || fullname.trim().isEmpty() ||
                fullname.length() > 150 || email_id.length() > 150) {
            response.sendRedirect("/loginpage/signup?error=invalid");
            return;
        }

        response.setHeader("Cache-Control", "private, no-store, no-cache, must-revalidate");
        boolean success = false;
        HttpSession session = request.getSession(true);

        try {
            String q = "SELECT 1 FROM login WHERE username=?";
            Boolean exists = (Boolean) DbConnector.get(q, java.sql.ResultSet::next, username.trim());
            if (!Boolean.TRUE.equals(exists)) {
                DbConnector.update("insert into login(username,fullname,password,email_id) values(?,?,?,?)",
                        username.trim(), fullname.trim(), PasswordHasher.hash(password), email_id.trim());
                success = true;
            }
        } catch (SQLException e) {
            response.sendRedirect("/loginpage/signup?error=exists");
            return;
        } catch (Exception e) {
            throw new ServletException("Register Servlet Exception ", e);
        }

        if (success) {
            session.invalidate();
            response.sendRedirect("/loginpage/signin?notice=created");
        } else {
            response.sendRedirect("/loginpage/signup?error=exists");
        }
    }

}
    


