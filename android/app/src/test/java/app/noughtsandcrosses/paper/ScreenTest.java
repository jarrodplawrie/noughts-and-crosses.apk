package app.noughtsandcrosses.paper;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.app.AlertDialog;
import android.os.Bundle;
import android.os.Looper;
import android.view.View;
import android.widget.RadioButton;
import android.widget.TextView;
import java.time.Duration;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowDialog;

/** Plays the real screen on the oldest Android it supports, two in between, and the newest. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {24, 30, 36, 37}, qualifiers = "w411dp-h891dp-420dpi")
public class ScreenTest {
    private ActivityController<MainActivity> controller;
    private MainActivity screen;

    private void open(Bundle state) {
        controller = Robolectric.buildActivity(MainActivity.class);
        screen = controller.setup(state == null ? new Bundle() : state).get();
        settle();
    }

    private void open() {
        controller = Robolectric.buildActivity(MainActivity.class);
        screen = controller.setup().get();
        settle();
    }

    private static void settle() {
        shadowOf(Looper.getMainLooper()).idle();
    }

    private static void pass(long ms) {
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(ms));
    }

    private void tap(int... cells) {
        for (int c : cells) {
            // As a finger would: a cell that isn't clickable ignores it.
            CellView cell = ((BoardView) screen.findViewById(R.id.board)).cell(c);
            if (cell.isClickable()) {
                cell.performClick();
            }
            settle();
        }
    }

    private void choose(int id) {
        ((RadioButton) screen.findViewById(id)).performClick();
        settle();
    }

    private String status() {
        return ((TextView) screen.findViewById(R.id.status)).getText().toString();
    }

    private String says(int id) {
        return screen.findViewById(id).getContentDescription().toString();
    }

    private String board() {
        StringBuilder s = new StringBuilder();
        for (int i = 0; i < 9; i++) {
            String d = ((BoardView) screen.findViewById(R.id.board)).cell(i).getContentDescription().toString();
            s.append(d.endsWith("cross") ? 'x' : d.endsWith("nought") ? 'o' : '.');
        }
        return s.toString();
    }

    private int marks(char mark) {
        return (int) board().chars().filter(c -> c == mark).count();
    }

    @Test
    public void opensReadyToPlayTheComputer() {
        open();
        assertEquals("Your turn", status());
        assertEquals(".........", board());
        assertTrue(((RadioButton) screen.findViewById(R.id.medium)).isChecked());
        assertEquals("You, crosses: 0", says(R.id.score_cross));
        assertEquals("Computer, noughts: 0", says(R.id.score_nought));
        assertEquals(View.INVISIBLE, screen.findViewById(R.id.again).getVisibility());
        assertEquals(View.INVISIBLE, screen.findViewById(R.id.reset).getVisibility());
    }

    @Test
    public void twoFriendsPlayAWinThenNoughtsStart() {
        open();
        choose(R.id.friend);
        assertEquals("Crosses to play", status());
        tap(0, 3);
        assertEquals("Row 1, column 1, cross",
                ((BoardView) screen.findViewById(R.id.board)).cell(0).getContentDescription().toString());
        tap(3); // taken: ignored
        assertEquals("Crosses to play", status());
        tap(1, 4, 2);
        assertEquals("Crosses win!", status());
        assertEquals("Crosses, crosses: 1", says(R.id.score_cross));
        assertEquals("Play again", ((TextView) screen.findViewById(R.id.again)).getText().toString());

        tap(8); // too soon after the last move: must not wipe the result
        assertEquals("Crosses win!", status());
        pass(1000);
        tap(8);
        assertEquals(".........", board());
        assertEquals("Noughts to play", status());
        pass(3000); // nobody plays for a friend
        assertEquals(".........", board());
    }

    @Test
    public void drawsAreCounted() {
        open();
        choose(R.id.friend);
        tap(0, 1, 2, 4, 3, 5, 7, 6, 8);
        assertEquals("It's a draw", status());
        assertEquals("Draws: 1", says(R.id.score_draws));
        assertEquals("Crosses, crosses: 0", says(R.id.score_cross));
    }

    @Test
    public void computerRepliesOnceAndIgnoresTapsMeanwhile() {
        open();
        tap(4);
        assertEquals("Computer's turn", status());
        tap(0, 1, 2);
        assertEquals("....x....", board());
        pass(MainActivity.THINK_MS + 50);
        assertEquals(1, marks('o'));
        assertEquals("Your turn", status());
        assertTrue(says(R.id.status), says(R.id.status)
                .matches("Computer played row [1-3], column [1-3]\\. Your turn"));
        pass(5000);
        assertEquals(1, marks('o'));
    }

    @Test
    public void hardIsNeverBeatenOnTheRealScreenAndStartsEveryOtherRound() {
        open();
        choose(R.id.hard);
        java.util.Random r = new java.util.Random(3);
        for (int round = 0; round < 40; round++) {
            assertEquals(round % 2 == 0 ? "Your turn" : "Computer's turn", status());
            for (int guard = 0; guard < 200 && !status().matches(".*(win|draw).*"); guard++) {
                tap(r.nextInt(9));
                pass(MainActivity.THINK_MS + 50);
            }
            assertTrue(status(), status().matches("Computer wins|It's a draw"));
            pass(1000);
            screen.findViewById(R.id.again).performClick();
            settle();
        }
        assertEquals("You, crosses: 0", says(R.id.score_cross));
        int won = Integer.parseInt(says(R.id.score_nought).replaceAll("\\D", ""));
        int drawn = Integer.parseInt(says(R.id.score_draws).replaceAll("\\D", ""));
        assertEquals(40, won + drawn);
    }

    @Test
    public void leavingPausesTheComputerAndReturningResumesIt() {
        open();
        tap(0);
        controller.pause();
        pass(5000);
        assertEquals("x........", board());
        controller.resume();
        pass(MainActivity.THINK_MS + 50);
        assertEquals(1, marks('o'));
    }

    @Test
    public void rotationKeepsTheRoundAndDoesNotScoreItTwice() {
        open();
        choose(R.id.friend);
        tap(0, 3, 1);
        RuntimeEnvironment.setQualifiers("+land");
        controller.configurationChange();
        screen = controller.get();
        settle();
        assertEquals("xx.o.....", board());
        assertEquals("Noughts to play", status());
        tap(4, 2);
        assertEquals("Crosses win!", status());
        RuntimeEnvironment.setQualifiers("+port");
        controller.configurationChange();
        screen = controller.get();
        settle();
        assertEquals("xxxoo....", board());
        assertEquals("Crosses win!", status());
        assertEquals("Crosses, crosses: 1", says(R.id.score_cross));
    }

    @Test
    public void rotatingOnTheComputersTurnStillGetsAReply() {
        open();
        tap(4);
        controller.recreate();
        screen = controller.get();
        settle();
        assertEquals("....x....", board());
        pass(MainActivity.THINK_MS + 50);
        assertEquals(1, marks('o'));
    }

    @Test
    public void scoresAreKeptPerOpponentAndSurviveClosing() {
        open();
        choose(R.id.friend);
        tap(0, 3, 1, 4, 2);
        choose(R.id.easy);
        assertEquals("You, crosses: 0", says(R.id.score_cross));
        choose(R.id.friend);
        assertEquals("Crosses, crosses: 1", says(R.id.score_cross));
        controller.pause().stop().destroy();

        open();
        assertTrue(((RadioButton) screen.findViewById(R.id.friend)).isChecked());
        assertEquals("Crosses, crosses: 1", says(R.id.score_cross));
        assertEquals(".........", board());
    }

    @Test
    public void resetAsksFirst() {
        open();
        choose(R.id.friend);
        tap(0, 3, 1, 4, 2);
        screen.findViewById(R.id.reset).performClick();
        settle();
        AlertDialog dialog = (AlertDialog) ShadowDialog.getLatestDialog();
        assertNotNull(dialog);
        dialog.getButton(AlertDialog.BUTTON_NEGATIVE).performClick();
        settle();
        assertEquals("Crosses, crosses: 1", says(R.id.score_cross));
        screen.findViewById(R.id.reset).performClick();
        settle();
        ((AlertDialog) ShadowDialog.getLatestDialog()).getButton(AlertDialog.BUTTON_POSITIVE).performClick();
        settle();
        assertEquals("Crosses, crosses: 0", says(R.id.score_cross));
        assertEquals(View.INVISIBLE, screen.findViewById(R.id.reset).getVisibility());
    }

    @Test
    public void startAgainClearsTheBoardWithoutScoring() {
        open();
        choose(R.id.friend);
        tap(4, 0);
        screen.findViewById(R.id.again).performClick();
        settle();
        assertEquals(".........", board());
        assertEquals("Crosses to play", status());
        assertEquals("Crosses, crosses: 0", says(R.id.score_cross));
    }

    @Test
    public void everythingTappableIsBigEnoughToTap() {
        for (String size : new String[] {"w320dp-h480dp-mdpi", "w360dp-h640dp-xhdpi", "w640dp-h360dp-land-xhdpi",
                "w800dp-h1280dp-xhdpi"}) {
            RuntimeEnvironment.setQualifiers(size);
            open();
            choose(R.id.friend);
            tap(0, 3, 1, 4, 2);
            float dp = screen.getResources().getDisplayMetrics().density;
            BoardView board = screen.findViewById(R.id.board);
            View[] views = {board.cell(0), screen.findViewById(R.id.friend), screen.findViewById(R.id.easy),
                screen.findViewById(R.id.medium), screen.findViewById(R.id.hard),
                screen.findViewById(R.id.again), screen.findViewById(R.id.reset)};
            for (View v : views) {
                assertTrue(size + " " + v + " is " + v.getWidth() / dp + "x" + v.getHeight() / dp,
                        v.getWidth() / dp >= 48 && v.getHeight() / dp >= 48);
            }
            choose(R.id.medium);
            controller.pause().stop().destroy();
        }
    }
}
