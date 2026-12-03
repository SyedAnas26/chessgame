package WebServerletLogic.Servlets.GameServlets;

import GameLogic.Managers.PlayPgnFileManager;

import javax.servlet.ServletException;
import javax.servlet.annotation.MultipartConfig;
import javax.servlet.http.*;
import java.io.IOException;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

@MultipartConfig(maxFileSize = 16177215)
public class FileUploadServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {

    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws  IOException {
        PlayPgnFileManager playPgnFileManager = new PlayPgnFileManager();
        HttpSession session = request.getSession();
        int uniqueId;
        try {
             uniqueId = (int) session.getAttribute("uniqueId");
        }catch (NullPointerException n){
            uniqueId=0;
        }
        response.setContentType("text/html");
        if (request.getServletPath().equals("/setFileName")) {
            String fileName = request.getParameter("fileName");
            session.setAttribute("fileName",fileName);
        } else  {
            try {
                String fileName =(String) session.getAttribute("fileName");
                Part filePart = request.getPart("file");
                if (filePart == null || filePart.getSize() == 0 || filePart.getSize() > 16_000_000) {
                    throw new IllegalArgumentException("Select a non-empty PGN smaller than 16 MB");
                }
                String submittedName = filePart.getSubmittedFileName();
                if (submittedName == null || !(submittedName.toLowerCase().endsWith(".pgn") || submittedName.toLowerCase().endsWith(".txt"))) {
                    throw new IllegalArgumentException("Upload a .pgn or .txt file");
                }
                ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                int count;
                try (InputStream stream = filePart.getInputStream()) {
                    while ((count = stream.read(buffer)) != -1) bytes.write(buffer, 0, count);
                }
                String gamePlay = new String(bytes.toByteArray(), StandardCharsets.UTF_8);
                if (fileName == null || fileName.trim().isEmpty()) fileName = submittedName.substring(0, submittedName.lastIndexOf('.'));
                int idPgnLog = playPgnFileManager.storePgn(gamePlay, uniqueId, fileName);
                String url="/PlayPgn?id="+uniqueId+"&pgnlog="+idPgnLog;
                response.sendRedirect(url);
            } catch (Exception ex) {
                getServletContext().log("PGN upload failed", ex);
                response.sendRedirect("/?upload=failed");

            }
        }
    }
}
