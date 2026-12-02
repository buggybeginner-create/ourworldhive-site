package com.ourworldhive.meditrack;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** After the phone restarts (or exact alarms are allowed), set the saved medicine alarms again. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { RemindReceiver.restore(c); }
}
