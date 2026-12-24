import sys
from playwright.sync_api import sync_playwright
JS="""async()=>{const T=TODAY(),ad=n=>addD(T,n),fs=CL.fs,put=(p,v)=>fs.doc(U(p)).set(v);
const nm=addM(ym(T),1);
await put('dues/e1',{type:'bill',title:'Electricity',due:nm+'-10',amount:1800,paid:false,src:'manual'});
await put('dues/e2',{type:'insurance',title:'LIC Premium',due:nm+'-15',amount:7100,paid:false,src:'manual'});
await put('dues/e3',{type:'bill',title:'Broadband',due:ad(-3),amount:999,paid:true,repeat:'m',src:'manual'});
await put('dues/e4',{type:'sub',title:'Netflix',due:nm+'-05',amount:649,paid:false,src:'manual'});
await put('txs/s0',{date:ad(-40),amount:649,type:'debit',merchant:'Netflix',cat:'Subscriptions',src:'sms',mode:'Card',raw:'Netflix Rs 649 spent'});await put('txs/s1',{date:ad(-10),amount:649,type:'debit',merchant:'Netflix',cat:'Subscriptions',src:'sms',mode:'Card',raw:'Netflix Rs 649 spent'});
await put('txs/s2',{date:ad(-5),amount:5000,type:'debit',merchant:'SIP',cat:'Investments',src:'manual'});
await new Promise(r=>setTimeout(r,4500));
const before=planCalc();
await put('',{sal:{exp:90000,inv:'',rec:{}}});
await new Promise(r=>setTimeout(r,800));
S.tab='home';render();
const q=document.getElementById('qa_a');q.value='250';document.getElementById('qa_c').value='Groceries';
document.getElementById('qa_b').click();
await new Promise(r=>setTimeout(r,800));
const P=planCalc();
return {dues:S.dues.map(d=>[d.title,d.due,d.paid,d.type]),before:before.has,left:P.left,bt:P.bt,st:P.st,inv:P.inv,items:P.items.map(i=>i.n+':'+i.a+(i.est?'~':'')),
 added:S.tx.filter(x=>x.amount===250).map(x=>[x.cat,x.type,x.date,x.src]),
 card:(document.body.innerText.match(/Savings Forecast[\\s\\S]{0,330}/)||[''])[0],bad:/NaN|undefined/.test(document.getElementById('app').innerText)}}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':900});errs=[]
    p.on('pageerror',lambda e:errs.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.goto('file://'+sys.argv[1]);p.wait_for_timeout(500)
    p.evaluate("()=>startPrivate()");p.wait_for_timeout(1500)
    r=p.evaluate(JS)
    for k,v in r.items():print(k,v)
    p.evaluate("()=>{window.scrollTo(0,0)}");p.screenshot(path='/tmp/plan.png',full_page=False)
    print('errs',errs);b.close()
