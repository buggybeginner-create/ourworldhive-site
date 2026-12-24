Expense Tracker tests: `sh tests/expense/run_all.sh` (needs playwright + chromium).
It checks the JS syntax, reads ~218 real-style bank/UPI/card SMS messages (amount, type, name, balance vs. expense),
balance-SMS handling, subscription grouping (no duplicate cards), the Next Month Plan maths and the quick-add widget, and scans every tab for NaN/undefined.
