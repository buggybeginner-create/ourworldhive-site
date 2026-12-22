package com.ourworldhive.meditrack;

import android.Manifest;
import android.accounts.Account;
import android.accounts.AccountManager;
import android.accounts.AccountManagerCallback;
import android.accounts.AccountManagerFuture;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.Message;
import android.os.PowerManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.HashSet;
import java.util.Set;

/**
 * MediTrack for Android: opens https://ourworldhive.com/meditrack.html and adds what a website cannot do:
 * full-screen medicine alarms that ring while the app is closed (with Taken buttons), Google Drive sign-in with
 * the phone's own Google account, saving files to Downloads, and the Android back button.
 * Copyright DUKEKRRISH. All rights reserved.
 */
public class MainActivity extends Activity {
    static final String HOME = "https://ourworldhive.com/meditrack.html?src=play";
    private final Handler ui = new Handler(Looper.getMainLooper());
    private FrameLayout root;
    private WebView web;
    private ValueCallback<Uri[]> filePick;
    private Uri camUri;
    private String tokReq, tokScope, tokKind;
    private boolean darkBars, asked;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);
        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        boolean sysDark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        darkBars = RemindReceiver.sp(this).getBoolean("dark", sysDark);
        applyBars();
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                if (Build.VERSION.SDK_INT < 30) return in;
                android.graphics.Insets s = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets k = in.getInsets(WindowInsets.Type.ime());
                v.setPadding(s.left, s.top, s.right, Math.max(s.bottom, k.bottom));
                return WindowInsets.CONSUMED;
            }
        });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " OwhApp/meditrack");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        web.addJavascriptInterface(new Bridge(), "OwhNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return outside(r.getUrl()); }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadUrl("file:///android_asset/offline.html");
            }
        });
        web.setWebChromeClient(new Chrome());
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                new android.window.OnBackInvokedCallback() { public void onBackInvoked() { goBack(); } });
        }
        RemindReceiver.restore(this);
        if (b != null) web.restoreState(b); else web.loadUrl(HOME);
    }

    private void applyBars() {
        int bg = darkBars ? Color.rgb(12, 20, 25) : Color.rgb(11, 100, 119);
        root.setBackgroundColor(darkBars ? Color.rgb(12, 20, 25) : Color.rgb(242, 246, 249));
        getWindow().getDecorView().setBackgroundColor(bg);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT < 35) { w.setStatusBarColor(bg); w.setNavigationBarColor(darkBars ? bg : Color.WHITE); }
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = w.getInsetsController();
            if (c != null) c.setSystemBarsAppearance(darkBars ? 0 : WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
        }
    }

    private static boolean ours(Uri u) {
        String h = u.getHost() == null ? "" : u.getHost().toLowerCase();
        return h.equals("ourworldhive.com") || h.endsWith(".ourworldhive.com") || h.endsWith(".firebaseapp.com") || h.endsWith("gstatic.com") || h.endsWith("googleapis.com");
    }

    /** MediTrack pages stay in the app; WhatsApp, other websites and app links open in their own app. */
    private boolean outside(Uri u) {
        if (u == null) return false;
        String sc = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
        if (sc.equals("about") || sc.equals("blob") || sc.equals("data") || sc.equals("file")) return false;
        if ((sc.equals("http") || sc.equals("https")) && ours(u) && !u.getPath().endsWith("privacy.html")) return false;
        openExternal(u);
        return true;
    }

    private void openExternal(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (Exception e) { Toast.makeText(this, "No app on this phone can open that link.", Toast.LENGTH_SHORT).show(); }
    }

    private class Chrome extends WebChromeClient {
        @Override public boolean onCreateWindow(WebView view, boolean isDialog, boolean userGesture, Message resultMsg) {
            final WebView child = new WebView(MainActivity.this);
            child.setWebViewClient(new WebViewClient() {
                boolean done;
                void take(Uri u) {
                    if (done || u == null || "about".equals(u.getScheme())) return;
                    done = true;
                    openExternal(u);
                    ui.post(new Runnable() { public void run() { try { child.destroy(); } catch (Exception ignored) { } } });
                }
                @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { take(r.getUrl()); return true; }
                @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap f) { if (url != null) { v.stopLoading(); take(Uri.parse(url)); } }
            });
            ((WebView.WebViewTransport) resultMsg.obj).setWebView(child);
            resultMsg.sendToTarget();
            return true;
        }
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (filePick != null) filePick.onReceiveValue(null);
            filePick = cb; camUri = null;
            try {
                String[] acc = p.getAcceptTypes(); boolean img = false;
                if (acc != null) for (String t : acc) if (t != null && t.startsWith("image")) img = true;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType(img ? "image/*" : "*/*");
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                Intent ch = Intent.createChooser(i, img ? "Medicine photo" : "Choose a file");
                if (img) {   /* camera too: the photo is written into MediTrack's own folder */
                    String n = "cam-" + System.currentTimeMillis() + ".jpg";
                    camUri = Files.uri(n);
                    Intent cam = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE).putExtra(android.provider.MediaStore.EXTRA_OUTPUT, camUri)
                        .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    cam.setClipData(android.content.ClipData.newRawUri("", camUri));
                    ch.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
                }
                startActivityForResult(ch, 5);
            } catch (Exception e) { filePick = null; cb.onReceiveValue(null); }
            return true;
        }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == 6) {
            String name = res == RESULT_OK && data != null ? data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME) : null;
            if (name == null) tokenDone(null, null, "No Google account was chosen."); else { rememberAcct(name); fetchToken(name, false); }
            return;
        }
        if (req == 5 && filePick != null) {
            Uri[] out = null;
            if (res == RESULT_OK) {
                if (data != null && data.getClipData() != null && data.getClipData().getItemCount() > 0 && data.getData() == null && !(camUri != null && data.getClipData().getItemAt(0).getUri() != null && camUri.equals(data.getClipData().getItemAt(0).getUri()))) {
                    out = new Uri[data.getClipData().getItemCount()];
                    for (int k = 0; k < out.length; k++) out[k] = data.getClipData().getItemAt(k).getUri();
                } else if (data != null && data.getData() != null) out = new Uri[]{data.getData()};
                else if (camUri != null) {
                    java.io.File f = new java.io.File(Files.dir(this), camUri.getLastPathSegment());
                    if (f.exists() && f.length() > 0) out = new Uri[]{camUri};
                }
            }
            filePick.onReceiveValue(out);
            filePick = null; camUri = null;
        }
    }

    private void goBack() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(function(){try{if(document.querySelector('#sh.on,#al.on')||(window.S&&S.pid)){history.back();return true}return false}catch(e){return false}})()", new ValueCallback<String>() {
            public void onReceiveValue(String r) {
                if ("true".equals(r)) return;
                if (web != null && web.canGoBack()) web.goBack(); else moveTaskToBack(true);
            }
        });
    }
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { goBack(); }

    /* ---- Google tokens from the phone's own Google account: kind "drive" (Google Drive files of this app) or "login" ---- */
    private Set<String> knownAccts() { return new HashSet<>(RemindReceiver.sp(this).getStringSet("accts", new HashSet<String>())); }
    private void rememberAcct(String email) { Set<String> s = knownAccts(); s.add(email.toLowerCase()); RemindReceiver.sp(this).edit().putStringSet("accts", s).apply(); }

    private void askToken(String req, String kind, String email, boolean tap) {
        if (tokReq != null) tokenDone(null, null, "Another Google request is open. Try again.");
        tokReq = req; tokKind = kind;
        tokScope = "drive".equals(kind) ? "oauth2:https://www.googleapis.com/auth/drive.file" : "oauth2:openid email profile";
        if (email != null && email.length() > 3 && knownAccts().contains(email.toLowerCase())) { fetchToken(email, tap); return; }
        if (!tap) { tokenDone(null, null, "need-tap"); return; }
        chooseAcct();
    }
    private void chooseAcct() {
        try { startActivityForResult(AccountManager.newChooseAccountIntent(null, null, new String[]{"com.google"}, null, null, null, null), 6); }
        catch (Exception e) { tokenDone(null, null, "This phone has no Google account."); }
    }
    private void fetchToken(final String email, final boolean chooseOnFail) {
        try {
            AccountManager.get(this).getAuthToken(new Account(email, "com.google"), tokScope, null, this, new AccountManagerCallback<Bundle>() {
                public void run(AccountManagerFuture<Bundle> f) {
                    try {
                        String t = f.getResult().getString(AccountManager.KEY_AUTHTOKEN);
                        if (t == null || t.length() == 0) throw new Exception("Google gave no permission.");
                        tokenDone(t, email, null);
                    } catch (Exception e) {
                        if (chooseOnFail) { chooseAcct(); return; }
                        String m = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                        tokenDone(null, email, "Google sign-in did not work (" + m + ").");
                    }
                }
            }, ui);
        } catch (Exception e) { tokenDone(null, email, "Google sign-in is not available on this phone."); }
    }
    private void tokenDone(String token, String email, String err) {
        final String req = tokReq; tokReq = null;
        if (web == null || req == null) return;
        web.evaluateJavascript("(function(){try{window.owhNtok&&window.owhNtok(" + JSONObject.quote(req) + "," + (token == null ? "null" : JSONObject.quote(token)) + "," + JSONObject.quote(email == null ? "" : email) + "," + (err == null ? "null" : JSONObject.quote(err)) + ")}catch(e){}})()", null);
    }

    private void save(String name, String mime, String b64) {
        try {
            byte[] data = Base64.decode(b64, Base64.DEFAULT);
            name = name == null || name.isEmpty() ? "meditrack-file" : name.replaceAll("[\\\\/:*?\"<>|]", "_");
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime == null || mime.isEmpty() ? "application/octet-stream" : mime.split(";")[0]);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/MediTrack");
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) throw new Exception("no file");
                OutputStream o = getContentResolver().openOutputStream(u);
                if (o == null) throw new Exception("no file");
                o.write(data); o.close();
                Toast.makeText(this, "Saved in Downloads › MediTrack › " + name, Toast.LENGTH_LONG).show();
            } else {
                File dir = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "");
                if (!dir.exists()) dir.mkdirs();
                File f = new File(dir, name);
                FileOutputStream o = new FileOutputStream(f); o.write(data); o.close();
                Toast.makeText(this, "Saved: " + f.getAbsolutePath(), Toast.LENGTH_LONG).show();
            }
        } catch (Exception e) { Toast.makeText(this, "Could not save the file.", Toast.LENGTH_LONG).show(); }
    }

    private boolean exactOk() {
        if (Build.VERSION.SDK_INT < 31) return true;
        AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
        return am != null && am.canScheduleExactAlarms();
    }
    private boolean battOk() {
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        return pm == null || pm.isIgnoringBatteryOptimizations(getPackageName());
    }
    private boolean oemStrict() {
        String m = (Build.MANUFACTURER + " " + Build.BRAND).toLowerCase();
        for (String x : new String[]{"xiaomi", "redmi", "poco", "oppo", "realme", "vivo", "iqoo", "oneplus", "huawei", "honor", "infinix", "tecno", "itel"}) if (m.contains(x)) return true;
        return false;
    }
    private boolean fullOk() {
        if (Build.VERSION.SDK_INT < 34) return true;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        return nm == null || nm.canUseFullScreenIntent();
    }
    private boolean notifOk() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        return nm == null || nm.areNotificationsEnabled();
    }
    private void openSettings(String action, boolean pkgUri, String tip) {
        try { Intent i = new Intent(action); if (pkgUri) i.setData(Uri.parse("package:" + getPackageName())); else i.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()); startActivity(i); if (tip != null) Toast.makeText(this, tip, Toast.LENGTH_LONG).show(); }
        catch (Exception e) { Toast.makeText(this, "Open Settings › Apps › MediTrack.", Toast.LENGTH_LONG).show(); }
    }

    /** What the page can ask the phone to do. */
    private class Bridge {
        @JavascriptInterface public boolean isApp() { return true; }
        @JavascriptInterface public boolean driveOk() { return true; }
        @JavascriptInterface public void token(final String req, final String kind, final String email, final int tap) { ui.post(new Runnable() { public void run() { askToken(req, kind, email, tap == 1); } }); }
        @JavascriptInterface public void dropToken(final String token) { try { AccountManager.get(MainActivity.this).invalidateAuthToken("com.google", token); } catch (Exception ignored) { } }
        @JavascriptInterface public void saveFile(final String name, final String mime, final String b64) { ui.post(new Runnable() { public void run() { save(name, mime, b64); } }); }
        /** share medicine photos + text (WhatsApp etc.): files = [{n:name, b:base64 jpeg}] */
        @JavascriptInterface public void shareFiles(final String text, final String files) { ui.post(new Runnable() { public void run() {
            try {
                org.json.JSONArray L = new org.json.JSONArray(files); java.util.ArrayList<Uri> us = new java.util.ArrayList<>();
                java.io.File d = Files.dir(MainActivity.this);
                java.io.File[] old = d.listFiles(); if (old != null) for (java.io.File o : old) if (o.getName().startsWith("share-") && System.currentTimeMillis() - o.lastModified() > 86400000L) o.delete();
                for (int k = 0; k < L.length(); k++) {
                    JSONObject o = L.getJSONObject(k);
                    String n = "share-" + o.optString("n", "photo-" + k + ".jpg").replaceAll("[^A-Za-z0-9._-]", "_");
                    java.io.FileOutputStream fo = new java.io.FileOutputStream(new java.io.File(d, n)); fo.write(Base64.decode(o.getString("b"), Base64.DEFAULT)); fo.close();
                    us.add(Files.uri(n));
                }
                Intent i;
                if (us.size() == 1) { i = new Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_STREAM, us.get(0)); }
                else { i = new Intent(Intent.ACTION_SEND_MULTIPLE).putParcelableArrayListExtra(Intent.EXTRA_STREAM, us); }
                i.setType("image/jpeg").putExtra(Intent.EXTRA_TEXT, text).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                android.content.ClipData cd = android.content.ClipData.newRawUri("", us.get(0)); for (int k = 1; k < us.size(); k++) cd.addItem(new android.content.ClipData.Item(us.get(k)));
                i.setClipData(cd);
                startActivity(Intent.createChooser(i, "Share medicine").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
            } catch (Exception e) { Toast.makeText(MainActivity.this, "Could not share the photo.", Toast.LENGTH_LONG).show(); }
        } }); }
        @JavascriptInterface public void askNotify() { ui.post(new Runnable() { public void run() {
            if (notifOk()) return;
            if (Build.VERSION.SDK_INT >= 33 && !asked && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                { asked = true; requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 3); return; }
            openSettings(Settings.ACTION_APP_NOTIFICATION_SETTINGS, false, null);
        } }); }
        @JavascriptInterface public String alertStatus() {
            try { JSONObject o = new JSONObject(); o.put("notif", notifOk()); o.put("exact", exactOk()); o.put("batt", battOk()); o.put("oem", oemStrict()); o.put("full", fullOk()); return o.toString(); } catch (Exception e) { return "{}"; }
        }
        @JavascriptInterface public void openExactSettings() { ui.post(new Runnable() { public void run() { if (Build.VERSION.SDK_INT >= 31) openSettings(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, true, null); } }); }
        @JavascriptInterface public void openBattery() { ui.post(new Runnable() { public void run() { openSettings(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, true, "Turn ON Autostart and set Battery to No restrictions."); } }); }
        @JavascriptInterface public void openFullScreen() { ui.post(new Runnable() { public void run() { if (Build.VERSION.SDK_INT >= 34) openSettings(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, true, null); } }); }
        @JavascriptInterface public String takeEvents() { return RemindReceiver.takeEvents(MainActivity.this); }
        @JavascriptInterface public void setReminders(final String json) {
            RemindReceiver.setAll(MainActivity.this, json);
            if (json != null && json.length() > 4 && Build.VERSION.SDK_INT >= 33) askNotify();
        }
        @JavascriptInterface public void testAlarm() { RemindReceiver.test(MainActivity.this); }
        @JavascriptInterface public void setBars(final boolean dark) { ui.post(new Runnable() { public void run() { darkBars = dark; RemindReceiver.sp(MainActivity.this).edit().putBoolean("dark", dark).apply(); applyBars(); } }); }
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); if (web != null) web.saveState(out); }
    @Override protected void onResume() {
        super.onResume();
        RemindReceiver.stopRinging(this);
        RemindReceiver.restore(this);
        if (web != null) web.evaluateJavascript("try{window.owhResume&&owhResume()}catch(e){}", null);
    }
    @Override protected void onPause() { super.onPause(); CookieManager.getInstance().flush(); }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
