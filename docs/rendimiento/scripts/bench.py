"""Prueba musical de Bruma para Windows. python bench.py ruta/Bruma.exe"""
import sys,os,time,csv,json,subprocess,itertools,datetime,statistics
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/'perflib'))
import psutil
from playwright.sync_api import sync_playwright
from time import perf_counter as now
urls={'Bruma':'http://localhost:38551/','Spotify':'https://open.spotify.com/','YouTube Music':'https://music.youtube.com/'}
queries=['Gustavo Cerati','Daft Punk','Queen','Dua Lipa','Soda Stereo','The Weeknd']
inputs=['#find input','input[data-testid=search-input]','ytmusic-search-box input']
covers=['#trends .art img','img[src*="i.scdn.co/image/"]','ytmusic-thumbnail-renderer img']
results=['#list .row b','a[href*="/track/"]','ytmusic-search-page a[href*="watch?v="],ytmusic-shelf-renderer a[href*="watch?v="]']
init=r"""sel => {
 window.measure={cover:null,lcp:null,long:0};
 new PerformanceObserver(ls=>{for(let e of ls.getEntries())measure.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
 new PerformanceObserver(ls=>{for(let e of ls.getEntries())measure.long+=Math.max(0,e.duration-50)}).observe({type:'longtask',buffered:true});
 function look(){
   for(let img of document.querySelectorAll(sel)){
    if(!img.complete || !img.naturalWidth)continue;
    let r=img.getBoundingClientRect();
    if(r.width>=96&&r.height>=96&&r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&img.checkVisibility({opacityProperty:true,visibilityProperty:true})){measure.cover=performance.now();return}
   }
   if(performance.now()<6500)setTimeout(look,50)
 }
 requestAnimationFrame(look);
}"""
read="""()=>({...measure,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime||null,dom:performance.getEntriesByType('navigation')[0]?.domInteractive,at:performance.now()})"""
visible="""spec=>{
 if(spec.i>0&&!location.pathname.includes('search'))return false;
 for(let n of document.querySelectorAll(spec.selector)){
  const r=n.getBoundingClientRect();
  if(n.innerText.trim() && r.width>0 && r.top>0 && r.top<innerHeight && n.checkVisibility({opacityProperty:true,visibilityProperty:true}))return n.innerText.trim().slice(0,100)
 }
 return false
}"""
def snap(roots):
 data={}
 for root in roots:
  try:allp=[root]+root.children(recursive=True)
  except psutil.Error:continue
  for p in allp:
   try:
    with p.oneshot():
     c=p.cpu_times()
     data[p.pid]=(c.user+c.system,p.memory_info().private/1048576)
   except psutil.Error:pass
 return data
def mem(data):return round(sum(m for c,m in data.values()),1)
def cpu(s,e):return round(sum(max(0,c-s.get(pid,(0,))[0]) for pid,(c,m) in e.items()),3)
def take(t,ts,n):
 t.wait_for_timeout(max(0,(ts+n-now())*1000))
 return {k:round(v,1) if v is not None else None for k,v in t.evaluate(read).items()}
def run(playwright,i,trial,exe):
 app=list(urls)[i]
 row=dict(app=app,round=trial+1,query=queries[trial],date=datetime.datetime.now().astimezone().isoformat(timespec='seconds'))
 proc=None;b=None
 try:
  if i==0:
   proc=subprocess.Popen([exe,'--test'],creationflags=subprocess.CREATE_NO_WINDOW)
  b=playwright.chromium.launch(channel="chrome",headless=False,args=["--window-position=-4000,0","--mute-audio"])
  row['chrome']=b.version
  ctx=b.new_context(locale='es-AR',viewport={'width':1366,'height':768})
  t=ctx.new_page();t.set_default_timeout(6500)
  t.add_init_script('('+init+')('+json.dumps(covers[i])+')')
  if proc and proc.poll()!=None:raise ValueError('Bruma de prueba ya en uso')
  chrome=[]
  for node in psutil.Process().children():
   try:
    if node.name().lower()=='node.exe':
     for child in node.children():
      if child.name().lower()=='chrome.exe':chrome.append(child)
   except psutil.Error:continue
  if len(chrome)!=1:raise ValueError('Chrome no identificado')
  roots=chrome+([psutil.Process(proc.pid)] if proc else [])
  t.wait_for_timeout(400)
  pre=snap(roots)
  ts=now();t.goto(urls[app],wait_until='commit')
  row.update(take(t,ts,6))
  post=snap(roots);row.update(mib=mem(post),cpu=cpu(pre,post),blank=mem(pre))
  row['title']=t.title()[:60]
  ts=now();t.reload(wait_until='commit')
  row.update({'warm_'+k:v for k,v in take(t,ts,4).items()})
  row['warm_mib']=mem(snap(roots))
  field=t.locator(inputs[i]).first
  field.focus(timeout=3000)
  ts=now()
  field.fill(queries[trial],timeout=2000);field.press('Enter',timeout=2000)
  item=t.wait_for_function(visible,arg={'i':i,'selector':results[i]},timeout=6500,polling=30)
  row['search']=round((now()-ts)*1000,1)
  row['track']=item.json_value()
 except Exception as e:
  row['error']=str(e).splitlines()[0][:160]
 finally:
  if b:b.close()
  if proc and proc.poll() is None:proc.terminate();proc.wait(timeout=3)
 return row
if __name__=='__main__':
 exe=str(Path(sys.argv[1]).resolve()) if len(sys.argv)>1 else str((Path(__file__).resolve().parent.parent/'Bruma3'/'Bruma.exe').resolve())
 dest=Path(sys.argv[2] if len(sys.argv)>2 else "mediciones.jsonl")
 orders=[(0,1,2),(1,2,0),(2,0,1),(0,2,1),(2,1,0),(1,0,2)]
 with sync_playwright() as p:
  for trial,seq in enumerate(orders):
   for i in seq:
    row=run(p,i,trial,exe)
    with dest.open('a',encoding='utf8') as f:f.write(json.dumps(row,ensure_ascii=False)+'\n')
    print(*(row.get(k) for k in ['app','round','cover','fcp','mib','cpu','warm_cover','search','track','error']),flush=True)

