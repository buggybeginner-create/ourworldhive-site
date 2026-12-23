package com.ourworldhive.meditrack;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import org.json.JSONObject;
import java.text.DateFormat;
import java.util.Date;
import java.util.List;

/**
 * Full-screen medicine alarm over the lock screen. All medicines due at the same time are shown together,
 * each with its own TAKEN button (and Skip); ALL TAKEN marks every one. Snooze rings again later.
 * Copyright DUKEKRRISH. All rights reserved.
 */
public class AlarmActivity extends Activity {
    static java.lang.ref.WeakReference<AlarmActivity> live;
    private long at;

    static void closeIf(long t) { AlarmActivity a = live == null ? null : live.get(); if (a != null && a.at == t) a.finish(); }
    @Override protected void onDestroy() { if (live != null && live.get() == this) live = null; super.onDestroy(); }
    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(0xFF0A2E3A); getWindow().setNavigationBarColor(0xFF061A22);
        live = new java.lang.ref.WeakReference<>(this);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, () -> { });
        show(getIntent());
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); show(i); }

    private void show(Intent in) {
        at = in.getLongExtra("at", 0);
        List<JSONObject> g = RemindReceiver.group(this, at);
        if (g.isEmpty()) { finish(); return; }

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(18), dp(40), dp(18), dp(24));
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0xFF11586A, 0xFF0A2E3A, 0xFF061A22}));

        TextView time = tv(DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date()), 52, Color.WHITE, false);
        root.addView(time);
        TextView lbl = tv(g.size() > 1 ? "💊 MEDICINE TIME · " + g.size() + " MEDICINES" : "💊 MEDICINE TIME", 14, 0xFF8CE99A, true);
        lbl.setLetterSpacing(0.14f); lbl.setPadding(0, dp(6), 0, dp(14)); root.addView(lbl);

        ScrollView sc = new ScrollView(this);
        LinearLayout list = new LinearLayout(this); list.setOrientation(LinearLayout.VERTICAL);
        sc.addView(list);
        for (final JSONObject o : g) list.addView(row(o));
        root.addView(sc, new LinearLayout.LayoutParams(-1, 0, 1f));

        Button all = btn(g.size() > 1 ? "✔  ALL TAKEN" : "✔  TAKEN", 0xFF2B8A3E, 18);
        all.setOnClickListener(v -> { RemindReceiver.allTaken(this, at); finish(); });
        LinearLayout.LayoutParams alp = new LinearLayout.LayoutParams(-1, dp(60)); alp.topMargin = dp(14);
        root.addView(all, alp);

        LinearLayout r2 = new LinearLayout(this); r2.setOrientation(LinearLayout.HORIZONTAL);
        int sz = Math.max(1, g.get(0).optInt("sz", 10));
        Button sn = btn("💤 Snooze " + sz + " Min", 0x33FFFFFF, 15);
        sn.setOnClickListener(v -> { RemindReceiver.snooze(this, at); finish(); });
        Button later = btn("Later", 0x33FFFFFF, 15);
        later.setOnClickListener(v -> { RemindReceiver.unring(this, at); finish(); });
        r2.addView(sn, new LinearLayout.LayoutParams(0, dp(54), 1f));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(54), 1f); lp.leftMargin = dp(10);
        r2.addView(later, lp);
        LinearLayout.LayoutParams r2p = new LinearLayout.LayoutParams(-1, -2); r2p.topMargin = dp(10);
        root.addView(r2, r2p);
        // Android 15+ draws the app under the status and navigation bars: keep every button above them
        root.setOnApplyWindowInsetsListener((v, ins) -> {
            int t = 0, bt = 0;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets s = ins.getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout());
                t = s.top; bt = s.bottom;
            } else { t = ins.getSystemWindowInsetTop(); bt = ins.getSystemWindowInsetBottom(); }
            v.setPadding(dp(18), dp(28) + t, dp(18), dp(16) + bt);
            return ins;
        });
        setContentView(root);
        root.requestApplyInsets();
    }

    /** one medicine: name, patient, dose, food, and its own Taken / Skip */
    private View row(final JSONObject o) {
        final LinearLayout card = new LinearLayout(this); card.setOrientation(LinearLayout.HORIZONTAL); card.setGravity(Gravity.CENTER_VERTICAL);
        card.setPadding(dp(14), dp(12), dp(10), dp(12));
        GradientDrawable cb = new GradientDrawable(); cb.setColor(0x1FFFFFFF); cb.setCornerRadius(dp(18)); cb.setStroke(dp(1), 0x26FFFFFF); card.setBackground(cb);
        LinearLayout txt = new LinearLayout(this); txt.setOrientation(LinearLayout.VERTICAL);
        TextView m = tv(o.optString("med", "Medicine"), 19, Color.WHITE, true); m.setGravity(Gravity.START); txt.addView(m);
        TextView d = tv(o.optString("pat", "") + " · " + o.optString("dose", ""), 14, 0xE6FFFFFF, false); d.setGravity(Gravity.START); txt.addView(d);
        TextView f = tv(o.optString("food", "").toUpperCase() + (o.optString("dt", "").isEmpty() ? "" : "  ·  " + o.optString("dt")), 12, 0xFFFFD43B, true); f.setGravity(Gravity.START); f.setPadding(0, dp(3), 0, 0); txt.addView(f);
        card.addView(txt, new LinearLayout.LayoutParams(0, -2, 1f));
        final LinearLayout bt = new LinearLayout(this); bt.setOrientation(LinearLayout.VERTICAL);
        Button tk = btn("✔ Taken", 0xFF2B8A3E, 14), sk = btn("Skip", 0x33FFFFFF, 13);
        final String id = o.optString("id");
        tk.setOnClickListener(v -> done(card, bt, id, true));
        sk.setOnClickListener(v -> done(card, bt, id, false));
        bt.addView(tk, new LinearLayout.LayoutParams(dp(104), dp(44)));
        LinearLayout.LayoutParams sl = new LinearLayout.LayoutParams(dp(104), dp(36)); sl.topMargin = dp(6);
        bt.addView(sk, sl);
        card.addView(bt);
        LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(-1, -2); clp.bottomMargin = dp(10); card.setLayoutParams(clp);
        return card;
    }

    private void done(LinearLayout card, LinearLayout bt, String id, boolean taken) {
        boolean last = RemindReceiver.answer(this, at, id, taken);
        bt.removeAllViews();
        TextView ok = tv(taken ? "✔ TAKEN" : "SKIPPED", 14, taken ? 0xFF8CE99A : 0xFFFFC078, true);
        bt.addView(ok, new LinearLayout.LayoutParams(dp(104), dp(44)));
        card.setAlpha(0.6f);
        if (last) card.postDelayed(this::finish, 700);
    }

    private TextView tv(String s, float sz, int c, boolean bold) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(sz); t.setTextColor(c); t.setGravity(Gravity.CENTER);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD); return t;
    }
    private Button btn(String s, int bg, float size) {
        Button b = new Button(this); b.setText(s); b.setAllCaps(false); b.setTextColor(Color.WHITE); b.setTextSize(size); b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setPadding(dp(6), 0, dp(6), 0);
        GradientDrawable g = new GradientDrawable(); g.setColor(bg); g.setCornerRadius(dp(16)); b.setBackground(g); return b;
    }

    /** Back does not close the alarm by accident. */
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { }

    static Intent open(Context c, long at) {
        return new Intent(c, AlarmActivity.class).putExtra("at", at).setAction("alarm." + at)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }
}
