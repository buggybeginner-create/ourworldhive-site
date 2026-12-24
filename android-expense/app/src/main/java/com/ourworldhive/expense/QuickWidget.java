package com.ourworldhive.expense;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/** One-line home-screen widget. A phone widget cannot hold a typing box, so a tap opens a small pop-up (QuickAddActivity) over the home screen. */
public class QuickWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) m.updateAppWidget(id, build(c)); }

    static RemoteViews build(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.quick_widget);
        Intent i = new Intent(c, QuickAddActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_MULTIPLE_TASK);
        PendingIntent p = PendingIntent.getActivity(c, 11, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.qw_root, p);
        v.setOnClickPendingIntent(R.id.qw_amt, p);
        v.setOnClickPendingIntent(R.id.qw_cat, p);
        v.setOnClickPendingIntent(R.id.qw_add, p);
        String last = Store.sp(c).getString("qcat", "");
        v.setTextViewText(R.id.qw_cat, last.isEmpty() ? "Category" : last);
        return v;
    }

    static void refresh(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            int[] ids = m.getAppWidgetIds(new android.content.ComponentName(c, QuickWidget.class));
            for (int id : ids) m.updateAppWidget(id, build(c));
        } catch (Exception ignored) { }
    }
}
