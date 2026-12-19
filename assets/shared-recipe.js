(async()=>{
 const kind=location.pathname.startsWith('/r/')?'recipe':'list';
 const token=location.pathname.split('/').filter(Boolean).at(-1);
 const root=document.querySelector('main');
 const appStore='https://apps.apple.com/app/id6791933098';
 // Owner 16.11.2026: no «Open in Rio» on these pages (share-web-v4): with Rio installed the universal link opens the
 // app before the browser. The Worker renders the recipe on the server: nothing to do here.
 if(root?.dataset?.rendered==='recipe')return;
 // Icons of share-web-v4; the same strings as in recipe-sharing.ts (appleIcon, tickIcon, basketIcon, chevronIcon, brokenLinkIcon).
 const appleIcon='<svg viewBox="0 0 384 512" fill="currentColor" aria-hidden="true"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>';
 const tickIcon='<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.2 8.4l3 3 6.4-7" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const basketIcon='<svg viewBox="0 0 26 26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5h20l-2.2 10.2a2 2 0 0 1-2 1.6H7.2a2 2 0 0 1-2-1.6z"/><path d="M8.5 10.5 12 4M17.5 10.5 14 4M9.5 14.5v4M13 14.5v4M16.5 14.5v4"/></svg>';
 const chevronIcon='<svg viewBox="0 0 10 17" aria-hidden="true"><path d="M1.5 1.5l6.5 7-6.5 7" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const brokenLinkIcon='<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.5 16.5l-2 2a4 4 0 01-5.6-5.6l3.2-3.2a4 4 0 015.2-.4"/><path d="M16.5 11.5l2-2a4 4 0 015.6 5.6l-3.2 3.2a4 4 0 01-5.2.4"/><path d="M6 6l2 2M22 22l-2-2M13 4.5v2M15 23.5v-2"/></svg>';
 function add(tag,text,parent=root,className){const e=document.createElement(tag);e.textContent=text;if(className)e.className=className;parent.append(e);return e;}
 function icon(parent,svg,className){const e=add('span','',parent,className);e.innerHTML=svg;return e;}
 // Frames 4а / 4б (errorBody in recipe-sharing.ts): a definite 404 = the link is gone, anything else = an outage.
 // The header's button goes; the page's own button stands under the text.
 function fail(gone){
  document.body?.classList?.add('err');document.querySelector('.top .btn')?.remove?.();
  root.textContent='';const er=add('div','',root,'er');icon(er,brokenLinkIcon,'ic');
  const title=gone?'This link is unavailable or has expired.':'This link is temporarily unavailable.';add('h1',title,er);document.title=title.slice(0,-1)+' · Rio';
  add('p',gone?'Ask the person who shared it for a new link.':'Try again in a few minutes.',er);
  const b=add('a',gone?'Get the Rio app':'Try again',er,gone?'btn':'btn qt');b.href=gone?appStore:location.pathname;
 }
 if(!/^[a-f0-9]{48}$/.test(token??'')){fail(true);return;}
 // The static page: the Smart App Banner's «Open» hands Rio this page's address, as on the rendered page
 // (Safari may read the banner before this runs; then it opens Rio without the address).
 if(kind==='recipe'){const banner=document.querySelector?.('meta[name="apple-itunes-app"]');if(banner)banner.setAttribute('content','app-id=6791933098, app-argument=https://riofoodintolerance.com/r/'+token);}
 const bootstrap=document.querySelector('#shared-bootstrap');
 const initial=bootstrap?JSON.parse(bootstrap.textContent):null;
 const endpoint=initial?.endpoint??('https://ctewtltiwdhjbgcushzu.supabase.co/functions/v1/'+(kind==='recipe'?'share-page':'share-list')+'?token='+token);
 const jsonEndpoint=endpoint+(endpoint.includes('?')?'&':'?')+'format=json';
 // Amounts as in the app (Swift RecipeQuantity); the same code as quantityText() in
 // supabase/functions/_shared/recipe-sharing.ts (the worker test compares the two on the same lines).
 const countWords=new Set(['clove','stalk','bunch','leaf','can','head','slice','sprig','fillet','pod','spear','floret','handful','ear','sheet','cube','stick','packet','jar','bulb']);
 const knownUnits=new Set(['g','kg','ml','l','oz','lb','tsp','tbsp','cup','piece','pinch','to_taste','unknown']);
 const fluidOunceWords=new Set(['fl oz','fl. oz','fl_oz','floz','fluid ounce','fluid ounces']);
 const kitchenUnits=new Set(['tsp','tbsp','cup','oz','lb','piece']);
 const glyphs=[[1/8,'⅛'],[1/4,'¼'],[1/3,'⅓'],[3/8,'⅜'],[1/2,'½'],[5/8,'⅝'],[2/3,'⅔'],[3/4,'¾'],[7/8,'⅞']];
 function normalizedWord(raw){const w=raw.trim().toLowerCase();if(w==='leaves')return 'leaf';if(w.endsWith('es')&&countWords.has(w.slice(0,-2)))return w.slice(0,-2);if(w.endsWith('s')&&countWords.has(w.slice(0,-1)))return w.slice(0,-1);return w;}
 function wireUnit(raw){const w=normalizedWord(raw);if(knownUnits.has(w))return w;if(w==='to taste')return 'to_taste';if(countWords.has(w)||w==='pieces')return 'piece';return 'unknown';}
 function kitchenFraction(value){if(!Number.isFinite(value)||value<=0)return null;const whole=Math.floor(value),part=value-whole;if(part<=0.001||part>=0.999)return null;const g=glyphs.find(([v])=>Math.abs(v-part)<0.01);if(!g)return null;return whole===0?g[1]:whole+g[1];}
 const plainNumber=new Intl.NumberFormat('en-US',{maximumFractionDigits:2,roundingMode:'halfEven'});
 function quantity(raw){
  if(!raw||typeof raw!=='object'||typeof raw.lower!=='number'||!Number.isFinite(raw.lower))return '';
  let lower=raw.lower,upper=typeof raw.upper==='number'&&Number.isFinite(raw.upper)?raw.upper:null,unitText=typeof raw.unit_text==='string'?raw.unit_text:null,unit;
  const wire=typeof raw.unit==='string'?raw.unit:'unknown',word=normalizedWord(wire);
  if(fluidOunceWords.has(word)){lower*=29.5735295625;upper=upper==null?null:upper*29.5735295625;unit='ml';}
  else{unit=wireUnit(wire);if(unitText==null&&!knownUnits.has(word)&&word!=='to taste'&&word!=='pieces'&&word!=='')unitText=word;}
  if(unit==='to_taste')return 'To taste';
  // As the app shows metric: 1000 g and more in kg, 1000 ml and more in l.
  if(unit==='g'&&lower>=1000){lower/=1000;upper=upper==null?null:upper/1000;unit='kg';}
  if(unit==='ml'&&lower>=1000){lower/=1000;upper=upper==null?null:upper/1000;unit='l';}
  if((unit==='g'||unit==='ml')&&lower>=10){lower=Math.round(lower);upper=upper==null?null:Math.round(upper);}
  const amount=upper??lower,text=unitText?.trim()??'';let label;
  if(!text||!(unit==='piece'||unit==='unknown'))label=unit==='piece'?(amount<=1?'piece':'pieces'):unit==='unknown'?'':unit;
  else if(!(amount>1)||text.endsWith('s'))label=text;
  else label=text==='leaf'?'leaves':/(ch|sh|x)$/.test(text)?text+'es':text+'s';
  const number=v=>(kitchenUnits.has(unit)?kitchenFraction(v):null)??plainNumber.format(v);
  return number(lower)+(upper!=null?'–'+number(upper):'')+(label?' '+label:'');
 }
 const categories={main:'Main',mains:'Main',soup:'Soup',soups:'Soup',salad:'Salad',salads:'Salad',side:'Side',sides:'Side',porridge:'Porridge & cereal','porridge & cereal':'Porridge & cereal',baking:'Baking',dessert:'Dessert',desserts:'Dessert',snack:'Snack',snacks:'Snack',drink:'Drink',drinks:'Drink',sauce:'Sauces & dips','sauces & dips':'Sauces & dips'};
 function metaLine(d){const m=Number(d.total_minutes),s=Number(d.base_servings),c=typeof d.category==='string'?d.category.trim():'';return [Number.isFinite(m)&&m>0?m+' min':null,Number.isFinite(s)&&s>0?Number(s.toFixed(2))+(Number(s.toFixed(2))===1?' serving':' servings'):null,c?(categories[c.toLowerCase()]??c):null].filter(Boolean).join(' · ');}
 // The source line and the photo follow the source address and the author whatever the kind (an imported
 // recipe turns `adapted` after a swap); never a catalog recipe. Same rules as recipe-sharing.ts.
 function sourceURL(d){const s=d.source;if(!s||typeof s!=='object'||s.kind==='catalog')return null;try{const u=new URL(String(s.url??''));return ['https:','http:'].includes(u.protocol)?u:null;}catch{return null;}}
 function isInstagram(u){const h=u?.hostname.toLowerCase()??'';return h==='instagram.com'||h.endsWith('.instagram.com')||h==='instagr.am'||h==='www.instagr.am';}
 // The photo rule (same as recipeHTML; since audit V10 only Rio's public Storage, below): never a raw address on
 // Instagram's or Facebook's own hosts (signed, it expires) or a signed Storage URL. An Instagram recipe shows its
 // photo (owner 09.11.2026).
 function instagramImage(v){try{const u=new URL(String(v)),h=u.hostname.toLowerCase();return ['cdninstagram.com','fbcdn.net','fbsbx.com','instagram.com','instagr.am'].some(x=>h===x||h.endsWith('.'+x))||u.pathname.toLowerCase().includes('/storage/v1/object/sign/');}catch{return false;}}
 // Audit 10.11.2026 V10/V11, same as isRioPublicImage and authorText in recipe-sharing.ts: a photo only from Rio's
 // own public Storage; the author is plain text (no control, bidi or zero-width characters), at most 80 characters.
 const rioStorage='https://ctewtltiwdhjbgcushzu.supabase.co';
 function rioPublicImage(v){try{const u=new URL(String(v));return u.origin===rioStorage&&!u.username&&!u.password&&u.pathname.startsWith('/storage/v1/object/public/');}catch{return false;}}
 // isRecipeSharedCopy in recipe-sharing.ts: a recipe link's photo copy stands on a week tile only next to its token (В2-1).
 function sharedCopy(v){try{return new URL(String(v)).pathname.startsWith('/storage/v1/object/public/recipe-shared/');}catch{return false;}}
 function authorText(v){if(typeof v!=='string')return '';const clean=v.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,' ').replace(/\s+/g,' ').trim(),chars=[...clean];return chars.length>80?chars.slice(0,79).join('').trimEnd()+'…':clean;}
 const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
 function listDay(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return null;const [y,m,d]=v.split('-').map(Number);return m>=1&&m<=12&&d>=1&&d<=31?{y,m,d}:null;}
 function listSubtitle(data){const a=listDay(data.period_start),b=listDay(data.period_end);if(!a||!b)return data.week_start;if(a.y===b.y&&a.m===b.m&&a.d===b.d)return a.d+' '+monthNames[a.m-1];return a.y===b.y&&a.m===b.m?a.d+'–'+b.d+' '+monthNames[b.m-1]:a.d+' '+monthNames[a.m-1]+' – '+b.d+' '+monthNames[b.m-1];}
 // weekModel in recipe-sharing.ts, the same rules: seven days from week_start for the strip, the days with dishes, dishes
 // Breakfast → Lunch → Dinner → Snack; a photo only from Rio's public Storage; a tile opens /r/<recipe_token> when the row has one.
 const weekdayNames=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],slotOrder={breakfast:0,lunch:1,dinner:2,snack:3,unspecified:4};
 function isoDay(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return null;const date=new Date(v+'T00:00:00Z');return Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==v?null:date;}
 const isoText=date=>date.toISOString().slice(0,10);
 function servingsText(value){const n=Number(value);if(value==null||!Number.isFinite(n)||n<=0)return null;const v=Number(n.toFixed(2));return v+(v===1?' serving':' servings');}
 function weekModel(row){
  const start=isoDay(row?.week_start),items=Array.isArray(row?.items)?row.items:[],byDay=new Map();
  items.forEach((item,index)=>{const day=isoDay(item?.date);if(!day)return;const id=isoText(day),list=byDay.get(id)??[];list.push({order:slotOrder[item?.slot_type]??4,index,item});byDay.set(id,list);});
  const strip=start?Array.from({length:7},(_,i)=>{const day=new Date(start.getTime()+i*86400000),id=isoText(day);return {label:weekdayNames[i].slice(0,3),day:day.getUTCDate(),id,has:byDay.has(id)};}):[];
  const range=start?listSubtitle({period_start:isoText(start),period_end:isoText(new Date(start.getTime()+6*86400000))}):String(row?.week_start??'');
  const days=[...byDay.keys()].sort().map(id=>{
   const date=isoDay(id),dishes=byDay.get(id).sort((a,b)=>a.order-b.order||a.index-b.index).map(({item})=>{
    const t=typeof item.recipe_token==='string'&&/^[a-f0-9]{48}$/.test(item.recipe_token)?item.recipe_token:null;
    const raw=item.image_url,image=typeof raw==='string'&&rioPublicImage(raw)&&!instagramImage(raw)&&(t||!sharedCopy(raw))?new URL(raw).href:null;
    const slot=typeof item.slot_name==='string'&&item.slot_name.trim()?item.slot_name.trim():typeof item.slot_type==='string'&&item.slot_type!=='unspecified'?item.slot_type[0].toUpperCase()+item.slot_type.slice(1):'';
    return {eyebrow:slot,title:String(item.title??''),servings:servingsText(item.servings),image,href:t?'https://riofoodintolerance.com/r/'+t:null};
   });
   return {id,title:weekdayNames[(date.getUTCDay()+6)%7]+' '+date.getUTCDate(),dishes};
  });
  return {range,strip,days};
 }
 // TF37: the menu page (kind 'menu'), menuModel / menuHTML / menuStyle in supabase/functions/_shared/recipe-menu-page.ts,
 // the same structure, copy and CSS: name, dates · «N recipes», up to three photos, dish tiles, the menu's Shopping list.
 // No saffron plaque (orchestrator 21.11.2026). The rows tick live through the list's own token (list.token).
 const shortMonths=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 function menuDates(start,end){const a=listDay(start),b=listDay(end);if(!a)return '';if(!b||(a.y===b.y&&a.m===b.m&&a.d===b.d))return shortMonths[a.m-1]+' '+a.d;return a.y===b.y&&a.m===b.m?shortMonths[a.m-1]+' '+a.d+'–'+b.d:shortMonths[a.m-1]+' '+a.d+' – '+shortMonths[b.m-1]+' '+b.d;}
 function menuModel(row){
  const dishes=(Array.isArray(row?.items)?row.items:[]).filter(x=>x&&typeof x==='object'&&typeof x.title==='string'&&x.title.trim()).map(x=>({
   title:String(x.title),servings:servingsText(x.servings),image:typeof x.image_url==='string'&&rioPublicImage(x.image_url)&&!instagramImage(x.image_url)?new URL(x.image_url).href:null,
   href:typeof x.recipe_token==='string'&&/^[a-f0-9]{48}$/.test(x.recipe_token)?'https://riofoodintolerance.com/r/'+x.recipe_token:null}));
  const list=row?.list&&typeof row.list==='object'&&Array.isArray(row.list.items)?row.list:null;
  const dates=menuDates(row?.period_start,row?.period_end),title=typeof row?.title==='string'&&row.title.trim()?row.title.trim():dates;
  return {title,dates,count:dishes.length,photos:dishes.map(d=>d.image).filter(Boolean).slice(0,3),dishes,
   list:list?{token:/^[a-f0-9]{48}$/.test(String(list.token))?String(list.token):null,items:list.items.filter(i=>i&&typeof i==='object')}:null,stopped:row?.owner_active===false};
 }
 const menuStyle='.mn{padding:16px 20px 0}.mn h1{font-size:34px;line-height:41px}.mn .dt{margin-top:8px;font-size:17px;line-height:1.35;color:#6F6A64}'
  +'.mn .ph{display:flex;gap:8px;margin-top:20px}.mn .ph img{flex:1 1 0;min-width:0;height:96px;object-fit:cover;border-radius:14px;display:block}'
  +'.mn .ds{margin-top:12px}.mn .mc{display:flex;align-items:center;gap:14px;margin-top:12px;padding:10px 14px 10px 10px;border-radius:18px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.04);color:#403D39;text-decoration:none}.mn .mc.np{padding:14px 16px}'
  +'.mn .mc img{width:84px;height:84px;border-radius:14px;object-fit:cover;flex:none;display:block;background:#F5F2ED}.mn .mc .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}'
  +'.mn .mc .nm{font:400 19px/1.25 Bitter,Georgia,serif}.mn .mc .cp{font-size:15px;color:#6F6A64}.mn .mc svg{width:10px;height:17px;color:#9F9A94;flex:none}'
  +'.mn .sl{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:36px 0 4px}.mn .sl h2{font-size:22px;line-height:1.25}'
  +'.mn .tb{display:flex;align-items:center;gap:6px;font-size:15px;color:#6F6A64}.mn .pl{margin:8px 0;font-size:15px;color:#6F6A64}'
  +'.mn .r{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid #E7E2DC}.mn .r input{position:absolute;opacity:0;width:1px;height:1px}'
  +'.mn .ck{width:22px;height:22px;border-radius:6px;border:1.5px solid #ABA59D;box-sizing:border-box;flex:none;display:flex;align-items:center;justify-content:center}.mn .ck svg{display:none}'
  +'.mn .r input:checked+.ck{background:#96BD4C;border-color:#96BD4C}.mn .r input:checked+.ck svg{display:block}.mn .ln{display:flex;flex-wrap:wrap;gap:0 6px}'
  +'.mn .am{color:#6F6A64}.mn .r input:checked~.ln .nm,.mn .r input:checked~.ln .am{color:#9C8F83;text-decoration:line-through}';
 // The basket of recipe-menu-page.ts (20 × 20), not the shopping page's.
 const menuBasketIcon='<svg viewBox="0 0 26 26" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5h20l-2.2 10.2a2 2 0 0 1-2 1.6H7.2a2 2 0 0 1-2-1.6z"/><path d="M8.5 10.5l3-6M17.5 10.5l-3-6"/></svg>';
 try{
  let data=initial?.row;
  if(!data){const response=await fetch(jsonEndpoint,{cache:'no-store'});if(!response.ok){fail(response.status===404);return;}data=await response.json();}
  // A kind this script does not know (a newer link than the site) gets the outage frame 4б, never a wrong page.
  if(kind==='list'&&data?.kind!=null&&!['shopping','week','menu'].includes(data.kind)){fail(false);return;}
  root.textContent='';
  if(kind==='recipe'){
   // recipeHTML in recipe-sharing.ts, the same structure (share-web-v4, frames 1а–1г).
   const d=data.document??{},title=String(data.title??d.title??''),src=sourceURL(d);document.title=title+' · Rio';root.className='rec';
   // Owner 09.11.2026: an Instagram recipe shows its photo too.
   const raw=data.image_url??d.image_url??'',photo=instagramImage(raw)||!rioPublicImage(raw)?'':new URL(String(raw)).href,has=/^https:\/\//.test(photo);
   const top=add('div','',root,has?'dtop':'dtop np');
   if(has){const hero=add('div','',top,'hero'),image=add('img','',hero);image.src=photo;image.alt='';}
   const head=add('div','',top,has?'hd':'hd np');add('h1',title,head);
   // «Recipe by Jane Cook (@cook.jane) on Instagram» (approved 07.11.2026); a site import uses the
   // domain instead (COPY: not approved). The name links to the post only over https.
   const author=authorText(d.source?.author);
   if(author&&src){src.username='';src.password='';
    const by=add('p','Recipe by ',head,'by');
    if(src.protocol==='https:'){const a=add('a',author,by);a.href=src.href;a.rel='nofollow noopener';}else by.append(document.createTextNode(author));
    by.append(document.createTextNode(' on '+(isInstagram(src)?'Instagram':src.hostname.toLowerCase().replace(/^www\./,''))));
   }
   const snap=data.display_snapshot&&typeof data.display_snapshot==='object'&&!Array.isArray(data.display_snapshot)?data.display_snapshot:null;
   const snapServings=Number(snap?.servings);
   const meta=typeof snap?.meta==='string'&&snap.meta.trim()?snap.meta.trim():Number.isFinite(snapServings)&&snapServings>0?metaLine({...d,base_servings:snapServings}):metaLine(d);
   if(meta)add('p',meta,head,'meta');
   const bot=add('div','',root,'dbot'),ing=add('section','',bot,'blk');add('h2','Ingredients',ing);let group=null,list=null;
   if(Array.isArray(snap?.ingredients)){
    for(const line of snap.ingredients.filter(r=>r&&typeof r==='object')){
     const g=typeof line.group==='string'&&line.group?line.group:'';
     if(!list||(g&&g!==group)){if(g)add('p',g,ing,'grp');list=add('div','',ing,'ings');}
     if(g)group=g;
     const row=add('div','',list,'ing'),nm=add('span',line.name??'',row,'nm');
     const sub=typeof line.quiet_caption==='string'&&line.quiet_caption.trim()?line.quiet_caption.trim():typeof line.note==='string'&&line.note.trim()?line.note.trim():'';
     if(sub)add('span',sub,nm,'sub');
     const q=typeof line.amount==='string'&&line.amount.trim()?line.amount.trim():'';
     if(q)add('span',q,row,'am');
    }
   }else{
    for(const line of (Array.isArray(d.ingredients)?d.ingredients:[]).filter(l=>l&&l.is_active!==false)){
     const g=typeof line.group==='string'&&line.group?line.group:'';
     if(!list||(g&&g!==group)){if(g)add('p',g,ing,'grp');list=add('div','',ing,'ings');}
     if(g)group=g;
     const row=add('div','',list,'ing');add('span',line.name??'',row,'nm');const q=quantity(line.quantity);if(q)add('span',q,row,'am');
    }
   }
   const right=add('div','',bot,'blk'),steps=Array.isArray(snap?.steps)?snap.steps:(Array.isArray(d.steps)?d.steps:[]);
   if(steps.length){const method=add('section','',right);add('h2','Method',method);const ol=add('ol','',method,'steps');steps.forEach((s,i)=>{const li=add('li','',ol);const n=add('span',String(i+1),li,'n');n.setAttribute('aria-hidden','true');const chips=Array.isArray(snap?.steps)?(typeof s?.ingredients_line==='string'&&s.ingredients_line.trim()?s.ingredients_line.trim():Array.isArray(s?.chips)?s.chips.map(c=>typeof c?.text==='string'&&c.text.trim()?c.text.trim():[typeof c?.amount==='string'?c.amount.trim():'',typeof c?.name==='string'?c.name.trim():''].filter(Boolean).join(' ')).filter(Boolean).join(' · '):''):'';if(chips){const sb=add('div','',li,'sb');add('p',s?.text??'',sb);add('div',chips,sb,'sc');}else add('p',s?.text??'',li);});}
   // The saffron plaque (owner 16.11.2026, her words): recipePlaque in recipe-sharing.ts.
   const sp=add('section','',right,'sp');add('h2','Make this recipe work for\u00a0you',sp);add('p','Every ingredient can be swapped to match your food intolerances. Try it free for 7\u00a0days.',sp);
   const store=add('a','',sp,'btn');store.href=appStore;store.innerHTML=appleIcon;store.append(document.createTextNode('Get Rio on the App Store'));
  }else if(data.kind==='menu'){
   const style=document.createElement('style');style.textContent=menuStyle;document.head.append(style);
   const m=menuModel(data);document.title=m.title+' · Rio';
   const mn=add('div','',root,'mn');add('h1',m.title,mn);
   // COPY: not approved — «1 recipe» / «N recipes» on the date line (as recipe-menu-page.ts).
   const line=[m.title!==m.dates?m.dates:null,m.count?m.count+(m.count===1?' recipe':' recipes'):null].filter(Boolean).join(' · ');if(line)add('p',line,mn,'dt');
   if(m.photos.length){const ph=add('div','',mn,'ph');for(const p of m.photos){const img=add('img','',ph);img.src=p;img.alt='';}}
   const ds=add('div','',mn,'ds');
   for(const x of m.dishes){
    const tile=add(x.href?'a':'div','',ds,x.image?'mc':'mc np');if(x.href)tile.href=x.href;
    if(x.image){const img=add('img','',tile);img.src=x.image;img.alt='';}
    const tx=add('span','',tile,'tx');add('span',x.title,tx,'nm');if(x.servings)add('span',x.servings,tx,'cp');
    if(x.href)tile.insertAdjacentHTML?.('beforeend',chevronIcon);
   }
   if(m.list){
    // COPY: «Shopping list» and «N to buy» are the approved words of the menu screen (v30); the stopped line owner-approved 11.11.2026.
    const ls=add('section','',mn,'ls'),sl=add('div','',ls,'sl');add('h2','Shopping list',sl);const tb=add('p','',sl,'tb');tb.innerHTML=menuBasketIcon;const toBuy=add('span','',tb);
    const pl=document.createElement('p');pl.className='pl';pl.textContent='This list is no longer updated. If this is your list, check your Rio Plus subscription in the app.';
    const status=add('p','',mn,'status');status.setAttribute('role','status');
    // The page's own endpoint with the list's token in place of the menu's (Supabase today, the Worker later).
    const listEndpoint=m.list.token&&endpoint.includes(token)?endpoint.split(token).join(m.list.token):null;
    const rows=new Map(),pending=new Set();let isStopped=false,writeEpoch=0,polling=false;
    const sync=()=>{let n=0;for(const r of rows.values())if(!r.box.checked)n++;toBuy.textContent=n+' to buy';for(const [id,r] of rows)r.box.disabled=isStopped||!listEndpoint||pending.has(id);};
    function render(model){
     isStopped=model.stopped;if(isStopped)ls.insertBefore(pl,ls.children[1]??null);else pl.remove();
     const items=model.list?.items??[],ids=new Set(items.map(i=>i.id));
     for(const [id,r] of rows)if(!ids.has(id)&&!pending.has(id)){r.label.remove();rows.delete(id);}
     for(const item of items){
      let r=rows.get(item.id);
      if(!r){
       const label=add('label','',ls,'r'),box=add('input','',label);box.type='checkbox';icon(label,tickIcon,'ck');const ln=add('span','',label,'ln');
       r={label,box,name:add('span','',ln,'nm'),amount:add('span','',ln,'am'),purchased:item.purchased===true};rows.set(item.id,r);
       box.addEventListener('change',async()=>{
        if(pending.has(item.id)||isStopped||!listEndpoint)return;
        const purchased=box.checked,previous=r.purchased;pending.add(item.id);writeEpoch++;sync();
        try{const response=await fetch(listEndpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,purchased})});if(!response.ok)throw Error();r.purchased=purchased;status.textContent='';}
        catch{box.checked=previous;status.textContent='Could not sync. Try again.';}
        finally{pending.delete(item.id);writeEpoch++;sync();}
       });
      }
      r.name.textContent=item.name??'';r.amount.textContent=item.quantity??'';
      if(!pending.has(item.id)){r.box.checked=item.purchased===true;r.purchased=item.purchased===true;}
      ls.append(r.label);
     }
     sync();
    }
    render(m);
    // M-20 (audit 29.11.2026): a link revoked while open (404/410) stops the polling and shows the page's own
    // «unavailable» screen. Was until 29.11.2026: `if(!response.ok)return;`, asking every 30 s forever.
    const timer=setInterval(async()=>{
     if(document.hidden||polling)return;polling=true;const epoch=writeEpoch;
     try{const response=await fetch(jsonEndpoint,{cache:'no-store'});if(response.status===404||response.status===410){clearInterval(timer);fail(true);return;}if(!response.ok)return;const current=menuModel(await response.json());if(epoch===writeEpoch&&current.list)render(current);}catch{}finally{polling=false;}
    },30000);
   }
  }else if(data.kind==='week'){
   // weekModel / weekHTML in recipe-sharing.ts (share-web-v4, frame 3а).
   const m=weekModel(data);document.title='Planner · Rio';
   const pg=add('div','',root,'pg wk');add('h1','Planner',pg);add('p',m.range,pg,'wkp');
   if(m.strip.length){const strip=add('nav','',pg,'strip');strip.setAttribute('aria-label','Days');for(const s of m.strip){const cell=add(s.has?'a':'span','',strip);if(s.has)cell.href='#d-'+s.id;add('span',s.label,cell);add('b',String(s.day),cell);}}
   for(const day of m.days){
    const sec=add('section','',pg,'day');sec.id='d-'+day.id;add('h2',day.title,sec,'dt');
    for(const x of day.dishes){
     const tile=add(x.href?'a':'div','',sec,x.image?'mc':'mc np');if(x.href)tile.href=x.href;
     if(x.image){const img=add('img','',tile);img.src=x.image;img.alt='';}
     const tx=add('span','',tile,'tx');if(x.eyebrow)add('span',x.eyebrow,tx,'ey');add('span',x.title,tx,'nm');if(x.servings)add('span',x.servings,tx,'cp');
     if(x.href)tile.insertAdjacentHTML?.('beforeend',chevronIcon);
    }
   }
  }
  else{
   // listHTML in recipe-sharing.ts (share-web-v4, frames 2а, 2б; shopping-v5 rows). A link shared for a period names its
   // days (owner 10.11.2026, S8); a link without a period keeps its week start.
   const pg=add('div','',root,'pg');add('h1','Shopping',pg);
   const per=add('div','',pg,'per');add('p',listSubtitle(data),per,'wkp');const cnt=add('p','',per,'cnt');cnt.innerHTML=basketIcon;
   const nums=add('span','',cnt),done=add('span','0',nums,'n');add('span','/',nums,'sl');const total=add('span','0',nums,'t');
   // Owner 11.11.2026: the list no longer updates because the owner's Rio Plus access ended (owner_active ===
   // false; a row without the key shows nothing): the saffron plaque, pale squares that do not tick.
   const stopped=document.createElement('p');stopped.className='pl';
   stopped.textContent='This list is no longer updated. If this is your list, check your Rio Plus subscription in the app.'; // COPY: owner-approved 11.11.2026
   let isStopped=false;
   const list=add('div','',pg,'rows'),status=add('p','',pg,'status');status.setAttribute('role','status');
   const rows=new Map(),pending=new Set();let writeEpoch=0,polling=false;
   function count(){let n=0;for(const row of rows.values())if(row.box.checked)n++;done.textContent=String(n);total.textContent=String(rows.size);}
   function showStopped(row){isStopped=row?.owner_active===false;pg.className=isStopped?'pg stopped':'pg';if(isStopped)pg.insertBefore?.(stopped,list);else stopped.remove?.();for(const [id,r] of rows)r.box.disabled=isStopped||pending.has(id);}
   function reconcile(items){
    const ids=new Set(items.map(item=>item.id));
    for(const [id,row] of rows){if(!ids.has(id)&&!pending.has(id)){row.label.remove();rows.delete(id);}}
    for(const item of items){
     let row=rows.get(item.id);
     if(!row){
      const label=add('label','',list,'r'),box=add('input','',label);icon(label,tickIcon,'ck');const ln=add('span','',label,'ln'),name=add('span','',ln,'nm'),amount=add('span','',ln,'am');
      box.type='checkbox';box.disabled=isStopped;row={label,box,name,amount,purchased:item.purchased};rows.set(item.id,row);
      box.addEventListener('change',async()=>{
       if(pending.has(item.id)||isStopped)return;
       const purchased=box.checked,previous=row.purchased;pending.add(item.id);writeEpoch++;box.disabled=true;count();
       try{
        const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,purchased})});
        if(!response.ok)throw Error();row.purchased=purchased;status.textContent='';
       }catch{box.checked=previous;status.textContent='Could not sync. Try again.';}
       finally{pending.delete(item.id);writeEpoch++;box.disabled=isStopped;count();}
      });
     }
     row.name.textContent=item.name??'';row.amount.textContent=item.quantity??'';
     if(!pending.has(item.id)){row.box.checked=item.purchased;row.purchased=item.purchased;}
     list.append(row.label);
    }
    count();
   }
   reconcile(data.items??[]);showStopped(data);
   // M-20 (audit 29.11.2026): as the menu's polling, a revoked link (404/410) stops it and shows «unavailable».
   const timer=setInterval(async()=>{
    if(document.hidden||polling)return;polling=true;const epoch=writeEpoch;
    try{
     const response=await fetch(jsonEndpoint,{cache:'no-store'});if(response.status===404||response.status===410){clearInterval(timer);fail(true);return;}if(!response.ok)return;
     const current=await response.json();
     // A GET begun before/during a local write must not roll back its result.
     if(epoch===writeEpoch)reconcile(current.items??[]);
     showStopped(current);
    }catch{}finally{polling=false;}
   },30000);
  }
 }catch{fail(false);}
})();
