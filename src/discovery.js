// El inicio se pinta con el último catálogo disponible y se actualiza en segundo plano.
const seed=/*SEED*/
const markets={ar:'Argentina',us:'Estados Unidos',mx:'México',es:'España',br:'Brasil',co:'Colombia',cl:'Chile',gb:'Reino Unido',fr:'Francia',it:'Italia',jp:'Japón',kr:'Corea del Sur',de:'Alemania',pe:'Perú',uy:'Uruguay',ca:'Canadá',au:'Australia',in:'India',za:'Sudáfrica'}
const genres=[
 ['Rock','genre-us-21','#bc3d55',2],
 ['Urbano','yt-urbano','#6c48c7','Upwv_9hJbAs'],
 ['Pop','genre-us-14','#c43e87',2],
 ['Electrónica','genre-us-7','#0c7c82',0],
 ['Cumbia','yt-cumbia','#c4682e','th6QSI8PU7s'],
 ['Rock nacional','yt-nacional','#85503f','AVEDgT_lG60'],
 ['Hip hop','genre-us-18','#874c80',2],
 ['Indie','genre-us-20','#3679a3',1],
 ['Latina','genre-ar-12','#b6533b',2],
 ['Cuarteto','yt-cuarteto','#704fab','l2gewZO3JOc'],
 ['Jazz','genre-us-11','#3c698f',0],
 ['R&B','genre-us-15','#b15567',3],
 ['Reggaetón','yt-reggaeton','#1c8070','Upwv_9hJbAs'],
 ['Brasil','top-br','#888536',2],
 ['Clásica','genre-us-5','#986a47','genre-us-11'],
 ['Dance','genre-us-17','#384eac','genre-us-7'],
 ['Metal','genre-us-1153','#75557b','genre-us-20'],
 ['K-pop','genre-us-51','#bc4b81','genre-us-14'],
 ['Country','genre-us-6','#a55b34','genre-us-21'],
 ['Reggae','genre-us-24','#437b44','genre-us-15'],
 ['Folk','genre-us-10','#98604f','genre-ar-12'],
 ['Blues','genre-us-2','#5367ae','genre-us-11']
]
const queryGenre={'yt-urbano':'trap argentino Duki YSY A Bad Bunny Bizarrap canciones oficiales','yt-cumbia':'cumbia argentina Ke Personajes Los Palmeras La Delio Valdez temas','yt-nacional':'rock nacional argentino canciones Soda Stereo Fito Páez Los Redondos','yt-cuarteto':'cuarteto argentino Q Lokura La Konga Luck Ra canciones','yt-reggaeton':'reggaeton clasicos Don Omar Daddy Yankee canciones'}
const memory=new Map(),pending=new Map(),queryCache=new Map(),requests=new Map()
const mixes=$('mix'),marketPicker=document.createElement('select')
let mixOn=false,filling=false,homeY=0,moreIndex=0,loadingFeed=false,refreshId=0,chartId=0,building=false
let feedOrder=[],viewLabel='',lastRecent='',topTracks=[],trendTracks=[]
const keyOf=t=>t.id
const musicKey=t=>normal(t.artist.split(/[,;&]/)[0])+' '+normal(t.title.split(/[([]/)[0])
const normal=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const shuffled=a=>{let b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
const element=(tag,css,txt)=>{let n=document.createElement(tag);if(css)n.className=css;if(txt!=null)n.textContent=txt;return n}
function remember(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
function cleanTrend(t){
 if(t.artist!=='YouTube')return t
 let text=t.title.replace(/\s*[([]\s*(video|oficial|official|visualizer|audio|letra|lyrics|hd\b).*$/i,'').trim()
 let parts=text.split(/\s+[-–—/]+\s+/)
 let artist=parts.shift()
 if(parts.length&&/^DJ TAO/i.test(parts[0]))return {...t,title:artist,artist:parts.join(' · ')}
 return {...t,title:parts.length?parts.join(' - ').replace(/^"|"$/g,''):text,artist:parts.length?artist:t.artist}
}
function cached(key){
 if(memory.has(key))return memory.get(key)
 let v=saved('chart_'+key)
 if(!v.items?.length)v=seed[key]
 if(!v)return null
 if(key.startsWith('trend-'))v.items=v.items.map(cleanTrend)
 memory.set(key,v);return v
}
// La búsqueda usa solo la API oficial de YouTube, con la clave que cada persona conecta en su perfil.
// La clave queda en esta PC y viaja únicamente a Google, en un encabezado.
const apiKey=()=>{const k=localStorage.ytKey||'';return /^[\w-]{30,60}$/.test(k)?k:''}
function searchProblem(e){
 const m=e&&e.message
 return m==='sin-clave'?'Para buscar y reproducir canciones, conectá tu clave de YouTube.':m==='403'?'Tu clave de YouTube se quedó sin cuota por hoy o fue rechazada. La cuota se renueva cada día.':'No se pudo cargar. Puede ser tu conexión o un cambio en el servicio.'
}
function keyButton(box,e){
 if(!e||(e.message!=='sin-clave'&&e.message!=='403'))return
 const b=element('button','connect',apiKey()?'Revisar clave':'Conectar clave');b.onclick=()=>editProfile(true);box.append(' ',b)
}
const plain=s=>new DOMParser().parseFromString(String(s||''),'text/html').documentElement.textContent
function isoClock(iso){
 const m=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso||'');if(!m)return ''
 const h=+m[1]||0,mi=+m[2]||0,s=String(+m[3]||0).padStart(2,'0')
 return h?h+':'+String(mi).padStart(2,'0')+':'+s:mi+':'+s
}
async function officialSearch(q,key){
 const base='https://www.googleapis.com/youtube/v3/',headers={'X-Goog-Api-Key':key}
 const r=await fetch(base+'search?part=snippet&type=video&maxResults=20&regionCode=AR&relevanceLanguage=es&q='+encodeURIComponent(q),{headers})
 if(!r.ok)throw Error(String(r.status))
 const found=((await r.json()).items||[]).filter(x=>x.id&&/^[\w-]{11}$/.test(x.id.videoId)),times={}
 try{
  const d=await fetch(base+'videos?part=contentDetails&id='+found.map(x=>x.id.videoId).join(','),{headers})
  if(d.ok)for(const v of (await d.json()).items||[])times[v.id]=isoClock(v.contentDetails&&v.contentDetails.duration)
 }catch{}
 return found.map(x=>({id:x.id.videoId,title:plain(x.snippet.title),artist:plain(x.snippet.channelTitle),time:times[x.id.videoId]||''}))
}
// Tendencias de música de YouTube en Argentina (la lista "más populares" de la categoría Música).
// Cuesta 1 unidad de la cuota diaria de 10.000; una búsqueda cuesta 100.
function ytTrack(v){
 const s=v.snippet||{},raw=plain(s.title),channel=plain(s.channelTitle).replace(/vevo$|\s*-\s*topic$/i,'').trim()
 let text=raw.replace(/\s*[([][^)\]]*(official|oficial|video|visuali[sz]er|audio|lyric|letra|hd|4k|mv)[^)\]]*[)\]]/gi,'').trim()
 let m=text.match(/^(.+?)\s+[-–—]\s+(.+)$/)
 return {id:v.id,title:m?m[2].trim():text,artist:m?m[1].trim():channel,time:isoClock(v.contentDetails&&v.contentDetails.duration)}
}
async function musicChart(key){
 const r=await fetch('https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&chart=mostPopular&videoCategoryId=10&regionCode=AR&maxResults=30',{headers:{'X-Goog-Api-Key':key}})
 if(!r.ok)throw Error(String(r.status))
 return ((await r.json()).items||[]).filter(v=>/^[\w-]{11}$/.test(v.id)).map(ytTrack).filter(t=>t.title)
}
function youtube(q){
 let k=q.trim().replace(/\s+/g,' ').toLowerCase(),hit=queryCache.get(k)
 if(hit&&Date.now()-hit.at<900000)return Promise.resolve(hit.data)
 if(requests.has(k))return requests.get(k)
 const key=apiKey()
 if(!key)return Promise.reject(Error('sin-clave'))
 const p=officialSearch(q,key).then(res=>{
 const data=res.filter(t=>t.title&&/^[\w-]{11}$/.test(t.id))
 if(queryCache.size>=60)queryCache.delete(queryCache.keys().next().value)
 if(data.length)queryCache.set(k,{data,at:Date.now()})
 return data
 }).finally(()=>requests.delete(k))
 requests.set(k,p);return p
}
async function feed(key){
 const prior=cached(key)
 // Las selecciones por género se buscan en YouTube y gastan cuota de la clave: se guardan una semana.
 if(prior&&Date.now()-prior.at<(queryGenre[key]?604800000:key==='ytchart-ar'?3600000:1800000))return prior
 if(pending.has(key))return pending.get(key)
 let req=(async()=>{
 try{
 let data
 if(key==='ytchart-ar'){
 const k=apiKey();if(!k)throw Error('sin-clave')
 data={items:await musicChart(k),date:new Date().toISOString()}
 }else if(queryGenre[key]){
 let found=await youtube(queryGenre[key])
 let tracks=found.filter(t=>t.time&&!t.time.match(/^\d+:\d+:/)&&parseInt(t.time)<12)
 if(key==='yt-nacional')tracks=home.slice(0,6).concat(tracks)
 data={items:[...new Map((tracks.length>=5?tracks:tracks.concat(found)).map(t=>[t.id,t])).values()]}
 }else{
 let r=await fetch('/feed/'+key);if(!r.ok)throw Error()
 data=await r.json()
 if(key.startsWith('trend-'))data.items=data.items.map(cleanTrend)
 }
 if(!data.items.length)throw Error()
 data.at=Date.now()
 memory.set(key,data)
 if(key==='trend-ar'||key==='top-ar'||key==='ytchart-ar'||queryGenre[key])remember('chart_'+key,data)
 return data
 }catch(e){if(prior)return prior;throw e}
 finally{pending.delete(key)}
 })()
 pending.set(key,req);return req
}
function source(key,v){
 if(key.startsWith('yt-'))return 'Selección de YouTube'
 if(key==='ytchart-ar'){const d=new Date(v.date);return 'YouTube · Música'+(isNaN(+d)?'':' · actualizado '+d.toLocaleString('es-AR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}
 const type=key.startsWith('trend-')?'Apple Music · Videos':key.startsWith('top-')?'Apple Music':'iTunes · '+markets[key.split('-')[1]]
 let d=String(v.date||'').includes('EST')||String(v.date||'').includes('EDT')?new Date(v.date.slice(0,10)+'T12:00:00'):new Date(v.date)
 return type+(isNaN(+d)?'':' · '+d.toLocaleDateString('es-AR',{day:'numeric',month:'short',year:d.getFullYear()===new Date().getFullYear()?undefined:'numeric'}))
}
paths.left='M15 5l-7 7 7 7';paths.right='M9 5l7 7-7 7'
function sectionTop(box,name,detail){
 let head=element('div','sectionTop'),copy=element('div'),tools=element('div','tools')
 copy.append(element('h2','',name));if(detail)copy.append(element('small','',detail))
 head.append(copy,tools);box.append(head);return tools
}
function arrows(rail,tools){
 function move(n){let width=rail.children[1]?.offsetLeft-rail.children[0]?.offsetLeft||rail.clientWidth
 rail.scrollBy({left:n*width*Math.max(1,Math.round(rail.clientWidth/width)),behavior:'smooth'})}
 const a=btn('left','Anterior',()=>move(-1),tools),b=btn('right','Ver más',()=>move(1),tools)
 function set(){a.disabled=rail.scrollLeft<3;b.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-3}
 rail.onscroll=set;rail._set=set;requestAnimationFrame(set)
}
window.addEventListener('resize',()=>{if(mode===0)document.querySelectorAll('.rail').forEach(r=>r._set?.())})
function clickAll(tools,fn){let b=element('button','moreAll','Ver todo');b.innerHTML+=icon('right');b.onclick=fn;tools.append(b)}
function startCollection(arr,i=0,auto=false){
 if(!arr.length)return
 setMix(auto);queue=arr.slice(i+1).concat(arr.slice(0,i));start(arr[i])
}
function openSet(name,items,desc,key){
 homeY=scrollY;view(6);input.value='';viewLabel=name
 $('heading').textContent=name;$('description').textContent=desc||'';rows=items.slice();render()
 if(key&&items===cached(key)?.items&&!cached(key)?.at){
 let id=token
 feed(key).then(v=>{if(id===token&&v.items.length>items.length){rows=v.items.slice();render()}}).catch(()=>{})
 }
}
// Evitar que las filas horizontales invisibles compitan con la primera pantalla.
const artObserver=new IntersectionObserver(changes=>{
 for(let e of changes)if(e.isIntersecting){
  let img=e.target;artObserver.unobserve(img)
  img.src=img.dataset.art;delete img.dataset.art
 }
},{rootMargin:'120px 0px'})
function picture(t,early=false){
 let img=element('img');img.alt='';img.decoding='async'
 if(!early)img.loading='lazy'
 if(t.kind){let x=element('span','tile',t.kind==='radio'?'◉':'♫');return x}
 if(early)img.src=thumb(t)
 else{img.dataset.art=thumb(t);artObserver.observe(img)}
 img.onerror=()=>{img.hidden=true}
 return img
}
function unwatch(box){box.querySelectorAll('img[data-art]').forEach(img=>artObserver.unobserve(img))}
function tile(t,i,arr,rank,hit=false){
 let b=element('button',hit?'hit':'card');b.dataset.track=t.id;b.title=t.title+' · '+t.artist;b.onclick=()=>startCollection(arr,i)
 let art=element('span','art'),text=element('span','info')
 let img=picture(t,rank&&!hit&&i<6)
 if(hit)b.append(element('span','',String(i+1).padStart(2,'0')),img)
 else{art.append(img);if(rank)art.append(element('strong','',i+1));b.append(art)}
 text.append(element('b','',title(t)),element('small','',t.artist));b.append(text)
 let p=element('em');p.innerHTML=icon('play')+'<span class=eq><i></i><i></i><i></i><i></i></span>'
 if(hit)b.append(p.firstElementChild);else art.append(p)
 if(t.id===current.id)b.classList.add('active')
 return decorateSlot(b,t)
}
function shelf(box,name,arr,desc='',key='',rank=false){
 const pos=box.querySelector('.rail')?.scrollLeft||0
 box.className='shelf';unwatch(box);box.replaceChildren()
 let tools=sectionTop(box,name,desc),rail=element('div','rail')
 clickAll(tools,()=>openSet(name,arr,desc,key))
 arr.slice(0,rank?15:10).forEach((t,i)=>rail.append(tile(t,i,arr,rank)))
 box.append(rail);arrows(rail,tools);if(pos)rail.scrollLeft=pos
}
function browseGenres(){
 const box=$('genres'),tools=sectionTop(box,'Explorá por género'),rail=element('div','rail')
 genres.forEach(([name,key,hue,index])=>{
  let b=element('button','genre');b.style.setProperty('--hue',hue)
  let t=typeof index==='string'?(seed[index]?.items[1]||{id:index}):seed[key].items[index]
  let img=picture(t,rail.childElementCount<5);img.setAttribute('aria-hidden','true')
  b.append(element('span','',name),img)
  b.onclick=async()=>{
    let n=++refreshId,at=token;b.setAttribute('aria-busy','true')
    let v=cached(key)
    try{if(!v)v=await feed(key)
      if(n!==refreshId||at!==token)return
      openSet(name,v.items,source(key,v),key)
    }catch{if(n===refreshId&&at===token)search(queryGenre[key]||name+' música éxitos')}
    finally{b.removeAttribute('aria-busy')}
  }
  rail.append(b)
 })
 box.append(rail);arrows(rail,tools)
}
function showTrending(v){
 trendTracks=v.items
 shelf($('trends'),'Tendencias en Argentina',v.items,source('trend-ar',v),'trend-ar',true)
}
// La fila de YouTube aparece solo con clave conectada; si falla, queda la última lista guardada.
function showYtTrends(v){
 const box=$('ytTrends')
 if(!v||!v.items?.length){box.hidden=true;return}
 box.hidden=false;shelf(box,'Tendencias de música en YouTube',v.items,source('ytchart-ar',v),'ytchart-ar',true)
}
function ytTrendsRefresh(force=false){
 if(!apiKey()){$('ytTrends').hidden=true;return}
 const v=cached('ytchart-ar');if(v&&$('ytTrends').hidden)showYtTrends(v)
 if(force){memory.delete('ytchart-ar');localStorage.removeItem('chart_ytchart-ar')}
 if(force||!v||Date.now()-(v.at||0)>3600000)feed('ytchart-ar').then(next=>{if(next!==v||force)showYtTrends(next)}).catch(()=>{})
}
function showRank(key,v){
 topTracks=v.items
 const box=$('ranking'),desc=source(key,v),name='Lo más escuchado'
 unwatch(box);box.replaceChildren()
 const tools=sectionTop(box,name,desc),hits=element('div','hits')
 marketPicker.value=key.slice(4);tools.append(marketPicker)
 clickAll(tools,()=>openSet(name+' · '+markets[key.slice(4)],v.items,desc,key))
 v.items.slice(0,8).forEach((t,i)=>hits.append(tile(t,i,v.items,true,true)));box.append(hits)
}
async function rankFor(code){
 let id=++chartId,key='top-'+code,v=cached(key)
 if(v&&v.items!==topTracks)showRank(key,v)
 let last=localStorage.market||'ar'
 $('ranking').setAttribute('aria-busy','true')
 try{let next=await feed(key);if(id!==chartId)return
 if(next!==v)showRank(key,next)
 localStorage.market=code
 }catch{if(id===chartId){marketPicker.value=last;note('No se pudo cargar. Puede ser tu conexión o un cambio en el servicio.')}}
 finally{if(id===chartId)$('ranking').removeAttribute('aria-busy')}
}
function repeatShelf(){
 let key=recent.slice(0,10).map(t=>t.id).join()
 if(lastRecent===key)return;lastRecent=key
 $('again').hidden=!recent.length
 if(recent.length)shelf($('again'),'Volvé a escuchar',recent.slice())
}
function newOrder(){
 const g=shuffled(genres.filter(x=>!x[1].startsWith('top-')).map(([name,key])=>[name,key]))
 const c=shuffled(Object.entries(markets).filter(([k])=>k!==marketPicker.value).map(([k,name])=>['Suena en '+name,'top-'+k]))
 const t=shuffled(['mx','br','us','es','co','cl','gb','jp'].map(k=>['Videos en tendencia · '+markets[k],'trend-'+k]))
 let result=[]
 while(g.length||c.length){if(g.length)result.push(g.pop());if(c.length)result.push(c.pop());if(t.length)result.push(t.pop())}
 return result
}
const seen=new Set()
async function more(){
 if(loadingFeed||mode!==0||document.body.classList.contains('mini'))return
 loadingFeed=true;let end=$('feedEnd');end.disabled=true;end.textContent='Buscando más música…'
 let done=false
 for(let i=0;i<3&&!done;i++){
 if(!feedOrder.length){feedOrder=newOrder();if(moreIndex++>0&&seen.size>1800)seen.clear()}
 let [label,key]=feedOrder.shift()
 try{
 let v=await feed(key)
 let items=shuffled(v.items).filter(t=>!seen.has(musicKey(t)))
 if(items.length<5)continue
 let box=element('div')
 shelf(box,label,items,source(key,v),key)
 items.slice(0,10).forEach(t=>seen.add(musicKey(t)))
 $('stream').append(box);done=true
 if($('stream').childElementCount>28){
  const first=$('stream').firstElementChild
  if(first.getBoundingClientRect().bottom<0){unwatch(first);first.remove()}
 }
 if(seen.size>3000)seen.clear()
 }catch{}
 }
 end.disabled=false;end.textContent=done?'Descubrir más':'Volver a intentar';loadingFeed=false
 if(done&&mode===0&&end.getBoundingClientRect().top<innerHeight+280)setTimeout(more,60)
}
function homeScreen(){
 if(!building){
 building=true
 browseGenres()
 marketPicker.setAttribute('aria-label','País del ranking')
 for(let [code,name] of Object.entries(markets))marketPicker.add(new Option(name,code))
 marketPicker.onchange=()=>rankFor(marketPicker.value)
 showTrending(cached('trend-ar'));showRank('top-ar',cached('top-ar'))
 feed('trend-ar').then(v=>{if(v.items!==trendTracks)showTrending(v)}).catch(()=>{})
 ytTrendsRefresh()
 rankFor(markets[localStorage.market]?localStorage.market:'ar')
 $('feedEnd').onclick=more
 new IntersectionObserver(x=>{if(x[0].isIntersecting)more()},{rootMargin:'280px'}).observe($('feedEnd'))
 performance.mark('homeReady')
 }else{
 document.querySelectorAll('.rail').forEach(r=>r._set?.())
 if(Date.now()-(cached('trend-ar').at||0)>1800000)feed('trend-ar').then(showTrending).catch(()=>{})
 if(Date.now()-(cached('top-'+marketPicker.value)?.at||0)>1800000)rankFor(marketPicker.value)
 ytTrendsRefresh()
 }
 repeatShelf();highlight()
}
function highlight(){
 document.querySelectorAll('[data-track]').forEach(b=>b.classList.toggle('active',b.dataset.track===current.id))
}
function setMix(on){
 mixOn=on;mixes.classList.toggle('on',on);mixes.setAttribute('aria-pressed',String(on))
 mixes.lastElementChild.textContent=on?'Mix activo':'Mix infinito'
}
function mixBatch(){
 const used=new Set([current,...queue,...recent.slice(0,30)].map(musicKey))
 const pool=shuffled([trendTracks,topTracks,home,...Object.keys(seed).filter(k=>k.startsWith('genre-')).map(k=>cached(k).items),...[...memory.values()].map(v=>v.items)])
 const out=[]
 for(const tracks of pool){
 const choice=shuffled(tracks).find(x=>!used.has(musicKey(x)))
 if(choice){out.push(choice);used.add(musicKey(choice))}
 if(out.length>=14)break
 }
 return out
}
mixes.onclick=()=>{
 if(mixOn){setMix(false);note('Se reproducirá lo que queda en la cola.');return}
 let batch=mixBatch()
 let first=shuffled(trendTracks).find(t=>t.id!==current.id)
 startCollection([first,...batch.filter(t=>t.id!==first.id)],0,true)
}
function extendMix(){
 if(!mixOn||filling||queue.length>3)return
 filling=true
 const genre=genres[Math.floor(Math.random()*genres.length)]
 feed(genre[1]).catch(()=>{}).finally(()=>{
 if(mixOn&&queue.length<=3){queue.push(...mixBatch());sync()}filling=false
 })
}
$('back').onclick=()=>{view(0);scrollTo(0,homeY)}
$('allPlay').onclick=()=>startCollection(rows)
$('allShuffle').onclick=()=>startCollection(shuffled(rows))
$('allShuffle').innerHTML=icon('shuffle')+'Mezclar'
$('allPlay').innerHTML=icon('play')+'Reproducir'

