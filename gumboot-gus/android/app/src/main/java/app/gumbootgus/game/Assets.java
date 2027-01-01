package app.gumbootgus.game;

import java.util.Locale;

/** Works out which packaged file, if any, a request from the page is for. */
final class Assets {

    /** Android sets this address aside for an app's own files, so nothing here ever reaches the internet. */
    static final String HOST = "appassets.androidplatform.net";
    static final String START = "https://" + HOST + "/index.html";

    private Assets() {}

    /** The file to open from the app's assets, or null if the request is for anything else. */
    static String file(String scheme, String host, String path) {
        if (!"https".equals(scheme) || !HOST.equals(host) || path == null || !path.startsWith("/")) return null;
        String file = path.substring(1);
        if (file.isEmpty()) file = "index.html";
        for (String part : file.split("/", -1)) {
            if (part.isEmpty() || part.equals("..") || part.equals(".")) return null;
        }
        return file;
    }

    static String type(String file) {
        switch (file.substring(file.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "woff2": return "font/woff2";
            case "png": return "image/png";
            default: return "application/octet-stream";
        }
    }
}
