/* 主題對比檢查(v247 起用於夜航,v251 起七個主題共用)。在頁面內執行,回傳不合格項目的文字清單:
   - 文字對比:一般字 4.5:1、大字 3:1;漸層底取每個色標最差的一個;
   - 輸入框提示字 4.5:1;輸入框外框對外層底色 3:1(WCAG 1.4.11);
   - 整體 opacity < 0.95 的元素(刻意變淡)不檢查。 */
const contrastAudit=()=>{
  const parse=c=>{
    let m=String(c||'').match(/color\(srgb ([^)]+)\)/);
    if(m){const p=m[1].split(/[ \/]+/).filter(Boolean).map(Number);return {r:p[0]*255,g:p[1]*255,b:p[2]*255,a:p.length>3?p[3]:1};}
    m=String(c||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;
    const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};
  };
  const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
  const blend=(fg,bg)=>({r:fg.r*fg.a+bg.r*(1-fg.a),g:fg.g*fg.a+bg.g*(1-fg.a),b:fg.b*fg.a+bg.b*(1-fg.a),a:1});
  const ratio=(a,b)=>{const L1=lum(a),L2=lum(b);return (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);};
  /* 回傳可能的底色:單色底一個;漸層底每個色標各一個(疊在它下面的單色底之上) */
  function backgrounds(el){
    const layers=[];let grad=null,e=el;
    while(e){
      const cs=getComputedStyle(e),bi=cs.backgroundImage;
      if(bi&&bi!=='none'){
        if(/url\(/.test(bi))return null;
        if(!grad)grad={stops:(bi.match(/(rgba?|color)\([^)]+\)/g)||[]).map(parse).filter(Boolean),depth:layers.length};
      }
      const c=parse(cs.backgroundColor);
      if(c&&c.a>0){layers.push(c);if(c.a>=1)break;}
      e=e.parentElement;
    }
    const below=grad?layers.slice(grad.depth):layers,above=grad?layers.slice(0,grad.depth):[];
    let base={r:255,g:255,b:255,a:1};
    for(let i=below.length-1;i>=0;i--)base=blend(below[i],base);
    const list=grad&&grad.stops.length?grad.stops.map(s=>blend(s,base)):[base];
    return list.map(c=>{let x=c;for(let i=above.length-1;i>=0;i--)x=blend(above[i],x);return x;});
  }
  const shown=el=>{const r=el.getBoundingClientRect();if(r.width<1||r.height<1)return false;
    for(let e=el;e;e=e.parentElement){const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return false;}return true;};
  const opacity=el=>{let op=1;for(let e=el;e;e=e.parentElement)op*=Number(getComputedStyle(e).opacity);return op;};
  const name=el=>{const c=typeof el.className==='string'?el.className.trim().split(/\s+/)[0]:'';return el.tagName.toLowerCase()+(c?'.'+c:'')+(el.id?'#'+el.id:'');};
  const out=[],seen=new Set();
  function check(el,text,color,need){
    if(opacity(el)<0.95)return;
    const bgs=backgrounds(el);if(!bgs)return;
    const fg0=parse(color);if(!fg0||fg0.a===0)return;
    let worst=99;bgs.forEach(bg=>{worst=Math.min(worst,ratio(blend(fg0,bg),bg));});
    if(worst>=need)return;
    const key=name(el)+'|'+color+'|'+need;if(seen.has(key))return;seen.add(key);
    out.push(name(el)+' 「'+String(text).trim().slice(0,16)+'」 '+Math.round(worst*100)/100+' < '+need);
  }
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(w.nextNode()){
    const t=w.currentNode;if(!t.textContent.trim())continue;
    const el=t.parentElement;if(!el||el.closest('svg,script,style,[aria-hidden="true"],.navigation-target-status'))continue;
    if(!shown(el))continue;
    const cs=getComputedStyle(el),size=parseFloat(cs.fontSize),bold=Number(cs.fontWeight)>=700;
    check(el,t.textContent,cs.color,(size>=24||(size>=18.66&&bold))?3:4.5);
  }
  document.querySelectorAll('input,textarea').forEach(el=>{if(shown(el)&&el.placeholder)check(el,'[提示字] '+el.placeholder,getComputedStyle(el,'::placeholder').color,4.5);});
  document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]),textarea,select').forEach(el=>{
    if(!shown(el)||opacity(el)<0.95)return;
    const cs=getComputedStyle(el);if(parseFloat(cs.borderTopWidth)<0.5)return;
    const bgs=el.parentElement&&backgrounds(el.parentElement);if(!bgs)return;
    const bg=bgs[0],border=parse(cs.borderTopColor),own=parse(cs.backgroundColor);if(!border)return;
    const fill=own&&own.a>0?blend(own,bg):bg;
    const r=Math.max(ratio(blend(border,bg),bg),ratio(fill,bg));
    const key='border|'+name(el);
    if(r<3&&!seen.has(key)){seen.add(key);out.push(name(el)+' [輸入框外框] '+Math.round(r*100)/100+' < 3');}
  });
  return out;
};

module.exports={contrastAudit};
