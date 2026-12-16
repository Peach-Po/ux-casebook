'use strict';
const fs=require('node:fs'),path=require('node:path');
const assets=path.resolve(__dirname,'../assets');
const read=f=>fs.readFileSync(path.join(assets,f),'utf8');
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const str=s=>typeof s==='string'&&s.trim().length;
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const n=i=>String(i).padStart(2,'0');
const fmt=v=>Number(v.toFixed(3))+' s';
const ink=(s,part)=>part?esc(s).replace(esc(part),()=>'<em>'+esc(part)+'</em>'):esc(s);
const ranges={cover:[0,3],style:[2,2],sequence:[2,3],decisions:[2,3],timeline:[2,5],compare:[3,3],flow:[3,5]};
const tones={cover:1,decisions:1,timeline:1,flow:1};
const join=parts=>parts.filter(Boolean).join('\n');
const color=s=>/^#[0-9a-f]{6}$/i.test(s);
const types={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm'};
function build(file,onlyText=false){
 const cfg=JSON.parse(fs.readFileSync(file,'utf8')),dir=path.dirname(path.resolve(file)),seq=cfg.pages;
 check(str(cfg.project)&&Array.isArray(seq)&&seq.length,'需要 project 与非空 pages');
 const media=new Map(), extras=new Map(), seen=new Set();
 function asset(k,video=false){
   check(str(k)&&Object.hasOwn(cfg.media||{},k),'未登记素材 '+k);
   const spec=cfg.media[k];check(str(spec),'素材路径应为字符串 '+k);
   const loc=path.resolve(dir,spec),mime=types[path.extname(loc).toLowerCase()];
   check(mime&&mime.startsWith(video?'video/':'image/'),'无效媒体格式 '+k);
   if(!media.has(k)){
     check(fs.existsSync(loc)&&fs.statSync(loc).isFile()&&fs.statSync(loc).size>0,'素材缺失 '+spec);
     media.set(k,{id:'source'+media.size,src:'data:'+mime+';base64,'+fs.readFileSync(loc).toString('base64')});
   }
   return media.get(k);
 }
 function keep(k,movie){
   const a=asset(k,movie);
   if(!seen.has(k)&&!extras.has(k)){seen.add(k);extras.set(k,(movie?'<video preload="none"':'<img alt=""')+' hidden id="'+a.id+'" src="'+a.src+'">'+(movie?'</video>':''));}
   return a.id;
 }
 const custom=Object.entries(cfg.theme||{}).map(([k,v])=>{check(['day','night'].includes(k)&&color(v),'主题仅支持 day / night，颜色须为 #RRGGBB');return '--'+k+':'+v}).join(';');
 let chapter=0;
 const text=[cfg.project],sheets=[];
 for(const [i,p] of seq.entries()){
   const id=n(i+1),t=p.type,rows=p.items||[],count=rows.length,err=m=>'第 '+id+' 页 '+m;
   check(str(p.title)&&str(p.label),err('需要 title 与 label'));
   const label=esc(p.label),con=p.conclusion||'',summary=Array.isArray(p.stats)?p.stats:[];
   if(t!=='cover')chapter++;
   const lt=x=>[x.label,x.text,x.ai?'AI　'+x.ai:null,x.choice?'我的取舍　'+x.choice:null].filter(Boolean).join('\n');
   text.push(join([id+'　'+p.label,p.title.replaceAll('\n',''),'',p.lead,(p.notes||rows.map(lt).join('\n\n')),
     p.tracks?.map(a=>a.label+'　'+fmt(a.start)+' 开始，持续 '+fmt(a.duration)).join('\n'),
     summary.map(a=>a.value+' '+a.label).join('　'),p.footer,con]));
   if(onlyText)continue;
   check(Object.hasOwn(ranges,t),err('不支持的页面 '+t));
   const [lo,hi]=ranges[t];
   check(Array.isArray(rows)&&count>=lo&&count<=hi,err('items 数量须在 '+lo+' 到 '+hi+' 之间'));
   if(p.accent)check((t==='flow'?con:p.title).includes(p.accent),err('accent 未匹配原文'));
   check(!p.tone||['light','dark'].includes(p.tone),err('tone 须为 light 或 dark'));
   const dark=p.tone?p.tone==='dark':tones[t];
   check(!p.lead||!['style','flow'].includes(t),err('style 和 flow 请把 lead 写进 items 或 notes'));
   check(!summary.length||t==='flow'&&summary.length<=3,err('stats 只用于尾页，最多三组'));
   const style='--count:'+Math.max(1,count);
   const top='<header><div class="start">'+(cfg.brand?'<strong>'+esc(cfg.brand)+'</strong>':'')+esc(cfg.project)+'</div><div class="folio"><span>'+esc(p.category||p.label)+'</span><i>'+id+'　/　'+n(seq.length)+'</i></div></header>';
   if(summary.length)summary.forEach(a=>check((str(a.value)||Number.isFinite(a.value))&&str(a.label),err('stats 需要 value 和 label')));
   const title='<div class="heading"><div class="label">'+(t==='cover'?'':n(chapter)+'　 /　')+label+'</div><h1>'+ink(p.title,t==='flow'?null:p.accent)+'</h1></div>';
   const lead=p.lead?'<p>'+esc(p.lead)+'</p>':'';
   const nav='<footer><div>'+esc(p.footer)+'</div><small>'+esc(p.tag)+'</small></footer>';
   const stats=summary.length?'<div class="stats">'+summary.map(a=>'<span><b>'+esc(a.value)+'</b>'+esc(a.label)+'</span>').join('')+'</div>':'';
   const head='<div class="head">'+title+lead+stats+'</div>';
   const frame=(k,alt,full)=>{
     check(str(k),err('缺图 '+alt));const a=asset(k),img=seen.has(k)?'data-ref="'+a.id+'"':'id="'+a.id+'" src="'+a.src+'"';seen.add(k);
     return '<button class="deck" type="button" aria-label="放大 '+esc(alt)+'"'+(full?' data-full="'+keep(full,false)+'"':'')+'><img alt="'+esc(alt)+'" '+img+'></button>';
   };
   const pic=a=>frame(a.image,a.label,a.full);
   const name=(a,j)=>'<h3><span class="idx">'+n(j+1)+'</span>'+esc(a.label)+'</h3>';
   const list=fn=>rows.map((a,j)=>{
     check(str(a.label),err('第 '+(j+1)+' 项缺少 label'));
     return '<div class="item">'+fn(a,j)+'</div>';
   }).join('');
   const pair=(k,s)=>'<div class="pair"><b>'+k+'</b><p>'+esc(s)+'</p></div>';
   const para=s=>'<p>'+esc(s)+'</p>';
   let body;
   if(t==='cover'||t==='style'){
     let left=title+lead;
     if(t==='cover'&&count)left+='<div class="thumbs">'+list((a,j)=>pic(a)+name(a,j))+'</div>';
     if(t==='style'){
       left+=list(a=>{check(str(a.text),err('缺少说明'));return '<div class="point"><h3>'+esc(a.label)+'</h3>'+para(a.text)+'</div>'});
       if(p.palette?.length){
         check(p.palette.length<=4,err('最多四种色样'));
         left+='<div class="palette">'+p.palette.map(s=>{
           check(color(s.color)&&str(s.label),err('色样需要 color 和 label'));
           return '<span><i style="background:'+s.color+'"></i>'+esc(s.label)+'</span>';
         }).join('')+'</div>';
       }
     }
     body='<div>'+left+'</div><div class="hero">'+frame(p.hero,p.alt||p.title,p.full)+'</div>';
   }else if(t==='compare'){
     const candidate=a=>pic(a)+'<p><b>'+esc(a.label)+'</b>'+esc(a.text)+'</p>';
     rows.forEach(a=>check(str(a.label),err('缺少方案名称')));
     body=head+'<div class="pairing"><div class="alt">'+rows.slice(0,2).map(a=>'<div class="item">'+candidate(a)+'</div>').join('')+'</div><div class="chosen">'+candidate(rows[2])+'</div></div>';
   }else{
     body=head+'<div class="row">'+list((a,j)=>{
       let rest='';
       if(t==='decisions'||t==='flow'){
         check(str(a.choice)&&!!(str(a.ai)||str(a.text)),err('取舍需要 ai 或 text，以及 choice'));
         if(t==='decisions')rest=pair(a.ai?'AI 实现':'尝试',a.ai||a.text)+pair('我的取舍',a.choice);
         if(t==='flow')rest=para(a.ai?'AI '+a.ai:a.text)+para(a.choice);
       }else if(t==='sequence'){
         check(str(a.text),err('状态需要 text'));rest=para(a.text);
       }
       return pic(a)+name(a,j)+rest;
     })+'</div>';
     if(t==='timeline'){
       const tr=p.tracks;
       check(Array.isArray(tr)&&tr.length>0&&tr.length<=5,err('需 1–5 条真实时间轨'));
       tr.forEach(a=>check(str(a.label)&&Number.isFinite(a.start)&&a.start>=0&&Number.isFinite(a.duration)&&a.duration>0,err('检查时间轨起点和时长')));
       const total=Math.max(...tr.map(a=>a.start+a.duration));
       body+='<div class="timing"><div class="line keys"><span>动作</span><span>开始时间</span><span class="space">0 s<span>'+fmt(total)+'</span></span></div>'+tr.map(a=>{
          const l=a.start*100/total,w=a.duration*100/total;
          return '<div class="line"><div>'+esc(a.label)+'</div><div>'+fmt(a.start)+'</div><div class="bar"><i class="'+(w<9?'slim':'')+(l+w>88&&w<9?' reverse':'')+'" style="left:'+l+'%;width:'+w+'%"><small>'+fmt(a.duration)+'</small></i></div></div>';
       }).join('')+'</div>';
     }
     if(t==='flow'){
       check(str(con),err('需要一句 conclusion'));
       body+='<div class="conclusion">'+ink(con,p.accent)+'</div>';
     }
   }
   const play=p.video?'<button class="play" data-caption="'+label+'" data-video="'+keep(p.video,true)+'">播放动效　▷</button>':'';
   sheets.push('<div class="sheet"><section class="page '+t+(dark?' dark':'')+'" style="'+style+'">'+top+'<div class="body">'+body+'</div>'+nav+play+'</section></div>');
 }
 const html=onlyText?'':'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; media-src data:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'"><title>'+esc(cfg.project)+'</title><style>'+read('book.css')+'</style><body style="'+custom+'"><main>'+sheets.join('')+'</main><div hidden>'+[...extras.values()].join('')+'</div><div role="dialog" class="viewer" aria-modal="true" aria-label="原型细节" hidden><img hidden alt=""><video hidden controls playsinline></video><nav><button id="prev">上一张</button><span id="detail"></span><button id="next">下一张</button><button id="rate">半速</button><button id="exit">关闭</button></nav></div><script>'+read('reader.js')+'</script></body></html>';
 return {html,text:text.join('\n\n\n')+'\n',cfg};
}
module.exports={build};
