"use strict";
/* Sao lưu / khôi phục và chuyển đổi file. Dùng chung các hàm trong index.html. */
(function(){
const style=document.createElement('style');
style.textContent=`
#cvtModal .card{min-height:64px}
#cvList .rec button,#cvOut .rec button{min-width:44px}
.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px;margin-top:8px}
.pgrid button{flex-direction:column;gap:2px;padding:4px;font-size:12px;border:2px solid var(--line);opacity:.45}
.pgrid button.on{border-color:var(--ac);opacity:1}
.pgrid canvas{width:100%;height:auto;background:#fff;border-radius:4px}
#cvtModal .line{margin-top:10px}
#bkPw,#bkPw2,#pwIn{width:100%;font:inherit;font-size:16px;color:var(--tx);background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:10px;margin-top:8px}`;
document.head.appendChild(style);

document.body.insertAdjacentHTML('beforeend',`
<div id="bkModal" class="modal hide"><div class="panel">
  <h3>⬇ Sao lưu lịch sử</h3>
  <div class="hint" id="bkInfo"></div>
  <input type="password" id="bkPw" placeholder="Mật khẩu (từ 6 ký tự)" aria-label="Mật khẩu" autocomplete="new-password">
  <input type="password" id="bkPw2" placeholder="Nhập lại mật khẩu" aria-label="Nhập lại mật khẩu" autocomplete="new-password">
  <div class="hint" id="bkMatch"></div>
  <label class="ck" style="justify-content:center;min-height:36px"><input type="checkbox" id="bkShow"> Hiện mật khẩu</label>
  <div class="hint">Quên mật khẩu là <b>không khôi phục được</b>. Bỏ trống thì file không được khoá, ai có file cũng lấy được ảnh gốc chưa che.</div>
  <div class="big"><button class="pri" id="bkMake" disabled>Tạo file sao lưu</button><button class="pri hide" id="bkSave">⬇ Lưu file sao lưu</button><button id="bkShare" class="hide">↗ Cất vào Tệp, Drive…</button><button id="bkClose">Đóng</button></div>
</div></div>
<div id="pwModal" class="modal hide"><div class="panel">
  <h3>🔒 File sao lưu có mật khẩu</h3>
  <input type="password" id="pwIn" placeholder="Mật khẩu" aria-label="Mật khẩu" autocomplete="current-password">
  <label class="ck" style="justify-content:center;min-height:36px"><input type="checkbox" id="pwShow"> Hiện mật khẩu</label>
  <div class="hint" id="pwErr"></div>
  <div class="big"><button class="pri" id="pwOk">Khôi phục</button><button id="pwNo">Đóng</button></div>
</div></div>
<div id="srcModal" class="modal hide"><div class="panel">
  <h3>🔤 Lấy chữ từ đâu?</h3>
  <div class="big">
    <button class="card" id="srcImg"><span class="ic">🖼</span><span><b>Ảnh</b><small>Chụp mới hoặc chọn từ thư viện</small></span></button>
    <button class="card" id="srcPdf"><span class="ic">📄</span><span><b>File PDF</b><small>PDF có chữ đọc ngay, PDF scan thì nhận dạng</small></span></button>
  </div>
  <label class="ck" style="margin-top:10px"><input type="checkbox" id="srcForce"> PDF ra chữ lỗi? Bật để đọc bằng nhận dạng ảnh</label>
  <div class="big"><button id="srcNo">Đóng</button></div>
</div></div>
<div id="cvtModal" class="modal hide"><div class="panel">
  <h3 id="cvTitle">🔁 Chuyển đổi file</h3>
  <div id="cvMenu" class="big">
    <button class="card" data-task="merge"><span class="ic">🧩</span><span><b>Gộp thành 1 PDF</b><small>Nhiều PDF và ảnh, sắp thứ tự được</small></span></button>
    <button class="card" data-task="split"><span class="ic">✂️</span><span><b>Tách, lấy, bỏ trang PDF</b><small>Chọn trang muốn giữ</small></span></button>
    <button class="card" data-task="toimg"><span class="ic">🖼</span><span><b>PDF → ảnh JPG, PNG</b><small>Hoặc mở PDF trong trình sửa để che, ký</small></span></button>
    <button class="card" data-task="img"><span class="ic">🔄</span><span><b>Đổi định dạng ảnh</b><small>JPG, PNG, WEBP, thu nhỏ</small></span></button>
  </div>
  <div id="cvWork" class="hide">
    <div class="hint" id="cvHint"></div>
    <div class="big"><button id="cvAdd">＋ Chọn file</button></div>
    <div id="cvList"></div>
    <div id="cvPageBar" class="line hide"><button id="cvAll">Chọn hết</button><button id="cvNone">Bỏ chọn</button></div>
    <div id="cvPages" class="pgrid"></div>
    <div id="cvOpts" class="opts"></div>
    <div class="big"><button class="pri" id="cvRun" disabled></button></div>
    <div class="hint" id="cvStatus"></div>
    <div id="cvOut"></div>
  </div>
  <div class="line"><button id="cvBack" class="hide">‹ Việc khác</button><button id="cvClose">Đóng</button></div>
</div></div>
<input type="file" id="cvIn" class="hide">
<input type="file" id="bkIn" class="hide">
<input type="file" id="pdfTextIn" accept="application/pdf,.pdf" class="hide">`);

/* ================= sao lưu / khôi phục ================= */
const MAGIC='QABK1\n',LOCKED='QABK2\n',ROUNDS=600000;
let backup=null,made=null,waiting=null;

/* khoá file bằng AES-256-GCM, khoá suy ra từ mật khẩu (PBKDF2) */
async function keyFrom(pw,salt){
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.normalize('NFC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ROUNDS,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function lock(blob,pw){
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyFrom(pw,salt),await blob.arrayBuffer());
  return new Blob([LOCKED,salt,iv,data],{type:'application/octet-stream'});
}
async function unlock(buf,pw){
  if(!pw)throw new Error('need-password');
  const salt=new Uint8Array(buf,6,16),iv=new Uint8Array(buf,22,12);
  try{return await crypto.subtle.decrypt({name:'AES-GCM',iv},await keyFrom(pw,salt),new Uint8Array(buf,34))}
  catch(e){throw new Error('bad-password')}
}

async function makeBackup(){
  await chain;
  const docs=await hist('readonly',s=>s.getAll()),blobs=[];
  const head={app:'quetanh',v:1,time:Date.now(),sigs,prefs:{view:view_,theme:pref('qa_theme','system')},
    docs:docs.map(d=>({...d,pages:d.pages.map(p=>{const{buf,...rest}=p;blobs.push(buf);return{...rest,len:buf.byteLength}})}))};
  const json=new TextEncoder().encode(JSON.stringify(head)),len=new Uint8Array(4);
  new DataView(len.buffer).setUint32(0,json.length,true);
  return{blob:new Blob([MAGIC,len,json,...blobs],{type:'application/octet-stream'}),docs:docs.length,sigs:sigs.length};
}

const isData=u=>typeof u==='string'&&u.startsWith('data:image/');
const num=v=>typeof v==='number'&&isFinite(v);
async function readBackup(file,pw){
  let buf=await file.arrayBuffer();
  if(buf.byteLength>34&&new TextDecoder().decode(buf.slice(0,6))===LOCKED)buf=await unlock(buf,pw);
  if(buf.byteLength<10||new TextDecoder().decode(buf.slice(0,6))!==MAGIC)throw new Error('not-backup');
  const n=new DataView(buf).getUint32(6,true),head=JSON.parse(new TextDecoder().decode(buf.slice(10,10+n)));
  if(head.app!=='quetanh'||!Array.isArray(head.docs))throw new Error('not-backup');
  let off=10+n;
  const docs=head.docs.map(d=>{
    if(!num(d.id)||!num(d.time)||!isData(d.thumb)||!Array.isArray(d.pages)||!d.pages.length)throw new Error('broken');
    const list=d.pages.map(p=>{
      const{len,...rest}=p;
      if(!num(len)||off+len>buf.byteLength||!Array.isArray(rest.quad)||rest.quad.length!==4)throw new Error('broken');
      rest.buf=buf.slice(off,off+len);off+=len;
      rest.stamps=(rest.stamps||[]).filter(s=>isData(s.img));
      return rest;
    });
    return{id:d.id,time:d.time,name:String(d.name||''),thumb:d.thumb,pages:list,...(typeof d.text==='string'?{text:d.text,textAll:!!d.textAll}:{})};
  });
  return{docs,sigs:(head.sigs||[]).filter(isData)};
}

/* gộp vào lịch sử đang có: không xoá gì, bản trùng thì giữ bản mới hơn */
async function restore(file,pw){
  const data=await readBackup(file,pw);
  await chain;
  let added=0,same=0;
  for(const d of data.docs){
    const old=await hist('readonly',s=>s.get(d.id));
    if(old&&old.time>=d.time){same++;continue}
    await hist('readwrite',s=>s.put(d));added++;
  }
  sigs=[...new Set([...sigs,...data.sigs])].slice(0,8);saveSigs();
  if(!histFail){clearTimeout(saveT);pages.length=0;cur=-1;docId=null;lastSig='';renderThumbs();setMode('crop')}
  await renderHist();
  return{added,same};
}

const dropMade=()=>{made=null;show('#bkSave',false);show('#bkShare',false);show('#bkMake')};
const matchNote=()=>{const a=$('#bkPw').value,b=$('#bkPw2').value;$('#bkMatch').textContent=!a&&!b?'':a.length<6?'Mật khẩu cần từ 6 ký tự':!b?'Nhập lại để kiểm tra':a===b?'✓ Hai ô khớp nhau':'✗ Hai ô chưa giống nhau'};
$('#bkPw').oninput=$('#bkPw2').oninput=()=>{dropMade();matchNote()};
$('#bkShow').onchange=e=>{$('#bkPw').type=$('#bkPw2').type=e.target.checked?'text':'password'};
$('#bBackup').onclick=async()=>{
  show('#setModal',false);show('#bkModal');backup=null;dropMade();$('#bkPw').value=$('#bkPw2').value='';$('#bkPw').type=$('#bkPw2').type='password';$('#bkShow').checked=false;matchNote();$('#bkMake').disabled=true;$('#bkInfo').textContent='Đang gom dữ liệu…';
  try{
    backup=await makeBackup();
    $('#bkInfo').textContent=backup.docs+' bản quét, '+backup.sigs+' chữ ký ('+sizeTxt(backup.blob.size)+')';
    $('#bkMake').disabled=false;
  }catch(e){$('#bkInfo').textContent='Không đọc được lịch sử trên máy này.'}
};
$('#bkMake').onclick=async()=>{
  const pw=$('#bkPw').value;
  if(pw!==$('#bkPw2').value){toast('Hai ô mật khẩu chưa giống nhau');return}
  if(pw&&pw.length<6){toast('Mật khẩu cần từ 6 ký tự');return}
  busy(true);await tick();
  try{
    const blob=pw?await lock(backup.blob,pw):backup.blob,name='quetanh-saoluu-'+stamp_().slice(5,13)+(pw?'-khoa':'')+'.qabk';
    made={blob,name,file:new File([blob],name,{type:'application/octet-stream'})};
    show('#bkMake',false);show('#bkSave');
    let ok=false;try{ok=!!navigator.canShare&&navigator.canShare({files:[made.file]})}catch(e){}
    show('#bkShare',ok);toast(pw?'Đã tạo file có mật khẩu':'Đã tạo file, không có mật khẩu');
  }catch(e){toast('Không tạo được file trên máy này')}
  busy(false);
};
$('#bkSave').onclick=async()=>{if(made&&await saveFile(made.blob,made.name))toast('Đã lưu '+made.name)};
$('#bkShare').onclick=async()=>{try{await navigator.share({files:[made.file]})}catch(e){if(e.name!=='AbortError')toast('Không gửi được, hãy bấm Lưu file sao lưu')}};
$('#bkClose').onclick=()=>{backup=made=null;$('#bkPw').value=$('#bkPw2').value='';show('#bkModal',false)};
$('#bRestore').onclick=()=>$('#bkIn').click();
async function doRestore(f,pw){
  busy(true);await tick();
  try{
    const r=await restore(f,pw);waiting=null;$('#pwIn').value='';show('#pwModal',false);
    toast('Đã khôi phục '+r.added+' bản'+(r.same?', '+r.same+' bản đã có sẵn':''));
  }catch(err){
    if(err.message==='need-password'){waiting=f;$('#pwIn').value='';$('#pwIn').type='password';$('#pwShow').checked=false;$('#pwErr').textContent='';show('#pwModal')}
    else if(err.message==='bad-password')$('#pwErr').textContent='Sai mật khẩu (hoặc file bị hỏng). Thử lại nhé.';
    else{show('#pwModal',false);toast(err.message==='not-backup'?'Đây không phải file sao lưu của QuétẢnh':'File sao lưu bị hỏng hoặc máy hết chỗ')}
  }
  busy(false);
}
$('#bkIn').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;show('#setModal',false);doRestore(f)});
$('#pwOk').onclick=()=>{if(waiting&&$('#pwIn').value)doRestore(waiting,$('#pwIn').value)};
$('#pwIn').addEventListener('keydown',e=>{if(e.key==='Enter')$('#pwOk').click()});
$('#pwShow').onchange=e=>{$('#pwIn').type=e.target.checked?'text':'password'};
$('#pwNo').onclick=()=>{waiting=null;$('#pwIn').value='';show('#pwModal',false)};

/* ================= chuyển đổi file ================= */
const PDFJS='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
const PDFLIB='https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
let pdfjsP=null,pdflibP=null;
const getPdfjs=()=>pdfjsP||(pdfjsP=import(PDFJS+'legacy/build/pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc=PDFJS+'legacy/build/pdf.worker.min.mjs';return m}).catch(e=>{pdfjsP=null;throw new Error('load')}));
const getPdflib=()=>pdflibP||(pdflibP=loadScript(PDFLIB).then(()=>window.PDFLib).catch(e=>{pdflibP=null;throw e}));

const canWebp=document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');
const opt=(label,id,list)=>`<label class="ck">${label} <select id="${id}">${list.map(([v,t,s])=>`<option value="${v}"${s?' selected':''}>${t}</option>`).join('')}</select></label>`;
const TASKS={
  merge:{title:'🧩 Gộp thành 1 PDF',hint:'Chọn nhiều PDF, ảnh. Dùng ▲ để đổi thứ tự.',accept:'application/pdf,.pdf,image/*',multi:true,run:'Gộp thành PDF',
    opts:()=>opt('Khổ trang cho ảnh','cvPage',[['a4','A4',1],['fit','Theo ảnh']])},
  split:{title:'✂️ Tách, lấy, bỏ trang',hint:'Trang sáng là trang được lấy. Muốn bỏ trang nào thì bấm tắt trang đó.',accept:'application/pdf,.pdf',run:'Tạo PDF',
    opts:()=>opt('Kết quả','cvMode',[['one','1 file gồm các trang đã chọn',1],['each','Mỗi trang 1 file']])},
  toimg:{title:'🖼 PDF → ảnh',hint:'Chọn trang cần đổi.',accept:'application/pdf,.pdf',run:'Đổi sang ảnh',
    opts:()=>opt('Định dạng','cvFmt',[['jpeg','JPG',1],['png','PNG']])+opt('Độ nét','cvDpi',[['100','Nhẹ'],['150','Vừa',1],['220','Nét']])},
  img:{title:'🔄 Đổi định dạng ảnh',hint:'Chọn một hay nhiều ảnh.',accept:'image/*',multi:true,run:'Đổi định dạng',
    opts:()=>opt('Sang','cvFmt',[['jpeg','JPG',1],['png','PNG'],...(canWebp?[['webp','WEBP']]:[])])+opt('Cỡ ảnh','cvMax',[['0','Giữ nguyên',1],['2000','Cạnh dài 2000'],['1200','Cạnh dài 1200']])+opt('Chất lượng','cvQ',[['.8','Nhẹ'],['.92','Vừa',1],['.98','Nét']])}
};
const cv={task:null,files:[],doc:null,sel:new Set(),out:[],job:0};
const isPdf=f=>f.type==='application/pdf'||/\.pdf$/i.test(f.name);
const baseName=n=>n.replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|]+/g,'-').slice(0,60)||'file';
const status=t=>{$('#cvStatus').textContent=t};

function errText(e){
  if(e&&e.message==='load')return 'Cần có mạng ở lần dùng đầu để tải bộ xử lý PDF.';
  if(e&&(e.name==='PasswordException'||/encrypt/i.test(e.name+' '+e.message)))return 'PDF này có mật khẩu hoặc bị khoá chỉnh sửa, chưa xử lý được.';
  return 'Không xử lý được file này (hỏng, không đúng định dạng, hoặc quá lớn so với máy).';
}
function clearOut(){cv.out=[];$('#cvOut').textContent='';status('')}
function reset(){
  cv.job++;cv.files=[];cv.sel.clear();if(cv.doc){cv.doc.loadingTask.destroy();cv.doc=null}
  $('#cvList').textContent='';$('#cvPages').textContent='';show('#cvPageBar',false);clearOut();ready_();
}
function openTask(name){
  cv.task=name;const t=TASKS[name];reset();
  $('#cvTitle').textContent=t.title;$('#cvHint').textContent=t.hint;$('#cvOpts').innerHTML=t.opts();$('#cvRun').textContent=t.run;
  const inp=$('#cvIn');inp.accept=t.accept;inp.multiple=!!t.multi;
  show('#cvMenu',false);show('#cvWork');show('#cvBack');
}
function menu(){reset();cv.task=null;$('#cvTitle').textContent='🔁 Chuyển đổi file';show('#cvMenu');show('#cvWork',false);show('#cvBack',false)}
function ready_(){
  const usePages=cv.task==='split'||cv.task==='toimg';
  $('#cvRun').disabled=usePages?!cv.sel.size:!cv.files.length;
}
function drawList(){
  const box=$('#cvList');box.textContent='';
  cv.files.forEach((f,i)=>{
    const d=document.createElement('div');d.className='rec';
    const s=document.createElement('span');s.textContent=(i+1)+'. '+f.name;const sm=document.createElement('small');sm.textContent=sizeTxt(f.size);s.appendChild(sm);d.appendChild(s);
    const btn=(t,label,fn)=>{const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-label',label);b.onclick=fn;d.appendChild(b)};
    if(i&&cv.task==='merge')btn('▲','Đưa lên trước',()=>{[cv.files[i-1],cv.files[i]]=[cv.files[i],cv.files[i-1]];clearOut();drawList()});
    btn('✕','Bỏ file này',()=>{cv.files.splice(i,1);clearOut();drawList();ready_()});
    box.appendChild(d);
  });
}

async function openPdf(file){
  const lib=await getPdfjs();
  return lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,cMapUrl:PDFJS+'cmaps/',cMapPacked:true,standardFontDataUrl:PDFJS+'standard_fonts/'}).promise;
}
async function renderPage(doc,n,scaleFor){
  const pg=await doc.getPage(n),base=pg.getViewport({scale:1});
  const vp=pg.getViewport({scale:scaleFor(base)}),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(vp.width));c.height=Math.max(1,Math.round(vp.height));
  await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
  return{c,base};
}
async function showPages(file){
  const job=cv.job;status('Đang mở PDF…');
  const doc=await openPdf(file);
  if(job!==cv.job){doc.loadingTask.destroy();return}
  cv.doc=doc;const box=$('#cvPages'),cells=[];
  for(let n=1;n<=doc.numPages;n++){
    const b=document.createElement('button');b.className='on';b.setAttribute('aria-pressed','true');b.innerHTML='<span>Trang '+n+'</span>';
    b.onclick=()=>{const on=!cv.sel.has(n);on?cv.sel.add(n):cv.sel.delete(n);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);clearOut();ready_()};
    cv.sel.add(n);box.appendChild(b);cells.push(b);
  }
  show('#cvPageBar',doc.numPages>1);status(doc.numPages+' trang');ready_();
  for(let n=1;n<=Math.min(doc.numPages,80);n++){
    const{c}=await renderPage(doc,n,v=>160/v.width);
    if(job!==cv.job)return;
    cells[n-1].prepend(c);await tick();
  }
}
async function addPicked(list){
  const t=cv.task;if(!t)return;
  const fit=[...list].filter(f=>t==='merge'?isPdf(f)||isImg(f):t==='img'?isImg(f):isPdf(f));
  if(!fit.length){toast('File không đúng loại cho việc này');return}
  if(TASKS[t].multi){cv.files.push(...fit);clearOut();drawList();ready_();return}
  reset();cv.files=[fit[0]];drawList();$('#cvList .rec button').onclick=reset;
  const job=cv.job;
  try{await showPages(fit[0])}catch(e){if(job===cv.job)status(errText(e))}
}

/* ảnh bất kỳ -> canvas, nền trắng nếu xuất JPG; giới hạn cỡ cho vừa điện thoại */
async function imageCanvas(file,maxSide,white){
  const bmp=await loadBitmap(file),w=bmp.width||bmp.naturalWidth,h=bmp.height||bmp.naturalHeight;
  const k=Math.min(1,maxSide?maxSide/Math.max(w,h):1,Math.sqrt(16e6/(w*h)));
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
  const x=c.getContext('2d');if(white){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}
  x.imageSmoothingQuality='high';x.drawImage(bmp,0,0,c.width,c.height);return c;
}
const canvasBlob=(c,type,q)=>new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('canvas')),type,q));
const extOf={jpeg:'jpg',png:'png',webp:'webp'};
const pdfOut=(name,bytes)=>({name,type:'application/pdf',blob:new Blob([bytes],{type:'application/pdf'})});

async function jpegOf(file){
  const c=await imageCanvas(file,3000,true),b=await canvasBlob(c,'image/jpeg',.9);
  return{w:c.width,h:c.height,d:new Uint8Array(await b.arrayBuffer())};
}
async function runMerge(){
  const pm=$('#cvPage').value,name=baseName(cv.files[0].name)+(cv.files.length>1?'-gop':'')+'.pdf';
  if(!cv.files.some(isPdf)){
    const imgs=[];for(const[i,f]of cv.files.entries()){status('Đang xử lý '+(i+1)+'/'+cv.files.length);imgs.push(await jpegOf(f))}
    return[{name,type:'application/pdf',blob:buildPdf(imgs,pm)}];
  }
  const{PDFDocument}=await getPdflib(),out=await PDFDocument.create();
  for(const[i,f]of cv.files.entries()){
    status('Đang xử lý '+(i+1)+'/'+cv.files.length+': '+f.name);await tick();
    if(isPdf(f)){
      const d=await PDFDocument.load(await f.arrayBuffer());
      (await out.copyPages(d,d.getPageIndices())).forEach(p=>out.addPage(p));
    }else{
      const im=await jpegOf(f),emb=await out.embedJpg(im.d);
      let PW,PH,dw,dh;
      if(pm==='fit'){PW=dw=im.w*.48;PH=dh=im.h*.48}
      else{const land=im.w>im.h;PW=land?842:595;PH=land?595:842;const k=Math.min(PW/im.w,PH/im.h);dw=im.w*k;dh=im.h*k}
      out.addPage([PW,PH]).drawImage(emb,{x:(PW-dw)/2,y:(PH-dh)/2,width:dw,height:dh});
    }
  }
  return[pdfOut(name,await out.save())];
}
const picked=()=>[...cv.sel].sort((a,b)=>a-b);
async function runSplit(){
  const{PDFDocument}=await getPdflib(),f=cv.files[0],src=await PDFDocument.load(await f.arrayBuffer()),base=baseName(f.name);
  const make=async nums=>{const d=await PDFDocument.create();(await d.copyPages(src,nums.map(n=>n-1))).forEach(p=>d.addPage(p));return d.save()};
  const list=picked();
  if($('#cvMode').value==='one')return[pdfOut(base+'-'+list.length+'trang.pdf',await make(list))];
  const out=[];for(const n of list){status('Đang tách trang '+n);out.push(pdfOut(base+'-trang'+n+'.pdf',await make([n])));await tick()}
  return out;
}
async function runToImg(){
  const fmt=$('#cvFmt').value,dpi=+$('#cvDpi').value,base=baseName(cv.files[0].name),out=[],list=picked(),job=cv.job;
  for(const[i,n]of list.entries()){
    status('Đang đổi trang '+(i+1)+'/'+list.length);
    const{c}=await renderPage(cv.doc,n,v=>Math.min(dpi/72,3600/Math.max(v.width,v.height)));
    const blob=await canvasBlob(c,'image/'+fmt,.92);c.width=c.height=1;
    if(job!==cv.job)return[];
    out.push({name:base+(cv.doc.numPages>1?'-trang'+n:'')+'.'+extOf[fmt],type:'image/'+fmt,blob});
  }
  return out;
}
async function runImg(){
  const fmt=$('#cvFmt').value,max=+$('#cvMax').value,q=+$('#cvQ').value,out=[],used=new Set();
  for(const[i,f]of cv.files.entries()){
    status('Đang đổi ảnh '+(i+1)+'/'+cv.files.length);
    const c=await imageCanvas(f,max,fmt==='jpeg'),blob=await canvasBlob(c,'image/'+fmt,q);
    let name=baseName(f.name)+'.'+extOf[fmt];for(let k=2;used.has(name);k++)name=baseName(f.name)+'-'+k+'.'+extOf[fmt];
    used.add(name);out.push({name,type:'image/'+fmt,blob});await tick();
  }
  return out;
}

const asFile=r=>new File([r.blob],r.name,{type:r.type});
const canSend=list=>{try{return !!navigator.canShare&&navigator.canShare({files:list.map(asFile)})}catch(e){return false}};
async function send(list){try{await navigator.share({files:list.map(asFile)})}catch(e){if(e.name!=='AbortError')toast('Không gửi được, hãy bấm Tải về')}}
function drawOut(){
  const box=$('#cvOut'),list=cv.out;box.textContent='';if(!list.length)return;
  const big=document.createElement('div');big.className='big';box.appendChild(big);
  const add=(txt,fn,pri)=>{const b=document.createElement('button');b.textContent=txt;if(pri)b.className='pri';b.onclick=fn;big.appendChild(b)};
  const total=list.reduce((n,r)=>n+r.blob.size,0),pics=list[0].type.startsWith('image/');
  if(list.length===1)add('⬇ Tải về ('+sizeTxt(total)+')',()=>saveFile(list[0].blob,list[0].name),true);
  else add('⬇ Tải tất cả trong 1 file ZIP ('+sizeTxt(total)+')',async()=>{
    const files=[];for(const r of list)files.push([r.name,new Uint8Array(await r.blob.arrayBuffer())]);
    saveFile(zip(files,'application/zip'),baseName(cv.files[0].name)+'.zip');
  },true);
  if(canSend(list))add(pics&&isIOS()?'🖼 Lưu vào Ảnh / Gửi':'↗ Gửi qua Zalo, Drive…',()=>send(list));
  if(cv.task==='toimg')add('✏️ Mở trong trình sửa (che, ký, lọc màu)',()=>toEditor(list));
  for(const r of list){
    const d=document.createElement('div');d.className='rec';const s=document.createElement('span');s.textContent=r.name;
    const sm=document.createElement('small');sm.textContent=sizeTxt(r.blob.size);s.appendChild(sm);
    const b=document.createElement('button');b.textContent='⬇';b.setAttribute('aria-label','Tải '+r.name);b.onclick=()=>saveFile(r.blob,r.name);
    d.append(s,b);box.appendChild(d);
  }
}
async function toEditor(list){
  if(list.length>40){toast('Chỉ mở được tối đa 40 trang một lần, hãy chọn bớt');return}
  show('#cvtModal',false);busy(true);await tick();
  let first=-1;
  try{
    for(const r of list){
      const c=toCanvas(await loadBitmap(r.blob)),i=addCanvas(c,'pdf'),p=pages[i];
      p.quad=[[0,0],[c.width,0],[c.width,c.height],[0,c.height]];p.filter='orig';processPage(p);
      if(first<0)first=i;await tick();
    }
  }catch(e){toast('Máy không đủ bộ nhớ để mở hết các trang')}
  busy(false);
  if(first>=0){saved=false;await select(first,true)}
}

$('#bConv').onclick=()=>{menu();show('#cvtModal')};
document.querySelectorAll('#cvMenu [data-task]').forEach(b=>b.onclick=()=>openTask(b.dataset.task));
$('#cvBack').onclick=menu;
$('#cvClose').onclick=()=>{reset();show('#cvtModal',false)};
$('#cvAdd').onclick=()=>$('#cvIn').click();
$('#cvIn').addEventListener('change',e=>{const list=[...e.target.files];e.target.value='';if(list.length)addPicked(list)});
/* kéo thả vào hộp chuyển đổi thì không đẩy sang trình sửa */
$('#cvtModal').addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();document.body.classList.remove('drag');addPicked(e.dataTransfer.files)});
const setAll=on=>{document.querySelectorAll('#cvPages button').forEach((b,i)=>{b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);on?cv.sel.add(i+1):cv.sel.delete(i+1)});clearOut();ready_()};
$('#cvAll').onclick=()=>setAll(true);$('#cvNone').onclick=()=>setAll(false);
$('#cvOpts').addEventListener('change',clearOut);
$('#cvRun').onclick=async()=>{
  const job=cv.job;clearOut();busy(true);await tick();
  try{
    const out=await({merge:runMerge,split:runSplit,toimg:runToImg,img:runImg})[cv.task]();
    if(job===cv.job){cv.out=out;status('Xong '+out.length+' file.');drawOut()}
  }catch(e){status(errText(e))}
  busy(false);
};
/* ================= lấy chữ từ ảnh hoặc PDF ================= */
/* ghép các mẩu chữ có sẵn trong PDF thành dòng */
function pdfLines(items){
  const lines=[];let text='',y=null,end=0,h=10,gap=false;
  const push=()=>{const t=text.replace(/\s+/g,' ').trim();if(t){lines.push({gap,words:[{t,low:false}]});gap=false}text=''};
  for(const it of items){
    if(typeof it.str!=='string')continue;
    const x=it.transform[4],ny=it.transform[5],nh=it.height||h;
    if(y!==null&&Math.abs(ny-y)>Math.max(h,nh)*.5){push();if(Math.abs(y-ny)>Math.max(h,nh)*1.9)gap=true}
    else if(text&&x-end>nh*.2)text+=' ';
    text+=it.str.normalize('NFC');
    if(it.str.trim()){y=ny;h=nh;end=x+it.width}
    if(it.hasEOL){push()}
  }
  push();return lines;
}
let textDoc=null;
async function textFromPdf(file){
  if(!file)return;
  const force=$('#srcForce').checked;
  busy(true);await tick();
  /* đóng file PDF của lần đọc trước để khỏi giữ bộ nhớ */
  if(textDoc){textDoc.loadingTask.destroy();textDoc=null}
  let doc;
  try{doc=textDoc=await openPdf(file)}catch(e){busy(false);toast(errText(e));return}
  busy(false);
  const made=[];
  await ocrPages(doc.numPages,async i=>{
    if(made[i])return made[i];
    $('#ocrStatus').textContent='Đang đọc trang '+(i+1)+'/'+doc.numPages+'…';
    if(!force){
      const lines=pdfLines((await(await doc.getPage(i+1)).getTextContent()).items);
      const text=lines.map(l=>(l.gap?'\n':'')+l.words[0].t).join('\n');
      if(text.replace(/\s/g,'').length>=20)return made[i]={preset:{text,lines}};
    }
    const{c}=await renderPage(doc,i+1,v=>Math.min(3,2400/Math.max(v.width,v.height)));
    const p=newPage(c,'ocr',[[0,0],[c.width,0],[c.width,c.height],[0,c.height]]);p.filter='orig';processPage(p);
    return made[i]=p;
  });
}
$('#bImgText').onclick=()=>show('#srcModal');
$('#srcImg').onclick=()=>{show('#srcModal',false);$('#ocrIn').click()};
$('#srcPdf').onclick=()=>{show('#srcModal',false);$('#pdfTextIn').click()};
$('#srcNo').onclick=()=>show('#srcModal',false);
$('#pdfTextIn').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';textFromPdf(f)});

Object.assign(window.__scan,{openPdf,renderPage,errText,textFromPdf,makeBackup,lock,restore,addPicked,openTask,cv});
})();
