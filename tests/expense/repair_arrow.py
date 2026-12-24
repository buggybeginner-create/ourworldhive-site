import sys
from playwright.sync_api import sync_playwright
JS="""async()=>{const T=TODAY(),fs=CL.fs,put=(p,v)=>fs.doc(U(p)).set(v);
await put('txs/o1',{date:T,amount:135,type:'debit',merchant:'Other Services-18001234-SBI',cat:'Other',src:'sms',mode:'UPI',acct:'3040',bank:'SBI',raw:'Dear UPI user A/C X3040 debited by 135.00 on date 19Dec26 trf to Green Cart Fruit Refno 671919421065 If not u? call-1800111109 for other services-18001234-SBI'});
await put('txs/o2',{date:T,amount:700,type:'credit',merchant:'Amiya Das',cat:'Other',src:'notif',mode:'UPI',raw:''});
await new Promise(r=>setTimeout(r,5000));
S.tab='home';render();
const rows=[...document.querySelectorAll('.row[data-a="tedit"]')].map(e=>e.innerText.replace(/\\n/g,' | ')).slice(0,4);
const o1=S.tx.find(x=>x.id==='o1');
return {name:o1.merchant,cat:o1.cat,rows,bad:/NaN|undefined/.test(document.getElementById('app').innerText)}}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':900});p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.goto('file://'+sys.argv[1]);p.wait_for_timeout(500);p.evaluate("()=>startPrivate()");p.wait_for_timeout(1500)
    print(p.evaluate(JS));p.evaluate("()=>{const e=document.querySelector('.row[data-a=tedit]');e&&e.scrollIntoView()}");p.screenshot(path='/tmp/arrow.png');b.close()
