import {ghostDance} from './ghostDance.js'
import {haunt} from './haveli.js'
import {checkpoint,restored} from './reload.js'
import WorldHud from './WorldHud'
import './arena.css'
import {television,seatPose,tappedTV} from './television.js'
import {pawnShop} from './pawnShop.js'
import PawnShopModal from './PawnShopModal'
import {secretDoor,nearSecretDoor,addSecretDoorClue,createHiddenClub,clubBounds,clubSpawn,canStepClub,nearClubBar,nearClubExit} from './hiddenClub.js'
import {createDrunkState} from './drunkState.js'
import {clubAudio} from './clubAudio.js'
import {ropeShow} from './ropeShow.js'
import {chowkTyre} from './chowkTyre.js'
import {nearbyVoice} from './nearbyVoice.js'
import {soundtrack} from './reactions.js'
import {movement,runHold} from './worldMovement.js'
import {pixelRatio} from './renderBudget'
import {nearby} from './worldAudio.js'
import {listener,stopReaction} from './reactions.js'
import {neighbourhood} from './neighbourhood'
import {magician,stage} from './magic'
import {evening} from './melaEvening'
import {ambience} from './melaAudio'
import React,{useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {buildTown,places,floorAt,canStep} from './mohalla'
import './world.css'
import {buildFoodMarket} from './foodModels'
import {order,advanceFood,foodPacket} from './streetFood'
import {fairRiders} from './fairRiders'
import {inFair} from './rides'
import {touchDelta} from './viewport.js'
import WorldMatch from './WorldMatch'
import {liveScene} from './liveScene'
import {directions} from './directions'
import {software} from './software'
import {savedLook,saveLook,portraits,characterOrder} from './gear'
import {avatar,residents,looks,nameplates} from './residents'
import {connectWorld} from './worldNet'

function explore(canvas,stick,report,paused,profile,update,run,jump,orbit,audio,voice,display,quiet,openChannels,openPawn){
 const mobile=matchMedia('(pointer:coarse)').matches
 const context=canvas.getContext('webgl2',{antialias:!mobile})
 const gl=context?new T.WebGLRenderer({canvas,context,antialias:!mobile}):software(canvas)
 if(context){
 gl.setPixelRatio(pixelRatio(mobile?1.25:1.5))
 gl.shadowMap.enabled=true
 gl.shadowMap.type=T.PCFShadowMap
 }
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.12,240)
 scene.background=new T.Color(0xffe2b4)
 scene.fog=new T.FogExp2(0xffdeb1,.0095)
 const sun=new T.DirectionalLight(0xffe2aa,2.1)
 sun.position.set(-42,68,-26);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-76,right:76,top:76,bottom:-76,far:190})
 const shadowSize=matchMedia("(pointer:coarse)").matches?1024:2048
 sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.normalBias=.055
 const {town,signs,walls,animate,anchors}=buildTown(!!context)
 const riders=fairRiders(anchors)
 const sky=new T.HemisphereLight(0xfff6e1,0xffdbc0,1.64)
 scene.add(town,sun,sky)
 const festival=evening(scene,sun,sky,!!context)
 let fairPeers=0
 const tv=television(scene,display)
 const pawn=pawnShop(scene)
 const secretClue=addSecretDoorClue(scene)
 const drunk=createDrunkState()
 const partyAudio=clubAudio()
 let club=null,inClub=false,clubFirstPerson=false,lastFov=59
 const dance=ghostDance(scene)
 const show=ropeShow(scene,walls,audio.dholak)
 const streetLife=neighbourhood(scene)
 const right=new T.Vector3()
 const perform=magician(scene,audio.speak)
 signs.push(['TV wala ghar',25,3.38,12.1,3.42])
 signs.push(['Pawn Shop',29.35,3.88,-8,3.2])
 signs.push(['Jaadu Show',stage[0],3.52,stage[1],4])
 const markers=[]
 for(const [label,x,y,z,width] of signs){
  const c=document.createElement('canvas');c.width=512;c.height=116
  const g=c.getContext('2d')!
  g.fillStyle='#103d42';g.beginPath();g.roundRect(4,4,504,108,32);g.fill()
  g.strokeStyle='#ffcd69';g.lineWidth=6;g.stroke()
  g.fillStyle='#fff1cb';g.font='bold 54px system-ui';g.textAlign='center';g.fillText(label,256,76,470)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  sprite.position.set(x,y,z);sprite.scale.set(width,width*.227,1);scene.add(sprite);markers.push(sprite)
 }
 const {player,pose}=avatar(profile.look);scene.add(player)
 const market=buildFoodMarket(scene)
 const tags=nameplates(scene)
 const crowd=residents(scene,market,tags.mark)
 let meal=null
 const games=liveScene(scene,tags.mark)
 let height=0,velocity=0
 let yaw=0,pitch=.24,step=0,last=performance.now(),next=0,drag=null
 const keys=new Set<string>()
 const pos=player.position,target=new T.Vector3(),dir=new T.Vector3(),ray=new T.Ray(),hit=new T.Vector3()
 const blockers=[...walls,{x:34,z:-35,w:20,d:18,h:4}].map(b=>new T.Box3(
  new T.Vector3(b.x-b.w/2-.18,0,b.z-b.d/2-.18),new T.Vector3(b.x+b.w/2+.18,b.h+.2,b.z+b.d/2+.18)))
 const guide=directions(scene,walls)
 pos.set(Math.random()*5-2.5,.08,8+Math.random()*2)
 const tyre=chowkTyre(scene,player,(x,z)=>canStep(walls,x,z,floorAt(pos.x,pos.z)))
 const saved=restored('world')
 const previous=saved?.session
 if(previous){
  const {x,z,a}=previous.position
  pos.set(x,floorAt(x,z),z);player.rotation.y=a
  yaw=saved.yaw;pitch=saved.pitch
  tv.restore(pos,saved.tv)
 }
 const net=connectWorld(profile,state=>{
  if(state.retry){update(state);return}
  if(state.arena?.seat>=0){
   games.sync(null)
   update(state)
   return
  }
  const wasSeated=riders.seated
  riders.sync(state)
  const occupied=new Set(state.fair?.seats.map(p=>p.id))
  fairPeers=state.peers.filter(inFair).length
  crowd.sync(state.peers.filter(p=>!occupied.has(p.id)))
  games.sync(state.arena)
  if(!wasSeated&&riders.seated){guide.select(-1);reset();height=velocity=0}
  update(state)
 },voice,previous)
 let lastWidth=0,lastHeight=0
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h||(lastWidth===w&&lastHeight===h))return
  lastWidth=w;lastHeight=h
  camera.aspect=w/h;camera.updateProjectionMatrix();gl.setSize(w,h,false)
 }
 resize()
 function enterClub(){
  if(inClub||riders.seated||tv.seated||meal||orbit.current)return
  club??=createHiddenClub()
  inClub=true
  tyre.drop();guide.select(-1);voice.stop()
  reset();height=velocity=0
  club.scene.add(player)
  pos.set(clubSpawn.x,.05,clubSpawn.z)
  player.rotation.set(0,Math.PI,0)
  yaw=clubSpawn.yaw;pitch=.22
  clubFirstPerson=false
  next=0
 }
 function exitClub(){
  if(!inClub)return
  inClub=false
  partyAudio.update(false,0,true)
  scene.add(player)
  pos.set(secretDoor.exitReturnX,floorAt(secretDoor.exitReturnX,secretDoor.exitReturnZ),secretDoor.exitReturnZ)
  player.rotation.set(0,-Math.PI/2,0)
  yaw=-Math.PI/2;pitch=.22
  reset();height=velocity=0
  if(lastFov!==59){lastFov=59;camera.fov=59;camera.updateProjectionMatrix()}
  next=0
 }
 const down=e=>{
  if(paused.current||tv.seated)return
  if(!tv.seated&&e.code==='KeyE'&&!e.repeat&&!meal&&!riders.seated&&!orbit.current){
   if(inClub){
    if(nearClubExit(pos.x,pos.z))exitClub()
    else if(nearClubBar(pos.x,pos.z)){drunk.drink('beer');next=0}
   }else{
    const insideShop=pawn.status(pos)
    if(insideShop?.nearby)openPawn(insideShop.nearby)
    else if(nearSecretDoor(pos.x,pos.z))enterClub()
    else{tyre.toggle();next=0}
   }
  }
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump.current=true}
  keys.add(e.code)
 }
 const up=e=>keys.delete(e.code)
 const travel=movement()
 const reset=()=>{keys.clear();stick.current=[0,0];drag=null;run.reset();jump.current=false;travel(0,0,yaw,false,false,false,false,true)}
 document.addEventListener('visibilitychange',reset)
 const stopSaving=checkpoint('world',()=>({profile,yaw,pitch,session:net.snapshot(),tv:tv.snapshot()}))
 const observer=new ResizeObserver(()=>{
  if(canvas.clientWidth&&canvas.clientHeight)resize()
 })
 observer.observe(canvas)
 window.addEventListener('keydown',down)
 window.addEventListener('keyup',up);window.addEventListener('blur',reset)
 let tap=null
 canvas.onpointerdown=e=>{
  if(drag||paused.current)return
  canvas.setPointerCapture(e.pointerId);drag=e
  tap=!inClub&&(tv.status(pos)||pawn.status(pos))?e:null
 }
 canvas.onpointerup=e=>{
  if(!tap||tap.pointerId!==e.pointerId||paused.current||inClub)return
  const inTv=!!tv.status(pos),inShop=!!pawn.status(pos)
  if(!inTv&&!inShop)return
  if(Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)>9)return
  const b=canvas.getBoundingClientRect()
  const [dx,dy]=touchDelta(canvas,e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)
  if(inTv&&tappedTV(camera,dx,dy,canvas.clientWidth,canvas.clientHeight))openChannels()
  else if(inShop){
   const picked=pawn.pick(camera,dx,dy,canvas.clientWidth,canvas.clientHeight)
   if(picked)openPawn(picked)
  }
 }
 canvas.onpointermove=e=>{
  if(drag?.pointerId!==e.pointerId)return
  if(tap){
   if(Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<=9)return
   tap=null
  }
  if(tv.seated)return
  const [dx,dy]=touchDelta(canvas,e.clientX-drag.clientX,e.clientY-drag.clientY)
  yaw-=dx*.007
  const widePitch=inClub||!!pawn.status(pos)||haunt(pos.x,pos.z).night>.1
  pitch=T.MathUtils.clamp(pitch+dy*.005,widePitch?-.32:.12,widePitch?.85:1.25);drag=e
 }
 canvas.onlostpointercapture=e=>{if(drag?.pointerId===e.pointerId)tap=drag=null}
 const key=(a,b)=>Number(keys.has(a)||keys.has(b))
 let suspended=false
 const renderTown=now=>{
  const dt=Math.min(.075,(now-last)/1000);last=now
  if(paused.current){
   audio.gait?.(null)
   tv.pause();audio.dance(false);partyAudio.update(false,0,true)
   audio.street(null)
   if(!suspended){perform(now,pos,false);reset();suspended=true}
   return
  }
  suspended=false
  const buzzNow=drunk.snapshot()
  const sx=stick.current[0]+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
  const sz=stick.current[1]+key('KeyS','ArrowDown')-key('KeyW','ArrowUp')
  meal=inClub?null:advanceFood(meal,now)
  const serving=meal&&meal.phase!=='hold'
  const blocked=tv.seated||serving||riders.seated||orbit.current||buzzNow.blocked
  if(blocked||meal||inClub)tyre.drop()
  const oldX=pos.x,oldZ=pos.z
  const takeoff=!blocked&&jump.current&&height===0
  const shift=keys.has('ShiftLeft')||keys.has('ShiftRight')
  let {speed,angle:desired}=travel(sx,sz,yaw,run.active,shift,height>0,takeoff,blocked)
  const a=inClub?desired+buzzNow.swayAngle:tyre.turn(desired,dt)+buzzNow.swayAngle
  speed*=buzzNow.speedScale
  if(speed>.2){
   const x=pos.x+Math.sin(a)*dt*speed,z=pos.z+Math.cos(a)*dt*speed
   if(inClub){
    if(canStepClub(x,pos.z))pos.x=x
    if(canStepClub(pos.x,z))pos.z=z
   }else{
    if(canStep(walls,x,pos.z,floorAt(pos.x,pos.z)))pos.x=x
    if(canStep(walls,pos.x,z,floorAt(pos.x,pos.z)))pos.z=z
   }
   player.rotation.y=a+Math.PI;step+=dt*(speed>4.3?15:11)
  }
  if(takeoff)velocity=6.15
  jump.current=false
  velocity-=15*dt;height=Math.max(0,height+velocity*dt)
  if(!height)velocity=0
  const groundY=inClub?.05:floorAt(pos.x,pos.z)
  const travelled=Math.hypot(pos.x-oldX,pos.z-oldZ)
  const buzz=drunk.step(dt,travelled)
  pos.y=groundY+height+buzz.bodyY
  if(inClub){
   // Keep player's reported town coords safely at the entrance so api/world.js accepts packets & hides club location.
   net.move(secretDoor.exitReturnX,secretDoor.exitReturnZ,0,0,null)
   audio.gait?.(null);audio.dance(false);audio.street(null);audio.volume(0)
   partyAudio.update(!document.hidden,dt,quiet.current)
   pose(step,buzz.blocked?0:speed)
   player.rotation.set(buzz.bodyPitch,player.rotation.y,buzz.bodyRoll,'YXZ')
   const desiredFov=59+buzz.fovOffset
   if(Math.abs(desiredFov-lastFov)>.15){lastFov=desiredFov;camera.fov=desiredFov;camera.updateProjectionMatrix()}
   dir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
   if(clubFirstPerson){
    camera.position.set(pos.x,1.55+buzz.cameraHeightOffset,pos.z)
    camera.lookAt(pos.x-dir.x,1.55+buzz.cameraHeightOffset-dir.y,pos.z-dir.z)
    player.visible=false
   }else{
    const eyeY=Math.max(.55,1.48+buzz.cameraHeightOffset*.55)
    target.set(pos.x,eyeY,pos.z)
    const dist=camera.aspect<1?8.4:7.1
    const cx=T.MathUtils.clamp(target.x+dir.x*dist,-clubBounds.halfW-.3,clubBounds.halfW+.3)
    const cz=T.MathUtils.clamp(target.z+dir.z*dist,-clubBounds.halfD-.3,clubBounds.halfD+.3)
    const cy=Math.max(.65,target.y+dir.y*dist)
    camera.position.set(cx,cy,cz)
    camera.lookAt(target)
    player.visible=true
   }
   camera.rotateZ(buzz.cameraRoll)
   club.animate(now,player,buzz.drinking)
   const clubState={bar:nearClubBar(pos.x,pos.z),atExit:nearClubExit(pos.x,pos.z),firstPerson:clubFirstPerson,buzz}
   if(now>=next){next=now+100;report({club:clubState,buzz,atSecretDoor:false,room:null,shop:null,magic:false,x:pos.x,z:pos.z,yaw,food:null,nav:null})}
   gl.render(club.scene,camera)
   return
  }
  const desiredFov=59+buzz.fovOffset
  if(Math.abs(desiredFov-lastFov)>.15){lastFov=desiredFov;camera.fov=desiredFov;camera.updateProjectionMatrix()}
  audio.gait?.(travelled>.0001&&height===0&&!document.hidden?(run.active||shift?'run':'walk'):null)
  pose(step,buzz.blocked?0:speed)
  if(!tv.seated)player.rotation.set(buzz.bodyPitch,player.rotation.y,buzz.bodyRoll,'YXZ')
  tyre.draw(travelled)
  const food=foodPacket(meal,now)
  market.begin(now)
  crowd.draw(dt,pos)
  player.children.at(-1).visible=!food
  market.draw('local',player,food)
  net.move(pos.x,pos.z,player.rotation.y,height,food)
  const room=tv.status(pos)
  const shop=pawn.status(pos)
  const haunted=haunt(pos.x,pos.z)
  const atSecretDoor=!room&&!shop&&!riders.seated&&!meal&&nearSecretDoor(pos.x,pos.z)
  const magic=perform(now,pos,!riders.seated&&!orbit.current&&!meal&&!document.hidden)
  target.copy(pos);target.y+=1.38+buzz.cameraHeightOffset*.4
  dir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  ray.set(target,dir)
  let distance=camera.aspect<1?8:6.4
  for(const b of blockers)if(ray.intersectBox(b,hit))distance=Math.min(distance,hit.distanceTo(target)-.14)
  camera.position.copy(target).addScaledVector(dir,Math.max(.25,distance));camera.lookAt(target)
  camera.rotateZ(buzz.cameraRoll)
  player.visible=distance>1.1
  for(const m of markers){
   const d=Math.hypot(m.position.x-pos.x,m.position.z-pos.z)
   m.visible=d<42 && (m.position.y<3 || d>4)
  }
  if(haunted.night>.9)markers.forEach(m=>m.visible=false)
  if(magic){
   // Leave movement and camera rotation available while watching.
   if(pos.z>stage[1]&&Math.abs(Math.sin(yaw))<.6&&Math.cos(yaw)>0){
    camera.position.lerp(target,.75)
    camera.position.x+=1.42
    camera.lookAt(target.x,target.y-.49,target.z-3)
   }
   markers.forEach(m=>m.visible=false)
  }
  const current=games.draw(now,dt)
  if(current&&orbit.current){
   const angle=yaw+({fight:1.25,gilli:.54,kancha:.58,boat:.6}[current.game]||0)
   const elev=Math.max(({boat:.78,cycle:.66,gilli:.46,kancha:.5}[current.game]||.22),pitch)
   dir.set(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev))
   camera.position.copy(current.focus).addScaledVector(dir,current.radius*(camera.aspect<1&&current.game!=="fight"?1.18:1))
   camera.lookAt(current.focus)
   player.visible=false
   markers.forEach(m=>m.visible=false)
  }
  if(serving){
   const side=meal.phase==='eat'?-1:1
   target.set(pos.x,pos.y+1.32,pos.z)
   camera.position.set(pos.x+side*(meal.phase==='eat'?1.53:2.15),pos.y+1.72,pos.z+(meal.phase==='eat'?1.32:1.5))
   camera.lookAt(target);player.visible=true
   markers.forEach(m=>m.visible=false)
  }
  if(room){
   markers.forEach(m=>m.visible=false)
   if(tv.seated){player.visible=true;seatPose(player,tv.seat)}
   else{
    // Step the eye back at the knobs so the whole set stays in view.
    const tuning=room.zone==='tune'&&dir.z>.4
    camera.position.set(pos.x,1.46,tuning?Math.max(6.93,pos.z):pos.z)
    if(tuning)camera.lookAt(24.87,1.32,5.49)
    else camera.lookAt(pos.x-dir.x,1.46-dir.y,pos.z-dir.z)
    player.visible=false
   }
  }else if(shop||haunted.inside){
   markers.forEach(m=>m.visible=false)
   camera.position.set(pos.x,1.5,pos.z)
   camera.lookAt(pos.x-dir.x,1.5-dir.y,pos.z-dir.z)
   player.visible=false
  }else if(pitch<.12&&haunted.night<=.1){
   pitch=.12
  }
  tv.draw(now,pos,camera,quiet.current)
  pawn.animate(now,pos)
  secretClue.animate(now)
  dance(audio.dance(haunted.inside&&!document.hidden))
  if(now>=next){next=now+100;report({club:null,buzz:buzz.level>.01||buzz.blocked?buzz:null,atSecretDoor,room,shop,tyreAction:tyre.status(),tx:tyre.position.x,tz:tyre.position.z,magic,x:pos.x,z:pos.z,yaw,food,nav:guide.update(pos.x,pos.z,now)})}
  const time=riders.clock(now);animate(time);show(time,pos);const sounds=streetLife(time,pos);audio.volume(festival.draw(time,pos,magic,fairPeers+Number(inFair(pos)))*(magic ? .17 : 1))
  if(riders.seated){
   player.visible=false
   markers.forEach(m=>m.visible=false)
   riders.view(camera,dir)
  }
  audio.street(sounds,pos,right.set(1,0,0).applyQuaternion(camera.quaternion))
  if(!tv.seated&&!shop&&!haunted.inside)tags.mark(player,profile.name,player)
  riders.names(tags.mark)
  tags.draw(camera)
  gl.render(scene,camera)
  if(tv.seated){pos.y=.08;player.rotation.set(0,0,0)}
 }
 gl.setAnimationLoop(renderTown)
 let inMatch=false
 return {exit(){stopSaving();net.close()},enterClub,exitClub,
  toggleClubView(){clubFirstPerson=!clubFirstPerson;next=0},
  drink(id){if(inClub&&nearClubBar(pos.x,pos.z)){drunk.drink(id);next=0}},
  tvAction(cmd,i,file){
   if(['sit','stand','bed','lie'].includes(cmd)){reset();height=velocity=0;tyre.drop();guide.select(-1);yaw=0;pitch=.12}
   tv.action(pos,cmd,i,file);next=0
  },toggleTyre(){tyre.toggle();next=0},act:net.act,navigate:guide.select,
  match(active){
   if(inMatch===active)return
   inMatch=active
   last=performance.now()
   if(active){
    if(inClub)exitClub()
    tyre.drop()
    audio.gait?.(null)
    tv.pause();audio.dance(false);partyAudio.update(false,0,true)
    gl.setAnimationLoop(null)
    audio.street(null);perform(last,pos,false);reset();suspended=true
    // Release the hidden framebuffer while keeping meshes for the return trip.
    gl.setSize(1,1,false)
   }else{
    resize();gl.setAnimationLoop(renderTown)
   }
  },
  order(item){
   if(meal||riders.seated||inClub)return
   meal=order(item,pos.x,pos.z,performance.now())
   if(meal){reset();height=velocity=0;player.rotation.y=0;guide.select(-1);next=0}
  },
  eat(){if(meal?.phase==='hold'){meal=advanceFood(meal,performance.now(),true);reset();player.rotation.y=Math.PI;height=velocity=0;next=0}},
  dispose(){
  audio.dance(false);partyAudio.dispose();secretClue.dispose();club?.dispose();stopSaving();tv.dispose();pawn.dispose();audio.street(null);festival.dispose();net.close();crowd.dispose();gl.setAnimationLoop(null)
  document.removeEventListener('visibilitychange',reset)
  observer.disconnect();window.removeEventListener('keydown',down)
  window.removeEventListener('keyup',up);window.removeEventListener('blur',reset)
  scene.traverse((m:any)=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose();if(m.isInstancedMesh)m.dispose()})
  sun.shadow.dispose();gl.dispose()
 }}
}
export default function World(){
 const [profile,enter]=useState(()=>restored("world")?.profile||null)
 const [name,N]=useState(localStorage.nickname?.slice(0,18)||'')
 const [look,pick]=useState(savedLook)
 const sound=useRef(null)
 if(profile&&!sound.current)sound.current=ambience()
 useEffect(()=>()=>sound.current?.close(),[])
 if(profile)return <Town profile={profile} audio={sound.current}/>
 return <div className="world arrival"><a href="/">Exit</a><form className="atlas" onSubmit={e=>{
  e.preventDefault();if(name.trim()){localStorage.nickname=name.trim();saveLook(look);sound.current=ambience();enter({name:name.trim(),look})}
 }}>
 <small>OPEN WORLD　/　APNA MOHALLA</small><h2>Choose your character</h2>
 <input aria-label="Player name" placeholder="Your nickname" value={name} maxLength={18} onChange={e=>N(e.target.value)}/>
 <div className="portraits">{characterOrder.map(i=>{const [title]=looks[i];return <button type="button" key={title} aria-pressed={look===i} onClick={()=>pick(i)}>
 <svg viewBox="0 0 80 90"><image href={portraits[i]} width="80" height="90"/></svg>{title}</button>})}</div>
 <button className="enter" disabled={!name.trim()}>Enter world →</button>
 <p>Your nickname and avatar will be visible to other players.</p>
 </form></div>
}
function Town({profile,audio}){
 const [muted,setMuted]=useState(audio.muted)
 const display=useRef(null),quiet=useRef(muted)
 quiet.current=muted
 const [mic,setMic]=useState({text:'Mic off',on:false})
 const [voice]=useState(()=>nearbyVoice(setMic))
 const [state,update]=useState<any>({peers:[]})
 const orbit=useRef(false)
 const [watch,setWatch]=useState(false)
 function focus(v){orbit.current=v;setWatch(v)}
 useEffect(()=>{if(!state.arena)focus(false)},[state.arena?.game])
 const jump=useRef(false)
 const [run]=useState(()=>runHold(()=>{}))
 const view=useRef(null),world=useRef(null),stick=useRef([0,0]),paused=useRef(false)
 const [channels,setChannels]=useState(false)
 const [pawnModal,setPawnModal]=useState<{open:boolean,item:any}>({open:false,item:null})
 const openPawn=(item=null)=>{setChannels(false);show(false);setPawnModal({open:true,item})}
 const closePawn=()=>setPawnModal({open:false,item:null})
 const [open,show]=useState(false),[failed,fail]=useState(false)
 const [{x,z,yaw,nav,food,magic,room,shop,club,buzz,atSecretDoor,tyreAction,tx,tz},report]=useState<any>({x:0,z:9,yaw:0,nav:null})
 function toggle(v){if(v){audio.speak(null);voice.stop()}paused.current=v;show(v)}
 useEffect(()=>{
  try{world.current=explore(view.current,stick,report,paused,profile,update,run,jump,orbit,audio,voice,display.current,quiet,()=>setChannels(true),openPawn)}catch(e){console.error(e);fail(true)}
  const shortcut=e=>{if(view.current?.parentElement?.hidden)return;if(e.code==='Escape'){toggle(false);setChannels(false);closePawn()}if(e.code==='KeyM'&&!e.repeat){setChannels(false);closePawn();toggle(!paused.current)}}
  window.addEventListener('keydown',shortcut)
  return ()=>{window.removeEventListener('keydown',shortcut);world.current?.dispose()}
 },[])
 const joined=state.arena?.seat>=0?state.arena:null
 const hear=useRef(listener()).current
 const zone=useRef(null)
 useEffect(()=>{
  if(state.retry||state.arenaError)return
  const local=nearby(state,{x,z,food},watch,magic)
  if(zone.current!==local?.zone||muted)stopReaction()
  zone.current=local?.zone
  if(local&&!muted)hear(local.line,local.now)
 },[state,x,z,food,watch,magic,muted])
 useEffect(()=>stopReaction,[])
 useEffect(()=>{
  paused.current=!!joined||open||channels||pawnModal.open
  world.current?.match(!!joined)
  if(joined){audio.volume(0);focus(false);closePawn()}
 },[!!joined,open,channels,pawnModal.open])
 const riding=state.fair?.seats.some(p=>p.id===state.id)
 const fair=state.fair&&(riding||inFair({x,z}))
 const score=joined?joined.game:room||magic||club||haunt(x,z).inside?null:fair?'fair':'town'
 useEffect(()=>{
  if(!score||score==='fight')return
  const walking=score==='town'||score==='fair'
  const close=soundtrack(()=>score,undefined,walking)
  if(walking)audio.gait=close.gait
  return ()=>{audio.gait=null;close()}
 },[score])
 const area=haunt(x,z).night>.93?places.find(p=>p[0]==='Bhoot Bangla'):places.slice(0,9).find(p=>Math.abs(x-p[2])<14&&Math.abs(z-p[3])<14)
 return <>
 {joined&&<WorldMatch key={joined.game+joined.start} a={joined} retry={state.retry||state.arenaError} act={cmd=>world.current?.act(cmd)}/>}
 <div data-tv-room={room?true:undefined} hidden={!!joined} style={joined?{display:'none'}:undefined} className={room?.seated||watch||riding||(food&&food.phase!=='hold')?"world orbit":"world"}>
 <canvas ref={view} style={{touchAction:"none",WebkitTouchCallout:"none"}} aria-label="Apna Mohalla 3D world"/>
 <canvas ref={display} width="400" height="300" className="tvDisplay" hidden aria-label="TV programme"/>

 {!joined&&<WorldHud {...{view,world,area,room,shop,club,buzz,atSecretDoor,openPawn,pawnOpen:pawnModal.open,x,z,yaw,nav,magic,food,tyreAction,tx,tz,state,voice,mic,muted,failed,open,toggle,channels,setChannels,focus,watch,stick,run,jump,riding,fair}}
  sound={()=>{voice.stop();setMuted(audio.toggle())}}/>}
 {!joined&&pawnModal.open&&<PawnShopModal item={pawnModal.item} onSelect={item=>setPawnModal({open:true,item})} onCatalog={()=>setPawnModal({open:true,item:null})} onClose={closePawn}/>}
 </div>
 </>
}
