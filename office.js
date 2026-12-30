"use strict";
/* Công cụ văn phòng: trang Công cụ, bảng dữ liệu + Excel, số thành chữ, QR CCCD, kiểm lỗi, điền mẫu Word. */
const OF={};
(function(){
const style=document.createElement('style');
style.textContent=`
.ico{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.card .ic{display:flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:14px;background:var(--panel);color:var(--ac2);flex:0 0 auto}
.card.pri .ic{background:#fff3;color:#fff}
.hgroup{margin:14px 0 6px;font-size:13px;color:var(--mut);font-weight:700}
.hgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
.screen{position:fixed;inset:0;z-index:45;background:var(--bg);display:flex;flex-direction:column}
.screen>header{display:flex;align-items:center;gap:10px}
.screen>header h3{flex:1;margin:0;font-size:16px;text-align:center}
.screen>header .sp{width:44px;flex:0 0 auto}
.screen .body{flex:1;min-height:0;overflow:auto;padding:12px}
.screen footer{background:var(--panel);border-top:1px solid var(--line);padding:8px 10px max(8px,env(safe-area-inset-bottom));display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.screen footer button{flex:1 1 auto;max-width:240px}
.wrap{max-width:860px;margin:0 auto}
.fld{display:block;margin:10px 0 4px;font-size:13px;color:var(--mut)}
textarea{width:100%;font:inherit;font-size:16px;color:var(--tx);background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:10px;resize:vertical}
.out{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;margin-top:8px;user-select:text;-webkit-user-select:text;overflow-wrap:anywhere}
.good{color:var(--ok);font-weight:600}.bad{color:#ef4444;font-weight:600}
#shGrid{border-collapse:collapse;font-size:14px;background:var(--panel);min-width:100%}
#shGrid td{border:1px solid var(--line);padding:6px 8px;min-width:70px;max-width:260px;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text}
#shGrid td.num{white-space:nowrap}
#hLast .card{width:100%}
#shGrid tr:first-child td{font-weight:700;background:var(--panel2)}
#shGrid td.low{background:#fde047;color:#111}
#shGrid td.err{outline:2px solid #ef4444;outline-offset:-2px}
#shGrid td.rm{min-width:0;padding:0;border:0;background:none}
#shGrid td.rm button{min-height:34px;min-width:34px;padding:0}
#shView{max-height:30vh;overflow:auto;background:var(--panel2);text-align:center;border-bottom:1px solid var(--line)}
#shView canvas{max-width:100%;display:block;margin:0 auto}
#shTabs{display:flex;gap:6px;overflow-x:auto;padding:6px 10px}
#shTabs button{flex:0 0 auto;min-height:36px}
#shTabs button.on{background:var(--ac);border-color:var(--ac);color:#fff}
#shIssues button{width:100%;justify-content:flex-start;text-align:left;white-space:normal;margin-top:4px;font-size:13px}`;
document.head.appendChild(style);

/* ---------- biểu tượng ---------- */
const P={
  file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  swap:'<path d="M5 9a7 7 0 0 1 12-3.5L19 8M19 4v4h-4M19 15a7 7 0 0 1-12 3.5L5 16M5 20v-4h4"/>',
  tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  split:'<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8 7.5L20 17M8 16.5L20 7"/>',
  table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/>',
  qr:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18v2h2M18 18h2v2"/>',
  form:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h4"/><rect x="8" y="15" width="8" height="3"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
  money:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6.5 9.5v.01M17.5 14.5v.01"/>',
  check:'<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  word:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M8 12l1.5 6L12 13l2.5 5L16 12"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.7"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
  merge:'<path d="M7 4v4c0 3 5 3 5 7v5M17 4v4c0 3-5 3-5 7"/><path d="M9 17l3 3 3-3"/>'
};
const icon=n=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+P[n]+'</svg>';
const card=(id,ic,title,sub)=>`<button class="card" id="${id}"><span class="ic">${icon(ic)}</span><span><b>${title}</b><small>${sub}</small></span></button>`;
/* đồng bộ biểu tượng cho các thẻ có sẵn */
for(const[sel,n]of[['[data-task="merge"]','merge'],['[data-task="split"]','split'],['[data-task="toimg"]','image'],['[data-task="img"]','swap'],['#srcImg','image'],['#srcPdf','file']]){
  const e=document.querySelector(sel+' .ic');if(e)e.innerHTML=icon(n);
}

/* ---------- khung màn hình dùng chung ---------- */
function screen(id,title,body,footer){
  document.body.insertAdjacentHTML('beforeend',`<div id="${id}" class="screen modal hide"><header><button class="sp" data-close aria-label="Đóng">‹</button><h3>${title}</h3><span class="sp"></span></header>${body}<footer>${footer||''}</footer></div>`);
  const el=document.getElementById(id);
  el.querySelector('[data-close]').onclick=()=>show('#'+id,false);
  el.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();document.body.classList.remove('drag')});
  return el;
}
const styleFix=document.createElement('style');
styleFix.textContent='.screen.modal{align-items:stretch;justify-content:flex-start;padding:0;background:var(--bg)}';
document.head.appendChild(styleFix);

function pickFiles(accept,multiple){
  return new Promise(res=>{
    const i=document.createElement('input');i.type='file';i.accept=accept;i.multiple=!!multiple;i.className='hide';document.body.appendChild(i);
    i.onchange=()=>{const f=[...i.files];i.remove();if(f.length)res(f)};
    i.addEventListener('cancel',()=>i.remove());i.click();
  });
}
const progress=t=>{$('#busy').textContent=t||'Đang xử lý…'};
async function working(t,fn){
  progress(t);busy(true);await tick();
  try{return await fn()}finally{busy(false);progress()}
}
const isPdfFile=f=>f.type==='application/pdf'||/\.pdf$/i.test(f.name);
/* duyệt từng trang của nhiều ảnh, PDF */
async function eachPage(files,fn){
  const S=window.__scan;
  for(const[fi,f]of files.entries()){
    if(isPdfFile(f)){
      const doc=await S.openPdf(f);
      for(let n=1;n<=doc.numPages;n++){
        progress('Đang đọc '+(fi+1)+'/'+files.length+' · trang '+n+'/'+doc.numPages);await tick();
        const{c,base}=await S.renderPage(doc,n,v=>Math.min(3,2200/Math.max(v.width,v.height)));
        const page=await doc.getPage(n),items=(await page.getTextContent()).items,vp=page.getViewport({scale:c.width/base.width});
        const text=[];
        for(const it of items){
          if(typeof it.str!=='string'||!it.str.trim())continue;
          const[x,y]=vp.convertToViewportPoint(it.transform[4],it.transform[5]),h=(it.height||10)*vp.scale;
          text.push({s:it.str.normalize('NFC'),x0:x,y0:y-h,x1:x+it.width*vp.scale,y1:y});
        }
        await fn({c,text:text.map(t=>t.s).join('').replace(/\s/g,'').length>=20?text:null,name:f.name,n,pages:doc.numPages,pdf:true});
      }
      doc.loadingTask.destroy();
    }else{
      progress('Đang đọc '+(fi+1)+'/'+files.length);await tick();
      await fn({c:toCanvas(await loadBitmap(f)),text:null,name:f.name,n:1,pages:1,pdf:false});
    }
  }
}
/* ảnh chụp: tự cắt viền, nắn phẳng, lọc sáng */
function cleanPhoto(c){const p=newPage(c,'o');processPage(p);return p.final}

/* ---------- lưu tạm bảng đang làm ---------- */
const kvdb=()=>new Promise((res,rej)=>{const r=indexedDB.open('quetanh_office',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function kv(mode,fn){const d=await kvdb();return new Promise((res,rej)=>{const t=d.transaction('kv',mode),r=fn(t.objectStore('kv'));t.oncomplete=()=>{d.close();res(r&&r.result)};t.onerror=()=>{d.close();rej(t.error)}})}

/* ================= bảng dữ liệu ================= */
let book=null,sheetNo=0,keepT=0;
const sheet=()=>book.sheets[sheetNo];
const keep=()=>{clearTimeout(keepT);keepT=setTimeout(()=>kv('readwrite',s=>s.put({title:book.title,sheets:book.sheets.map(x=>({name:x.name,grid:x.grid,merges:x.merges,low:x.low}))},'sheet')).catch(()=>{}),500)};
screen('shModal','Bảng dữ liệu',
  `<div id="shView" class="hide"></div><div id="shTabs"></div><div class="body"><div class="hint">Chạm vào ô để sửa. Ô <span class="low">vàng</span> là chỗ máy không chắc, chỗ khác vẫn có thể sai nên nhớ so với bản gốc. Dòng đầu là tên cột.</div><div id="shScroll" style="overflow:auto;margin-top:6px"><table id="shGrid"></table></div><div id="shIssues"></div></div>`,
  `<button id="shAdd">＋ Dòng</button><button id="shCol">＋ Cột</button><button id="shCheck">Kiểm tra lỗi</button><button id="shWord">Điền mẫu Word</button><button class="pri" id="shXlsx">⬇ Excel</button><button id="shCsv">⬇ CSV</button>`);
function drawSheet(){
  const s=sheet(),t=$('#shGrid');t.textContent='';
  const tabs=$('#shTabs');tabs.textContent='';show('#shTabs',book.sheets.length>1);
  book.sheets.forEach((x,i)=>{const b=document.createElement('button');b.textContent=x.name;if(i===sheetNo)b.className='on';b.onclick=()=>{sheetNo=i;$('#shIssues').textContent='';drawSheet()};tabs.appendChild(b)});
  const low=new Set(s.low||[]),hidden=new Set(),span={};
  for(const[r0,c0,r1,c1]of s.merges||[]){span[r0+','+c0]=[r1-r0+1,c1-c0+1];for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)if(r!==r0||c!==c0)hidden.add(r+','+c)}
  s.grid.forEach((row,r)=>{
    const tr=document.createElement('tr');
    row.forEach((v,c)=>{
      if(hidden.has(r+','+c))return;
      const td=document.createElement('td');td.textContent=v;td.dataset.r=r;td.dataset.c=c;
      try{td.contentEditable='plaintext-only'}catch(e){td.contentEditable='true'}
      if(span[r+','+c]){[td.rowSpan,td.colSpan]=span[r+','+c]}
      if(low.has(r+','+c))td.classList.add('low');if(/^[\d.,\/\-]{5,20}$/.test(v))td.classList.add('num');
      tr.appendChild(td);
    });
    const rm=document.createElement('td');rm.className='rm';
    const b=document.createElement('button');b.textContent='✕';b.setAttribute('aria-label','Xoá dòng '+(r+1));
    b.onclick=()=>{const old=JSON.stringify({grid:s.grid,merges:s.merges||[],low:s.low||[]}),pv=s.previews&&s.previews.slice();
      s.grid.splice(r,1);if(s.previews)s.previews.splice(r,1);
      s.low=(s.low||[]).map(k=>k.split(',').map(Number)).filter(k=>k[0]!==r).map(k=>(k[0]>r?k[0]-1:k[0])+','+k[1]);
      s.merges=(s.merges||[]).filter(m=>m[1-1]>r||m[2]<r).map(m=>m[0]>r?[m[0]-1,m[1],m[2]-1,m[3]]:m);
      show('#shView',false);$('#shIssues').textContent='';keep();drawSheet();
      offerUndo('Đã xoá dòng '+(r+1),async()=>{Object.assign(s,JSON.parse(old),{previews:pv});keep();drawSheet()})};
    rm.appendChild(b);tr.appendChild(rm);t.appendChild(tr);
  });
}
function showPreview(r,c){
  const s=sheet(),pv=s.previews&&s.previews[r],box=$('#shView');
  if(!pv){show('#shView',false);return}
  show('#shView');box.textContent='';
  const cv=document.createElement('canvas');cv.width=pv.c.width;cv.height=pv.c.height;const x=cv.getContext('2d');x.drawImage(pv.c,0,0);
  const bx=pv.boxes&&pv.boxes[c];
  if(bx){x.strokeStyle='#ef4444';x.lineWidth=Math.max(3,cv.width/250);x.strokeRect(bx.x*cv.width,bx.y*cv.height,bx.w*cv.width,bx.h*cv.height)}
  box.appendChild(cv);
  if(bx)box.scrollTop=Math.max(0,(bx.y+bx.h/2)*cv.offsetHeight-box.clientHeight/2);
}
$('#shGrid').addEventListener('input',e=>{
  const td=e.target.closest('td');if(!td||td.dataset.r===undefined)return;
  const s=sheet(),r=+td.dataset.r,c=+td.dataset.c;s.grid[r][c]=td.innerText.replace(/\n+$/,'');
  s.low=(s.low||[]).filter(k=>k!==r+','+c);td.classList.remove('low','err');keep();
});
$('#shGrid').addEventListener('focusin',e=>{const td=e.target.closest('td');if(td&&td.dataset.r!==undefined)showPreview(+td.dataset.r,+td.dataset.c)});
$('#shAdd').onclick=()=>{const s=sheet();s.grid.push(Array(s.grid[0]?s.grid[0].length:2).fill(''));keep();drawSheet()};
$('#shCol').onclick=()=>{const s=sheet();if(!s.grid.length)s.grid.push([]);s.grid.forEach(r=>r.push(''));keep();drawSheet()};
function openSheet(b){
  if(b){book=b;keep()}
  if(!book||!book.sheets.length){toast('Chưa có bảng nào');return}
  sheetNo=0;$('#shIssues').textContent='';show('#shView',false);show('#shModal');drawSheet();
}
/* mọi dòng cùng số cột */
function square(grid){const n=Math.max(1,...grid.map(r=>r.length));return grid.map(r=>Array.from({length:n},(_,i)=>String(r[i]??'')))}

/* ---------- ghi Excel ---------- */
const xml=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const colName=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
const TEXTCOL=/cccd|cmnd|căn cước|mst|mã|tài khoản|stk|điện thoại|sđt|số hđ|số hợp đồng/i;
function numberOf(v,head){
  if(TEXTCOL.test(head||''))return null;
  const t=v.trim();
  if(/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(t))return{n:+t.replace(/\./g,''),style:3};
  if(/^-?[1-9]\d{0,2}(,\d{3})+$/.test(t))return{n:+t.replace(/,/g,''),style:3};
  if(/^-?([1-9]\d{0,8}|0)$/.test(t))return{n:+t,style:2};
  return null;
}
function buildXlsx(sheets){
  const names=[],used=new Set();
  sheets.forEach((s,i)=>{let n=(s.name||'Trang '+(i+1)).replace(/[\\\/?*\[\]:]/g,'-').slice(0,28)||'Trang';for(let k=2;used.has(n.toLowerCase());k++)n=n.replace(/ \(\d+\)$/,'')+' ('+k+')';used.add(n.toLowerCase());names.push(n)});
  const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',ns='http://schemas.openxmlformats.org/';
  const files=[
    ['[Content_Types].xml',head+`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels',head+`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',head+`<workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><sheets>${names.map((n,i)=>`<sheet name="${xml(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',head+`<Relationships xmlns="${ns}package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${ns}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="${ns}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',head+`<styleSheet xmlns="${ns}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf numFmtId="3" borderId="1" applyBorder="1" applyNumberFormat="1"/></cellXfs></styleSheet>`]
  ];
  sheets.forEach((s,i)=>{
    const g=square(s.grid.length?s.grid:[['']]),cols=g[0].map((_,c)=>Math.min(50,Math.max(8,...g.map(r=>Math.max(...r[c].split('\n').map(l=>l.length))+2))));
    const rows=g.map((row,r)=>`<row r="${r+1}">`+row.map((v,c)=>{
      const ref=colName(c)+(r+1),num=r?numberOf(v,g[0][c]):null;
      if(num)return`<c r="${ref}" s="${num.style}"><v>${num.n}</v></c>`;
      return`<c r="${ref}" s="${r?2:1}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
    }).join('')+'</row>').join('');
    const mg=(s.merges||[]).map(([r0,c0,r1,c1])=>`<mergeCell ref="${colName(c0)}${r0+1}:${colName(c1)}${r1+1}"/>`);
    files.push([`xl/worksheets/sheet${i+1}.xml`,head+`<worksheet xmlns="${ns}spreadsheetml/2006/main"><cols>${cols.map((w,c)=>`<col min="${c+1}" max="${c+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData>${mg.length?`<mergeCells count="${mg.length}">${mg.join('')}</mergeCells>`:''}</worksheet>`]);
  });
  return zip(files,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
const csvOf=g=>'\ufeff'+g.map(r=>r.map(v=>/[",\n;]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v).join(',')).join('\r\n');
const fileBase=()=>(book.title||'bang').replace(/[\\/:*?"<>|]+/g,'-').slice(0,40)+'-'+stamp_().slice(5,13);
$('#shXlsx').onclick=()=>saveFile(buildXlsx(book.sheets),fileBase()+'.xlsx');
$('#shCsv').onclick=()=>saveFile(new Blob([csvOf(square(sheet().grid))],{type:'text/csv'}),fileBase()+'.csv');

/* ---------- đọc zip, Excel, CSV ---------- */
async function unzip(file){
  const u=new Uint8Array(await file.arrayBuffer()),v=new DataView(u.buffer);
  let end=-1;for(let i=u.length-22;i>=Math.max(0,u.length-66000);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break}
  if(end<0)throw new Error('zip');
  const count=v.getUint16(end+10,true);let o=v.getUint32(end+16,true);const out=new Map(),dec=new TextDecoder();
  for(let i=0;i<count;i++){
    const method=v.getUint16(o+10,true),size=v.getUint32(o+20,true),nl=v.getUint16(o+28,true),el=v.getUint16(o+30,true),cl=v.getUint16(o+32,true),at=v.getUint32(o+42,true);
    const name=dec.decode(u.subarray(o+46,o+46+nl)),start=at+30+v.getUint16(at+26,true)+v.getUint16(at+28,true),raw=u.subarray(start,start+size);
    if(method===0)out.set(name,raw.slice());
    else if(method===8){
      if(!window.DecompressionStream)throw new Error('old');
      out.set(name,new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
    }else throw new Error('zip');
    o+=46+nl+el+cl;
  }
  return out;
}
const parseXml=u=>new DOMParser().parseFromString(new TextDecoder().decode(u),'application/xml');
const tags=(node,name)=>[...node.getElementsByTagNameNS('*',name)];
async function readXlsx(file){
  const z=await unzip(file);
  const shared=z.has('xl/sharedStrings.xml')?tags(parseXml(z.get('xl/sharedStrings.xml')),'si').map(si=>tags(si,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')):[];
  const dateStyle=new Set();
  if(z.has('xl/styles.xml')){
    const st=parseXml(z.get('xl/styles.xml')),custom={};
    for(const f of tags(st,'numFmt'))custom[f.getAttribute('numFmtId')]=f.getAttribute('formatCode')||'';
    const xfs=tags(st,'cellXfs')[0];
    if(xfs)tags(xfs,'xf').forEach((x,i)=>{const id=+x.getAttribute('numFmtId');if((id>=14&&id<=17)||id===22||/[dy]/i.test((custom[id]||'').replace(/"[^"]*"|\[[^\]]*\]/g,'')))dateStyle.add(i)});
  }
  const paths=[...z.keys()].filter(k=>/^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a,b)=>parseInt(a.match(/\d+/)[0])-parseInt(b.match(/\d+/)[0]));
  if(!paths.length)throw new Error('zip');
  const grid=[];
  for(const row of tags(parseXml(z.get(paths[0])),'row')){
    const line=[];
    for(const c of tags(row,'c')){
      const ref=c.getAttribute('r')||'';let col=0;for(const ch of ref.replace(/\d+/g,''))col=col*26+ch.charCodeAt(0)-64;col=col?col-1:line.length;
      const type=c.getAttribute('t'),vv=tags(c,'v')[0];let val=vv?vv.textContent:'';
      if(type==='s')val=shared[+val]||'';
      else if(type==='inlineStr')val=tags(c,'t').map(t=>t.textContent).join('');
      else if(val&&!type&&dateStyle.has(+c.getAttribute('s'))){const d=new Date(Math.round((+val-25569)*864e5)),z2=n=>String(n).padStart(2,'0');val=z2(d.getUTCDate())+'/'+z2(d.getUTCMonth()+1)+'/'+d.getUTCFullYear()}
      else if(val&&!type&&/^-?\d+\.\d+(E-?\d+)?$/i.test(val))val=String(Math.round(+val*1e6)/1e6).replace('.',',');
      line[col]=val;
    }
    if(line.some(v=>v!==undefined&&v!==''))grid.push(line);
  }
  return square(grid);
}
function readCsv(text){
  text=text.replace(/^\ufeff/,'');
  const first=text.split('\n')[0],sep=(first.split(';').length>first.split(',').length)?';':first.includes('\t')?'\t':',';
  const g=[];let row=[],cell='',q=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(q){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}
    else if(ch==='"')q=true;else if(ch===sep){row.push(cell);cell=''}
    else if(ch==='\n'){row.push(cell.replace(/\r$/,''));g.push(row);row=[];cell=''}else cell+=ch;
  }
  if(cell||row.length){row.push(cell);g.push(row)}
  return square(g.filter(r=>r.some(v=>v.trim())));
}
async function readTableFile(file){
  const grid=/\.csv$/i.test(file.name)?readCsv(await file.text()):await readXlsx(file);
  if(!grid.length)throw new Error('empty');
  return grid;
}

/* ================= số tiền thành chữ ================= */
const DIGIT=['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín'];
function three(n,full){
  const h=Math.floor(n/100),t=Math.floor(n/10)%10,u=n%10,out=[];
  if(full||h)out.push(DIGIT[h],'trăm');
  if(t>1)out.push(DIGIT[t],'mươi');else if(t===1)out.push('mười');else if(u&&(full||h))out.push('linh');
  if(u)out.push(u===1&&t>1?'mốt':u===5&&t>0?'lăm':u===4&&t>1?'tư':DIGIT[u]);
  return out.join(' ');
}
/* đọc số dạng chuỗi chữ số, dài bao nhiêu cũng được */
function readDigits(s){
  s=s.replace(/^0+/,'');if(!s)return'không';
  if(s.length>9){const head=s.slice(0,-9),tail=s.slice(-9),t=Number(tail);return readDigits(head)+' tỷ'+(t?' '+below(t,true):'')}
  return below(Number(s),false);
}
function below(n,full){
  const parts=[Math.floor(n/1e6),Math.floor(n/1e3)%1000,n%1000],unit=[' triệu',' nghìn',''],out=[];let started=full;
  parts.forEach((p,i)=>{if(p){out.push(three(p,started)+unit[i]);started=true}});
  return out.join(' ');
}
/* "1.250.000", "1,250,000 đ", "-5" -> chuỗi chữ số; phần lẻ thập phân trả riêng */
function parseMoney(text){
  let t=String(text).trim().replace(/(đồng|vnđ|vnd|đ)\.?$/i,'').replace(/\s/g,'');
  const neg=t.startsWith('-');if(neg)t=t.slice(1);
  let m=t.match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/)||t.match(/^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/);
  if(!m)return null;
  return{neg,int:m[1].replace(/[.,]/g,'').replace(/^0+(?=\d)/,''),dec:m[2]||''};
}
function moneyWords(text,unit='đồng'){
  const p=parseMoney(text);if(!p||p.int.length>18)return'';
  let w=readDigits(p.int);
  if(p.dec&&+p.dec)w+=' phẩy '+(p.dec.startsWith('0')?'không '+readDigits(p.dec):readDigits(p.dec));
  if(p.neg&&w!=='không')w='âm '+w;
  w=w.charAt(0).toUpperCase()+w.slice(1);
  return unit?w+' '+unit+(p.dec&&+p.dec?'':' chẵn'):w;
}
const normWords=s=>s.toLowerCase().normalize('NFC').replace(/[.,;:()\-\/]/g,' ')
  .replace(/đồng|chẵn|việt nam|vnđ|vnd/g,' ').replace(/(?<!\p{L})ngàn(?!\p{L})/gu,'nghìn').replace(/(?<!\p{L})lẻ(?!\p{L})/gu,'linh')
  .replace(/(?<!\p{L})tư(?!\p{L})/gu,'bốn').replace(/(?<!\p{L})(tỉ)(?!\p{L})/gu,'tỷ').replace(/(?<!\p{L})bẩy(?!\p{L})/gu,'bảy')
  .replace(/(?<!\p{L})nhăm(?!\p{L})/gu,'lăm').replace(/\s+/g,' ').trim();
const wordsMatch=(num,words)=>{const w=moneyWords(num,'');return!!w&&normWords(w)===normWords(words)};
screen('moModal','Số tiền thành chữ',
  `<div class="body"><div class="wrap"><label class="fld" for="moNum">Số tiền</label><input type="text" id="moNum" inputmode="decimal" placeholder="Ví dụ 12.500.000" autocomplete="off">
  <div class="out" id="moOut">Nhập số để đọc thành chữ.</div>
  <label class="fld" for="moWords">Dán phần "bằng chữ" trên giấy vào đây để soát khớp</label><textarea id="moWords" rows="3"></textarea>
  <div id="moCheck"></div></div></div>`,
  `<button class="pri" id="moCopy">Sao chép chữ</button>`);
function moneyUpdate(){
  const n=$('#moNum').value,w=moneyWords(n),given=$('#moWords').value.trim();
  $('#moOut').textContent=!n.trim()?'Nhập số để đọc thành chữ.':w||'Số chưa đúng dạng (ví dụ 12.500.000).';
  const c=$('#moCheck');c.textContent='';
  if(!given||!w)return;
  const ok=wordsMatch(n,given);c.className=ok?'good':'bad';c.textContent=ok?'✓ Số và chữ khớp nhau':'✗ Không khớp. Đúng phải là: '+w;
}
$('#moNum').oninput=$('#moWords').oninput=moneyUpdate;
$('#moCopy').onclick=async()=>{const w=moneyWords($('#moNum').value);if(!w){toast('Chưa có số hợp lệ');return}try{await navigator.clipboard.writeText(w);toast('Đã sao chép')}catch(e){toast('Máy không cho sao chép, hãy giữ vào dòng chữ')}};

/* ================= QR căn cước ================= */
let jsqrP=null;
const getJsqr=()=>jsqrP||(jsqrP=loadScript('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js').then(()=>window.jsQR).catch(e=>{jsqrP=null;throw new Error('load')}));
/* thử nhiều cỡ và nhiều vùng cắt vì mã trên thẻ rất nhỏ */
async function findQR(canvas,thorough=true){
  if(window.BarcodeDetector){try{const r=await new BarcodeDetector({formats:['qr_code']}).detect(canvas);if(r[0]&&r[0].rawValue)return r[0].rawValue}catch(e){}}
  const jsQR=await getJsqr(),W=canvas.width,H=canvas.height;
  const regions=[[0,0,1,1,1000],[0,0,1,1,1800]];
  if(thorough)regions.push([.5,0,.5,.5,800],[.5,0,.5,.5,1400],[.55,.02,.4,.45,700]);
  for(const n of thorough?[2,3]:[])for(let i=0;i<=n*2-2;i++)for(let j=0;j<=n*2-2;j++)regions.push([i/(n*2),j/(n*2),1/n,1/n,900]);
  for(const[rx,ry,rw,rh,size]of regions){
    const sw=W*rw,sh=H*rh,k=Math.min(3,size/Math.max(sw,sh)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(sw*k));c.height=Math.max(1,Math.round(sh*k));
    const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(canvas,W*rx,H*ry,sw,sh,0,0,c.width,c.height);
    const d=x.getImageData(0,0,c.width,c.height),r=jsQR(d.data,c.width,c.height,{inversionAttempts:'dontInvert'});
    if(r&&r.data)return r.data;
  }
  return null;
}
const dmy=s=>/^\d{8}$/.test(s)?s.slice(0,2)+'/'+s.slice(2,4)+'/'+s.slice(4):s;
const CCCD_HEAD=['Số CCCD','Số CMND cũ','Họ và tên','Ngày sinh','Giới tính','Địa chỉ','Ngày cấp','Tệp'];
function parseCccd(raw){
  const f=raw.split('|').map(s=>s.trim());
  if(f.length<6||!/^\d{9,12}$/.test(f[0]))return null;
  return[f[0],f[1]||'',(f[2]||'').normalize('NFC'),dmy(f[3]||''),f[4]||'',(f[5]||'').normalize('NFC'),dmy(f[6]||'')];
}
async function readCccd(files){
  const grid=[CCCD_HEAD.slice()],previews=[null],seen=new Set(),miss=[];
  await working('Đang tìm mã QR…',async()=>{
    await eachPage(files,async pg=>{
      let raw=await findQR(pg.c);
      if(!raw&&!pg.pdf)raw=await findQR(cleanPhoto(pg.c));
      const row=raw&&parseCccd(raw),label=pg.name+(pg.pages>1?' tr.'+pg.n:'');
      if(!row){miss.push(label);return}
      if(seen.has(row[0]))return;seen.add(row[0]);
      const k=Math.min(1,900/pg.c.width),pv=document.createElement('canvas');pv.width=pg.c.width*k;pv.height=pg.c.height*k;pv.getContext('2d').drawImage(pg.c,0,0,pv.width,pv.height);
      grid.push([...row,label]);previews.push({c:pv});
    });
  });
  if(grid.length<2){toast('Không đọc được mã QR. Chụp gần, đủ sáng, rõ góc có mã');return false}
  openSheet({title:'danh-sach-cccd',sheets:[{name:'CCCD',grid,merges:[],low:[],previews}]});
  if(miss.length)toast('Không thấy mã ở '+miss.length+' ảnh: '+miss.slice(0,2).join(', '));
  return true;
}

/* ================= kiểm tra lỗi dữ liệu ================= */
const validDate=s=>{const m=s.trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);if(!m)return null;const d=new Date(+m[3],m[2]-1,+m[1]);return d.getDate()===+m[1]&&d.getMonth()===m[2]-1?d:null};
const TOTAL=/^\s*(tổng( cộng| số| tiền)?|cộng)\s*:?\s*$/i;
/* dòng tên cột: bỏ qua tiêu đề to nằm phía trên bảng */
function headRow(g){const n=g[0].length;for(let r=0;r<Math.min(6,g.length-1);r++)if(g[r].filter(v=>v.trim()).length>=Math.max(1,Math.ceil(n*.6)))return r;return 0}
function checkGrid(all){
  const full=square(all),off=headRow(full);
  return checkBody(full.slice(off)).map(x=>({...x,r:x.r+off,msg:x.msg.replace(/^(Trùng với dòng )(\d+)$/,(_,a,b)=>a+(+b+off))}));
}
function checkBody(grid){
  const g=square(grid),head=g[0].map(h=>h.trim().toLowerCase()),out=[],add=(r,c,msg)=>out.push({r,c,msg});
  const find=re=>head.map((h,i)=>re.test(h)?i:-1).filter(i=>i>=0);
  const wordsCols=find(/bằng chữ/),totalRow=r=>g[r].some(v=>TOTAL.test(v.normalize('NFC')));
  head.forEach((h,c)=>{
    const seen=new Map(),money=/tiền|lương|thưởng|phụ cấp|giá|thành tiền|thực lĩnh|tạm ứng|khấu trừ|thuế|bảo hiểm|tổng/.test(h)&&!/bằng chữ|mã|số thứ/.test(h);
    let filled=0;for(let r=1;r<g.length;r++)if(!totalRow(r)&&g[r][c].trim())filled++;
    const dataRows=g.length-1-g.slice(1).filter((_,i)=>totalRow(i+1)).length;
    let sum=0,summed=0;
    for(let r=1;r<g.length;r++){
      const v=g[r][c].trim(),d=v.replace(/[\s.\-]/g,'');
      if(totalRow(r)){
        if(money&&v){const p=parseMoney(v);if(p&&summed&&Math.abs((p.neg?-1:1)*+p.int-sum)>0)add(r,c,'Tổng ghi '+v+' nhưng cộng các dòng ra '+sum.toLocaleString('vi-VN'))}
        continue;
      }
      if(!v){if(dataRows>2&&filled>=dataRows*.7)add(r,c,'Ô trống, các dòng khác đều có');continue}
      if(/cccd|căn cước|cmnd/.test(h)&&!/ngày|nơi/.test(h)){if(!/^(\d{9}|\d{12})$/.test(d))add(r,c,'Số CCCD/CMND phải có 9 hoặc 12 chữ số')}
      else if(/mã số thuế|^mst/.test(h)){if(!/^(\d{10}|\d{13}|\d{12})$/.test(d))add(r,c,'Mã số thuế phải có 10, 12 hoặc 13 chữ số')}
      else if(/điện thoại|sđt/.test(h)){if(!/^(0\d{9}|\+?84\d{9})$/.test(d))add(r,c,'Số điện thoại chưa đúng 10 số')}
      else if(/email/.test(h)){if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))add(r,c,'Email sai dạng')}
      else if(/ngày/.test(h)&&!/công|số ngày/.test(h)){
        const dt=validDate(v);
        if(!dt)add(r,c,'Ngày không hợp lệ (cần dd/mm/yyyy)');
        else if(/sinh|cấp|ký/.test(h)&&dt>new Date())add(r,c,'Ngày ở tương lai');
      }else if(money){
        const p=parseMoney(v);
        if(!p)add(r,c,'Không phải số tiền');else{sum+=(p.neg?-1:1)*+p.int;summed++}
      }
      if(/cccd|căn cước|cmnd|mã số thuế|^mst|tài khoản|stk|số hđ|số hợp đồng|mã nv|mã nhân viên/.test(h)&&!/ngày|nơi|ngân hàng tại/.test(h)){
        if(seen.has(d))add(r,c,'Trùng với dòng '+(seen.get(d)+1));else seen.set(d,r);
      }
    }
  });
  for(const wc of wordsCols){
    const mc=head.map((h,i)=>({h,i})).filter(x=>x.i!==wc&&/tiền|lương|giá trị|thực lĩnh|tổng/.test(x.h)&&!/bằng chữ/.test(x.h)).map(x=>x.i);
    const near=mc.filter(i=>i<wc).pop()??mc[0];
    if(near===undefined)continue;
    for(let r=1;r<g.length;r++)if(g[r][wc].trim()&&g[r][near].trim()&&!wordsMatch(g[r][near],g[r][wc]))add(r,wc,'Chữ không khớp số '+g[r][near]);
  }
  return out;
}
function runCheck(){
  const s=sheet(),list=checkGrid(s.grid),box=$('#shIssues');box.textContent='';
  document.querySelectorAll('#shGrid td.err').forEach(td=>td.classList.remove('err'));
  const h=document.createElement('h4');h.textContent=list.length?'Thấy '+list.length+' chỗ cần xem (chạm để tới ô)':'✓ Không thấy lỗi theo các quy tắc đang có';h.className=list.length?'bad':'good';box.appendChild(h);
  for(const it of list.slice(0,200)){
    const td=document.querySelector(`#shGrid td[data-r="${it.r}"][data-c="${it.c}"]`);if(td)td.classList.add('err');
    const b=document.createElement('button');b.textContent='Dòng '+(it.r+1)+', '+(square(s.grid)[headRow(square(s.grid))][it.c]||colName(it.c))+': '+it.msg;
    b.onclick=()=>{if(td){td.scrollIntoView({block:'center',inline:'center'});td.focus()}};box.appendChild(b);
  }
  h.scrollIntoView({block:'nearest'});
}
$('#shCheck').onclick=runCheck;

/* ================= điền mẫu Word ================= */
const keyOf=s=>s.normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim();
function valueFor(name,row,map,index){
  const[raw,...mods]=name.split('|').map(s=>s.trim()),k=keyOf(raw);
  let v;
  if(map.has(k))v=row[map.get(k)];
  else if(k==='stt')v=String(index+1);
  else if(k==='hôm nay'){const d=new Date(),z=n=>String(n).padStart(2,'0');v=z(d.getDate())+'/'+z(d.getMonth()+1)+'/'+d.getFullYear()}
  else return null;
  for(const m of mods.map(keyOf)){
    if(m==='chữ')v=moneyWords(v)||v;
    else if(m==='tiền'){const p=parseMoney(v);if(p)v=(p.neg?'-':'')+p.int.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(p.dec?','+p.dec:'')}
    else if(m==='hoa')v=v.toLocaleUpperCase('vi-VN');
  }
  return v;
}
/* thay {{tên}} trong một đoạn, kể cả khi Word cắt chữ thành nhiều mảnh */
function fillXml(doc,row,map,index,unknown){
  const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  for(const p of doc.getElementsByTagNameNS(W,'p')){
    const ts=[...p.getElementsByTagNameNS(W,'t')];if(!ts.length)continue;
    const all=ts.map(t=>t.textContent).join(''),found=[...all.matchAll(/\{\{\s*([^{}]+?)\s*\}\}/g)];
    for(const m of found.reverse()){
      const v=valueFor(m[1],row,map,index);
      if(v===null){unknown.add(m[1]);continue}
      let pos=0;const a=m.index,b=a+m[0].length;
      for(const t of ts){
        const len=t.textContent.length,s=pos,e=pos+len;pos=e;
        if(e<=a||s>=b)continue;
        const before=s<a?t.textContent.slice(0,a-s):'',after=e>b?t.textContent.slice(b-s):'';
        t.textContent=before+(s<=a?v:'')+after;t.setAttribute('xml:space','preserve');
      }
    }
  }
}
async function fillDocx(template,grid,nameCol){
  const z=await unzip(template);
  if(!z.has('word/document.xml'))throw new Error('docx');
  const g=square(grid),map=new Map();g[0].forEach((h,i)=>map.set(keyOf(h),i));
  const parts=[...z.keys()].filter(k=>/^word\/(document|header\d*|footer\d*|footnotes)\.xml$/.test(k));
  const out=[],unknown=new Set(),used=new Set(),enc=new TextEncoder();
  const rows=g.slice(1).filter(r=>r.some(v=>v.trim())&&!r.some(v=>TOTAL.test(v.normalize('NFC'))));
  for(const[i,row]of rows.entries()){
    const files=[];
    for(const[name,data]of z){
      if(parts.includes(name)){const doc=parseXml(data);fillXml(doc,row,map,i,unknown);files.push([name,enc.encode(new XMLSerializer().serializeToString(doc))])}
      else files.push([name,data]);
    }
    let base=((nameCol>=0?row[nameCol]:'')||'ho-so').replace(/[\\/:*?"<>|\n]+/g,'-').slice(0,60).trim();
    base=String(i+1).padStart(2,'0')+' - '+base;let fn=base+'.docx';for(let k=2;used.has(fn);k++)fn=base+'-'+k+'.docx';used.add(fn);
    out.push({name:fn,blob:zip(files,'application/vnd.openxmlformats-officedocument.wordprocessingml.document')});
    await tick();
  }
  return{out,unknown:[...unknown]};
}
screen('wdModal','Điền mẫu Word',
  `<div class="body"><div class="wrap">
  <div class="out">Trong file Word mẫu, viết tên cột giữa hai ngoặc nhọn, ví dụ <b>{{Họ và tên}}</b>. Thêm <b>|chữ</b> để đọc số thành chữ, <b>|tiền</b> để chấm hàng nghìn, <b>|hoa</b> để viết hoa. Có sẵn <b>{{stt}}</b> và <b>{{hôm nay}}</b>.</div>
  <label class="fld">1. Dữ liệu</label><button id="wdData">Chọn file Excel hoặc CSV</button><div class="hint" id="wdDataInfo"></div>
  <label class="fld">2. Mẫu Word (.docx)</label><button id="wdTpl">Chọn file mẫu</button> <button id="wdSample">Tải mẫu ví dụ</button><div class="hint" id="wdTplInfo"></div>
  <label class="fld" for="wdName">3. Đặt tên file theo cột</label><select id="wdName"></select>
  <div id="wdOut"></div></div></div>`,
  `<button class="pri" id="wdRun">Tạo văn bản</button>`);
const wd={grid:null,tpl:null},fromHead=grid=>{const g=square(grid);return g.slice(headRow(g))};
function wdRefresh(){
  $('#wdDataInfo').textContent=wd.grid?(wd.grid.length-1)+' dòng · cột: '+wd.grid[0].join(', '):'';
  $('#wdTplInfo').textContent=wd.tpl?wd.tpl.name:'';
  const sel=$('#wdName'),old=sel.value;sel.textContent='';
  if(wd.grid)wd.grid[0].forEach((h,i)=>{const o=document.createElement('option');o.value=i;o.textContent=h||colName(i);sel.appendChild(o)});
  if(wd.grid){const guess=wd.grid[0].findIndex(h=>/họ.*tên|^tên/i.test(h.trim()));sel.value=old&&old<wd.grid[0].length?old:String(Math.max(0,guess))}
  $('#wdRun').disabled=!(wd.grid&&wd.tpl);$('#wdOut').textContent='';
}
function openWord(grid){if(grid)wd.grid=fromHead(grid);show('#wdModal');wdRefresh()}
$('#wdData').onclick=async()=>{const[f]=await pickFiles('.xlsx,.csv',false);try{wd.grid=fromHead(await readTableFile(f));wdRefresh()}catch(e){toast(e.message==='old'?'Máy đời cũ không mở được file này, hãy lưu thành CSV':'Không đọc được file dữ liệu')}};
$('#wdTpl').onclick=async()=>{const[f]=await pickFiles('.docx',false);wd.tpl=f;wdRefresh()};
$('#wdSample').onclick=()=>saveFile(buildDocx('GIẤY XÁC NHẬN\n\nSố: {{stt}}\nÔng/Bà: {{Họ và tên|hoa}}\nSố CCCD: {{Số CCCD}}\nSố tiền: {{Số tiền|tiền}} đồng\nBằng chữ: {{Số tiền|chữ}}\n\nNgày {{hôm nay}}'),'mau-vi-du.docx');
$('#wdRun').onclick=async()=>{
  const box=$('#wdOut');box.textContent='';
  try{
    const r=await working('Đang tạo văn bản…',()=>fillDocx(wd.tpl,wd.grid,+$('#wdName').value));
    if(!r.out.length){toast('Không có dòng dữ liệu nào');return}
    const info=document.createElement('div');info.className='out';info.textContent='Đã tạo '+r.out.length+' văn bản. Đọc lại trước khi ký.'+(r.unknown.length?' Chưa có cột cho: '+r.unknown.join(', ')+' (để nguyên trong file).':'');
    const b=document.createElement('button');b.className='pri';b.style.width='100%';b.style.marginTop='8px';
    b.textContent=r.out.length===1?'⬇ Tải file Word':'⬇ Tải tất cả (.zip)';
    b.onclick=async()=>{
      if(r.out.length===1)return saveFile(r.out[0].blob,r.out[0].name);
      const files=[];for(const f of r.out)files.push([f.name,new Uint8Array(await f.blob.arrayBuffer())]);
      saveFile(zip(files,'application/zip'),'van-ban-'+stamp_().slice(5,13)+'.zip');
    };
    box.append(info,b);b.scrollIntoView({block:'nearest'});OF.lastDocs=r;
  }catch(e){toast(e.message==='old'?'Máy đời cũ không mở được file mẫu này':'File mẫu không đúng dạng .docx')}
};
$('#shWord').onclick=()=>openWord(sheet().grid);

/* ================= quyền riêng tư và lưu ý ================= */
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'#abModal .panel{font-size:14.5px;line-height:1.5}#abModal h4{margin:14px 0 2px}#abModal p{margin:4px 0}#abModal summary{cursor:pointer;padding:12px 0 4px;color:var(--mut)}'}));
document.body.insertAdjacentHTML('beforeend',`<div id="abModal" class="modal hide"><div class="panel">
  <h3>Quyền riêng tư và lưu ý</h3>
  <h4>Giấy tờ của bạn ở đâu</h4>
  <p>Ảnh, file và chữ đọc được đều xử lý và lưu ngay trên máy này. App không có máy chủ nhận giấy tờ, không quảng cáo, không theo dõi.</p>
  <p>App chỉ cần mạng để tải trang, bộ đọc chữ và phông chữ. Nơi cung cấp chúng thấy địa chỉ mạng của bạn như khi mở một trang web, không thấy giấy tờ. Riêng nút Đọc to dùng giọng đọc của trình duyệt, một số giọng có thể gửi chữ lên mạng.</p>
  <h4>Giữ dữ liệu an toàn</h4>
  <p>Ai mở được máy và trình duyệt này đều xem được lịch sử, nên hãy khoá máy. Xoá dữ liệu trình duyệt là mất lịch sử, nhớ sao lưu. Quên mật khẩu sao lưu thì không lấy lại được.</p>
  <h4>Kết quả có thể sai</h4>
  <p>Máy có thể đọc nhầm chữ và số, kể cả chỗ không tô vàng. Mục kiểm tra lỗi chỉ bắt một số lỗi thường gặp. Hãy so với bản gốc trước khi ký, chuyển tiền hoặc nộp hồ sơ.</p>
  <p>Đọc QR căn cước chỉ lấy thông tin trong mã, không xác minh thẻ thật hay giả.</p>
  <h4>Giấy tờ của người khác</h4>
  <p>Chỉ quét khi được đồng ý hoặc công việc cho phép. Che thông tin thừa trước khi gửi và xoá khi không cần nữa.</p>
  <details><summary>Thư viện mã nguồn mở</summary>
  <p>Tesseract.js, PDF.js, jsQR: giấy phép Apache 2.0.<br>pdf-lib, fontkit, qrcode-generator: giấy phép MIT.<br>Phông DejaVu Sans: giấy phép phông DejaVu (Bitstream Vera).</p></details>
  <div class="big"><button id="abClose">Đóng</button></div></div></div>`);
$('#bAbout').onclick=()=>{show('#abModal');$('#abModal .panel').scrollTop=0};
$('#bAbout2').onclick=$('#bTipMore').onclick=$('#bAbout').onclick;
try{show('#tipBar',!localStorage.getItem('qa_tip'))}catch(e){}
$('#bTipOk').onclick=()=>{show('#tipBar',false);try{localStorage.setItem('qa_tip','1')}catch(e){}};
$('#abClose').onclick=()=>show('#abModal',false);

/* ================= trang Công cụ ================= */
const GROUPS=[
  ['File',[['hConv','swap','Chuyển đổi file','Gộp, tách PDF, đổi ảnh'],['hRename','tag','Đặt tên hàng loạt','Theo loại, tên, ngày'],['hSplit','split','Tách xấp hồ sơ','Scan một lượt, chia từng bộ']]],
  ['Đọc dữ liệu',[['hTable','table','Bảng ra Excel','Từ ảnh, scan, PDF'],['hQr','qr','Đọc QR căn cước','Lấy số, tên, ngày sinh, địa chỉ'],['hForm','form','Trích theo mẫu','Nhiều tờ giống nhau thành một bảng'],['hFind','search','Tìm trong giấy tờ','Tìm theo chữ trong bản quét']]],
  ['Hợp đồng và số liệu',[['hMoney','money','Số tiền thành chữ','Đọc số, soát khớp chữ'],['hCheck','check','Kiểm tra lỗi dữ liệu','Từ file Excel, CSV'],['hWord','word','Điền mẫu Word','Ra hàng loạt hợp đồng, đơn']]]
];
screen('hubModal','Công cụ',
  `<div class="body"><div class="wrap"><div id="hLast" class="hide">${card('hSheet','table','Mở bảng đang làm','Bảng dữ liệu lần trước')}</div>${GROUPS.map(([g,list])=>`<div class="hgroup">${g}</div><div class="hgrid">${list.map(x=>card(...x)).join('')}</div>`).join('')}</div></div>`);
let saved=null;
async function openHub(){
  show('#hubModal');
  try{saved=await kv('readonly',s=>s.get('sheet'))}catch(e){saved=null}
  show('#hLast',!!(book||saved));
}
const convert=$('#bConv').onclick;
$('#bConv').onclick=openHub;$('#bConv').lastChild.textContent='Công cụ';
$('#bConv').querySelector('svg').innerHTML='<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>';
const go=(id,fn)=>{$('#'+id).onclick=()=>{show('#hubModal',false);fn()}};
go('hConv',()=>convert&&convert());
go('hSheet',()=>openSheet(book?null:saved));
go('hMoney',()=>{show('#moModal');moneyUpdate()});
go('hWord',()=>openWord());
go('hQr',async()=>{const f=await pickFiles('image/*,application/pdf,.pdf',true);try{await readCccd(f)}catch(e){toast(e.message==='load'?'Cần có mạng ở lần dùng đầu':'Không đọc được file này')}});
go('hCheck',async()=>{
  const[f]=await pickFiles('.xlsx,.csv',false);
  try{openSheet({title:f.name.replace(/\.\w+$/,''),sheets:[{name:'Dữ liệu',grid:await readTableFile(f),merges:[],low:[]}]});runCheck()}
  catch(e){toast(e.message==='old'?'Máy đời cũ không mở được, hãy lưu thành CSV':'Không đọc được file')}
});

Object.assign(OF,{screen,pickFiles,working,progress,eachPage,cleanPhoto,isPdfFile,kv,openSheet,square,icon,card,go,buildXlsx,readXlsx,readCsv,unzip,
  moneyWords,wordsMatch,parseMoney,findQR,parseCccd,readCccd,checkGrid,fillDocx,openWord,getSheet:()=>book,openHub});
})();
