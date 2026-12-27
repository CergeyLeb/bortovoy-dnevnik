let key,rows,url,seq=0
async function read(n){
 const res=await fetch(n+'.bin')
 if(!res.ok)throw Error()
 const a=new Uint8Array(await res.arrayBuffer())
 if(n==='book'){
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.value.trim()),'PBKDF2',false,['deriveKey'])
 key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:a.slice(0,16),iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt'])
 }
 return crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(16,28)},key,a.subarray(28))
}
login.onsubmit=async e=>{
 e.preventDefault();err.value='Открываем…'
 try{rows=JSON.parse(new TextDecoder().decode(await read('book')))}
 catch(x){err.value=x.name==='OperationError'?'Неверный пароль':'Ошибка загрузки. Повторите попытку';return}
 pw.value='';gate.hidden=true;reader.hidden=false;render()
}
function add(parent,tag,s=''){const el=document.createElement(tag);el.textContent=s;parent.append(el);return el}
const blob=(data,type)=>URL.createObjectURL(new Blob([data],{type}))
function render(){
 feed.replaceChildren();let last=''
 for(const r of rows){
 if(filter.value&&r.type!==filter.value||!(r.body+' '+r.date+' '+r.name).toLowerCase().includes(q.value.toLowerCase().trim()))continue
 const d=r.date.slice(0,10)
 if(last!==d){last=d;add(feed,'h3',new Date(d.split('.').reverse().join('-')+'T12:00').toLocaleDateString('ru',{dateStyle:'long'}))}
 const el=add(feed,'article');add(el,'time',r.date.slice(11));add(el,'strong',r.name)
 if(r.file){
 const btn=add(el,'button');btn.className=r.type;btn.ariaLabel='Открыть вложение'
 if(r.thumb){
 const img=add(btn,'img');img.alt='Просмотр';if(r.preview)img.src=r.preview
 else (r.pending??=read(r.thumb).then(b=>r.preview=blob(b,'image/jpeg'))).then(src=>img.src=src).catch(()=>r.pending=null)
 }
 if(r.type!=='jpg')add(btn,'span','▶ '+(r.type==='mp3'?'Голосовое · ':'')+r.duration)
 btn.onclick=()=>openMedia(r)
 }
 if(r.body)add(el,'p',r.body)
 }
 if(!feed.childElementCount)add(feed,'h3','Записей не найдено')
 scrollTo(0,0)
}
q.oninput=filter.onchange=render
viewer.onclose=()=>{seq++;screenBox.replaceChildren();if(url)URL.revokeObjectURL(url)}
async function openMedia(r){
 const id=++seq;screenBox.textContent='Загрузка…';viewer.showModal()
 try{
 const data=await read(r.file);if(id!==seq)return
 screenBox.replaceChildren()
 const [tag,type]={jpg:['img','image/jpeg'],mp4:['video','video/mp4'],mp3:['audio','audio/mpeg']}[r.type]
 const m=add(screenBox,tag);m.controls=true;m.playsInline=true;m.src=url=blob(data,type)
 if(tag!=='img')m.play().catch(()=>{})
 }catch{if(id===seq)screenBox.textContent='Не удалось загрузить файл'}
}
