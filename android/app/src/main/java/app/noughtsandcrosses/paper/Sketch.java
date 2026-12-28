package app.noughtsandcrosses.paper;

import android.content.Context;
import android.content.res.Resources;
import android.graphics.Bitmap;
import android.graphics.BitmapShader;
import android.graphics.Color;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Build;
import java.util.Random;

/** Everything that makes the app look drawn by hand: strokes, ink and lettering. */
final class Sketch {
    private static final int STEPS = 72;
    private static Typeface hand;
    private static Typeface numbers;

    private Sketch() {}

    /** One pen stroke. It can be drawn part way, so it can be animated as if being written. */
    static final class Stroke {
        private final float[] x = new float[STEPS + 1];
        private final float[] y = new float[STEPS + 1];
        private final float[] half = new float[STEPS + 1];
        private final float[] reached = new float[STEPS + 1];
        /** For a chisel tip: how far each corner of a square end leans along the stroke. */
        private float slant;
        private boolean chisel;

        private void finish(Random r, float width) {
            finish(r, width, 0.09f);
        }

        private void finish(Random r, float width, float uneven) {
            float phase = r.nextFloat() * 6.28f;
            float wave = 5 + r.nextFloat() * 5;
            float length = 0;
            for (int i = 0; i <= STEPS; i++) {
                half[i] = width / 2 * (1 + uneven * (float) Math.sin(phase + wave * i / STEPS));
                if (i > 0) {
                    length += (float) Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
                }
                reached[i] = length;
            }
            for (int i = 0; i <= STEPS; i++) {
                reached[i] = length > 0 ? reached[i] / length : 1;
            }
        }

        /** Adds the outline of the first part of the stroke, from 0 for none to 1 for all of it. */
        void addTo(Path path, float part) {
            if (part <= 0) {
                return;
            }
            int last = STEPS;
            while (last > 1 && reached[last - 1] >= part) {
                last--;
            }
            float gap = reached[last] - reached[last - 1];
            float f = gap > 0 ? Math.min(1, (part - reached[last - 1]) / gap) : 1;
            float endX = x[last - 1] + (x[last] - x[last - 1]) * f;
            float endY = y[last - 1] + (y[last] - y[last - 1]) * f;
            float endHalf = half[last - 1] + (half[last] - half[last - 1]) * f;

            for (int side = 1; side >= -1; side -= 2) {
                for (int n = 0; n <= last; n++) {
                    int i = side > 0 ? n : last - n;
                    float dx = x[Math.min(i + 1, STEPS)] - x[Math.max(i - 1, 0)];
                    float dy = y[Math.min(i + 1, STEPS)] - y[Math.max(i - 1, 0)];
                    float d = Math.max(1e-4f, (float) Math.hypot(dx, dy));
                    boolean end = i == last;
                    float h = side * (end ? endHalf : half[i]) / d;
                    float px = (end ? endX : x[i]) - dy * h;
                    float py = (end ? endY : y[i]) + dx * h;
                    if (chisel && (end || i == 0)) {
                        px += dx / d * slant * side;
                        py += dy / d * slant * side;
                    }
                    if (side > 0 && n == 0) {
                        path.moveTo(px, py);
                    } else {
                        path.lineTo(px, py);
                    }
                }
            }
            path.close();
            if (chisel) {
                return;
            }
            // Rounded ends, wound the same way as the outline so the overlap stays filled.
            path.addCircle(x[0], y[0], half[0], Path.Direction.CCW);
            path.addCircle(endX, endY, endHalf, Path.Direction.CCW);
        }

        /** Adds the area this stroke goes around. */
        void fillTo(Path path) {
            path.moveTo(x[0], y[0]);
            for (int i = 1; i <= STEPS; i++) {
                path.lineTo(x[i], y[i]);
            }
            path.close();
        }
    }

    /** A line that bows a little, as one drawn without a ruler does. */
    static Stroke line(Random r, float x0, float y0, float x1, float y1, float width, float bow) {
        Stroke s = new Stroke();
        float mx = (x0 + x1) / 2 - (y1 - y0) * bow * spread(r);
        float my = (y0 + y1) / 2 + (x1 - x0) * bow * spread(r);
        for (int i = 0; i <= STEPS; i++) {
            float t = i / (float) STEPS;
            float a = (1 - t) * (1 - t);
            float b = 2 * t * (1 - t);
            float c = t * t;
            s.x[i] = a * x0 + b * mx + c * x1;
            s.y[i] = a * y0 + b * my + c * y1;
        }
        s.finish(r, width);
        return s;
    }

    /** One swipe of a highlighter: wide, even and square at the ends. */
    static Stroke highlight(Random r, float x0, float y0, float x1, float y1, float width) {
        Stroke s = line(r, x0, y0, x1, y1, width, 0.012f);
        s.finish(r, width, 0.02f);
        s.chisel = true;
        s.slant = width * 0.14f;
        return s;
    }

    /**
     * A closed loop that slightly overshoots its start. A squareness of 2 gives an ellipse; higher
     * values give a box with rounder or sharper corners.
     */
    static Stroke loop(Random r, float cx, float cy, float rx, float ry, float width,
            double squareness, float wobble) {
        Stroke s = new Stroke();
        double start = -Math.PI / 2 - 0.25 + 0.5 * r.nextDouble();
        double sweep = Math.PI * 2 + 0.16 + 0.2 * r.nextDouble();
        double tilt = wobble * spread(r);
        double phase = r.nextDouble() * 6.28;
        for (int i = 0; i <= STEPS; i++) {
            double t = i / (double) STEPS;
            double angle = start - sweep * t;
            double size = 1 + wobble * (0.35 * Math.sin(2 * angle + phase) + 0.9 * (0.5 - t));
            double px = rx * size * bend(Math.cos(angle), squareness);
            double py = ry * size * bend(Math.sin(angle), squareness);
            s.x[i] = (float) (cx + px - py * tilt);
            s.y[i] = (float) (cy + py + px * tilt * ry / rx);
        }
        s.finish(r, width);
        return s;
    }

    private static double bend(double v, double squareness) {
        return Math.signum(v) * Math.pow(Math.abs(v), 2 / squareness);
    }

    /** From -1 to 1, but never near 0, so nothing ever comes out ruler straight. */
    private static float spread(Random r) {
        float v = 0.45f + 0.55f * r.nextFloat();
        return r.nextBoolean() ? v : -v;
    }

    /** Ink for the light theme; chalk, with its grain, for the dark one. */
    static Paint ink(Context context, int colour) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(colour);
        Resources res = context.getResources();
        if (res.getBoolean(R.bool.chalk)) {
            p.setShader(chalk(colour, res.getDisplayMetrics().density));
            p.setAlpha(255); // the chalk already carries the colour's own transparency
        }
        return p;
    }

    private static Shader chalk(int colour, float density) {
        int size = 64;
        Random r = new Random(5);
        int[] pixels = new int[size * size];
        for (int i = 0; i < pixels.length; i++) {
            float alpha = r.nextFloat() < 0.16f ? 0.45f + 0.3f * r.nextFloat() : 0.88f + 0.12f * r.nextFloat();
            pixels[i] = Color.argb((int) (Color.alpha(colour) * alpha), Color.red(colour), Color.green(colour),
                    Color.blue(colour));
        }
        Bitmap grain = Bitmap.createBitmap(pixels, size, size, Bitmap.Config.ARGB_8888);
        BitmapShader shader = new BitmapShader(grain, Shader.TileMode.REPEAT, Shader.TileMode.REPEAT);
        Matrix scale = new Matrix();
        scale.setScale(density * 0.9f, density * 0.9f);
        shader.setLocalMatrix(scale);
        return shader;
    }

    static Typeface hand(Context context) {
        if (hand == null) {
            hand = Typeface.createFromAsset(context.getApplicationContext().getAssets(),
                    "fonts/GochiHand-Regular.ttf");
        }
        return hand;
    }

    /** Digits come from a taller hand, so that a score of 0 can't be mistaken for a nought. */
    static Typeface numbers(Context context) {
        if (numbers == null) {
            numbers = Typeface.createFromAsset(context.getApplicationContext().getAssets(),
                    "fonts/PatrickHand-Regular.ttf");
        }
        return numbers;
    }

    /** The largest text size, up to the one asked for, at which the text fits on one line. */
    static float fit(Paint paint, String text, float size, float room) {
        setSize(paint, size);
        float wide = paint.measureText(text);
        if (room > 0 && wide > room) {
            size *= room / wide * 0.98f;
            setSize(paint, size);
        }
        return size;
    }

    /** This lettering has narrow spaces, which run words together unless they are opened up. */
    private static void setSize(Paint paint, float size) {
        paint.setTextSize(size);
        if (Build.VERSION.SDK_INT >= 29) {
            paint.setWordSpacing(size * 0.13f);
        }
    }
}
