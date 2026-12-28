package app.noughtsandcrosses.paper;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.util.AttributeSet;
import android.view.View;
import android.view.ViewGroup;
import java.util.Random;

/** One player's name, mark and score, underlined while it is their turn. */
public final class ScoreView extends View {
    private final Paint text = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();
    private Paint ink;
    private String name = "";
    private int mark = Game.NONE;
    private int score;
    private boolean turn;

    public ScoreView(Context context, AttributeSet attrs) {
        super(context, attrs);
        ink = Sketch.ink(context, context.getColor(R.color.text_quiet));
    }

    void set(String name, int mark, int score, boolean turn) {
        this.name = name;
        this.score = score;
        this.turn = turn;
        if (mark != this.mark) {
            this.mark = mark;
            ink = Sketch.ink(getContext(), colour());
        }
        setContentDescription(mark == Game.NONE
                ? getResources().getString(R.string.score_draws, score)
                : getResources().getString(mark == Game.CROSS ? R.string.score_cross
                        : R.string.score_nought, name, score));
        invalidate();
    }

    private int colour() {
        return getContext().getColor(mark == Game.CROSS ? R.color.cross
                : mark == Game.NOUGHT ? R.color.nought : R.color.text_quiet);
    }

    private float size(int dimen) {
        return getResources().getDimension(dimen);
    }

    @Override
    protected void onMeasure(int widthSpec, int heightSpec) {
        float height = size(R.dimen.text_label) * 1.35f + size(R.dimen.text_score) * 1.25f;
        setMeasuredDimension(MeasureSpec.getSize(widthSpec), Math.round(height));
    }

    @Override
    protected void onDraw(Canvas canvas) {
        float w = getWidth();
        float dp = getResources().getDisplayMetrics().density;
        float label = size(R.dimen.text_label);

        // Name, with the mark this player writes in front of it.
        // All the names share a size, whichever of them is short of room.
        text.setTypeface(Sketch.hand(getContext()));
        float fitted = label;
        ViewGroup row = (ViewGroup) getParent();
        for (int i = 0; i < row.getChildCount(); i++) {
            ScoreView s = (ScoreView) row.getChildAt(i);
            float beside = s.mark == Game.NONE ? 0 : label * 1.08f;
            fitted = Math.min(fitted, Sketch.fit(text, s.name, label, w - beside - 8 * dp));
        }
        Sketch.fit(text, name, fitted, 0);
        float glyph = mark == Game.NONE ? 0 : fitted * 0.72f;
        float gap = mark == Game.NONE ? 0 : fitted * 0.36f;
        float words = text.measureText(name);
        float left = (w - words - glyph - gap) / 2;
        float base = label * 0.98f;
        text.setColor(getContext().getColor(R.color.text_quiet));
        canvas.drawText(name, left + glyph + gap, base, text);
        if (mark != Game.NONE) {
            drawMark(canvas, left, base - fitted * 0.33f - glyph / 2, glyph);
        }

        text.setTypeface(Sketch.numbers(getContext()));
        String number = Integer.toString(score);
        float big = Sketch.fit(text, number, size(R.dimen.text_score), w - 8 * dp);
        text.setColor(colour());
        float numberBase = label * 1.35f + size(R.dimen.text_score) * 0.82f;
        canvas.drawText(number, (w - text.measureText(number)) / 2, numberBase, text);

        if (turn) {
            float half = Math.min(w / 2 - 4 * dp, big * 0.62f);
            path.rewind();
            Sketch.line(new Random(mark), w / 2 - half, numberBase + big * 0.22f, w / 2 + half,
                    numberBase + big * 0.18f, 3 * dp, 0.02f).addTo(path, 1);
            canvas.drawPath(path, ink);
        }
    }

    private void drawMark(Canvas canvas, float x, float y, float s) {
        Random r = new Random(3);
        float pen = Math.max(s * 0.17f, 2);
        path.rewind();
        if (mark == Game.CROSS) {
            Sketch.line(r, x, y, x + s, y + s, pen, 0.05f).addTo(path, 1);
            Sketch.line(r, x + s, y, x, y + s, pen, 0.05f).addTo(path, 1);
        } else {
            Sketch.loop(r, x + s / 2, y + s / 2, s / 2, s / 2, pen, 2, 0.06f).addTo(path, 1);
        }
        canvas.drawPath(path, ink);
    }
}
