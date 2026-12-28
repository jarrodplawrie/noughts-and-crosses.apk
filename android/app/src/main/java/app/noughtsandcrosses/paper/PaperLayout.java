package app.noughtsandcrosses.paper;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.util.AttributeSet;
import android.view.View;
import android.widget.FrameLayout;

/** The squared page behind everything. Its squares line up with the board. */
public final class PaperLayout extends FrameLayout {
    private static final int SQUARES_PER_BOARD = 15;

    private final Paint rule = new Paint();
    private final Rect at = new Rect();
    private View board;

    public PaperLayout(Context context, AttributeSet attrs) {
        super(context, attrs);
        rule.setColor(context.getColor(R.color.rule));
        rule.setStrokeWidth(Math.max(1, Math.round(getResources().getDisplayMetrics().density)));
        setWillNotDraw(false);
    }

    @Override
    protected void onFinishInflate() {
        super.onFinishInflate();
        board = findViewById(R.id.board);
        board.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> invalidate());
        View page = findViewById(R.id.page);
        page.setOnScrollChangeListener((v, x, y, ox, oy) -> invalidate());
    }

    @Override
    protected void onDraw(Canvas canvas) {
        at.set(0, 0, board.getWidth(), board.getHeight());
        if (at.width() == 0) {
            return;
        }
        offsetDescendantRectToMyCoords(board, at);
        float square = at.width() / (float) SQUARES_PER_BOARD;
        for (float x = at.left % square; x < getWidth(); x += square) {
            canvas.drawLine(Math.round(x), 0, Math.round(x), getHeight(), rule);
        }
        float top = at.top % square;
        for (float y = top < 0 ? top + square : top; y < getHeight(); y += square) {
            canvas.drawLine(0, Math.round(y), getWidth(), Math.round(y), rule);
        }
    }
}
