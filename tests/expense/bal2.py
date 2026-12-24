from playwright.sync_api import sync_playwright
JS="""async()=>{const T=TODAY(),fs=CL.fs,put=(p,v)=>fs.doc(U(p)).set(v);
await saveCfg({accts:[{id:'ac1',name:'SBI Savings',kind:'bank',last4:'7040',bank:'SBI'},{id:'ac2',name:'ICICI Savings',kind:'bank',last4:'1234',bank:'ICICI'}]});
await put('txs/bx',{date:T,amount:122245.57,type:'credit',merchant:'SBI Credit',cat:'Other',src:'notif',mode:'Bank',raw:'15/12/2026, 22:39 Avail Bal in A/c xxx040: Rs. 122245.57 CR -SBI'});
await put('txs/ok',{date:T,amount:500,type:'debit',merchant:'Swiggy',cat:'Food',src:'sms',mode:'UPI',raw:'Rs 500.00 debited from A/c XX1234 to swiggy@ybl. Avl Bal Rs 9,000.00 UPI Ref 123456789012'});
await new Promise(r=>setTimeout(r,8000));
const r1=await ingest([{text:'Avail Bal in A/c xxx040: Rs. 120000.00 CR -SBI',ts:Date.now(),from:'SBIINB',src:'sms'}]);
return {bxLeft:!!S.tx.find(x=>x.id==='bx'),okLeft:!!S.tx.find(x=>x.id==='ok'),accts:(S.cfg.accts||[]).map(a=>[a.name,a.sbal,a.sbd]),txCount:S.tx.length,r1}}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    p=b.new_page();p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.goto('file:///home/claude/ourworldhive-site/expense-tracker.html');p.wait_for_timeout(500)
    p.evaluate("()=>startPrivate()");p.wait_for_timeout(1500)
    print(p.evaluate(JS))
    b.close()
