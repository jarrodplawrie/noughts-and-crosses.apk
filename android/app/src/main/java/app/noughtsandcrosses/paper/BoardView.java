package app.noughtsandcrosses.paper;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.util.AttributeSet;
import android.view.ViewGroup;
import android.view.animation.DecelerateInterpolator;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/** The board: a pencilled grid, nine cells, and a highlighter for the winning line. */
public final class BoardView extends ViewGroup {
    interface OnCell {
        void onCell(int cell);
    }

    private static final long SWIPE_MS = 340;
    private static final long SWIPE_DELAY_MS = 260;
    private static final float FADED = 0.28f;

    private final CellView[] cells = new CellView[9];
    private final Paint pencil;
    private final Paint highlighter;
    private final Path grid = new Path();
    private final Path swipePath = new Path();
    private final List<Sketch.Stroke> swipes = new ArrayList<>();
    private Game game = new Game(Game.CROSS);
    private long seed;
    private float swiped;
    private ValueAnimator swiping;

    public BoardView(Context context, AttributeSet attrs) {
        super(context, attrs);
        pencil = Sketch.ink(context, context.getColor(R.color.grid));
        highlighter = Sketch.ink(context, context.getColor(R.color.highlight));
        for (int i = 0; i < 9; i++) {
            cells[i] = new CellView(context);
            addView(cells[i]);
        }
        describe();
    }

    void setOnCell(OnCell listener) {
        for (int i = 0; i < 9; i++) {
            int cell = i;
            cells[i].setOnClickListener(v -> listener.onCell(cell));
        }
        describe();
    }

    CellView cell(int i) {
        return cells[i];
    }

    /** Shows a round as it stands. The seed fixes the handwriting, so it survives a rotation. */
    void show(Game game, long seed) {
        this.game = game;
        this.seed = seed;
        if (swiping != null) {
            swiping.cancel();
        }
        for (int i = 0; i < 9; i++) {
            cells[i].animate().cancel();
            cells[i].setAlpha(1);
            cells[i].show(game.at(i), seedFor(i), false);
        }
        swiped = 1;
        makeSwipes();
        fade(false);
        describe();
        invalidate();
    }

    /** Writes in the move just played, then highlights the line if it won. */
    void played(int cell) {
        cells[cell].show(game.at(cell), seedFor(cell), true);
        if (game.winner() != Game.NONE) {
            makeSwipes();
            swiped = 0;
            swiping = ValueAnimator.ofFloat(0, 1).setDuration(SWIPE_MS);
            swiping.setStartDelay(SWIPE_DELAY_MS);
            swiping.setInterpolator(new DecelerateInterpolator());
            swiping.addUpdateListener(a -> {
                swiped = (float) a.getAnimatedValue();
                invalidate();
            });
            swiping.start();
            fade(true);
        }
        describe();
    }

    private long seedFor(int cell) {
        return seed * 31 + cell * 7919L;
    }

    /** Lets the winning line stand out by fading every other mark. */
    private void fade(boolean animate) {
        if (game.winner() == Game.NONE) {
            return;
        }
        boolean[] won = new boolean[9];
        for (int[] line : game.winningLines()) {
            for (int c : line) {
                won[c] = true;
            }
        }
        for (int i = 0; i < 9; i++) {
            if (!won[i]) {
                if (animate) {
                    cells[i].animate().alpha(FADED).setStartDelay(SWIPE_DELAY_MS).setDuration(SWIPE_MS);
                } else {
                    cells[i].setAlpha(FADED);
                }
            }
        }
    }

    private void describe() {
        for (int i = 0; i < 9; i++) {
            int mark = game.at(i);
            int text = mark == Game.CROSS ? R.string.cell_cross
                    : mark == Game.NOUGHT ? R.string.cell_nought : R.string.cell_empty;
            cells[i].setContentDescription(getResources().getString(text, i / 3 + 1, i % 3 + 1));
            cells[i].setClickable(mark == Game.NONE || game.isOver());
        }
    }

    private void makeSwipes() {
        swipes.clear();
        float s = getWidth();
        if (s == 0) {
            return;
        }
        Random r = new Random(seed);
        for (int[] line : game.winningLines()) {
            float x0 = (line[0] % 3 + 0.5f) * s / 3;
            float y0 = (line[0] / 3 + 0.5f) * s / 3;
            float x1 = (line[2] % 3 + 0.5f) * s / 3;
            float y1 = (line[2] / 3 + 0.5f) * s / 3;
            // Carry on past the outer cells' centres, but stay inside the board.
            float over = 0.19f;
            float dx = (x1 - x0) * over;
            float dy = (y1 - y0) * over;
            swipes.add(Sketch.highlight(r, x0 - dx, y0 - dy, x1 + dx, y1 + dy, s * 0.13f));
        }
    }

    @Override
    protected void onMeasure(int widthSpec, int heightSpec) {
        int min = getResources().getDimensionPixelSize(R.dimen.board_min);
        int max = getResources().getDimensionPixelSize(R.dimen.board_max);
        int w = MeasureSpec.getMode(widthSpec) == MeasureSpec.UNSPECIFIED ? min
                : MeasureSpec.getSize(widthSpec);
        // Unspecified means a scrolling page is asking what the board can live with.
        int h = MeasureSpec.getMode(heightSpec) == MeasureSpec.UNSPECIFIED ? min
                : MeasureSpec.getSize(heightSpec);
        int size = Math.min(max, Math.min(w, h));
        size -= size % 3;
        int cell = MeasureSpec.makeMeasureSpec(size / 3, MeasureSpec.EXACTLY);
        for (CellView c : cells) {
            c.measure(cell, cell);
        }
        setMeasuredDimension(size, size);
    }

    @Override
    protected void onLayout(boolean changed, int l, int t, int r, int b) {
        int s = (r - l) / 3;
        for (int i = 0; i < 9; i++) {
            int x = i % 3 * s;
            int y = i / 3 * s;
            cells[i].layout(x, y, x + s, y + s);
        }
    }

    @Override
    protected void onSizeChanged(int w, int h, int oldW, int oldH) {
        Random r = new Random(11);
        float pen = Math.max(w * 0.011f, 2.5f * getResources().getDisplayMetrics().density);
        grid.rewind();
        for (int i = 1; i <= 2; i++) {
            float at = w * i / 3f;
            float in = w * 0.02f;
            float slip = w * 0.004f;
            Sketch.line(r, in, at - slip, w - in * 0.6f, at + slip, pen, 0.006f).addTo(grid, 1);
            Sketch.line(r, at + slip, in * 0.6f, at - slip, w - in, pen, 0.006f).addTo(grid, 1);
        }
        makeSwipes();
    }

    @Override
    protected void dispatchDraw(Canvas canvas) {
        swipePath.rewind();
        for (Sketch.Stroke s : swipes) {
            s.addTo(swipePath, swiped);
        }
        canvas.drawPath(swipePath, highlighter);
        canvas.drawPath(grid, pencil);
        super.dispatchDraw(canvas);
    }
}
