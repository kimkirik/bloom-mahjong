let context:AudioContext|null=null;
let musicBus:GainNode|null=null,musicSource:AudioBufferSourceNode|null=null,musicBuffer:AudioBuffer|null=null;
let musicLoading:Promise<AudioBuffer>|null=null,rawAudioLoading:Promise<ArrayBuffer>|null=null;
let finaleBuffer:AudioBuffer|null=null,finaleLoading:Promise<AudioBuffer>|null=null,rawFinaleLoading:Promise<ArrayBuffer>|null=null;
let finaleSource:AudioBufferSourceNode|null=null,finaleBus:GainNode|null=null;
let musicWanted=false,musicVolume=.52,musicOffset=0,musicStartedAt=0,musicStage=1,musicRate=1;
let pulseTimer:ReturnType<typeof setInterval>|null=null,pulseStep=0;
let musicError=false;
function fetchAudioBytes(){
 rawAudioLoading??=fetch('/audio/garden-bgm.mp3').then(r=>{if(!r.ok)throw new Error('Music unavailable');return r.arrayBuffer();}).catch(error=>{rawAudioLoading=null;throw error;});
 return rawAudioLoading;
}
function fetchFinaleBytes(){
 rawFinaleLoading??=fetch('/audio/finale-fanfare.mp3').then(r=>{if(!r.ok)throw new Error('Finale unavailable');return r.arrayBuffer();}).catch(error=>{rawFinaleLoading=null;throw error;});
 return rawFinaleLoading;
}
function loadFinale(){
 if(finaleBuffer)return Promise.resolve(finaleBuffer);
 if(!context)return Promise.reject(new Error('Audio is locked'));
 const c=context;
 finaleLoading??=fetchFinaleBytes().then(data=>c.decodeAudioData(data.slice(0))).then(buffer=>{finaleBuffer=buffer;return buffer;}).catch(error=>{finaleLoading=null;throw error;});
 return finaleLoading;
}
function loadMusic(){
 if(musicBuffer)return Promise.resolve(musicBuffer);
 if(!context)return Promise.reject(new Error('Audio is locked'));
 const c=context;
 musicLoading??=fetchAudioBytes().then(data=>c.decodeAudioData(data.slice(0))).then(buffer=>{musicBuffer=buffer;musicError=false;return buffer;}).catch(error=>{musicLoading=null;musicError=true;throw error;}).finally(()=>{});
 return musicLoading;
}
function stopFinalPulse(){
 if(pulseTimer){clearInterval(pulseTimer);pulseTimer=null;}
}
function startFinalPulse(){
 stopFinalPulse();
 if(!context||context.state!=='running'||!musicWanted||musicStage<49||musicVolume<=0)return;
 pulseStep=0;
 const beat=()=>{
  if(!context||context.state!=='running'||!musicWanted||musicStage<49||musicVolume<=0)return;
  const c=context,now=c.currentTime,vol=Math.min(1,musicVolume);
  const step=pulseStep%8;
  // Driving low timpani / heartbeat ostinato
  const kick=c.createOscillator(),kg=c.createGain();
  kick.type='sine';
  const accent=step===0||step===4?1:step===6?0.85:0.55;
  kick.frequency.setValueAtTime(step===0?118:step===4?106:92,now);
  kick.frequency.exponentialRampToValueAtTime(42,now+.14);
  kg.gain.setValueAtTime(.0001,now);
  kg.gain.linearRampToValueAtTime(.22*vol*accent,now+.008);
  kg.gain.exponentialRampToValueAtTime(.0001,now+.18);
  kick.connect(kg);kg.connect(c.destination);kick.start(now);kick.stop(now+.2);
  kick.onended=()=>{kick.disconnect();kg.disconnect();};
  // Crisp off-beat rhythmic tick for urgency
  if(step%2===1||step===6){
   const len=Math.ceil(c.sampleRate*.045);
   const buf=c.createBuffer(1,len,c.sampleRate),data=buf.getChannelData(0);
   for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.5);
   const src=c.createBufferSource(),hp=c.createBiquadFilter(),hg=c.createGain();
   src.buffer=buf;hp.type='highpass';hp.frequency.value=5400;
   hg.gain.value=.065*vol*(step===6?1.35:1);
   src.connect(hp);hp.connect(hg);hg.connect(c.destination);src.start(now);
   src.onended=()=>{src.disconnect();hp.disconnect();hg.disconnect();};
  }
  pulseStep++;
 };
 beat();
 pulseTimer=setInterval(beat,240);
}
function beginMusic(){
 if(!context||!musicWanted||musicSource||!musicBuffer)return;
 if(context.state!=='running'){void context.resume().then(beginMusic).catch(()=>{});return;}
 const c=context,bus=c.createGain(),source=c.createBufferSource();
 const targetRate=musicStage>=49?1.12:1;
 source.buffer=musicBuffer;source.loop=true;source.playbackRate.setValueAtTime(targetRate,c.currentTime);
 source.connect(bus);bus.connect(c.destination);
 bus.gain.setValueAtTime(0,c.currentTime);bus.gain.linearRampToValueAtTime(musicVolume,c.currentTime+.25);
 musicStartedAt=c.currentTime;musicRate=targetRate;source.start(0,musicOffset%musicBuffer.duration);musicBus=bus;musicSource=source;
 source.onended=()=>{source.disconnect();bus.disconnect();};
 if(musicStage>=49)startFinalPulse();else stopFinalPulse();
}
export function setBackgroundMusic(enabled:boolean,volume=.52,stage=1){
 musicWanted=enabled;musicVolume=Math.max(0,Math.min(1,volume));musicStage=stage;
 if(!enabled){stopBackgroundMusic();return;}
 if(musicBus&&musicSource&&context){
  const targetRate=stage>=49?1.12:1;
  if(musicRate!==targetRate){
   if(musicBuffer)musicOffset=(musicOffset+(context.currentTime-musicStartedAt)*musicRate)%musicBuffer.duration;
   musicStartedAt=context.currentTime;musicRate=targetRate;
   musicSource.playbackRate.setTargetAtTime(targetRate,context.currentTime,.2);
  }
  musicBus.gain.setTargetAtTime(musicVolume,context.currentTime,.15);
  if(stage>=49){if(!pulseTimer)startFinalPulse();}else stopFinalPulse();
  return;
 }
 void loadMusic().then(beginMusic).catch(()=>{});
}
export function stopBackgroundMusic(){
 musicWanted=false;
 stopFinalPulse();
 const source=musicSource,bus=musicBus;musicSource=null;musicBus=null;
 if(source&&bus&&context&&musicBuffer){musicOffset=(musicOffset+(context.currentTime-musicStartedAt)*musicRate)%musicBuffer.duration;bus.gain.cancelScheduledValues(context.currentTime);bus.gain.setTargetAtTime(0,context.currentTime,.06);source.stop(context.currentTime+.2);}
}
export function audioStatus(){return {context:context?.state??'locked',musicPlaying:!!musicSource,musicReady:!!musicBuffer,musicError,track:'Last Garden BGM'};}
export async function unlockAudio(){try{context??=new AudioContext();if(context.state==='suspended')await context.resume();void loadMusic().catch(()=>{});void loadFinale().catch(()=>{});}catch{}}
export function stopFinaleAudio(){
 const source=finaleSource,bus=finaleBus;finaleSource=null;finaleBus=null;
 if(source&&bus&&context){try{bus.gain.setTargetAtTime(0,context.currentTime,.05);source.stop(context.currentTime+.12);}catch{}}
}
export function playFireworkSound(volume:number,pan=0){
 if(!context||volume<=0)return;
 const c=context,now=c.currentTime,vol=Math.min(1,volume);
 const master=c.createGain(),stereo=c.createStereoPanner();
 master.gain.value=vol*.58;stereo.pan.value=Math.max(-.85,Math.min(.85,pan));
 master.connect(stereo);stereo.connect(c.destination);
 // 1. Launch whistle (ascending)
 const whistle=c.createOscillator(),wg=c.createGain();
 whistle.type='sine';whistle.frequency.setValueAtTime(380,now);whistle.frequency.exponentialRampToValueAtTime(1480,now+.22);
 wg.gain.setValueAtTime(.0001,now);wg.gain.linearRampToValueAtTime(.09,now+.04);wg.gain.exponentialRampToValueAtTime(.0001,now+.24);
 whistle.connect(wg);wg.connect(master);whistle.start(now);whistle.stop(now+.26);
 // 2. Aerial burst boom (low thump + noise pop)
 const burstAt=now+.22;
 const boom=c.createOscillator(),bg=c.createGain();
 boom.type='sine';boom.frequency.setValueAtTime(132,burstAt);boom.frequency.exponentialRampToValueAtTime(34,burstAt+.36);
 bg.gain.setValueAtTime(.0001,burstAt);bg.gain.linearRampToValueAtTime(.55,burstAt+.012);bg.gain.exponentialRampToValueAtTime(.0001,burstAt+.4);
 boom.connect(bg);bg.connect(master);boom.start(burstAt);boom.stop(burstAt+.42);
 // 3. Burst noise & glittering crackle tail
 const popLen=Math.ceil(c.sampleRate*.45);
 const popBuf=c.createBuffer(1,popLen,c.sampleRate),popData=popBuf.getChannelData(0);
 for(let i=0;i<popLen;i++)popData[i]=(Math.random()*2-1)*Math.pow(1-i/popLen,1.6);
 const popSrc=c.createBufferSource(),lp=c.createBiquadFilter(),pg=c.createGain();
 popSrc.buffer=popBuf;lp.type='bandpass';lp.frequency.value=1200;lp.Q.value=.7;
 pg.gain.setValueAtTime(.42,burstAt);pg.gain.exponentialRampToValueAtTime(.0001,burstAt+.45);
 popSrc.connect(lp);lp.connect(pg);pg.connect(master);popSrc.start(burstAt);
 // Sparkle crackles
 for(let k=0;k<5;k++){
  const at=burstAt+.1+k*.07+Math.random()*.04;
  const clen=Math.ceil(c.sampleRate*.035);
  const cbuf=c.createBuffer(1,clen,c.sampleRate),cdata=cbuf.getChannelData(0);
  for(let i=0;i<clen;i++)cdata[i]=(Math.random()*2-1)*Math.pow(1-i/clen,2);
  const cs=c.createBufferSource(),hp=c.createBiquadFilter(),cg=c.createGain();
  cs.buffer=cbuf;hp.type='highpass';hp.frequency.value=3600;
  cg.gain.value=.16*(1-k*.12);
  cs.connect(hp);hp.connect(cg);cg.connect(master);cs.start(at);
 }
 setTimeout(()=>{master.disconnect();stereo.disconnect();},1200);
}
export async function playFinaleFanfare(volume:number){
 stopFinaleAudio();
 await unlockAudio();
 if(!context||volume<=0)return;
 try{
  const buf=await loadFinale();
  if(!context)return;
  const c=context,bus=c.createGain(),source=c.createBufferSource();
  source.buffer=buf;source.connect(bus);bus.connect(c.destination);
  bus.gain.setValueAtTime(Math.min(1,volume),c.currentTime);
  source.start(0);
  finaleBus=bus;finaleSource=source;
  source.onended=()=>{if(finaleSource===source){finaleSource=null;finaleBus=null;}source.disconnect();bus.disconnect();};
 }catch{
  sound('finale',volume);
 }
}
type SoundKind='select'|'match'|'error'|'win'|'start'|'urgent'|'tick'|'finale';
export function sound(kind:SoundKind,volume:number,streak=1){
 if(!context||volume<=0)return;
 const c=context,now=c.currentTime,master=c.createGain(),limiter=c.createDynamicsCompressor();
 master.gain.value=Math.min(1,volume)*.52;
 limiter.threshold.value=-12;limiter.knee.value=12;limiter.ratio.value=8;limiter.attack.value=.003;limiter.release.value=.15;
 master.connect(limiter);limiter.connect(c.destination);
 // A soft music dip leaves room for the chimes, then restores the chosen volume.
 if(musicBus&&kind!=='select'&&kind!=='tick'){
  const gain=musicBus.gain;gain.cancelScheduledValues(now);gain.setTargetAtTime(musicVolume*.57,now,.035);gain.setTargetAtTime(musicVolume,now+(kind==='finale'?4.2:.38),.18);
 }
 const tone=(frequency:number,delay:number,duration:number,type:OscillatorType='sine',level=.3,end=frequency,pan=0)=>{
  const osc=c.createOscillator(),gain=c.createGain(),stereo=c.createStereoPanner();
  const at=now+delay;osc.type=type;osc.frequency.setValueAtTime(frequency,at);osc.frequency.exponentialRampToValueAtTime(Math.max(20,end),at+duration);
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level,at+.006);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  stereo.pan.value=pan;osc.connect(gain);gain.connect(stereo);stereo.connect(master);osc.start(at);osc.stop(at+duration+.02);
  osc.onended=()=>{osc.disconnect();gain.disconnect();stereo.disconnect();};
 };
 const shimmer=(delay:number,duration:number,level:number)=>{
  const buffer=c.createBuffer(1,Math.ceil(c.sampleRate*duration),c.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,2);
  const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=buffer;filter.type='highpass';filter.frequency.value=4200;gain.gain.value=level;
  source.connect(filter);filter.connect(gain);gain.connect(master);source.start(now+delay);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
 };
 const bell=(f:number,at:number,strength:number,pan:number)=>{tone(f,at,.47,'sine',strength,f,pan);tone(f*2.76,at,.16,'sine',strength*.18,f*2.76,-pan);};
 if(kind==='select'){tone(920,0,.095,'sine',.32,480);tone(1550,.014,.07,'sine',.09);}
 if(kind==='match'){
  const lift=2**(Math.min(9,Math.max(0,streak-1))/24);
  tone(170,0,.15,'sine',.65,55);shimmer(.015,.2,.28);
  [784,988,1175,1568].forEach((f,i)=>bell(f*lift,i*.047,.36-i*.04,(i-1.5)*.25));
  if(streak>=3){[523,659,784].forEach((f,i)=>tone(f*lift,.08,.32,'triangle',.12,f*lift,(i-1)*.4));bell(2093*lift,.25,.17,.45);}
  if(streak>=6){[1319,1568,2093,2637].forEach((f,i)=>bell(f,.28+i*.055,.14,(i%2?1:-1)*.55));shimmer(.25,.35,.13);}
 }
 if(kind==='error'){[330,277,196].forEach((f,i)=>{tone(f,i*.075,.23,'triangle',.4,f*.65);tone(f*2,i*.075,.14,'sine',.11,f*1.4);});tone(85,.08,.16,'sine',.25,48);}
 if(kind==='urgent'){[659,880,659].forEach((f,i)=>bell(f,i*.14,.27,0));}
 if(kind==='tick'){tone(900+streak*35,0,.085,'sine',.28,700);tone(140,0,.06,'triangle',.14);}
 if(kind==='win'||kind==='start'){
  [523,659,784,1047,1319,1568].forEach((f,i)=>{bell(f,i*.075,.3,(i-2.5)*.15);tone(f/2,i*.075,.42,'triangle',.12);});
  [523,659,784].forEach(f=>tone(f,.5,.8,'triangle',.15));shimmer(.48,.6,.2);
 }
 if(kind==='finale'){
  // Five-second victory fanfare: brass rise → sustained chords → sparkling finish.
  [262,330,392,523,659,784,1047].forEach((f,i)=>{tone(f,i*.105,.62,'sawtooth',.22,f*1.015,(i-3)*.13);tone(f/2,i*.105,.7,'triangle',.11,f/2,(3-i)*.09);bell(f*2,i*.105+.025,.2,(3-i)*.12);});
  [[523,659,784],[587,740,880],[659,831,988],[784,988,1175]].forEach((chord,i)=>chord.forEach((f,n)=>tone(f,1.05+i*.72,1.08,'sawtooth',.13,f,(n-1)*.28)));
  [1047,1319,1568,2093,2637,3136].forEach((f,i)=>bell(f,3.85+i*.105,.25,(i%2?.66:-.66)));
  [392,523,659,784].forEach((f,i)=>tone(f,4.45+i*.04,1.15,'triangle',.18,f,(i-1.5)*.22));
  shimmer(.14,.62,.25);shimmer(1.7,.75,.22);shimmer(3.75,1.05,.3);shimmer(4.5,.9,.24);
 }
 setTimeout(()=>{master.disconnect();limiter.disconnect();},kind==='finale'?6200:2000);
}
