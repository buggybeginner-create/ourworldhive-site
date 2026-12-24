import sys
from playwright.sync_api import sync_playwright
JS="""async()=>{dueDedup.done=1;const T=TODAY(),fs=CL.fs,put=(p,v)=>fs.doc(U(p)).set(v),m=ym(T),pm=addM(m,-1),nm=addM(m,1);
await put('dues/i1',{type:'invest',title:'HDFC Mutual Fund SIP',amount:5000,due:pm+'-05',paid:true,paidOn:pm+'-05',repeat:'m',src:'manual'});
await put('dues/i2',{type:'invest',title:'HDFC Mutual Fund SIP',amount:5000,due:m+'-28',paid:false,repeat:'m',src:'repeat'});
await put('dues/i3',{type:'invest',title:'Post Office RD',amount:2000,due:m+'-02',paid:false,repeat:'m',src:'manual'});
await put('dues/c1',{type:'card',title:'ICICI Credit Card ..5001 bill',amount:4200,due:m+'-20',paid:true,paidOn:m+'-03',bank:'ICICI',last4:'5001',src:'sms'});
await put('dues/b1',{type:'bill',title:'Electricity',amount:1800,due:m+'-03',paid:true,paidOn:m+'-03',src:'sms'});
await put('txs/v1',{date:pm+'-05',amount:5000,type:'debit',merchant:'HDFC MF SIP',cat:'Investments',src:'sms'});
await new Promise(r=>setTimeout(r,1500));
S.tab='dues';S.bsec='inv';render();
const txt=()=>document.getElementById('app').innerText;
const t1=txt();const sec=(t1.match(/Total invested[\\s\\S]{0,500}/)||['NO INV'])[0];
const markBtn=document.querySelector('[data-a="dpaid"][data-id="i3"]');markBtn&&markBtn.click();
await new Promise(r=>setTimeout(r,1200));
const after=S.tx.filter(x=>x.cat==='Investments').map(x=>[x.merchant,x.amount,x.src]);
S.tab='dues';S.bsec='inv';render();
const sec2=(txt().match(/Total invested[\\s\\S]{0,200}/)||['NO'])[0];
A.invadd();await new Promise(r=>setTimeout(r,300));
const form={type:document.getElementById('d_k').value,rep:document.getElementById('d_r').value,cat:document.getElementById('d_c').value};
closeSheet();S.bsec='bills';S.bcm=m.slice(5);render();
const month=(txt().match(/Dec 2026[\\s\\S]{0,600}/)||[''])[0];
const bad=/NaN|undefined/.test(txt());
const P=planCalc();
return {sec,after,sec2,form,month:month.replace(/\\n/g,' | '),planInv:P.inv,bad}}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':900});errs=[]
    p.on('pageerror',lambda e:errs.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.goto('file://'+sys.argv[1]);p.wait_for_timeout(500);p.evaluate("()=>startPrivate()");p.wait_for_timeout(1500)
    r=p.evaluate(JS)
    for k,v in r.items():print(k,'=',v)
    p.evaluate("()=>{S.bsec='inv';render();window.scrollTo(0,0)}");p.evaluate("()=>{const e=[...document.querySelectorAll('.acch')].find(x=>/Investments/.test(x.innerText));e&&e.scrollIntoView()}")
    p.screenshot(path='/tmp/inv.png');print('errs',errs);b.close()
