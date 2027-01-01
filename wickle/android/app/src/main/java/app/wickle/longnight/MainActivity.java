package app.wickle.longnight;

import android.app.Activity;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.graphics.Insets;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.Gravity;
import android.view.Surface;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.util.Locale;

/** Shows the game, which is packed inside the app, and tells it about tilt, the back button and notches. */
public final class MainActivity extends Activity implements SensorEventListener {
    static final String PAGE = "file:///android_asset/index.html";
    /** How often the tilt is passed on. The sensor itself reports faster than this. */
    private static final long TILT_NS = 30_000_000L;

    private WebView web;
    private boolean ready;
    private SensorManager sensors;
    private Sensor gyro;
    private long lastSample;
    private long lastSent;
    private float turnX;
    private float turnY;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams window = getWindow().getAttributes();
            window.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(window);
        }
        sensors = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        gyro = sensors == null ? null : sensors.getDefaultSensor(Sensor.TYPE_GYROSCOPE);
        open();
        if (Build.VERSION.SDK_INT >= 33) {
            BackGesture.listen(this);
        }
    }

    private void open() {
        ready = false;
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.night));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setTextZoom(100);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false); // the app's own assets still load
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web.setWebViewClient(new Client());
        web.setOnApplyWindowInsetsListener((v, insets) -> {
            sendCutout(insets);
            return insets;
        });
        setContentView(web);
        web.requestFocus();
        web.loadUrl(PAGE);
    }

    private final class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return true; // the game is one page and has no links
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            view.evaluateJavascript("typeof Wickle", type -> {
                if (!"\"object\"".equals(type)) {
                    tooOld();
                    return;
                }
                ready = true;
                if (gyro != null) {
                    run("window.PhoneTilt=1");
                }
                sendCutout(view.getRootWindowInsets());
            });
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view == web) { // the system took the page's memory back: start it again
                view.destroy();
                open();
            }
            return true;
        }
    }

    private void run(String script) {
        web.evaluateJavascript(script, null);
    }

    private void tooOld() {
        TextView text = new TextView(this);
        text.setText(R.string.old_webview);
        text.setTextColor(getColor(R.color.cream));
        text.setTextSize(18);
        text.setGravity(Gravity.CENTER);
        int pad = Math.round(32 * getResources().getDisplayMetrics().density);
        text.setPadding(pad, pad, pad, pad);
        setContentView(text);
    }

    /** Keeps the buttons and counters clear of the camera notch. */
    private void sendCutout(WindowInsets insets) {
        if (!ready || insets == null || Build.VERSION.SDK_INT < 28) {
            return;
        }
        int left = 0;
        int top = 0;
        int right = 0;
        int bottom = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets cut = insets.getInsets(WindowInsets.Type.displayCutout());
            left = cut.left;
            top = cut.top;
            right = cut.right;
            bottom = cut.bottom;
        } else {
            DisplayCutout cut = insets.getDisplayCutout();
            if (cut != null) {
                left = cut.getSafeInsetLeft();
                top = cut.getSafeInsetTop();
                right = cut.getSafeInsetRight();
                bottom = cut.getSafeInsetBottom();
            }
        }
        float d = getResources().getDisplayMetrics().density;
        run(String.format(Locale.ROOT,
                "(s=>{s.setProperty('--il','%.1fpx');s.setProperty('--it','%.1fpx');s.setProperty('--ir','%.1fpx');s.setProperty('--ib','%.1fpx')})(document.documentElement.style)",
                left / d, top / d, right / d, bottom / d));
    }

    // ---- Tilt, for the off-axis view

    @Override
    public void onSensorChanged(SensorEvent event) {
        long last = lastSample;
        lastSample = event.timestamp;
        float dt = (event.timestamp - last) / 1e9f;
        if (last == 0 || dt <= 0 || dt > .1f) {
            return;
        }
        float[] turn = toScreen(event.values[0], event.values[1], getWindowManager().getDefaultDisplay().getRotation());
        turnX += turn[0] * dt;
        turnY += turn[1] * dt;
        if (!ready || event.timestamp - lastSent < TILT_NS) {
            return;
        }
        float since = lastSent == 0 ? .03f : Math.min(.1f, (event.timestamp - lastSent) / 1e9f);
        lastSent = event.timestamp;
        run(String.format(Locale.ROOT, "Wickle.turn(%.5f,%.5f,%.4f)", turnX, turnY, since));
        turnX = turnY = 0;
    }

    /** Sensors report in the phone's own upright axes; the game wants the screen's. */
    static float[] toScreen(float x, float y, int rotation) {
        switch (rotation) {
            case Surface.ROTATION_90: return new float[] {-y, x};
            case Surface.ROTATION_180: return new float[] {-x, -y};
            case Surface.ROTATION_270: return new float[] {y, -x};
            default: return new float[] {x, y};
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) { }

    // ---- Coming and going

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (ready) {
            run("Wickle.sleep(false)");
        }
        if (gyro != null) {
            lastSample = 0;
            sensors.registerListener(this, gyro, SensorManager.SENSOR_DELAY_GAME);
        }
    }

    @Override
    protected void onPause() {
        if (gyro != null) {
            sensors.unregisterListener(this);
        }
        if (ready) {
            run("Wickle.sleep(true)");
        }
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        ready = false;
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) {
            hideBars();
        }
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /** Back pauses the game, then steps out through the menus, then leaves. */
    void goBack() {
        if (!ready) {
            finish();
            return;
        }
        web.evaluateJavascript("Wickle.back()", handled -> {
            if (!"true".equals(handled)) {
                finish();
            }
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        goBack();
    }

    /** Kept apart so that older phones, which lack these classes, never load it. */
    private static final class BackGesture {
        static void listen(MainActivity screen) {
            OnBackInvokedCallback back = screen::goBack;
            screen.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, back);
        }
    }
}
