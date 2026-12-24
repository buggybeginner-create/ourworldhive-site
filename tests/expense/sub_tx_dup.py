import sys
from playwright.sync_api import sync_playwright
JS="""async()=>{
startPrivate();await new Promise(r=>setTimeout(r,900));
const T=TODAY(),ad=n=>addD(T,n);let n=0;
const tx=o=>CL.fs.doc(U('txs/z'+(n++))).set(Object.assign({type:'debit',cat:'Subscriptions',amount:1675,mode:'UPI',raw:'x',merchant:'Adobe'},o));
await tx({src:'sms',date:ad(-3),merchant:'ADOBE SYSTEMS SOFTWARE IRELAND'});
await tx({src:'notif',date:ad(-3),merchant:'Adobe'});
await tx({src:'gmail',date:ad(-2),merchant:'Adobe Inc'});
await tx({src:'sms',date:ad(-33),merchant:'Adobe'});
await tx({src:'sms',date:ad(-3),merchant:'Google',amount:130});
await tx({src:'sms',date:ad(-3),merchant:'Google',amount:130});
await tx({src:'gmail',date:ad(-3),merchant:'Google',amount:130});
await tx({src:'gmail',date:ad(-3),merchant:'Google',amount:130});
await tx({src:'manual',user:true,date:ad(-3),merchant:'Adobe'});
await new Promise(r=>setTimeout(r,800));
const before=S.tx.length;S.loaded.t=1;subTxDup.b=0;await subTxDup();await new Promise(r=>setTimeout(r,900));
const left=S.tx.map(x=>x.merchant+'|'+x.amount+'|'+x.src+'|'+x.date.slice(5));
const r=await addTxs([{date:ad(-5),amount:649,type:'debit',merchant:'Netflix',src:'sms',raw:'a'},{date:ad(-4),amount:649,type:'debit',merchant:'Netflix.com',src:'gmail',raw:'b'}]);
return {before,after:S.tx.length,left,added:r}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox']);pg=b.new_page()
    pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    pg.goto('file://'+sys.argv[1]);pg.wait_for_timeout(1500)
    print(pg.evaluate(JS))
