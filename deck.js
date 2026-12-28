/* عروض تقديمية: بناء الشرائح + تصدير PowerPoint */
window.DECK=(function(){
const DC={1:'0E6A48',2:'A85F08',3:'B0431A',4:'A32B57',5:'1D5A98'};
const AB=['أ','ب','ج','د'];
function build(id){const L=window.ECO.LS.find(l=>l.id===id),X=window.SLIDES[id],E=window.EXAMS[id],D=[];
D.push({k:'title',t:X.t,sub:'الوحدة '+id[0]+' · '+window.ECO.UNITS[id[0]-1].t,i:X.s[0].i,id});
D.push({k:'list',t:'أهداف الدرس',i:'🎯',b:X.g,n:'في نهاية الدرس يُتوقع من الطالب أن:',nt:1});
for(let i=0;i<X.v.length;i+=4)D.push({k:'vocab',t:'المفردات',i:'📖',v:X.v.slice(i,i+4),pg:X.v.length>4?`${i/4+1} / ${Math.ceil(X.v.length/4)}`:''});
X.s.forEach(s=>D.push({k:'body',...s}));
D.push({k:'list',t:'نشاط: '+X.a.t,i:'🧪',b:X.a.b,num:1});
D.push({k:'sec',t:'اختبر فهمك',sub:'السؤال في شريحة، والإجابة باللون الأخضر في الشريحة التالية',i:'✅'});
const Q=[...L.q.map(q=>({q:q[0],o:q[1],c:q[2],x:q[3]})),...E.e.t.map(t=>({q:t[0],o:['صح','خطأ'],c:t[1]?0:1,x:t[2]?'التصحيح: '+t[2]:'العبارة صحيحة.',tf:1}))];
Q.forEach((q,i)=>{const o={t:`السؤال ${i+1} من ${Q.length}`,q:q.q,o:q.o,c:q.c,tf:q.tf,x:q.x};D.push({k:'q',...o});D.push({k:'a',...o})});
D.push({k:'list',t:'ملخص الدرس',i:'📝',b:L.sum,small:1});
D.push({k:'list',t:'الواجب المنزلي',i:'🏠',b:[X.h],big:1});
D.push({k:'sec',t:'أحسنتم!',sub:'نهاية الدرس '+'\u2066'+id+'\u2069',i:'🌿'});
return D}
/* ---- pptx ---- */
function pptx(P,id){const p=new P(),C=DC[id[0]],D=build(id),INK='14241C',PAP='FBFAF4',F='Arial';p.layout='LAYOUT_WIDE';p.rtlMode=true;p.title=window.SLIDES[id].t;p.author='بيئتي';
const R={rtlMode:true,align:'right',fontFace:F,color:INK,lang:'ar-SA',margin:4};
D.forEach((d,ix)=>{const s=p.addSlide();s.background={color:PAP};const T=(t,x,y,w,h,o)=>s.addText(t,{x,y,w,h,valign:'middle',fit:'shrink',...R,...o});
if(d.k==='title'||d.k==='sec'){s.background={color:C};T(d.i,4.9,.9,3.5,1.8,{fontSize:88,align:'center'});T(d.t,.8,2.8,11.7,1.5,{fontSize:50,bold:true,color:'FFFFFF',align:'center'});T(d.sub,.8,4.4,11.7,.8,{fontSize:24,color:'FFFFFF',align:'center'});if(d.k==='title')T('علم البيئة · الأول الثانوي · الدرس \u2066'+id+'\u2069',.8,5.3,11.7,.6,{fontSize:18,color:'FFE9A8',align:'center'});return}
s.addShape('rect',{x:0,y:0,w:13.33,h:1.15,fill:{color:C}});T(d.t+(d.pg?'  ('+d.pg+')':''),1.6,.1,11.3,.95,{fontSize:32,bold:true,color:'FFFFFF'});if(d.i&&(d.r||d.f||d.v||d.small))T(d.i,.4,.1,1.2,.95,{fontSize:36,align:'center'});
T(String(ix+1),.3,6.98,1,.4,{fontSize:12,color:'66756C',align:'left'});
const top=1.45,bot=6.9;
if(d.k==='q'||d.k==='a'){const A=d.k==='a';T(d.q,.7,1.4,11.9,1.5,{fontSize:30,bold:true});
const n=d.o.length;d.o.forEach((o,j)=>{const w=5.8,x=j%2?.7:6.8,h=n===2?1.4:1.15,y=3.05+Math.floor(j/2)*1.35,ok=A&&j===d.c;
s.addText((ok?'✓  ':'')+(d.tf?'':AB[j]+') ')+o,{shape:'roundRect',rectRadius:.12,x,y,w,h,...R,valign:'middle',align:d.tf?'center':'right',margin:12,fit:'shrink',fontSize:d.tf?32:24,bold:ok,color:ok?'FFFFFF':A?'8B978F':INK,fill:{color:ok?'15803D':'FFFFFF'},line:{color:ok?'15803D':'CFC9B8',width:1.5}})});
if(A)T(d.x,.7,5.85,11.9,.95,{fontSize:21,color:'15803D',bold:true});else s.addNotes('امنح الطلاب وقتًا للتفكير، ثم انتقل إلى الشريحة التالية لإظهار الإجابة.');return}
if(d.k==='vocab'){const h=(bot-top)/4;d.v.forEach((v,i)=>{const y=top+i*h;s.addText(v[0],{shape:'roundRect',rectRadius:.1,x:9.1,y:y+.08,w:3.6,h:h-.16,...R,align:'center',valign:'middle',fit:'shrink',fontSize:22,bold:true,color:'FFFFFF',fill:{color:C}});T(v[1],.7,y+.08,8.2,h-.16,{fontSize:22})});return}
let y=top,avail=(d.n?bot-.95:bot)-top;
if(d.nt){T(d.n,.7,y,11.9,.6,{fontSize:22,bold:true,color:C});y+=.7;avail=bot-y}
if(d.f){const n=d.f.length,g=.38,w=Math.min(2.6,(11.9-(n-1)*g)/n),tw=n*w+(n-1)*g,x0=6.665+tw/2,h=d.b||d.r?1.75:2.4,fy=d.b||d.r?y:y+(avail-h)/2;
d.f.forEach((f,i)=>{const x=x0-w-i*(w+g);s.addText([{text:f[0],options:{rtlMode:true,align:'center',fontSize:n>5?28:34,breakLine:true}},{text:f[1],options:{rtlMode:true,align:'center',fontSize:n>5?15:18,bold:true}}],{shape:'roundRect',rectRadius:.1,x,y:fy,w,h,...R,align:'center',valign:'middle',fill:{color:'FFFFFF'},line:{color:C,width:2}});
if(i<n-1)s.addText('◄',{x:x-g,y:fy,w:g,h,align:'center',valign:'middle',fontSize:16,color:C,margin:0})});y+=h+.2;avail-=h+.2}
if(d.r){const nr=d.r.length,rh=Math.min(.85,(avail-(d.b?1.3:0))/nr),nc=d.r[0].length;
s.addTable(d.r.map((r,i)=>[...r].reverse().map((c,j)=>({text:c,options:{...R,valign:'middle',fontSize:nr>7?17:20,bold:i===0||j===nc-1,color:i===0?'FFFFFF':INK,fill:{color:i===0?C:i%2?'FFFFFF':'F1EEE1'}}}))),{x:.7,y,w:11.9,colW:Array(nc).fill(11.9/nc),rowH:rh,border:{type:'solid',color:'CFC9B8',pt:1}});y+=rh*nr+.2;avail-=rh*nr+.2}
if(d.b){const pic=!d.r&&!d.f&&!d.small&&d.i;if(pic){s.addShape('ellipse',{x:.8,y:y+(avail-3)/2,w:3,h:3,fill:{color:'EDE8D6'}});T(d.i,.8,y+(avail-3)/2,3,3,{fontSize:96,align:'center'})}const big=d.b.length<=4&&!d.r&&!d.f;T(d.b.map((b,i)=>({text:b,options:{rtlMode:true,align:'right',bullet:d.big?false:d.num?{type:'number'}:true,breakLine:i<d.b.length-1,paraSpaceAfter:big?14:6}})),pic?4.2:.7,y,pic?8.4:11.9,Math.max(.8,avail),{fontSize:d.small?19:d.big?30:big?27:22,valign:d.r||d.f?'top':'middle'})}
if(d.n&&!d.nt)s.addText(d.n,{shape:'roundRect',rectRadius:.1,x:.7,y:6.08,w:11.9,h:.8,...R,valign:'middle',margin:10,fit:'shrink',fontSize:19,bold:true,fill:{color:'FFF1B8'}});
});return p}
return{build,pptx,DC,AB}})();
