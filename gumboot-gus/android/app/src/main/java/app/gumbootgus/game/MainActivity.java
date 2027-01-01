package app.gumbootgus.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/**
 * Shows the game full screen. The game itself is the page in assets, which is never given network access:
 * only Google's payment library, in Shop, uses the internet.
 */
public final class MainActivity extends Activity {

    private FrameLayout frame;
    private WebView web;
    private Shop shop;                          // null in a copy that sells nothing, which has every level open

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                    ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                    : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        frame = new FrameLayout(this);
        frame.setBackgroundColor(getColor(R.color.ink));
        setContentView(frame);
        if (getResources().getBoolean(R.bool.sells)) shop = new Shop(this, this::showShop);
        openGame();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void openGame() {
        try {
            web = new WebView(this);
        } catch (RuntimeException e) {          // WebView is missing, or is being updated right now
            explainWebView();
            return;
        }
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOnLongClickListener(v -> true);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);           // keeps progress
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(false);          // every request is answered from assets, or refused, below
        s.setTextZoom(100);
        s.setSupportZoom(false);
        web.addJavascriptInterface(new Bridge(), "Native");
        web.setWebViewClient(new Client());
        frame.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(Assets.START);
        web.requestFocus();
    }

    private void explainWebView() {
        TextView text = new TextView(this);
        text.setText(R.string.old_webview);
        text.setTextColor(Color.WHITE);
        text.setTextSize(18);
        int pad = Math.round(32 * getResources().getDisplayMetrics().density);
        text.setPadding(pad, pad, pad, pad);
        frame.addView(text);
    }

    private final class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            android.net.Uri url = request.getUrl();
            String file = Assets.file(url.getScheme(), url.getHost(), url.getPath());
            if (file != null) {
                try {
                    return new WebResourceResponse(Assets.type(file), file.endsWith(".woff2") ? null : "utf-8",
                            getAssets().open(file, AssetManager.ACCESS_STREAMING));
                } catch (IOException e) {
                    // Falls through to the 404.
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return true;                        // the game never goes anywhere else
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            /* Android reclaimed the page's memory. Start it again rather than letting the app be closed. */
            frame.removeView(view);
            view.destroy();
            web = null;
            openGame();
            return true;
        }
    }

    /** What the page can ask the phone to do. */
    private final class Bridge {
        @JavascriptInterface
        public void buzz(int strength) {
            runOnUiThread(() -> {
                if (web != null) web.performHapticFeedback(strength > 1 ? HapticFeedbackConstants.LONG_PRESS : HapticFeedbackConstants.KEYBOARD_TAP);
            });
        }

        /** What is owned and what it costs, as Shop.summary puts it, or null if this copy sells nothing. */
        @JavascriptInterface
        public String shop() {
            return shop == null ? null : shop.summary();
        }

        @JavascriptInterface
        public void buy() {
            runOnUiThread(() -> {
                if (shop != null && !isFinishing()) shop.buy();
            });
        }

        @JavascriptInterface
        public void restore() {
            runOnUiThread(() -> {
                if (shop != null) shop.restore();
            });
        }
    }

    /** Tells the page to ask the shop again. */
    private void showShop() {
        if (web != null) web.evaluateJavascript("window.gameShop && gameShop()", null);
    }

    /** Back pauses or steps back through the menus; on the title screen it leaves the game. */
    private void goBack() {
        if (web == null) {
            finish();
            return;
        }
        web.evaluateJavascript("window.gameBack ? gameBack() : false", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    @Override
    public void onBackPressed() {               // Android 12 and older
        goBack();
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("window.gamePause && gamePause()", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("window.gameResume && gameResume()", null);
        }
        if (shop != null) shop.refresh();
    }

    @Override
    protected void onDestroy() {
        if (shop != null) shop.close();
        if (web != null) {
            frame.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) hideBars();
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }
}
