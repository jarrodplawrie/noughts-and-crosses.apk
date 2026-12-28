package app.noughtsandcrosses.paper;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * The computer player.
 *
 * <p>Easy takes a win if it has one and otherwise plays anywhere. Medium also blocks, so it takes a
 * fork to beat it. Hard never loses: it plays perfectly, and where several moves are equally sound
 * it prefers the one that leaves a person the most ways to slip up.
 */
final class Computer {
    static final int EASY = 1;
    static final int MEDIUM = 2;
    static final int HARD = 3;

    /** Moves this close in trickiness count as equal, so Hard doesn't always open the same way. */
    private static final double NEARLY = 0.02;

    private final Random random;
    private final Map<Integer, double[]> solved = new HashMap<>();

    Computer(Random random) {
        this.random = random;
    }

    /** Picks a cell for whoever's turn it is. The round must not be over. */
    int choose(Game game, int level) {
        List<Integer> options = options(game, level);
        return options.get(random.nextInt(options.size()));
    }

    /** Every cell the computer might pick here; it chooses between them at random. */
    List<Integer> options(Game game, int level) {
        int me = game.turn();
        if (level == HARD) {
            return best(cellsSeenBy(game, me));
        }
        List<Integer> one = new ArrayList<>();
        int win = game.winningMove(me);
        if (win >= 0) {
            one.add(win);
            return one;
        }
        int block = game.winningMove(Game.other(me));
        if (level == MEDIUM && block >= 0) {
            one.add(block);
            return one;
        }
        for (int i = 0; i < 9; i++) {
            if (game.at(i) == Game.NONE) {
                one.add(i);
            }
        }
        return one;
    }

    /** The board as 0 for empty, 1 for the computer and 2 for the person. */
    private static int[] cellsSeenBy(Game game, int me) {
        int[] b = new int[9];
        for (int i = 0; i < 9; i++) {
            b[i] = game.at(i) == Game.NONE ? 0 : game.at(i) == me ? 1 : 2;
        }
        return b;
    }

    private List<Integer> best(int[] b) {
        double[] top = solve(b);
        List<Integer> moves = new ArrayList<>();
        for (int i = 0; i < 9; i++) {
            if (b[i] == 0) {
                double[] v = after(b, i);
                if (v[0] == top[0] && v[1] >= top[1] - NEARLY) {
                    moves.add(i);
                }
            }
        }
        return moves;
    }

    /**
     * The value of a board with the computer to move: [0] is the result against perfect play, where
     * higher is better and quicker wins score more; [1] is the average result, from -1 to 1, against
     * a casual player, who takes a win and blocks one but doesn't see a fork coming.
     */
    private double[] solve(int[] b) {
        int key = 0;
        for (int c : b) {
            key = key * 3 + c;
        }
        double[] known = solved.get(key);
        if (known != null) {
            return known;
        }
        double[] top = null;
        for (int i = 0; i < 9; i++) {
            if (b[i] == 0) {
                double[] v = after(b, i);
                if (top == null || v[0] > top[0] || (v[0] == top[0] && v[1] > top[1])) {
                    top = v;
                }
            }
        }
        solved.put(key, top);
        return top;
    }

    /** The value of a board once the computer has played cell i and the person has had their reply. */
    private double[] after(int[] b, int i) {
        b[i] = 1;
        try {
            int left = empty(b);
            if (hasLine(b, 1)) {
                return new double[] {1 + left, 1};
            }
            if (left == 0) {
                return new double[] {0, 0};
            }
            double worst = Double.MAX_VALUE;
            double total = 0;
            int replies = 0;
            int obvious = finishes(b, 2) >= 0 ? 2 : finishes(b, 1) >= 0 ? 1 : 0;
            for (int j = 0; j < 9; j++) {
                if (b[j] == 0) {
                    b[j] = 2;
                    double[] v;
                    if (hasLine(b, 2)) {
                        v = new double[] {-left, -1};
                    } else if (left == 1) {
                        v = new double[] {0, 0};
                    } else {
                        v = solve(b);
                    }
                    b[j] = obvious;
                    boolean likely = obvious == 0 || hasLine(b, obvious);
                    b[j] = 0;
                    worst = Math.min(worst, v[0]);
                    if (likely) {
                        total += v[1];
                        replies++;
                    }
                }
            }
            return new double[] {worst, total / replies};
        } finally {
            b[i] = 0;
        }
    }

    /** The empty cell that would finish a line, or -1. */
    private static int finishes(int[] b, int who) {
        for (int i = 0; i < 9; i++) {
            if (b[i] == 0) {
                b[i] = who;
                boolean line = hasLine(b, who);
                b[i] = 0;
                if (line) {
                    return i;
                }
            }
        }
        return -1;
    }

    private static int empty(int[] b) {
        int n = 0;
        for (int c : b) {
            if (c == 0) {
                n++;
            }
        }
        return n;
    }

    private static boolean hasLine(int[] b, int who) {
        for (int[] l : Game.LINES) {
            if (b[l[0]] == who && b[l[1]] == who && b[l[2]] == who) {
                return true;
            }
        }
        return false;
    }
}
