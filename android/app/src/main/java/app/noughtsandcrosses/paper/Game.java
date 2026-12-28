package app.noughtsandcrosses.paper;

import java.util.ArrayList;
import java.util.List;

/** The rules: one round on a 3 by 3 board. Knows nothing about Android. */
final class Game {
    static final int NONE = 0;
    static final int CROSS = 1;
    static final int NOUGHT = 2;

    static final int[][] LINES = {
        {0, 1, 2}, {3, 4, 5}, {6, 7, 8},
        {0, 3, 6}, {1, 4, 7}, {2, 5, 8},
        {0, 4, 8}, {2, 4, 6},
    };

    private final int[] cells = new int[9];
    private int turn;
    private int played;
    private int winner = NONE;

    Game(int first) {
        turn = first;
    }

    static int other(int mark) {
        return mark == CROSS ? NOUGHT : CROSS;
    }

    int at(int cell) {
        return cells[cell];
    }

    int turn() {
        return turn;
    }

    int winner() {
        return winner;
    }

    int played() {
        return played;
    }

    boolean isOver() {
        return winner != NONE || played == 9;
    }

    /** Plays the current turn's mark in a cell. Returns false, changing nothing, if it can't. */
    boolean play(int cell) {
        if (isOver() || cell < 0 || cell > 8 || cells[cell] != NONE) {
            return false;
        }
        cells[cell] = turn;
        played++;
        if (!winningLines().isEmpty()) {
            winner = turn;
        }
        turn = other(turn);
        return true;
    }

    /** Every completed line. One move can finish two at once. */
    List<int[]> winningLines() {
        List<int[]> won = new ArrayList<>();
        for (int[] l : LINES) {
            if (cells[l[0]] != NONE && cells[l[0]] == cells[l[1]] && cells[l[1]] == cells[l[2]]) {
                won.add(l);
            }
        }
        return won;
    }

    /** The empty cell that would finish a line for this mark, or -1. */
    int winningMove(int mark) {
        for (int[] l : LINES) {
            int own = 0;
            int gap = -1;
            for (int c : l) {
                if (cells[c] == mark) {
                    own++;
                } else if (cells[c] == NONE) {
                    gap = c;
                }
            }
            if (own == 2 && gap >= 0) {
                return gap;
            }
        }
        return -1;
    }

    /** Ten digits: the nine cells, then whose turn it is. */
    String save() {
        StringBuilder s = new StringBuilder(10);
        for (int c : cells) {
            s.append(c);
        }
        return s.append(turn).toString();
    }

    /** Rebuilds a round from {@link #save()}, or returns null if the text isn't one. */
    static Game restore(String saved) {
        if (saved == null || !saved.matches("[0-2]{9}[12]")) {
            return null;
        }
        Game g = new Game(saved.charAt(9) - '0');
        for (int i = 0; i < 9; i++) {
            g.cells[i] = saved.charAt(i) - '0';
            if (g.cells[i] != NONE) {
                g.played++;
            }
        }
        List<int[]> won = g.winningLines();
        if (!won.isEmpty()) {
            g.winner = g.cells[won.get(0)[0]];
        }
        return g;
    }
}
