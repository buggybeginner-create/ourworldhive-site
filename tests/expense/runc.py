import sys,json,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import importlib,os;C=importlib.import_module(os.environ.get("CORP","corpus")).C
from playwright.sync_api import sync_playwright
JS="""t=>{const O=hasOtp(t);if(O)return{k:'skip'};const x=hideOtp(t);const tx=parseTx(x,{date:'2026-12-15',src:'sms',from:''});if(tx)return{k:tx.type,a:tx.amount,m:tx.merchant,l:tx.lab||''};
const bl=isFuture(x)?null:balReply(x);if(bl)return{k:'bal'};const du=isFuture(x)?null:parseDue(x,{from:''});if(du)return{k:'due',a:du.amount,m:du.title};return{k:(isNotice(x)||isFuture(x))?'notice':'none'}}"""
def run(f):
    out=[]
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        p=b.new_page();p.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
        p.goto('file://'+f);p.wait_for_timeout(700)
        for t,k,amt,m in C: out.append(p.evaluate(JS,t))
        b.close()
    return out
if __name__=='__main__':
    f=sys.argv[1]
    res=run(f);bad=0
    for (t,k,amt,m),r in zip(C,res):
        ok=True;why=''
        if k=='nobook':
            if r['k'] in('debit','credit'):ok=False;why='booked'
        elif k=='tx':
            if r['k'] not in('debit','credit') or abs((r.get('a') or 0)-amt)>0.01:ok=False;why='tx?'
        else:
            if r['k']!=k:ok=False;why='kind'
            elif abs((r.get('a') or 0)-amt)>0.01:ok=False;why='amount'
            elif m and m not in (r.get('m') or '').lower():ok=False;why='name'
        if not ok:
            bad+=1;print('FAIL',why,'| want',k,amt,m,'| got',r,'|',t[:70].replace('\n',' '))
    print('total',len(C),'failed',bad)
