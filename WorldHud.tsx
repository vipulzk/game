import React,{useLayoutEffect,useRef} from 'react'
import {icons,heads} from './RoomControls'
import {places} from './mohalla'
import {stations} from './television.js'
import {counterAt,stalls,foods,duration} from './streetFood'
import {rides} from './rides'
import {venues,canJoin} from './venues'
import {formatPrice} from './pawnCatalog'
import {touchDelta} from './viewport.js'

const ink='#10333aed',cream='#fff2d1',gold='#ffbf51',mint='#ace7d3'
const palette=['#eab768','#ff8657','#d29562','#ffdbaa','#ddb97a','#cf8972','#92ad62','#55adb7','#76a676']
type Hit={key:string,x:number,y:number,w:number,h:number,action?:()=>void,off?:boolean}
const contains=(b:Hit,x,y)=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h

export default function WorldHud(props){
 const canvas=useRef<HTMLCanvasElement>(null),picker=useRef<HTMLInputElement>(null)
 const engine=useRef<ReturnType<typeof controller>>(null)
 useLayoutEffect(()=>{
  const hud=controller(canvas.current!,picker.current!,props.view.current)
  engine.current=hud
  return ()=>hud.dispose()
 },[])
 useLayoutEffect(()=>engine.current?.update(props))
 return <>
  <canvas ref={canvas} aria-label="Mohalla map and touch controls" style={{pointerEvents:'none',zIndex:2,scrollPaddingLeft:'max(env(safe-area-inset-left),env(safe-area-inset-right))',scrollPaddingBottom:'env(safe-area-inset-bottom)'}}/>
  <input hidden type="file" ref={picker} accept="video/*" onChange={e=>{
   const file=e.target.files?.[0]
   if(file&&props.room)props.world.current.tvAction('remote',props.room.channel,file)
   e.target.value=''
  }}/>
 </>
}

function controller(canvas:HTMLCanvasElement,picker:HTMLInputElement,view:HTMLCanvasElement){
 const c=canvas.getContext('2d')!
 let p,w=0,h=0,frame=0,page=0,ride='wheel',seat:number|null=null,message='',desk=false
 let zones:Hit[]=[]
 const pointers=new Map<number,Hit>()
 const request=()=>{if(!frame)frame=requestAnimationFrame(draw)}
 function rect(x,y,width,height,r,color,border=''){
  c.beginPath();c.roundRect(x,y,width,height,r);c.fillStyle=color;c.fill()
  if(border){c.strokeStyle=border;c.stroke()}
 }
 function text(value,x,y,size=12,color=cream,max=w,align:CanvasTextAlign='center'){
  c.font='700 '+size+'px system-ui';c.textAlign=align;c.textBaseline='middle'
  c.fillStyle=color;c.fillText(String(value),x,y,Math.max(1,max))
 }
 function icon(name,x,y,color){
  c.save();c.translate(x-12,y-12);c.strokeStyle=c.fillStyle=color;c.lineWidth=2;c.lineJoin=c.lineCap='round'
  const path=name==='mic'||name==='off'?'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6'+(name==='off'?'M2 2l20 20':''):icons[name]
  c.stroke(new Path2D(path))
  if(heads[name]){const [a,b]=heads[name];c.beginPath();c.arc(a,b,2.4,0,7);c.fill()}
  c.restore()
 }
 function button(key,title,x,y,width,height,action?:()=>void,primary=false,off=false){
  zones.push({key,x,y,w:width,h:height,action,off})
  const pressed=Array.from(pointers.values()).some(b=>b.key===key)
  const active=primary||pressed,color=off?'#adbcba':active?'#183438':cream
  rect(x,y,width,height,(key==='run'||key==='jump')?width/2:13,off?'#344b50':pressed?'#ffdf92':active?gold:ink,'#ffedc456')
  if(title.startsWith('@'))icon(title.slice(1),x+width/2,y+height/2,color)
  else text(title,x+width/2,y+height/2,width>90?13:12,color,width-8)
 }
 function chart(left,top,size){
  c.save();c.translate(left+size/2,top+size/2);c.scale(size/132,size/132);c.translate(-10,0)
  rect(44,-47,26,18,2,'#53435b');rect(61,-45,9,14,1,'#191525',gold)
  places.slice(0,9).forEach(([, ,x,z],i)=>rect(x-14,z-14,28,28,4,palette[i]))
  for(const [x,z,r] of [[0,0,4],[-34,-34,7],[0,34,10],[-6,-41,5],[7,-39,4]])
   rect(x-r,z-r,r*2,r*2,r,'#183b4366')
  rect(24,-44,20,18,1,'#183b4366');rect(30,20,8,28,0,'#18678e');rect(28,33,12,3,0,cream)
  rect(22,-11,6,6,1.5,'#5c1a22',gold)
  if(p.nav?.path?.length){
   c.beginPath()
   for(const [x,z] of p.nav.path)c.lineTo(x,z)
   for(const [color,line] of [['#102d35',4],['#00ffcf',2]] as const){c.strokeStyle=color;c.lineWidth=line;c.stroke()}
   const [x,z]=p.nav.path.at(-1);rect(x-3,z-3,6,6,3,gold,ink)
  }
  c.lineWidth=1
  for(const peer of p.state.peers)rect(peer.x-2.5,peer.z-2.5,5,5,2.5,'white',ink)
  if(p.tx!=null&&p.tyreAction!=='Drop')rect(p.tx-3,p.tz-3,6,6,3,gold,ink)
  c.translate(p.x,p.z);c.rotate(-p.yaw)
  const arrow=new Path2D('M0-8L6 6 0 3-6 6Z')
  c.fillStyle='#132733';c.fill(arrow);c.strokeStyle='white';c.lineWidth=2;c.stroke(arrow)
  c.restore()
 }
 function dialog(title,width,height,close){
  zones=[]
  c.fillStyle='#07191fc4';c.fillRect(0,0,w,h)
  const x=(w-width)/2,y=(h-height)/2
  rect(x,y,width,height,19,'#102f36fc','#ffdb9860')
  text(title,x+16,y+28,18,cream,width-110,'left')
  button('close','Close',x+width-80,y+8,70,39,close)
  return {x:x+12,y:y+56,width:width-24,height:height-68}
 }
 function atlas(){
  const b=dialog('Apna Mohalla',Math.min(750,w-18),Math.min(420,h-16),()=>p.toggle(false))
  const side=Math.min(b.height,b.width*.36)
  chart(b.x,b.y+(b.height-side)/2,side)
  const start=b.x+side+9,span=b.width-side-9,row=b.height/4
  const extra=Math.max(1,places.length-9)
  places.forEach(([name,desc,cx,cz],i)=>{
   const col=i<9?cx/34+1:i-9,line=i<9?cz/34+1:3,cell=span/(i<9?3:extra)
   const x=start+col*cell,y=b.y+line*row
   button('route'+i,'',x,y,cell-5,row-5,()=>{p.focus(false);p.world.current.navigate(i);p.toggle(false)},p.area?.[0]===name)
   const current=p.area?.[0]===name
   text(name,x+cell/2-2,y+(row-5)/2-(row>=54?8:0),13,current?ink:cream,cell-11)
   if(row>=54)text(desc,x+cell/2-2,y+row/2+9,10,current?ink:mint,cell-12)
  })
 }
 function channels(){
  const b=dialog('TV channels',Math.min(510,w-20),Math.min(360,h-14),()=>p.setChannels(false))
  const cell=b.width/2,row=b.height/Math.ceil(stations.length/2)
  stations.forEach((name,i)=>button('channel'+i,(i+1)+'  '+name,b.x+i%2*cell,b.y+Math.floor(i/2)*row,cell-5,row-5,()=>{
   p.world.current.tvAction('remote',i);p.setChannels(false)
  },i===p.room.channel))
 }
 function ridesMenu(){
  const b=dialog('Mela rides',Math.min(560,w-20),Math.min(355,h-12),()=>{desk=false})
  const fair=p.state.fair,seats=fair.seats,cell=b.width*.37,row=b.height/5
  Object.keys(rides).forEach((id,i)=>{
   const r=rides[id],free=r.capacity-seats.filter(s=>s.ride===id).length
   button('ride'+id,r.name+' · '+free+' free',b.x,b.y+i*row,cell-8,row-4,()=>{ride=id;seat=null;message=''},ride===id)
  })
  const occupied=i=>seats.some(s=>s.ride===ride&&s.seat===i)
  const x=b.x+cell,span=b.width-cell,sh=(b.height-74)/3
  for(let i=0;i<rides[ride].capacity;i++){
   button('seat'+i,occupied(i)?'×':String(i+1),x+i%4*span/4,b.y+Math.floor(i/4)*sh,span/4-5,sh-4,()=>{seat=i;message=''},seat===i,occupied(i))
  }
  text(fair.error||message||'× Occupied · Pick a seat',x+span/2,b.y+b.height-61,12,mint,span)
  button('sitRide',seat==null?'Sit':'Sit · Seat '+(seat+1),x,b.y+b.height-45,span-4,42,()=>{
   message='Checking seat…';p.world.current.act({op:'sit',ride,seat})
  },true,seat==null||occupied(seat))
 }
 function arena(a,width,bottom){
  const {game,seats,scores,start,now,result,queue}=a
  const live=seats.filter(s=>!s.cpu).length
  const status=result||(now<start?'Starts in '+Math.ceil((start-now)/1000)+'s':live?'LIVE':'CPU match')
  const pages=Math.max(1,Math.ceil(seats.length/4))
  page%=pages
  const left=(w-width)/2,top=bottom-112
  rect(left,top,width,112,16,ink,'#ffedc450')
  text(venues[game][2],left+9,top+15,13,cream,width*.4,'left')
  text(live+' online'+(live===1?' + 1 CPU':'')+' · '+status,left+width-9,top+15,10,mint,width*.51,'right')
  const col=(width-(pages>1?56:16))/2
  seats.slice(page*4,page*4+4).forEach((s,i)=>{
   const x=left+8+i%2*col,y=top+28+Math.floor(i/2)*18
   rect(x,y,col-3,16,5,i%2?'#914632':'#225a74')
   text(s.name,x+4,y+8,10,cream,col-34,'left')
   text(scores[page*4+i],x+col-7,y+8,10,cream,24,'right')
  })
  if(pages>1)button('scores',page+1+'/'+pages+' ›',left+width-46,top+25,40,39,()=>page=(page+1)%pages)
  const allowed=queue>0||canJoin(game,p.x,p.z),bw=(width-20)/2
  button('watch',p.watch?'Free view':'Watch 360°',left+7,top+68,allowed?bw:width-14,38,()=>p.focus(!p.watch))
  if(allowed)button('match'+game+(queue>0?'leave':'join'),queue>0?'Leave queue · '+queue:a.open?'Join match':'Join next',left+13+bw,top+68,bw,38,()=>{
   p.world.current.act({game,round:start,op:queue>0?'leave':'join'});p.focus(!(queue>0))
  },true)
 }
 function interactions(width,bottom){
  const {state,room,food,fair,riding,watch,magic,tyreAction,world}=p
  const left=(w-width)/2
  function hint(label,y=bottom-32){
   rect(left,y,width,31,13,ink);text(label,w/2,y+16,11,cream,width-15)
  }
  function bar(label,key,title,action){
   rect(left,bottom-53,width,53,15,ink)
   text(label,left+9,bottom-27,12,cream,width-120,'left')
   button(key,title,left+width-104,bottom-47,98,41,action,true)
  }
  if(room){
   const keys=['tv',...(room.local?['file']:[]),...(room.error?['play']:[])]
   if(room.bed)for(const k of ['bed','lie'])if(room.seat!==k)keys.push(k)
   keys.push(room.seated?'stand':'sit')
   const cols=Math.min(keys.length,Math.max(1,Math.floor(width/47)))
   keys.forEach((id,i)=>{
    const row=Math.floor(i/cols),count=Math.min(cols,keys.length-row*cols)
    const x=(w-count*47)/2+i%cols*47,y=bottom-44-(Math.ceil(keys.length/cols)-row-1)*48
    button(id,'@'+id,x,y,43,43,()=>{
     if(id==='tv')p.setChannels(true)
     else if(id==='file')picker.click()
     else world.current.tvAction(id)
    },i===keys.length-1)
    if(id==='tv')text(room.channel+1,x+19,y+23,8)
   })
  }else if(p.club){
   const b=p.buzz
   const buzzRatio=Math.min(1,(b?.level||0)/1.4)
   if(b?.blocked){
    rect(left,bottom-53,width,53,15,'#2a0d26ed','#ff4fa3')
    text(b.label,w/2,bottom-31,12,cream,width-24)
    rect(left+12,bottom-14,width-24,7,3,'#140814')
    rect(left+12,bottom-14,(width-24)*Math.min(1,b.recovery||0),7,3,gold)
   }else if(p.club.bar){
    rect(left,bottom-96,width,96,15,'#190c2bef','#ff4fa388')
    const barTitle=p.club.bar==='west'?'Main Bar · 2027':'VIP Bar · 2027'
    text(barTitle,left+10,bottom-79,12,cream,width*.55,'left')
    text(`Beer ${b?.beers||0} · Whiskey ${b?.whiskeys||0}`,left+width-10,bottom-79,10,gold,width*.42,'right')
    rect(left+10,bottom-63,width-20,6,3,'#0d0618')
    if(buzzRatio>0)rect(left+10,bottom-63,(width-20)*buzzRatio,6,3,b.level>=1.15?'#ff4fa3':b.level>=.65?'#ff9f43':'#48f5ff')
    const bw=Math.floor((width-28)/3)
    button('drinkBeer','Beer',left+8,bottom-50,bw,42,()=>world.current.drink('beer'),true,!b?.canDrink)
    button('drinkWhiskey','Whiskey',left+14+bw,bottom-50,bw,42,()=>world.current.drink('whiskey'),true,!b?.canDrink)
    button('clubView',p.club.firstPerson?'3rd View':'1st View',left+20+bw*2,bottom-50,width-bw*2-28,42,()=>world.current.toggleClubView())
   }else if(p.club.atExit){
    rect(left,bottom-53,width,53,15,'#190c2bef','#48f5ff88')
    text('Secret Lounge Exit',left+10,bottom-27,12,cream,width-124,'left')
    button('clubExit','Exit Door',left+width-110,bottom-47,102,41,()=>world.current.exitClub(),true)
   }else{
    rect(left,bottom-59,width,59,15,'#190c2bef','#ff4fa366')
    const sub=b?.level>=.25?b.label+(b.stepsLeft!==null?` · ${b.stepsLeft}m`:''):'Happy New Year 2027 · Go to Bar!'
    text(sub,left+10,bottom-40,11,b?.level>=1.15?'#ff80bf':gold,width-106,'left')
    rect(left+10,bottom-22,Math.max(40,width-118),6,3,'#0d0618')
    if(buzzRatio>0)rect(left+10,bottom-22,Math.max(40,width-118)*buzzRatio,6,3,b.level>=1.15?'#ff4fa3':b.level>=.65?'#ff9f43':'#48f5ff')
    button('clubView',p.club.firstPerson?'3rd View':'1st View',left+width-92,bottom-49,84,41,()=>world.current.toggleClubView())
   }
  }else if(p.buzz?.blocked){
   rect(left,bottom-53,width,53,15,'#2a0d26ed','#ff4fa3')
   text(p.buzz.label,w/2,bottom-31,12,cream,width-24)
   rect(left+12,bottom-14,width-24,7,3,'#140814')
   rect(left+12,bottom-14,(width-24)*Math.min(1,p.buzz.recovery||0),7,3,gold)
  }else if(p.atSecretDoor){
   rect(left,bottom-53,width,53,15,'#1c0d29ef','#ff4fa388')
   text('Unmarked shutter',left+10,bottom-34,12,cream,width-108,'left')
   text('Secret latch (E)',left+10,bottom-18,10,gold,width-108,'left')
   button('enterClub','Enter',left+width-94,bottom-47,86,41,()=>world.current.enterClub(),true)
  }else if(p.shop){
   const near=p.shop.nearby
   rect(left,bottom-53,width,53,15,ink,'#e4b55866')
   if(near){
    const compact=width<260
    const viewW=compact?72:78,allW=compact?46:54
    text(near.name,left+10,bottom-34,12,cream,width-viewW-allW-24,'left')
    text(formatPrice(near.price)+' · Display',left+10,bottom-18,10,gold,width-viewW-allW-24,'left')
    button('pawnAll','All',left+width-viewW-allW-10,bottom-47,allW,41,()=>p.openPawn(null))
    button('pawnView','View 3D',left+width-viewW-6,bottom-47,viewW,41,()=>p.openPawn(near),true)
   }else{
    text('Tap an antique to inspect',left+10,bottom-34,12,cream,width-108,'left')
    text(p.shop.count+' items · Display only',left+10,bottom-18,10,gold,width-108,'left')
    button('pawnBrowse','Browse',left+width-96,bottom-47,90,41,()=>p.openPawn(null),true)
   }
  }else if(food){
   const [name,,,drink]=foods[food.item]
   if(food.phase==='hold')bar(name,'eat',drink?'Drink':'Eat',()=>world.current.eat())
   else{
    hint(name+' · '+(food.phase==='receive'?'Serving…':drink?'Sipping…':'Eating…'))
    if(food.phase==='eat')rect(left+8,bottom-5,(width-16)*Math.min(1,food.age/duration),3,1,gold)
   }
  }else if(magic)hint('Jaadu Show · '+(p.muted?'Sound off':'Live'))
  else if(riding){
   const me=state.fair.seats.find(s=>s.id===state.id)
   bar(rides[me.ride].name+' · Seat '+(me.seat+1),'leaveRide','Leave ride',()=>world.current.act({op:'stand'}))
  }else if(fair){
   const shop=stalls[counterAt(p.x,p.z)]
   button('rides','Mela rides →',w/2-61,bottom-40,122,40,()=>{desk=true;message='';seat=null;reset()},true)
   if(!shop)hint('Walk up to a striped food stall',bottom-78)
   else{
    rect(left,bottom-118,width,72,14,ink)
    text(shop.name,left+8,bottom-103,13,cream,width*.52,'left')
    text('FREE AT THE MELA',left+width-8,bottom-103,9,gold,width*.4,'right')
    const cell=(width-8)/shop.menu.length
    shop.menu.forEach((id,i)=>{
     button(id,foods[id][0],left+6+i*cell,bottom-91,cell-4,40,()=>world.current.order(id))
     rect(left+13+i*cell,bottom-91,cell-18,3,1,foods[id][2])
    })
   }
  }else if(state.arena)arena(state.arena,width,bottom)
  else if(tyreAction&&!watch){
   const key='tyre'+tyreAction,x=w/2-66,y=bottom-48
   const pressed=Array.from(pointers.values()).some(b=>b.key===key)
   zones.push({key,x,y,w:132,h:48,action:()=>world.current.toggleTyre()})
   rect(x,y,132,48,24,pressed?'#295759':ink,'#ffd78b')
   rect(x+5,y+5,38,38,19,tyreAction==='Pick'?gold:mint)
   c.save();c.translate(x+24,y+24);c.strokeStyle=ink
   c.lineWidth=3;c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.stroke()
   c.lineWidth=1.2;c.beginPath()
   for(let i=0;i<5;i++){c.rotate(Math.PI/5);c.moveTo(0,-10);c.lineTo(0,10)}
   c.stroke();c.restore()
   text(tyreAction==='Pick'?'Pick up tyre':'Drop tyre',x+85,y+24,13,cream,78)
  }
  else hint(state.arenaError?'Match reconnecting…':'Walk to a game zone to watch or play')
 }
 function draw(){
  frame=0
  if(!p)return
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!width||!height)return
  if(w!==width||h!==height){
   w=width;h=height
   const scale=Math.min(2,devicePixelRatio,Math.sqrt(1500000/(w*h)))
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
   c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  }
  c.clearRect(0,0,w,h);zones=[]
  if(p.open)return atlas()
  if(p.channels&&p.room)return channels()
  if(desk&&p.fair&&!p.riding)return ridesMenu()
  const {state,voice,room,muted,mic,nav,riding,magic}=p
  const css=getComputedStyle(canvas)
  const edge=Math.max(12,parseFloat(css.scrollPaddingLeft)||0)
  const right=w-edge
  const dw=Math.min(161,w*.26)
  rect(edge,11,dw,57,14,p.club?'#1f0e33ef':ink,p.club?'#ff4fa388':'')
  text(p.club?'Secret Lounge':room?'TV wala ghar':p.shop?'Pawn Shop':magic?'Jaadu Show':p.area?.[0]||'Colony Road',edge+dw/2,29,15,cream,dw-12)
  text(p.club?'New Year 2027':state.retry?'Reconnecting…':state.world?'World '+state.world+' · '+state.count+'/4 online':'Joining…',edge+dw/2,50,11,p.club?gold:mint,dw-12)
  button('exit',room?'@exit':'Exit',right-50,11,50,42,()=>{p.world.current?.exit();location.assign('/')})
  if(p.failed){text('3D unavailable. Enable WebGL 2 and reload.',w/2,h/2,16);return}
  button('sound',muted?'@mute':'@sound',right-98,11,43,42,p.sound)
  if(!riding&&!p.club)button('mic',mic.on?'@mic':'@off',right-146,11,43,42,()=>voice.toggle(),mic.on,muted||!state.id||state.retry)
  if(!riding&&!p.club&&mic.on){
   rect(right-115,14,9,9,5,mic.count?'#0e8253':'#83521b',cream)
  }else if(!riding&&!p.club&&mic.text&&mic.text!=='Mic off'){
   rect(right-232,60,158,26,9,ink)
   text(mic.text,right-153,73,11,cream,148)
  }
  if(p.club){
   button('leaveClub','Leave',right-88,60,88,38,()=>p.world.current.exitClub())
  }else if(!room?.seated&&!riding){
   button('map',room?'@map':'',right-68,60,68,room?43:79,()=>p.toggle(true))
   if(!room){chart(right-62,63,56);text('Map',right-34,129,11,gold)}
  }
  if(nav){
   const nw=Math.max(106,Math.min(218,w-2*(edge+Math.max(dw,146)+6))),x=(w-nw)/2
   rect(x,11,nw,48,13,ink)
   c.save();c.translate(x+18,34);c.rotate(nav.bearing+p.yaw);if(nav.metres)text('↑',0,0,22,gold);c.restore()
   text(nav.name,w/2-4,25,12,cream,nw-70)
   text(nav.arrived?'Arrived':nav.metres?nav.metres+' m · Follow trail':'Find open path',w/2-4,43,10,mint,nw-70)
   button('clear','×',x+nw-39,15,36,40,()=>p.world.current.navigate(-1))
  }
  const walk=!(room?.seated||p.watch||riding||p.buzz?.blocked||(p.food&&p.food.phase!=='hold'))
  const r=Math.min(55,h*.14,w*.083),base=h-Math.max(16,parseFloat(css.scrollPaddingBottom)||0)
  const jumpLift=Math.max(0,Math.min(60,base-202))
  if(walk){
   const x=edge+r,y=base-r
   rect(x-r,y-r,r*2,r*2,r,'#10293260','#fff2d1bb')
   const [dx,dy]=p.stick.current
   rect(x+r*(dx*.6-.42),y+r*(dy*.6-.42),r*.84,r*.84,r*.42,gold)
   zones.push({key:'stick',x:x-r,y:y-r,w:2*r,h:2*r})
   button('run',room?'@run':p.run.active?'Running':'Run',right-120,base-56,56,56,undefined,p.run.active)
   button('jump',room?'@jump':'Jump',right-64,base-56-jumpLift,56,56)
  }
  const free=walk?w-2*(edge+128):w-28
  const narrow=free<210
  interactions(Math.min(302,narrow?w-28:free),base-(narrow?Math.max(62+jumpLift,2*r+6):0))
 }
 function point(e:PointerEvent){
  const b=view.getBoundingClientRect()
  const [u,v]=touchDelta(view,e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)
  return [u+w/2,v+h/2]
 }
 function reset(){
  for(const [id,b] of pointers)if(b.key==='run')p.run.release(id)
  pointers.clear()
  if(p)p.stick.current=[0,0]
 }
 function steer(b,x,y){
  const dx=x-b.x-b.w/2,dy=y-b.y-b.h/2,n=Math.max(b.w*.32,Math.hypot(dx,dy))
  p.stick.current=[dx/n,dy/n]
 }
 // Leave unclaimed touches to the 3D camera and the TV raycast.
 function pointer(e:PointerEvent){
  if(!p||view.parentElement?.hidden)return
  const id=e.pointerId
  if(e.type==='pointerdown'){
   const [x,y]=point(e)
   let b=zones.find(b=>contains(b,x,y))
   if(!b){
    if(p.channels&&!zones.some(z=>contains(z,x,y))&&(x<(w-510)/2||x>(w+510)/2||y<(h-360)/2||y>(h+360)/2))p.setChannels(false)
    if(!desk&&!p.open&&!p.channels)return
    b={key:'shade',x:0,y:0,w,h}
   }
   e.stopImmediatePropagation();e.preventDefault()
   try{view.setPointerCapture(id)}catch{return}
   if(b.key==='stick'&&Array.from(pointers.values()).some(s=>s.key==='stick'))b={...b,key:'unused'}
   pointers.set(id,b)
   if(b.key==='stick')steer(b,x,y)
   if(b.key==='run')p.run.press(id)
   if(b.key==='jump')p.jump.current=true
  }else{
   const b=pointers.get(id)
   if(!b)return
   e.stopImmediatePropagation()
   if(e.type==='pointermove'){
    if(b.key!=='stick')return
    const [x,y]=point(e);steer(b,x,y)
   }else{
    pointers.delete(id)
    if(b.key==='stick')p.stick.current=[0,0]
    if(b.key==='run')p.run.release(id)
    if(e.type==='pointerup'&&!b.off){
     const [x,y]=point(e)
     const current=zones.find(z=>z.key===b.key&&contains(z,x,y))
     if(current&&!current.off)current.action?.()
    }
   }
  }
  request()
 }
 const abort=new AbortController(),opts={signal:abort.signal,capture:true}
 for(const event of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'] as const)view.addEventListener(event,pointer,opts)
 window.addEventListener('keydown',e=>{if(e.key==='Escape'||e.code==='KeyM'){desk=false;request()}},opts)
 window.addEventListener('blur',reset,opts)
 document.addEventListener('visibilitychange',reset,opts)
 const observer=new ResizeObserver(request);observer.observe(canvas)
 return {
  update(next){
   if(next.state.arena?.game!==p?.state.arena?.game)page=0
   if(!next.fair||next.riding||next.open)desk=false
   if(p&&(next.open!==p.open||next.channels!==p.channels||next.pawnOpen!==p.pawnOpen||next.watch!==p.watch||!!next.riding!==!!p.riding||!!next.room?.seated!==!!p.room?.seated))reset()
   p=next;request()
  },
  dispose(){abort.abort();observer.disconnect();cancelAnimationFrame(frame);reset()}
 }
}
