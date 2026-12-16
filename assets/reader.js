(() => {
 const $=s=>document.querySelector(s), q=s=>[...document.querySelectorAll(s)];
 q('img[data-ref]').forEach(im=>im.src=document.getElementById(im.dataset.ref).src);
 const fit=()=>document.documentElement.style.setProperty('--s',Math.min(1.15,(document.documentElement.clientWidth-(innerWidth>780?32:0))/1920));
 if(!new URLSearchParams(location.search).has('print')){document.body.classList.add('reader');fit();addEventListener('resize',fit);new ResizeObserver(fit).observe(document.documentElement)}
 const panel=$('.viewer'), big=$('.viewer img'), clip=$('.viewer video'), caption=$('#detail'), speed=$('#rate'), prev=$('#prev'), next=$('#next'), quit=$('#exit');
 let cursor, group, origin, movie;
 function change(delta){
   cursor=(cursor+delta+group.length)%group.length;
   let media=group[cursor];
   big.src=media.dataset.full?$('#'+media.dataset.full).src:media.querySelector('img').src;
   big.alt=media.querySelector('img').alt;
   caption.textContent=big.alt+'  '+(cursor+1)+' / '+group.length;
 }
 function open(button){
   origin=button;movie=button.classList.contains('play');
   group=[...button.closest('.page').querySelectorAll('.deck')];cursor=group.indexOf(button);
   big.hidden=movie;prev.hidden=next.hidden=movie||group.length<2;
   clip.hidden=speed.hidden=!movie;panel.hidden=false;
   $('main').inert=true;document.body.style.overflow='hidden';quit.focus();
   if(movie){caption.textContent=button.dataset.caption;clip.src=$('#'+button.dataset.video).src;clip.playbackRate=1;speed.textContent='半速';clip.play().catch(()=>{});}
   else change(0);
 }
 function close(){
   clip.pause();clip.removeAttribute('src');clip.load();big.removeAttribute('src');panel.hidden=true;
   $('main').inert=false;document.body.style.overflow='';origin.focus({preventScroll:true});
 }
 q('.deck,.play').forEach(b=>b.addEventListener('click',()=>open(b)));
 quit.onclick=close;panel.onclick=e=>{if(e.target===panel)close()};
 speed.onclick=()=>{clip.playbackRate=clip.playbackRate===1?.5:1;speed.textContent=clip.playbackRate===1?'半速':'原速'};
 prev.onclick=()=>change(-1);next.onclick=()=>change(1);
 document.addEventListener('keydown',e=>{if(panel.hidden)return;if(e.key==='Escape')close();
   else if(!movie&&e.key==='ArrowLeft')change(-1);else if(!movie&&e.key==='ArrowRight')change(1)});
})();
