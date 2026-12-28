package app.noughtsandcrosses.paper;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.os.Build;
import android.view.View;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.widget.Button;
import java.util.Random;

/** One of the nine cells. A view of its own, so touch, keyboards and TalkBack all just work. */
final class CellView extends View {
    private static final long WRITE_MS = 280;

    private final Paint crossInk;
    private final Paint noughtInk;
    private final Paint press = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();
    private Sketch.Stroke[] strokes = {};
    private int mark = Game.NONE;
    private long seed;
    private float written;
    private ValueAnimator writing;

    CellView(Context context) {
        super(context);
        crossInk = Sketch.ink(context, context.getColor(R.color.cross));
        noughtInk = Sketch.ink(context, context.getColor(R.color.nought));
        press.setColor(context.getColor(R.color.press));
        setFocusable(true);
        if (Build.VERSION.SDK_INT >= 26) {
            setDefaultFocusHighlightEnabled(false);
        }
    }

    void show(int mark, long seed, boolean animate) {
        if (writing != null) {
            writing.cancel();
            writing = null;
        }
        this.mark = mark;
        this.seed = seed;
        makeStrokes();
        written = 1;
        if (animate && mark != Game.NONE) {
            written = 0;
            writing = ValueAnimator.ofFloat(0, 1).setDuration(WRITE_MS);
            writing.setInterpolator(new AccelerateDecelerateInterpolator());
            writing.addUpdateListener(a -> {
                written = (float) a.getAnimatedValue();
                invalidate();
            });
            writing.start();
        }
        invalidate();
    }

    private void makeStrokes() {
        float s = getWidth();
        if (s == 0 || mark == Game.NONE) {
            strokes = new Sketch.Stroke[0];
            return;
        }
        Random r = new Random(seed);
        r.nextInt();
        float pen = s * 0.085f;
        if (mark == Game.CROSS) {
            strokes = new Sketch.Stroke[] {
                Sketch.line(r, near(r, 0.23f), near(r, 0.22f), near(r, 0.77f), near(r, 0.79f), pen, 0.05f),
                Sketch.line(r, near(r, 0.77f), near(r, 0.21f), near(r, 0.22f), near(r, 0.78f), pen, 0.05f),
            };
        } else {
            strokes = new Sketch.Stroke[] {
                Sketch.loop(r, near(r, 0.5f), near(r, 0.5f), s * 0.285f, s * 0.3f, pen, 2, 0.09f),
            };
        }
    }

    private float near(Random r, float part) {
        return getWidth() * (part + 0.03f * (r.nextFloat() * 2 - 1));
    }

    @Override
    protected void onSizeChanged(int w, int h, int oldW, int oldH) {
        makeStrokes();
    }

    @Override
    protected void drawableStateChanged() {
        super.drawableStateChanged();
        invalidate();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        float s = getWidth();
        if ((isPressed() && mark == Game.NONE) || isFocused()) {
            canvas.drawRoundRect(s * 0.08f, s * 0.08f, s * 0.92f, s * 0.92f, s * 0.1f, s * 0.1f, press);
        }
        path.rewind();
        for (int i = 0; i < strokes.length; i++) {
            strokes[i].addTo(path, Math.min(1, written * strokes.length - i));
        }
        canvas.drawPath(path, mark == Game.CROSS ? crossInk : noughtInk);
    }

    @Override
    public CharSequence getAccessibilityClassName() {
        return Button.class.getName();
    }
}
