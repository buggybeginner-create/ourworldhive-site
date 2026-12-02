package com.ourworldhive.meditrack;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.RingtoneManager;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/**
 * Medicine alarms ring on the phone at their time, even when MediTrack is closed.
 * All doses due at the same minute ring together as ONE alarm, with a Taken button for each medicine.
 * The page sends [{id, at, text, med, pat, dose, food, dt, sz}]; Taken / Skip / Snooze are saved for the page to read (takeEvents).
 * Copyright DUKEKRRISH. All rights reserved.
 */
public class RemindReceiver extends BroadcastReceiver {
    static final String CH_ALARM = "medalarm1";

    static SharedPreferences sp(Context c) { return c.getSharedPreferences("meditrack", Context.MODE_PRIVATE); }

    private static Intent intent(Context c, long at) { return new Intent(c, RemindReceiver.class).setAction("grp." + at).putExtra("at", at); }
    private static PendingIntent pi(Context c, long at, boolean create) {
        int fl = PendingIntent.FLAG_IMMUTABLE | (create ? PendingIntent.FLAG_UPDATE_CURRENT : PendingIntent.FLAG_NO_CREATE);
        return PendingIntent.getBroadcast(c, ("g" + at).hashCode(), intent(c, at), fl);
    }
    static int nid(long at) { return ("n" + at).hashCode(); }

    static JSONArray all(Context c) { try { return new JSONArray(sp(c).getString("rem", "[]")); } catch (Exception e) { return new JSONArray(); } }

    /** the doses of one alarm (same time) */
    static List<JSONObject> group(Context c, long at) {
        List<JSONObject> out = new ArrayList<>(); JSONArray l = all(c);
        for (int k = 0; k < l.length(); k++) { JSONObject o = l.optJSONObject(k); if (o != null && o.optLong("at") == at) out.add(o); }
        return out;
    }

    /** Replace all alarms with this list; one system alarm per distinct time. */
    static void setAll(Context c, String json) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            JSONArray old = new JSONArray(sp(c).getString("grp", "[]"));
            for (int k = 0; k < old.length(); k++) { PendingIntent p = pi(c, old.optLong(k), false); if (p != null) { am.cancel(p); p.cancel(); } }
            JSONArray list = new JSONArray(json == null ? "[]" : json);
            /* keep doses that are ringing right now, so their Taken buttons still work */
            Set<Long> ringing = ringSet(c); JSONArray prev = all(c), keep = new JSONArray();
            for (int k = 0; k < prev.length(); k++) { JSONObject o = prev.optJSONObject(k); if (o != null && ringing.contains(o.optLong("at"))) keep.put(o); }
            Set<String> ids = new HashSet<>(); for (int k = 0; k < list.length(); k++) { JSONObject o = list.optJSONObject(k); if (o != null) ids.add(o.optString("id")); }
            for (int k = 0; k < keep.length(); k++) { JSONObject o = keep.optJSONObject(k); if (!ids.contains(o.optString("id"))) list.put(o); }
            long now = System.currentTimeMillis();
            TreeSet<Long> times = new TreeSet<>();
            for (int k = 0; k < list.length(); k++) { JSONObject o = list.optJSONObject(k); if (o != null && o.optLong("at") > now) times.add(o.optLong("at")); }
            JSONArray g = new JSONArray(); for (Long t : times) g.put(t);
            sp(c).edit().putString("rem", list.toString()).putString("grp", g.toString()).apply();
            boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
            PendingIntent show = PendingIntent.getActivity(c, 11, new Intent(c, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            for (Long at : times) {
                PendingIntent p = pi(c, at, true);
                if (exact) am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), p);
                else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
            }
        } catch (Exception ignored) { }
    }

    static void restore(Context c) { setAll(c, sp(c).getString("rem", "[]")); }

    /* ---- what happened while the page was closed: {taken:{id:time}, skip:{id:time}, snz:{id:time}} ---- */
    private static void note(Context c, String kind, String id, long t) {
        if (id == null || id.startsWith("test|")) return;
        try {
            JSONObject ev = new JSONObject(sp(c).getString("ev", "{}"));
            JSONObject z = ev.optJSONObject(kind); if (z == null) z = new JSONObject();
            z.put(id, t); ev.put(kind, z);
            sp(c).edit().putString("ev", ev.toString()).apply();
        } catch (Exception ignored) { }
    }
    static String takeEvents(Context c) { String s = sp(c).getString("ev", "{}"); sp(c).edit().remove("ev").apply(); return s; }

    static Set<Long> ringSet(Context c) {
        Set<Long> r = new HashSet<>(); for (String s : sp(c).getStringSet("ring", new HashSet<String>())) { try { r.add(Long.parseLong(s)); } catch (Exception ignored) { } } return r;
    }
    private static void setRing(Context c, long at, boolean on) {
        Set<String> r = new HashSet<>(sp(c).getStringSet("ring", new HashSet<String>()));
        if (on) r.add(String.valueOf(at)); else r.remove(String.valueOf(at));
        sp(c).edit().putStringSet("ring", r).apply();
    }
    /** silence one alarm (notification sound) */
    static void unring(Context c, long at) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(nid(at));
        setRing(c, at, false);
    }
    /** Opening the app stops any alarm sound; the page shows the due doses. */
    static void stopRinging(Context c) {
        if (AlarmActivity.live != null && AlarmActivity.live.get() != null) return;
        for (Long at : ringSet(c)) unring(c, at);
    }

    /** remove handled doses from the saved list */
    private static void drop(Context c, Set<String> ids) {
        JSONArray l = all(c), n = new JSONArray();
        for (int k = 0; k < l.length(); k++) { JSONObject o = l.optJSONObject(k); if (o != null && !ids.contains(o.optString("id"))) n.put(o); }
        sp(c).edit().putString("rem", n.toString()).apply();
    }

    /** Taken or Skip for one dose. Returns true when every dose of that alarm is done. */
    static boolean answer(Context c, long at, String id, boolean taken) {
        note(c, taken ? "taken" : "skip", id, System.currentTimeMillis());
        Set<String> s = new HashSet<>(); s.add(id); drop(c, s);
        boolean done = group(c, at).isEmpty();
        if (done) unring(c, at); else refresh(c, at);
        return done;
    }
    static void allTaken(Context c, long at) {
        Set<String> s = new HashSet<>(); long now = System.currentTimeMillis();
        for (JSONObject o : group(c, at)) { note(c, "taken", o.optString("id"), now); s.add(o.optString("id")); }
        drop(c, s); unring(c, at);
    }
    static void snooze(Context c, long at) {
        try {
            List<JSONObject> g = group(c, at); if (g.isEmpty()) { unring(c, at); return; }
            int min = Math.max(1, g.get(0).optInt("sz", 10));
            long nt = (System.currentTimeMillis() / 60000L + min) * 60000L;
            JSONArray l = all(c), n = new JSONArray();
            for (int k = 0; k < l.length(); k++) { JSONObject o = l.optJSONObject(k); if (o == null) continue; if (o.optLong("at") == at) { o.put("at", nt); note(c, "snz", o.optString("id"), nt); } n.put(o); }
            unring(c, at);
            sp(c).edit().putString("rem", n.toString()).apply();
            setAll(c, n.toString());
        } catch (Exception ignored) { }
    }

    /** a test alarm from More › Alarm › Test */
    static void test(Context c) {
        try {
            long at = (System.currentTimeMillis() / 1000L) * 1000L;
            JSONArray l = all(c);
            JSONObject o = new JSONObject(); o.put("id", "test|" + at); o.put("at", at); o.put("med", "Test Medicine"); o.put("pat", "Test"); o.put("dose", "1 Tablet"); o.put("food", "After Food"); o.put("dt", "Now"); o.put("sz", 5); o.put("test", 1);
            l.put(o); sp(c).edit().putString("rem", l.toString()).apply();
            ring(c, at);
        } catch (Exception ignored) { }
    }

    private static void channels(NotificationManager nm) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationChannel al = new NotificationChannel(CH_ALARM, "Medicine alarms", NotificationManager.IMPORTANCE_HIGH);
        al.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        al.enableVibration(true); al.setVibrationPattern(new long[]{0, 700, 400, 700, 400, 700});
        al.setBypassDnd(true); al.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(al);
    }

    static String line(JSONObject o) {
        return o.optString("pat", "").split(" ")[0] + ": " + o.optString("med", o.optString("text", "Medicine")) + " · " + o.optString("dose", "") + " · " + o.optString("food", "");
    }

    /** build (or rebuild after one Taken) the alarm notification */
    private static void notifyGroup(Context c, long at, boolean sound) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        channels(nm);
        List<JSONObject> g = group(c, at); if (g.isEmpty()) { unring(c, at); return; }
        StringBuilder big = new StringBuilder();
        for (JSONObject o : g) { if (big.length() > 0) big.append("\n"); big.append("💊 ").append(line(o)); }
        String title = g.size() == 1 ? "💊 Medicine Time" : "💊 Medicine Time · " + g.size() + " Medicines";
        PendingIntent full = PendingIntent.getActivity(c, ("f" + at).hashCode(), AlarmActivity.open(c, at), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CH_ALARM) : new Notification.Builder(c);
        b.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle(title)
         .setContentText(line(g.get(0)) + (g.size() > 1 ? "  +" + (g.size() - 1) + " more" : ""))
         .setStyle(new Notification.BigTextStyle().bigText(big.toString()))
         .setColor(0xFF5C7CFA).setCategory(Notification.CATEGORY_ALARM).setVisibility(Notification.VISIBILITY_PUBLIC)
         .setOngoing(true).setAutoCancel(false).setContentIntent(full).setFullScreenIntent(full, true).setOnlyAlertOnce(!sound);
        Intent tk = intent(c, at).putExtra("do", "all").setAction("all." + at), sn = intent(c, at).putExtra("do", "snooze").setAction("snooze." + at);
        b.addAction(new Notification.Action.Builder(null, g.size() > 1 ? "✔ All Taken" : "✔ Taken", PendingIntent.getBroadcast(c, ("t" + at).hashCode(), tk, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
        b.addAction(new Notification.Action.Builder(null, "Snooze " + Math.max(1, g.get(0).optInt("sz", 10)) + " Min", PendingIntent.getBroadcast(c, ("z" + at).hashCode(), sn, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
        if (Build.VERSION.SDK_INT < 26) { b.setPriority(Notification.PRIORITY_MAX).setVibrate(new long[]{0, 700, 400, 700}); b.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), AudioManager.STREAM_ALARM); }
        Notification n = b.build();
        if (sound) n.flags |= Notification.FLAG_INSISTENT;   /* keeps ringing until Taken, Snooze or the app is opened */
        nm.notify(nid(at), n);
    }
    static void refresh(Context c, long at) { if (ringSet(c).contains(at)) notifyGroup(c, at, false); }

    static void ring(Context c, long at) {
        setRing(c, at, true);
        notifyGroup(c, at, true);
        try { c.startActivity(AlarmActivity.open(c, at)); } catch (Exception ignored) { }   /* works while the app is in front; otherwise the full-screen intent opens it */
    }

    @Override public void onReceive(Context c, Intent i) {
        try {
            long at = i.getLongExtra("at", 0); if (at == 0) return;
            String act = i.getStringExtra("do");
            if ("all".equals(act)) { allTaken(c, at); AlarmActivity.closeIf(at); return; }
            if ("snooze".equals(act)) { snooze(c, at); AlarmActivity.closeIf(at); return; }
            if ("stop".equals(act)) { unring(c, at); AlarmActivity.closeIf(at); return; }
            if (group(c, at).isEmpty()) return;
            ring(c, at);
        } catch (Exception ignored) { }
    }
}
