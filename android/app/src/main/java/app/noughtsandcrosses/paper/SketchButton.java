package app.noughtsandcrosses.paper;

import android.content.Context;
import android.content.res.TypedArray;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.util.AttributeSet;
import android.widget.Button;
import java.util.Random;

/** A button in a hand-drawn box, filled in when it is the next thing to do; or just underlined. */
public final class SketchButton extends Button {
    private final Paint ink;
    private final Paint fill;
    private final Paint press = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path outline = new Path();
    private final Path area = new Path();
    private final float fullSize;
    private final boolean quiet;
    private boolean primary;

    public SketchButton(Context context, AttributeSet attrs) {
        super(context, attrs);
        TypedArray a = context.obtainStyledAttributes(attrs, R.styleable.SketchButton);
        quiet = a.getBoolean(R.styleable.SketchButton_quiet, false);
        a.recycle();
        setBackground(null);
        setStateListAnimator(null);
        setAllCaps(false);
        setTypeface(Sketch.hand(context));
        setTextColor(context.getColor(quiet ? R.color.text_quiet : R.color.text));
        fullSize = getTextSize();
        ink = Sketch.ink(context, context.getColor(quiet ? R.color.text_quiet : R.color.text));
        fill = Sketch.ink(context, context.getColor(R.color.cross));
        press.setColor(context.getColor(R.color.press));
    }

    void setPrimary(boolean primary) {
        this.primary = primary;
        setTextColor(getContext().getColor(primary ? R.color.on_primary : R.color.text));
        invalidate();
    }

    @Override
    protected void onMeasure(int widthSpec, int heightSpec) {
        int room = MeasureSpec.getSize(widthSpec) - getPaddingLeft() - getPaddingRight();
        setTextSize(0, Sketch.fit(getPaint(), getText().toString(), fullSize, room));
        super.onMeasure(widthSpec, heightSpec);
    }

    @Override
    protected void onSizeChanged(int w, int h, int oldW, int oldH) {
        super.onSizeChanged(w, h, oldW, oldH);
        makeOutline();
    }

    @Override
    protected void onTextChanged(CharSequence text, int start, int before, int after) {
        super.onTextChanged(text, start, before, after);
        if (outline != null) {
            makeOutline();
        }
    }

    private void makeOutline() {
        float w = getWidth();
        float h = getHeight();
        if (w == 0) {
            return;
        }
        float dp = getResources().getDisplayMetrics().density;
        outline.rewind();
        area.rewind();
        Random r = new Random(4);
        if (quiet) {
            float half = getPaint().measureText(getText().toString()) / 2;
            float y = h / 2 + getTextSize() * 0.62f;
            Sketch.line(r, w / 2 - half, y, w / 2 + half, y - dp, 1.6f * dp, 0.012f).addTo(outline, 1);
        } else {
            Sketch.Stroke box =
                    Sketch.loop(r, w / 2, h / 2, w / 2 - 5 * dp, h / 2 - 5 * dp, 2.4f * dp, 9, 0.022f);
            box.addTo(outline, 1);
            box.fillTo(area);
        }
    }

    @Override
    protected void onDraw(Canvas canvas) {
        float dp = getResources().getDisplayMetrics().density;
        if (primary) {
            canvas.drawPath(area, fill);
            canvas.drawPath(outline, fill);
        } else {
            canvas.drawPath(outline, ink);
        }
        if (isPressed() || isFocused()) {
            canvas.drawRoundRect(0, 0, getWidth(), getHeight(), 12 * dp, 12 * dp, press);
        }
        super.onDraw(canvas);
    }
}
