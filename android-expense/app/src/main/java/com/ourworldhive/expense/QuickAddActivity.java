package com.ourworldhive.expense;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

/** Small pop-up: amount, category, Add. The entry waits on the phone and the app saves it the next time it opens (same safe hand-over as SMS). */
public class QuickAddActivity extends Activity {
    static final String[] CATS = {"Food & Dining", "Groceries", "Vegetables & Fruits", "Milk & Dairy", "Snacks & Tea", "Food Delivery", "Transport & Fuel", "Cab & Auto", "Shopping", "Bills & Utilities", "Recharge & Internet", "Health", "Medicines", "Insurance", "EMI & Loans", "Rent", "Subscriptions", "Entertainment", "Travel", "Education", "Gifts", "Cash", "Other"};
    private EditText amt;
    private Spinner cat;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE | WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        float d = getResources().getDisplayMetrics().density;
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        int p = (int) (16 * d);
        box.setPadding(p, p, p, p);
        TextView h = new TextView(this);
        h.setText("Quick Add Expense");
        h.setTextSize(17);
        h.setTextColor(Color.parseColor("#0F172A"));
        h.setTypeface(null, android.graphics.Typeface.BOLD);
        box.addView(h);
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        rp.topMargin = (int) (12 * d);
        amt = new EditText(this);
        amt.setHint("₹ Amount");
        amt.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        amt.setImeOptions(EditorInfo.IME_ACTION_DONE);
        amt.setSingleLine(true);
        row.addView(amt, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        cat = new Spinner(this);
        cat.setAdapter(new ArrayAdapter<String>(this, android.R.layout.simple_spinner_dropdown_item, CATS));
        String last = Store.sp(this).getString("qcat", "");
        for (int i = 0; i < CATS.length; i++) if (CATS[i].equals(last)) cat.setSelection(i);
        LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1.3f);
        cp.leftMargin = (int) (8 * d);
        row.addView(cat, cp);
        box.addView(row, rp);
        LinearLayout btns = new LinearLayout(this);
        btns.setOrientation(LinearLayout.HORIZONTAL);
        btns.setGravity(Gravity.END);
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bp.topMargin = (int) (10 * d);
        Button no = new Button(this);
        no.setText("Cancel");
        no.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { finish(); } });
        Button ok = new Button(this);
        ok.setText("Add");
        ok.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { save(); } });
        btns.addView(no);
        btns.addView(ok);
        box.addView(btns, bp);
        setContentView(box);
        amt.setOnEditorActionListener(new TextView.OnEditorActionListener() {
            public boolean onEditorAction(TextView v, int id, android.view.KeyEvent e) { if (id == EditorInfo.IME_ACTION_DONE) { save(); return true; } return false; }
        });
        amt.requestFocus();
    }

    private void save() {
        double a;
        try { a = Double.parseDouble(amt.getText().toString().trim()); } catch (Exception e) { a = 0; }
        if (!(a > 0) || a > 100000000) { Toast.makeText(this, "Enter an amount", Toast.LENGTH_SHORT).show(); return; }
        String c = (String) cat.getSelectedItem();
        Store.quick(this, a, c);
        Store.sp(this).edit().putString("qcat", c).apply();
        QuickWidget.refresh(this);
        MainActivity.poke();
        Toast.makeText(this, "Added ₹" + (a == Math.floor(a) ? String.valueOf((long) a) : String.valueOf(a)) + " · " + c + ". It shows in the app when you open it.", Toast.LENGTH_LONG).show();
        finish();
    }
}
