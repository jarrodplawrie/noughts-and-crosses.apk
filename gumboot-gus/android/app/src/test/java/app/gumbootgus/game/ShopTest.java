package app.gumbootgus.game;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.Shadows;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;

/** The full game, bought and refunded every way that Google Play allows. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {24, 34})
public class ShopTest {
    private FakePlay play;
    private ActivityController<MainActivity> app;

    @Before public void pretend() throws Exception {
        play = new FakePlay();
        Shop.connect = builder -> { play.listener = listener(builder); return play; };
    }

    @After public void stop() { Shop.connect = BillingClient.Builder::build; }

    /** The listener the app gave the library. */
    private static com.android.billingclient.api.PurchasesUpdatedListener listener(BillingClient.Builder b) {
        for (java.lang.reflect.Field f : BillingClient.Builder.class.getDeclaredFields()) {
            f.setAccessible(true);
            try { if (f.get(b) instanceof Shop) return (Shop) f.get(b); } catch (IllegalAccessException e) { throw new AssertionError(e); }
        }
        throw new AssertionError("no listener was set");
    }

    private void open() { app = Robolectric.buildActivity(MainActivity.class).setup(); settle(); }
    private void comeBack() { app.pause().resume(); settle(); }
    private static void settle() { Shadows.shadowOf(android.os.Looper.getMainLooper()).idle(); }

    private Shop shop() {
        try { java.lang.reflect.Field f = MainActivity.class.getDeclaredField("shop"); f.setAccessible(true); return (Shop) f.get(app.get()); } catch (ReflectiveOperationException e) { throw new AssertionError(e); }
    }

    private void says(boolean owned, boolean pending, String price, String note) throws Exception {
        settle();
        JSONObject s = new JSONObject(shop().summary());
        assertEquals(owned, s.getBoolean("owned")); assertEquals(pending, s.getBoolean("pending")); assertEquals(price, s.getString("price")); assertEquals(note, s.getString("note"));
    }

    @Test public void startsLockedWithThePriceFromGooglePlay() throws Exception { open(); says(false, false, "$4.99", ""); assertTrue(play.acknowledged.isEmpty()); }

    @Test public void buying() throws Exception {
        open(); shop().buy(); assertEquals(1, play.shown); says(false, false, "$4.99", "");
        play.owned.add(FakePlay.PAID); play.ends(BillingResponseCode.OK, FakePlay.PAID); says(true, false, "$4.99", "");
        assertEquals("Google is told it arrived, or it gives the money back", "token-full_game", play.acknowledged.get(0));
    }

    @Test public void tellsThePageWhenItIsBought() {
        open(); play.ends(BillingResponseCode.OK, FakePlay.PAID); settle();
        android.webkit.WebView web = (android.webkit.WebView) ((android.view.ViewGroup) ((android.view.ViewGroup) app.get().findViewById(android.R.id.content)).getChildAt(0)).getChildAt(0);
        assertEquals("window.gameShop && gameShop()", Shadows.shadowOf(web).getLastEvaluatedJavascript());
    }

    @Test public void staysBoughtWithNoInternet() throws Exception {
        play.owned.add(FakePlay.OLD); open(); says(true, false, "$4.99", ""); assertTrue("already acknowledged", play.acknowledged.isEmpty()); app.pause().stop().destroy();
        play = new FakePlay(); play.code = BillingResponseCode.BILLING_UNAVAILABLE; open(); says(true, false, "", "offline");
        comeBack(); says(true, false, "", "offline"); assertEquals("looks again each time the game comes back", 3, play.connects + 1);
    }

    @Test public void aFailedLookNeverLocks() throws Exception {
        play.owned.add(FakePlay.OLD); open(); says(true, false, "$4.99", "");
        play.code = BillingResponseCode.SERVICE_UNAVAILABLE; comeBack(); says(true, false, "$4.99", "offline");
    }

    @Test public void aRefundLocksItAgain() throws Exception { play.owned.add(FakePlay.OLD); open(); play.owned.clear(); comeBack(); says(false, false, "$4.99", ""); }

    @Test public void aNewPhoneFindsAnOldPurchase() throws Exception { play.owned.add(FakePlay.OLD); open(); says(true, false, "$4.99", ""); }

    @Test public void aSlowPaymentWaits() throws Exception {
        open(); play.owned.add(FakePlay.WAITING); play.ends(BillingResponseCode.OK, FakePlay.WAITING); says(false, true, "$4.99", ""); comeBack(); says(false, true, "$4.99", "");
        assertTrue("not ours to acknowledge yet", play.acknowledged.isEmpty());
        play.owned.clear(); play.owned.add(FakePlay.PAID); comeBack(); says(true, false, "$4.99", ""); assertEquals(1, play.acknowledged.size());
    }

    @Test public void aSlowPaymentThatIsCancelled() throws Exception { play.owned.add(FakePlay.WAITING); open(); says(false, true, "$4.99", ""); play.owned.clear(); comeBack(); says(false, false, "$4.99", ""); }

    @Test public void acknowledgesAgainIfTheFirstTimeWasLost() throws Exception { play.owned.add(FakePlay.PAID); open(); comeBack(); assertEquals(2, play.acknowledged.size()); says(true, false, "$4.99", ""); }

    @Test public void changingYourMindSaysNothing() throws Exception { open(); shop().buy(); play.ends(BillingResponseCode.USER_CANCELED); says(false, false, "$4.99", ""); }

    @Test public void aFailedPaymentSaysSo() throws Exception {
        open(); play.ends(BillingResponseCode.ERROR); says(false, false, "$4.99", "failed"); play.flow = BillingResponseCode.DEVELOPER_ERROR; comeBack(); says(false, false, "$4.99", "");
        shop().buy(); says(false, false, "$4.99", "failed");
    }

    @Test public void buyingItTwiceFindsTheFirst() throws Exception { open(); play.owned.add(FakePlay.OLD); play.ends(BillingResponseCode.ITEM_ALREADY_OWNED); says(true, false, "$4.99", ""); }

    @Test public void lookingForAPurchase() throws Exception { open(); shop().restore(); says(false, false, "$4.99", "none"); play.owned.add(FakePlay.OLD); shop().restore(); says(true, false, "$4.99", ""); }

    @Test public void anotherProductIsNotThisOne() throws Exception { play.owned.add(FakePlay.purchase("something_else", 0, false)); open(); says(false, false, "$4.99", ""); assertTrue(play.acknowledged.isEmpty()); }

    @Test public void notOnSaleYet() throws Exception { play.sells = false; open(); says(false, false, "", "missing"); play.sells = true; shop().buy(); assertEquals(0, play.shown); says(false, false, "$4.99", ""); }

    /** Whether the payment screen was opened with this offer's token. Its getters are the library's own. */
    private static boolean holds(Object o, String text, int deep) throws IllegalAccessException {
        if (o == null || deep == 0) return false;
        if (o instanceof String) return text.equals(o);
        if (o instanceof Iterable) { for (Object x : (Iterable<?>) o) if (holds(x, text, deep - 1)) return true; return false; }
        if (o.getClass().getName().endsWith("ProductDetails") || !o.getClass().getName().startsWith("com.android.billingclient")) return false;
        for (java.lang.reflect.Field f : o.getClass().getDeclaredFields()) { if (java.lang.reflect.Modifier.isStatic(f.getModifiers())) continue; f.setAccessible(true); if (holds(f.get(o), text, deep - 1)) return true; }
        return false;
    }

    @Test public void aSaleIsWhatPeopleSeeAndPay() throws Exception {
        play.offers = FakePlay.offer(4990000, "full", "") + "," + FakePlay.offer(2990000, "sale", "") + "," + FakePlay.offer(990000, "rent", ",\"rentalDetails\":{\"rentalPeriod\":\"P2D\"}");
        open(); says(false, false, "$2.99", ""); shop().buy(); assertEquals(1, play.shown);
        assertTrue(holds(play.asked, "sale", 6)); assertFalse(holds(play.asked, "full", 6)); assertFalse(holds(play.asked, "rent", 6));
    }

    @Test public void onlyForRentIsNotForSale() throws Exception { play.offers = FakePlay.offer(990000, "rent", ",\"rentalDetails\":{\"rentalPeriod\":\"P2D\"}"); open(); says(false, false, "", "missing"); shop().buy(); assertEquals(0, play.shown); }

    @Test public void oneOfferAlone() throws Exception { play.offers = ""; open(); says(false, false, "$4.99", ""); shop().buy(); assertTrue(holds(play.asked, "offer", 6)); }

    @Test public void noPrice() throws Exception { play.pricesFail = true; open(); says(false, false, "", "offline"); play.pricesFail = false; comeBack(); says(false, false, "$4.99", ""); }

    @Test public void letsGoOfGooglePlayAtTheEnd() { open(); app.pause().stop().destroy(); assertEquals(1, play.closed); assertFalse(play.isReady()); }
}
