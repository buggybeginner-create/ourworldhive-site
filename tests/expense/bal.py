import sys
from playwright.sync_api import sync_playwright
T=[
"15/12/2026, 22:39 Avail Bal in A/c xxx040: Rs. 122245.57 CR -SBI",
"Avail Bal in A/c xxx040: Rs. 122245.57 CR -SBI",
"Dear Customer, Avl Bal in A/c XX1234 is Rs.15,230.50 as on 12-Jul-26. -SBI",
"Your A/c XX1234 balance is Rs.15,230.50 as on 12-Jul-26. -SBI",
"A/c XX1234 balance: INR 9,000.00 CR as on 12-12-26. ICICI Bank",
"Available balance in your A/c XXXXXX1234 is INR 5,432.10 as of 12-Dec-26. HDFC Bank",
"Your Kotak A/c XX1234 Avl Bal is Rs 7,800.55",
"Axis Bank: Bal in A/c no. XX1234 is INR 12,000.00 CR",
"SBI A/c XXXXX900040 Bal Rs. 1,22,245.57 CR as on 15DEC26",
"Balance in A/c XX1234: Rs 3,214.50 (CR)",
"Rs.122245.57 is your account balance",
"Closing balance Rs 8,000.00 in A/c ending 1234",
]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    p=b.new_page();p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.goto('file://'+sys.argv[1]);p.wait_for_timeout(600)
    for t in T:
        r=p.evaluate("t=>{const x=hideOtp(t),b=balReply(x),tx=parseTx(x,{date:'2026-12-15',src:'sms'});return{bal:b?b.bal:null,l4:b?b.last4:null,tx:tx?[tx.type,tx.amount]:null}}",t)
        print(r,'|',t[:70])
    b.close()
