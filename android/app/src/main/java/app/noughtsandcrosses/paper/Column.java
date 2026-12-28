package app.noughtsandcrosses.paper;

import android.content.Context;
import android.content.res.TypedArray;
import android.util.AttributeSet;
import android.widget.LinearLayout;

/** A linear layout that stops widening at a set width, so tablets get a tidy column. */
public final class Column extends LinearLayout {
    private final int maxWidth;

    public Column(Context context, AttributeSet attrs) {
        super(context, attrs);
        TypedArray a = context.obtainStyledAttributes(attrs, R.styleable.Column);
        maxWidth = a.getDimensionPixelSize(R.styleable.Column_maxWidth, Integer.MAX_VALUE);
        a.recycle();
    }

    @Override
    protected void onMeasure(int widthSpec, int heightSpec) {
        int width = MeasureSpec.getSize(widthSpec);
        if (MeasureSpec.getMode(widthSpec) != MeasureSpec.UNSPECIFIED && width > maxWidth) {
            widthSpec = MeasureSpec.makeMeasureSpec(maxWidth, MeasureSpec.getMode(widthSpec));
        }
        super.onMeasure(widthSpec, heightSpec);
    }
}
