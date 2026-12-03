package GameLogic.Managers;

import GameLogic.PureLogic.Stockfish;

public class StockfishConnector {


    public String getAiMove(String FEN, int skill) {
        Stockfish client = new Stockfish();
        if (!client.startEngine()) throw new IllegalStateException("Stockfish could not be started");
        if (skill <= 0) {
            skill = 1;
        }
        if (skill > 20) {
            skill = 20;
        }
        try {
            client.sendCommand("uci");
            client.waitFor("uciok", 5000);
            int depth = Math.max(2, Math.min(12, 2 + skill / 2));
            return client.getBestMove(FEN, depth, skill);
        } finally {
            client.stopEngine();
        }
    }

    public String getEvalScore(String FEN) {
        Stockfish client = new Stockfish();
        if (!client.startEngine()) throw new IllegalStateException("Stockfish could not be started");
        try {
            client.sendCommand("uci");
            client.waitFor("uciok", 5000);
            return String.valueOf(client.getEvalScore(FEN, 400));
        } finally {
            client.stopEngine();
        }

    }
}

