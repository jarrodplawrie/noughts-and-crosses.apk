package app.noughtsandcrosses.paper;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.util.AttributeSet;
import android.view.ViewGroup;
import android.widget.RadioButton;
import android.widget.TextView;
import java.util.Random;

/** A radio button that is chosen the way you'd do it on a worksheet: by circling the word. */
public final class ChoiceView extends RadioButton {
    private static final long CIRCLE_MS = 260;

    private Paint ink;
    private Path path;
    private Paint press;
    private Sketch.Stroke circle;
    private float fullSize;
    private float drawn;
    private ValueAnimator drawing;

    public ChoiceView(Context context, AttributeSet attrs) {
        super(context, attrs);
        setTypeface(Sketch.hand(context));
        fullSize = getTextSize();
        ink = Sketch.ink(context, context.getColor(R.color.cross));
        press = new Paint(Paint.ANTI_ALIAS_FLAG);
        press.setColor(context.getColor(R.color.press));
        path = new Path();
        drawn = isChecked() ? 1 : 0;
    }

    @Override
    public void setChecked(boolean checked) {
        boolean changed = checked != isChecked();
        super.setChecked(checked);
        // The superclass constructor calls this before there is anything to draw with.
        if (!changed || path == null) {
            return;
        }
        if (drawing != null) {
            drawing.cancel();
        }
        drawn = checked && !isLaidOut() ? 1 : 0;
        if (checked && isLaidOut()) {
            drawing = ValueAnimator.ofFloat(0, 1).setDuration(CIRCLE_MS);
            drawing.addUpdateListener(a -> {
                drawn = (float) a.getAnimatedValue();
                invalidate();
            });
            drawing.start();
        }
        invalidate();
    }

    @Override
    protected void onMeasure(int widthSpec, int heightSpec) {
        int room = MeasureSpec.getSize(widthSpec) - getPaddingLeft() - getPaddingRight();
        // The choices are equally wide, so size them all for the longest word.
        ViewGroup row = (ViewGroup) getParent();
        float size = fullSize;
        for (int i = 0; i < row.getChildCount(); i++) {
            String word = ((TextView) row.getChildAt(i)).getText().toString();
            size = Math.min(size, Sketch.fit(getPaint(), word, fullSize, room));
        }
        setTextSize(0, size);
        super.onMeasure(widthSpec, heightSpec);
    }

    @Override
    protected void onSizeChanged(int w, int h, int oldW, int oldH) {
        super.onSizeChanged(w, h, oldW, oldH);
        float dp = getResources().getDisplayMetrics().density;
        float words = getPaint().measureText(getText().toString());
        float rx = Math.min(w / 2f - 3 * dp, words / 2 + 13 * dp);
        float ry = h / 2f - 5 * dp;
        circle = Sketch.loop(new Random(getText().toString().hashCode()), w / 2f, h / 2f, rx, ry,
                2.6f * dp, 2.3, 0.05f);
    }

    @Override
    protected void onDraw(Canvas canvas) {
        if (isPressed() || isFocused()) {
            float r = getHeight() / 2f;
            canvas.drawRoundRect(0, 0, getWidth(), getHeight(), r, r, press);
        }
        super.onDraw(canvas);
        if (circle != null && drawn > 0) {
            path.rewind();
            circle.addTo(path, drawn);
            canvas.drawPath(path, ink);
        }
    }
}
