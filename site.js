const root=new URL('.',document.currentScript.src)
const local=url=>new URL(url,root).href
const copy=document.querySelector('[data-copy]')
if(copy)copy.onclick=async()=>{
 const url='https://cuber-dest.github.io/CuberDest-Project/tag/'+copy.dataset.copy+'/'
 try{
  await navigator.clipboard.writeText(url)
  const label=copy.textContent
  copy.textContent='已复制'
  setTimeout(()=>copy.textContent=label,1400)
 }catch{prompt('复制 Preview 链接',url)}
}
const themeButton=document.querySelector('.theme')
const systemTheme=matchMedia('(prefers-color-scheme: dark)')
function setTheme(value){
 const dark=value==='dark'
 document.documentElement.dataset.theme=value
 themeButton.setAttribute('aria-pressed',String(dark))
 themeButton.title=dark?'切换到日间模式':'切换到夜间模式'
}
setTheme(document.documentElement.dataset.theme)
themeButton.onclick=()=>{
 scheme=document.documentElement.dataset.theme==='dark'?'light':'dark'
 setTheme(scheme)
 try{localStorage.setItem('lecture-theme',scheme)}catch{}
}
systemTheme.onchange=e=>{if(!scheme)setTheme(e.matches?'dark':'light')}
window.addEventListener('pageshow',()=>{
 try{scheme=localStorage.getItem('lecture-theme')}catch{}
 setTheme(scheme||(systemTheme.matches?'dark':'light'))
})
const dialog=document.querySelector('dialog'), input=document.querySelector('#query'), results=document.querySelector('#results')
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'')
const [volume,branch,kind]=['volume','branch','kind'].map(id=>document.getElementById(id))
let pool,loading
const atlasTitles=new Map()
function bookNumber(row){
 if(row[3]!=='节'&&row[3]!=='证明'&&!/^m-[a-f0-9]{32} [A-Z0-9]{4}( |$)/.test(row[7]))return ''
 return row[4].normalize('NFKC').match(/^\D*?(\d+(?:\.\d+)+)(?=\s|$)/)?.[1]||''
}
function choices(el,values){
 const old=el.value
 el.length=1
 for(const v of new Set(values))el.add(new Option(v,v))
 if(values.includes(old))el.value=old
}
function branches(){choices(branch,pool.filter(x=>x[1]&&(!volume.value||x[1]===volume.value)).map(x=>x[2]))}
function loadIndex(){
 if(loading)return loading
 loading=new Promise((ok,fail)=>{
  const script=document.createElement('script')
  script.src=local('search.js');script.onerror=fail
  script.onload=()=>{
   pool=window.library.map(row=>[...row,norm(row.slice(2).join(' ')),norm(row[4]),norm(row[7]),bookNumber(row)])
   for(const row of pool)if(row[2]==='Atlas')atlasTitles.set(row[10],(atlasTitles.get(row[10])||0)+1)
   branches();choices(kind,pool.map(x=>x[3]));ok()
  }
  document.head.append(script)
 })
 return loading
}
function search(){
 if(!pool)return
 const q=norm(input.value),filters=[volume.value,branch.value,kind.value]
 results.replaceChildren();results.scrollTop=0
 if(!q&&!filters.some(Boolean)){results.textContent='试试 Vitali、完备性、7.4.10 或 ra-vitali';return}
 const hits=pool.filter(x=>filters.every((v,i)=>!v||x[i+1]===v)&&x[9].includes(q))
 const exact=x=>/^[a-z0-9]{4}$/.test(q)&&/^m-[a-f0-9]{32} [A-Z0-9]{4}( |$)/.test(x[7])&&x[7].split(' ')[1].toLowerCase()===q
 const numeric=/^\d+(?:\.\d+)+$/.test(q)
 const numberRank=x=>x[12]===q?(x[3]==='证明'?10:11):x[12].startsWith(q+'.')?9:0
 const score=x=>exact(x)?12:(numeric&&numberRank(x))||(x[2]==='Atlas'&&x[10]===q?7:x[2]==='Atlas'&&x[7].split(' · ').some(alias=>norm(alias)===q)?6:q&&x[11].includes(q)?4:x[10]===q?3:x[10].includes(q)?2:norm(x[5]).includes(q)?1:0)
 if(q)hits.sort((a,b)=>score(b)-score(a))
 const note=document.createElement('p');note.textContent=hits.length+' 条结果';results.append(note)
 let cursor=0
 function more(){
  const page=hits.slice(cursor,cursor+40);cursor+=page.length
  for(const row of page){
   const [url,vid,area,type,title,text,sec]=row
   const a=document.createElement('a'),p=document.createElement('p')
   const start=Math.max(0,norm(text).indexOf(q)-32)
   const path=exact(row)?'tag/'+q.toUpperCase()+'/':url
   a.setAttribute('href',location.pathname.includes('/tag/')?local(path):path)
   const place=area==='Atlas'&&atlasTitles.get(row[10])>1?area+' / '+type:area
   a.textContent=(exact(row)?q.toUpperCase()+' · ':'')+title+'　·　'+place+(sec&&sec!==title?' / '+sec:'')
   p.textContent=(start?'…':'')+text.slice(start,start+104)+(text.length>start+104?'…':'')
   a.append(p);a.onclick=()=>{dialog.close();setTimeout(reveal,0)};results.append(a)
  }
  if(cursor<hits.length){
   const btn=document.createElement('button');btn.textContent='加载更多'
   btn.onclick=()=>{btn.remove();more()};results.append(btn)
  }
 }
 more()
}
volume.onchange=()=>{if(pool){branches();search()}}
branch.onchange=kind.onchange=search
function openSearch(){
 dialog.showModal();input.focus();input.select()
 results.textContent='正在加载索引…'
 loadIndex().then(search).catch(()=>{loading=null;results.textContent='索引加载失败，请重新打开搜索'})
}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=openSearch)
document.querySelector('[data-close]').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!dialog.open){e.preventDefault();openSearch()}
 if(e.key==='Enter'&&document.activeElement===input)results.querySelector('a')?.click()
})
input.oninput=search
document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{
 document.querySelectorAll('[data-kind]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
 document.querySelectorAll('[data-type]').forEach(x=>x.hidden=!!b.dataset.kind&&x.dataset.type!==b.dataset.kind)
})
function reveal(){
 const el=document.getElementById(location.hash.slice(1))
 if(el){const d=el.closest('details');if(d&&!d.open)d.open=true;el.scrollIntoView()}
}
window.addEventListener('hashchange',reveal)
window.addEventListener('load',reveal)


// Measure only expressions that already fill almost the entire line.
// Small glyph overhangs are normal and must not produce scrollbars.
function fitInline(){
 const spans=[...document.querySelectorAll('.prose .inline')]
 for(const x of spans)if(x.style.fontSize||x.classList.contains('wide')){
  x.style.fontSize='';x.classList.remove('wide')
 }
 const long=spans.filter(x=>x.clientWidth>100&&x.scrollWidth>x.clientWidth+5)
 const scales=long.map(x=>Math.max(.9,(x.clientWidth-2)/x.scrollWidth))
 long.forEach((x,i)=>x.style.fontSize=scales[i]+'em')
 const overflow=long.filter(x=>x.scrollWidth>x.clientWidth+5)
 for(const x of overflow)x.classList.add('wide')
}
let fitTimer
if(document.querySelector('.prose')){
 document.fonts.ready.then(fitInline)
 window.addEventListener('resize',()=>{clearTimeout(fitTimer);fitTimer=setTimeout(fitInline,120)})
}
