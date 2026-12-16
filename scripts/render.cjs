#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {build}=require('./book.cjs');
const [file,dir,option='--full']=process.argv.slice(2);
if(!file||!dir||!['--full','--text','--html','--preview'].includes(option)){
 console.error('node scripts/render.cjs case.json NEW_DIR [--full|--preview|--html|--text]');process.exit(2);
}
const out=path.resolve(dir),dest=f=>path.join(out,f),save=(name,data)=>fs.writeFileSync(dest(name),data,{flag:'wx'});
function dep(...names){
 const roots=[process.cwd(),__dirname,path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node')];
 for(const n of names)for(const base of roots){
  let filename;try{filename=require.resolve(n,{paths:[base]})}catch{continue}
  return require(filename);
 }
 throw Error('未找到 '+names.join(' 或 ')+'。请使用含依赖的 Node 环境，或在项目工作目录提供依赖。');
}
const safe=s=>s.replace(/[\u0000-\u001f\/\\:*?"<>|]/g,'').replace(/\s/g,'').slice(0,44)||'作品页';
const id=i=>String(i+1).padStart(2,'0');
async function exportPDF(raw,book){
 const {PDFDocument,PDFName,PDFHexString}=dep('pdf-lib');
 const doc=await PDFDocument.load(raw),pages=doc.getPages(),ctx=doc.context;
 assert.equal(pages.length,book.pages.length,'PDF 页数异常');
 doc.setTitle(book.project);doc.setSubject('UX 设计复盘');
 const parent=ctx.nextRef(),refs=pages.map(()=>ctx.nextRef());
 pages.forEach((p,i)=>{
   p.node.delete(PDFName.of('Annots'));
   let data={Title:PDFHexString.fromText(id(i)+'  '+book.pages[i].title.replaceAll('\n','')),Parent:parent,Dest:[p.ref,'Fit']};
   if(i)data.Prev=refs[i-1];if(i<pages.length-1)data.Next=refs[i+1];ctx.assign(refs[i],ctx.obj(data));
 });
 ctx.assign(parent,ctx.obj({Type:'Outlines',First:refs[0],Last:refs.at(-1),Count:refs.length}));
 doc.catalog.set(PDFName.of('Outlines'),parent);
 const b=await doc.save();assert.equal((await PDFDocument.load(b)).getPageCount(),pages.length);save('作品集.pdf',b);
}
async function archive(shots){
 const {PNG}=dep('pngjs'),Zip=dep('jszip'),zip=new Zip();
 const batch=12;
 for(let n=0;n<shots.length;n+=batch){
   const part=shots.slice(n,n+batch),pixels=Buffer.alloc(2880*1620*4*part.length);
   for(const [i,f] of part.entries()){
     const b=fs.readFileSync(dest(f)),p=PNG.sync.read(b);
     assert(p.width===2880&&p.height===1620,'PNG 尺寸异常');
     p.data.copy(pixels,i*2880*1620*4);zip.file(path.basename(f),b);
   }
   const png=PNG.sync.write({width:2880,height:1620*part.length,data:pixels},{colorType:2});
   save('作品集长图'+(shots.length>batch?'-'+id(n/batch):'')+'.png',png);
 }
 const buf=await zip.generateAsync({type:'nodebuffer',compression:'STORE'});
 assert.equal(Object.keys((await Zip.loadAsync(buf,{checkCRC32:true})).files).length,shots.length);save('高清图片.zip',buf);
}
async function checkReader(browser,book){
 const p=await browser.newPage({viewport:{width:1250,height:765}});
 p.setDefaultTimeout(6500);
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(pathToFileURL(dest('图文对照版.html')).href);
 assert.equal(await p.locator('.reader .page').count(),book.pages.length);
 for(const section of await p.locator('.page').all()){
   const buttons=section.locator('.deck');
   if(!await buttons.count())continue;
   await buttons.first().click();await p.locator('.viewer img').evaluate(i=>i.decode());
   if(await buttons.count()>1){await p.keyboard.press('ArrowRight');await p.locator('.viewer img').evaluate(i=>i.decode());await p.keyboard.press('ArrowLeft')}
   await p.keyboard.press('Escape');assert(await p.isHidden('.viewer'));
 }
 for(const play of await p.locator('.play').all()){
   await play.click();
   await p.waitForFunction(()=>document.querySelector('.viewer video').currentTime>0);
   await p.locator('#rate').click();assert.equal(await p.locator('.viewer video').evaluate(v=>v.playbackRate),.5);
   await p.locator('#exit').click();
 }
 await p.setViewportSize({width:390,height:844});
 await p.waitForFunction(()=>Math.abs(document.querySelector('.page').getBoundingClientRect().width-390)<2&&document.documentElement.scrollWidth<=innerWidth+1);
 assert.deepEqual(errs,[]);await p.close();
}
async function main(){
 if(fs.existsSync(out)&&fs.readdirSync(out).length)throw Error('请选择新的导出目录，保留已确认版本');
 const {html,text,cfg}=build(file,option==='--text');
 fs.mkdirSync(out,{recursive:true});save('设计复盘.txt',text);
 if(option==='--text')return;
 save('图文对照版.html',html);
 if(option==='--html')return;
 const {chromium}=dep('playwright','playwright-core');
 const exe=[process.env.CASEBOOK_CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium',chromium.executablePath()].find(f=>f&&fs.existsSync(f));
 if(!exe)throw Error('请通过 CASEBOOK_CHROME 指向本机 Chrome 或 Chromium');
 const full=option==='--full',browser=await chromium.launch({executablePath:exe,headless:true});
 try{
   const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:full?1.5:.625});
   await p.goto(pathToFileURL(dest('图文对照版.html')).href+'?print=1');
   await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.src).map(i=>i.decode()))});
   const problems=await p.evaluate(()=>{
     const errors=[];
     document.querySelectorAll('.page').forEach((s,k)=>{
       const record=(m,e)=>errors.push((k+1)+' 页 '+m+' '+e.innerText.replace(/\n/g,' ').slice(0,24));
       const B=s.querySelector('.body').getBoundingClientRect(),H=s.querySelector('.head');
       for(const e of s.querySelectorAll('header,footer,.body,.heading,.item,h1,h3,p,.point,.stats,.conclusion,.label,.timing,.bar,.keys,.hero,.start,.palette,.head')){
          const box=e.getBoundingClientRect(),parent=e.parentElement;
          if(e.scrollWidth>e.clientWidth+3&& !e.matches('.bar'))record('横向溢出',e);
          if(e.closest('.body')&&box.bottom>B.bottom+1)record('超出内容区',e);
          if(e.matches('.head,header,footer,.item')&&e.scrollHeight>e.clientHeight+3)record('纵向溢出',e);
          if(H&&e.matches('.heading,.head>p,.stats')&&box.bottom>H.getBoundingClientRect().bottom-8)record('标题区过高',e);
          if(e.matches('.flow .item')&&box.bottom>s.querySelector('.conclusion').getBoundingClientRect().top-15)record('步骤与结语太近',e);
          if(e.matches('.compare .alt .item')&&box.height>319)record('备选说明过长',e);
          if(e.matches('.body>div:first-child')&&box.top<B.top-1)record('超出内容区',e);
          if(e.matches('.pair p')&&box.width<80)record('文字区过窄',parent);
       }
       const ft=s.querySelector('footer>div');
       if(ft.getBoundingClientRect().height>58)record('页脚过长',ft);
     });
     return [...new Set(errors)];
   });
   const shots=[],folder=full?'高清图片':'预览';
   fs.mkdirSync(dest(folder));
   for(let i=0;i<cfg.pages.length;i++){
     const f=folder+'/'+id(i)+'-'+safe(cfg.pages[i].label)+'.png';
     await p.locator('.page').nth(i).screenshot({path:dest(f),timeout:16000});shots.push(f);
   }
   if(problems.length)throw Error('请查看预览、精简或重排后再交付\n'+problems.join('\n'));
   if(full){
     await exportPDF(await p.pdf({preferCSSPageSize:true,printBackground:true,tagged:true}),cfg);
     await checkReader(browser,cfg);
   }
   await browser.close();
   if(full)await archive(shots);
   console.log('已核对 '+shots.length+' 页'+(full?'、原图交互、回放入口、PDF 及图包':'预览'));
 }finally{if(browser.isConnected())await browser.close()}
}
main().then(()=>console.log(out)).catch(e=>{console.error(e.message);process.exitCode=1});
