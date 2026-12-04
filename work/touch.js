export function touchInput({start,view,playing,look,use,hold,torch,pause}){
 const state={active:false,forward:0,side:0,run:false,crouch:false};
 let reach=0,pressure=0;let move=null,aim=null,using=null,ox,oy,lx,ly,root,pad,stick,action,stance;
 function clear(){reach=pressure=0;move=aim=using=null;state.forward=state.side=0;state.run=false;hold(false);if(pad)pad.hidden=true}
 function activate(e){
 if(e.pointerType!=='touch'||state.active)return;
 state.active=true;document.body.classList.add('touch-play');
 document.querySelector('#keys').textContent='Left thumb · Move farther to sprint  /  Right thumb · Look';
 root=document.createElement('div');root.id='touch-controls';
 root.innerHTML='<div id="pad" hidden><i></i></div><div id="touch-buttons"><button id="use"></button><button id="stance">Crouch</button><button id="torch">Torch</button></div><button id="pause-touch" aria-label="Pause">Ⅱ</button>';
 document.body.append(root);pad=root.querySelector('#pad');stick=pad.firstChild;action=root.querySelector('#use');stance=root.querySelector('#stance');
 stance.onclick=()=>{state.crouch=!state.crouch;state.run=false};
 root.querySelector('#torch').onclick=torch;root.querySelector('#pause-touch').onclick=pause;
 action.onpointerdown=e=>{if(using!==null)return;e.preventDefault();using=e.pointerId;action.setPointerCapture(using);use();hold(true)};
 action.onlostpointercapture=action.onpointerup=action.onpointercancel=e=>{if(using===e.pointerId){using=null;hold(false)}};
 view.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch'||!playing())return;
 if(e.clientX<innerWidth*.5&&move===null){move=e.pointerId;ox=e.clientX;oy=e.clientY;pad.hidden=false;pad.style.left=ox+'px';pad.style.top=oy+'px';stick.style.transform='translate(0,0)'}
 else if(e.clientX>=innerWidth*.5&&aim===null){aim=e.pointerId;lx=e.clientX;ly=e.clientY}else return;
 view.setPointerCapture(e.pointerId)});
 view.addEventListener('pointermove',e=>{if(!playing())return;
 if(e.pointerId===aim){look(e.clientX-lx,e.clientY-ly);lx=e.clientX;ly=e.clientY}
 if(e.pointerId!==move)return;const x=e.clientX-ox,y=e.clientY-oy,d=Math.hypot(x,y),scale=Math.min(1,d/37)/(d||1);
 state.side=d<7?0:x*scale;state.forward=d<7?0:-y*scale;
 reach=d;if(d<60||state.crouch)state.run=false;if(d<76)pressure=0;
 stick.style.transform='translate('+x*Math.min(1,76/(d||1))+'px,'+y*Math.min(1,76/(d||1))+'px)'});
 function release(e){if(e.pointerId===aim)aim=null;if(e.pointerId===move){move=null;reach=pressure=0;state.side=state.forward=0;state.run=false;pad.hidden=true;pad.classList.remove('running')}}
 for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,release);
 function interrupt(){clear();pause()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});screen.orientation?.addEventListener('change',interrupt);window.addEventListener('orientationchange',interrupt);window.addEventListener('blur',interrupt);
 }
 let intent='';start.addEventListener('pointerdown',e=>{intent=e.pointerType});start.addEventListener('click',()=>activate({pointerType:intent}),true);
 return Object.assign(state,{clear,step(dt){if(!state.crouch&&reach>=76)pressure+=dt;else pressure=0;if(pressure>=.2)state.run=true;pad.classList.toggle("running",state.run);pad.style.setProperty("--charge",(state.run?360:Math.min(360,pressure*1800))+"deg")},draw(mode,target,progress,lit){
 root.hidden=!(mode==='play'||mode==='garden');if(root.hidden)return;
 stance.textContent=state.crouch?'Stand':'Crouch';stance.setAttribute('aria-pressed',String(state.crouch));root.querySelector('#torch').setAttribute('aria-pressed',String(lit));
 action.style.visibility=target?'visible':'hidden';if(target){action.textContent=target.label.replace(/^(Hold E|E) · /,(_,k)=>k==='Hold E'?'Hold · ':'');action.style.setProperty('--progress',Math.min(360,progress*360)+'deg')}
 }})
}

