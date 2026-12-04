import samples from './foley.json';
import {acoustics,sharedWall,distance} from './layout.js';
export function makeSound(listener){
 const bank={},variants={};let ac,master,convolver,noise,muted=false,drone,analysis,rainGain;const trace=[];
 function start(){
 if(ac){ac.resume().catch(()=>{});return}
 ac=new AudioContext();master=ac.createGain();master.gain.value=muted?0:.68;
 const compressor=ac.createDynamicsCompressor();compressor.threshold.value=-14;compressor.ratio.value=5;master.connect(compressor);analysis=ac.createAnalyser();compressor.connect(analysis);analysis.connect(ac.destination);
 for(const [name,base64] of Object.entries(samples)){const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));ac.decodeAudioData(bytes.buffer).then(b=>bank[name]=b).catch(()=>{})}
 noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 const ir=ac.createBuffer(2,ac.sampleRate*1.65,ac.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let low=0;for(let i=0;i<d.length;i++){low=.6*low+.4*(Math.random()*2-1);d[i]=i<ac.sampleRate*.023?0:low*Math.pow(1-i/d.length,4)}}
 const rain=ac.createBufferSource(),rainFilter=ac.createBiquadFilter();rain.buffer=noise;rain.loop=true;rainFilter.type='lowpass';rainFilter.frequency.value=2900;rainGain=ac.createGain();rainGain.gain.value=0;rain.connect(rainFilter);rainFilter.connect(rainGain);rainGain.connect(master);rain.start();
 convolver=ac.createConvolver();convolver.buffer=ir;const wet=ac.createGain();wet.gain.value=.29;convolver.connect(wet);wet.connect(master);
 drone=ac.createGain();drone.gain.value=.025;drone.connect(master);
 for(const hz of [43.7,66.1,88.3]){const o=ac.createOscillator();o.frequency.value=hz;o.connect(drone);o.start()}
 }
 function emit(kind,src=listener(),volume=1,material='tile',surging=false){
 if(!ac)return;const ear=listener(),sp=src===ear?{d:0,loss:0,from:src}:acoustics(src,ear);
 const radius=({boot:11,drag:12,hinge:14,closer:16,bolt:8,whistle:6})[kind];
 if(radius&&sharedWall(ear,src)){
 const direct=distance(ear,src);
 const cutoff=({boot:surging?36:32,drag:surging?36:34,hinge:38,closer:44,bolt:25,whistle:16})[kind];
 const wallD=cutoff*direct/radius;
 if(direct<radius&&wallD<sp.d){
 const mix=Math.min(1,(sp.d-wallD)/4);sp.d=wallD;sp.loss+=(2.3-sp.loss)*mix;
 sp.from={x:sp.from.x+(src.x-sp.from.x)*mix,z:sp.from.z+(src.z-sp.from.z)*mix}}
 }
 const step=kind==='boot'||kind==='drag';
 let fade;
 if(step)fade=surging?[24,36]:kind==='drag'?[22,34]:[21,32];
 else if(kind==='hinge')fade=[25,38];
 else if(kind==='closer')fade=[29,44];
 else if(kind==='latch')fade=[5,11];
 if(fade){
 const [start,end]=fade;if(sp.d>=end)return;
 const t=Math.max(0,(sp.d-start)/(end-start));volume*=1-t*t*(3-2*t);
 }
 // Preserve close transients and lift the approach before the distance fade.
 if((step&&!surging)||kind==='hinge'||kind==='closer')volume*=1+.78*Math.min(1,sp.d/12);
 const dx=sp.from.x-ear.x,dz=sp.from.z-ear.z,d=Math.hypot(dx,dz);
 const side=d?(dx*Math.cos(ear.yaw)-dz*Math.sin(ear.yaw))/d:0;
 const pan=ac.createPanner(),filter=ac.createBiquadFilter(),bus=ac.createGain();filter.type='lowpass';filter.frequency.value=Math.max(360,12000/(1+sp.loss*2.7+sp.d*.07));const localZ=d?(dx*Math.sin(ear.yaw)+dz*Math.cos(ear.yaw))/d:-1;pan.panningModel='HRTF';pan.distanceModel='linear';pan.rolloffFactor=0;pan.positionX.value=side;pan.positionZ.value=localZ;pan.positionY.value=kind==='drip'?.27:-.17;
 bus.gain.value=volume/(1+sp.d*.115)/(1+sp.loss*.49);filter.connect(pan);pan.connect(bus);bus.connect(master);bus.connect(convolver);
 trace.push({kind,d:+sp.d.toFixed(1),loss:sp.loss,pan:side});if(trace.length>24)trace.shift();
 let count=0;function layer(type,hz,end,at,len,amp,bandwidth=.8,attack=.007){
 const t=ac.currentTime+at,env=ac.createGain(),src=type==='noise'?ac.createBufferSource():ac.createOscillator(),bp=ac.createBiquadFilter();
 if(type==='noise'){src.buffer=noise;bp.type='bandpass';bp.Q.value=bandwidth;bp.frequency.setValueAtTime(hz,t);bp.frequency.exponentialRampToValueAtTime(end,t+len)}
 else{src.type=type;src.frequency.setValueAtTime(hz,t);src.frequency.exponentialRampToValueAtTime(end,t+len);bp.type='allpass'}
 env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(amp*(sampled?.31:1),t+attack);env.gain.exponentialRampToValueAtTime(.0001,t+len);
 src.connect(bp);bp.connect(env);env.connect(filter);if(type==='noise')src.start(t,Math.random()*.32);else src.start(t);src.stop(t+len+.01);count++;src.onended=()=>{src.disconnect();bp.disconnect();env.disconnect();if(--count===0){filter.disconnect();pan.disconnect();bus.disconnect()}}
 }
 const choices={shoe:['footstep00','footstep03','footstep04','footstep07'],boot:['footstep01','footstep05','footstep09'],drag:['footstep02','footstep06','footstep08'],latch:['metalClick','metalLatch'],bolt:['metalLatch'],hinge:['doorOpen_1','creak2','doorOpen_2'],closer:['doorClose_1','doorClose_2'],switch:['metalClick']};
 const names=choices[kind];let sampled=false;
 if(names){const k=(variants[kind]??0)%names.length;variants[kind]=k+1;const buf=bank[names[k]];
 if(buf){sampled=true;const source=ac.createBufferSource(),g=ac.createGain();source.buffer=buf;source.playbackRate.value=(kind==='drag'?.66:kind==='boot'?.79:1)*(.93+Math.random()*.12);g.gain.value=kind==='switch'?.38:.93;source.connect(g);g.connect(filter);count++;source.start();source.onended=()=>{source.disconnect();g.disconnect();if(--count===0){filter.disconnect();pan.disconnect();bus.disconnect()}}}}
 const v=.9+Math.random()*.22;
 if(['shoe','boot','drag'].includes(kind)){
 const heavy=kind!=='shoe';layer('sine',heavy?95:125,43,0,.19,heavy?.68:.33);layer('noise',820*v,250,0,.085,.59);layer('noise',1900*v,790,.055,.11,.29);
 if(material==='grate'){for(const [f,a] of [[342,.21],[811,.11],[1451,.045]])layer('sine',f*v,f*v,.014,.29,a)}
 else layer('noise',2600,850,.039,.09,.16);
 if(kind==='drag')layer('noise',1100,390,.105,.38,.48,.65,.065)
 }else if(kind==='hinge'){layer('triangle',405*v,690*v,0,.57,.12);layer('noise',1550,740,.04,.62,.27,3,.12);layer('sine',790,590,.15,.37,.11)}
 else if(kind==='latch'||kind==='bolt'){layer('noise',2800,600,0,.07,.8);layer('triangle',510,170,.035,.115,.22);if(kind==='bolt')layer('noise',920,370,.06,.33,.62,.8,.05)}
 else if(kind==='closer'){layer('noise',800,160,0,.18,.72);layer('sine',126,43,.008,.28,.6);layer('noise',2400,600,.08,.08,.34)}
 else if(kind==='tick'){layer('sine',860,840,0,.09,.16);layer('noise',3600,2700,0,.023,.24)}
 else if(kind==='siren'){layer('sawtooth',125,225,0,.62,.13,1,.20);layer('sine',254,450,0,.58,.21,1,.16)}
 else if(kind==='whistle'){layer('noise',1400,850,0,.62,.22,2,.13);layer('sine',1040,873,.14,.29,.12,1,.05)}
 else if(kind==='breath'){layer('noise',980,470,0,.55,.25,.6,.105)}
 else if(kind==='drip'){layer('sine',840*v,1490*v,0,.075,.22);layer('sine',590,425,.06,.15,.12)}
 else if(kind==='catch'){layer('noise',1600,320,0,.64,.85,.7,.04);layer('sawtooth',96,37,0,.65,.32)}
 else if(kind==='bird'){layer('sine',1900,2650,0,.18,.15);layer('sine',2400,1900,.21,.17,.13)}
 else layer('noise',1800,680,0,.12,.32)
 }
 return {start,emit,trace,rain(on){if(rainGain){rainGain.gain.setTargetAtTime(on?.14:0,ac.currentTime,.25);drone.gain.setTargetAtTime(on?0:.025,ac.currentTime,.35)}},pause:()=>ac?.suspend(),toggle:()=>{muted=!muted;if(master)master.gain.value=muted?0:.68;return muted},get muted(){return muted},get loaded(){return Object.keys(bank).length},get status(){return ac?.state||'off'},get level(){if(!analysis)return 0;const b=new Uint8Array(analysis.fftSize);analysis.getByteTimeDomainData(b);return Math.max(...b)-Math.min(...b)}}
}
