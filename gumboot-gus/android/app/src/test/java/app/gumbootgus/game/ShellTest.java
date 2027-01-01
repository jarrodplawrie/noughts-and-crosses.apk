package app.gumbootgus.game;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import android.net.Uri;
import android.view.ViewGroup;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import java.util.Map;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;

/** Runs the real activity: the oldest Android it supports, a middling one, and a recent one. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {24, 29, 34})
public class ShellTest {
    private static WebView web(MainActivity a) { return (WebView) ((ViewGroup) ((ViewGroup) a.findViewById(android.R.id.content)).getChildAt(0)).getChildAt(0); }

    private static WebResourceRequest get(String url) {
        return new WebResourceRequest() {
            @Override public Uri getUrl() { return Uri.parse(url); }
            @Override public boolean isForMainFrame() { return false; }
            @Override public boolean isRedirect() { return false; }
            @Override public boolean hasGesture() { return false; }
            @Override public String getMethod() { return "GET"; }
            @Override public Map<String, String> getRequestHeaders() { return null; }
        };
    }

    @Test public void opensTheGameAndSurvivesPausing() {
        ActivityController<MainActivity> c = Robolectric.buildActivity(MainActivity.class).setup();
        MainActivity a = c.get();
        assertEquals(Assets.START, Shadows.shadowOf(web(a)).getLastLoadedUrl());
        assertTrue(web(a).getSettings().getJavaScriptEnabled());
        assertTrue(web(a).getSettings().getDomStorageEnabled());
        a.onWindowFocusChanged(true);
        c.pause().resume();
        assertFalse(a.isFinishing());
        c.pause().stop().destroy();
    }

    @Test public void answersOnlyFromItsOwnFiles() throws Exception {
        MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get();
        android.webkit.WebViewClient client = Shadows.shadowOf(web(a)).getWebViewClient();
        WebResourceResponse page = client.shouldInterceptRequest(web(a), get(Assets.START));
        assertEquals("text/html", page.getMimeType());
        assertNotNull(page.getData());
        assertTrue(page.getData().available() > 1000);
        assertEquals(404, client.shouldInterceptRequest(web(a), get("https://example.com/")).getStatusCode());
        assertEquals(404, client.shouldInterceptRequest(web(a), get("https://" + Assets.HOST + "/missing.js")).getStatusCode());
    }

    /** No Google Play here, so this also shows that the game copes without it. */
    @Test public void hasAShopOnlyInTheCopyThatSells() throws Exception {
        MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get();
        Shadows.shadowOf(android.os.Looper.getMainLooper()).idle();
        java.lang.reflect.Field shop = MainActivity.class.getDeclaredField("shop");
        shop.setAccessible(true);
        assertEquals(a.getResources().getBoolean(R.bool.sells), shop.get(a) != null);
        if (shop.get(a) != null) assertFalse(new org.json.JSONObject(((Shop) shop.get(a)).summary()).getBoolean("owned"));
    }

    /** Android 8 was the first to report this. */
    @Config(sdk = {29, 34})
    @Test public void startsAgainIfThePageIsReclaimed() {
        MainActivity a = Robolectric.buildActivity(MainActivity.class).setup().get();
        WebView first = web(a);
        assertTrue(Shadows.shadowOf(first).getWebViewClient().onRenderProcessGone(first, null));
        assertTrue(web(a) != first);
        assertEquals(Assets.START, Shadows.shadowOf(web(a)).getLastLoadedUrl());
    }
}
