package app.gumbootgus.game;

import android.app.Activity;
import com.android.billingclient.api.*;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Set;

/** Stands in for Google Play, so that the tests can decide what it says and see what it was asked. */
class FakePlay extends BillingClient {
    static final String PAID = purchase(Shop.ITEM, 0, false), WAITING = purchase(Shop.ITEM, 4, false), OLD = purchase(Shop.ITEM, 0, true);

    PurchasesUpdatedListener listener;
    int state = ConnectionState.DISCONNECTED, connects, code = BillingResponseCode.OK, flow = BillingResponseCode.OK;
    boolean sells = true, pricesFail;
    List<String> owned = new ArrayList<>(), acknowledged = new ArrayList<>();
    int shown, closed;
    BillingFlowParams asked;
    /** What is on offer, each as Google Play sends it. With none, only the older single price is sent. */
    String offers = offer(4990000, "offer", "");

    static String offer(int micros, String token, String more) {
        return "{\"priceAmountMicros\":" + micros + ",\"priceCurrencyCode\":\"AUD\",\"formattedPrice\":\"$" + micros / 1000000 + "." + micros / 10000 % 100 + "\",\"offerIdToken\":\"" + token + "\"" + more + "}";
    }

    static String purchase(String product, int state, boolean acknowledged) {
        return "{\"orderId\":\"GPA.1\",\"packageName\":\"app.gumbootgus.game\",\"productId\":\"" + product + "\",\"purchaseTime\":1,\"purchaseState\":"
                + state + ",\"purchaseToken\":\"token-" + product + "\",\"quantity\":1,\"acknowledged\":" + acknowledged + "}";
    }

    static BillingResult result(int code) { return BillingResult.newBuilder().setResponseCode(code).build(); }

    static List<Purchase> list(List<String> json) {
        List<Purchase> out = new ArrayList<>();
        try { for (String j : json) out.add(new Purchase(j, "signature")); } catch (org.json.JSONException e) { throw new AssertionError(e); }
        return out;
    }

    /** What Google Play does when a purchase ends, however it ends. */
    void ends(int code, String... purchases) { listener.onPurchasesUpdated(result(code), purchases.length == 0 ? null : list(Arrays.asList(purchases))); }

    @Override public int getConnectionState() { return state; }
    @Override public boolean isReady() { return state == ConnectionState.CONNECTED; }
    @Override public void startConnection(BillingClientStateListener l) { connects++; if (code == BillingResponseCode.OK) state = ConnectionState.CONNECTED; l.onBillingSetupFinished(result(code)); }
    @Override public void endConnection() { closed++; state = ConnectionState.CLOSED; }
    @Override public void queryPurchasesAsync(QueryPurchasesParams q, PurchasesResponseListener l) { l.onQueryPurchasesResponse(result(code), code == BillingResponseCode.OK ? list(owned) : Collections.emptyList()); }
    @Override public void queryProductDetailsAsync(QueryProductDetailsParams q, ProductDetailsResponseListener l) {
        List<ProductDetails> found = new ArrayList<>();
        if (sells && !pricesFail) found.add(details());
        l.onProductDetailsResponse(result(pricesFail ? BillingResponseCode.NETWORK_ERROR : code), QueryProductDetailsResult.create(found, Collections.emptyList()));
    }
    @Override public BillingResult launchBillingFlow(Activity a, BillingFlowParams p) { shown++; asked = p; return result(flow); }
    @Override public void acknowledgePurchase(AcknowledgePurchaseParams p, AcknowledgePurchaseResponseListener l) { acknowledged.add(p.getPurchaseToken()); l.onAcknowledgePurchaseResponse(result(code)); }

    /** As Google Play sends it. Its constructor is the library's own. */
    private ProductDetails details() {
        try {
            java.lang.reflect.Constructor<ProductDetails> c = ProductDetails.class.getDeclaredConstructor(String.class);
            c.setAccessible(true);
            return c.newInstance("{\"productId\":\"" + Shop.ITEM + "\",\"type\":\"inapp\",\"title\":\"Full game\",\"name\":\"Full game\",\"description\":\"d\",\"skuDetailsToken\":\"s\","
                    + "\"oneTimePurchaseOfferDetails\":" + offer(4990000, "offer", "") + (offers.isEmpty() ? "" : ",\"oneTimePurchaseOfferDetailsList\":[" + offers + "]") + "}");
        } catch (ReflectiveOperationException e) { throw new AssertionError(e); }
    }

    // Nothing below is used by the game.
    private static RuntimeException unused() { return new UnsupportedOperationException(); }
    @Override public BillingResult isFeatureSupported(String f) { throw unused(); }
    @Override public Set<SubscriptionManagementActionFlowParams.SubscriptionManagementAction> getSupportedSubscriptionManagementActions() { throw unused(); }
    @Override public void launchSubscriptionManagementActionFlow(Activity a, SubscriptionManagementActionFlowParams p, SubscriptionManagementActionFlowResponseListener l) { throw unused(); }
    @Override public void consumeAsync(ConsumeParams p, ConsumeResponseListener l) { throw unused(); }
    @Override public BillingResult showInAppMessages(Activity a, InAppMessageParams p, InAppMessageResponseListener l) { throw unused(); }
    @Override public void getBillingConfigAsync(GetBillingConfigParams p, BillingConfigResponseListener l) { throw unused(); }
    @Override public void isAlternativeBillingOnlyAvailableAsync(AlternativeBillingOnlyAvailabilityListener l) { throw unused(); }
    @Override public void createAlternativeBillingOnlyReportingDetailsAsync(AlternativeBillingOnlyReportingDetailsListener l) { throw unused(); }
    @Override public BillingResult showAlternativeBillingOnlyInformationDialog(Activity a, AlternativeBillingOnlyInformationDialogListener l) { throw unused(); }
    @Override public void isExternalOfferAvailableAsync(ExternalOfferAvailabilityListener l) { throw unused(); }
    @Override public void createExternalOfferReportingDetailsAsync(ExternalOfferReportingDetailsListener l) { throw unused(); }
    @Override public BillingResult showExternalOfferInformationDialog(Activity a, ExternalOfferInformationDialogListener l) { throw unused(); }
    @Override public void isBillingProgramAvailableAsync(int p, BillingProgramAvailabilityListener l) { throw unused(); }
    @Override public void createBillingProgramReportingDetailsAsync(BillingProgramReportingDetailsParams p, BillingProgramReportingDetailsListener l) { throw unused(); }
    @Override public void launchExternalLink(Activity a, LaunchExternalLinkParams p, LaunchExternalLinkResponseListener l) { throw unused(); }
    @Override public void showBillingProgramInformationDialog(Activity a, BillingProgramInformationDialogParams p, BillingProgramInformationDialogListener l) { throw unused(); }
    @Override public void getBillingChoiceInfoAsync(GetBillingChoiceInfoParams p, BillingChoiceInfoResponseListener l) { throw unused(); }
}
