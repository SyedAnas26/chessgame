package GameLogic.PureLogic;

import util.OSHelper;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/** Small synchronous UCI client. Each request owns and closes its engine process. */
public class Stockfish {
    private Process engineProcess;
    private BufferedReader processReader;
    private OutputStreamWriter processWriter;

    public boolean startEngine() {
        try {
            File engine = locateEngine();
            if (!engine.isFile() || !engine.canExecute()) return false;
            ProcessBuilder builder = new ProcessBuilder(engine.getAbsolutePath());
            builder.redirectErrorStream(true);
            engineProcess = builder.start();
            processReader = new BufferedReader(new InputStreamReader(engineProcess.getInputStream(), StandardCharsets.UTF_8));
            processWriter = new OutputStreamWriter(engineProcess.getOutputStream(), StandardCharsets.UTF_8);
            return true;
        } catch (Exception e) {
            stopEngine();
            return false;
        }
    }

    private File locateEngine() throws Exception {
        String configured = System.getenv("CHESS_STOCKFISH_PATH");
        if (configured == null || configured.trim().isEmpty()) configured = System.getProperty("chess.stockfish.path");
        if (configured != null && !configured.trim().isEmpty()) return new File(configured.trim());

        List<File> candidates = new ArrayList<File>();
        String catalinaBase = System.getProperty("catalina.base");
        if (catalinaBase != null) candidates.add(new File(catalinaBase, "webapps/ROOT/WEB-INF/engine/stockfish"));
        candidates.add(new File("WEB-INF/engine/stockfish"));
        switch (OSHelper.getOSType()) {
            case MAC: candidates.add(new File("engine/MacStockFish")); break;
            case WINDOWS: candidates.add(new File("engine/WindowsStockFish.exe")); break;
            default: candidates.add(new File("engine/LinuxStockFish"));
        }
        for (File candidate : candidates) if (candidate.isFile()) return candidate;
        throw new IllegalStateException("Stockfish executable not found. Set CHESS_STOCKFISH_PATH.");
    }

    public void sendCommand(String command) {
        if (processWriter == null || command == null || command.contains("\n") || command.contains("\r")) {
            throw new IllegalArgumentException("Invalid UCI command");
        }
        try {
            processWriter.write(command);
            processWriter.write("\n");
            processWriter.flush();
        } catch (Exception e) {
            throw new IllegalStateException("Could not write to Stockfish", e);
        }
    }

    public String waitFor(String expectedLine, long timeoutMillis) {
        long deadline = System.currentTimeMillis() + timeoutMillis;
        StringBuilder output = new StringBuilder();
        try {
            while (System.currentTimeMillis() < deadline && engineProcess != null && engineProcess.isAlive()) {
                if (!processReader.ready()) {
                    Thread.sleep(10L);
                    continue;
                }
                String line = processReader.readLine();
                if (line == null) break;
                output.append(line).append('\n');
                if (line.startsWith(expectedLine)) return output.toString();
            }
        } catch (Exception e) {
            throw new IllegalStateException("Failed while waiting for Stockfish", e);
        }
        throw new IllegalStateException("Stockfish timed out waiting for " + expectedLine);
    }

    public String getBestMove(String fen, int depth, int skill) {
        validateFen(fen);
        sendCommand("setoption name Skill Level value " + Math.max(0, Math.min(20, skill)));
        sendCommand("position fen " + fen);
        sendCommand("go depth " + Math.max(1, Math.min(20, depth)));
        String output = waitFor("bestmove", 30000L);
        for (String line : output.split("\\n")) {
            if (line.startsWith("bestmove ")) return line.split(" ")[1];
        }
        throw new IllegalStateException("Stockfish returned no move");
    }

    public float getEvalScore(String fen, int waitTime) {
        validateFen(fen);
        sendCommand("position fen " + fen);
        sendCommand("go movetime " + Math.max(100, Math.min(5000, waitTime)));
        String output = waitFor("bestmove", Math.max(5000L, waitTime + 5000L));
        float score = 0f;
        for (String line : output.split("\\n")) {
            if (line.startsWith("info ") && line.contains(" score cp ")) {
                try {
                    String value = line.split(" score cp ")[1].split(" ")[0];
                    score = Float.parseFloat(value) / 100f;
                } catch (RuntimeException ignored) { }
            } else if (line.startsWith("info ") && line.contains(" score mate ")) {
                try {
                    String value = line.split(" score mate ")[1].split(" ")[0];
                    score = Float.parseFloat(value) > 0 ? 100f : -100f;
                } catch (RuntimeException ignored) { }
            }
        }
        return score;
    }

    private void validateFen(String fen) {
        if (fen == null || !fen.matches("[rnbqkpRNBQKP1-8/]+ [wb] (?:K?Q?k?q?|-)(?: [a-h][36]| -) [0-9]+ [0-9]+")) {
            throw new IllegalArgumentException("Invalid FEN position");
        }
    }

    public void stopEngine() {
        try {
            if (processWriter != null) {
                processWriter.write("quit\n");
                processWriter.flush();
                processWriter.close();
            }
        } catch (Exception ignored) { }
        try { if (processReader != null) processReader.close(); } catch (Exception ignored) { }
        if (engineProcess != null) engineProcess.destroy();
        engineProcess = null;
        processReader = null;
        processWriter = null;
    }
}
