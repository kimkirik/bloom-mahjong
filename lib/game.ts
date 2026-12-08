export const COLS = 15, ROWS = 8, MAX_ROWS = 9, TILE_COUNT = 120, MAX_TILE_COUNT = 135;
// 20-stage progressive campaign:
// Stages 1..10 use the 15x8 grid (30 -> 120 tiles) with distinct shapes.
// Stages 11..20 add an extra row on top (15x9 = 135 cells, 122 -> 134 tiles).
const STAGE_MASK_ROWS: readonly (readonly string[])[] = [
  // Stage 1 (30 tiles): 작은 꽃봉오리
  [
    "...............",
    "......111......",
    ".....11111.....",
    "....1111111....",
    "....1111111....",
    ".....11111.....",
    "......111......",
    "...............",
  ],
  // Stage 2 (48 tiles): 나비 날개
  [
    "...............",
    ".111.......111.",
    ".1111.....1111.",
    "..11111.11111..",
    "..11111.11111..",
    ".1111.....1111.",
    ".111.......111.",
    "...............",
  ],
  // Stage 3 (54 tiles): 하트 정원
  [
    "...111...111...",
    "..11111.11111..",
    "..11111111111..",
    "...111111111...",
    "....1111111....",
    ".....11111.....",
    ".....11.11.....",
    "......1.1......",
  ],
  // Stage 4 (68 tiles): 모래시계
  [
    ".1111111111111.",
    "..11111111111..",
    "....1111111....",
    "......111......",
    "......111......",
    "....1111111....",
    "..11111111111..",
    ".1111111111111.",
  ],
  // Stage 5 (72 tiles): 네잎클로버 정원
  [
    "....111.111....",
    "...111111111...",
    "..11111111111..",
    "..11111.11111..",
    "..11111.11111..",
    "..11111111111..",
    "...111111111...",
    "....111.111....",
  ],
  // Stage 6 (86 tiles): 아치·물결 정원
  [
    "...111111111...",
    "..11111111111..",
    ".11111...11111.",
    "11111.....11111",
    "111111...111111",
    "111111111111111",
    ".1111111111111.",
    "...111...111...",
  ],
  // Stage 7 (94 tiles): 성곽 액자
  [
    "111111111111111",
    "111111111111111",
    "1111.......1111",
    "11111.....11111",
    "1111.......1111",
    "1111.......1111",
    "111111111111111",
    "111111111111111",
  ],
  // Stage 8 (104 tiles): 이중 회랑 미로
  [
    "111111111111111",
    "1111.11111.1111",
    "111111111111111",
    "111...111...111",
    "111...111...111",
    "111111111111111",
    "1111.11111.1111",
    "111111111111111",
  ],
  // Stage 9 (114 tiles): 왕관·다이아몬드 미로
  [
    ".1111111111111.",
    "111111111111111",
    "111111111111111",
    "1111111.1111111",
    "1111111.1111111",
    "111111111111111",
    "111111111111111",
    ".1111111111111.",
  ],
  // Stage 10 (120 tiles): 8행 풀 보드
  [
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
  ],
  // Stage 11 (122 tiles, 15x9): 한 줄 위로 얹은 아치 정원
  [
    "111111111111111",
    "111111111111111",
    "11111.....11111",
    "1111.11111.1111",
    "1111..111..1111",
    "1111.11111.1111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
  ],
  // Stage 12 (124 tiles, 15x9): 9행 성곽 문
  [
    "111111111111111",
    "111111111111111",
    "11111.....11111",
    "11111.....11111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "1111111.1111111",
  ],
  // Stage 13 (126 tiles, 15x9): 9행 이중 회랑
  [
    "111111111111111",
    "1111.11111.1111",
    "111111111111111",
    "1111111.1111111",
    "111111...111111",
    "1111111.1111111",
    "111111111111111",
    "1111.11111.1111",
    "111111111111111",
  ],
  // Stage 14 (128 tiles, 15x9): 9행 X자 정원
  [
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111.1.111111",
    "11111.1.1.11111",
    "111111.1.111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
  ],
  // Stage 15 (130 tiles, 15x9): 9행 다이아몬드 코어
  [
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "1111111.1111111",
    "111111...111111",
    "1111111.1111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
  ],
  // Stage 16 (132 tiles, 15x9): 9행 3연속 창문
  [
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111.111.111.111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
  ],
  // Stage 17 (132 tiles, 15x9): 9행 하단 대칭 틈
  [
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "1111111.1111111",
    "111111.1.111111",
  ],
  // Stage 18 (134 tiles, 15x9): 9행 중앙 1칸 비움
  [
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "1111111.1111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
  ],
  // Stage 19 (134 tiles, 15x9): 9행 왕관 최상단 1칸 비움 + 고난이도
  [
    "1111111.1111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
  ],
  // Stage 20 (134 tiles, 15x9): 중앙 1칸 비움 풀 보드
  [
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "1111111.1111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
  ],
];
// Additional 9-row (15x9) patterns rotated across Stages 21..50 (all even tile counts 124..134)
const EXTRA_9ROW_PATTERNS: readonly (readonly string[])[] = [
  // 124 tiles: 쌍둥이 정원 창
  [
    "111111111111111",
    "111111111111111",
    "1111..111..1111",
    "1111..111..1111",
    "1111111.1111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111.1.111111",
  ],
  // 126 tiles: 중앙 십자 통로
  [
    "111111111111111",
    "1111111.1111111",
    "1111111.1111111",
    "1111111.1111111",
    "11111.....11111",
    "1111111.1111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
  ],
  // 128 tiles: 사선 코너 컷
  [
    ".1111111111111.",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111.1.111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    ".111111.111111.",
  ],
  // 130 tiles: 상하 게이트
  [
    "1111111.1111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111.1.111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111.1.111111",
  ],
  // 132 tiles: 좌우 대칭 포켓
  [
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111.1111111.111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "1111111.1111111",
  ],
  // 134 tiles: 정중앙 1칸 비움 풀 보드
  [
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "1111111.1111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
    "111111111111111",
  ],
];
const ALL_STAGE_MASK_ROWS: readonly (readonly string[])[] = [
  ...STAGE_MASK_ROWS,
  ...Array.from({ length: 30 }, (_, i) => {
    // Stages 21..45 cycle through distinct 9-row patterns; 46..50 tighten toward 134-tile full boards.
    if (i >= 25) return EXTRA_9ROW_PATTERNS[5];
    return EXTRA_9ROW_PATTERNS[i % EXTRA_9ROW_PATTERNS.length];
  }),
];
export const STAGE_MASKS: readonly number[][] = ALL_STAGE_MASK_ROWS.map((rows) =>
  rows.flatMap((row) => [...row].map((ch) => (ch === "1" ? 1 : 0))),
);
export function stageRows(stage: number) {
  return stage >= 11 ? MAX_ROWS : ROWS;
}
export function boardRows(board: readonly number[]) {
  return Math.max(ROWS, Math.round(board.length / COLS));
}
export function stageTileCount(stage: number) {
  const mask = STAGE_MASKS[stage - 1];
  return mask ? mask.reduce((sum, v) => sum + v, 0) : TILE_COUNT;
}
export const STAGE_COUNT = 50, LEGACY_STAGE_COUNT = 6, ARCHIVE_STAGE_COUNT = 20, MAX_STAGE_COUNT = 50;
export const STAGE_SECONDS: readonly number[] = [
  120,140,150,160,170,180,190,200,160,140,
  210,200,195,190,185,180,175,170,160,150,
  ...Array.from({ length: 30 }, (_, i) => Math.max(135, 195 - i * 2)),
];
export const STAGE_TYPES: readonly number[] = [
  10,14,16,18,20,22,24,26,28,30,
  ...Array.from({ length: 40 }, () => 30),
];
export const MOTIFS = ['딸기','오렌지','레몬','라임','포도','복숭아','체리','수박','배','사과','블루베리','파인애플','연꽃','데이지','장미','바이올렛','키위','바나나','망고','용과','코코넛','아보카도','라즈베리','자두','해바라기','튤립','수국','난초','백합','히비스커스'];
export type Point = {x:number;y:number};
export type Status = 'playing'|'stageclear'|'won'|'timeout'|'stuck'|'quit';
export type GameState = {seed:number;board:number[];stage:number;stageCount:number;score:number;hints:number;remainingMs:number;elapsed:number;status:Status;matched:number;bonus:number};
export type GameEvent = {kind:'pair'|'hint'|'next'|'timeout'|'quit';elapsed:number;a?:number;b?:number};
export function random(seed:number){let n=seed>>>0;return ()=>{n+=0x6d2b79f5;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function shuffled<T>(items:T[],rng:()=>number){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export const point=(i:number):Point=>({x:i%COLS,y:Math.floor(i/COLS)});
export function findPath(board:number[],a:number,b:number):Point[]|null {
 const rows=boardRows(board),len=board.length;
 if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=len||b>=len||a===b||board[a]<0||board[a]!==board[b])return null;
 const s=point(a),t=point(b);
 const free=(p:Point)=>p.x<0||p.y<0||p.x>=COLS||p.y>=rows||board[p.y*COLS+p.x]<0||(p.x===s.x&&p.y===s.y)||(p.x===t.x&&p.y===t.y);
 const clear=(p:Point,q:Point)=>{if(p.x!==q.x&&p.y!==q.y)return false;let x=p.x,y=p.y;const dx=Math.sign(q.x-x),dy=Math.sign(q.y-y);if(!free(p))return false;while(x!==q.x||y!==q.y){x+=dx;y+=dy;if(!free({x,y}))return false;}return true;};
 const simplify=(p:Point[])=>p.filter((v,i)=>i===0||v.x!==p[i-1].x||v.y!==p[i-1].y).filter((v,i,ar)=>i===0||i===ar.length-1||!((ar[i-1].x===v.x&&ar[i+1].x===v.x)||(ar[i-1].y===v.y&&ar[i+1].y===v.y)));
 if(clear(s,t))return [s,t];
 for(const c of [{x:s.x,y:t.y},{x:t.x,y:s.y}])if(clear(s,c)&&clear(c,t))return simplify([s,c,t]);
 for(let x=-1;x<=COLS;x++){const p={x,y:s.y},q={x,y:t.y};if(clear(s,p)&&clear(p,q)&&clear(q,t))return simplify([s,p,q,t]);}
 for(let y=-1;y<=rows;y++){const p={x:s.x,y},q={x:t.x,y};if(clear(s,p)&&clear(p,q)&&clear(q,t))return simplify([s,p,q,t]);}
 return null;
}
export function findPair(board:number[]):[number,number]|null {for(let a=0;a<board.length;a++)if(board[a]>=0)for(let b=a+1;b<board.length;b++)if(board[a]===board[b]&&findPath(board,a,b))return [a,b];return null;}
export function reshuffleBoard(board:number[],seed:number){
 const open=board.map((tile,index)=>tile>=0?index:-1).filter((index):index is number=>index>=0);
 const tiles=open.map(index=>board[index]);
 const build=(values:number[])=>{const next=[...board];open.forEach((index,i)=>{next[index]=values[i];});return next;};
 const rng=random(seed);
 for(let attempt=0;attempt<240;attempt++){const next=build(shuffled(tiles,rng));if(findPair(next))return next;}
 const first=tiles.find((tile,index)=>tiles.indexOf(tile)!==index);
 if(first===undefined||open.length<2)return [...board];
 const rest=[...tiles];rest.splice(rest.indexOf(first),1);rest.splice(rest.indexOf(first),1);
 return build([first,first,...shuffled(rest,rng)]);
}
function scoreHardLayout(board:number[]):number{
 let openPairs=0,distSum=0,pairCount=0;
 const byType=new Map<number,number[]>();
 for(let i=0;i<board.length;i++){const t=board[i];if(t<0)continue;const list=byType.get(t);if(list)list.push(i);else byType.set(t,[i]);}
 for(const positions of byType.values()){
  for(let i=0;i<positions.length;i++){
   for(let j=i+1;j<positions.length;j++){
    const a=point(positions[i]),b=point(positions[j]);
    const dist=Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
    distSum+=dist;pairCount++;
    if(dist<=1)distSum-=12;
    if(findPath(board,positions[i],positions[j]))openPairs++;
   }
  }
 }
 if(openPairs===0)return -1e9;
 // Prefer layouts with very few immediate easy matches and wide separation between pairs.
 const openPenalty=openPairs<=4?0:(openPairs-4)*18;
 return (pairCount?distSum/pairCount:0)*20-openPenalty;
}
export function makeBoard(seed:number,stage:number){
 if(!Number.isInteger(stage)||stage<1||stage>MAX_STAGE_COUNT)throw new Error('존재하지 않는 단계입니다.');
 const rng=random(seed+stage*7919);
 const types=shuffled(Array.from({length:30},(_,i)=>i),rng).slice(0,STAGE_TYPES[stage-1]);
 const mask=STAGE_MASKS[stage-1];
 const cellCount=COLS*stageRows(stage);
 const activeIndices=mask?mask.map((v,i)=>v?i:-1).filter(i=>i>=0):Array.from({length:cellCount},(_,i)=>i);
 const pairCount=activeIndices.length/2;
 const half=Array.from({length:pairCount},(_,i)=>types[i%types.length]);
 const pool=[...half,...half];
 const attempts=stage>=45?48:stage>=30?32:stage>=19?24:stage>=9?18:stage>=7?10:1;
 if(attempts>1){
  let bestBoard:number[]|null=null,bestScore=-1e9;
  for(let attempt=0;attempt<attempts;attempt++){
   const values=shuffled(pool,rng);
   const candidate=Array(cellCount).fill(-1);
   activeIndices.forEach((idx,i)=>{candidate[idx]=values[i];});
   const sc=scoreHardLayout(candidate);
   if(sc>bestScore){bestScore=sc;bestBoard=candidate;}
  }
  if(bestBoard&&findPair(bestBoard))return bestBoard;
 }
 const board=Array(cellCount).fill(-1);
 let vals=shuffled(pool,rng);
 activeIndices.forEach((idx,i)=>{board[idx]=vals[i];});
 while(!findPair(board)){vals=shuffled(vals,rng);activeIndices.forEach((idx,i)=>{board[idx]=vals[i];});}
 return board;
}
export function newGame(seed:number,stageCount:number=STAGE_COUNT):GameState{if(stageCount!==STAGE_COUNT&&stageCount!==LEGACY_STAGE_COUNT&&stageCount!==ARCHIVE_STAGE_COUNT)throw new Error('지원하지 않는 게임 구성입니다.');return {seed,board:makeBoard(seed,1),stage:1,stageCount,score:0,hints:3,remainingMs:STAGE_SECONDS[0]*1000,elapsed:0,status:'playing',matched:0,bonus:0};}
export function applyEvent(state:GameState,event:GameEvent):GameState{
 if(!event||!['pair','hint','next','timeout','quit'].includes(event.kind))throw new Error('유효하지 않은 동작입니다.');
 if(!Number.isFinite(event.elapsed)||event.elapsed<state.elapsed||event.elapsed>86400000)throw new Error('유효하지 않은 플레이 시간입니다.');
 if(event.kind==='next'){if(state.status!=='stageclear'||state.stage>=state.stageCount)throw new Error('다음 단계로 이동할 수 없습니다.');const nextStage=state.stage+1;return {...state,stage:nextStage,board:makeBoard(state.seed,nextStage),hints:nextStage===state.stageCount?Math.min(state.hints,1):state.hints,remainingMs:STAGE_SECONDS[state.stage]*1000,elapsed:event.elapsed,status:'playing',bonus:0};}
 if(state.status!=='playing')throw new Error('이미 종료된 게임입니다.');
 const s={...state,board:[...state.board],remainingMs:Math.max(0,state.remainingMs-(event.elapsed-state.elapsed)),elapsed:event.elapsed,bonus:0};
 if(s.remainingMs<=0){s.status='timeout';return s;}
 if(event.kind==='quit'){s.status='quit';return s;}
 if(event.kind==='timeout')throw new Error('아직 시간이 남아 있습니다.');
 let a=event.a,b=event.b;
 if(event.kind==='hint'){if(s.hints<=0)throw new Error('힌트를 모두 사용했습니다.');const pair=findPair(s.board);if(!pair){s.status='stuck';return s;}[a,b]=pair;s.hints--;}
 if(a===undefined||b===undefined||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=s.board.length||b>=s.board.length||s.board[a]<0||s.board[b]<0)throw new Error('존재하지 않는 타일입니다.');
 if(!findPath(s.board,a,b)){s.remainingMs=Math.max(0,s.remainingMs-10000);if(s.remainingMs===0)s.status='timeout';return s;}
 s.board[a]=-1;s.board[b]=-1;s.score+=200;s.matched++;s.remainingMs+=2000;
 if(s.board.every(t=>t<0)){s.bonus=s.stage*100+Math.ceil(s.remainingMs/1000)*10;s.score+=s.bonus;s.status=s.stage===s.stageCount?'won':'stageclear';}
 else if(!findPair(s.board))s.board=reshuffleBoard(s.board,s.seed+s.stage*7919+s.matched*104729+s.elapsed);
 return s;
}
export function replay(seed:number,events:GameEvent[],stageCount:number=STAGE_COUNT){if(!Array.isArray(events)||events.length>10000)throw new Error('플레이 기록이 올바르지 않습니다.');return events.reduce(applyEvent,newGame(seed,stageCount));}
export const ended=(s:Status)=>['won','timeout','stuck','quit'].includes(s);
