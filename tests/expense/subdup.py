import sys
from playwright.sync_api import sync_playwright
JS="""async()=>{const T=TODAY(),ad=n=>addD(T,n),fs=CL.fs,put=(p,v)=>fs.doc(U(p)).set(v);
const tx=(id,n,amt,d,raw)=>put('txs/'+id,{date:d,amount:amt,type:'debit',merchant:n,cat:'Subscriptions',src:'sms',mode:'Card',ak:'card',acct:'5001',bank:'ICICI',raw:raw||(n+' Rs '+amt+' spent on ICICI Bank Card XX5001')});
await tx('a1','Adobe Subscription',2714,ad(-9));await tx('a2','Adobe Systems Software Ireland',2714,ad(-40));await tx('a3','ADOBE *CREATIVE CLOUD',2714,ad(-70));await tx('a4','Adobe Inc',2714,ad(-100));
await tx('g1','Google Play Subscription',299,ad(-17));await tx('g2','Google Play',299,ad(-47));await tx('g3','GOOGLE *Google Play Apps',299,ad(-77));
await tx('m1','Microsoft 365 Subscription',6899,ad(-100));await tx('m2','MICROSOFT*MICROSOFT 365',6899,ad(-465));
await tx('n1','Netflix',649,ad(-20));await tx('n2','NETFLIX.COM',649,ad(-50));
await tx('u1','Subscription',199,ad(-8),'Rs 199 charged to ICICI Bank Card XX5001 towards Spotify India standing instruction');
await put('dues/d1',{type:'sub',title:'Adobe Subscription',due:ad(20),amount:2714,paid:false,src:'notif',repeat:'m'});
await put('dues/d2',{type:'sub',title:'Adobe Systems Software',due:ad(50),amount:2714,paid:false,src:'notif'});
await put('dues/d3',{type:'sub',title:'Adobe Inc',due:ad(80),amount:2714,paid:false,src:'notif'});
await new Promise(r=>setTimeout(r,7000));
const g=subModel().map(x=>[x.k,x.n,x.items.length,x.every||'']);
S.tab='dues';S.bsec='sub';render();
const cards=[...document.querySelectorAll('[data-a="subopen"]')].map(e=>e.querySelector('b').textContent);
const pendTxt=(document.body.innerText.match(/waiting for their first payment[^\\n]*/)||[''])[0];
return {groups:g,cards,pendTxt}}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    p=b.new_page();p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.goto('file://'+sys.argv[1]);p.wait_for_timeout(500)
    p.evaluate("()=>startPrivate()");p.wait_for_timeout(1500)
    r=p.evaluate(JS)
    for k,v in r.items():print(k,v)
    b.close()
