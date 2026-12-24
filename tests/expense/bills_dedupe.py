import sys
from playwright.sync_api import sync_playwright
JS="""async()=>{dueDedup.done=1;const T=TODAY(),fs=CL.fs,put=(p,v)=>fs.doc(U(p)).set(v),m=ym(T),d3=m+'-03';
const D=(id,t,a,dt,l4,paid=true,ty='card')=>put('dues/'+id,{type:ty,title:t,amount:a,due:dt,paid,paidOn:dt,bank:ty==='card'?'ICICI':undefined,last4:l4,src:'notif'});
await D('a1','ICICI Credit Card ..5001 bill',299,d3,'5001');await D('a2','ICICI Credit Card ..5001 bill',299,d3,'5001');await D('a3','ICICI Credit Card ..5001 bill',299,d3,'5001');await D('a4','ICICI Credit Card ..5001 bill',299,d3,'5001');
await D('b1','ICICI Card Bill',2714,d3,undefined);await D('b2','ICICI Credit Card ..5001 bill',2714,d3,'5001');await D('b3','ICICI Credit Card ..5001 bill',2714,d3,'5001');
await D('c1','ICICI Credit Card ..5001 bill',23010,d3,'5001');await D('c2','ICICI Card Bill',1388,d3,undefined);
await D('e1','Electricity',1800,d3,undefined,true,'bill');await D('e2','Electricity Bill',1800,d3,undefined,true,'bill');
await D('k1','LIC Premium',7100,m+'-05',undefined,true,'insurance');
await new Promise(r=>setTimeout(r,500));
S.tab='dues';S.bsec='bills';S.bcm=m.slice(5);render();
const before=document.querySelectorAll('[data-a="bxo"]').length;
const pre=S.dues.length;
await new Promise(r=>setTimeout(r,8500));
const post=S.dues.map(d=>d.id).sort();
S.tab='dues';S.bsec='bills';render();
const cards=[...document.querySelectorAll('[data-a="bxo"]')].map(e=>e.innerText.replace(/\\n/g,' | '));
const q0=document.querySelector('[data-a="bxo"]');q0&&q0.click();
await new Promise(r=>setTimeout(r,300));
const delBtns=document.querySelectorAll('[data-a="bdel"]').length;
const bad=/NaN|undefined/.test(document.getElementById('app').innerText);
return {cardsBefore:before,duesBefore:pre,duesAfter:post,cards,delBtns,bad}}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':900});errs=[]
    p.on('pageerror',lambda e:errs.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.on('dialog',lambda d:d.accept())
    p.goto('file://'+sys.argv[1]);p.wait_for_timeout(500);p.evaluate("()=>startPrivate()");p.wait_for_timeout(1500)
    r=p.evaluate(JS)
    for k,v in r.items():print(k,v)
    p.screenshot(path='/tmp/bd.png')
    print('errs',errs);b.close()
