package app.wickle.longnight;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.view.Surface;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import java.io.InputStream;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;

/** Opens the real screen, from the built app, on old and new Android. The game itself is tested in ../tests. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {24, 28, 30, 33, 36}, qualifiers = "w891dp-h411dp-land-420dpi")
public class ScreenTest {
    private final ActivityController<MainActivity> controller = Robolectric.buildActivity(MainActivity.class);

    private WebView page() {
        return (WebView) ((ViewGroup) controller.get().findViewById(android.R.id.content)).getChildAt(0);
    }

    @Test
    public void opensTheGame() throws Exception {
        controller.setup();
        assertEquals(MainActivity.PAGE, shadowOf(page()).getLastLoadedUrl());
        assertTrue(page().getSettings().getJavaScriptEnabled());
        assertTrue("progress is saved", page().getSettings().getDomStorageEnabled());
        for (String file : new String[] {"index.html", "js/levels.js", "js/sim.js", "js/art.js", "js/audio.js", "js/game.js", "fonts/Grandstander.ttf", "fonts/Grandstander-OFL.txt"}) {
            try (InputStream in = controller.get().getAssets().open(file)) {
                assertTrue(file, in.read() >= 0);
            }
        }
        assertNotNull(controller.get().getDrawable(R.mipmap.ic_launcher));
    }

    @Test
    public void survivesComingAndGoing() {
        controller.setup().windowFocusChanged(true).pause().stop().restart().start().resume().pause().stop().destroy();
    }

    @Test
    public void tellsPeopleWithAnOldWebViewWhatToDo() {
        controller.setup();
        WebView page = page();
        shadowOf(page).getWebViewClient().onPageFinished(page, MainActivity.PAGE);
        shadowOf(page).getLastEvaluatedJavascriptCallback().onReceiveValue("\"undefined\"");
        View shown = ((ViewGroup) controller.get().findViewById(android.R.id.content)).getChildAt(0);
        assertTrue(shown instanceof android.widget.TextView);
        controller.pause().resume();
    }

    @Test
    public void backAsksTheGameFirst() {
        controller.setup();
        WebView page = page();
        shadowOf(page).getWebViewClient().onPageFinished(page, MainActivity.PAGE);
        shadowOf(page).getLastEvaluatedJavascriptCallback().onReceiveValue("\"object\"");
        controller.get().goBack();
        assertEquals("Wickle.back()", shadowOf(page).getLastEvaluatedJavascript());
        shadowOf(page).getLastEvaluatedJavascriptCallback().onReceiveValue("true");
        assertFalse(controller.get().isFinishing());
        controller.get().goBack();
        shadowOf(page).getLastEvaluatedJavascriptCallback().onReceiveValue("false");
        assertTrue(controller.get().isFinishing());
    }

    @Test
    public void tiltFollowsTheScreen() {
        assertArrayEquals(new float[] {-2, 1}, MainActivity.toScreen(1, 2, Surface.ROTATION_90), 0);
        assertArrayEquals(new float[] {2, -1}, MainActivity.toScreen(1, 2, Surface.ROTATION_270), 0);
    }

    @Test
    public void asksForNothing() throws Exception {
        PackageInfo app = RuntimeEnvironment.getApplication().getPackageManager()
                .getPackageInfo("app.wickle.longnight", PackageManager.GET_PERMISSIONS);
        assertTrue(app.requestedPermissions == null || app.requestedPermissions.length == 0);
    }
}
