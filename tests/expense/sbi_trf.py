import sys
from playwright.sync_api import sync_playwright
M=["Dear UPI user A/C X3040 debited by 135.00 on date 19Dec26 trf to Green Cart Fruit Refno 671919421065 If not u? call-1800111109 for other services-18001234-SBI",
"Dear UPI user A/C X3040 debited by 30.00 on date 22Dec26 trf to RAMESH KUMAR Refno 671919421099 If not u? call-1800111109 for other services-18001234-SBI",
"Dear SBI UPI User, ur A/cX3040 credited by Rs700 on 22Dec26 by (Ref no 671919421000) AMIYA DAS"]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    p=b.new_page();p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.goto('file://'+sys.argv[1]);p.wait_for_timeout(500)
    for m in M:print(p.evaluate("t=>{const r=parseTx(t,{src:'sms'});return r&&[r.type,r.amount,r.merchant,r.cat]}",m))
    b.close()
