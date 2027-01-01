package app.gumbootgus.game;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class AssetsTest {
    private static String at(String path) { return Assets.file("https", Assets.HOST, path); }

    @Test public void servesTheGamesOwnFiles() {
        assertEquals("index.html", at("/index.html"));
        assertEquals("index.html", at("/"));
        assertEquals("js/main.js", at("/js/main.js"));
    }

    @Test public void refusesEverythingElse() {
        assertNull(Assets.file("https", "example.com", "/index.html"));
        assertNull(Assets.file("http", Assets.HOST, "/index.html"));
        assertNull(at("/../secret"));
        assertNull(at("/js//main.js"));
        assertNull(at(null));
    }

    @Test public void knowsFileTypes() {
        assertEquals("text/javascript", Assets.type("js/main.js"));
        assertEquals("font/woff2", Assets.type("fonts/titan-one.woff2"));
        assertEquals("application/octet-stream", Assets.type("what.ever"));
    }
}
