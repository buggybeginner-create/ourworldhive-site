package com.ourworldhive.rawmill;

import android.accounts.Account;
import android.accounts.AccountManager;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Owner's phone only: about every 15 minutes it looks for new access requests and shows a notification.
 * No password or token is stored. The Firestore rules give the list to the owner account only.
 */
public class Watch extends BroadcastReceiver {
    /* public web key of the Firebase project, the same one as in firebase-config.js */
    static final String KEY = "AIzaSyArH7k1zB2ByRDEEqd5v6yHUbs5uWDMWwM", PROJ = "ourworldhive", CH = "requests";

    static SharedPreferences sp(Context c) { return c.getSharedPreferences("watch", Context.MODE_PRIVATE); }
    static void setOwner(Context c, String mail) { sp(c).edit().putString("mail", mail).apply(); plan(c); }

    static void plan(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, new Intent(c, Watch.class).setAction("look"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (am == null) return;
        if (sp(c).getString("mail", "").length() == 0) am.cancel(pi);
        else am.setInexactRepeating(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + 60000L, AlarmManager.INTERVAL_FIFTEEN_MINUTES, pi);
    }

    @Override public void onReceive(final Context c0, Intent i) {
        final Context c = c0.getApplicationContext();
        if (!"look".equals(i.getAction())) { plan(c); return; }
        final String mail = sp(c).getString("mail", "");
        if (mail.length() == 0) return;
        final PendingResult pr = goAsync();
        new Thread(new Runnable() { public void run() { try { look(c, mail); } catch (Exception ignored) { } finally { pr.finish(); } } }).start();
    }

    private static void look(Context c, String mail) throws Exception {
        AccountManager am = AccountManager.get(c);
        Bundle b = am.getAuthToken(new Account(mail, "com.google"), MainActivity.SCOPE, null, false, null, null).getResult();
        String t = b.getString(AccountManager.KEY_AUTHTOKEN);
        if (t == null) return;
        String id;
        try {
            id = new JSONObject(post("https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=" + KEY, null,
                new JSONObject().put("postBody", "access_token=" + java.net.URLEncoder.encode(t, "UTF-8") + "&providerId=google.com").put("requestUri", "https://ourworldhive.com").put("returnSecureToken", true).toString())).getString("idToken");
        } catch (Exception e) { am.invalidateAuthToken("com.google", t); return; }
        JSONArray a = new JSONArray(post("https://firestore.googleapis.com/v1/projects/" + PROJ + "/databases/(default)/documents:runQuery", id,
            "{\"structuredQuery\":{\"from\":[{\"collectionId\":\"ho_access\"}],\"where\":{\"fieldFilter\":{\"field\":{\"fieldPath\":\"st\"},\"op\":\"EQUAL\",\"value\":{\"stringValue\":\"pending\"}}},\"limit\":50}}"));
        long last = sp(c).getLong("ts", 0), top = last;
        int fresh = 0;
        String who = "";
        for (int k = 0; k < a.length(); k++) {
            JSONObject d = a.getJSONObject(k).optJSONObject("document");
            if (d == null) continue;
            JSONObject f = d.getJSONObject("fields");
            long ts = Long.parseLong(f.getJSONObject("ts").getString("integerValue"));
            if (ts > last) { fresh++; if (ts >= top) { top = ts; who = f.getJSONObject("name").getString("stringValue") + ", " + f.getJSONObject("plant").getString("stringValue"); } }
        }
        if (fresh > 0) {
            sp(c).edit().putLong("ts", top).apply();
            show(c, fresh == 1 ? "New access request" : fresh + " new access requests", who + (fresh > 1 ? " and others" : ""));
        }
    }

    private static String post(String url, String bearer, String body) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setConnectTimeout(8000); h.setReadTimeout(8000); h.setRequestMethod("POST"); h.setDoOutput(true);
        h.setRequestProperty("Content-Type", "application/json");
        if (bearer != null) h.setRequestProperty("Authorization", "Bearer " + bearer);
        h.getOutputStream().write(body.getBytes("UTF-8"));
        if (h.getResponseCode() != 200) throw new Exception("HTTP " + h.getResponseCode());
        InputStream in = h.getInputStream();
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] q = new byte[8192];
        for (int n; (n = in.read(q)) > 0; ) o.write(q, 0, n);
        return o.toString("UTF-8");
    }

    static void show(Context c, String title, String msg) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel(CH, "Access requests", NotificationManager.IMPORTANCE_HIGH));
        PendingIntent pi = PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class).putExtra("requests", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder n = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CH) : new Notification.Builder(c);
        nm.notify(5, n.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(title).setContentText(msg).setAutoCancel(true).setContentIntent(pi).build());
    }
}
