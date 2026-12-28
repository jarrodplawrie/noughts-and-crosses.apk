package app.noughtsandcrosses.paper;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.util.Random;
import org.junit.Test;

public class RulesTest {
    private static Game game(int first, int... moves) {
        Game g = new Game(first);
        for (int m : moves) {
            assertTrue("move " + m, g.play(m));
        }
        return g;
    }

    @Test
    public void everyLineWinsForBothMarks() {
        for (int[] line : Game.LINES) {
            for (int mark = 1; mark <= 2; mark++) {
                Game g = new Game(mark);
                int played = 0;
                for (int i = 0; played < 3; i++) {
                    g.play(line[played++]);
                    if (played < 3) {
                        for (int c = 0; c < 9; c++) {
                            boolean inLine = c == line[0] || c == line[1] || c == line[2];
                            if (!inLine && g.at(c) == Game.NONE) {
                                g.play(c);
                                break;
                            }
                        }
                    }
                }
                assertEquals(mark, g.winner());
                assertTrue(g.isOver());
                assertEquals(1, g.winningLines().size());
            }
        }
    }

    @Test
    public void refusesTakenCellsAndMovesAfterTheEnd() {
        Game g = game(Game.CROSS, 0);
        assertFalse(g.play(0));
        assertEquals(Game.NOUGHT, g.turn());
        assertFalse(g.play(9));
        assertFalse(g.play(-1));
        g = game(Game.CROSS, 0, 3, 1, 4, 2);
        assertFalse(g.play(5));
        assertEquals(5, g.played());
    }

    @Test
    public void lastMoveCanWinTwoLinesAndIsNotADraw() {
        Game g = game(Game.CROSS, 0, 1, 2, 3, 6, 5, 8, 7, 4);
        assertEquals(9, g.played());
        assertEquals(Game.CROSS, g.winner());
        assertEquals(2, g.winningLines().size());
    }

    @Test
    public void fullBoardWithNoLineIsADraw() {
        Game g = game(Game.CROSS, 0, 1, 2, 4, 3, 5, 7, 6, 8);
        assertTrue(g.isOver());
        assertEquals(Game.NONE, g.winner());
    }

    @Test
    public void savesAndRestores() {
        Game g = game(Game.NOUGHT, 4, 0, 8);
        Game r = Game.restore(g.save());
        assertEquals(g.save(), r.save());
        assertEquals(3, r.played());
        assertEquals(Game.CROSS, r.turn());
        Game won = Game.restore(game(Game.CROSS, 0, 3, 1, 4, 2).save());
        assertEquals(Game.CROSS, won.winner());
        assertNull(Game.restore(null));
        assertNull(Game.restore("junk"));
        assertNull(Game.restore("0000000003"));
    }

    /** [wins, draws, losses] for the computer over every line of play it could choose. */
    private static long[] everyRound(Computer c, Game g, int computer, int level) {
        if (g.isOver()) {
            return new long[] {
                g.winner() == computer ? 1 : 0,
                g.winner() == Game.NONE ? 1 : 0,
                g.winner() == Game.other(computer) ? 1 : 0
            };
        }
        long[] sum = new long[3];
        for (int i = 0; i < 9; i++) {
            if (g.at(i) != Game.NONE) {
                continue;
            }
            if (g.turn() == computer && !c.options(g, level).contains(i)) {
                continue;
            }
            Game next = Game.restore(g.save());
            next.play(i);
            long[] r = everyRound(c, next, computer, level);
            for (int k = 0; k < 3; k++) {
                sum[k] += r[k];
            }
        }
        return sum;
    }

    @Test
    public void hardNeverLosesWhoeverStartsAndWhateverIsPlayed() {
        Computer c = new Computer(new Random(1));
        for (int first = 1; first <= 2; first++) {
            for (int computer = 1; computer <= 2; computer++) {
                long[] r = everyRound(c, new Game(first), computer, Computer.HARD);
                System.out.println("hard, computer " + (first == computer ? "first " : "second")
                        + " wins/draws/losses over every round: " + r[0] + "/" + r[1] + "/" + r[2]);
                assertEquals(0, r[2]);
                assertTrue(r[0] > 0 && r[1] > 0);
            }
        }
    }

    @Test
    public void easyAndMediumCanBeBeaten() {
        Computer c = new Computer(new Random(1));
        for (int level = Computer.EASY; level <= Computer.MEDIUM; level++) {
            assertTrue(everyRound(c, new Game(Game.CROSS), Game.NOUGHT, level)[2] > 0);
        }
    }

    @Test
    public void mediumWinsThenBlocks() {
        Computer c = new Computer(new Random(1));
        // Noughts can win at 5 and must otherwise block at 2.
        assertEquals(5, c.choose(game(Game.CROSS, 0, 3, 1, 4, 8), Computer.MEDIUM));
        assertEquals(2, c.choose(game(Game.CROSS, 0, 4, 1), Computer.MEDIUM));
        assertEquals(5, c.choose(game(Game.CROSS, 0, 3, 1, 4, 8), Computer.EASY));
        assertEquals(6, c.options(game(Game.CROSS, 0, 4, 1), Computer.EASY).size());
    }

    /** How the levels feel: results against someone who plays at random, and against Medium's play. */
    @Test
    public void levelsGetHarder() {
        double[] lossRate = new double[4];
        for (int level = 1; level <= 3; level++) {
            Random r = new Random(7);
            Computer c = new Computer(r);
            int losses = 0;
            int wins = 0;
            int rounds = 20000;
            for (int n = 0; n < rounds; n++) {
                Game g = new Game(n % 2 == 0 ? Game.CROSS : Game.NOUGHT);
                while (!g.isOver()) {
                    // The person wins and blocks when they can, like a casual adult player.
                    g.play(c.choose(g, g.turn() == Game.NOUGHT ? level : Computer.MEDIUM));
                }
                losses += g.winner() == Game.CROSS ? 1 : 0;
                wins += g.winner() == Game.NOUGHT ? 1 : 0;
            }
            lossRate[level] = losses / (double) rounds;
            System.out.printf("level %d against a casual player: loses %.1f%%, wins %.1f%%%n",
                    level, 100.0 * losses / rounds, 100.0 * wins / rounds);
        }
        assertTrue(lossRate[1] > lossRate[2] && lossRate[2] > lossRate[3]);
        assertEquals(0, lossRate[3], 0);
        for (int cell : new Computer(new Random(1)).options(new Game(1), Computer.HARD)) {
            System.out.print("hard may open at " + cell + "  ");
        }
        System.out.println();
    }
}
