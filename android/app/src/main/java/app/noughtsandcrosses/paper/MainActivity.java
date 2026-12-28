package app.noughtsandcrosses.paper;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.RadioGroup;
import android.widget.TextView;
import java.util.Random;

/** The one screen. The person is always crosses; who starts swaps every round. */
public final class MainActivity extends Activity {
    static final long THINK_MS = 600;
    /** Stops a hurried tap on the last cell from also clearing the board. */
    static final long REPLAY_GUARD_MS = 700;

    private static final int[] CHOICES = {R.id.friend, R.id.easy, R.id.medium, R.id.hard};

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable computerMove = this::playComputer;
    private final Random random = new Random();
    private final Computer computer = new Computer(random);

    private Scores scores;
    private Game game;
    private int opponent;
    private int first;
    private long seed;
    private long endedAt;
    private int computerCell = -1;
    private boolean resumed;

    private BoardView board;
    private TextView status;
    private ScoreView crossScore;
    private ScoreView drawScore;
    private ScoreView noughtScore;
    private SketchButton again;
    private View reset;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        runUnderSystemBars();
        setContentView(R.layout.main);
        board = findViewById(R.id.board);
        status = findViewById(R.id.status);
        crossScore = findViewById(R.id.score_cross);
        drawScore = findViewById(R.id.score_draws);
        noughtScore = findViewById(R.id.score_nought);
        again = findViewById(R.id.again);
        reset = findViewById(R.id.reset);
        keepClearOfSystemBars();

        scores = new Scores(this);
        opponent = scores.opponent();
        Game restored = state == null ? null : Game.restore(state.getString("game"));
        if (restored != null) {
            game = restored;
            first = state.getInt("first");
            seed = state.getLong("seed");
        } else {
            game = new Game(Game.CROSS);
            first = Game.CROSS;
            seed = random.nextLong();
        }

        RadioGroup choices = findViewById(R.id.choices);
        choices.check(CHOICES[opponent]);
        choices.setOnCheckedChangeListener((group, id) -> {
            for (int i = 0; i < CHOICES.length; i++) {
                if (CHOICES[i] == id && i != opponent) {
                    opponent = i;
                    scores.setOpponent(i);
                    newRound(Game.CROSS);
                }
            }
        });
        board.setOnCell(this::tapped);
        again.setOnClickListener(v -> newRound(game.isOver() ? Game.other(first) : first));
        reset.setOnClickListener(v -> askToReset());
        board.show(game, seed);
        refresh();
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        state.putString("game", game.save());
        state.putInt("first", first);
        state.putLong("seed", seed);
    }

    @Override
    protected void onResume() {
        super.onResume();
        resumed = true;
        letComputerThink();
    }

    @Override
    protected void onPause() {
        super.onPause();
        resumed = false;
        handler.removeCallbacks(computerMove);
    }

    private boolean againstComputer() {
        return opponent != Scores.FRIEND;
    }

    private boolean computersTurn() {
        return againstComputer() && !game.isOver() && game.turn() == Game.NOUGHT;
    }

    private void newRound(int starts) {
        first = starts;
        game = new Game(starts);
        seed = random.nextLong();
        computerCell = -1;
        board.show(game, seed);
        refresh();
        letComputerThink();
    }

    private void tapped(int cell) {
        if (game.isOver()) {
            if (SystemClock.uptimeMillis() - endedAt >= REPLAY_GUARD_MS) {
                newRound(Game.other(first));
            }
        } else if (!computersTurn()) {
            computerCell = -1;
            play(cell);
        }
    }

    private void letComputerThink() {
        handler.removeCallbacks(computerMove);
        if (resumed && computersTurn()) {
            handler.postDelayed(computerMove, THINK_MS);
        }
    }

    private void playComputer() {
        if (computersTurn()) {
            computerCell = computer.choose(game, opponent);
            play(computerCell);
        }
    }

    private void play(int cell) {
        if (!game.play(cell)) {
            return;
        }
        board.played(cell);
        board.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
        if (game.isOver()) {
            endedAt = SystemClock.uptimeMillis();
            scores.add(opponent, game.winner());
        }
        refresh();
        letComputerThink();
    }

    private void refresh() {
        boolean over = game.isOver();
        String message = getString(message());
        status.setText(message);
        // Someone listening rather than looking also needs to hear where the computer went.
        status.setContentDescription(computerCell < 0 ? message : getString(R.string.computer_played,
                computerCell / 3 + 1, computerCell % 3 + 1, message));

        boolean solo = againstComputer();
        crossScore.set(getString(solo ? R.string.you : R.string.crosses), Game.CROSS,
                scores.get(opponent, Game.CROSS), !over && game.turn() == Game.CROSS);
        drawScore.set(getString(R.string.draws), Game.NONE, scores.get(opponent, Game.NONE), false);
        noughtScore.set(getString(solo ? R.string.computer : R.string.noughts), Game.NOUGHT,
                scores.get(opponent, Game.NOUGHT), !over && game.turn() == Game.NOUGHT);

        again.setText(over ? R.string.play_again : R.string.start_again);
        again.setPrimary(over);
        again.setVisibility(game.played() == 0 ? View.INVISIBLE : View.VISIBLE);
        reset.setVisibility(scores.any(opponent) ? View.VISIBLE : View.INVISIBLE);
    }

    private int message() {
        boolean solo = againstComputer();
        if (game.winner() == Game.CROSS) {
            return solo ? R.string.win_you : R.string.win_crosses;
        }
        if (game.winner() == Game.NOUGHT) {
            return solo ? R.string.win_computer : R.string.win_noughts;
        }
        if (game.isOver()) {
            return R.string.draw;
        }
        if (game.turn() == Game.CROSS) {
            return solo ? R.string.turn_you : R.string.turn_crosses;
        }
        return solo ? R.string.turn_computer : R.string.turn_noughts;
    }

    private void askToReset() {
        int[] names = {R.string.friend, R.string.easy, R.string.medium, R.string.hard};
        String text = againstComputer()
                ? getString(R.string.reset_computer, getString(names[opponent]))
                : getString(R.string.reset_friend);
        new AlertDialog.Builder(this)
                .setTitle(R.string.reset_title)
                .setMessage(text)
                .setPositiveButton(R.string.reset_yes, (d, which) -> {
                    scores.reset(opponent);
                    refresh();
                })
                .setNegativeButton(R.string.reset_no, null)
                .show();
    }

    /** Android 15 insists on this. Doing it from 11 lets the paper fill the screen there as well. */
    private void runUnderSystemBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            Window window = getWindow();
            window.setDecorFitsSystemWindows(false);
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
            window.getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        }
    }

    /** Keeps the content, though not the paper, inside the system bars and any camera cutout. */
    private void keepClearOfSystemBars() {
        View page = findViewById(R.id.page);
        int left = page.getPaddingLeft();
        int top = page.getPaddingTop();
        int right = page.getPaddingRight();
        int bottom = page.getPaddingBottom();
        page.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(left + bars.left, top + bars.top, right + bars.right, bottom + bars.bottom);
            } else {
                v.setPadding(left + insets.getSystemWindowInsetLeft(),
                        top + insets.getSystemWindowInsetTop(),
                        right + insets.getSystemWindowInsetRight(),
                        bottom + insets.getSystemWindowInsetBottom());
            }
            return insets;
        });
    }
}
