let context:AudioContext|null=null;
let musicBus:GainNode|null=null,musicWanted=false,musicVolume=.52,musicStage=1,musicLoop:ReturnType<typeof setTimeout>|null=null;
// Four intentionally distinct cues: stages 1-3, 4-6, 7-8, and a tense stage 9 finale.
const STAGE_THEMES=[
 [262,112,'triangle',[0,3,7,10,12,10,7,3]],
 [349,120,'triangle',[0,4,7,10,14,11,9,7]],
 [392,126,'sine',[0,3,7,10,15,14,10,7]],
 [247,144,'sawtooth',[0,1,6,7,10,13,7,1]],
] as const;
const themeForStage=(stage:number)=>stage<=3?0:stage<=6?1:stage<=8?2:3;
function haltMusic(){
 if(musicLoop){clearTimeout(musicLoop);musicLoop=null;}
 const bus=musicBus;musicBus=null;
 if(bus&&context){bus.gain.cancelScheduledValues(context.currentTime);bus.gain.setTargetAtTime(0,context.currentTime,.05);setTimeout(()=>bus.disconnect(),240);}
}
function stageTone(c:AudioContext,bus:GainNode,f:number,at:number,d:number,type:OscillatorType,level:number,pan=0){
 const osc=c.createOscillator(),gain=c.createGain(),stereo=c.createStereoPanner();osc.type=type;osc.frequency.setValueAtTime(f,at);
 gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level,at+.025);gain.gain.exponentialRampToValueAtTime(.0001,at+d);
 stereo.pan.value=pan;osc.connect(gain);gain.connect(stereo);stereo.connect(bus);osc.start(at);osc.stop(at+d+.03);osc.onended=()=>{osc.disconnect();gain.disconnect();stereo.disconnect();};
}
function playStageBar(){
 if(!context||!musicBus||!musicWanted||context.state!=='running')return;
 const c=context,bus=musicBus,[root,bpm,wave,melody]=STAGE_THEMES[themeForStage(musicStage)],beat=60/bpm,bar=beat*4,at=c.currentTime+.04;
 // A 16-bar funky jazz suite: swing syncopation, walking bass and brass-like stabs.
 const phrase=musicPhrase++%16,scale=[0,2,3,4,7,9,10],chords=[[0,2,4,6],[5,0,2,4],[3,5,0,2],[4,6,1,3]],chord=chords[Math.floor(phrase/4)%4];
 melody.forEach((step,i)=>{const variation=phrase%4===3&&i%2===1?-2:phrase%4===2&&i%3===0?2:0,f=root*2**((step+variation)/12),t=at+i*beat*.5+(i%2?beat*.09:0),tense=musicStage===9;stageTone(c,bus,f,t,beat*(tense?.42:.28),tense?'sawtooth':wave,tense?.105:.07,(i%2?.28:-.28));if(i%2===0)stageTone(c,bus,f/2,t,beat*.25,'triangle',.028,0);});
 chord.forEach((interval,n)=>stageTone(c,bus,root*2**((scale[interval]-12)/12),at,bar*.92,'sawtooth',.016,(n-1.5)*.18));
 for(let beatIndex=0;beatIndex<4;beatIndex++){
  const t=at+beatIndex*beat;
  const walk=[0,7,10,5][(beatIndex+phrase)%4];
  stageTone(c,bus,root/4*2**(walk/12),t,beat*.36,'triangle',beatIndex===0?.14:.09,0);
  // clipped brass chords land on the swung offbeats
  if(beatIndex===1||beatIndex===3)chord.slice(0,3).forEach((interval,n)=>stageTone(c,bus,root*2**((scale[interval]+12)/12),t+beat*.5,beat*.18,'sawtooth',.032,(n-1)*.35));
 }
 musicLoop=setTimeout(playStageBar,Math.max(300,(bar-.08)*1000));
}
let musicPhrase=0;
function beginMusic(){
 if(!context||context.state!=='running'||!musicWanted||musicBus)return;
 const c=context,bus=c.createGain();bus.gain.setValueAtTime(0,c.currentTime);bus.gain.linearRampToValueAtTime(musicVolume,c.currentTime+.32);bus.connect(c.destination);musicBus=bus;playStageBar();
}
export function setBackgroundMusic(enabled:boolean,volume=.52,stage=1){
 musicWanted=enabled;musicVolume=Math.max(0,Math.min(1,volume));
 if(!enabled){haltMusic();return;}
 if(musicBus&&themeForStage(musicStage)!==themeForStage(stage)){haltMusic();musicPhrase=0;}
 musicStage=Math.max(1,Math.min(STAGE_THEMES.length,stage));
 if(musicBus&&context){musicBus.gain.setTargetAtTime(musicVolume,context.currentTime,.15);return;}
 beginMusic();
}
export function stopBackgroundMusic(){musicWanted=false;haltMusic();}
export function audioStatus(){return {context:context?.state??'locked',musicPlaying:!!musicBus,musicReady:!!context,musicError:false,track:musicStage===9?'라스트 가든 긴장 테마':`펑키 재즈 테마 ${themeForStage(musicStage)+1}/3`};}
export async function unlockAudio(){try{context??=new AudioContext();if(context.state==='suspended')await context.resume();}catch{}}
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
