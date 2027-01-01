package app.gumbootgus.game;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingFlowParams.ProductDetailsParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.ProductDetails.OneTimePurchaseOfferDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import java.util.Collections;
import java.util.List;
import java.util.function.Function;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Sells the full game through Google Play: one payment, kept for good. What was bought is remembered on
 * the phone, so the game still opens offline, and checked with Google Play whenever that can be reached.
 */
final class Shop implements PurchasesUpdatedListener {

    /** The product's ID in Play Console. Play never lets an ID be changed or used again. */
    static final String ITEM = "full_game";

    /** Makes the connection to Google Play. The tests put a pretend one here. */
    static Function<BillingClient.Builder, BillingClient> connect = BillingClient.Builder::build;

    private final Activity activity;
    private final SharedPreferences kept;
    private final Runnable changed;
    private final BillingClient play;
    private final Handler main = new Handler(Looper.getMainLooper());

    private ProductDetails item;
    private boolean pending;
    private boolean asked;                      // the player pressed the button, so say what was found
    /* Google answers about purchases and about prices in either order, so each has its own message. */
    private String note = "", priceNote = "";

    /** What the page is told. The page reads it from a thread of its own, so it is replaced, never changed. */
    private volatile String summary;

    /** changed is run on the main thread each time the page has something new to show. */
    Shop(Activity activity, Runnable changed) {
        this.activity = activity;
        this.changed = changed;
        kept = activity.getSharedPreferences("shop", Context.MODE_PRIVATE);
        play = connect.apply(BillingClient.newBuilder(activity)
                .setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection());
        summarise();
    }

    /** {"owned":false,"pending":false,"price":"$4.99","note":""}, where note is the name of a message in the page. */
    String summary() {
        return summary;
    }

    /** Looks again at what is owned and what it costs. Called each time the game comes to the front. */
    void refresh() {
        if (play.isReady()) {
            lookUp();
        } else if (play.getConnectionState() != BillingClient.ConnectionState.CONNECTING) {
            play.startConnection(new BillingClientStateListener() {
                @Override public void onBillingSetupFinished(BillingResult result) {
                    main.post(() -> {
                        if (result.getResponseCode() == BillingResponseCode.OK) lookUp();
                        else tell("offline");
                    });
                }

                @Override public void onBillingServiceDisconnected() {
                    // The library connects again by itself the next time it is needed.
                }
            });
        }
    }

    /** The player says they have already paid. */
    void restore() {
        asked = true;
        refresh();
    }

    /** Opens Google Play's payment screen or, while there is no price, asks for one again. */
    void buy() {
        OneTimePurchaseOfferDetails offer = offer();
        if (offer == null) {
            refresh();
            return;
        }
        ProductDetailsParams.Builder what = ProductDetailsParams.newBuilder().setProductDetails(item);
        if (offer.getOfferToken() != null && !offer.getOfferToken().isEmpty()) {
            what.setOfferToken(offer.getOfferToken());
        }
        BillingResult result = play.launchBillingFlow(activity, BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Collections.singletonList(what.build())).build());
        if (result.getResponseCode() != BillingResponseCode.OK) onPurchasesUpdated(result, null);
    }

    void close() {
        play.endConnection();
    }

    /** How a purchase went. */
    @Override
    public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        main.post(() -> {
            switch (result.getResponseCode()) {
                case BillingResponseCode.OK:
                    if (purchases != null) look(purchases, false);
                    break;
                case BillingResponseCode.USER_CANCELED:
                    tell("");
                    break;
                case BillingResponseCode.ITEM_ALREADY_OWNED:
                    restore();
                    break;
                default:
                    tell("failed");
            }
        });
    }

    private void lookUp() {
        play.queryPurchasesAsync(
                QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                (result, purchases) -> main.post(() -> {
                    if (result.getResponseCode() == BillingResponseCode.OK) look(purchases, true);
                    else tell("offline");       // what was remembered still counts
                }));
        play.queryProductDetailsAsync(
                QueryProductDetailsParams.newBuilder().setProductList(Collections.singletonList(
                        QueryProductDetailsParams.Product.newBuilder().setProductId(ITEM)
                                .setProductType(BillingClient.ProductType.INAPP).build())).build(),
                (result, found) -> main.post(() -> {
                    boolean ok = result.getResponseCode() == BillingResponseCode.OK;
                    if (ok) {
                        List<ProductDetails> items = found.getProductDetailsList();
                        item = items.isEmpty() ? null : items.get(0);
                    }
                    priceNote = offer() != null ? "" : ok ? "missing" : "offline";
                    summarise();
                }));
    }

    /** Works out what a list of purchases means. everything: whether it is all there is, or only what is new. */
    private void look(List<Purchase> purchases, boolean everything) {
        boolean bought = false, waiting = false;
        for (Purchase p : purchases) {
            boolean ours = false;
            for (Purchase.Product product : p.getProductsList()) ours |= ITEM.equals(product.getProductId());
            if (!ours) continue;
            if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                bought = true;
                /* Google gives the money back after three days if the app never says it got the purchase.
                   If this fails, the next look finds it still unacknowledged and tries again. */
                if (!p.isAcknowledged()) {
                    play.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder()
                            .setPurchaseToken(p.getPurchaseToken()).build(), result -> { });
                }
            } else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                waiting = true;
            }
        }
        if (bought || everything) {             // a full list without it means the money was given back
            kept.edit().putBoolean(ITEM, bought).apply();
        }
        pending = waiting && !bought;
        note = everything && asked && !bought && !waiting ? "none" : "";
        if (everything) asked = false;
        summarise();
    }

    private void tell(String note) {
        this.note = note;
        asked = false;
        summarise();
    }

    /** The cheapest way to buy it outright, so that a sale set up in Play Console is what people see and pay. */
    private OneTimePurchaseOfferDetails offer() {
        if (item == null) return null;
        List<OneTimePurchaseOfferDetails> offers = item.getOneTimePurchaseOfferDetailsList();
        if (offers == null || offers.isEmpty()) return item.getOneTimePurchaseOfferDetails();
        OneTimePurchaseOfferDetails best = null;
        for (OneTimePurchaseOfferDetails o : offers) {
            if (o.getRentalDetails() != null || o.getPreorderDetails() != null) continue;
            if (best == null || o.getPriceAmountMicros() < best.getPriceAmountMicros()) best = o;
        }
        return best;
    }

    private void summarise() {
        OneTimePurchaseOfferDetails offer = offer();
        try {
            summary = new JSONObject().put("owned", kept.getBoolean(ITEM, false)).put("pending", pending)
                    .put("price", offer == null ? "" : offer.getFormattedPrice()).put("note", note.isEmpty() ? priceNote : note).toString();
        } catch (JSONException e) {
            throw new AssertionError(e);        // only for a number that is not a number
        }
        changed.run();
    }
}
