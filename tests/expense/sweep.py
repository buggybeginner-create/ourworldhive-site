import sys
sys.path.insert(0,'/tmp/fz')
from seed import SEED
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':393,'height':852},device_scale_factor=2)
    errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.on('console',lambda m:errs.append('C:'+m.text) if m.type=='error' else None)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.goto('file:///home/claude/ourworldhive-site/expense-tracker.html');p.wait_for_timeout(1000)
    p.evaluate(SEED)
    p.evaluate("""async()=>{const T=TODAY(),fs=CL.fs;await fs.doc(U('txs/r1')).set({date:addD(T,-1),amount:584,type:'credit',merchant:'Tue',cat:'Other',lab:'Refund',src:'notif',mode:'Bank',raw:'Pantaloons Junior: refund of Rs 584 initiated. Credited on Tue'});await fs.doc(U('txs/r3')).set({date:addD(T,-1),amount:300,type:'credit',merchant:'Bank Credit',cat:'Other',lab:'Refund',src:'notif',mode:'Bank',raw:'Rs 300 refund for your order at Pantaloons Junior credited'});await new Promise(r=>setTimeout(r,6000));return 1}""")
    print(p.evaluate("()=>S.tx.filter(t=>/^r[13]$/.test(t.id)).map(t=>[t.id,t.merchant,t.cat])"))
    for t in ['home','txs','dues','acc','loan','more']:
        p.evaluate("t=>{S.tab=t;render()}",t);p.wait_for_timeout(250)
        txt=p.evaluate("()=>document.body.innerText")
        for bad in ['NaN','undefined','null','Invalid','[object']:
            if bad in txt: print('BAD',t,bad)
    p.evaluate("()=>{S.tab='dues';S.bsec='cc';S.bper='y';render()}");p.wait_for_timeout(250)
    for fn in ['alertSheet()','trashSheet()']:
        try:
            p.evaluate("()=>"+fn);p.wait_for_timeout(250)
            txt=p.evaluate("()=>document.body.innerText")
            for bad in ['NaN','undefined','Invalid','[object']:
                if bad in txt: print('BAD',fn,bad)
            p.evaluate("()=>closeSheet()")
        except Exception as e: print('ERR',fn,str(e)[:80])
    p.evaluate("()=>{S.tab='home';render()}");p.screenshot(path='/tmp/fz/h1.png',full_page=False)
    print('errors:',errs);b.close()
