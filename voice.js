/* Giọng đọc thu sẵn (giong/<mã>.mp3, giọng Hoài My) và tiếng hiệu ứng (am-thanh/*.mp3).
   Phát bằng thẻ Audio (mở khoá ở lần chạm đầu), bị chặn thì dùng WebAudio. Chỉ câu chưa có file mới dùng giọng đọc của máy. Mã file = FNV-1a 32 bit của câu (chuẩn hoá khoảng trắng; tiếng Anh thêm tiền tố "en|"). */
(()=>{
const base=new URL('.',document.currentScript.src).href;
const H=s=>{let h=0x811c9dc5;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,0x01000193)>>>0}return('0000000'+h.toString(16)).slice(-8)};
const norm=t=>String(t).trim().replace(/\s+/g,' ');
const key=(t,l)=>H((l==='en'?'en|':'')+norm(t));
const syn=window.speechSynthesis;let viV=null,enV=null;
const lv=()=>{if(!syn)return;const vs=syn.getVoices();viV=vs.find(v=>/^vi/i.test(v.lang))||null;enV=vs.find(v=>/^en[-_]US/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang))||null};
if(syn){lv();syn.onvoiceschanged=lv}
let seq=0;const urls=new Map(),bufs=new Map(),raw=new Map(),miss=new Set(),pend=new Map();
/* iPhone (iOS 17+): cho phát cả khi gạt nút im lặng, như nghe nhạc */
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
let ac=null;function ctx(){if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(ac&&ac.state!=='running'){try{ac.resume()}catch(e){}}return ac}
const dec=a=>new Promise((ok,no)=>{const c=ctx();if(!c)return no();const r=c.decodeAudioData(a,ok,no);if(r&&r.catch)r.catch(no)});
/* Tải câu thu sẵn: trả về URL (blob), hoặc null nếu chưa có file */
function get(k){if(urls.has(k))return Promise.resolve(urls.get(k));if(miss.has(k))return Promise.resolve(null);if(pend.has(k))return pend.get(k);
 const p=fetch(base+'giong/'+k+'.mp3').then(r=>{if(!r.ok){miss.add(k);return null}return r.arrayBuffer()}).then(a=>{if(!a||!a.byteLength)return null;raw.set(k,a);const u=URL.createObjectURL(new Blob([a],{type:'audio/mpeg'}));urls.set(k,u);return u}).catch(()=>null).finally(()=>pend.delete(k));pend.set(k,p);return p}
function buf(k){if(bufs.has(k))return Promise.resolve(bufs.get(k));const a=raw.get(k);if(!a)return Promise.resolve(null);return dec(a.slice(0)).then(b=>{bufs.set(k,b);return b}).catch(()=>null)}
function tts(t,l,o){return new Promise(r=>{if(!syn)return r();try{const u=new SpeechSynthesisUtterance(t);u.lang=l==='en'?'en-US':'vi-VN';const v=l==='en'?enV:viV;if(v)u.voice=v;u.rate=l==='en'?.8:((o&&o.rate)||.9);u.pitch=(o&&o.pitch)||1.15;
 let d=false;const f=()=>{if(!d){d=true;r()}};u.onend=f;u.onerror=f;setTimeout(f,Math.max(2500,t.length*180));syn.speak(u)}catch(e){r()}})}
const au=new Audio();au.preload='auto';au.setAttribute('playsinline','');let auOK=false;
let cur=null;
function halt(){try{au.onended=au.onerror=null;au.pause()}catch(e){}if(cur){try{cur.onended=null;cur.stop()}catch(e){}cur=null}}
/* Phát bằng WebAudio (dự phòng khi trình duyệt chặn thẻ Audio) */
function wa(k,f){return buf(k).then(b=>{const c=ctx();if(!b||!c)return f();try{const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.onended=()=>{if(cur===s)cur=null;f()};cur=s;s.start()}catch(e){return f()}setTimeout(f,(b.duration+0.6)*1000)})}
/* Có file thì luôn phát giọng Hoài My (thẻ Audio, nếu bị chặn thì WebAudio); chỉ câu thật sự chưa có file mới dùng giọng máy */
function one(t,l,my,o){const k=key(t,l);return get(k).then(u=>{if(my!==seq)return;if(!u)return miss.has(k)?tts(t,l,o):null;
 return new Promise(r=>{let d=false;const f=()=>{if(!d){d=true;r()}};halt();
  au.onended=f;au.onerror=()=>{au.onerror=null;wa(k,f)};au.src=u;let p;try{p=au.play()}catch(e){p=Promise.reject(e)}
  if(p&&p.then)p.then(()=>{auOK=true},()=>{au.onended=au.onerror=null;if(!d&&my===seq)wa(k,f);else f()});
  setTimeout(f,Math.max(4000,t.length*260))})})}
const VO={key,
 stop(){seq++;halt();try{if(syn)syn.cancel()}catch(e){}},
 /* parts: chuỗi, hoặc mảng các chuỗi / [chuỗi,'en'] — đọc lần lượt */
 say(parts,o){VO.stop();const my=seq;const ps=[].concat(parts).map(p=>Array.isArray(p)?p:[p,'vi']).filter(p=>p[0]&&String(p[0]).trim());
  ps.forEach(p=>get(key(p[0],p[1])));
  return ps.reduce((pr,p)=>pr.then(()=>my===seq?one(p[0],p[1],my,o):null),Promise.resolve())},
 /* Tải trước để đọc không bị trễ */
 pre(parts){[].concat(parts).forEach(p=>{const [t,l]=Array.isArray(p)?p:[p,'vi'];if(t)get(key(t,l))})},
 hasVoice:()=>!!viV
};
/* Tiếng hiệu ứng */
const sbuf={},SFX=['dung','sai','cham','dem','ghep','sao','vo_tay_chuc_mung'];
function load(n){if(sbuf[n])return sbuf[n];const c=ctx();if(!c)return Promise.resolve(null);
 sbuf[n]=fetch(base+'am-thanh/'+n+'.mp3').then(r=>r.arrayBuffer()).then(a=>new Promise((ok,no)=>c.decodeAudioData(a,ok,no))).catch(()=>null);return sbuf[n]}
VO.sfx=(n,rate,vol)=>{const c=ctx();if(!c)return;load(n).then(b=>{if(!b)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate||1;g.gain.value=vol==null?1:vol;s.connect(g).connect(c.destination);s.start()})};
/* Mở khoá âm thanh ở lần chạm đầu (iPhone cần touchend) */
const unlock=()=>{const c=ctx();if(!c)return;try{const s=c.createBufferSource();s.buffer=c.createBuffer(1,1,22050);s.connect(c.destination);s.start(0)}catch(e){}SFX.forEach(load);
 if(!auOK&&au.paused){try{au.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';const p=au.play();if(p&&p.then)p.then(()=>{auOK=true},()=>{})}catch(e){}}
 if(c.state==='running'&&auOK)['pointerdown','touchend','click'].forEach(e=>removeEventListener(e,unlock,true))};
['pointerdown','touchend','click'].forEach(e=>addEventListener(e,unlock,true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ac&&ac.state!=='running')try{ac.resume()}catch(e){}});
window.VO=VO;
})();
