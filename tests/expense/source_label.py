import sys
from playwright.sync_api import sync_playwright
JS="""async()=>{await new Promise(r=>setTimeout(r,2500));
await ingest([{text:'Dear UPI user A/C X3040 debited by 135.00 on date 19Dec26 trf to Green Cart Fruit Refno 671919421065 If not u? call-1800111109 for other services-18001234-SBI',ts:Date.now(),from:'VM-SBIUPI',src:'sms'},
{text:'ICICI Bank Credit Card XX5001 statement: Total amount due Rs 4,200.00, Minimum due Rs 300. Payment due date 28-12-2026.',ts:Date.now(),from:'AD-ICICIB',src:'sms'}]);
await CL.fs.doc(U('txs/gm1')).set({date:TODAY(),amount:499,type:'debit',merchant:'Spotify',cat:'Subscriptions',src:'gmail',mail:'er.krushnananda@gmail.com',from:'Spotify',full:'Your receipt from Spotify. Rs 499 charged to your card.',raw:'Your receipt from Spotify',rcv:Date.now()});
await CL.fs.doc(U('txs/mn1')).set({date:TODAY(),amount:60,type:'debit',merchant:'Tea',cat:'Snacks & Tea',src:'manual',user:true,raw:''});
await new Promise(r=>setTimeout(r,1500));
S.tab='txs';render();
const chips=[...document.querySelectorAll('[data-a="srcinfo"]')].map(e=>e.innerText.trim());
const sbi=[...document.querySelectorAll('.row[data-a="tedit"]')].find(r=>/Green Cart/.test(r.innerText));
sbi.querySelector('[data-a="srcinfo"]').click();
await new Promise(r=>setTimeout(r,400));
const sh=document.body.innerText.match(/Where This Came From[\\s\\S]{0,700}/);
const sheetTxt=sh?sh[0]:'NO SHEET';
closeSheet();
S.tab='dues';render();
const dd=S.dues.map(d=>[d.title,d.src,!!d.full,d.from]);
const dc=document.querySelector('[data-a="srcinfo"][data-t="due"]');
dc&&dc.click();await new Promise(r=>setTimeout(r,300));
const sh2=(document.body.innerText.match(/Where This Came From[\\s\\S]{0,300}/)||['NO SHEET2'])[0];
return {chips,sheetTxt,dd,sh2,bad:/NaN|undefined/.test(document.body.innerText)}}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':900});errs=[]
    p.on('pageerror',lambda e:errs.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.goto('file://'+sys.argv[1]);p.wait_for_timeout(500);p.evaluate("()=>startPrivate()");p.wait_for_timeout(1500)
    r=p.evaluate(JS)
    for k,v in r.items():print(k,v)
    p.screenshot(path='/tmp/src.png');print('errs',errs);b.close()
