"use strict";
/* Bảng ra Excel, trích theo mẫu, tách xấp hồ sơ, đặt tên hàng loạt, tìm trong giấy và PDF tìm được chữ. */
(function(){
const {screen,pickFiles,working,progress,eachPage,cleanPhoto,openSheet,findQR,go}=OF;

const style=document.createElement('style');
style.textContent=`
#tpCanvas{display:block;margin:8px auto;max-width:100%;touch-action:none;border:1px solid var(--line);cursor:crosshair}
.frow{display:flex;gap:8px;align-items:center;margin-top:6px}.frow input[type=text]{flex:1;min-width:0}
.spl{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}
.spl button{flex-direction:column;gap:4px;padding:6px;font-size:12px;border:2px solid var(--line);white-space:normal}
.spl button.cut{border-color:var(--ac)}.spl button.cut .tg{color:var(--ac2);font-weight:700}
.spl button.off{opacity:.4}
.spl img{width:100%;aspect-ratio:3/4;object-fit:contain;background:#fff;border-radius:4px}
.rrow{display:flex;gap:8px;align-items:center;border-top:1px solid var(--line);padding:8px 0}
.rrow img{width:40px;height:52px;object-fit:cover;border-radius:4px;background:#fff;flex:0 0 auto}
.rrow div{flex:1;min-width:0}.rrow small{display:block;color:var(--mut);overflow-wrap:anywhere}
.rrow input[type=checkbox]{width:22px;height:22px;flex:0 0 auto}
.hit{width:100%;justify-content:flex-start;text-align:left;white-space:normal;margin-top:8px;gap:10px}
.hit img{width:44px;height:58px;object-fit:cover;border-radius:6px;background:#fff;flex:0 0 auto}.hit small{display:block;color:var(--mut)}
.hit mark{background:#fde047;color:#111}`;
document.head.appendChild(style);

const median=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};

/* ---------- đọc chữ một vùng ảnh ---------- */
async function readRegion(src,x,y,w,h){
  x=Math.max(0,Math.round(x));y=Math.max(0,Math.round(y));w=Math.max(4,Math.min(src.width-x,Math.round(w)));h=Math.max(4,Math.min(src.height-y,Math.round(h)));
  const k=Math.max(1,Math.min(3,70/h)),c=document.createElement('canvas');c.width=Math.round(w*k)+24;c.height=Math.round(h*k)+24;
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(src,x,y,w,h,12,12,c.width-24,c.height-24);
  const worker=await getOcr(false),{data}=await worker.recognize(c);
  return{text:data.text.replace(/[|_]+/g,' ').split('\n').map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n'),conf:data.confidence};
}
async function setPsm(mode){const worker=await getOcr(false);await worker.setParameters({tessedit_pageseg_mode:mode})}

/* ================= bảng ra Excel ================= */
function binarize(c){
  const w=c.width,h=c.height,d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,gray=new Float32Array(w*h);
  for(let i=0;i<w*h;i++)gray[i]=d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114;
  const mean=boxBlur(gray,w,h,Math.max(8,Math.round(w/90))),bin=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++)bin[i]=gray[i]<mean[i]-18||gray[i]<90?1:0;
  return bin;
}
/* chỉnh cho dòng kẻ nằm ngang */
function deskew(c){
  const k=Math.min(1,700/c.width),s=document.createElement('canvas');s.width=Math.round(c.width*k);s.height=Math.round(c.height*k);s.getContext('2d').drawImage(c,0,0,s.width,s.height);
  const bin=binarize(s),pts=[];for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++)if(bin[y*s.width+x])pts.push(x,y);
  if(pts.length<200)return c;
  const score=a=>{const t=Math.tan(a*Math.PI/180),hist_=new Float64Array(s.height+200);for(let i=0;i<pts.length;i+=2)hist_[Math.max(0,Math.round(pts[i+1]-pts[i]*t)+100)]++;let v=0;for(const n of hist_)v+=n*n;return v};
  let best=0,bs=score(0),zero=bs;
  for(let a=-4;a<=4;a+=.2){const v=score(a);if(v>bs){bs=v;best=a}}
  if(Math.abs(best)<.25||bs<zero*1.03)return c;
  const out=document.createElement('canvas');out.width=c.width;out.height=c.height;const g=out.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  g.translate(c.width/2,c.height/2);g.rotate(-best*Math.PI/180);g.drawImage(c,-c.width/2,-c.height/2);return out;
}
/* gom các vạch sát nhau thành một đường */
function clusters(cover,min,gap){
  const out=[];let a=-1,b=-1,best=0;
  for(let i=0;i<cover.length;i++){
    if(cover[i]<min)continue;
    if(a>=0&&i-b>gap){out.push({at:(a+b)/2,len:best});a=-1;best=0}
    if(a<0)a=i;b=i;best=Math.max(best,cover[i]);
  }
  if(a>=0)out.push({at:(a+b)/2,len:best});
  return out;
}
function findGrid(c){
  const w=c.width,h=c.height,bin=binarize(c),H=new Uint8Array(w*h),V=new Uint8Array(w*h);
  const minH=Math.max(40,Math.round(w*.07)),minV=Math.max(34,Math.round(w*.028));
  const mark=(n,len,at,min,out)=>{
    for(let j=0;j<n;j++){
      let start=-1,last=-10;
      for(let i=0;i<=len;i++){
        const on=i<len&&bin[at(j,i)];
        if(on){if(start<0)start=i;last=i}
        else if(start>=0&&(i-last>2||i===len)){if(last-start+1>=min)for(let k=start;k<=last;k++)out[at(j,k)]=1;start=-1}
      }
    }
  };
  mark(h,w,(y,x)=>y*w+x,minH,H);mark(w,h,(x,y)=>y*w+x,minV,V);
  const rowCover=new Float64Array(h),colCover=new Float64Array(w);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(H[y*w+x])rowCover[y]++;if(V[y*w+x])colCover[x]++}
  let ys=clusters(rowCover,minH,6),xs=clusters(colCover,minV,6);
  if(ys.length<2||xs.length<2)return{grid:null,H,V};
  /* bỏ nét lẻ quá ngắn so với đường kẻ dài nhất (ô chữ ký, gạch chân) */
  const mh=Math.max(...ys.map(l=>l.len)),mv=Math.max(...xs.map(l=>l.len));
  ys=ys.filter(l=>l.len>mh*.45).map(l=>Math.round(l.at));
  xs=xs.filter(l=>l.len>mv*.3).map(l=>Math.round(l.at));
  const tidy=a=>a.filter((v,i)=>!i||v-a[i-1]>12);ys=tidy(ys);xs=tidy(xs);
  if(ys.length<3||xs.length<3)return{grid:null,H,V};
  return{grid:{xs,ys},H,V};
}
/* ô gộp: hai ô cạnh nhau không có đường kẻ ngăn thì nhập làm một */
function mergeCells(found,w){
  const{grid:{xs,ys},H,V}=found,R=ys.length-1,C=xs.length-1,parent=[...Array(R*C).keys()];
  const root=i=>parent[i]===i?i:(parent[i]=root(parent[i])),join=(a,b)=>parent[root(a)]=root(b);
  const has=(mask,from,to,at,vertical)=>{let hit=0,n=0;const pad=Math.min(6,(to-from)/5);
    for(let i=Math.round(from+pad);i<to-pad;i++){n++;for(let d=-6;d<=6;d++)if(mask[vertical?i*w+at+d:(at+d)*w+i]){hit++;break}}return!n||hit/n>.55};
  for(let r=0;r<R;r++)for(let c=0;c<C;c++){
    if(c+1<C&&!has(V,ys[r],ys[r+1],xs[c+1],true))join(r*C+c,r*C+c+1);
    if(r+1<R&&!has(H,xs[c],xs[c+1],ys[r+1],false))join(r*C+c,(r+1)*C+c);
  }
  const groups=new Map();
  for(let i=0;i<R*C;i++){const k=root(i),r=Math.floor(i/C),c=i%C,g=groups.get(k)||{r0:r,c0:c,r1:r,c1:c,n:0};g.r0=Math.min(g.r0,r);g.c0=Math.min(g.c0,c);g.r1=Math.max(g.r1,r);g.c1=Math.max(g.c1,c);g.n++;groups.set(k,g)}
  const cells=[];
  for(const g of groups.values()){
    if(g.n===(g.r1-g.r0+1)*(g.c1-g.c0+1))cells.push(g);
    else for(let r=g.r0;r<=g.r1;r++)for(let c=g.c0;c<=g.c1;c++)if(root(r*C+c)===root(g.r0*C+g.c0))cells.push({r0:r,c0:c,r1:r,c1:c});
  }
  return cells;
}
/* bảng không kẻ ô (hoặc PDF không có đường kẻ): dựng cột theo khoảng trắng */
function tableFromWords(words){
  if(!words.length)return{grid:[],low:[]};
  const h=median(words.map(w=>w.y1-w.y0))||12,sorted=[...words].sort((a,b)=>(a.y0+a.y1)-(b.y0+b.y1)),lines=[];
  for(const w of sorted){
    const cy=(w.y0+w.y1)/2,line=lines[lines.length-1];
    if(line&&Math.abs(cy-line.cy)<h*.6){line.words.push(w);line.cy=(line.cy*(line.words.length-1)+cy)/line.words.length}
    else lines.push({cy,words:[w]});
  }
  for(const l of lines){
    l.words.sort((a,b)=>a.x0-b.x0);l.seg=[];
    for(const w of l.words){const s=l.seg[l.seg.length-1];if(s&&w.x0-s.x1<h*.9){s.s+=(w.x0-s.x1>h*.12?' ':'')+w.s;s.x1=Math.max(s.x1,w.x1);s.low=s.low||w.low}else l.seg.push({s:w.s,x0:w.x0,x1:w.x1,low:w.low})}
  }
  /* cột = hợp các khoảng ngang, chỉ lấy từ dòng có từ 2 mẩu trở lên để tiêu đề không nuốt cả bảng */
  const spans=lines.filter(l=>l.seg.length>1).flatMap(l=>l.seg).sort((a,b)=>a.x0-b.x0),cols=[];
  for(const s of spans){const c=cols[cols.length-1];if(c&&s.x0<=c.x1)c.x1=Math.max(c.x1,s.x1);else cols.push({x0:s.x0,x1:s.x1})}
  if(!cols.length)return{grid:lines.map(l=>[l.seg.map(s=>s.s).join(' ')]),low:[]};
  const grid=[],low=[];
  for(const l of lines){
    const row=Array(cols.length).fill('');
    for(const s of l.seg){
      let best=0,bo=-1e9;cols.forEach((c,i)=>{const o=Math.min(s.x1,c.x1)-Math.max(s.x0,c.x0);if(o>bo){bo=o;best=i}});
      row[best]+=(row[best]?' ':'')+s.s;if(s.low)low.push(grid.length+','+best);
    }
    grid.push(row);
  }
  return{grid,low};
}
async function tableFromPage(pg){
  let c=pg.c;
  if(!pg.pdf){
    /* chỉ nắn theo viền giấy khi viền chiếm gần hết ảnh, để không cắt mất tiêu đề */
    const q=detectQuad(c),area=Math.abs(q.reduce((s,p,i)=>{const n=q[(i+1)%4];return s+p[0]*n[1]-n[0]*p[1]},0))/2;
    const p=newPage(c,'t',area>c.width*c.height*.55?q:[[0,0],[c.width,0],[c.width,c.height],[0,c.height]]);p.filter='magic';processPage(p);c=p.final;
  }
  const max=2200;
  if(c.width>max||c.width<1400&&!pg.text){const k=c.width>max?max/c.width:Math.min(2,1600/c.width),n=document.createElement('canvas');n.width=Math.round(c.width*k);n.height=Math.round(c.height*k);const g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,n.width,n.height);c=n}
  if(!pg.text)c=deskew(c);
  const found=findGrid(c),preview=c;
  const scale=c.width/pg.c.width;
  const items=pg.text&&pg.text.map(t=>({s:t.s,x0:t.x0*scale,x1:t.x1*scale,y0:t.y0*scale,y1:t.y1*scale}));
  if(found.grid){
    const{xs,ys}=found.grid,cells=mergeCells(found,c.width),R=ys.length-1,C=xs.length-1;
    const grid=Array.from({length:R},()=>Array(C).fill('')),merges=[],low=[],boxes=[];
    /* xoá đường kẻ để máy không đọc nhầm thành chữ */
    const clean=document.createElement('canvas');clean.width=c.width;clean.height=c.height;const g=clean.getContext('2d');g.drawImage(c,0,0);
    const img=g.getImageData(0,0,c.width,c.height),d=img.data,w=c.width;
    for(let y=2;y<c.height-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x;if(found.H[i]||found.V[i])for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const o=(i+dy*w+dx)*4;d[o]=d[o+1]=d[o+2]=255}}
    g.putImageData(img,0,0);
    const ink=items?null:binarize(clean);
    if(!items)await setPsm('6');
    let done=0;
    for(const cell of cells){
      const x0=xs[cell.c0],x1=xs[cell.c1+1],y0=ys[cell.r0],y1=ys[cell.r1+1];
      if(cell.r1>cell.r0||cell.c1>cell.c0)merges.push([cell.r0,cell.c0,cell.r1,cell.c1]);
      boxes.push({r:cell.r0,c:cell.c0,x:x0/c.width,y:y0/c.height,w:(x1-x0)/c.width,h:(y1-y0)/c.height});
      if(items){
        const inside=items.filter(t=>{const cx=(t.x0+t.x1)/2,cy=(t.y0+t.y1)/2;return cx>=x0&&cx<x1&&cy>=y0&&cy<y1}).sort((a,b)=>Math.abs(a.y0-b.y0)>(a.y1-a.y0)*.6?a.y0-b.y0:a.x0-b.x0);
        let text='',last=null;for(const t of inside){if(last)text+=Math.abs(t.y0-last.y0)>(t.y1-t.y0)*.6?'\n':(t.x0-last.x1>(t.y1-t.y0)*.15?' ':'');text+=t.s;last=t}
        grid[cell.r0][cell.c0]=text.trim();
      }else{
        let n=0;for(let y=y0+4;y<y1-4;y++)for(let x=x0+4;x<x1-4;x++)n+=ink[y*w+x];
        if(n>18){
          const r=await readRegion(clean,x0+3,y0+3,x1-x0-6,y1-y0-6);
          grid[cell.r0][cell.c0]=r.text;if(r.conf<78)low.push(cell.r0+','+cell.c0);
        }
        if(++done%8===0){progress('Đang đọc ô '+done+'/'+cells.length);await tick()}
      }
    }
    if(!items)await setPsm('3');
    return{grid,merges,low,preview,boxes,ruled:true};
  }
  let words=items;
  if(!words){
    const worker=await getOcr(false),{data}=await worker.recognize(c);
    words=(data.words||[]).filter(x=>x.text.trim()&&!/^[|_\-—=]+$/.test(x.text)).map(x=>({s:x.text,x0:x.bbox.x0,x1:x.bbox.x1,y0:x.bbox.y0,y1:x.bbox.y1,low:x.confidence<75}));
  }
  const t=tableFromWords(words);
  return{grid:t.grid,merges:[],low:t.low,preview,boxes:[],ruled:false};
}
function shrink(c,max=1100){const k=Math.min(1,max/c.width),n=document.createElement('canvas');n.width=Math.round(c.width*k);n.height=Math.round(c.height*k);n.getContext('2d').drawImage(c,0,0,n.width,n.height);return n}
const resetPsm=()=>workers.fast?setPsm('3').catch(()=>{}):null;
async function tables(files){
  const sheets=[];let loose=0;
  await working('Đang đọc bảng…',async()=>{try{
    await eachPage(files,async pg=>{
      const t=await tableFromPage(pg);if(!t.grid.length)return;
      if(!t.ruled)loose++;
      const pv=shrink(t.preview),previews=t.grid.map((_,r)=>{const b={};for(const x of t.boxes)if(x.r===r)b[x.c]=x;return{c:pv,boxes:b}});
      sheets.push({name:(files.length>1?pg.name.replace(/\.\w+$/,''):'Trang')+(pg.pages>1||files.length<2?' '+pg.n:''),grid:t.grid,merges:t.merges,low:t.low,previews});
    });
  }finally{await resetPsm()}});
  if(!sheets.length){toast('Không thấy bảng hay chữ nào');return false}
  openSheet({title:files[0].name.replace(/\.\w+$/,''),sheets});
  if(loose)toast('Bảng không kẻ ô: hãy soát lại các cột');
  return true;
}
async function askTables(){
  const f=await pickFiles('image/*,application/pdf,.pdf',true);
  try{await tables(f)}catch(e){toast(e.message==='load'?'Cần có mạng ở lần dùng đầu':'Không đọc được bảng trong file này')}
}
go('hTable',askTables);
/* lối vào từ nút Lấy chữ */
$('#srcPdf').insertAdjacentHTML('afterend',OF.card('srcTable','table','Bảng ra Excel','Ảnh hoặc PDF có bảng'));
$('#srcTable').onclick=()=>{show('#srcModal',false);askTables()};

/* ================= trích dữ liệu theo mẫu ================= */
const loadTpls=()=>{try{return JSON.parse(localStorage.getItem('qa_tpls')||'[]')}catch(e){return[]}};
const saveTpls=t=>{try{localStorage.setItem('qa_tpls',JSON.stringify(t))}catch(e){toast('Máy hết chỗ lưu mẫu')}};
screen('tpModal','Trích theo mẫu',
  `<div class="body"><div class="wrap">
   <div id="tpHome"><div class="hint">Dùng cho nhiều tờ cùng một biểu mẫu: khoanh một lần, áp cho cả xấp.</div><div id="tpList"></div><div class="big"><button class="pri" id="tpNew">＋ Tạo mẫu mới từ một tờ</button></div></div>
   <div id="tpEdit" class="hide"><label class="fld" for="tpName">Tên mẫu</label><input type="text" id="tpName" autocomplete="off">
     <div class="hint">Kéo trên ảnh để khoanh từng ô cần lấy (khoanh rộng hơn chữ một chút), rồi đặt tên cột.</div><canvas id="tpCanvas"></canvas><div id="tpFields"></div></div></div></div>`,
  `<button class="pri hide" id="tpSave">Lưu mẫu</button>`);
const tp={page:null,fields:[],id:null,from:null,to:null};
function tpList(){
  show('#tpHome');show('#tpEdit',false);show('#tpSave',false);
  const box=$('#tpList');box.textContent='';
  for(const t of loadTpls()){
    const d=document.createElement('div');d.className='rrow';
    const info=document.createElement('div');info.textContent=t.name;const sm=document.createElement('small');sm.textContent=t.fields.map(f=>f.name).join(', ');info.appendChild(sm);
    const use=document.createElement('button');use.className='pri';use.textContent='Dùng';use.onclick=()=>tpApply(t);
    const del=document.createElement('button');del.textContent='✕';del.setAttribute('aria-label','Xoá mẫu '+t.name);
    del.onclick=()=>{const all=loadTpls();saveTpls(all.filter(x=>x.id!==t.id));tpList();offerUndo('Đã xoá mẫu',async()=>{saveTpls(all);tpList()})};
    d.append(info,use,del);box.appendChild(d);
  }
}
function tpDraw(){
  const c=$('#tpCanvas'),g=c.getContext('2d');g.drawImage(tp.page,0,0,c.width,c.height);
  const k=c.width/Math.max(1,c.getBoundingClientRect().width||c.width);
  g.lineWidth=2*k;g.font=`bold ${13*k}px system-ui`;g.textBaseline='bottom';
  tp.fields.forEach((f,i)=>{g.strokeStyle='#2563eb';g.fillStyle='rgba(37,99,235,.15)';const x=f.x*c.width,y=f.y*c.height;g.fillRect(x,y,f.w*c.width,f.h*c.height);g.strokeRect(x,y,f.w*c.width,f.h*c.height);g.fillStyle='#2563eb';g.fillText((i+1)+'. '+f.name,x+2,y-1)});
  if(tp.from&&tp.to){g.strokeStyle='#ef4444';g.strokeRect(tp.from[0],tp.from[1],tp.to[0]-tp.from[0],tp.to[1]-tp.from[1])}
}
function tpFields(){
  const box=$('#tpFields');box.textContent='';
  tp.fields.forEach((f,i)=>{
    const d=document.createElement('div');d.className='frow';
    const n=document.createElement('b');n.textContent=i+1+'.';
    const inp=document.createElement('input');inp.type='text';inp.value=f.name;inp.setAttribute('aria-label','Tên cột '+(i+1));inp.oninput=()=>{f.name=inp.value;tpDraw()};
    const del=document.createElement('button');del.textContent='✕';del.setAttribute('aria-label','Bỏ ô '+(i+1));del.onclick=()=>{tp.fields.splice(i,1);tpFields();tpDraw()};
    d.append(n,inp,del);box.appendChild(d);
  });
  show('#tpSave',tp.fields.length>0);
}
/* trang đầu tiên của file làm tờ mẫu */
async function firstPage(file){
  let out=null;
  await eachPage([file],async pg=>{if(!out)out=pg.pdf?pg.c:cleanPhoto(pg.c)});
  return out;
}
async function tpStart(file){
  try{tp.page=await working('Đang mở tờ mẫu…',()=>firstPage(file))}catch(e){toast('Không mở được file này');return}
  tp.fields=[];tp.id=Date.now();$('#tpName').value=file.name.replace(/\.\w+$/,'').slice(0,40);
  show('#tpHome',false);show('#tpEdit');
  const c=$('#tpCanvas'),k=Math.min(1,1100/tp.page.width);c.width=Math.round(tp.page.width*k);c.height=Math.round(tp.page.height*k);
  tpFields();tpDraw();
}
$('#tpNew').onclick=async()=>{const[f]=await pickFiles('image/*,application/pdf,.pdf',false);tpStart(f)};
const tpPos=e=>{const c=$('#tpCanvas'),r=c.getBoundingClientRect();return[Math.min(c.width,Math.max(0,(e.clientX-r.left)*c.width/r.width)),Math.min(c.height,Math.max(0,(e.clientY-r.top)*c.height/r.height))]};
$('#tpCanvas').addEventListener('pointerdown',e=>{tp.from=tp.to=tpPos(e);$('#tpCanvas').setPointerCapture(e.pointerId);e.preventDefault()});
$('#tpCanvas').addEventListener('pointermove',e=>{if(tp.from){tp.to=tpPos(e);tpDraw()}});
$('#tpCanvas').addEventListener('pointerup',()=>{
  if(!tp.from)return;const c=$('#tpCanvas'),[a,b]=tp.from,[x,y]=tp.to;tp.from=null;
  if(Math.abs(x-a)>12&&Math.abs(y-b)>8){tp.fields.push({name:'Cột '+(tp.fields.length+1),x:Math.min(a,x)/c.width,y:Math.min(b,y)/c.height,w:Math.abs(x-a)/c.width,h:Math.abs(y-b)/c.height});tpFields();const last=$('#tpFields').lastChild;if(last){const i=last.querySelector('input');i.select();i.focus({preventScroll:true})}}
  tpDraw();
});
$('#tpCanvas').addEventListener('pointercancel',()=>{tp.from=null;tpDraw()});
$('#tpSave').onclick=()=>{
  const name=$('#tpName').value.trim()||'Mẫu';const all=loadTpls().filter(t=>t.id!==tp.id);
  all.unshift({id:tp.id,name,fields:tp.fields.map(f=>({...f,name:f.name.trim()||'Cột'}))});saveTpls(all.slice(0,30));toast('Đã lưu mẫu');tpList();
};
async function extract(t,files){
  const grid=[[...t.fields.map(f=>f.name),'Tệp']],low=[],previews=[null];
  await working('Đang trích dữ liệu…',async()=>{try{
    let ready_=false;
    await eachPage(files,async pg=>{
      const c=pg.pdf?pg.c:cleanPhoto(pg.c),row=[],r=grid.length;
      for(const[i,f]of t.fields.entries()){
        const x=f.x*c.width,y=f.y*c.height,w=f.w*c.width,h=f.h*c.height;
        if(pg.text){
          row.push(pg.text.filter(s=>{const cx=(s.x0+s.x1)/2,cy=(s.y0+s.y1)/2;return cx>=x&&cx<=x+w&&cy>=y&&cy<=y+h}).sort((p,q)=>Math.abs(p.y0-q.y0)>(p.y1-p.y0)*.6?p.y0-q.y0:p.x0-q.x0).map(s=>s.s).join(' ').trim());
          if(!row[i])low.push(r+','+i);
        }else{
          if(!ready_){await setPsm('6');ready_=true}const got=await readRegion(c,x,y,w,h),text=got.text.replace(/\n/g,' ');row.push(text);
          if(!text||got.conf<80)low.push(r+','+i);
        }
      }
      grid.push([...row,pg.name+(pg.pages>1?' tr.'+pg.n:'')]);
      previews.push({c:shrink(c),boxes:Object.fromEntries(t.fields.map((f,i)=>[i,f]))});
    });
  }finally{await resetPsm()}});
  openSheet({title:t.name,sheets:[{name:t.name.slice(0,28),grid,merges:[],low,previews}]});
}
async function tpApply(t){
  const files=await pickFiles('image/*,application/pdf,.pdf',true);
  show('#tpModal',false);
  try{await extract(t,files)}catch(e){toast(e.message==='load'?'Cần có mạng ở lần dùng đầu':'Không trích được từ file này')}
}
go('hForm',()=>{show('#tpModal');tpList()});

/* ================= bản ghi lịch sử từ ảnh ================= */
async function pageRecord(pg){
  const buf=await(await toBlob(pg.c,.9)).arrayBuffer();
  const quad=pg.pdf?[[0,0],[pg.c.width,0],[pg.c.width,pg.c.height],[0,pg.c.height]]:detectQuad(pg.c);
  return{quad,filter:pg.pdf?'orig':'auto',br:0,ct:0,sh:0,noInk:false,rot:0,stamps:[],masks:[],buf};
}
function thumbOf(c){const k=360/Math.max(c.width,c.height),t=document.createElement('canvas');t.width=Math.max(1,Math.round(c.width*k));t.height=Math.max(1,Math.round(c.height*k));t.getContext('2d').drawImage(c,0,0,t.width,t.height);return t.toDataURL('image/jpeg',.7)}
const allDocs=async()=>{await chain;return(await hist('readonly',s=>s.getAll())).sort((a,b)=>b.time-a.time)};

/* ================= tách xấp hồ sơ ================= */
const MARK='QUETANH-TACH';
screen('spModal','Tách xấp hồ sơ',
  `<div class="body"><div class="wrap">
   <div id="spHome"><div class="hint">Chèn tờ phân cách giữa các bộ rồi scan một lượt, app tự chia. Không có tờ phân cách thì bạn chạm vào trang đầu của mỗi bộ.</div>
     <div class="big"><button id="spPrint">⬇ Tải tờ phân cách để in</button><button class="pri" id="spFiles">Chọn ảnh hoặc PDF</button></div>
     <label class="fld">Hoặc tách một bản đã quét</label><div id="spDocs"></div></div>
   <div id="spEdit" class="hide"><label class="fld" for="spName">Tên chung cho các bộ</label><input type="text" id="spName" value="Bộ" autocomplete="off"><div class="hint" id="spInfo"></div><div class="spl" id="spPages"></div></div></div></div>`,
  `<button class="pri hide" id="spRun">Tách</button>`);
let split=[];
function spDraw(){
  const box=$('#spPages');box.textContent='';let group=0,any=false;
  split.forEach((p,i)=>{
    if(!p.mark&&(p.cut||!any)){group++;any=true}
    const b=document.createElement('button');b.className=p.mark?'off':(p.cut||i===0)?'cut':'';
    const im=document.createElement('img');im.src=p.thumb;im.alt='';
    const t=document.createElement('span');t.className='tg';t.textContent=p.mark?'Tờ phân cách':'Bộ '+group+' · trang '+(i+1);
    b.append(im,t);b.onclick=()=>{if(p.mark)p.mark=false;else p.cut=!p.cut;spDraw()};box.appendChild(b);
  });
  $('#spInfo').textContent=split.length+' trang, sẽ thành '+group+' bộ. Chạm vào trang để đặt hoặc bỏ điểm bắt đầu bộ mới.';
  $('#spRun').textContent='Tách thành '+group+' bộ';show('#spRun',group>0);
}
function spEditor(){show('#spHome',false);show('#spEdit');spDraw()}
async function spFromFiles(files){
  const list=[];
  try{
    await working('Đang đọc các trang…',async()=>{
      let next=false;
      await eachPage(files,async pg=>{
        const mark=(await findQR(pg.c,false))===MARK,rec=await pageRecord(pg);
        const p=newPage(pg.c,'s',rec.quad);p.filter=rec.filter;processPage(p);
        list.push({rec,thumb:thumbOf(p.final),mark,cut:!mark&&next});next=mark||(next&&mark);
      });
    });
  }catch(e){toast(e.message==='load'?'Cần có mạng ở lần dùng đầu':'Không đọc được file này');return}
  split=list;spEditor();
}
async function spFromDoc(r){
  const list=[];
  await working('Đang mở bản quét…',async()=>{
    let next=false;
    for(const q of r.pages){
      const p=await loadPage(q),mark=(await findQR(p.final,false).catch(()=>null))===MARK;
      list.push({rec:q,thumb:thumbOf(p.final),mark,cut:!mark&&next});next=mark;await tick();
    }
  });
  split=list;$('#spName').value=titleOf(r);spEditor();
}
async function spRun(){
  const groups=[];
  for(const p of split){if(p.mark)continue;if(p.cut||!groups.length)groups.push([]);groups[groups.length-1].push(p)}
  if(!groups.length)return;
  const base=$('#spName').value.trim()||'Bộ',now=Date.now(),ids=[];
  try{
    for(const[i,g]of groups.entries()){
      const id=now+i;ids.push(id);
      await hist('readwrite',s=>s.put({id,time:now-i,name:base+' '+(i+1),thumb:g[0].thumb,pages:g.map(p=>p.rec)}));
    }
  }catch(e){toast('Máy hết chỗ lưu');return}
  show('#spModal',false);await renderHist();
  offerUndo('Đã tạo '+ids.length+' bộ trong lịch sử',async()=>{for(const id of ids)await hist('readwrite',s=>s.delete(id));await renderHist()});
}
$('#spRun').onclick=spRun;
$('#spFiles').onclick=async()=>spFromFiles(await pickFiles('image/*,application/pdf,.pdf',true));
async function separatorPage(){
  if(!window.qrcode)await loadScript('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js');
  const q=window.qrcode(0,'M');q.addData(MARK);q.make();
  const c=document.createElement('canvas');c.width=1240;c.height=1754;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1240,1754);
  const n=q.getModuleCount(),cell=Math.floor(520/n),size=cell*n,ox=(1240-size)/2,oy=460;g.fillStyle='#000';
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))g.fillRect(ox+k*cell,oy+r*cell,cell,cell);
  g.textAlign='center';g.font='bold 76px system-ui';g.fillText('TỜ PHÂN CÁCH HỒ SƠ',620,320);
  g.font='36px system-ui';g.fillText('Đặt tờ này giữa hai bộ rồi scan liền một lượt',620,1140);g.fillText('QuétẢnh sẽ tự chia bộ và bỏ tờ này',620,1200);
  return c;
}
$('#spPrint').onclick=async()=>{
  try{const c=await separatorPage(),jp=new Uint8Array(await(await toBlob(c,.92)).arrayBuffer());saveFile(buildPdf([{w:c.width,h:c.height,d:jp}],'a4'),'to-phan-cach.pdf')}
  catch(e){toast('Cần có mạng ở lần dùng đầu')}
};
go('hSplit',async()=>{
  split=[];$('#spName').value='Bộ';show('#spModal');show('#spHome');show('#spEdit',false);show('#spRun',false);
  const box=$('#spDocs');box.textContent='';
  const docs=(await allDocs()).filter(r=>r.pages.length>1);
  if(!docs.length)box.innerHTML='<div class="hint">Chưa có bản quét nào từ 2 trang.</div>';
  for(const r of docs.slice(0,20)){
    const b=document.createElement('button');b.className='hit';const im=document.createElement('img');im.src=r.thumb;im.alt='';
    const t=document.createElement('span');t.textContent=titleOf(r);const sm=document.createElement('small');sm.textContent=r.pages.length+' trang';t.appendChild(sm);
    b.append(im,t);b.onclick=()=>spFromDoc(r);box.appendChild(b);
  }
});

/* ================= đặt tên hàng loạt ================= */
function fieldsOf(text){
  const lines=text.split('\n').map(s=>s.replace(/\s+/g,' ').trim()).filter(s=>(s.match(/\p{L}/gu)||[]).length>=4&&!/cộng h[oò]a|cộng hoà|độc lập|hạnh phúc/i.test(s));
  const kw=/^.{0,12}?(hợp đồng|phụ lục|ho[áa] đơn|hóa đơn|hoá đơn|biên bản|phiếu|đơn |giấy|quyết định|thông báo|báo giá|căn cước|bảng |tờ trình|tờ khai|công văn|kế hoạch|báo cáo|chứng nhận|đề nghị|biên lai|sơ yếu)/i;
  let loai=(lines.find(s=>kw.test(s))||lines.find(s=>s===s.toUpperCase()&&s.length>=6&&!s.includes(':'))||'').replace(/[^\p{L}\p{N} ]+/gu,' ').replace(/\s+/g,' ').trim().slice(0,50);
  if(loai)loai=loai.charAt(0).toUpperCase()+loai.slice(1).toLowerCase();
  const who=text.match(/(?:[Hh]ọ (?:và )?tên[^:\n]{0,30}|HỌ (?:VÀ )?TÊN|[Ôô]ng ?\/ ?[Bb]à|[Nn]gười (?:đề nghị|lao động|nộp(?: thuế)?|nhận))\s*:\s*((?:\p{Lu}[\p{L}]*)(?: \p{Lu}[\p{L}]*){1,5})/u)
    ||text.match(/(?:Ông|Bà)\s*:?\s+((?:\p{Lu}\p{L}*)(?: \p{Lu}\p{L}*){1,5})/u);
  const d=text.match(/ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/i)||text.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.]((?:19|20)\d{2})\b/);
  const no=text.match(/(?:^|\s)số\s*[:.]\s*(\d[\p{L}\p{N}\-\/.]{0,18})/iu);
  return{loai,ten:who?who[1].trim():'',ngay:d?d[1].padStart(2,'0')+'-'+d[2].padStart(2,'0')+'-'+d[3]:'',so:no?no[1].replace(/[\/.]+/g,'-').replace(/-+$/,''):''};
}
const safeName=s=>s.replace(/[\\/:*?"<>|\n]+/g,'-').replace(/\s+/g,' ').trim().slice(0,100);
function applyRule(rule,f,i){
  const map={'loại':f.loai,'tên':f.ten,'ngày':f.ngay,'số':f.so,'stt':String(i+1).padStart(2,'0')};
  return safeName(rule.replace(/\{([^}]+)\}/g,(_,k)=>map[k.trim().toLowerCase()]??'').replace(/(\s*-\s*){2,}/g,' - ').replace(/^[\s\-_]+|[\s\-_]+$/g,''));
}
screen('rnModal','Đặt tên hàng loạt',
  `<div class="body"><div class="wrap">
   <label class="fld" for="rnRule">Quy tắc đặt tên</label><input type="text" id="rnRule" autocomplete="off">
   <div class="hint">Dùng được: {loại} {tên} {ngày} {số} {stt}</div>
   <div class="line"><button id="rnDocs">Bản quét trong máy</button><button id="rnFiles">Chọn file PDF, ảnh</button></div>
   <div class="line"><button id="rnAll">Chọn hết</button><button id="rnNone">Bỏ chọn</button></div>
   <div id="rnList"></div></div></div>`,
  `<button id="rnRead" class="pri">Đề xuất tên</button><button id="rnApply">Áp dụng</button>`);
let rn={files:false,items:[]};
function rnDraw(){
  const box=$('#rnList');box.textContent='';
  if(!rn.items.length)box.innerHTML='<div class="hint">Chưa có gì để đặt tên.</div>';
  for(const it of rn.items){
    const d=document.createElement('div');d.className='rrow';
    const ck=document.createElement('input');ck.type='checkbox';ck.checked=it.on;ck.onchange=()=>it.on=ck.checked;
    d.appendChild(ck);
    if(it.thumb){const im=document.createElement('img');im.src=it.thumb;im.alt='';d.appendChild(im)}
    const mid=document.createElement('div'),inp=document.createElement('input');inp.type='text';inp.value=it.name;inp.setAttribute('aria-label','Tên mới');inp.oninput=()=>it.name=inp.value;
    const sm=document.createElement('small');sm.textContent=it.old;mid.append(inp,sm);d.appendChild(mid);box.appendChild(d);
  }
}
async function rnLoadDocs(){
  rn={files:false,items:(await allDocs()).slice(0,100).map(r=>({id:r.id,rec:r,thumb:r.thumb,old:titleOf(r),name:titleOf(r),on:!r.name}))};rnDraw();
}
/* chữ của một bản quét (trang đầu), dùng lại nếu đã đọc */
async function docText(r,allPages){
  if(r.text&&(allPages?r.textAll:true))return r.text;
  let out='';
  for(const q of allPages?r.pages:r.pages.slice(0,1)){const p=await loadPage(q);out+=(await readPage(p,false)).text+'\n';await tick()}
  r.text=out.trim();r.textAll=allPages||r.pages.length===1;
  const fresh=await hist('readonly',s=>s.get(r.id));
  if(fresh){fresh.text=r.text;fresh.textAll=r.textAll;await hist('readwrite',s=>s.put(fresh))}
  return r.text;
}
async function fileText(f){
  let out='';
  await eachPage([f],async pg=>{
    if(out)return;
    if(pg.text){const lines=[...pg.text].sort((a,b)=>Math.abs(a.y0-b.y0)>(a.y1-a.y0)*.6?a.y0-b.y0:a.x0-b.x0);let y=null;for(const s of lines){out+=y===null?'':Math.abs(s.y0-y)>(s.y1-s.y0)*.6?'\n':' ';out+=s.s;y=s.y0}}
    else{const p=newPage(pg.c,'r');processPage(p);out=(await readPage(p,false)).text||' '}
  });
  return out;
}
async function rnRead(){
  const rule=$('#rnRule').value.trim()||'{loại} - {tên} - {ngày}';
  try{localStorage.setItem('qa_rule',rule)}catch(e){}
  const list=rn.items.filter(x=>x.on);if(!list.length){toast('Chọn ít nhất một mục');return}
  let miss=0;
  try{
    await working('Đang đọc…',async()=>{
      for(const[i,it]of list.entries()){
        progress('Đang đọc '+(i+1)+'/'+list.length);await tick();
        const text=it.file?await fileText(it.file):await docText(it.rec,false),f=fieldsOf(text),name=(f.loai||f.ten||f.so)?applyRule(rule,f,i):'';
        if(name)it.name=name;else miss++;
      }
    });
  }catch(e){toast('Không đọc được. Lần đầu cần có mạng');return}
  rnDraw();toast(miss?miss+' mục không đọc ra, giữ tên cũ':'Đã đề xuất, hãy soát lại rồi Áp dụng');
}
async function rnApply(){
  const list=rn.items.filter(x=>x.on&&x.name.trim());if(!list.length){toast('Chọn ít nhất một mục');return}
  if(rn.files){
    const used=new Set(),out=[];
    for(const it of list){
      const ext=(it.file.name.match(/\.\w+$/)||[''])[0];let base=safeName(it.name).replace(/\.\w{2,4}$/,'')||'file',n=base+ext;
      for(let k=2;used.has(n.toLowerCase());k++)n=base+'-'+k+ext;used.add(n.toLowerCase());
      out.push([n,new Uint8Array(await it.file.arrayBuffer())]);
    }
    saveFile(out.length===1?new Blob([out[0][1]],{type:list[0].file.type}):zip(out,'application/zip'),out.length===1?out[0][0]:'da-doi-ten-'+stamp_().slice(5,13)+'.zip');
    return;
  }
  await chain;const old=[];
  for(const it of list){
    const r=await hist('readonly',s=>s.get(it.id));if(!r)continue;
    old.push([it.id,r.name]);r.name=safeName(it.name);await hist('readwrite',s=>s.put(r));
  }
  show('#rnModal',false);await renderHist();
  offerUndo('Đã đổi tên '+old.length+' bản',async()=>{for(const[id,name]of old){const r=await hist('readonly',s=>s.get(id));if(r){r.name=name;await hist('readwrite',s=>s.put(r))}}await renderHist()});
}
$('#rnDocs').onclick=rnLoadDocs;
$('#rnFiles').onclick=async()=>{const f=await pickFiles('image/*,application/pdf,.pdf',true);rn={files:true,items:f.map(x=>({file:x,old:x.name,name:x.name.replace(/\.\w+$/,''),on:true}))};rnDraw()};
$('#rnAll').onclick=()=>{rn.items.forEach(x=>x.on=true);rnDraw()};$('#rnNone').onclick=()=>{rn.items.forEach(x=>x.on=false);rnDraw()};
$('#rnRead').onclick=rnRead;$('#rnApply').onclick=rnApply;
go('hRename',()=>{let rule='';try{rule=localStorage.getItem('qa_rule')||''}catch(e){}$('#rnRule').value=rule||'{loại} - {tên} - {ngày}';show('#rnModal');rnLoadDocs()});

/* ================= tìm trong giấy tờ ================= */
screen('fdModal','Tìm trong giấy tờ',
  `<div class="body"><div class="wrap"><input type="text" id="fdQ" placeholder="Gõ tên người, số hợp đồng…" aria-label="Từ cần tìm" autocomplete="off"><div class="big"><button id="fdIndex" class="pri hide"></button></div><div class="hint" id="fdInfo"></div><div id="fdList"></div></div></div>`);
let found=[];
function fdDraw(){
  const key=plain($('#fdQ').value.trim()),box=$('#fdList');box.textContent='';
  const todo=found.filter(r=>!r.textAll).length;
  show('#fdIndex',todo>0);$('#fdIndex').textContent='Đọc nội dung '+todo+' bản chưa đọc';
  if(!key){$('#fdInfo').textContent=(found.length-todo)+'/'+found.length+' bản đã tìm được theo nội dung.';return}
  let n=0;
  for(const r of found){
    const title=titleOf(r),text=(r.text||'').replace(/\s+/g,' '),flat=plain(text),at=flat.indexOf(key);
    if(at<0&&!plain(title).includes(key))continue;n++;
    const b=document.createElement('button');b.className='hit';const im=document.createElement('img');im.src=r.thumb;im.alt='';
    const t=document.createElement('span');t.textContent=title;
    if(at>=0){
      /* bỏ dấu làm lệch độ dài nếu chữ ở dạng tổ hợp, nên chuẩn hoá trước khi cắt đoạn */
      const src=text.normalize('NFC'),sm=document.createElement('small'),mk=document.createElement('mark');
      mk.textContent=src.slice(at,at+key.length);sm.append('…'+src.slice(Math.max(0,at-35),at),mk,src.slice(at+key.length,at+key.length+45)+'…');t.appendChild(sm);
    }
    b.append(im,t);b.onclick=()=>{show('#fdModal',false);openDoc(r.id)};box.appendChild(b);
  }
  $('#fdInfo').textContent=n?'Thấy '+n+' bản.':'Không thấy.'+(todo?' Còn '+todo+' bản chưa đọc nội dung.':'');
}
$('#fdQ').oninput=fdDraw;
$('#fdIndex').onclick=async()=>{
  const todo=found.filter(r=>!r.textAll);
  try{await working('Đang đọc…',async()=>{for(const[i,r]of todo.entries()){progress('Đang đọc bản '+(i+1)+'/'+todo.length);await docText(r,true)}})}
  catch(e){toast('Không đọc được. Lần đầu cần có mạng')}
  await renderHist();fdDraw();
};
go('hFind',async()=>{found=await allDocs();$('#fdQ').value='';show('#fdModal');fdDraw()});

/* ================= PDF tìm được chữ ================= */
const CDN='https://cdn.jsdelivr.net/npm/';
let fontP=null;
const textTools=()=>fontP||(fontP=(async()=>{
  if(!window.PDFLib)await loadScript(CDN+'pdf-lib@1.17.1/dist/pdf-lib.min.js');
  if(!window.fontkit)await loadScript(CDN+'@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js');
  const r=await fetch(CDN+'dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans.ttf');if(!r.ok)throw new Error('load');
  return await r.arrayBuffer();
})().catch(e=>{fontP=null;throw new Error('load')}));
const textWords=new WeakMap();
async function wordsOfPage(p){
  let got=textWords.get(p.final);if(got)return got;
  const worker=await getOcr(false),img=ocrImage(p,'gray'),{data}=await worker.recognize(img);
  const kx=p.final.width/(img.width-40),ky=p.final.height/(img.height-40);
  got=(data.words||[]).filter(w=>w.text.trim()).map(w=>({s:w.text.normalize('NFC'),x:(w.bbox.x0-20)*kx,y:(w.bbox.y1-20)*ky,w:(w.bbox.x1-w.bbox.x0)*kx,h:(w.bbox.y1-w.bbox.y0)*ky}));
  textWords.set(p.final,got);return got;
}
/* ảnh trang như PDF thường, thêm lớp chữ trong suốt đúng vị trí */
window.searchablePdf=async function(imgs,list,pm){
  const bytes=await textTools(),{PDFDocument}=window.PDFLib,doc=await PDFDocument.create();
  doc.registerFontkit(window.fontkit);const font=await doc.embedFont(bytes,{subset:true});
  const chars=new Set(font.getCharacterSet());
  for(const[i,im]of imgs.entries()){
    const jpg=await doc.embedJpg(im.d);let PW,PH,dw,dh;
    if(pm==='fit'){PW=dw=im.w*.48;PH=dh=im.h*.48}
    else{const land=im.w>im.h;PW=land?842:595;PH=land?595:842;const k=Math.min(PW/im.w,PH/im.h);dw=im.w*k;dh=im.h*k}
    const ox=(PW-dw)/2,oy=(PH-dh)/2,page=doc.addPage([PW,PH]),k=dw/im.w;
    page.drawImage(jpg,{x:ox,y:oy,width:dw,height:dh});
    for(const w of await wordsOfPage(list[i])){
      const s=[...w.s].filter(c=>chars.has(c.codePointAt(0))).join('');if(!s)continue;
      const size=Math.max(2,Math.min(w.h*k*1.05,w.w*k/Math.max(.1,font.widthOfTextAtSize(s,1))));
      page.drawText(s,{x:ox+w.x*k,y:oy+dh-w.y*k,size,font,opacity:0});
    }
  }
  return new Blob([await doc.save()],{type:'application/pdf'});
};
$('#pageOpt').insertAdjacentHTML('afterend','<label class="ck" id="searchOpt"><input type="checkbox" id="ckSearch"> PDF tìm được chữ (lâu hơn)</label>');
$('#ckSearch').onchange=prepare;

Object.assign(OF,{tableFromPage,tables,extract,fieldsOf,applyRule,separatorPage,spFromFiles,spRun,getSplit:()=>split,docText,tpStart,MARK});
})();
