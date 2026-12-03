package util;

import javax.mail.Message;
import javax.mail.PasswordAuthentication;
import javax.mail.Session;
import javax.mail.Transport;
import javax.mail.internet.InternetAddress;
import javax.mail.internet.MimeMessage;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.Properties;


public class MailAgentService {
    public static String sendMail(String to, String challengeLink,String senderName) throws Exception {
        boolean sent=false;
        System.out.println("mailTo "+to);
        String from= "MailAgent@lichesspro.com";
        System.out.println("challenge Link "+challengeLink);
        final String username = "emailapikey";
        final  String password=getPass();
        String host = "smtp.transmail.com";
        Properties props = new Properties();
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.host", host);
        props.put("mail.smtp.ssl.trust", host);
        props.put("mail.smtp.port", "587");

        Session session = Session.getInstance(props,
                new javax.mail.Authenticator() {
                    protected PasswordAuthentication getPasswordAuthentication() {
                        return new PasswordAuthentication(username, password);
                    }
                });
        try {

            // Create a default MimeMessage object.
            Message message = new MimeMessage(session);

            // Set From: header field of the header.
            message.setFrom(new InternetAddress(from));

            // Set To: header field of the header.
            message.setRecipients(Message.RecipientType.TO,
                    InternetAddress.parse(to));

            // Set Subject: header field
            message.setSubject("Challenge Invitation");

            // Put the content of your message
            String mailContent=getMailContent();
            mailContent=mailContent.replace("Name",senderName).replace("clink",challengeLink);
            message.setContent(mailContent,"text/html; charset=utf-8");
            // Send message
            Transport.send(message);
            sent = true;
        } catch (Exception e) {
            e.printStackTrace();
        }
        if (sent) {
            return "{\"sendStatus\":\"sent\"}";
        } else
            return "{\"sendStatus\":\"failed\"}";
    }

    private static String getMailContent() throws Exception {
        return new String(Files.readAllBytes(appFile("emailUtils/MailTemplate.html")));
    }

    private static String getPass() throws Exception {
        Path passwordFile = appFile("emailUtils/passw.txt");
        if (!Files.isRegularFile(passwordFile)) {
            throw new IllegalStateException("Mail credentials are not configured");
        }
        String content = new String(Files.readAllBytes(passwordFile)).trim();
        return new String(Base64.getDecoder().decode(content));
    }

    private static Path appFile(String relativePath) {
        String configured = System.getenv("CHESS_WEB_ROOT");
        if (configured != null && !configured.trim().isEmpty()) {
            return Paths.get(configured.trim(), relativePath);
        }
        String catalinaBase = System.getProperty("catalina.base");
        if (catalinaBase != null) {
            Path deployed = Paths.get(catalinaBase, "webapps", "ROOT", relativePath);
            if (Files.exists(deployed)) return deployed;
        }
        return Paths.get(relativePath);
    }
}



