package com.ourworldhive.diary;

import android.Manifest;
import android.accounts.Account;
import android.accounts.AccountManager;
import android.accounts.AccountManagerCallback;
import android.accounts.AccountManagerFuture;
import android.app.Activity;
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
import android.provider.MediaStore;
import android.provider.ContactsContract;
import android.provider.Settings;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.os.PowerManager;
import android.database.Cursor;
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
import com.ourworldhive.shared.PlayBilling;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.HashSet;
import java.util.Set;

/**
 * My Diary for Android: opens https://ourworldhive.com/diary-app.html and adds what a website cannot do inside an app:
 * Google sign-in with the phone's own account, reminders that ring while the app is closed, saving backups to Downloads,
 * sharing, the Android back button, and edge-to-edge screens. Copyright DUKEKRRISH. All rights reserved.
 */
public class MainActivity extends Activity {
    static final String HOME = "https://ourworldhive.com/diary-app.html?src=play";
    private final Handler ui = new Handler(Looper.getMainLooper());
    private FrameLayout root;
    private WebView web;
    private ValueCallback<Uri[]> filePick;
    private String tokReq, tokScope, ctReq;
    private PlayBilling play;
    private boolean darkBars, asked;

    private void keepOpen(Intent i) {
        String t = i == null ? null : i.getStringExtra("openTask"); if (t != null && !t.isEmpty()) RemindReceiver.sp(this).edit().putString("open", t).apply();
        /* text selected in another app ("Add To My Diary") or shared to My Diary: the page takes it once */
        if (i == null || i.getAction() == null) return;
        CharSequence x = null;
        if (Intent.ACTION_PROCESS_TEXT.equals(i.getAction())) x = i.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT);
        else if (Intent.ACTION_SEND.equals(i.getAction())) { x = i.getCharSequenceExtra(Intent.EXTRA_TEXT); CharSequence sub = i.getCharSequenceExtra(Intent.EXTRA_SUBJECT); if (x == null) x = sub; else if (sub != null && !x.toString().contains(sub)) x = sub + "\n" + x; }
        if (x != null && x.toString().trim().length() > 0) { RemindReceiver.sp(this).edit().putString("incoming", x.toString().trim()).apply(); i.setAction(null); }
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); keepOpen(i); if (web != null) web.evaluateJavascript("try{window.owhIncoming&&owhIncoming()}catch(e){}", null); }
    /* 📋 copied-text suggestion (only when the user turned it on in the diary): read once when My Diary comes to the front */
    private String lastClip = "";
    @Override public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (!has) return;
        try {
            android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip() != null && cm.getPrimaryClip().getItemCount() > 0) {
                android.content.ClipDescription d = cm.getPrimaryClipDescription();
                boolean sensitive = d != null && Build.VERSION.SDK_INT >= 24 && d.getExtras() != null && d.getExtras().getBoolean("android.content.extra.IS_SENSITIVE", false);
                CharSequence c = sensitive ? null : cm.getPrimaryClip().getItemAt(0).coerceToText(this);
                lastClip = c == null ? "" : c.toString();
            }
        } catch (Exception ignored) { }
        if (web != null) web.evaluateJavascript("try{window.owhClip&&owhClip()}catch(e){}", null);
    }
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        keepOpen(getIntent());
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);
        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        boolean sysDark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        darkBars = RemindReceiver.sp(this).getBoolean("dark", sysDark);   /* the theme chosen last time, so the app opens in it straight away */
        applyBars();
        /* keep the page clear of the status bar, navigation bar and keyboard */
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                if (Build.VERSION.SDK_INT < 30) return in;   /* older Android places the page below the bars by itself */
                android.graphics.Insets s = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets k = in.getInsets(WindowInsets.Type.ime());
                v.setPadding(s.left, s.top, s.right, Math.max(s.bottom, k.bottom));
                return WindowInsets.CONSUMED;
            }
        });
        setup(web);
        WebSettings s = web.getSettings();
        s.setUserAgentString(s.getUserAgentString() + " OwhApp/diary");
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
        int bg = darkBars ? Color.rgb(18, 20, 29) : Color.rgb(241, 242, 250);
        root.setBackgroundColor(bg);
        if (web != null) web.setBackgroundColor(darkBars ? Color.rgb(15, 17, 20) : Color.rgb(201, 208, 203));
        getWindow().getDecorView().setBackgroundColor(bg);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT < 35) { w.setStatusBarColor(bg); w.setNavigationBarColor(bg); }
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                int f = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(darkBars ? 0 : f, f);
            }
        } else if (Build.VERSION.SDK_INT >= 23) {
            View d = w.getDecorView();
            int f = d.getSystemUiVisibility();
            d.setSystemUiVisibility(darkBars ? f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        }
    }

    private void setup(WebView w) {
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setTextZoom(100);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(w, true);
    }

    private static boolean ours(Uri u) {
        String h = u.getHost() == null ? "" : u.getHost().toLowerCase();
        return h.equals("ourworldhive.com") || h.endsWith(".ourworldhive.com") || h.endsWith(".firebaseapp.com") || h.endsWith("gstatic.com") || h.endsWith("googleapis.com");
    }

    /** Pages of the diary stay in the app; other websites and app links (WhatsApp, mail, phone, UPI) open in their own app. */
    private boolean outside(Uri u) {
        if (u == null) return false;
        String sc = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
        if (sc.equals("about") || sc.equals("blob") || sc.equals("data") || sc.equals("file")) return false;
        if ((sc.equals("http") || sc.equals("https")) && ours(u)) return false;
        openExternal(u);
        return true;
    }

    private void openExternal(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (Exception e) { Toast.makeText(this, "No app on this phone can open that link.", Toast.LENGTH_SHORT).show(); }
    }

    private class Chrome extends WebChromeClient {
        /* window.open(): our own pages load in the app, everything else opens outside */
        @Override public boolean onCreateWindow(WebView view, boolean isDialog, boolean userGesture, Message resultMsg) {
            final WebView child = new WebView(MainActivity.this);
            child.setWebViewClient(new WebViewClient() {
                boolean done;
                void take(Uri u) {
                    if (done || u == null || "about".equals(u.getScheme())) return;
                    done = true;
                    String sc = u.getScheme() == null ? "" : u.getScheme();
                    if ((sc.equals("http") || sc.equals("https")) && ours(u)) web.loadUrl(u.toString()); else openExternal(u);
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
            filePick = cb;
            try {
                Intent i = new Intent(Intent.ACTION_GET_CONTENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType("*/*");
                startActivityForResult(Intent.createChooser(i, "Choose a file"), 5);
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
        if (req == 7) { contactDone(res == RESULT_OK && data != null ? data.getData() : null); return; }
        if (req == 5 && filePick != null) {
            filePick.onReceiveValue(res == RESULT_OK && data != null && data.getData() != null ? new Uri[]{data.getData()} : null);
            filePick = null;
        }
    }

    private void goBack() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(function(){try{return !!(window.owhBack&&owhBack())}catch(e){return false}})()", new ValueCallback<String>() {
            public void onReceiveValue(String r) {
                if ("true".equals(r)) return;
                if (web != null && web.canGoBack()) web.goBack(); else moveTaskToBack(true);
            }
        });
    }
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { goBack(); }

    /* ---- Google sign-in through the phone's own Google account (Google does not allow its sign-in page inside apps) ---- */
    private Set<String> knownAccts() { return new HashSet<>(RemindReceiver.sp(this).getStringSet("accts", new HashSet<String>())); }
    private void rememberAcct(String email) { Set<String> s = knownAccts(); s.add(email.toLowerCase()); RemindReceiver.sp(this).edit().putStringSet("accts", s).apply(); }

    private void askToken(String req, String email) {
        tokReq = req;
        tokScope = "oauth2:openid email profile";
        if (email != null && email.length() > 3 && knownAccts().contains(email.toLowerCase())) { fetchToken(email, true); return; }
        chooseAcct();
    }
    private void chooseAcct() {
        try { startActivityForResult(AccountManager.newChooseAccountIntent(null, null, new String[]{"com.google"}, null, null, null, null), 6); }
        catch (Exception e) { tokenDone(null, null, "This phone has no Google account. Use email and password instead."); }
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
                        tokenDone(null, email, "Google sign-in did not work (" + m + "). You can sign in with email and password.");
                    }
                }
            }, ui);
        } catch (Exception e) { tokenDone(null, email, "Google sign-in is not available on this phone."); }
    }
    private void tokenDone(String token, String email, String err) {
        final String req = tokReq; tokReq = null;
        if (web == null || req == null) return;
        web.evaluateJavascript("(function(){try{window.owhToken&&window.owhToken(" + JSONObject.quote(req) + "," + (token == null ? "null" : JSONObject.quote(token)) + "," + JSONObject.quote(email == null ? "" : email) + "," + (err == null ? "null" : JSONObject.quote(err)) + ")}catch(e){}})()", null);
    }

    /* ---- save a file (backup, PDF, PNG, CSV) into Downloads ---- */
    private void save(String name, String mime, String b64) {
        try {
            byte[] data = Base64.decode(b64, Base64.DEFAULT);
            name = name == null || name.isEmpty() ? "diary-file" : name.replaceAll("[\\\\/:*?\"<>|]", "_");
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime == null || mime.isEmpty() ? "application/octet-stream" : mime.split(";")[0]);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/My Diary");
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) throw new Exception("no file");
                OutputStream o = getContentResolver().openOutputStream(u);
                if (o == null) throw new Exception("no file");
                o.write(data); o.close();
                Toast.makeText(this, "Saved in Downloads › My Diary › " + name, Toast.LENGTH_LONG).show();
            } else {
                File dir = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "");
                if (!dir.exists()) dir.mkdirs();
                File f = new File(dir, name);
                FileOutputStream o = new FileOutputStream(f); o.write(data); o.close();
                Toast.makeText(this, "Saved: " + f.getAbsolutePath(), Toast.LENGTH_LONG).show();
            }
        } catch (Exception e) { Toast.makeText(this, "Could not save the file.", Toast.LENGTH_LONG).show(); }
    }

    private void shareImg(String name, String b64, String caption) {
        try {
            if (Build.VERSION.SDK_INT < 29) { save(name, "image/jpeg", b64); return; }
            byte[] data = Base64.decode(b64, Base64.DEFAULT);
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name == null || name.isEmpty() ? "diary-card.jpg" : name.replaceAll("[\\\\/:*?\"<>|]", "_"));
            v.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/My Diary");
            Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (u == null) throw new Exception("no file");
            OutputStream o = getContentResolver().openOutputStream(u); if (o == null) throw new Exception("no file");
            o.write(data); o.close();
            Intent i = new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_TEXT, caption == null ? "" : caption)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            for (String pkg : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) { try { startActivity(new Intent(i).setPackage(pkg)); return; } catch (Exception ignored) { } }
            startActivity(Intent.createChooser(i, "Send picture"));
        } catch (Exception e) { Toast.makeText(this, "Could not share the picture.", Toast.LENGTH_LONG).show(); }
    }

    /* ---- contacts: the phone's own picker gives just the one chosen contact, no contacts permission needed ---- */
    private void contactDone(Uri u) {
        String req = ctReq; ctReq = null; if (web == null || req == null) return;
        String out = null;
        if (u != null) {
            Cursor c = null;
            try {
                c = getContentResolver().query(u, new String[]{ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, ContactsContract.CommonDataKinds.Phone.NUMBER,
                    ContactsContract.CommonDataKinds.Phone.CONTACT_ID, ContactsContract.CommonDataKinds.Phone.LOOKUP_KEY}, null, null, null);
                if (c != null && c.moveToFirst()) {
                    JSONObject o = new JSONObject();
                    o.put("name", c.getString(0) == null ? "" : c.getString(0));
                    o.put("ph", c.getString(1) == null ? "" : c.getString(1));
                    try { o.put("cu", ContactsContract.Contacts.getLookupUri(c.getLong(2), c.getString(3)).toString()); } catch (Exception ignored) { }
                    out = o.toString();
                }
            } catch (Exception e) { Toast.makeText(this, "Could not read that contact.", Toast.LENGTH_SHORT).show(); }
            finally { if (c != null) c.close(); }
        }
        web.evaluateJavascript("(function(){try{window.owhContact&&owhContact(" + JSONObject.quote(req) + "," + (out == null ? "null" : JSONObject.quote(out)) + ")}catch(e){}})()", null);
    }

    /** Open the phone's own Contacts app directly, so a wrong "Always" choice (for example a file manager) can never take over.
     *  If no contacts app is found by name, ask every time with a chooser instead of using a saved default. */
    private Intent contactPicker() {
        Intent pick = new Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI);
        try {
            java.util.List<android.content.pm.ResolveInfo> all = getPackageManager().queryIntentActivities(pick, 0);
            String best = null; int score = -1;
            for (android.content.pm.ResolveInfo r : all) {
                String pk = r.activityInfo == null ? "" : r.activityInfo.packageName, lc = pk.toLowerCase();
                int sc = lc.contains("contacts") ? 3 : (lc.contains("dialer") || lc.contains("phone") || lc.contains("incallui")) ? 2 : lc.startsWith("com.android.") || lc.startsWith("com.google.android.") ? 1 : 0;
                if (sc > score && sc > 0) { score = sc; best = pk; }
            }
            if (best != null) return new Intent(pick).setPackage(best);
        } catch (Exception ignored) { }
        return Intent.createChooser(pick, "Choose a contact");
    }

    private boolean exactOk() {
        if (Build.VERSION.SDK_INT < 31) return true;
        AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
        return am != null && am.canScheduleExactAlarms();
    }
    private boolean battOk() {
        if (Build.VERSION.SDK_INT < 23) return true;
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        return pm == null || pm.isIgnoringBatteryOptimizations(getPackageName());
    }
    private boolean oemStrict() {
        String m = (Build.MANUFACTURER + " " + Build.BRAND).toLowerCase();
        for (String x : new String[]{"xiaomi", "redmi", "poco", "oppo", "realme", "vivo", "iqoo", "oneplus", "huawei", "honor", "infinix", "tecno", "itel"}) if (m.contains(x)) return true;
        return false;
    }
    private void openStorePage() {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + getPackageName()))); }
        catch (Exception e) { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + getPackageName()))); } catch (Exception ignored) { } }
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

    /* ---- Google Play Billing: answers go to window.owhPlayCb(req, json) ---- */
    private PlayBilling play() { if (play == null) play = new PlayBilling(this); return play; }
    private PlayBilling.Callback playCb(final String req) {
        return new PlayBilling.Callback() { public void done(final String j) { ui.post(new Runnable() { public void run() {
            if (web != null) web.evaluateJavascript("(function(){try{window.owhPlayCb&&owhPlayCb(" + JSONObject.quote(req) + "," + JSONObject.quote(j) + ")}catch(e){}})()", null);
        } }); } };
    }

    /** What the page can ask the phone to do. */
    private class Bridge {
        @JavascriptInterface public boolean isApp() { return true; }
        @JavascriptInterface public void googleToken(final String req, final String kind, final String email) { ui.post(new Runnable() { public void run() { askToken(req, email); } }); }
        @JavascriptInterface public void dropToken(final String token) { try { AccountManager.get(MainActivity.this).invalidateAuthToken("com.google", token); } catch (Exception ignored) { } }
        /** a Summary card as a picture: saved in Pictures › My Diary and sent straight to WhatsApp (share list if WhatsApp is missing) */
        @JavascriptInterface public void shareImage(final String name, final String b64, final String caption) { ui.post(new Runnable() { public void run() { shareImg(name, b64, caption); } }); }
        @JavascriptInterface public void saveFile(final String name, final String mime, final String b64) { ui.post(new Runnable() { public void run() { save(name, mime, b64); } }); }
        @JavascriptInterface public void shareText(final String title, final String text) { ui.post(new Runnable() { public void run() {
            try { Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, title).putExtra(Intent.EXTRA_TEXT, text); startActivity(Intent.createChooser(i, title)); }
            catch (Exception e) { Toast.makeText(MainActivity.this, "Nothing on this phone can share text.", Toast.LENGTH_SHORT).show(); }
        } }); }
        @JavascriptInterface public void askNotify() { ui.post(new Runnable() { public void run() {
            if (notifOk()) return;
            if (Build.VERSION.SDK_INT >= 33 && !asked && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                { asked = true; requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 3); return; }
            try { startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); }
            catch (Exception e) { Toast.makeText(MainActivity.this, "Open Settings › Apps › My Diary › Notifications.", Toast.LENGTH_LONG).show(); }
        } }); }
        @JavascriptInterface public String alertStatus() {
            try { JSONObject o = new JSONObject(); o.put("notif", notifOk()); o.put("exact", exactOk()); o.put("batt", battOk()); o.put("oem", oemStrict()); o.put("full", fullOk()); return o.toString(); } catch (Exception e) { return "{}"; }
        }
        @JavascriptInterface public void openExactSettings() { ui.post(new Runnable() { public void run() {
            if (Build.VERSION.SDK_INT < 31) return;
            try { startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()))); }
            catch (Exception e) { Toast.makeText(MainActivity.this, "Open Settings › Apps › My Diary › Alarms & reminders.", Toast.LENGTH_LONG).show(); }
        } }); }
        /** Battery / Autostart: phones like Xiaomi, Redmi, Oppo, Vivo stop closed apps, so alarms wait until the app opens. */
        @JavascriptInterface public void openBattery() { ui.post(new Runnable() { public void run() {
            try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
                  Toast.makeText(MainActivity.this, "Turn ON Autostart and set Battery saver to No restrictions.", Toast.LENGTH_LONG).show(); }
            catch (Exception e) { Toast.makeText(MainActivity.this, "Open Settings › Apps › My Diary › Battery.", Toast.LENGTH_LONG).show(); }
        } }); }
        /** text from "Add To My Diary" / Share, taken once */
        @JavascriptInterface public String takeIncoming() { String v = RemindReceiver.sp(MainActivity.this).getString("incoming", ""); RemindReceiver.sp(MainActivity.this).edit().remove("incoming").apply(); return v; }
        /** the copied text read when the app came to the front (empty if none, or marked sensitive like a password) */
        @JavascriptInterface public String takeClip() { String v = lastClip; lastClip = ""; return v; }
        /** ⭐ Rate the app: Google Play's own rating card inside the app (falls back to the Play Store page) */
        @JavascriptInterface public void askReview() { ui.post(new Runnable() { public void run() {
            try {
                final com.google.android.play.core.review.ReviewManager m = com.google.android.play.core.review.ReviewManagerFactory.create(MainActivity.this);
                m.requestReviewFlow().addOnCompleteListener(t -> { if (t.isSuccessful()) m.launchReviewFlow(MainActivity.this, t.getResult()); else openStorePage(); });
            } catch (Exception e) { openStorePage(); }
        } }); }
        /** ✔ Dismiss All in the diary: clear every My Diary alarm / reminder notification from the phone */
        @JavascriptInterface public void clearAlerts() { try { NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE); if (nm != null) nm.cancelAll(); } catch (Exception ignored) { } }
        @JavascriptInterface public String takeEvents() { return RemindReceiver.takeEvents(MainActivity.this); }
        /** a task tapped on the group alarm screen: the page opens it once */
        @JavascriptInterface public String takeOpen() { String v = RemindReceiver.sp(MainActivity.this).getString("open", ""); RemindReceiver.sp(MainActivity.this).edit().remove("open").apply(); return v; }
        @JavascriptInterface public void openFullScreen() { ui.post(new Runnable() { public void run() {
            if (Build.VERSION.SDK_INT < 34) return;
            try { startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getPackageName()))); }
            catch (Exception e) { Toast.makeText(MainActivity.this, "Open Settings › Apps › My Diary › Full screen notifications.", Toast.LENGTH_LONG).show(); }
        } }); }
        @JavascriptInterface public void pickContact(final String req) { ui.post(new Runnable() { public void run() {
            ctReq = req;
            try { startActivityForResult(contactPicker(), 7); }
            catch (Exception e) { ctReq = null; Toast.makeText(MainActivity.this, "No contacts app on this phone.", Toast.LENGTH_SHORT).show(); }
        } }); }
        @JavascriptInterface public void openContact(final String uri) { ui.post(new Runnable() { public void run() {
            try { Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(uri)); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); startActivity(i); }
            catch (Exception e) { Toast.makeText(MainActivity.this, "That contact is not on this phone.", Toast.LENGTH_SHORT).show(); }
        } }); }
        @JavascriptInterface public String pkg() { return getPackageName(); }
        @JavascriptInterface public boolean playOk() { return true; }
        @JavascriptInterface public void playProducts(final String req, final String list) { ui.post(new Runnable() { public void run() { play().products(list, playCb(req)); } }); }
        @JavascriptInterface public void playBuy(final String req, final String id, final String type, final String account) { ui.post(new Runnable() { public void run() { play().buy(id, type, account, playCb(req)); } }); }
        @JavascriptInterface public void playOwned(final String req) { ui.post(new Runnable() { public void run() { play().owned(playCb(req)); } }); }
        @JavascriptInterface public void playAck(final String token) { ui.post(new Runnable() { public void run() { play().ack(token); } }); }
        @JavascriptInterface public void openUri(final String uri) { ui.post(new Runnable() { public void run() { openExternal(Uri.parse(uri)); } }); }
        @JavascriptInterface public void setReminders(final String json) {
            RemindReceiver.setAll(MainActivity.this, json);
            if (json != null && json.length() > 4 && Build.VERSION.SDK_INT >= 33) askNotify();
        }
        @JavascriptInterface public void setBars(final boolean dark) { ui.post(new Runnable() { public void run() { darkBars = dark; RemindReceiver.sp(MainActivity.this).edit().putBoolean("dark", dark).apply(); applyBars(); } }); }
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); if (web != null) web.saveState(out); }
    @Override protected void onResume() {
        super.onResume();
        RemindReceiver.stopRinging(this);
        RemindReceiver.restore(this);   /* after "Alarms & reminders" is allowed, set every alarm at its exact time again */
        if (web != null) web.evaluateJavascript("try{window.owhResume&&owhResume()}catch(e){}", null);
    }
    @Override protected void onPause() { super.onPause(); CookieManager.getInstance().flush(); }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
}
