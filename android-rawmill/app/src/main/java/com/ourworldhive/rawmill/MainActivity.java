package com.ourworldhive.rawmill;

import android.Manifest;
import android.accounts.Account;
import android.accounts.AccountManager;
import android.accounts.AccountManagerCallback;
import android.accounts.AccountManagerFuture;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import org.json.JSONObject;

/**
 * Raw Mill DCS Trainer for Android: opens https://ourworldhive.com/raw-mill-sim.html.
 * The access check stays on the website and in the Firestore rules; this app holds no trainer content.
 * Copyright DUKEKRRISH. All rights reserved.
 */
public class MainActivity extends Activity {
    static final String HOME = "https://ourworldhive.com/raw-mill-sim.html?src=app";
    static final String SCOPE = "oauth2:openid email profile";
    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private String tokReq;
    private ValueCallback<Uri[]> picked;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setLayoutParams(new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        /* Android 15+ draws behind the status and navigation bars: keep the page between them */
        final android.widget.FrameLayout box = new android.widget.FrameLayout(this);
        box.setBackgroundColor(0xFF04292C);
        box.addView(web);
        if (Build.VERSION.SDK_INT >= 30) box.setOnApplyWindowInsetsListener(new android.view.View.OnApplyWindowInsetsListener() {
            @Override public android.view.WindowInsets onApplyWindowInsets(android.view.View v, android.view.WindowInsets in) {
                android.graphics.Insets i = in.getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return android.view.WindowInsets.CONSUMED;
            }
        });
        setContentView(box);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportMultipleWindows(false);
        s.setAllowFileAccess(false);
        web.setBackgroundColor(0xFF04292C);
        web.addJavascriptInterface(new Bridge(), "RMNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return outside(r.getUrl()); }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadUrl("file:///android_asset/offline.html");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picked != null) picked.onReceiveValue(null);
                picked = cb;
                try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 7); }
                catch (Exception e) { picked = null; return false; }
                return true;
            }
        });
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 3);
        web.loadUrl(HOME + (wantsRequests(getIntent()) ? "#requests" : ""));
    }

    private static boolean wantsRequests(Intent i) { return i != null && i.getBooleanExtra("requests", false); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); if (wantsRequests(i)) web.evaluateJavascript("location.hash='';location.hash='#requests'", null); }

    /** Only ourworldhive.com stays inside the app. Mail and other links open outside. */
    private boolean outside(Uri u) {
        if (u == null) return false;
        String sc = u.getScheme() == null ? "" : u.getScheme().toLowerCase(), host = u.getHost() == null ? "" : u.getHost().toLowerCase();
        if (sc.equals("https") && host.equals("ourworldhive.com")) return false;
        if (sc.equals("about") || sc.equals("blob") || sc.equals("data")) return false;
        try { startActivity(new Intent(sc.equals("mailto") ? Intent.ACTION_SENDTO : Intent.ACTION_VIEW, u)); }
        catch (Exception e) { Toast.makeText(this, "No app on this phone can open that link.", Toast.LENGTH_SHORT).show(); }
        return true;
    }

    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    /* ---- Google sign-in with the phone's own account (Google does not allow its sign-in page inside apps) ---- */
    private void askToken(String req) {
        tokReq = req;
        try { startActivityForResult(AccountManager.newChooseAccountIntent(null, null, new String[]{"com.google"}, null, null, null, null), 6); }
        catch (Exception e) { tokenDone(null, "This phone has no Google account."); }
    }
    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == 7) {
            if (picked != null) picked.onReceiveValue(res == RESULT_OK && data != null && data.getData() != null ? new Uri[]{data.getData()} : null);
            picked = null;
            return;
        }
        if (req != 6) return;
        String name = res == RESULT_OK && data != null ? data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME) : null;
        if (name == null) { tokenDone(null, "No Google account was chosen."); return; }
        try {
            AccountManager.get(this).getAuthToken(new Account(name, "com.google"), SCOPE, null, this, new AccountManagerCallback<Bundle>() {
                public void run(AccountManagerFuture<Bundle> f) {
                    try {
                        String t = f.getResult().getString(AccountManager.KEY_AUTHTOKEN);
                        if (t == null || t.length() == 0) throw new Exception("Google gave no permission.");
                        tokenDone(t, null);
                    } catch (Exception e) { tokenDone(null, "Google sign-in did not work (" + (e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage()) + ")."); }
                }
            }, ui);
        } catch (Exception e) { tokenDone(null, "Google sign-in is not available on this phone."); }
    }
    private void tokenDone(String token, String err) {
        final String req = tokReq; tokReq = null;
        if (web == null || req == null) return;
        /* the token goes only to our own page */
        String at = web.getUrl();
        if (at == null || !at.startsWith("https://ourworldhive.com/")) return;
        web.evaluateJavascript("window.rmToken&&window.rmToken(" + JSONObject.quote(req) + "," + (token == null ? "null" : JSONObject.quote(token)) + "," + (err == null ? "null" : JSONObject.quote(err)) + ")", null);
    }

    /** What the page can ask the phone to do. */
    private class Bridge {
        @JavascriptInterface public void googleToken(final String req) { ui.post(new Runnable() { public void run() { askToken(req); } }); }
        /** The page calls this only when the owner account is signed in; "" switches the background check off. */
        @JavascriptInterface public void owner(String email) { Watch.setOwner(getApplicationContext(), email == null ? "" : email); }
        @JavascriptInterface public void notify(String title, String msg) { Watch.show(getApplicationContext(), title, msg); }
    }
}
