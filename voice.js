/* Giọng đọc thu sẵn (giong/<mã>.mp3, giọng Hoài My) và tiếng hiệu ứng (am-thanh/*.mp3).
   Câu nào chưa có file thì dùng giọng đọc của máy. Mã file = FNV-1a 32 bit của câu (chuẩn hoá khoảng trắng; tiếng Anh thêm tiền tố "en|"). */
(()=>{
const base=new URL('.',document.currentScript.src).href;
const H=s=>{let h=0x811c9dc5;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,0x01000193)>>>0}return('0000000'+h.toString(16)).slice(-8)};
const norm=t=>String(t).trim().replace(/\s+/g,' ');
const key=(t,l)=>H((l==='en'?'en|':'')+norm(t));
const syn=window.speechSynthesis;let viV=null,enV=null;
const lv=()=>{if(!syn)return;const vs=syn.getVoices();viV=vs.find(v=>/^vi/i.test(v.lang))||null;enV=vs.find(v=>/^en[-_]US/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang))||null};
if(syn){lv();syn.onvoiceschanged=lv}
const au=new Audio();au.preload='auto';au.setAttribute('playsinline','');
let seq=0;const blobs=new Map(),miss=new Set();
const pend=new Map();
function get(k){if(blobs.has(k))return Promise.resolve(blobs.get(k));if(miss.has(k))return Promise.resolve(null);if(pend.has(k))return pend.get(k);
 const p=fetch(base+'giong/'+k+'.mp3').then(r=>r.ok?r.blob():null).then(b=>{if(!b||!b.size){miss.add(k);return null}const u=URL.createObjectURL(b);blobs.set(k,u);return u}).catch(()=>null).finally(()=>pend.delete(k));pend.set(k,p);return p}
function tts(t,l,o){return new Promise(r=>{if(!syn)return r();try{const u=new SpeechSynthesisUtterance(t);u.lang=l==='en'?'en-US':'vi-VN';const v=l==='en'?enV:viV;if(v)u.voice=v;u.rate=l==='en'?.8:((o&&o.rate)||.9);u.pitch=(o&&o.pitch)||1.15;
 let d=false;const f=()=>{if(!d){d=true;r()}};u.onend=f;u.onerror=f;setTimeout(f,Math.max(1800,t.length*110));syn.speak(u)}catch(e){r()}})}
function one(t,l,my,o){return get(key(t,l)).then(u=>{if(my!==seq)return;if(!u)return tts(t,l,o);
 return new Promise(r=>{let d=false;const f=()=>{if(!d){d=true;au.onended=au.onerror=null;r()}};au.onended=f;au.onerror=()=>{if(d)return;d=true;tts(t,l,o).then(r)};au.src=u;
  const p=au.play();if(p&&p.catch)p.catch(()=>{if(d)return;d=true;tts(t,l,o).then(r)});setTimeout(f,Math.max(2500,t.length*160))})})}
const VO={key,
 stop(){seq++;try{au.pause()}catch(e){}try{if(syn)syn.cancel()}catch(e){}},
 /* parts: chuỗi, hoặc mảng các chuỗi / [chuỗi,'en'] — đọc lần lượt */
 say(parts,o){VO.stop();const my=seq;const ps=[].concat(parts).map(p=>Array.isArray(p)?p:[p,'vi']).filter(p=>p[0]&&String(p[0]).trim());
  ps.forEach(p=>get(key(p[0],p[1])));
  return ps.reduce((pr,p)=>pr.then(()=>my===seq?one(p[0],p[1],my,o):null),Promise.resolve())},
 /* Tải trước để đọc không bị trễ */
 pre(parts){[].concat(parts).forEach(p=>{const [t,l]=Array.isArray(p)?p:[p,'vi'];if(t)get(key(t,l))})},
 hasVoice:()=>!!viV
};
/* Tiếng hiệu ứng */
let ac=null;const buf={},SFX=['dung','sai','cham','dem','ghep','sao','vo_tay_chuc_mung'];
function ctx(){if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(ac&&ac.state==='suspended')ac.resume();return ac}
function load(n){if(buf[n])return buf[n];const c=ctx();if(!c)return Promise.resolve(null);
 buf[n]=fetch(base+'am-thanh/'+n+'.mp3').then(r=>r.arrayBuffer()).then(a=>new Promise((ok,no)=>c.decodeAudioData(a,ok,no))).catch(()=>null);return buf[n]}
VO.sfx=(n,rate,vol)=>{const c=ctx();if(!c)return;load(n).then(b=>{if(!b)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate||1;g.gain.value=vol==null?1:vol;s.connect(g).connect(c.destination);s.start()})};
/* Mở khoá âm thanh ở lần chạm đầu (iPhone) */
const unlock=()=>{ctx();SFX.forEach(load);try{au.src='data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAACAAABIADAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDA////////////////////////////////AAAAAExhdmM1OC4xMwAAAAAAAAAAAAAAACQCgAAAAAAAAAEgPyfWdwAAAAAAAAAAAAAAAAAAAAAA//sQZAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV';const p=au.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}removeEventListener('pointerdown',unlock,true)};
addEventListener('pointerdown',unlock,true);
window.VO=VO;
})();
