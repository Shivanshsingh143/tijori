"""Full workflow in a real browser. Serve dist/app on port 8123 first."""
import asyncio,io,re,openpyxl
from playwright.async_api import async_playwright
URL='http://localhost:8123/index.html';O='/tmp/shots/';n=0
def ok(c,m):
  global n
  n+=1;print(('ok   ' if c else 'FAIL ')+m)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();c=await b.new_context(viewport=dict(width=1280,height=900),accept_downloads=True);g=await c.new_page();errs=[]
    g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    f=lambda k,v,d=0:g.fill(f'#f-{d}-{k}',v); act=lambda a,x='':g.click(f'[data-act={a}]{x} >> visible=true >> nth=-1'); toast=lambda:g.inner_text('#toast')
    async def settle(): await g.wait_for_timeout(350)
    async def sign(path,scope='#dlg'):
      s=g.locator(f'{scope} canvas[data-sig={path}]');await s.scroll_into_view_if_needed();r=await s.bounding_box();await g.mouse.move(r['x']+40,r['y']+50);await g.mouse.down();await g.mouse.move(r['x']+130,r['y']+90,steps=5);await g.mouse.move(r['x']+190,r['y']+30,steps=5);await g.mouse.up()
    async def bal(): return re.sub(r'\s+',' ',await g.inner_text('main .panel .sum'))
    await g.goto(URL);await act('gate','[data-arg=setup]')
    await act('step','[data-arg="2"]');ok('Enter the shop name' in await toast(),'setup needs a shop name')
    await f('name','Lakshmi <b>Jewellers</b>');await f('phone','9812345678');await f('address','Sadar Bazaar');await act('step','[data-arg="2"]')
    await f('policy-rate','1.5');await g.select_option('#f-0-policy-count','days');await settle();t=await g.inner_text('[data-live=setupEx]');ok('₹500' in t and '₹4,500' in t,'setup example: 1.5%, 10 days=500, 90 days=4500: '+t)
    await g.select_option('#f-0-policy-count','full');await act('step','[data-arg="3"]');await f('owner','Asha');await f('a','123456');await f('b','123456');await act('finish');await settle();ok('harder' in await toast(),'weak PIN refused')
    await f('a','482915');await f('b','482915');await act('finish');await g.wait_for_selector('.code');code=await g.inner_text('.code');await g.check('#f-0-wrote');await act('enter');await g.wait_for_selector('.hero');ok(await g.locator('.side .brand b').inner_text()=='Lakshmi <b>Jewellers</b>','shop name shown as text, not code')
    await g.click('.side [data-arg=customers]');await act('nav','[data-arg=settings]');await act('back');a=await g.inner_text('main h1');await act('back');ok(a=='Customers' and await g.locator('.hero').count()==1 and not await g.locator('#back').is_visible(),'Back returns to the previous page, and ends at the dashboard')
    # new girvi
    await act('newGirvi');await f('nc-name','Ravi <img src=x onerror=alert(1)>');await f('nc-mobile','+91 98765 43210');await g.check('#f-0-nc-consent')
    for nm,gr,net,v,l in(('','25','24','264000','150000'),('Ring','5','','50000','30000')):
      await act('addItem');await f('gross',gr,1);await f('rates-Gold','11000',1);await f('net',net,1);await f('name',nm,1);await f('value',v,1);await f('loan',l,1)
      if not nm:
        await g.set_input_files('#dlg input[data-file=photos]','dist/app/icon-512.png');await settle()
      await act('saveItem');await settle()
    d3=await g.evaluate("(()=>{const d=new Date();d.setDate(15);d.setMonth(d.getMonth()-3);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-15`})()")
    await act('saveGirvi');await settle();ok('signature' in await toast(),"today's girvi needs a signature")
    await sign('custSign','main');await sign('staffSign','main');await f('date',d3);await g.keyboard.press('Tab');await settle();await g.screenshot(path=O+'new.png',full_page=True)
    await act('saveGirvi');await g.wait_for_selector('#paper canvas');await settle();ok('Ravi <img' in await g.inner_text('main'),'customer saved together with the girvi');await g.screenshot(path=O+'receipt.png')
    async with g.expect_download() as dl: await act('rPdf')
    await (await dl.value).save_as('/tmp/r.pdf');await act('paper','[data-arg="80"]');await settle();await g.locator('#paper canvas').screenshot(path=O+'th.png')
    async with g.expect_download() as dl: await act('rPdf')
    await (await dl.value).save_as('/tmp/r80.pdf');await act('close');await settle()
    s=await bal();ok('Principal left ₹1,80,000' in s and 'Interest till today ₹10,800' in s,'3 months + 7 days at 1.5% = 4 x 2,700: '+s)
    # payment
    await act('pay');await f('amount','200000',1);await act('savePay');await settle();ok('more than the total due' in await toast(),'overpayment refused')
    await f('amount','12800',1);await settle();await act('savePay');await g.wait_for_selector('#paper canvas');await act('close');await settle();s=await bal();ok('Principal left ₹1,78,000' in s and 'Interest till today ₹0' in s,'12,800 clears interest and 2,000 principal: '+s)
    await act('pay');await f('amount','12800',1);await act('savePay');await settle();ok('already recorded' in await g.inner_text('#dlg'),'same payment twice asks first');await act('close');await settle();await act('close');await settle()
    await g.click('text=PY1001 >> nth=0');await act('reverse');await f('v','typed wrongly',2);await act('yes');await settle();s=await bal();ok('₹10,800' in s and '₹1,80,000' in s,'reversal brings the balance back: '+s)
    # partial release
    await act('release');await g.uncheck('#f-1-pick-J1001');await settle();t=await g.inner_text('[data-live=release]');ok('₹40,800' in t,'release ring only: interest 10,800 + 30,000: '+re.sub(r'\s+',' ',t)[:150])
    await f('amount','100',1);await g.check('#f-1-verified');await sign('custSign');await act('saveRelease');await settle();ok('reason' in await toast(),'owner exception needs a reason')
    await act('fullAmt');await settle();await g.screenshot(path=O+'release.png');await act('saveRelease');await g.wait_for_selector('#paper canvas');await act('close');await settle();s=await bal();ok('Principal left ₹1,50,000' in s and 'Partially Released' in await g.inner_text('main'),'ring released: '+s)
    await act('release');await act('fullAmt');await g.check('#f-1-verified');await sign('custSign');await act('saveRelease');await g.wait_for_selector('#paper canvas');ok('Loan Closure' in await g.inner_text('#dlg'),'closure receipt');await act('close');await settle();ok('Fully Released' in await g.inner_text('main') and await g.locator('main [data-act=release]').count()==0,'closed girvi cannot be released again')
    # reports
    await g.click('.side [data-arg=reports]')
    for r in await g.eval_on_selector_all('[data-act=report]','e=>e.map(x=>x.dataset.arg)'):
      await g.click(f'[data-act=report][data-arg={r}]');await g.wait_for_selector('table');await g.click('.side [data-arg=reports]')
    await g.click('[data-act=report][data-arg=payments]')
    for k in('xlsx','csv','pdf'):
      async with g.expect_download() as dl: await act('export',f'[data-arg={k}]')
      await (await dl.value).save_as('/tmp/rep.'+k)
    w=openpyxl.load_workbook('/tmp/rep.xlsx').active;rows=[[x.value for x in r] for r in w];ok(rows[-1][4]==40800+150000 and rows[0][4]=='Amount','Excel opens; total nets off the reversal: '+str(rows[-1][:7]))
    # staff
    await g.click('.side [data-arg=staff]');await act('addStaff');await f('name','Vikas',1);await f('a','739164',1);await f('b','739164',1);await act('saveStaff');await settle()
    # backup
    await g.click('.side [data-arg=settings]');await act('nav','[data-arg=backup]');await f('p1','lakshmi-2026');await f('p2','lakshmi-2026')
    async with g.expect_download() as dl: await act('backupNow')
    await (await dl.value).save_as('/tmp/b.girvi');raw=open('/tmp/b.girvi').read();ok('Ravi' not in raw and '98765' not in raw,'backup file is unreadable without password')
    leak=await g.evaluate("""async()=>{const d=await new Promise(r=>{const q=indexedDB.open('girvipro');q.onsuccess=()=>r(q.result)});const v=await new Promise(r=>{const q=d.transaction('rec').objectStore('rec').getAll();q.onsuccess=()=>r(q.result)});return v.some(x=>/Ravi|Jewellers/.test(new TextDecoder('latin1').decode(x.ct)))+' '+v.length}""");ok(leak.startswith('false'),'stored records are encrypted: '+leak)
    # permissions, lock
    await act('lock');await g.click('text=Vikas');await f('pin','111111');await act('login');await g.wait_for_timeout(700);ok('Wrong PIN' in await toast(),'wrong PIN refused')
    await f('pin','739164');await act('login');await g.wait_for_selector('.hero');t=await g.inner_text('.side');ok('Reports' not in t and 'Employees' not in t,'employee cannot see reports or employees')
    # offline
    await g.wait_for_timeout(800);await c.set_offline(True);await g.reload();await g.wait_for_selector('#f-0-pin');await g.click('text=Asha');await g.evaluate('document.activeElement.blur()');await g.keyboard.type('48x2915');await g.wait_for_selector('.hero');await g.click('.side [data-arg=girvis]');await act('gfilter','[data-arg=all]');ok('GP1001' in await g.inner_text('main'),'opens and works with internet off after reload')
    # throttle + recovery
    await act('lock')
    for i in range(6): await g.click('text=Asha');await f('pin','000000');await act('login');await g.wait_for_timeout(700)
    ok('Wait' in await toast(),'too many tries are slowed: '+await toast());await act('gate','[data-arg=recover]');await f('code',code.lower().replace('-',' '));await f('a','905173');await f('b','905173');await act('recover');await g.wait_for_selector('.hero');ok(True,'recovery code sets a new PIN')
    # restore over newer data
    await g.click('.side [data-arg=settings]');await act('nav','[data-arg=backup]');await act('restore');await g.set_input_files('#bfile','/tmp/b.girvi');await f('pw','wrong-pass',1);await act('readB');await g.wait_for_timeout(700);ok('Wrong password' in await toast(),'wrong backup password refused')
    await g.set_input_files('#bfile','/tmp/b.girvi');await f('pw','lakshmi-2026',1);await act('readB');await g.wait_for_timeout(700);ok('newer entries' in await g.inner_text('#dlg'),'restore warns about newer entries');await act('doRestore');await settle();ok('RESTORE' in await toast(),'restore needs typed confirmation')
    # second tab locks first
    g2=await c.new_page();await c.set_offline(False);await g2.goto(URL);await g2.click('text=Asha');await g2.fill('#f-0-pin','905173');await g2.click('[data-act=login]');await g2.wait_for_selector('.hero');await g.wait_for_timeout(500);ok(await g.locator('#f-0-pin').count()==1,'second window locks the first');await g2.close()
    # restore on a new device
    c2=await b.new_context(viewport=dict(width=390,height=844),locale='hi-IN');h=await c2.new_page();h.on('pageerror',lambda e:errs.append(str(e)));await h.goto(URL);await h.wait_for_selector('.gate');await h.screenshot(path=O+'hi-hello.png');await h.click('[data-act=restore]');await h.set_input_files('#bfile','/tmp/b.girvi');await h.fill('#f-1-pw','lakshmi-2026');await h.click('[data-act=readB]');await h.click('[data-act=doRestore]');await h.wait_for_selector('#f-0-pin');await h.fill('#f-0-pin','482915');await h.click('[data-act=login]');await h.wait_for_selector('.hero');await h.click('[data-act=nav][data-arg=girvis] >> visible=true');await h.click('[data-act=gfilter][data-arg=all]');ok('GP1001' in await h.inner_text('main'),'backup restores on another device with the same PIN')
    # hindi phone + every page overflow
    c3=await b.new_context(viewport=dict(width=360,height=780),locale='hi-IN',color_scheme='dark');h=await c3.new_page();h.on('pageerror',lambda e:errs.append(str(e)));await h.goto(URL);await h.click('[data-act=demo]');await h.wait_for_selector('.hero',timeout=30000);await h.wait_for_timeout(300);await h.screenshot(path=O+'hi-dash.png',full_page=True)
    async def nav(v):
      if v in('customers','girvis','payments','settings','dashboard'): await h.click(f'.tabs [data-arg={v}]')
      elif v=='bell': await h.click('.top [data-arg=bell]')
      else: await h.click('.tabs [data-arg=settings]');await h.click(f'main [data-arg={v}]')
    for v in('dashboard','customers','girvis','payments','reports','settings','bell','jewellery','releases','staff','learn','backup','activity'):
      await nav(v);await h.wait_for_timeout(80);w=await h.evaluate('document.documentElement.scrollWidth')
      if w>360: ok(False,f'{v} is {w}px wide')
      if v in('learn','settings'): await h.screenshot(path=O+f'hi-{v}.png')
    for a in('setShop','setPolicy','setRules','setReceipt','setLists','setMsgs','setLook','setSafe'):
      await nav('settings');await h.click(f'[data-act={a}]');await h.wait_for_timeout(60);await h.click('[data-act=saveSet]');await h.wait_for_timeout(250);ok(await h.locator('dialog[open]').count()==0,f'settings: {a} saves')
    await nav('girvis');await h.click('main .tick >> nth=2');await h.wait_for_timeout(100);await h.screenshot(path=O+'hi-girvi.png');await h.click('[data-act=receipt] >> nth=-1');await h.wait_for_timeout(500);await h.locator('#paper canvas').screenshot(path=O+'hi-rec.png');await h.click('[data-act=msg] >> visible=true >> nth=-1');await h.wait_for_timeout(150);ok('wa.me/919000' in (await h.get_attribute('#wago','href') or '') if await h.locator('#wago').count() else 'सहमत' in await h.inner_text('#dlg'),'WhatsApp message opens');await h.click('[data-act=close] >> nth=0');await h.click('[data-act=close] >> nth=0')
    # voice text to form
    await nav('dashboard');await h.click('[data-act=newGirvi] >> nth=0');await h.click('[data-act=voice]');await h.fill('#f-1-text','नाम सीता देवी, मोबाइल 9123456780, एक सोने की चेन 25 ग्राम 22 कैरेट, लोन एक लाख रुपये');await h.click('[data-act=parse]');await h.wait_for_timeout(150);await h.screenshot(path=O+'hi-voice.png');await h.click('[data-act=useVoice]');await h.wait_for_timeout(150);ok(await h.input_value('#f-0-nc-name')=='सीता देवी','voice fills the customer in the girvi form');ok(await h.input_value('#f-1-loan')=='100000' and await h.input_value('#f-1-gross')=='25','voice fills item form');await h.fill('#f-1-rates-Gold','11000');await h.click('[data-act=useValue]');await h.click('[data-act=saveItem]');await h.wait_for_timeout(200);ok('₹2,75,000' in await h.inner_text('main'),'metal rate value: 25 x 11000 = 2,75,000')
    ok(not errs,'no script errors '+str(errs[:3]));print(n,'checks');await b.close()
asyncio.run(main())
