/* module: AI voice orb — a Cortana-style interactive circle on the home screen. Tap, speak, get the answer (text / voice / web / video) in a panel under it. Uses the learner's own AI key (see m_ai.js). */
(()=>{
const R=window.RM2,{esc,D,ST}=R;
const EN={en:'English',fa:'Persian',ar:'Arabic',az:'Azerbaijani',de:'German',es:'Spanish',fr:'French',hi:'Hindi',it:'Italian',ja:'Japanese',ko:'Korean',pt:'Portuguese',ru:'Russian',tr:'Turkish',zh:'Chinese'};
const TX={
 fa:{hint:'برای صحبت کردن لمس کن',listen:'در حال گوش دادن…',think:'در حال فکر کردن…',speak:'در حال پاسخ…',practice:'🎯 تمرین مکالمه',ask:'🗣 سؤال بپرس',loading:'در حال آماده‌سازی…',nomedia:'مورد آزاد و مناسبی پیدا نشد.',ph:'یا اینجا بنویس…',nokey:'برای استفاده، کلید API هوش مصنوعی را وارد کن.',setkey:'🔑 تنظیم کلید',nomic:'میکروفون/تشخیص گفتار در این مرورگر پشتیبانی نمی‌شود؛ بنویس.',err:'خطا در ارتباط',you:'تو',again:'🔁 دوباره',reset:'🗑 جدید',openweb:'باز کردن در مرورگر',openvid:'جستجوی ویدیو در YouTube',noheard:'چیزی نشنیدم، دوباره امتحان کن.',mic:'دسترسی میکروفون داده نشد؛ از نماد قفل کنار آدرس، میکروفون را Allow کن.',insec:'میکروفون فقط روی آدرس https کار می‌کند، ولی این صفحه از فایل محلی (content://) باز شده. نسخهٔ آنلاین (GitHub Pages) را در Chrome باز کن؛ تا آن موقع می‌توانی بنویسی.',full:'🤖 دستیار کامل'},
 en:{hint:'Tap to talk',listen:'Listening…',think:'Thinking…',speak:'Speaking…',practice:'🎯 Practice',ask:'🗣 Ask',loading:'Preparing…',nomedia:'No suitable free item found.',ph:'or type here…',nokey:'Add your AI API key to use this.',setkey:'🔑 Set key',nomic:'Speech recognition is not supported in this browser; type instead.',err:'Connection error',you:'You',again:'🔁 Again',reset:'🗑 New',openweb:'Open in browser',openvid:'Search videos on YouTube',noheard:"Didn't catch that, try again.",mic:'Microphone access was denied; tap the lock icon next to the address and allow the microphone.',insec:'The microphone only works on https, but this page was opened from a local file (content://). Open the online version (GitHub Pages) in Chrome; meanwhile you can type.',full:'🤖 Full assistant'}};
const tl=()=>TX[R.uil&&R.uil()]||TX.en;
let hist=[],mode='practice',state='idle',rec=null,last=null,box=null;
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const ttsL=l=>(D.P[l]||{}).tts||l;
const inf=(y,m)=>({you:y,say:'',blocks:[{t:'text',md:m}]});
const fmt=x=>esc(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');
function sys(){const s=EN[ST.src]||'English',t=EN[ST.tgt]||'English',lv=R.aiLevel?R.aiLevel():'A1',sp=mode==='practice'?t:s;
  const role=`You are the learner's personal language partner, coach and tutor inside a language-learning app. The learner speaks ${s} and is learning ${t} (level about ${lv}).`;
  const m=mode==='practice'?` Conversation practice: hold a natural conversation in ${t} at level ${lv}; if the learner made a mistake, add a text block with a short correction in ${s} starting with "Tip:".`:` Answer in ${s}; give ${t} examples only when useful, each with a short translation.`;
  return role+m+` Reply with ONLY one JSON object (no markdown fences): {"say":"...","blocks":[...]}. "say" is what you speak aloud: at most 2 short plain sentences in ${sp}, no emoji. "blocks" holds 1-3 items; YOU decide which formats best answer the request, and the app shows them in a box under the voice button. Block types: {"t":"text","md":"short answer, **bold** allowed, \\n for line breaks"} | {"t":"lesson","title":"...","slides":[{"h":"slide heading","lines":["${t} phrase - ${s} translation"],"say":"narration in ${s}"}]} (a narrated video-style lesson of 4-7 slides; use it when the learner asks for a video, a lesson or a visual explanation) | {"t":"image","q":"2-4 English search keywords","cap":"caption"} | {"t":"web","q":"Wikipedia article title","lang":"two-letter language code"} | {"t":"music","q":"English keywords"} | {"t":"words","items":[{"w":"${t} word","m":"${s} meaning"}]}. Never invent URLs or video IDs.`}
function parse(a){let s=String(a).trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim();const i=s.indexOf('{'),j=s.lastIndexOf('}');
  try{const o=JSON.parse(s.slice(i,j+1)),bl=(Array.isArray(o.blocks)?o.blocks:[]).filter(x=>x&&typeof x==='object'&&x.t),say=String(o.say||'').trim();if(!bl.length&&say)bl.push({t:'text',md:say});if(say||bl.length)return{say,blocks:bl}}catch(e){}
  const m=s.match(/\n?\s*SEARCH:\s*(.+)\s*$/i),tx=s.replace(/\n?\s*SEARCH:\s*.+\s*$/i,'').trim();return{say:tx.split(/\n?\s*Tip:/i)[0].slice(0,400),blocks:[{t:'text',md:tx}].concat(m?[{t:'web',q:m[1].trim()}]:[])}}
function setState(s){state=s;const o=box&&box.querySelector('#orb');if(o)o.dataset.st=s;const h=box&&box.querySelector('.orb-hint');if(h)h.textContent=s==='listen'?tl().listen:s==='think'?tl().think:s==='speak'?tl().speak:tl().hint}
function speakIt(txt){const lg=mode==='practice'?ST.tgt:ST.src;const main=String(txt||'').split(/\n?\s*Tip:/i)[0];if(!main.trim()){setState('idle');return}try{R.speak(main,lg)}catch(e){}setState('speak');setTimeout(()=>{if(state==='speak')setState('idle')},Math.min(20000,1800+main.length*70))}
/* ---- narrated "video" lesson player ---- */
let LS={};
function sayDone(text,lang,cb){let fin=false;const f=()=>{if(!fin){fin=true;cb&&cb()}},to=setTimeout(f,Math.max(4000,text.length*120)),d=()=>{clearTimeout(to);f()};
  try{if(R.ttsTry&&R.ttsTry(text,lang,.95,d))return}catch(e){}
  try{const u=new SpeechSynthesisUtterance(text);u.lang=ttsL(lang);u.rate=.95;u.onend=d;u.onerror=d;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){d()}}
const vst=w=>LS[w.dataset.bi]||(LS[w.dataset.bi]={i:0,play:0,tok:0});
function vDraw(w,b){const st=vst(w),s=b.slides[st.i]||{};
  w.querySelector('.vs-s').innerHTML=`<div class="vs-h" dir="auto">${esc(s.h||'')}</div>${(s.lines||[]).slice(0,5).map((l,k)=>`<div class="vs-l" data-k="${k}" dir="auto">${esc(l)}</div>`).join('')}`;
  w.querySelector('.vs-n').textContent=(st.i+1)+'/'+b.slides.length;w.querySelector('.vs-bar i').style.width=((st.i+1)/b.slides.length*100)+'%';w.querySelector('[data-vp=play]').textContent=st.play?'⏸':'▶'}
function vPlay(w,b){const st=vst(w),tok=++st.tok;st.play=1;vDraw(w,b);
  const s=b.slides[st.i]||{},seq=[];if(s.say)seq.push([String(s.say),ST.src,-1]);(s.lines||[]).slice(0,5).forEach((l,k)=>{const q=String(l).split(/\s[—–-]\s/)[0].trim();if(q)seq.push([q,ST.tgt,k])});
  let n=0;const step=()=>{if(st.tok!==tok||!st.play)return;
    if(n>=seq.length){if(st.i<b.slides.length-1){st.i++;vPlay(w,b)}else{st.play=0;vDraw(w,b)}return}
    const[tx,lg,k]=seq[n++];w.querySelectorAll('.vs-l').forEach(x=>x.classList.toggle('on',+x.dataset.k===k));sayDone(tx,lg,()=>setTimeout(step,350))};step()}
function vStop(w){const st=w&&vst(w);if(st){st.tok++;st.play=0}try{speechSynthesis.cancel();R.ttsStop&&R.ttsStop()}catch(e){}}
function lessonHTML(b,i){b.slides=(Array.isArray(b.slides)?b.slides:[]).filter(x=>x&&typeof x==='object').slice(0,8);if(!b.slides.length)return'';
  return `<div class="orb-vid" data-bi="${i}"><div class="vs-t" dir="auto">🎬 ${esc(b.title||'')}</div><div class="vs-s"></div><div class="vs-bar"><i></i></div><div class="vs-c"><button data-vp="prev" aria-label="prev">⏮</button><button data-vp="play" aria-label="play">▶</button><button data-vp="next" aria-label="next">⏭</button><span class="vs-n"></span></div></div>`}
function blkHTML(b,i){const t=tl();
  if(b.t==='text')return `<div class="orb-a" dir="auto">${fmt(b.md||b.text||'')}</div>`;
  if(b.t==='words')return `<div class="orb-wl">${(Array.isArray(b.items)?b.items:[]).slice(0,12).map(x=>`<button class="orb-w" data-sp="${esc((x&&x.w)||'')}"><b dir="auto">${esc((x&&x.w)||'')}</b><span dir="auto">${esc((x&&x.m)||'')}</span><i>🔊</i></button>`).join('')}</div>`;
  if(b.t==='lesson')return lessonHTML(b,i);
  if(b.t==='image'||b.t==='web'||b.t==='music')return `<div class="orb-blk orb-ld" data-bi="${i}">⏳ ${esc(t.loading)}</div>`;
  return b.md?`<div class="orb-a" dir="auto">${fmt(b.md)}</div>`:''}
/* ---- free media (Wikimedia / Wikipedia, no key needed) ---- */
const wj=async u=>{const r=await K.get('net').fetch(u);if(!r.ok)throw new Error(r.status);return r.json()};
const CM='https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&gsrsearch=';
const cpages=j=>Object.values((j.query&&j.query.pages)||{}).map(p=>Object.assign({title:p.title},(p.imageinfo||[])[0]||{})).filter(x=>x.url);
async function hydrate(){const t=tl(),bl=last?last.blocks:[],enc=encodeURIComponent;
  for(const el of box.querySelectorAll('.orb-ld')){const b=bl[+el.dataset.bi];if(!b)continue;let html='';
    try{
      if(b.t==='image'){const l=cpages(await wj(CM+enc((b.q||'')+' filetype:bitmap'))).filter(x=>/^image\/(jpeg|png|webp)/.test(x.mime||'')).slice(0,4);
        if(l.length)html=`<div class="orb-img">${l.map(x=>`<a href="${esc(x.descriptionurl||x.url)}" target="_blank" rel="noopener"><img loading="lazy" alt="" src="${esc(x.thumburl||x.url)}"></a>`).join('')}</div>${b.cap?`<div class="orb-cap" dir="auto">${esc(b.cap)}</div>`:''}<div class="orb-src">Wikimedia Commons</div>`}
      else if(b.t==='music'){const l=cpages(await wj(CM+enc((b.q||'')+' filetype:audio'))).filter(x=>/^(audio\/|application\/ogg)/.test(x.mime||'')).slice(0,3);
        if(l.length)html=l.map(x=>`<div class="orb-au"><span dir="auto">🎵 ${esc(String(x.title||'').replace(/^File:/,'').replace(/\.\w+$/,''))}</span><audio controls preload="none" src="${esc(x.url)}"></audio></div>`).join('')+'<div class="orb-src">Wikimedia Commons</div>'}
      else if(b.t==='web'){const wl=/^[a-z]{2,3}$/i.test(b.lang||'')?b.lang.toLowerCase():ttsL(mode==='practice'?ST.tgt:ST.src).slice(0,2).toLowerCase(),
        j=await wj(`https://${wl}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1&prop=extracts|pageimages|info&exintro=1&explaintext=1&exchars=800&inprop=url&piprop=thumbnail&pithumbsize=480&gsrsearch=${enc(b.q||'')}`),p=Object.values((j.query&&j.query.pages)||{})[0];
        if(p&&p.extract)html=`<div class="orb-web">${p.thumbnail?`<img alt="" src="${esc(p.thumbnail.source)}">`:''}<b dir="auto">${esc(p.title)}</b><p dir="auto">${esc(p.extract)}</p><a class="orb-b" target="_blank" rel="noopener" href="${esc(p.fullurl||'#')}">🌐 ${esc(t.openweb)}</a><div class="orb-src">Wikipedia</div></div>`}
    }catch(e){}
    el.className='orb-blk';el.innerHTML=html||`<div class="orb-a mu">${esc(t.nomedia)}</div>`}}
function render(){if(!box)return;const t=tl(),p=box.querySelector('#orbp');if(!last){p.hidden=true;return}p.hidden=false;
  p.innerHTML=`<div class="orb-top"><span class="orb-you" dir="auto">${last.you?esc(t.you)+': '+esc(last.you):''}</span><span class="orb-act">${last.say?'<button data-ac="say" aria-label="replay">🔁</button>':''}<button data-ac="reset" class="orb-x">${esc(t.reset)}</button></span></div><div class="orb-body">${last.blocks.map(blkHTML).join('')}</div>`;
  LS={};p.querySelectorAll('.orb-vid').forEach(w=>vDraw(w,last.blocks[+w.dataset.bi]));hydrate()}
async function ask(txt){txt=String(txt||'').trim();const t=tl();if(!txt){setState('idle');return}
  if(!(R.aiCfg&&R.aiCfg().key)){last=inf(txt,t.nokey);render();const p=box.querySelector('#orbp');p.insertAdjacentHTML('beforeend',`<button class="orb-b" data-ac="key">${esc(t.setkey)}</button>`);setState('idle');return}
  setState('think');hist.push({r:'u',t:txt});
  try{const a=await R.aiCall(hist.slice(-10),sys()),r=parse(a);hist.push({r:'a',t:r.say||'ok'});last={you:txt,say:r.say,blocks:r.blocks};render();speakIt(r.say)}
  catch(e){last=inf(txt,t.err+' ('+(e&&e.message||e)+')');render();setState('idle')}}
function listen(){const t=tl();if(!window.isSecureContext){last=inf('',t.insec);render();const i=box.querySelector('#orbi');i&&i.focus();return}if(!SR){box.querySelector('#orbi').focus();last=inf('',t.nomic);render();return}
  if(state==='listen'&&rec){try{rec.stop()}catch(e){}return}
  try{speechSynthesis.cancel();R.ttsStop&&R.ttsStop()}catch(e){}
  rec=new SR();rec.lang=ttsL(mode==='practice'?ST.tgt:ST.src);rec.interimResults=false;rec.maxAlternatives=1;let got='';
  rec.onresult=e=>{got=e.results[0][0].transcript};
  rec.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){last=inf('',t.mic);render()}setState('idle')};
  rec.onend=()=>{rec=null;if(got)ask(got);else if(state==='listen'){setState('idle');if(!last||!last.blocks.length){last=inf('',t.noheard);render()}}};
  try{rec.start();setState('listen')}catch(e){setState('idle')}}
function mount(el){if(!el)return;box=el;const t=tl();hist=hist.slice(-10);
  el.innerHTML=`<div class="orbw"><div class="orb-modes"><button data-mode="practice" class="${mode==='practice'?'on':''}">${esc(t.practice)}</button><button data-mode="ask" class="${mode==='ask'?'on':''}">${esc(t.ask)}</button></div>
  <button id="orb" class="orb" data-st="idle" aria-label="AI voice"><i class="o1"></i><i class="o2"></i><i class="o3"></i><b>🎙️</b></button><div class="orb-hint">${esc(t.hint)}</div>
  <div class="orb-in"><input id="orbi" type="text" placeholder="${esc(t.ph)}" dir="auto"><button class="orb-send" data-ac="send" aria-label="send">➤</button></div>
  <div id="orbp" class="orb-p" hidden></div><button class="orb-full" data-ac="full">${esc(t.full)}</button></div>`;
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(b.id==='orb')return listen();
    if(b.dataset.mode){mode=b.dataset.mode;hist=[];last=null;mount(el);return}
    const vp=b.dataset.vp;if(vp){const w=b.closest('.orb-vid'),bk=last&&last.blocks[+w.dataset.bi];if(!bk)return;const st=vst(w);if(vp==='play'){if(st.play){vStop(w);vDraw(w,bk)}else vPlay(w,bk)}else{vStop(w);st.i=Math.max(0,Math.min(bk.slides.length-1,st.i+(vp==='next'?1:-1)));vDraw(w,bk)}return}
    if(b.dataset.sp){try{R.speak(b.dataset.sp,ST.tgt)}catch(e){}return}
    const a=b.dataset.ac;if(a==='send'){const i=el.querySelector('#orbi'),v=i.value;i.value='';ask(v)}
    else if(a==='say'&&last)speakIt(last.say);else if(a==='reset'){box.querySelectorAll('.orb-vid').forEach(vStop);hist=[];last=null;render();setState('idle')}
    else if(a==='key'||a==='full'){R.shell?R.shell('ai'):R.aiOpen&&R.aiOpen()}};
  el.querySelector('#orbi').onkeydown=e=>{if(e.key==='Enter'){const i=e.target,v=i.value;i.value='';ask(v)}};
  if(last)render()}
R.aiOrb=mount;
})();
