package app.noughtsandcrosses.paper;

import android.content.Context;
import android.util.AttributeSet;
import android.widget.TextView;

/** One line of handwriting. It shrinks rather than wraps when large text settings leave no room. */
public final class HandText extends TextView {
    private final float fullSize;

    public HandText(Context context, AttributeSet attrs) {
        super(context, attrs);
        setTypeface(Sketch.hand(context));
        fullSize = getTextSize();
    }

    @Override
    protected void onMeasure(int widthSpec, int heightSpec) {
        if (MeasureSpec.getMode(widthSpec) != MeasureSpec.UNSPECIFIED) {
            int room = MeasureSpec.getSize(widthSpec) - getPaddingLeft() - getPaddingRight();
            setTextSize(0, Sketch.fit(getPaint(), getText().toString(), fullSize, room));
        }
        super.onMeasure(widthSpec, heightSpec);
    }
}
