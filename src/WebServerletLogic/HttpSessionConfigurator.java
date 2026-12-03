package WebServerletLogic;

import javax.servlet.http.HttpSession;
import javax.websocket.server.HandshakeRequest;
import javax.websocket.HandshakeResponse;
import javax.websocket.server.ServerEndpointConfig;

public class HttpSessionConfigurator extends ServerEndpointConfig.Configurator {
    @Override
    public void modifyHandshake(ServerEndpointConfig config, HandshakeRequest request, HandshakeResponse response) {
        Object httpSession = request.getHttpSession();
        if (httpSession instanceof HttpSession) {
            config.getUserProperties().put(HttpSession.class.getName(), httpSession);
        }
    }
}
