package com.cocos.game;

import android.app.Activity;
import android.util.Log;

import androidx.annotation.NonNull;

import com.android.billingclient.api.*;
import com.cocos.lib.JsbBridge;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Google Play Billing 桥接类
 * 通过 JsbBridge 与 Cocos Creator JS 层通信
 *
 * 在 AppActivity.onCreate() 中调用 GooglePlayBilling.init(this) 初始化
 */
public class GooglePlayBilling implements PurchasesUpdatedListener, BillingClientStateListener {

    private static final String TAG = "GooglePlayBilling";
    private static GooglePlayBilling instance;

    private Activity activity;
    private BillingClient billingClient;

    public static void init(Activity activity) {
        if (instance == null) {
            instance = new GooglePlayBilling();
        }
        instance.activity = activity;
        instance.setupCallback();
    }

    private void setupCallback() {
        JsbBridge.setCallback(new JsbBridge.ICallback() {
            @Override
            public void onScript(String event, String data) {
                if (event == null || !event.startsWith("iap:")) return;
                String action = event.substring(4);
                Log.d(TAG, "onScript: " + action + " data: " + data);

                switch (action) {
                    case "init":
                        connectBilling();
                        break;
                    case "queryProducts":
                        queryProducts(data);
                        break;
                    case "purchase":
                        launchPurchase(data);
                        break;
                    case "consume":
                        consumePurchase(data);
                        break;
                    case "restore":
                        restorePurchases();
                        break;
                }
            }
        });
    }

    private void connectBilling() {
        billingClient = BillingClient.newBuilder(activity)
                .setListener(this)
                .enablePendingPurchases()
                .build();

        billingClient.startConnection(this);
    }

    @Override
    public void onBillingSetupFinished(@NonNull BillingResult result) {
        if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
            Log.d(TAG, "Billing connected");
            sendToScript("connected", "");
        } else {
            Log.e(TAG, "Billing connect failed: " + result.getDebugMessage());
            sendToScript("disconnected", "");
        }
    }

    @Override
    public void onBillingServiceDisconnected() {
        Log.w(TAG, "Billing disconnected");
        sendToScript("disconnected", "");
    }

    private void queryProducts(String data) {
        try {
            JSONObject json = new JSONObject(data);
            JSONArray inappIds = json.optJSONArray("inapp");
            JSONArray subsIds = json.optJSONArray("subs");

            List<ProductInfo> allProducts = new ArrayList<>();

            // 查询消耗型商品
            if (inappIds != null && inappIds.length() > 0) {
                queryProductsByType(inappIds, BillingClient.ProductType.INAPP, allProducts, () -> {
                    // 查询订阅型商品
                    if (subsIds != null && subsIds.length() > 0) {
                        queryProductsByType(subsIds, BillingClient.ProductType.SUBS, allProducts, () -> {
                            sendProductsResult(allProducts);
                        });
                    } else {
                        sendProductsResult(allProducts);
                    }
                });
            } else if (subsIds != null && subsIds.length() > 0) {
                queryProductsByType(subsIds, BillingClient.ProductType.SUBS, allProducts, () -> {
                    sendProductsResult(allProducts);
                });
            }
        } catch (JSONException e) {
            Log.e(TAG, "queryProducts parse error", e);
        }
    }

    private interface QueryCallback {
        void onDone();
    }

    private static class ProductInfo {
        String productId, title, description, price, currencyCode, type;
        long priceMicros;
    }

    private void queryProductsByType(JSONArray ids, String type, List<ProductInfo> results, QueryCallback cb) {
        List<QueryProductDetailsParams.Product> productList = new ArrayList<>();
        for (int i = 0; i < ids.length(); i++) {
            String id = ids.optString(i);
            if (id != null && !id.isEmpty()) {
                productList.add(QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(id)
                        .setProductType(type)
                        .build());
            }
        }

        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(productList)
                .build();

        billingClient.queryProductDetailsAsync(params, (result, detailsList) -> {
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && detailsList != null) {
                for (ProductDetails d : detailsList) {
                    ProductInfo info = new ProductInfo();
                    info.productId = d.getProductId();
                    info.title = d.getTitle();
                    info.description = d.getDescription();
                    info.type = type;

                    ProductDetails.OneTimePurchaseOfferDetails oneTime = d.getOneTimePurchaseOfferDetails();
                    if (oneTime != null) {
                        info.price = oneTime.getFormattedPrice();
                        info.currencyCode = oneTime.getPriceCurrencyCode();
                        info.priceMicros = oneTime.getPriceAmountMicros();
                    }

                    results.add(info);
                    // 缓存 ProductDetails 用于后续购买
                    productDetailsMap.put(d.getProductId(), d);
                }
            }
            cb.onDone();
        });
    }

    private final java.util.HashMap<String, ProductDetails> productDetailsMap = new java.util.HashMap<>();

    private void sendProductsResult(List<ProductInfo> products) {
        try {
            JSONArray arr = new JSONArray();
            for (ProductInfo p : products) {
                JSONObject obj = new JSONObject();
                obj.put("productId", p.productId);
                obj.put("title", p.title);
                obj.put("description", p.description);
                obj.put("price", p.price);
                obj.put("priceCurrencyCode", p.currencyCode);
                obj.put("priceAmountMicros", p.priceMicros);
                obj.put("type", p.type);
                arr.put(obj);
            }
            sendToScript("productsLoaded", arr.toString());
        } catch (JSONException e) {
            Log.e(TAG, "sendProductsResult error", e);
        }
    }

    private void launchPurchase(String productId) {
        ProductDetails details = productDetailsMap.get(productId);
        if (details == null) {
            sendPurchaseError(-1, "Product not found: " + productId);
            return;
        }

        List<BillingFlowParams.ProductDetailsParams> productDetailsParamsList = new ArrayList<>();
        BillingFlowParams.ProductDetailsParams.Builder builder =
                BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(details);

        // 订阅商品需要设置 offerToken
        if (details.getProductType().equals(BillingClient.ProductType.SUBS)) {
            List<ProductDetails.SubscriptionOfferDetails> offers = details.getSubscriptionOfferDetails();
            if (offers != null && !offers.isEmpty()) {
                builder.setOfferToken(offers.get(0).getOfferToken());
            }
        }

        productDetailsParamsList.add(builder.build());

        BillingFlowParams flowParams = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(productDetailsParamsList)
                .build();

        billingClient.launchBillingFlow(activity, flowParams);
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, List<Purchase> purchases) {
        if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
            for (Purchase purchase : purchases) {
                handlePurchase(purchase);
            }
        } else if (result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) {
            sendPurchaseError(result.getResponseCode(), "User canceled");
        } else {
            sendPurchaseError(result.getResponseCode(), result.getDebugMessage());
        }
    }

    private void handlePurchase(Purchase purchase) {
        if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
            // 确认购买
            if (!purchase.isAcknowledged()) {
                AcknowledgePurchaseParams ackParams = AcknowledgePurchaseParams.newBuilder()
                        .setPurchaseToken(purchase.getPurchaseToken())
                        .build();
                billingClient.acknowledgePurchase(ackParams, ackResult -> {
                    Log.d(TAG, "Acknowledge result: " + ackResult.getResponseCode());
                });
            }

            try {
                JSONObject obj = new JSONObject();
                obj.put("productId", purchase.getProducts().get(0));
                obj.put("orderId", purchase.getOrderId());
                obj.put("purchaseToken", purchase.getPurchaseToken());
                obj.put("purchaseState", purchase.getPurchaseState());
                sendToScript("purchaseSuccess", obj.toString());
            } catch (JSONException e) {
                Log.e(TAG, "handlePurchase error", e);
            }
        }
    }

    private void consumePurchase(String purchaseToken) {
        ConsumeParams params = ConsumeParams.newBuilder()
                .setPurchaseToken(purchaseToken)
                .build();

        billingClient.consumeAsync(params, (result, token) -> {
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                sendToScript("consumeSuccess", token);
            } else {
                try {
                    JSONObject err = new JSONObject();
                    err.put("code", result.getResponseCode());
                    err.put("message", result.getDebugMessage());
                    sendToScript("consumeFailed", err.toString());
                } catch (JSONException e) {
                    Log.e(TAG, "consumePurchase error", e);
                }
            }
        });
    }

    private void restorePurchases() {
        QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.INAPP)
                .build();

        billingClient.queryPurchasesAsync(params, (result, purchases) -> {
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                try {
                    JSONArray arr = new JSONArray();
                    for (Purchase p : purchases) {
                        JSONObject obj = new JSONObject();
                        obj.put("productId", p.getProducts().get(0));
                        obj.put("orderId", p.getOrderId());
                        obj.put("purchaseToken", p.getPurchaseToken());
                        obj.put("purchaseState", p.getPurchaseState());
                        arr.put(obj);
                    }
                    sendToScript("restored", arr.toString());
                } catch (JSONException e) {
                    Log.e(TAG, "restorePurchases error", e);
                }
            }
        });
    }

    private void sendPurchaseError(int code, String message) {
        try {
            JSONObject err = new JSONObject();
            err.put("code", code);
            err.put("message", message);
            sendToScript("purchaseFailed", err.toString());
        } catch (JSONException e) {
            Log.e(TAG, "sendPurchaseError error", e);
        }
    }

    private void sendToScript(String event, String data) {
        activity.runOnUiThread(() -> {
            JsbBridge.sendToScript("iap:" + event, data);
        });
    }
}
