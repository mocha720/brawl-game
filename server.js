// server.js
// 브롤스타즈 스타일 2D 탑다운 매칭 슈팅 게임 - 서버 (1:1 / 2:2 지원, 사람과 하는 3:3은 폐지)

const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const util = require('util');

const app = express();
const server = http.createServer(app);
// pingInterval/pingTimeout을 기본값(각각 25초/20초)보다 짧게 줘서, 매칭 대기 중 누군가의
// 연결이 끊겼을 때(와이파이 끊김, 앱 전환 등 '정상 종료'가 아닌 경우) 서버가 이를 훨씬 빨리
// 감지하도록 함. 기본값 그대로면 최대 45초 가까이 disconnect 이벤트가 늦게 발생해서,
// 대기 중이던 다른 사람 화면의 인원수가 한참 동안 줄어들지 않는 것처럼 보였음.
// WS_COMPRESS=1 환경변수를 주면 소켓 메시지를 deflate 압축해서 보냄 (전송량은 더 줄지만 서버 CPU를 더 씀. 기본은 꺼짐)
const WS_COMPRESS = process.env.WS_COMPRESS === '1';
const io = new Server(server, {
  pingInterval: 8000,
  pingTimeout: 5000,
  perMessageDeflate: WS_COMPRESS ? { threshold: 512, zlibDeflateOptions: { level: 1 }, serverNoContextTakeover: true, clientNoContextTakeover: true } : false,
});

// Render 배포 환경에서는 PORT 환경변수를 사용해야 함
const PORT = process.env.PORT || 3000;

// index.html 등 정적 파일을 같은 폴더에서 서빙
// ===== 정적 파일 전송량 절약 =====
// 1) gzip 압축: index.html(약 780KB)이 접속할 때마다 그대로 나가던 것을 압축해서 보냄
let compression = null;
try { compression = require('compression'); } catch (e) { console.warn('compression 모듈이 없어 HTTP 압축 없이 실행합니다 (npm install 필요)'); }
if (compression) app.use(compression());
// 2) 서버 소스/설정 파일이 정적 파일로 내려가지 않게 막음 (예전에는 /server.js, /package.json 이 그대로 다운로드 가능했음)
app.use((req, res, next) => (/^\/(server\.js|package(-lock)?\.json|\.env[^/]*|node_modules\/|\.git\/)/i.test(req.path) ? res.status(404).end() : next()));
// 3) 캐시: bgm.mp3 같은 큰 파일은 브라우저가 7일 동안 다시 받지 않게 하고, html 은 ETag 로 '바뀐 게 없으면 304(본문 없음)' 응답
app.use(express.static(path.join(__dirname), {
  etag: true,
  lastModified: true,
  setHeaders(res, filePath) {
    if (/\.(html?|js|css)$/i.test(filePath)) res.setHeader('Cache-Control', 'no-cache');
    else res.setHeader('Cache-Control', 'public, max-age=604800');
  },
}));

// ===== 게임 설정값 =====
const DEFAULT_ARENA_W = 770;   // 맵 크기 30% 추가 축소 (1100 → 770)
const DEFAULT_ARENA_H = 700;   // 맵 크기 30% 추가 축소 (1000 → 700)
// 맵 크기는 보통 위 기본값이지만, 쏘우다운처럼 큰 맵을 쓰는 매치는 그 매치를 처리하는 동안만 이 값이 바뀐다 (useArena).
// 서버는 한 번에 한 매치씩 동기적으로 처리하므로 매치 처리 구간마다 맞춰 주고 끝나면 기본값으로 되돌리면 된다.
let ARENA_WIDTH = DEFAULT_ARENA_W;
let ARENA_HEIGHT = DEFAULT_ARENA_H;
function useArena(match) {
  ARENA_WIDTH = (match && match.arenaW) || DEFAULT_ARENA_W;
  ARENA_HEIGHT = (match && match.arenaH) || DEFAULT_ARENA_H;
}
// 큰 맵 매치 안에서 예약한 setTimeout 이 나중에 실행될 때도 그 매치의 맵 크기를 쓰도록, 예약하는 순간의 맵 크기를 기억했다가 실행할 때 맞춰 준다.
const _nativeSetTimeout = global.setTimeout;
const setTimeout = (fn, ms, ...args) => {
  if (typeof fn !== 'function' || (ARENA_WIDTH === DEFAULT_ARENA_W && ARENA_HEIGHT === DEFAULT_ARENA_H)) return _nativeSetTimeout(fn, ms, ...args);
  const aw = ARENA_WIDTH, ah = ARENA_HEIGHT;
  return _nativeSetTimeout(() => {
    ARENA_WIDTH = aw; ARENA_HEIGHT = ah;
    try { fn(...args); } finally { ARENA_WIDTH = DEFAULT_ARENA_W; ARENA_HEIGHT = DEFAULT_ARENA_H; }
  }, ms);
};
const PLAYER_RADIUS = 20;
const HYPER_CHARGE_BONUS = 1.15; // 모든 캐릭터의 하이퍼 차지 게이지 충전량 배율 (1.15 = 15% 증가). 각 캐릭터의 hyper.chargeMultiplier 에 곱해짐
const RESPAWN_DELAY = 3000;     // ms
const TICK_RATE = 20;           // 초당 서버 틱 수
const TICK_MS = 1000 / TICK_RATE;
const ORBIT_SUBSTEPS = 3;       // 짭새의 도는 원: 한 틱을 이 횟수로 쪼개서 판정 (스쳐 지나가는 적을 놓치지 않게)
// 돌진 이동 거리: 돌진은 틱 단위로 계산되는 속도 곡선(v0*(1.636*남은비율+0.182))이라 실제 이동 거리가 speed*duration 이 아니라 speed*(duration + 0.818*틱 간격)이 된다.
// (예: 860px/초, 0.15초 -> 164px.) 설명 문구와 클라이언트 조준 거리 표시가 실제 이동 거리와 맞도록 이 값을 쓴다.
const DASH_EXTRA_SEC = 0.818 * (TICK_MS / 1000);
function dashDistance(speed, duration) { return speed * (duration + DASH_EXTRA_SEC); }
const ULTIMATE_CHARGE_PER_HIT = 17; // 기본 공격이 적중할 때마다 충전되는 궁극기 게이지(%). 궁극기 충전 속도 50% 감소 적용 (기존 34에서 절반)
const EFFECT_LIFETIME = 0.4; // 번개 등 시각 이펙트가 화면에 남아있는 시간(초)
const KNOCKBACK_DURATION = 0.28; // 넉백(밀쳐냄)이 순간이동처럼 보이지 않도록, 이 시간(초) 동안 점점 감속하며 자연스럽게 날아가게 함

// ===== 매칭 모드 설정 =====
// size: 매치를 시작하는 데 필요한 총 인원, teamSize: 한 팀의 인원 수
// winScore: 팀 누적 킬 수가 이 값에 도달하면 그 팀이 승리 (1:1은 사실상 개인 킬 수와 동일)
const MODES = {
  // coinReward: 승리한 팀의 각 플레이어가 받는 코인 / trophyReward: 승리할 때 그 매치에서 쓴 캐릭터가 얻는 트로피 (상대가 중도 이탈해서 이긴 경우는 코인/트로피 모두 절반)
  // trophyLoss: 패배할 때 그 매치에서 쓴 캐릭터가 잃는 트로피 (0 아래로는 내려가지 않음)
  '1v1': { size: 2, teamSize: 1, winScore: 5, coinReward: 45, trophyReward: 15, trophyLoss: 5 },
  '2v2': { size: 4, teamSize: 2, winScore: 8, coinReward: 60, trophyReward: 12, trophyLoss: 4 },
  '5v5': { size: 10, teamSize: 5, winScore: 20, coinReward: 0, trophyReward: 0, trophyLoss: 0 }, // AI 5:5 전용 (사람 대기열 없음, 보상은 AI전 기준)
  // 듀얼: 2명이 각자 캐릭터 3개를 순서대로 골라 릴레이로 싸움. 한 캐릭터가 쓰러지면 다음 캐릭터가 이어서 싸우고, 3개를 모두 잃은 쪽이 패배.
  // 트로피는 캐릭터 3개가 섞여 있어 걸지 않고, 코인만 줌 (상대가 중도 이탈해서 이긴 경우는 절반)
  duel: { size: 2, teamSize: 1, winScore: 0, coinReward: 60, trophyReward: 10, trophyLoss: 0, lineupSize: 3 }, // trophyReward: 이기면 라인업의 캐릭터 3개가 각각 이만큼 트로피를 얻음 (연승 보너스는 캐릭터마다 따로 계산)
  // 쏘우다운: 5명이 모이면 시작하는 개인전 (모두 서로 다른 팀). 트로피는 순위로 정산 (SHOWDOWN_TROPHIES)
  showdown: { size: 5, teamSize: 1, winScore: 0, coinReward: 0, trophyReward: 0, trophyLoss: 0 },
  // 사람과 하는 3:3은 폐지됨 (예전 클라이언트가 '3v3' 을 보내도 findMatch 에서 거절함)
};
// ===== 게임 종류(규칙) =====
// 매칭 모드(1v1/2v2)로 인원이 정해지면, 매칭된 사람들이 투표해서 어떤 규칙으로 할지 정한다 (동표면 무작위)
const GAME_MODES = {
  knockout: { name: '녹아우', desc: '1:1은 목표 킬 수를 먼저 채우면 승리. 2:2는 라운드제: 죽으면 그 라운드가 끝날 때까지 부활 못 하고, 상대 팀을 전멸시키면 라운드 승리! 3라운드 중 2번 이기면 승리' },
  gatekeeper: { name: '문지기', desc: '상대 리스폰 근처에 있는 문을 먼저 공격해 파괴하면 승리' },
  zonekeeper: { name: '자리지기', desc: '맵 중앙의 원을 먼저 밟아 자리를 차지하고, 원 안에서 게이지를 먼저 100%까지 채우면 승리. 자리를 빼앗으려면 원 안에 우리 팀만 있어야 해요' },
  soccer: { name: '슈퍼축구', desc: '공을 몰고 가서 상대 골대에 2골을 먼저 넣으면 승리. 공을 가진 동안에는 공격·가젯·궁극기를 못 쓰고 이동속도 10% 감소. 공격 버튼으로 탄창 1개를 써서 공을 참' },
  gemgrab: { name: '쨍그랩', desc: '중앙 구멍에서 나오는 보석을 모아 팀 보석 15개 이상을 10초 동안 유지하면 승리' },
};
const MODE_VOTE_MS = 8000;        // 게임 종류 투표 시간 (모두 투표하면 바로 끝남)
// ===== 녹아우 라운드제 (2:2, 3:3) =====
// 한 라운드에서 죽은 사람은 그 라운드가 끝날 때까지 부활하지 못한다. 한 팀이 전멸하면 살아 있는 팀이 그 라운드를 이긴다.
// 최대 3라운드, 먼저 2라운드를 이긴 팀이 매치 승리 (1:1 은 예전 방식 그대로 목표 킬 수 선취)
const KNOCKOUT_ROUNDS_MAX = 3;
const KNOCKOUT_ROUNDS_TO_WIN = 2;
const ROUND_END_DELAY_MS = 2500;   // 라운드가 끝난 뒤 결과를 보여주는 시간 (이 동안 모두 움직일 수 없음)
const ROUND_COUNTDOWN_MS = 2500;   // 모두 시작 위치로 돌아간 뒤 다음 라운드가 시작되기까지의 카운트다운
// ===== 녹아우 2:2 독구름 =====
// 라운드가 시작되고 POISON_START_MS 가 지나면 맵 가장자리(네 방향)에서 독구름이 천천히 안쪽으로 밀려와 플레이어들을 중앙으로 몬다.
// 독구름에 몸이 닿아 있으면 1초에 최대 체력의 20%(POISON_DAMAGE_PER_SEC) 피해 (POISON_TICK_S 간격으로 나눠서 받음). 라운드가 새로 시작되면 처음부터 다시 센다.
const POISON_START_MS = 45 * 1000; // 라운드 시작 후 독구름이 나타나기까지 (45초)
const POISON_SPEED = 7;                // 독구름이 안쪽으로 밀려오는 속도 (px/초, 네 방향 모두 같음)
const POISON_MIN_SAFE_W = 260;         // 마지막 안전 구역의 가로(px) - 독구름은 이 크기에서 멈춤 (맵 770x700 기준 가로 260 x 세로 190)
const POISON_MIN_SAFE_H = 190;         // 마지막 안전 구역의 세로(px)
const POISON_MAX_INSET = Math.min((ARENA_WIDTH - POISON_MIN_SAFE_W) / 2, (ARENA_HEIGHT - POISON_MIN_SAFE_H) / 2); // 독구름이 최대로 밀려오는 거리(px)
const SHOWDOWN_POISON_START_MS = 30 * 1000;  // 쏘우다운: 게임 시작(카운트다운이 끝난 시점) 후 30초가 지나면 독구름이 나타남
const SHOWDOWN_POISON_SPEED_MULT = 3;        // 쏘우다운: 독구름이 좁혀지는 속도 배율 (녹아우 2:2 의 3배)
const POISON_DAMAGE_PER_SEC = 0.2;     // 독구름 안에서 1초에 받는 피해 (최대 체력 비율)
const POISON_TICK_S = 0.25;            // 이 간격(초)마다 나눠서 피해를 줌 (0.25초마다 최대 체력의 5%)
// ===== 보스전 (혼자 하는 PvE) =====
// 하루에 1번(한국 시간 기준)만 도전할 수 있다 (보석으로 다시 도전하는 기능은 없앴음). 오늘의 보스는 날짜에 따라 정해진다. 목숨은 3개이고 다 쓰면 패배, 보스를 쓰러뜨리면 승리.
const BOSS_LIVES = 3;              // 목숨 개수
const BOSS_REWARD_BLING = 1000;    // 보스를 쓰러뜨렸을 때 받는 블링(✨) - 아직 쓸 곳은 없지만 나중을 위해 모아 두는 재화 (원하는 값으로 바꾸세요)
const AI_2V2_KILL_BLING = 200;      // AI 2:2 에서 이겼을 때, 내가 적을 처치한 횟수 1번마다 받는 블링(✨) (원하는 값으로 바꾸세요)
const BOSS_PLAYER_SPEED = 106.4;   // 클라이언트 MOVE_SPEED(플레이어 기본 이동속도)와 같은 값 (기존 152에서 30% 감소). 보스 속도 = 이 값 x speedRatio
const BOSSES = [
  {
    id: 'su', name: '수', emoji: '👹',
    hp: 80000, radius: 52,
    speedRatio: 0.5,                  // 이동속도 = 플레이어의 50%
    thorn: { count: 3, spreadDeg: 60, damage: 1000, speed: 430, radius: 10, lifetime: 1.7 }, // 가시 3개, 탄퍼짐 60도, 1개당 1000 피해
    attackInterval: 2, attackRepeats: 3, // 2초에 1번씩 3번 공격한 뒤
    jump: { time: 1.8, radius: 150, damage: 2000 }, // 플레이어 위치로 느리게 점프(1.8초) -> 착지 시 반경 150px 광역 2000 피해
    firstDelay: 1.0, jumpRecover: 1.5,
  },
  {
    id: 'bosin', name: '보신', emoji: '🐶', kind: 'summoner', // 악마 강아지. 뼈다귀 연사 3번 -> 플레이어와 같은 캐릭터의 AI(능력 50%) 소환 -> 반복
    hp: 80000, radius: 46,
    speedRatio: 0.5,                  // 이동속도 = 플레이어의 50%
    bone: { count: 3, gap: 0.18, damage: 1200, speed: 440, radius: 17, lifetime: 1.6 }, // 커다란 뼈다귀 3개를 0.18초 간격으로 연사(조준은 쏘는 순간의 플레이어 위치), 1개당 1200 피해
    attackInterval: 2, attackRepeats: 3, // 연사 한 세트를 2초에 1번씩 3번 한 뒤
    summon: { statScale: 0.5, maxAlive: 2 }, // 플레이어와 같은 캐릭터의 AI를 소환 (체력/공격력 50%). 동시에 최대 maxAlive 마리까지만 쌓임 (이미 그만큼 살아 있으면 이번 소환은 건너뜀. 제한을 없애려면 maxAlive 를 지우세요)
    firstDelay: 1.0, summonRecover: 1.5,
  },
  // 보스를 더 만들고 싶으면 여기에 같은 모양으로 추가하면 '오늘의 보스'가 날짜마다 돌아가며 나온다
];
function bossOfDay(day) { let h = 0; for (const ch of String(day)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return BOSSES[h % BOSSES.length]; }
function bossPublicInfo(spec) { return { id: spec.id, name: spec.name, emoji: spec.emoji, hp: spec.hp, radius: spec.radius, jumpRadius: spec.jump ? spec.jump.radius : 0, jumpTime: spec.jump ? spec.jump.time : 0, lives: BOSS_LIVES }; }
function bossView(u) { // 메인 화면용: 오늘의 보스와 오늘 이미 도전했는지
  const spec = bossOfDay(missionDay());
  return { ...bossPublicInfo(spec), rewardBling: BOSS_REWARD_BLING, used: !!(u && u.bossDay === missionDay()) };
}

const GATE_HP = 100000;           // 문지기 모드: 문의 체력 (모든 공격이 문에 통함)
const JINWOOPARK_GATE_DAMAGE = 4000; // 문지기 모드: 진우Park 하트(현재 체력 비율 피해)가 문에 주는 피해. 문은 체력이 매우 커서 비율 피해가 과하게 들어가므로 4000으로 고정
const GATE_RADIUS = 36;           // 문의 크기(피격 반경)

// ===== 쨍그랩 모드 설정 =====
const GEM_WIN_COUNT = 15;      // 팀이 가진 보석이 이 수 이상이 되면 '유지 시간'이 시작됨
const GEM_HOLD_MS = 10000;     // 보석을 GEM_WIN_COUNT개 이상 가진 채로 이 시간 동안 유지해야 승리 (중간에 개수가 모자라지면 처음부터 다시)
const GEM_SPAWN_MS = 5000;     // 중앙 구멍에서 보석이 나오는 간격
const GEM_RADIUS = 11;         // 보석 크기(획득 판정 계산용)
const GEM_PICKUP_EXTRA = 6;    // 플레이어가 보석에 이만큼 더 가까이 닿으면 획득 (여유 판정)
const GEM_LAND_MS = 450;       // 보석이 구멍에서 튀어나와 땅에 떨어지는 시간 (이 동안은 획득 불가)
const GEM_HOLE_RADIUS = 46;    // 중앙 구멍 반지름
const GEM_AI_NEAR_WIN = Math.round(GEM_WIN_COUNT * 0.6); // AI: 상대 팀 보석이 이 수 이상이면 '곧 승리'로 보고 적극 추격 (기존 20개 기준 12)
const GEM_AI_RICH = Math.round(GEM_WIN_COUNT * 0.4);     // AI: 내가 이만큼 들고 있으면 더 조심스럽게 행동 (기존 20개 기준 8)
// ===== 자리지기 모드 =====
const ZONE_DIAMETER = 225;            // 중앙 원 지름(px)
const ZONE_RADIUS = ZONE_DIAMETER / 2;
const ZONE_GAIN_PCT = 0.8;            // 게이지가 한 번에 차오르는 양(%) (처음 0.4 → 2배)
const ZONE_GAIN_INTERVAL_MS = 500;    // ...이 시간마다 (= 0.5초에 0.8%, 100%까지 약 62.5초)
const ZONE_WIN_PCT = 100;             // 먼저 이 게이지에 도달한 팀이 승리
const ZONE_STEP_EXTRA = 0;            // 원 가장자리 판정 여유(px). 0이면 캐릭터 중심이 원 안에 들어와야 '밟은' 것. 발끝만 닿아도 인정하려면 PLAYER_RADIUS 로 바꾸세요
const ZONE_MAX_STEP_MS = 200;         // 서버 렉이 있어도 한 틱에 이 시간만큼만 게이지 계산 (한꺼번에 점프하는 것 방지)
const GEM_MAX_ON_GROUND = 80;  // 바닥에 있는 보석이 이 수 이상이면 새 보석은 잠시 안 나옴 (죽어서 떨어뜨린 보석은 제한 없음)
let gemIdCounter = 0;

const RESPAWN_INVINCIBLE_MS = 3000; // 리스폰 직후 무적 시간
const MATCH_COUNTDOWN_MS = 4000; // 매칭 직후 상대 정보(캐릭터/트로피)를 보여주는 대결 화면 시간. 이 동안은 이동/공격/스킬 입력이 막힘
const AI_COIN_REWARD = 20; // (옛 공지사항 문구에서만 쓰는 값. 실제 AI 보상은 아래 AI_DIFFICULTIES 를 따름)
// AI전: 점수로 이기면 코인 + 고정 트로피를 받는다 (진 경우/중도 이탈은 보상도 트로피 변화도 없음).
// 난이도 구분은 없어졌고 예전 '어려움'(코인 50 + 트로피 30)과 같은 보상/강한 AI 하나만 있다.
// 전적(승/패), 연승, 미션은 기록하지 않으므로 AI 승리는 연승에 영향을 주지 않는다.
const AI_DIFFICULTIES = {
  hard: { id: 'hard', name: 'AI전', coinReward: 50, trophyReward: 30 },
};
const AI_DEFAULT_DIFFICULTY = 'hard'; // 옛 클라이언트가 'easy' 등 어떤 값을 보내도 항상 AI전(강한 AI)으로 처리
// ===== 🎃 할로윈 이벤트: AI전 승리 보너스 코인 =====
// 켜져 있는 동안 AI전에서 사람이 이길 때마다 기본 보상에 더해 min~max 코인(step 단위, 무작위)을 추가로 지급한다.
// 끝내려면 enabled 를 false 로 바꾸고 재배포하면 된다. (endsAt 에 종료 시각(ms)을 넣으면 그 시각에 자동 종료. 지금은 null = 직접 중단할 때까지 계속)
const HALLOWEEN_AI_BONUS = { enabled: false, // 2026-11-01 이벤트 종료. 다시 열려면 true 로 바꾸고 재배포
   min: 50, max: 500, step: 10, endsAt: null };
function halloweenBonusActive() {
  return !!HALLOWEEN_AI_BONUS.enabled && (!HALLOWEEN_AI_BONUS.endsAt || Date.now() < HALLOWEEN_AI_BONUS.endsAt);
}
function rollHalloweenBonus() {
  if (!halloweenBonusActive()) return 0;
  const { min, max, step } = HALLOWEEN_AI_BONUS;
  const n = Math.floor((max - min) / step) + 1; // min, min+step, ..., max
  return min + Math.floor(Math.random() * n) * step;
}
function halloweenBonusView() {
  return halloweenBonusActive() ? { min: HALLOWEEN_AI_BONUS.min, max: HALLOWEEN_AI_BONUS.max } : null;
}
function aiDifficultyOf(id) { return AI_DIFFICULTIES[id] || AI_DIFFICULTIES[AI_DEFAULT_DIFFICULTY]; }
const TRAINING_DUMMY_HP = 100000; // 훈련장 허수아비 체력. 회복하지 않고, 체력이 다 닳으면 쓰러졌다가 3초 뒤(RESPAWN_DELAY) 제자리에서 풀 체력으로 부활함
const MATCH_CLEANUP_DELAY_MS = 600; // 승리 판정 후 마지막 상태를 한 번 더 보낸 뒤 방을 정리하기까지의 지연

// ===== 개발자(관리자) 모드 =====
// 이 아이디(대소문자 구분 없음)로 로그인한 계정만 개발자 모드를 쓸 수 있다. 판단은 항상 서버가 로그인된 계정 키로 한다 (클라이언트가 보낸 값은 믿지 않음).
// 다른 아이디를 쓰고 싶으면 Render 환경변수 ADMIN_USERNAME 에 넣으면 된다. 반드시 이 아이디로 먼저 가입해서 선점해둘 것! (가입 전에는 누구나 이 아이디를 만들 수 있다)
const ADMIN_USERNAME = (process.env.ADMIN_USERNAME || 'IQ1972').trim();
const ADMIN_KEY = ADMIN_USERNAME.toLowerCase();
const MAX_ADMIN_GIFT_BUFFY_KEYS = 100; // 개발자 모드에서 한 번에 보낼 수 있는 버피 열쇠 최대치
const MAX_ADMIN_GIFT_COINS = 1000000; // 개발자 모드에서 한 번에 보낼 수 있는 코인 최대치 (잘못 입력해도 큰 사고가 나지 않도록)
const BAN_PERMANENT = 253402300799000; // 영구 정지 = 9999년까지 정지
const BAN_MAX_MINUTES = 60 * 24 * 365;  // 기간 정지의 최대 길이: 1년
function isActiveBan(u) { return !!(u && u.bannedUntil && u.bannedUntil > Date.now() && u.key !== ADMIN_KEY); }
function banMessage(u) {
  const reason = u.banReason ? ` / 사유: ${u.banReason}` : '';
  if (u.bannedUntil >= BAN_PERMANENT) return `정지된 계정입니다. (영구 정지${reason})`;
  const until = new Date(u.bannedUntil).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', hour12: false });
  return `정지된 계정입니다. (해제: ${until}${reason})`;
}
const FRIENDLY_FIRE = false; // 같은 팀끼리는 서로 피해를 주지 않음 (총알은 아군을 그대로 통과)

// ===== 연승 보너스 (캐릭터별) =====
// 같은 캐릭터로 연속 승리할수록 승리 때 받는 트로피가 늘어난다. 연승은 캐릭터마다 따로 센다.
// 보너스 = 모드의 기본 승리 트로피 × STREAK_BONUS_RATE × min(직전까지의 연승 수, STREAK_BONUS_MAX_STEPS)
// 예) 1:1(기본 15): 2연승째 +3, 3연승째 +6 ... 6연승째부터 최대 +15 (기본 보상이 최대 2배)
// 패배(점수로 진 경우/매치 도중 나간 경우)하면 그 캐릭터의 연승은 0으로 초기화된다.
const STREAK_BONUS_RATE = 0.2;
const STREAK_BONUS_MAX_STEPS = 5;
function streakBonusTrophies(baseReward, previousStreak) {
  const steps = Math.min(Math.max(0, previousStreak || 0), STREAK_BONUS_MAX_STEPS);
  return Math.round(baseReward * STREAK_BONUS_RATE * steps);
}

// ===== 탄창 / 연사 방지 =====
const MAX_AMMO = 3;              // 모든 캐릭터 공통 탄창 크기
const FIRE_COOLDOWN_MS = 350;    // 한 발 쏜 뒤 다음 발사까지 최소 대기시간 (연사 방지)
const AMMO_REGEN_SECONDS = 1.8;  // 탄약 1발이 다시 채워지는 데 걸리는 시간 (캐릭터별로 spec.ammoRegenSeconds로 덮어쓸 수 있음)

// ===== 무피격 체력 회복 =====
const HP_REGEN_DELAY_MS = 4000;      // 마지막으로 피격당한 후 이 시간이 지나야 회복 시작
const HP_REGEN_PERCENT_PER_SEC = 0.04; // 초당 최대 체력의 4%씩 회복
const GADGET_COOLDOWN_SEC = 15; // 가젯 재사용 대기시간(초)

// ===== 채팅 =====
const CHAT_MAX_LENGTH = 120;      // 메시지 최대 글자 수
const CHAT_COOLDOWN_MS = 700;     // 도배 방지용 최소 발화 간격

// ===== 맵 장애물(벽) / 지형(덤불) 배치 =====
// 맵이 넓어졌으므로(5000x4000), 좌상단 사분면 기준으로만 배치를 정의한 뒤
// 상하/좌우/180도로 대칭 복제해서 4개 사분면 모두에 공평하게 배치한다 (2:2 밸런스를 위함)
function mirrorAcrossCenter(rects) {
  const out = [];
  for (const r of rects) {
    out.push({ x: r.x, y: r.y, width: r.width, height: r.height });                                                   // 원본 (좌상단)
    out.push({ x: ARENA_WIDTH - r.x - r.width, y: r.y, width: r.width, height: r.height });                           // 좌우 반전 (우상단)
    out.push({ x: r.x, y: ARENA_HEIGHT - r.y - r.height, width: r.width, height: r.height });                         // 상하 반전 (좌하단)
    out.push({ x: ARENA_WIDTH - r.x - r.width, y: ARENA_HEIGHT - r.y - r.height, width: r.width, height: r.height }); // 180도 반전 (우하단)
  }
  return out;
}

// 좌우로만 대칭 복제 (위아래로는 이미 대칭인 지형용: 강처럼 맵 중앙 가로줄에 걸친 도형)
function mirrorLR(rects) {
  const out = [];
  for (const r of rects) {
    out.push({ x: r.x, y: r.y, width: r.width, height: r.height });
    out.push({ x: ARENA_WIDTH - r.x - r.width, y: r.y, width: r.width, height: r.height });
  }
  return out;
}

// 물 지형으로 표시: 캐릭터는 못 지나가지만 총알은 위로 지나간다 (walls 배열 안에 isWater 플래그로 같이 들어감)
function asWater(rects) {
  return rects.map((r) => ({ ...r, isWater: true }));
}

// x, y는 좌상단 좌표. 이동은 벽/물에 막히고, 총알은 벽에만 막힘 (물은 통과)
// 맵 크기를 70% 배율(1100x1000 → 770x700)로 줄인 데 맞춰, 벽 좌표/크기도 동일 비율로 축소해
// 기존 레이아웃 비율을 그대로 유지함
//
// ===== 맵 목록 =====
// 매치가 시작될 때마다 이 중 하나를 무작위로 골라서 사용한다 (2:2 밸런스를 위해 모든 맵은 4방향 대칭).
// 새 맵을 추가할 때는 캐릭터 반지름(PLAYER_RADIUS=20)보다 넓은 빈 통로를 항상 남겨서,
// 스폰 지점이 벽 사이에 끼어버리는 일이 없도록 주의할 것 (randomSpawnPoint가 안전장치를 갖고 있긴 하지만,
// 애초에 맵 자체에 사람이 낄 만큼 좁은 틈을 만들지 않는 것이 가장 안전함).
const MAP_LAYOUTS = [
  {
    id: 'temple',
    name: '고전 사원',
    walls: [
      ...mirrorAcrossCenter([
        { x: 112, y: 98, width: 112, height: 18 }, // 사분면 상단 가로 벽
        // (사분면 세로 벽 { x: 238, y: 133, width: 18, height: 91 } 은 벽 수를 줄이기 위해 제거)
      ]),
      // 맵 중앙 구조물
      { x: ARENA_WIDTH / 2 - 11, y: ARENA_HEIGHT / 2 - 49, width: 21, height: 98 },  // 중앙 세로 기둥
    ],
    bushes: [
      ...mirrorAcrossCenter([
        { x: 13, y: 16, width: 74, height: 69 },  // 코너 덤불
        { x: 142, y: 250, width: 57, height: 57 }, // 사분면 안쪽 덤불
      ]),
      // 맵 중앙 좌우의 덤불 (근접 교전용)
      { x: ARENA_WIDTH / 2 - 120, y: ARENA_HEIGHT / 2 - 32, width: 50, height: 64 },
      { x: ARENA_WIDTH / 2 + 71, y: ARENA_HEIGHT / 2 - 32, width: 50, height: 64 },
    ],
  },
  {
    id: 'crossroads',
    name: '사거리',
    walls: [
      // [벽 추가] 4방향 대칭 엄폐 벽
      ...mirrorAcrossCenter([
        { x: 240, y: 130, width: 20, height: 80 },
        { x: 110, y: 150, width: 60, height: 20 },
      ]),
      ...mirrorAcrossCenter([
        { x: 60, y: 250, width: 130, height: 20 }, // 좌/상단 쪽 가로 벽 (중앙 통로를 감싸는 형태)
        // (세로 벽 { x: 330, y: 60, width: 20, height: 130 } 은 벽 수를 줄이기 위해 제거)
      ]),
      // 중앙의 작은 엄폐 기둥 2개 (좌우 대칭 유지. 위/아래 기둥은 벽 수를 줄이기 위해 제거)
      { x: ARENA_WIDTH / 2 - 60, y: ARENA_HEIGHT / 2 - 10, width: 20, height: 20 },
      { x: ARENA_WIDTH / 2 + 40, y: ARENA_HEIGHT / 2 - 10, width: 20, height: 20 },
    ],
    bushes: [
      ...mirrorAcrossCenter([
        { x: 40, y: 40, width: 60, height: 60 }, // 네 귀퉁이 덤불
      ]),
      // 중앙 기둥 위아래의 덤불 (근접 교전용)
      { x: ARENA_WIDTH / 2 - 30, y: ARENA_HEIGHT / 2 - 130, width: 60, height: 40 },
      { x: ARENA_WIDTH / 2 - 30, y: ARENA_HEIGHT / 2 + 90, width: 60, height: 40 },
    ],
  },
  {
    id: 'pillars',
    name: '기둥 숲',
    walls: [
      // [벽 추가] 4방향 대칭 엄폐 벽
      ...mirrorAcrossCenter([
        { x: 255, y: 170, width: 30, height: 30 },
        { x: 80, y: 290, width: 30, height: 30 },
      ]),
      ...mirrorAcrossCenter([
        { x: 150, y: 200, width: 30, height: 30 }, // 바깥쪽 기둥
        { x: 250, y: 300, width: 30, height: 30 }, // 안쪽 기둥
      ]),
      { x: ARENA_WIDTH / 2 - 15, y: ARENA_HEIGHT / 2 - 15, width: 30, height: 30 }, // 중앙 기둥
    ],
    bushes: [
      ...mirrorAcrossCenter([
        { x: 30, y: 40, width: 70, height: 60 },   // 네 귀퉁이 덤불
        { x: 20, y: 290, width: 50, height: 120 }, // 양쪽 가장자리 중앙 덤불
      ]),
    ],
  },
  {
    id: 'bunkers',
    name: '벙커',
    walls: [
      // [벽 추가] 4방향 대칭 엄폐 벽
      ...mirrorAcrossCenter([
        { x: 80, y: 185, width: 18, height: 70 },
        { x: 225, y: 285, width: 60, height: 18 },
      ]),
      ...mirrorAcrossCenter([
        { x: 170, y: 150, width: 110, height: 20 }, // ㄱ자 엄폐물의 가로 벽
        { x: 170, y: 150, width: 20, height: 70 },  // ㄱ자 엄폐물의 세로 벽
      ]),
      { x: ARENA_WIDTH / 2 - 55, y: ARENA_HEIGHT / 2 - 8, width: 110, height: 16 }, // 중앙 가로 벽
    ],
    bushes: [
      ...mirrorAcrossCenter([
        { x: 300, y: 230, width: 60, height: 50 }, // 중앙 위아래 덤불
        { x: 60, y: 300, width: 80, height: 100 }, // 양쪽 가장자리 덤불
      ]),
    ],
  },
  {
    id: 'lanes',
    name: '세 갈래 길',
    walls: [
      // [벽 추가] 4방향 대칭 엄폐 벽
      ...mirrorAcrossCenter([
        { x: 90, y: 150, width: 70, height: 18 },
        { x: 290, y: 250, width: 18, height: 70 },
      ]),
      ...mirrorAcrossCenter([
        { x: 200, y: 200, width: 18, height: 100 }, // 좌/우 길을 나누는 세로 벽 (위쪽 절반)
      ]),
      { x: ARENA_WIDTH / 2 - 9, y: ARENA_HEIGHT / 2 - 20, width: 18, height: 40 }, // 중앙 길 기둥
    ],
    bushes: [
      ...mirrorAcrossCenter([
        { x: 20, y: 20, width: 60, height: 50 },   // 네 귀퉁이 덤불
        { x: 70, y: 260, width: 80, height: 180 }, // 바깥 길 덤불
      ]),
    ],
  },
  {
    id: 'ring',
    name: '고리',
    walls: [
      // [벽 추가] 4방향 대칭 엄폐 벽
      ...mirrorAcrossCenter([
        { x: 165, y: 215, width: 18, height: 70 },
        { x: 240, y: 160, width: 70, height: 16 },
      ]),
      ...mirrorAcrossCenter([
        { x: 90, y: 110, width: 70, height: 16 }, // 코너 쪽 가로 벽
      ]),
      { x: ARENA_WIDTH / 2 - 80, y: ARENA_HEIGHT / 2 - 80, width: 160, height: 16 }, // 중앙 고리 윗벽
      { x: ARENA_WIDTH / 2 - 80, y: ARENA_HEIGHT / 2 + 64, width: 160, height: 16 }, // 중앙 고리 아랫벽
    ],
    bushes: [
      ...mirrorAcrossCenter([
        { x: 30, y: 250, width: 60, height: 90 }, // 양쪽 가장자리 덤불
      ]),
      { x: ARENA_WIDTH / 2 - 35, y: ARENA_HEIGHT / 2 - 50, width: 70, height: 100 }, // 고리 안쪽 덤불
    ],
  },
  // ===== 물 지형 맵 (asWater: 걸어서는 못 건너지만 총알은 통과) =====
  // 물은 스폰 구역(위/아래 150px)과 쨍그랩 중앙 구멍(반지름 60 이내)을 피해서 배치했고, 모든 통로 폭은 70px 이상이다.
  {
    id: 'lake',
    name: '고요한 호수',
    walls: [
      // [벽 추가] 4방향 대칭 엄폐 벽
      ...mirrorAcrossCenter([
        { x: 120, y: 150, width: 60, height: 18 },
      ]),
      ...mirrorAcrossCenter([
        { x: 230, y: 170, width: 70, height: 16 }, // 호수 위쪽 엄폐 벽
      ]),
      // 맵 중앙을 가로막는 커다란 호수 2개 (가운데 140px 폭의 육지 다리로만 오갈 수 있음)
      ...asWater(mirrorLR([
        { x: 120, y: 250, width: 195, height: 200 },
      ])),
    ],
    bushes: [
      ...mirrorAcrossCenter([
        { x: 30, y: 255, width: 60, height: 80 },  // 호수 바깥쪽 갈대밭
        { x: 300, y: 110, width: 60, height: 45 }, // 위/아래 중앙 덤불
      ]),
    ],
  },
  {
    id: 'river',
    name: '강가',
    walls: [
      // [벽 추가] 4방향 대칭 엄폐 벽
      ...mirrorAcrossCenter([
        { x: 105, y: 140, width: 70, height: 18 },
        { x: 265, y: 110, width: 18, height: 60 },
      ]),
      ...mirrorAcrossCenter([
        { x: 180, y: 230, width: 90, height: 16 }, // 강둑 엄폐 벽
        { x: 330, y: 215, width: 20, height: 20 }, // 중앙 다리 앞 기둥
      ]),
      // 맵 가운데를 가로지르는 강: 건널 수 있는 곳은 중앙 다리(180px)와 양옆 얕은 길(80px) 3군데
      ...asWater(mirrorLR([
        { x: 0, y: 305, width: 70, height: 90 },
        { x: 150, y: 305, width: 145, height: 90 },
      ])),
    ],
    bushes: [
      ...mirrorAcrossCenter([
        { x: 20, y: 200, width: 70, height: 70 },   // 모서리 덤불
        { x: 160, y: 265, width: 110, height: 30 }, // 강둑 덤불 (물가 매복용)
      ]),
    ],
  },
  {
    id: 'islands',
    name: '물의 섬',
    walls: [
      // [벽 추가] 4방향 대칭 엄폐 벽
      ...mirrorAcrossCenter([
        { x: 325, y: 130, width: 18, height: 70 },
      ]),
      // 중앙 쪽 작은 기둥: 4개 → 2개로 축소 (대각선 2개만 남겨 180도 회전 대칭 유지)
      { x: 300, y: 255, width: 20, height: 20 }, // 좌상단 기둥
      { x: ARENA_WIDTH - 300 - 20, y: ARENA_HEIGHT - 255 - 20, width: 20, height: 20 }, // 우하단 기둥 (좌상단의 180도 반전)
      { x: ARENA_WIDTH / 2 - 50, y: ARENA_HEIGHT / 2 - 8, width: 100, height: 16 }, // 중앙 가로 벽
      // 네 사분면에 ㄱ자 모양의 물웅덩이 (안쪽 오목한 곳이 '섬'처럼 덤불로 가려진 자리)
      ...asWater(mirrorAcrossCenter([
        { x: 110, y: 170, width: 160, height: 70 },
        { x: 110, y: 170, width: 70, height: 150 },
      ])),
    ],
    bushes: [
      ...mirrorAcrossCenter([
        { x: 195, y: 258, width: 70, height: 55 }, // 물웅덩이 안쪽(섬) 덤불
      ]),
      ...mirrorLR([
        { x: 25, y: 310, width: 60, height: 80 },  // 양쪽 가장자리 덤불
      ]),
    ],
  },
];

// 매치 시작 시 이 중 하나를 무작위로 고르기 위한 함수
function pickRandomMapLayout() {
  return MAP_LAYOUTS[Math.floor(Math.random() * MAP_LAYOUTS.length)];
}

function circleIntersectsRect(cx, cy, radius, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return (dx * dx + dy * dy) < (radius * radius);
}

function collidesWithWalls(walls, x, y, radius) {
  return walls.some((w) => circleIntersectsRect(x, y, radius, w));
}

// 물 지형({ isWater: true })을 뺀 '진짜 벽'만 검사한다. 물은 캐릭터/소환수의 이동과 점프 착지는 막지만
// 총알·시야는 막지 않으므로, 투사체 충돌과 AI 시야(조준) 판정에는 이 함수를 쓴다.
function collidesWithSolidWalls(walls, x, y, radius) {
  return walls.some((w) => !w.isWater && circleIntersectsRect(x, y, radius, w));
}

// 이 플레이어가 이동/돌진/점프 착지에서 부딪히는 벽 목록. 물을 건널 수 있는 캐릭터(canCrossWater)는 물 지형을 뺀 '진짜 벽'만 막힘
function wallsFor(match, p) {
  return p && p.canCrossWater ? match.walls.filter((w) => !w.isWater) : match.walls;
}

function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}

function isInBush(bushes, x, y) {
  return bushes.some((b) => pointInRect(x, y, b));
}

// target과 viewer가 같은 덤불 하나에 동시에 들어가 있는지 (같은 덤불 안이면 서로 보임)
function sharedBush(bushes, target, viewer) {
  return bushes.some((b) => pointInRect(target.x, target.y, b) && pointInRect(viewer.x, viewer.y, b));
}

// 적(viewer 기준)에게 target이 보이지 않는 상태인지 판정
// - 은신 궁극기(invisible)는 예외 없이 항상 안 보임
// - 덤불(inBush)은 같은 덤불 안에 viewer도 함께 있으면 보임
function isHiddenFromEnemy(bushes, target, viewer) {
  if (!target.alive) return false;
  if (target.invisible) return true;
  // 띄우기에 맞아 공중에 떠 있는 동안에는 덤불에 가려지지 않는다 (착지하면 다시 덤불 판정)
  if (target.airborneTimeLeft > 0) return false;
  if (target.inBush) return !sharedBush(bushes, target, viewer);
  return false;
}

// ===== 미지의 돌: 밀어내는 돌진(pushDash) 속도 곡선 =====
// 처음 70%는 일정한 속도, 마지막 30%는 점점 느려지며 멈춘다 (갑자기 멈추지 않게). 남은 시간 비율(frac)에 따른 속도 배율.
function pushDashEase(frac) {
  return frac > 0.3 ? 1 : 0.25 + 2.5 * Math.max(0, frac);
}
const PUSH_DASH_DIST_FACTOR = 0.7 + 0.3 * ((1 + 0.25) / 2); // 위 곡선의 평균 속도 배율 (= 0.8875). 총 돌진 거리 = 속도 × 시간 × 이 값
const PUSH_DASH_CARRY_STUN_MS = 120; // 밀려가는 동안 매 틱 이 시간만큼 기절을 갱신해서 아무것도 못 하게 함

// ===== 캐릭터 정의 (나중에 여기에 캐릭터를 추가하면 됩니다) =====
// ===== 이동속도 단계 =====
// 캐릭터마다 moveSpeedTier 로 이동속도 단계를 정한다. (적지 않으면 'normal')
//   slow   = 느림: 보통보다 10% 느림
//   normal = 보통: 현재 기본 이동속도
//   fast   = 빠름: 보통보다 10% 빠름
// 가젯/하이퍼 차지/기어/감속 등 다른 이동속도 배율과는 곱해져서 적용된다.
const MOVE_SPEED_TIERS = {
  verySlow: { label: '매우 느림', mult: 0.75 },
  slow: { label: '느림', mult: 0.9 },
  normal: { label: '보통', mult: 1 },
  fast: { label: '빠름', mult: 1.1 },
};
function getMoveSpeedTier(spec) {
  return MOVE_SPEED_TIERS[spec && spec.moveSpeedTier] ? spec.moveSpeedTier : 'normal';
}

// 지방이의 '구르기' 패시브 수치. 같은 방향으로 계속 달리면 점점 빨라지고(rollRatio 0 -> 1), 몸으로 부딪힌 적에게 현재 속도에 따라 minDamage ~ maxDamage 피해를 줌 (1레벨 기준)
const JIBANGI_ROLL = {
  maxSpeedMult: 1.5,        // 최고 속도일 때 이동속도 배율 (캐릭터 이동속도 단계/하이퍼 등 다른 배율에 곱해짐) - 기존 2배(+100%)에서 너프, 이제 최대 +50%
  rampSeconds: 3,           // 멈추지 않고 같은 방향으로 달릴 때 최고 속도까지 걸리는 시간(초)
  stopDecaySeconds: 0.3,    // 멈추면 이 시간(초) 안에 속도가 0으로 돌아감
  turnDegrees: 50,          // 달리는 방향이 이 각도보다 크게 꺾이면(벽에 부딪혀 미끄러질 때 포함) 속도가 0으로 초기화됨. 키보드 대각선(45도) 보정은 허용
  minDamage: 500,           // 충돌 피해: 가장 느릴 때 (1레벨 기준) - 기존 1000에서 너프
  maxDamage: 1300,          // 충돌 피해: 최고 속도일 때 (1레벨 기준) - 기존 2000에서 너프
  hitCooldownSec: 0.8,      // 같은 대상을 다시 칠 수 있기까지 걸리는 시간(초)
  hitSpeedLoss: 0.5,        // 부딪히면 현재 속도의 이만큼(50%)을 잃음
  knockbackMin: 40,         // 맞은 적이 밀려나는 거리(px): 가장 느릴 때
  knockbackMax: 140,        // 최고 속도일 때
  overdriveRampMult: 2,     // 오버드라이브 중 가속이 이 배수만큼 빨라짐
  overdriveMinRatio: 0.6,   // 오버드라이브 중 달리는 동안 속도가 최소한 이 비율(0~1) 이상으로 유지됨
};

// 마정원: 기본공격(양손 주먹) 사거리. 가젯 '돌진 띄우기'의 돌진 거리도 이 값과 같다.
const MAJEONGWON_PUNCH_RANGE = 105;
const MAJEONGWON_DASH_SPEED = 840; // 가젯 돌진 속도(px/초). 돌진 시간 = 사거리 / 속도

const CHARACTERS = {
  // 퍼맨: 어쌔신. 왼쪽→오른쪽 4연속 찌르기 + 묵직한 밧줄 돌진(가젯) + 충격 돌진(궁극기)
  perman: {
    id: 'perman', name: '퍼맨', moveSpeedTier: 'normal', maxHp: 7200, ultimateChargePerHit: 6,
    basic: { name: '훑어 찌르기', type: 'multiStab', damage: 650, comboBonus: 500, stabCount: 4, stabInterval: 0.12,
      angleDegrees: 40, aimDegrees: 90, sweepOffsets: [-25, -8, 8, 25], range: 110, hitAssist: true, hitPadding: 10, effectLife: 0.24, noReloadWhileAttacking: true, visual: 'permanPunch' },
    ultimate: { name: '강철 밧줄 강타', type: 'ropeSmash', uses: 2, speed: 1500, lifetime: 0.37, blastRadius: 200, damage: 1000, stunDuration: 0.75 },
    gadget: { name: '강철 밧줄', type: 'grapple', speed: 1500, lifetime: 0.3, dashSpeed: 1500, ropeVisual: 'heavyRope' },
  },
  // 변태: 컨트롤러. 가스 3연사 + 역 설치/순환 궁극기 + 역 재활용 가젯
  byuntae: {
    id: 'byuntae', name: '변태', moveSpeedTier: 'slow', maxHp: 5500, ultimateChargePerHit: 14.3,
    startUltimateFull: true,
    basic: { name: '가스 분사', type: 'burstShot', bulletCount: 3, interval: 0.16, damage: 750, speed: 450, lineWidth: 84, lifetime: 0.63, visual: 'gasCloud', ammoRegenSeconds: 3.5, noOverlap: true, showAmmoGauge: true },
    ultimate: { name: '역 설치', type: 'station', uses: 4, maxStations: 4, distance: 400, minDistance: 0, radius: 24, linkRange: 350, startRange: 100, rideSpeed: 700, rideDamage: 1000, railFireDamage: 500 },
    hyper: { name: '하이퍼 차지', duration: 10, chargeMultiplier: 0.225, speedMultiplier: 1.1, damageMultiplier: 1.3, damageTakenMultiplier: 0.8,
      reloadSeconds: 3.5 / 1.5, ultimateChargeMultiplier: 1.2, // 재장전 속도 +50%, 궁극기 충전 +20%
      railFireSeconds: 4, railFireInterval: 0.2 },
    gadget: { name: '폐역 처리', type: 'stationRecycle', range: 100, chargeAmount: 50 },
  },
  minam: {
    id: 'minam',
    name: '미남',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 6500, // 1레벨 기준 (기존 7000에서 너프)
    basic: {
      name: '총 쏘기',
      damage: 1540,    // 기존 2200에서 공격력 30% 감소
      speed: 676,      // px/초 (기존 650 → 845 → 676: 탄속 20% 감소)
      radius: 6,
      lifetime: 1.5,   // 초
      visual: 'rifleBullet', // 실제 총알 모양 (탄두 + 황동 탄피 + 궤적)
      ammoRegenSeconds: 2.5, // [밸런스] 재장전 시간: 탄창 1개당 2.5초 (기본 1.8초보다 느림)
    },
    ultimate: {
      name: '피에로 발사',
      type: 'projectile', // 조준한 방향으로 날아가는 궁극기
      damage: 3500,    // 기존 5000에서 공격력 30% 감소
      speed: 500,
      radius: 16,
      lifetime: 2.0,
      visual: 'clown',
    },
    gadget: {
      name: '연발 사격',
      type: 'burst',       // 조준한 한 방향으로 총알을 빠르게 연달아 발사
      ammoCost: 1,         // 사용할 때 탄창을 이만큼 소모 (탄창이 모자라면 사용 불가). 소모한 탄창은 기본공격처럼 재장전됨
      bulletCount: 3,
      interval: 0.07,      // 총알 사이 간격(초)
      damage: 750,         // 총알 1개당 피해 (1레벨 기준. 기존 1500에서 감소)
      speed: 845,
      radius: 6,
      lifetime: 1.5,
      visual: 'rifleBullet', // 기본공격과 같은 실제 총알 모양
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 궁극기처럼 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 즉 55% 감소. 기존 0.3에서 50% 증가). 발동 중에는 충전되지 않음
      speedMultiplier: 1.2,     // 이동속도 배율 (1.2 = 20% 증가)
      damageMultiplier: 1.2,    // 공격력 배율 (1.2 = 20% 강화)
      damageTakenMultiplier: 0.8, // 받는 피해 배율 (0.8 = 20% 감소)
      // 발동 중에 궁극기를 쓰면 더 강해짐: 투사체가 outTime초 동안 앞으로 날아갔다가 방향을 바꿔 시전자에게 돌아옴.
      // 나갈 때와 돌아올 때 모두 적을 관통하며 맞힘 (같은 방향 이동 중에는 한 대상을 한 번만 맞힘). 벽에 닿으면 그 자리에서 되돌아옴
      ultimateBoomerang: { outTime: 1.2 },
    },
  },
  jigi: {
    id: 'jigi',
    name: '지기',
    moveSpeedTier: 'fast', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 6000,
    basic: {
      name: '던지기',
      damage: 2000,    // 1레벨 기준 (기존 2500에서 너프)
      speed: 360,      // 탄속 감소 (기존 420에서 조금 느리게)
      radius: 12,
      lifetime: 2.57,  // 탄속이 느려진 만큼 늘려서 사거리는 기존과 동일하게 유지 (360 x 2.57 ≈ 925)
      visual: 'orb',
      ammoRegenSeconds: 2.3, // [밸런스] 재장전 시간: 탄창 1개당 2.3초 (기본 1.8초보다 느림)
    },
    ultimate: {
      name: '벼락지기',
      type: 'lightning',   // 조준 없이 자신 주변 고정된 위치에 번개를 떨어뜨리는 궁극기
      damage: 3500,
      strikeCount: 5,        // 떨어지는 번개 개수
      strikeRadius: 60,      // 번개 한 발의 피격 반경
      areaRadius: 220,       // 시전자로부터 번개가 떨어지는 고정 거리 (원형으로 균등 배치)
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%). 발동 중에는 충전되지 않음
      speedMultiplier: 1.25,    // 이동속도 배율 (1.25 = 25% 증가)
      damageMultiplier: 1.25,   // 공격력 배율 (1.25 = 25% 강화)
      damageTakenMultiplier: 0.95, // 받는 피해 배율 (0.95 = 5% 감소)
      ultimateStrikeCount: 10,  // 발동 중에 궁극기(벼락지기)를 쓰면 번개가 5개 대신 이만큼 떨어짐
    },
    gadget: {
      name: '탄창 충전',
      type: 'reloadAmmo',   // 조준 불필요, 즉시 탄창을 가득 채움
      instant: true,        // true면 누르는 즉시 발동 (조준 후 발사가 필요 없음)
    },
  },
  syu: {
    id: 'syu',
    name: '슈',
    moveSpeedTier: 'fast', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 6000, // 체력이 별도로 지정되지 않아 다른 캐릭터와 비슷한 수준으로 설정 (조정 가능)
    // 샷건은 한 번에 펠릿이 10개나 나가기 때문에, 다른 캐릭터와 같은 충전량을 쓰면
    // 근거리에서 한 번만 쏴도 펠릿 여러 개가 동시에 맞아 궁극기가 거의 바로 차버림.
    // 그래서 슈는 펠릿 1개 적중당 충전량을 다른 캐릭터보다 훨씬 낮게 별도로 설정함.
    ultimateChargePerHit: 4, // 기본값(17)의 약 1/4 수준 (궁극기 충전 속도 50% 감소 적용, 기존 8에서 절반)
    basic: {
      name: '샷건 발사',
      damage: 350,        // 펠릿(총알) 1개당 대미지 (1레벨 기준, 기존 300에서 변경)
      speed: 700,
      radius: 4,
      lifetime: 0.32,      // 사거리 ≈ 224px (샷건이라 사거리가 짧음, 기존 0.4에서 20% 감소)
      visual: 'bullet',
      pelletCount: 7,      // 한 번에 나가는 총알 개수 (기존 10에서 변경)
      spreadDegrees: 30,   // 전체 탄퍼짐 각도
    },
    ultimate: {
      name: '메가 샷건',
      type: 'projectile',  // 조준한 방향으로 발사되는 궁극기
      damage: 600,         // 큰 총알 1개당 대미지
      speed: 550,
      radius: 12,
      lifetime: 0.35,       // 사거리 ≈ 193px (기본 공격보다도 더 짧음)
      visual: 'slug',
      pelletCount: 10,      // 큰 총알 10발
      spreadDegrees: 30,
    },
    gadget: {
      name: '보호막',
      type: 'shield',      // 조준 불필요, 즉시 발동해서 shieldHp만큼의 피해를 대신 흡수하는 보호막을 두름
      instant: true,        // true면 누르는 즉시 발동
      shieldHp: 2500,       // 보호막이 막아주는 피해량 (기존 1000에서 변경). 다 소모되면 보호막이 사라지고, 다시 쓰면 2500으로 새로 채워짐
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%). 발동 중에는 충전되지 않음
      speedMultiplier: 1.1,     // 이동속도 배율 (1.1 = 10% 증가)
      damageMultiplier: 1.25,   // 공격력 배율 (1.25 = 25% 강화)
      damageTakenMultiplier: 0.9, // 받는 피해 배율 (0.9 = 10% 감소)
      rangeMultiplier: 1.2,     // 발동 중 기본공격/궁극기 사거리 배율 (1.2 = 20% 증가). 발사체의 수명(lifetime)이 늘어나서 더 멀리 날아감
    },
  },
  wonhyo: {
    id: 'wonhyo',
    name: '원효대사',
    moveSpeedTier: 'slow', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 5000, // 1레벨 기준 (7500 -> 6500 -> 5000으로 너프)
    basic: {
      name: '해골물 뿌리기',
      type: 'skullwater',
      damage: 0,          // 해골 자체는 직접 대미지를 주지 않음 (벽/적에게 닿으면 물웅덩이 생성)
      speed: 480,
      radius: 14,
      lifetime: 2,         // 초 (기존 1.8초에서 증가, 사거리 ≈ 960px)
      visual: 'skull',
      poolOnImpact: true,  // 벽 또는 적과 충돌 시 물웅덩이를 생성
      poolRadius: 90,       // 물웅덩이 반경
      poolLifetime: 1.5,    // 물웅덩이가 유지되는 시간(초) - 기존 2.5초에서 너프
      poolTickInterval: 0.5, // 대미지/회복이 적용되는 주기(초)
      poolDamage: 392,      // 적이 물에 닿았을 때 주기당 대미지 (기존 1000 → 700 → 560 → 392: 지속 대미지 공격력 30% 추가 감소)
      poolHeal: 300,        // 자신/아군이 물에 닿았을 때 주기당 회복량 (기존 500에서 너프)
      directDamage: 960,    // 해골이 물이 퍼지기 전에 적(플레이어/터렛)에게 직접 적중했을 때 주는 대미지 (기존 700 → 1200 → 960: 직접 피해 20% 감소)
      ammoRegenSeconds: AMMO_REGEN_SECONDS * 1.3, // 기본공격 재장전 시간이 다른 캐릭터보다 30% 느림
    },
    ultimate: {
      name: '은신',
      type: 'stealth',    // 조준 없이 즉시 발동, 일정 시간 동안 적에게 보이지 않음
      duration: 5,          // 초
    },
    gadget: {
      name: '초인적인 힘',
      type: 'speedBoost',   // 조준 불필요, 즉시 발동해서 일정 시간 동안 이동속도가 빨라짐
      instant: true,
      duration: 2,          // 지속 시간(초)
      speedMultiplier: 1.3, // 이동속도 배율 (1.3 = 30% 증가)
    },
    // 하이퍼 차지: 이동속도 +10%, 공격력 +5%, 받는 피해 -5%, 해골물 웅덩이 지속시간/범위 +50%, 궁극기(은신) 중 벽 통과
    hyper: {
      name: '하이퍼 차지',
      duration: 10,
      chargeMultiplier: 0.45,
      speedMultiplier: 1.1,
      damageMultiplier: 1.05,
      damageTakenMultiplier: 0.95,
      poolLifetimeMultiplier: 1.5,
      poolRadiusMultiplier: 1.5,
      ultimateWallPass: true,
    },
  },
  byeongitong: {
    id: 'byeongitong',
    name: '변기통',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 6800, // 1레벨 기준 (기존 7200에서 너프, 그전 7500)
    basic: {
      name: '뚫어뻥 휘두르기',
      type: 'melee',        // 발사체가 아니라 즉시 판정되는 근접 공격
      damage: 2000,
      angleDegrees: 120,    // 바라보는 방향을 중심으로 한 부채꼴의 전체 각도
      range: 120,           // 부채꼴 반경(사거리) - 90에서 증가 (기존에 130에서 90으로 줄였던 것을 다시 일부 늘림)
      knockback: 85,       // 맞은 대상이 밀려나는 거리(px) - 기존 170에서 50% 감소
      visual: 'plunger',
      effectLife: 0.45,     // 뚫어뻥을 젖혔다가 휘두르고 "퍽!" 하는 연출이 화면에 남는 시간(초)
    },
    ultimate: {
      name: '변기 돌진',
      type: 'dash',         // 조준 방향으로 매우 빠르게 돌진하며 적을 관통해 지나간 모든 적에게 대미지+기절
      damage: 2500,
      speed: 1400,          // px/초 (돌진 속도)
      duration: 0.4,        // 돌진 지속 시간(초). 적을 관통하므로 벽에 막히지 않는 한 이 시간 동안 끝까지 돌진함
      stunDuration: 1.5,    // 지나가며 맞힌 적을 기절시키는 시간(초)
    },
    gadget: {
      name: '질주',
      cooldownSec: 9,       // 가젯 재사용 대기시간(초)
      type: 'sprint',       // 조준한 방향으로 짧은 거리를 순식간에 돌진 (적에게 피해/기절을 주지 않는 도주용, 적과 부딪혀도 그대로 통과)
      // instant 없음: 가젯 버튼을 누르면 '장전'되고, 조준한 뒤 공격 입력(마우스 클릭 / 오른쪽 스틱 놓기)으로 발사한다 (다시 누르면 장전 취소)
      speed: 970,           // 돌진 속도(px/초)
      duration: 0.165,      // 돌진 지속 시간(초). 이동 거리 ≈ speed × duration = 160px (서버 틱이 1/30초라 5틱 = 약 162px 이동). 벽에 막히면 그 앞에서 멈춤
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%). 발동 중에는 충전되지 않음
      speedMultiplier: 1.15,    // 이동속도 배율 (1.15 = 15% 증가)
      damageMultiplier: 1.1,    // 공격력 배율 (1.1 = 10% 증가)
      damageTakenMultiplier: 0.9, // 받는 피해 배율 (0.9 = 10% 감소)
      ultimateDashReturn: true, // 발동 중에 궁극기(변기 돌진)를 쓰면 돌진했다가 출발했던 자리로 다시 돌아오며, 갈 때와 올 때 모두 피해(+기절)를 줌
      dashReturnSpeedMultiplier: 2.2, // 돌아오는 돌진의 속도 배율 (2.2 = 나아갈 때보다 2.2배 빠르게 되돌아옴)
    },
  },
  seongseureopda: {
    id: 'seongseureopda',
    name: '성스럽다',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%) - 빠름에서 보통으로 너프
    maxHp: 5500,             // 기존 6000에서 너프
    basic: {
      name: '칼 던지기',
      damage: 1750,
      speed: 450,        // 탄속 25% 감소 (600 → 450)
      radius: 8,
      lifetime: 0.98,    // 초 (사거리 ≈ 441px 유지) - 탄속이 25% 느려진 만큼 날아가는 시간을 늘려 사거리는 그대로
      visual: 'knife',
      bounceWalls: true, // 벽(장애물)/맵 끝에 닿으면 사라지지 않고 튕겨 나옴 (적에게 맞으면 사라짐)
      bounceRangeBonus: 0.25, // 처음 튕기는 순간 사거리(날아가는 시간)가 원래 사거리의 이 비율만큼 추가로 늘어남 (0.25 = 25%, 한 번만 적용) - 기존 50%에서 너프
    },
    ultimate: {
      name: '저격 터렛 설치',
      type: 'turret',       // 조준 없이 자신의 위치에 자동 사격 터렛을 설치하는 궁극기
      hp: 6000,              // 터렛 자체 체력 (총알에 맞으면 줄어들고 0이 되면 파괴됨) - 기존 4000에서 버프
      radius: 22,
      range: 441,             // 이 범위 안의 적만 자동으로 조준/사격 (기존 294에서 50% 증가)
      fireInterval: 1.25,     // 초마다 한 발씩 발사 (기존 0.75초에서 너프)
      damage: 1000,          // 터렛 총알 1발당 대미지 (1레벨 기준) - 기존 500에서 변경
      bulletSpeed: 441,       // 터렛 탄속 (630에서 30% 더 감소, 처음 900에서는 약 51% 감소)
      bulletRadius: 6,
      bulletLifetime: 1.2,
      visual: 'turret',
    },
    gadget: {
      name: '저격 사격',
      type: 'burst',       // 조준한 방향으로 총알을 발사하는 가젯 (여기서는 총알 1발)
      ammoCost: 1,         // 사용할 때 탄창을 이만큼 소모 (탄창이 모자라면 사용 불가). 소모한 탄창은 기본공격처럼 재장전됨
      bulletCount: 1,
      interval: 0,
      damage: 2000,        // 1레벨 기준 피해 (기존 2500에서 20% 감소)
      speed: 1800,         // 탄속이 매우 빠름 (기본공격 칼 600의 3배, 연발 사격 845의 2배 이상)
      radius: 8,
      lifetime: 0.47,      // 초 (사거리 ≈ 846px)
      visual: 'sniperBullet',
      sweep: true,         // 한 틱에 90px 가까이 날아가므로, 이동 경로 전체로 적중/벽 충돌을 판정해서 얇은 대상을 건너뛰지 않게 함
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격(칼)을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.2,     // 이동속도 배율 (1.2 = 20% 증가)
      damageMultiplier: 1.25,   // 공격력 배율 (1.25 = 25% 강화)
      damageTakenMultiplier: 0.95, // 받는 피해 배율 (0.95 = 5% 감소)
      rangeMultiplier: 2,       // 발동 중 사거리 배율 (2 = 2배). 칼(기본공격)은 날아가는 시간이 늘어나고, 저격 터렛은 조준 사거리와 총알 사거리가 늘어남
      turretFireInterval: 0.5,  // 발동 중 저격 터렛의 연사속도(초마다 한 발). 평소(1.25초)보다 빨라짐. 총알이 벽에 튕기던 효과는 없앴음
      turretBulletSpeedMultiplier: 1.35, // 발동 중 저격 터렛 총알의 탄속 배율 (1.35 = 35% 빨라짐, 총알이 날아가는 거리(사거리)는 그대로)
    },
  },
  yeoddongi: {
    id: 'yeoddongi',
    name: '여똥이',
    moveSpeedTier: 'slow', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 5000,
    basic: {
      name: '똥가루 뿌리기',
      type: 'poopgas',   // 브롤스타즈 엠즈처럼 독가스(똥가루) 구름을 남기는 발사체
      damage: 0,          // 직접 적중 대미지는 없음 (닿으면 물웅덩이처럼 똥가루 구름을 생성)
      speed: 420,
      radius: 14,
      lifetime: 1.12,      // 초 (사거리 ≈ 470px, 기존 672px에서 30% 감소)
      visual: 'poop',
      pelletCount: 3,       // 한 번에 똥 3개를 동시에 발사
      spreadDegrees: 30,    // 3개가 퍼져나가는 전체 각도
      poolOnImpact: true,  // 벽 또는 적과 충돌 시 똥가루 구름을 생성
      poolRadius: 80,       // 똥가루 구름 반경
      poolLifetime: 1,       // 똥가루 구름이 유지되는 시간(초) - 1초로 변경
      poolTickInterval: 0.2, // 0.2초마다 대미지 적용
      poolDamage: 140,      // 똥가루 구름에 닿은 적이 주기(0.2초)마다 입는 대미지 (250 → 175 → 140: 공격력 20% 추가 감소)
      poolHeal: 0,          // 아군/자신에게는 아무 효과 없음 (독가스라 회복 없음)
      ammoRegenSeconds: AMMO_REGEN_SECONDS * 1.3, // 기본공격 재장전 시간이 다른 캐릭터보다 30% 느림 (재장전 속도 30% 너프)
    },
    ultimate: {
      name: '간식 처먹기',
      type: 'heal',       // 조준 불필요, 즉시 체력을 가득 채우는 궁극기
    },
    gadget: {
      name: '프링글스',
      type: 'burst',       // 조준한 방향으로 투사체를 발사하는 가젯 (여기서는 감자칩 1개)
      bulletCount: 1,
      interval: 0,
      damage: 1600,        // 1레벨 기준 피해 (2000에서 공격력 20% 감소)
      knockback: 140,      // 맞은 적이 날아가는 거리(px). 감자칩이 날아온 방향 그대로 뒤로 밀려남
      speed: 700,
      radius: 18,          // 크기가 큰 감자칩 (기본공격 똥 14보다 큼)
      lifetime: 0.85,      // 초 (사거리 ≈ 595px)
      visual: 'pringles',
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격(똥가루)을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.2,     // 이동속도 배율 (1.2 = 20% 증가)
      damageMultiplier: 1.2,    // 공격력 배율 (1.2 = 20% 강화)
      damageTakenMultiplier: 0.9, // 받는 피해 배율 (0.9 = 10% 감소)
      poolRadiusMultiplier: 1.2,  // 발동 중 기본공격 똥가루 구름 범위 배율 (1.2 = 20% 증가)
      poolHeal: 200,            // 발동 중 기본공격 구름 안의 아군/자신이 구름 주기(0.2초)마다 회복하는 양 (1레벨 기준 - 캐릭터 레벨의 공격력 배율만큼 커짐)
    },
  },
  bobae: {
    id: 'bobae',
    name: '보배',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 7000,
    basic: {
      name: '보배 던지기',
      damage: 1820,   // 1400에서 공격력 30% 강화 (1400 x 1.3)
      speed: 380,     // 총알보다 느린 투척형
      radius: 12,
      lifetime: 2.0,   // 초
      visual: 'bobae',
      ammoRegenSeconds: 3, // 재장전 시간: 탄창 1개당 3초
    },
    ultimate: {
      name: '보배 폭발',
      type: 'timedBomb', // 조준 불필요, 자신의 위치에 설치. 설치 즉시 '보배의 잔소리'로 지속 피해를 주다가 일정 시간 뒤 폭발
      fuseTime: 2,          // 설치 후 폭발까지 걸리는 시간(초)
      tickInterval: 1,       // 잔소리(지속 피해) 적용 주기(초)
      tickDamage: 500,       // 잔소리 주기당 대미지
      radius: 150,           // 잔소리/폭발 판정 반경 (기존 100에서 50% 증가)
      explodeDamage: 3500,   // 폭발 시 대미지
      slowMultiplier: 0.7,   // 범위 안에 있는 적의 이동속도 배율 (0.7 = 30% 감소)
      visual: 'bobaeBomb',
    },
    gadget: {
      name: '보조배터리 충전',
      type: 'powerCharge',    // 조준 불필요, 즉시 발동. 충전 동안은 이동/공격 불가(무방비) -> 충전이 끝나면 공격력 강화
      instant: true,
      chargeTime: 1.5,        // 충전(무방비) 시간(초) (기존 2초에서 단축)
      boostDuration: 5,       // 충전 완료 후 공격력이 강화되는 시간(초)
      damageMultiplier: 1.5,  // 공격력 배율 (1.5 = 50% 증가)
    },
    hyper: {
      name: '보조배터리 폭발',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.3,     // 이동속도 배율 (1.3 = 30% 증가)
      damageMultiplier: 1.4,    // 공격력 배율 (1.4 = 40% 강화)
      damageTakenMultiplier: 0.8, // 받는 피해 배율 (0.8 = 20% 감소)
      ultimateRadiusMultiplier: 1.5, // 발동 중 궁극기(보배 폭발)가 만드는 폭탄의 범위 배율 (1.5 = 50% 증가)
    },
  },
  ekhe: {
    id: 'ekhe',
    name: '엑헤',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 6500,
    basic: {
      name: '계란 던지기',
      type: 'lob',        // 포물선으로 던져 땅에 떨어지면 깨지는 투척 (나이의 실내화처럼 비행 중에는 벽/적에 막히지 않고 벽을 넘음). 깨지면 흰자가 퍼져 광역 피해
      eggSplat: true,     // 착지하면 폭발 대신 계란이 깨짐: 깨진 자리의 적에게 직접 피해(directDamage) + 흰자 웅덩이
      damage: 0,          // 직접 대미지는 directDamage로 처리
      distance: 546,      // 최대 투척 거리(px) - 기존 직선 사거리와 같음
      minDistance: 0,   // 최소 투척 거리(px) - 0이면 제자리에도 던질 수 있음. 조준(PC 마우스 위치 / 모바일 스틱 당김)에 따라 minDistance ~ distance 사이로 조절됨
      flightTime: 1,      // 던진 뒤 땅에 떨어져 깨질 때까지 걸리는 시간(초) - 공격 후 1초 뒤 착지. 던지는 거리와 상관없이 항상 같음
      arcHeight: 90,      // 포물선 최고 높이(px) - 화면 연출용 (판정에는 영향 없음)
      radius: 13,
      visual: 'egg',
      poolOnImpact: true,   // 착지하면 흰자 웅덩이 생성
      poolVisual: 'eggWhite',
      poolRadius: 85,       // 흰자가 퍼지는 반경
      poolLifetime: 1,       // 퍼진 계란이 유지되는 시간(초)
      poolTickInterval: 0.2, // 0.2초마다 대미지 적용
      poolDamage: 176.4,    // 흰자에 닿은 적이 주기(0.2초)마다 입는 대미지 (첫 피해 제외). 252에서 30% 감소 (그전 360). 실제 적용 시 반올림됨 (1레벨 기준 176)
      poolHeal: 0,          // 아군/자신에게는 아무 효과 없음
      directDamage: 0,      // 직접 피해 없앰 (깨진 자리에 있어도 따로 피해를 받지 않음)
      poolFirstDamage: 1440, // 흰자 지속 피해를 처음 받을 때(대상마다 1번)의 피해 (1레벨 기준). 이후 틱은 poolDamage
      directRadius: 40,     // 직접 적중으로 치는 범위(px): 깨진 자리에서 이 거리 안(적 몸 가장자리 기준)
      poolChargesUlt: true, // 흰자 지속 피해로도 궁극기 게이지가 충전됨
      poolChargeScale: 0.2, // 틱 1번당 충전량(기본 적중 1회 대비 비율). 0.2초 틱 × 5번 = 흰자에 1초 내내 서 있으면 직접 적중 1회만큼 충전
      maxAmmo: 1,           // 탄창 1개 (기본 3개 → 1개). 탄창 수가 고정이라 기어 '큰 탄창'은 장착 불가
      ammoRegenSeconds: 3,  // 재장전 시간 3초 (기본 1.8초)
    },
    ultimate: {
      name: '닭 소환',
      type: 'summonChicken', // 조준 불필요, 자신의 위치에 닭을 소환. 닭은 적을 자동으로 추격해서 공격
      hp: 5000,              // 닭의 체력 (적이 공격하면 죽을 수 있음) - 기존 8000에서 너프
      damage: 1500,          // 닭이 적에게 돌격해서 부딪힐 때의 대미지
      attackInterval: 1.5,   // 돌격 재사용 대기시간(초) - 한 번 돌격한 뒤 다음 돌격까지 걸리는 시간 (밸런스 조절용)
      attackRange: 14,       // 닭 몸 가장자리에서 적 몸 가장자리까지의 충돌(공격) 판정 거리(px)
      moveSpeed: 220,        // 닭 평상시 이동속도(px/초)
      chargeRange: 300,      // 이 거리 안에 적이 들어오고 돌격이 준비되면 돌격 시작
      chargeSpeed: 950,      // 돌격 중 이동속도(px/초)
      chargeMaxTime: 0.6,    // 한 번의 돌격이 최대로 지속되는 시간(초). 이 안에 못 맞추면 돌격 종료
      retreatTime: 0.4,      // 돌격으로 부딪힌 뒤 뒤로 물러나는 시간(초)
      retreatSpeed: 450,     // 물러나는 속도(px/초) - 다음 돌격이 매번 실제 돌진이 되도록 거리를 벌림
      chaseRange: 700,       // 이 거리 안의 적을 추격
      radius: 16,
      duration: 8,           // 닭이 남아있는 시간(초)
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.1,     // 이동속도 배율 (1.1 = 10% 증가)
      damageMultiplier: 1.1,    // 공격력 배율 (1.1 = 10% 강화)
      damageTakenMultiplier: 0.95, // 받는 피해 배율 (0.95 = 5% 감소)
      poolRadiusMultiplier: 1.2,   // 발동 중 기본공격(계란)이 깨져서 퍼지는 흰자 범위 배율 (1.2 = 20% 증가)
      ultimateSummonAttackSpeedMultiplier: 1.5, // 발동 중 궁극기로 소환한 닭의 공격 속도 배율 (1.5 = 50% 빨라짐 -> 돌격 대기시간 1.5초가 1초로)
    },
    gadget: {
      name: '수호의 파동',
      type: 'shieldPush',    // 조준 불필요, 즉시 발동. 피해를 막는 보호막을 두르고, 주변의 적을 바깥으로 밀쳐냄 (피해는 주지 않음)
      instant: true,
      shieldHp: 2000,        // 보호막이 흡수하는 피해량 (다 막으면 사라짐)
      pushRadius: 190,       // 이 거리 안에 있는 적을 밀쳐냄
      pushDistance: 210,     // 밀려나는 거리(px). 시전자에서 멀어지는 방향으로 밀림
    },
  },
  dalgyalgwisin: {
    id: 'dalgyalgwisin',
    name: '달걀귀신',
    moveSpeedTier: 'verySlow', // 매우 느림: 보통 이동속도의 -25%
    maxHp: 7000, // 1레벨 기준
    ultimateChargePerHit: ULTIMATE_CHARGE_PER_HIT * 0.3, // 궁극기/하이퍼 충전 속도 70% 감소 (하이퍼 게이지도 이 값으로 계산됨)
    basic: {
      name: '난사',
      type: 'burstShot',
      bulletCount: 10,
      interval: 0.1,      // 연사속도 30% 느리게 (0.07 -> 0.1)
      randomSpreadDegrees: 12, // 총알마다 조준 방향에서 ±6도 안으로 무작위로 퍼져 나감 (8비트처럼)
      damage: 350,         // 총알 1개당 (1레벨 기준)
      speed: 392,          // 탄속 30% 느리게 (560 -> 392)
      radius: 4,
      lifetime: 1.148,     // 사거리 ≈ 450px (탄속이 느려진 만큼 수명을 늘려 사거리 유지)
      visual: 'rifleBullet',
      noOverlap: true,               // 난사가 끝나기 전에는 다음 난사를 시작할 수 없음
      noReloadWhileAttacking: true,  // 난사 중에는 재장전 불가
      showAmmoGauge: true,
    },
    ultimate: {
      name: '토템 설치',
      type: 'totem',       // 조준 불필요, 자신의 위치에 토템 설치 (내 토템은 1개만, 새로 설치하면 이전 토템은 사라짐)
      hp: 4000,
      radius: 24,
      auraRadius: 300,     // 이 거리 안의 아군(자신 포함) 공격력 증가
      damageBonus: 0.25,   // +25%
      visual: 'totem',
    },
    // 하이퍼 차지: 공격력만 +25% (이동속도/받는 피해는 그대로)
    hyper: {
      name: '하이퍼 차지',
      duration: 10,
      chargeMultiplier: 0.45,
      speedMultiplier: 1,
      damageMultiplier: 1.25,
      damageTakenMultiplier: 1,
    },
    gadget: {
      name: '토템 이동',
      type: 'totemTeleport', // 즉시 내 토템의 위치로 순간이동 (토템이 없으면 사용 불가)
      instant: true,
      cooldownSec: 24,       // 가젯 재사용 대기시간(초) - 기본 15초에서 너프
    },
  },
  gwari: {
    id: 'gwari',
    name: '꽈리',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 5500,
    basic: {
      name: '돌진 박치기',
      type: 'dash',          // 발사체 없이 바라보는 방향으로 짧게 돌진, 적을 관통하며 지나간 모든 적에게 피해
      damage: 2000,
      speed: 482,            // 돌진 속도(px/초). 돌진 시간을 0.3초로 늘리면서 실제 이동 거리를 처음(860px/초, 0.15초)과 같은 약 164px로 유지하도록 계산: 164.2 / (0.3 + 0.041) ≈ 482
      duration: 0.3,         // 돌진 시간(초) (처음 0.15초)
      lifetime: 0.341,       // (클라이언트 사거리 표시용: speed * lifetime = 실제 돌진 거리 ≈ 164px. duration + 0.041 인 이유는 위 DASH_EXTRA_SEC 참고)
      ammoRegenSeconds: 2.6, // 재장전 시간: 탄창 1개당 2.6초 (기본 1.8초보다 느림. 기존 1.8 * 1.3 = 2.34초에서 증가)
    },
    ultimate: {
      name: '고추 발사',
      type: 'burst',         // 조준한 방향으로 고추를 연달아 발사
      bulletCount: 3,
      interval: 0.1,         // 고추 사이 발사 간격(초)
      damage: 1500,          // 고추 한 개당 피해
      speed: 800,
      radius: 9,
      lifetime: 1.2,         // 사거리 ≈ 960px
      visual: 'chili',
    },
    gadget: {
      name: '쌈장 변신',
      type: 'samjang',       // 조준한 방향으로 몸이 쌈장(스킨을 장착하면 먹구름)으로 변해 duration초 동안 이동: 그동안 어떤 피해도 받지 않고 벽을 통과함 (맵 끝은 넘지 못함)
      speed: 91,             // 변신해서 이동하는 속도(px/초) -> 2초 동안 약 182px (이동 거리 30% 추가 감소: 260 -> 182, 그전 520 -> 260)
      duration: 2,           // 변신 지속 시간(초)
      lifetime: 2,           // (클라이언트 조준 거리 표시용: speed * lifetime = 이동 거리)
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%). 발동 중에는 충전되지 않음
      speedMultiplier: 1.2,     // 이동속도 배율 (1.2 = 20% 증가)
      damageMultiplier: 1.15,   // 공격력 배율 (1.15 = 15% 강화)
      damageTakenMultiplier: 0.9, // 받는 피해 배율 (0.9 = 10% 감소)
      dashDistanceMultiplier: 1.25, // 발동 중 기본공격(돌진 박치기) 돌진 거리 배율 (1.25 = 25% 증가)
      ultimateBounceTime: 5,    // 발동 중 궁극기(고추 발사)의 고추가 적을 관통하고 벽/맵 끝에 튕기며 이 시간(초) 동안 날아다니다 사라짐
    },
  },
  mocha: {
    id: 'mocha',
    name: '모카',
    moveSpeedTier: 'fast', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 4800, // 1레벨 기준 (기존 4500에서 버프, 그전 5500)
    // 찌르기 4번이 한 번에 나가므로, 다른 캐릭터와 같은 충전량을 쓰면 궁극기가 너무 빨리 참.
    // 그래서 슈처럼 '찌르기 1번 적중당' 충전량을 낮게 따로 설정함 (콤보 4번 전부 적중 = 약 20%)
    ultimateChargePerHit: 5,
    basic: {
      name: '양손 찌르기',
      type: 'multiStab',     // 양손으로 짧은 간격으로 연달아 찌르는 근접 공격 (한 번 누르면 stabCount번 판정)
      damage: 450,           // 찌르기 1번당 대미지 (기존 500에서 너프)
      stabCount: 4,          // 한 번 공격할 때 찌르는 횟수
      stabInterval: 0.08,    // 찌르기 사이 간격(초)
      angleDegrees: 70,      // 찌르기 부채꼴 각도 (좁게)
      range: 90,             // 사거리 - 기존 75에서 20% 증가
      hitAssist: true,       // 판정 보정: 상대 몸통 크기만큼 부채꼴 각도를 너그럽게 판정 (중심점이 아니라 몸이 걸치면 적중)
      hitPadding: 10,        // 서버/클라이언트 위치 오차를 감안한 추가 판정 거리(px) - 화면에 보이는 범위는 그대로
      effectLife: 0.2,       // 찌르기 이펙트(손이 뻗었다가 회수되는 동작)가 화면에 남는 시간(초). 찌르기 간격(0.08)보다 길어서 동작이 자연스럽게 겹침
      ammoRegenSeconds: AMMO_REGEN_SECONDS / 2.4, // 재장전 속도 60% 증가 (1.2초 -> 0.75초)
      noReloadWhileAttacking: true, // [밸런스] 찌르기 4번이 나가는 동안에는 재장전이 멈춤 (공격이 끝나면 이어서 재장전)
      visual: 'stab',
    },
    ultimate: {
      name: '도약 강습',
      type: 'leap',          // 벽을 무시하고 바라보는 방향으로 멀리 점프, 착지 지점 근처의 적에게 피해
      damage: 1000,
      distance: 304,         // 최대 점프 거리(px) - 기존 380에서 20% 감소. 착지 지점이 벽 안이면 가장 가까운 빈 곳까지 되돌아옴
      minDistance: 0,      // 최소 점프 거리(px). 조준(PC 마우스 위치 / 모바일 스틱 당김)에 따라 minDistance ~ distance 사이로 조절됨
      duration: 0.55,        // 공중에 떠 있는 시간(초). 이 동안은 조작 불가 + 피격/총알 무시 (길수록 점프가 느리게 보임)
      landRadius: 90,        // 착지 지점 주변 피해 반경
      instantReload: 2,      // 궁극기를 쓰는 순간 바로 채워지는 탄창 수 (최대 탄창 초과 불가)
      airReloadMultiplier: 2, // 도약 강습으로 공중에 떠 있는 동안 재장전 속도 배율 (2 = 2배)
      passiveCharge: 5,      // 가만히 있어도 1초에 궁극기 게이지가 이 값(%)만큼 자동으로 충전됨 (기본공격 적중 충전과 별개로 계속 쌓임)
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.3,     // 이동속도 배율 (1.3 = 30% 증가)
      damageMultiplier: 1.25,   // 공격력 배율 (1.25 = 25% 강화)
      damageTakenMultiplier: 1, // 받는 피해 배율 (1 = 변화 없음)
      ultimateChargeMultiplier: 1.8,   // 발동 중 궁극기 게이지 충전량 배율 (1.8 = 80% 증가)
      ultimateDistanceMultiplier: 1.25, // 발동 중 궁극기(도약 강습) 최대 점프 거리 배율 (1.25 = 25% 증가)
      basicRangeMultiplier: 1.5, // 발동 중 기본공격(양손 찌르기) 사거리 배율 (1.5 = 50% 증가) - 판정과 화면에 보이는 범위가 같이 늘어남
      basicAngleMultiplier: 1.3, // 발동 중 기본공격 범위(부채꼴 각도) 배율 (1.3 = 30% 증가, 70도 -> 91도)
    },
    gadget: {
      name: '밧줄 돌진',
      type: 'grapple',       // 조준한 방향으로 밧줄을 발사. 벽에 맞으면 그 벽 바로 앞까지, 적에게 맞으면 그 적 바로 앞까지 즉시 돌진 (아무것도 안 맞아도 쿨다운은 소모)
      // instant 없음: 가젯 버튼을 누르면 '장전'되고, 조준한 뒤 공격 입력(마우스 클릭 / 오른쪽 스틱 놓기)으로 발사한다 (다시 누르면 장전 취소)
      speed: 1500,           // 밧줄 속도(px/초). 사거리 = speed x lifetime (조준선 표시에도 쓰임)
      lifetime: 0.3,         // 밧줄이 뻗어나가는 시간(초) -> 사거리 450px
      dashSpeed: 1500,       // 맞은 뒤 돌진 속도(px/초). 돌진 시간 = 이동 거리 / dashSpeed (적/벽 근처 도착 후 멈춤)
    },
  },
  uphal: {
    id: 'uphal',
    name: '업할',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 12000,          // 1레벨 기준 (기존 10000에서 버프)
    basic: {
      name: '망치 지진',
      type: 'quake',         // 망치를 내려쳐서 조준 방향으로 즉시 판정되는 지진 (부채꼴 범위 + 기절)
      damage: 2000,
      stunDuration: 0.3,     // 맞은 적을 기절시키는 시간(초) - 기존 0.5초에서 감소
      angleDegrees: 60,      // 지진이 퍼지는 부채꼴 전체 각도(중심각, 조준 방향 기준). 기존 33.6도에서 60도로 넓힘
      range: 196,            // 사거리 - 기존 280에서 30% 감소
      windupMin: 0.2,        // 체력이 매우 적을 때도 선딜이 이 시간(초)보다 짧아지지는 않음
      windup: 1.5,           // 체력이 가득 찼을 때의 선딜(초) - 기존 1초에서 1.5초로. 체력이 줄어들수록 비례해서 짧아짐 (체력 50%면 0.75초, 최소 windupMin). 공격 버튼을 누른 뒤 이 시간이 지나야 지진이 실제로 나감. 그동안 이동 불가 + 조준 방향도 고정 (공격 버튼을 누른 순간의 방향으로 나감)
      hitAssist: true,       // 판정 보정: 상대 몸통 크기만큼 부채꼴 각도를 너그럽게 판정 (중심점이 아니라 몸이 걸치면 적중, 바로 앞에 붙은 적은 방향과 상관없이 적중)
      hitPadding: 10,        // 서버/클라이언트 위치 오차를 감안한 추가 판정 거리(px) - 화면에 보이는 범위는 그대로
      effectLife: 0.5,
      noReloadWhileAttacking: true, // [밸런스] 공격 대기(선딜) 중에는 재장전이 멈춤 (지진이 나간 뒤 이어서 재장전)
      visual: 'quake',
    },
    ultimate: {
      name: '대지 강타',
      type: 'quake',         // 기본공격과 같은 방식이지만 범위/사거리가 훨씬 크고 기절 시간이 김
      damage: 3000,
      stunDuration: 2,
      angleDegrees: 100,     // 기본공격보다 훨씬 넓은 범위
      range: 430,            // 기본공격보다 훨씬 먼 사거리
      hitAssist: true,       // 판정 보정 (기본공격과 같음)
      hitPadding: 10,
      effectLife: 0.7,
      visual: 'quake',
    },
    gadget: {
      name: '방어막',
      type: 'shield',        // 조준 불필요, 즉시 발동해서 shieldHp만큼의 피해를 대신 흡수하는 보호막
      instant: true,
      shieldHp: 3000,
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.15,    // 이동속도 배율 (1.15 = 15% 증가)
      damageMultiplier: 1.2,    // 공격력 배율 (1.2 = 20% 강화)
      damageTakenMultiplier: 0.65, // 받는 피해 배율 (0.65 = 35% 감소)
      ultimateOmni: true,       // 발동 중 궁극기(대지 강타)가 조준 방향이 아니라 모든 방향(360도)으로 퍼짐
    },
  },
  jinwoopark: {
    id: 'jinwoopark',
    name: '진우Park',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 6500,
    basic: {
      name: '하트 발사하기',
      // 맞은 대상의 '현재 체력'의 일정 비율만큼 피해를 주는 하트 (보호막이 있으면 보호막 + 체력을 합친 값의 비율).
      // 고정 피해(damage)가 없으므로 레벨 강화의 공격력 배율은 이 비율에는 적용되지 않는다 (체력 강화만 적용).
      currentHpRatio: 0.35,  // 기존 0.3(30%)에서 버프 (적 현재 체력+보호막의 35%)
      minDamage: 800,       // 최소 피해 (1레벨 기준, 레벨이 오르면 공격력 배율 적용): 비율 피해가 이 값보다 작으면 이 값만큼 피해 (기존에는 체력 750 이하인 적을 즉사시켰음)
      speed: 500,           // 중거리: 속도 x 수명 = 사거리 약 500px
      radius: 11,
      lifetime: 1.0,
      visual: 'heart',
    },
    ultimate: {
      name: '소다Bang',
      type: 'leap',          // 벽을 무시하고 바라보는 방향으로 중거리 점프, 착지 지점 주변 적에게 피해 + 밀쳐냄
      damage: 2000,          // 1레벨 기준 (기존 3000에서 너프)
      distance: 180,         // 최대 점프 거리(px) - 기존 300에서 40% 감소
      minDistance: 0,      // 최소 점프 거리(px). 조준에 따라 minDistance ~ distance 사이로 조절됨
      duration: 0.55,        // 공중에 떠 있는 시간(초). 이 동안은 조작 불가 + 피격/총알 무시
      landRadius: 110,       // 착지 지점 주변 피해 반경
      knockback: 220,        // 맞은 적을 착지 지점 바깥쪽으로 밀어내는 거리(px)
    },
    gadget: {
      name: '소다 마시기',
      type: 'heal',          // 조준 불필요, 즉시 발동해서 healAmount만큼 체력을 회복 (최대 체력을 넘지 않음)
      instant: true,
      healAmount: 2000,
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.25,    // 이동속도 배율 (1.25 = 25% 증가)
      damageMultiplier: 1,      // 공격력 배율 (1 = 변화 없음). 기본공격은 고정 피해가 아니라 적 체력 비율 피해라서 아래 basicCurrentHpRatio 로 강화됨
      damageTakenMultiplier: 0.95, // 받는 피해 배율 (0.95 = 5% 감소)
      basicCurrentHpRatio: 0.4, // 발동 중 기본공격(하트)이 적 현재 체력(+보호막)의 40% 피해 (기본은 35%)
      ultimateDistanceMultiplier: 1.5,   // 발동 중 궁극기(소다Bang) 최대 점프 거리 배율 (1.5 = 50% 증가)
      ultimateLandRadiusMultiplier: 1.5, // 발동 중 궁극기 착지 피해 범위 배율 (1.5 = 50% 증가, 반경 110 -> 165)
    },
  },
  system: {
    id: 'system',
    name: '시스템',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 5700, // 1레벨 기준 (6500 → 6000 → 5700 너프)
    basic: {
      name: '시스템 콤보',
      type: 'combo',         // 탄창 3개가 각각 다른 공격: 1번 원거리 구슬 -> 2번 던지는 구슬 -> 3번 소용돌이 3개
      reloadAllAtOnce: true, // 탄창 3개를 모두 쓴 뒤에야 재장전이 시작되고, ammoRegenSeconds 뒤에 한꺼번에 가득 참
      ammoRegenSeconds: 4,   // 3개를 모두 사용한 뒤 탄창이 리셋되기까지의 시간(초) (기존 3초에서 4초로)
      dash: { speed: 448, duration: 0.12 }, // 공격 버튼을 누르면 먼저 투사체를 발사한 뒤, 이동 중이던 방향으로 이만큼 돌진(약 54px, 기존 약 77px에서 30% 감소). 가만히 서 있으면 돌진하지 않고 공격만 함
      combo: [
        { name: '원거리 구슬', damage: 1000, speed: 800, radius: 9, lifetime: 0.7, visual: 'sysOrb' },   // 사거리 약 560 (원거리, 기존 800에서 30% 감소)
        { name: '던지는 구슬', damage: 1500, speed: 480, radius: 14, lifetime: 0.7, visual: 'sysThrow' }, // 사거리 약 336 (중거리, 기존 480에서 30% 감소)
        { name: '소용돌이', damage: 2500, speed: 300, radius: 55, lifetime: 0.5, pierceTargets: true, pierceWalls: true, visual: 'vortex' }, // 큰 소용돌이 (벽을 통과함) 1개 (판정 반경 55px의 광역, 맞은 적을 관통해서 범위 안의 여러 명에게 각각 2500 피해, 기존 3000에서 변경), 사거리 약 150
      ],
    },
    ultimate: {
      name: '거대 소용돌이',
      type: 'projectile',    // 조준한 방향으로 날아가는 거대한 소용돌이: 맞은 적(여러 명 관통)을 하늘로 띄웠다가 땅에 떨어질 때 landDamage 피해
      damage: 0,             // 적중 즉시 주는 피해는 없음 (착지 피해만 있음)
      landDamage: 1500,      // 땅에 떨어졌을 때 입는 피해
      launchDuration: 1.2,   // 하늘에 떠 있는 시간(초). 이 동안은 조작 불가 + 피격/총알 무시
      pierceTargets: true,   // 적을 맞혀도 사라지지 않고 계속 날아가 여러 명을 띄울 수 있음
      pierceWalls: true,     // 벽(장애물)에 닿아도 사라지지 않고 그대로 통과함 (맵 가장자리에서는 사라짐)
      speed: 380,
      radius: 60,
      lifetime: 1.4,         // 사거리 약 530
      visual: 'bigVortex',
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%). 발동 중에는 충전되지 않음
      speedMultiplier: 1.2,     // 이동속도 배율 (1.2 = 20% 증가)
      damageMultiplier: 1.25,   // 공격력 배율 (1.25 = 25% 증가)
      damageTakenMultiplier: 0.95, // 받는 피해 배율 (0.95 = 5% 감소)
      ultimateRadiusMultiplier: 1.5, // 발동 중 궁극기(거대 소용돌이)의 공격 범위(크기) 배율 (1.5 = 50% 증가)
      ultimateLandStun: 1.2,    // 발동 중 궁극기로 띄운 적이 땅에 떨어졌을 때 추가로 기절하는 시간(초) (기존 2초에서 단축)
    },
    gadget: {
      name: '점프 강타',
      type: 'leap',          // 벽을 무시하고 조준한 거리만큼 점프. 착지 지점에 정확히 있던 적은 directDamage, 근처 범위의 적은 damage 피해 + knockback만큼 밀침
      directDamage: 1500,    // 정확히 착지한 적(착지 지점에서 directRadius 안)이 받는 피해 (1레벨 기준) - 2000에서 감소
      directRadius: 35,      // '정확히 착지'로 인정하는 반경(px)
      damage: 1000,          // 착지 지점 근처 범위(landRadius)의 적이 받는 피해 (1레벨 기준)
      landRadius: 110,       // 착지 지점 주변 피해 반경
      knockback: 150,        // 범위 안의 적을 착지 지점 바깥쪽으로 밀어내는 거리(px)
      distance: 300,         // 최대 점프 거리(px)
      minDistance: 0,      // 최소 점프 거리(px)
      duration: 0.5,         // 공중에 떠 있는 시간(초). 이 동안은 조작 불가 + 피격/총알 무시
    },
  },
  ddongpari: {
    id: 'ddongpari',
    name: '똥파리',
    moveSpeedTier: 'fast', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 5000,
    basic: {
      name: '똥 날리기',
      type: 'charge',          // 탄창 없음. 공격 버튼을 누르는 동안 충전하고, 떼는 순간 충전 시간에 비례한 똥을 발사
      minDamage: 800,          // 충전 없이 바로 쐈을 때 피해 (1레벨 기준)
      maxDamage: 3000,         // 완전히 충전했을 때 피해 (1레벨 기준)
      chargeTime: 2,           // 완전 충전까지 걸리는 시간(초) (기존 3초에서 단축)
      chargeSpeedMultiplier: 0.85, // 충전하는 동안 이동속도 배율 (0.85 = 15% 감소) (기존 0.9, 그전 0.7)
      fireCooldown: 0.5,       // 똥을 발사한 뒤 다음 똥을 발사할 수 있기까지 걸리는 시간(초) (기존 1.5초에서 단축)
      speed: 560,
      radius: 10,              // 충전 없이 쐈을 때 똥 크기
      lifetime: 1.2,           // 사거리 ≈ 672px
      visual: 'poopShot',
    },
    ultimate: {
      name: '가시 발사',
      type: 'projectile',      // 조준한 방향으로 날아가는 궁극기
      damage: 2500,            // 1레벨 기준
      speed: 760,
      radius: 9,
      lifetime: 1.3,           // 사거리 ≈ 988px
      pierceWalls: true,       // 벽(장애물)을 그대로 통과
      visual: 'thorn',
    },
    gadget: {
      name: '폭탄 똥',
      type: 'poopBomb',        // 조준한 방향으로 똥을 발사: 적/터렛/닭이나 벽에 닿으면(또는 사거리 끝에서) 폭발해서 범위 안의 적에게 피해
      explodeDamage: 1500,     // 폭발 피해 (1레벨 기준)
      explodeRadius: 130,      // 폭발 범위(px)
      speed: 520,
      radius: 14,
      lifetime: 1.1,           // 사거리 ≈ 572px
      visual: 'poopBomb',
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.2,     // 이동속도 배율 (1.2 = 20% 증가)
      damageMultiplier: 1.1,    // 공격력 배율 (1.1 = 10% 강화)
      damageTakenMultiplier: 0.9, // 받는 피해 배율 (0.9 = 10% 감소)
      basicChargeRateMultiplier: 1.25, // 발동 중 기본공격(똥 날리기) 충전 속도 배율 (1.25 = 25% 빨라짐 -> 완전 충전 2초가 1.6초로)
      chargingDamageTakenMultiplier: 0.7, // 발동 중 기본공격을 충전하는 동안 추가로 곱해지는 받는 피해 배율 (0.7 = 30% 감소, 위 damageTakenMultiplier 와 곱해짐)
    },
  },
  nai: {
    id: 'nai',
    name: '나이',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 6000, // 1레벨 기준 (투척수)
    basic: {
      name: '실내화 던지기',
      type: 'lob',            // 포물선을 그리며 날아가 땅에 착지하면 폭발하는 투척. 비행 중에는 벽/적에 막히지 않음(벽을 넘음)
      explodeDamage: 2200,    // 폭발 피해 (1레벨 기준) - 기존 2000 -> 2500 으로 버프했다가 2200 으로 너프
      explodeRadius: 64,      // 폭발 범위(px) - 기존 91에서 30% 감소
      distance: 364,          // 최대 투척 거리(px) - 기존 520에서 30% 감소
      minDistance: 0,       // 최소 투척 거리(px). 조준(PC 마우스 위치 / 모바일 스틱 당김)에 따라 minDistance ~ distance 사이로 조절됨
      selfKnockback: 220,     // 폭발 범위 안에 자신(나이)이 있으면 폭발 중심 바깥쪽으로 이만큼(px) 날아감. 자신에게는 피해 없음
      ammoRegenSeconds: (AMMO_REGEN_SECONDS * 1.4) / 1.3, // 기본공격 재장전 속도 30% 빠르게 (재장전 시간 = 기존 2.52초 / 1.3 = 약 1.94초). 기본 재장전(1.8초)보다는 여전히 조금 느림
      flightTime: 1.25,       // 던진 뒤 땅에 떨어져 폭발할 때까지 걸리는 시간(초) - 공격 후 1.25초 뒤 착지 (기존 2초). 던지는 거리와 상관없이 항상 같음 (가까울수록 느리게, 멀수록 빠르게 날아감)
      radius: 12,
      arcHeight: 110,         // 포물선 최고 높이(px) - 화면 연출용 (판정에는 영향 없음)
      visual: 'slipper',
    },
    ultimate: {
      name: '슛',
      type: 'leap',           // 벽을 무시하고 바라보는 방향으로 점프, 착지 지점 주변 적에게 피해 + 기절
      damage: 1500,           // 1레벨 기준
      distance: 320,          // 최대 점프 거리(px). 착지 지점이 벽 안이면 가장 가까운 빈 곳까지 되돌아옴
      minDistance: 0,       // 최소 점프 거리(px). 조준에 따라 minDistance ~ distance 사이로 조절됨
      duration: 0.6,          // 공중에 떠 있는 시간(초). 이 동안은 조작 불가 + 피격/총알 무시
      landRadius: 100,        // 착지 지점 주변 피해 반경
      stunDuration: 1,        // 맞은 적을 기절시키는 시간(초)
    },
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.1,     // 이동속도 배율 (1.1 = 10% 증가)
      damageMultiplier: 1.05,   // 공격력 배율 (1.05 = 5% 강화)
      damageTakenMultiplier: 0.9, // 받는 피해 배율 (0.9 = 10% 감소)
      basicFlightTime: 0.75,    // 발동 중 기본공격(실내화)이 던진 뒤 폭발할 때까지 걸리는 시간(초) (기존 1.25초)
      ultimateLandRadiusMultiplier: 1.3, // 발동 중 궁극기(슛) 착지 피해 범위 배율 (1.3 = 30% 증가, 반경 100 -> 130)
      ultimateSlowRadius: 200,  // 발동 중 궁극기 착지 지점에서 이 거리(px) 안에 있는 적은 이동속도가 느려짐
      ultimateSlowMultiplier: 0.7, // ...이동속도 배율 (0.7 = 30% 감소)
      ultimateSlowSec: 3,       // ...느려지는 시간(초)
    },
    gadget: {
      name: '반사 방어막',
      type: 'reflect',        // 조준 불필요, 즉시 발동. duration초 동안 자신에게 닿는 적의 모든 투사체를 반대로 튕겨냄 (튕겨낸 투사체는 나이의 것이 되어 원래 쏜 사람 쪽으로 날아감)
      instant: true,
      duration: 2,            // 반사 방어막 지속 시간(초)
    },
  },
  geunsuni: {
    id: 'geunsuni',
    name: '근수니',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 5500, // 1레벨 기준 체력
    ultimateChargePerHit: 8.5, // 가시가 적중할 때마다 충전되는 궁극기 게이지(%). 기본값(17)의 50% (궁극기 충전 속도 50% 감소)
    basic: {
      name: '가시 발사',
      damage: 1500,          // 가운데 가시(직선으로 나가는 1개)의 피해 (1레벨 기준)
      sideDamage: 1000,      // 양옆 가시(구불구불 날아가는 2개) 1개당 피해 (1레벨 기준). 레벨이 오르면 공격력 배율을 받음
      centerStraight: true,  // true면 가운데 가시는 구불거리지 않고 조준한 방향으로 곧게 날아감
      pelletCount: 3,        // 한 번에 가시 3개
      spreadDegrees: 60,     // 탄퍼짐 각도
      speed: 260,            // 느린 속도 (px/초)
      radius: 9,
      lifetime: 2.2,         // 초 (사거리 약 572)
      wave: { amplitude: 24, length: 130 }, // 직선이 아니라 구불구불한 궤도: 좌우로 amplitude(px)만큼 흔들리며, 한 번 구불거리는 데 length(px)만큼 나아감
      closeRange: { distance: 150, damageMultiplier: 0.5 }, // 발사 지점에서 이 거리(px) 안에서 적중하면 피해가 damageMultiplier배로 줄어듦 (멀리서 맞히면 그대로)
      ammoRegenSeconds: 2.5, // [밸런스] 재장전 시간: 탄창 1개당 2.5초 (기본 1.8초보다 느림)
      visual: 'thorn',
    },
    ultimate: {
      name: '중력 덩어리',
      type: 'blackhole',     // 거대한 구체를 포물선으로 던져(벽 무시) 착지 지점에 블랙홀을 만듦
      minDistance: 0,      // 던지는 거리 (조준으로 최소~최대 조절)
      distance: 420,
      flightTime: 1.0,       // 착지까지 걸리는 시간 (거리와 무관하게 고정)
      arcHeight: 130,
      radius: 26,            // 던지는 구체 크기
      landRadius: 135,       // 블랙홀 범위(반경)
      duration: 4,           // 블랙홀 지속시간(초)
      bulletPullSpeed: 900,  // 범위 안 투사체가 중앙으로 모이는 속도 (px/초)
      visual: 'gravitySphere',
    },
    gadget: {
      name: '순간이동',
      type: 'teleport',      // 조준한 방향으로 distance(px)만큼 즉시 순간이동 (벽을 넘어감)
      distance: 260,
    },
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.1,     // 이동속도 배율 (1.1 = 10% 증가)
      damageMultiplier: 1.1,    // 공격력 배율 (1.1 = 10% 강화)
      damageTakenMultiplier: 0.95, // 받는 피해 배율 (0.95 = 5% 감소)
      blackholeRadiusMultiplier: 1.5,      // 발동 중 궁극기(중력 덩어리) 블랙홀 범위 배율 (1.5 = 50% 증가, 반경 135 -> 202)
      blackholeSlowMultiplier: 0.8,        // 발동 중 블랙홀 주변 적의 이동속도 배율 (0.8 = 20% 감소)
      blackholeSlowRadiusMultiplier: 1.5,  // 느려지는 '주변'의 반경 = 블랙홀 반경의 이 배수 (블랙홀 안쪽의 적은 끌려가 움직일 수 없으므로, 바깥쪽 고리 구간이 실제로 느려짐)
    },
  },
  jjapsae: {
    id: 'jjapsae',
    name: '짭새',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 6000, // 1레벨 기준 체력
    ultimateChargePerHit: 23.8, // 적중 1번당 궁극기 충전량(%). 기본값(17)의 1.4배 (기존 34 = 2배에서 충전 속도 30% 감소: 34 x 0.7). 원에 맞춰서 충전되는 양도 이 값을 쓰므로 함께 줄어듦
    basic: {
      name: '가시 발사',
      damage: 1000,          // 1레벨 기준 ([밸런스] 1500 -> 1000)
      speed: 500,            // px/초
      radius: 9,
      lifetime: 0.5,         // 초 (사거리 = 500 x 0.5 = 250)
      ammoRegenSeconds: 2.4, // [밸런스] 재장전 시간: 탄창 1개당 2.4초 (기본 1.8초보다 느림)
      visual: 'thorn',
      // 패시브: 몸 주위를 도는 원. 원에 닿은 적은 damage 피해 (닿는 순간 즉시 피해, hitCooldown 은 더 이상 쓰지 않음). 공격력 배율은 damage 에 자동 적용
      orbit: { count: 3, radius: 78, orbRadius: 13, speed: 2.16, damage: 1200, hitCooldown: 1.0, hitsToActivate: 3, duration: 10 }, // duration: 원이 생긴 뒤 이 시간(초)이 지나면 사라짐 (다시 hitsToActivate 번 맞혀야 생김) // hitsToActivate: 처음에는 원이 없고, 기본공격(가시)을 이 횟수만큼 적중시켜야 원이 생김 (죽으면 사라지고 다시 맞혀야 함). radius: 몸 중심에서 원까지 거리(px), orbRadius: 원 크기(px), speed: 회전 속도(라디안/초)
    },
    ultimate: {
      name: '질주',
      type: 'dash',          // 조준한 방향으로 돌진하며 닿은 적(관통)에게 피해
      damage: 1500,          // 1레벨 기준 ([밸런스] 2000 -> 1500)
      invincibleDuringDash: true, // 돌진하는 동안 무적 (어떤 피해도 받지 않음)
      stunDuration: 0,       // 기절 없음
      speed: 900,            // [밸런스] 돌진 속도 -40% (기존 1500)
      duration: 0.222,       // [밸런스] 돌진 거리 -35% (기존 실제 이동 ≈361px -> ≈235px). 서버 틱(0.05초) 단위로 이동해서 속도를 낮춘 만큼 시간을 살짝 늘려 맞춤 (표시용 speed x duration = 약 200px)
      maxCharges: 3,         // 궁극기를 쓰기 전에도 충전이 멈추지 않고 최대 3개까지 모아둠
      holdLoad: true,        // 장전 유지: 궁극기 버튼으로 '장전'하면, 장전을 해제하거나 모아둔 궁극기가 다 떨어질 때까지 계속 장전 상태로 연달아 사용 가능 (클라이언트가 처리)
    },
    gadget: {
      name: '은신',
      type: 'stealth',       // 조준 불필요, 즉시 발동해서 duration초 동안 적에게 보이지 않음
      instant: true,
      duration: 2,
      cooldownSec: 22,       // 가젯 재사용 대기시간(초) - 기본 15초에서 너프
    },
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.32,   // 게이지 충전량 배율. 짭새는 궁극기 충전량(ultimateChargePerHit 23.8)이 기본(17)의 1.4배라서, 다른 캐릭터와 같은 속도로 차도록 0.45 / 1.4 = 약 0.32 (거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.1,     // 이동속도 배율 (1.1 = 10% 증가)
      damageMultiplier: 1.1,    // 공격력 배율 (1.1 = 10% 강화)
      damageTakenMultiplier: 0.95, // 받는 피해 배율 (0.95 = 5% 감소)
      orbitCountMultiplier: 2,  // 발동 중 주변을 도는 원의 개수 배율 (2 = 3개 -> 6개)
    },
  },
  dol: {
    id: 'dol',
    name: '미지의 돌',
    moveSpeedTier: 'slow', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 5500, // 1레벨 기준 체력
    basic: {
      name: '돌 던지기',
      type: 'stoneSplit',    // 짧은 거리를 날아가다 사거리 끝에서 여러 조각으로 갈라지는 돌 (발사/충돌은 일반 투사체와 같이 처리)
      damage: 2000,          // 갈라지기 전에 돌이 적에게 직접 적중했을 때 피해 (1레벨 기준)
      speed: 520,            // px/초
      radius: 13,
      lifetime: 0.48,        // 초 -> 사거리 ≈ 250px (짧은 거리). 서버 틱(0.05초) 단위라 10틱 = 약 260px 날아가고 갈라짐
      visual: 'stone',
      // 사거리 끝에 닿으면 돌이 count개의 조각으로 갈라져 spreadDegrees 범위로 퍼지며 짧은 거리를 더 날아감.
      // 조각은 1개당 damage 피해 (1레벨 기준). 벽에 먼저 부딪히면 갈라지지 않고 그대로 부서짐
      split: {
        count: 5,
        spreadDegrees: 100,  // 조각이 퍼지는 전체 각도
        damage: 400,         // 조각 1개당 피해 (1레벨 기준)
        speed: 360,
        radius: 8,
        lifetime: 0.43,      // 초 -> 조각 사거리 ≈ 155px (9틱 ≈ 162px)
        visual: 'stoneShard',
        chargeScale: 0.25,   // 조각 하나가 적중할 때 차는 궁극기 게이지 비율 (조각이 5개라 돌 한 번 적중(100%)보다 훨씬 적게 참)
      },
    },
    ultimate: {
      name: '바위 돌진',
      type: 'pushDash',      // 조준 방향으로 돌진. 처음 닿은 적(들)은 피해를 입고 돌진이 끝날 때까지 앞에서 밀려가며 지속 피해를 받음 (돌진기를 가진 캐릭터도 돌진이 끊기고 그대로 밀려남)
      damage: 2000,          // 돌진하다 적에게 닿는 순간 피해 (1레벨 기준, 기존 1500)
      tickDamage: 600,       // 밀려가는 동안 tickInterval초마다 받는 피해 (1레벨 기준, 기존 500)
      tickInterval: 0.25,    // 기존 0.5초
      speed: 480,            // 돌진 속도(px/초)
      duration: 1.5,         // 돌진 시간(초). 벽에 닿으면 그 자리에서 멈춤
      range: Math.round(480 * 1.5 * PUSH_DASH_DIST_FACTOR), // 총 돌진 거리(px) - 조준선/AI/설명용 (≈ 639)
      maxDistance: 700,      // 어떤 경우에도 이 거리(px)를 넘어 돌진하지 않음
    },
    // 하이퍼 차지: 이동속도 +15%, 공격력 +10%, 받는 피해 -10%, 궁극기 돌진 속도 +50%, 기본공격 조각 5개 -> 7개
    hyper: {
      name: '하이퍼 차지',
      duration: 10,
      chargeMultiplier: 0.45,
      speedMultiplier: 1.15,
      damageMultiplier: 1.1,
      damageTakenMultiplier: 0.9,
      ultimateDashSpeedMultiplier: 1.5,
      basicSplitCount: 7,
    },
    gadget: {
      name: '충격파',
      type: 'shockwave',     // 조준 불필요, 즉시 발동. 주변의 적을 바깥으로 밀쳐냄 (피해/기절/보호막은 없음)
      instant: true,
      pushRadius: 200,       // 이 거리 안에 있는 적을 밀쳐냄
      pushDistance: 200,     // 밀려나는 거리(px). 시전자에서 멀어지는 방향으로 밀림
    },
  },
  chacha: {
    id: 'chacha',
    name: '차차',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 6000, // 1레벨 기준 체력
    ultimateChargePerHit: 10.625, // 기본값(17)의 62.5% (기존 8.5에서 충전 속도 +25%)
    basic: {
      name: '로켓 발사',
      damage: 1250,        // 로켓 1개당 피해 (1레벨 기준)
      speed: 384,          // px/초 (기존 480에서 20% 감소)
      radius: 8,
      lifetime: 0.992,     // 초 -> 사거리 ≈ 381px (기존 약 544px에서 30% 감소)
      visual: 'rocket',
      pelletCount: 3,      // 한 번에 나가는 로켓 개수
      spreadDegrees: 60,   // 로켓이 퍼지는 전체 탄퍼짐 각도
    },
    // 궁극기: 게이지가 다 차면 아래 4개 중 하나가 무작위로 정해지고(플레이어 객체의 ultimate 가 그 궁극기로 바뀜),
    // 클라이언트는 궁극기 버튼 밑에 그 이름을 보여준다. 궁극기를 쓰면 다음 궁극기가 다시 무작위로 정해진다.
    ultimate: {
      name: '랜덤 궁극기',
      type: 'randomUlt',
      options: [
        {
          key: 'i',
          name: '이',
          label: '거대 로켓',
          type: 'projectile',  // 조준한 방향으로 날아가는 궁극기
          projectileName: '거대한 로켓',
          damage: 3000,        // (표시용) 폭발 피해와 같음 - 실제 피해는 explodeDamage 로 들어감
          explodeDamage: 3000, // 적/벽에 닿거나 사거리 끝에서 폭발해 범위 안의 모든 적에게 주는 광역 피해 (1레벨 기준)
          explodeRadius: 150,  // 폭발 범위(px)
          explodeVisual: 'rocketExplosion',
          speed: 520,
          radius: 20,
          lifetime: 1.5,       // 사거리 ≈ 780px
          visual: 'bigRocket',
        },
        {
          key: 'seo',
          name: '서',
          label: '소형 로켓 5연발',
          type: 'burst',       // 조준한 방향으로 작은 로켓을 짧은 간격으로 연달아 발사 (첫 발은 즉시)
          projectileName: '작은 로켓',
          bulletCount: 5,
          interval: 0.08,      // 로켓 사이 발사 간격(초)
          damage: 1300,        // 로켓 1개당 피해 (1레벨 기준)
          speed: 820,
          radius: 7,
          lifetime: 0.95,      // 사거리 ≈ 779px
          visual: 'miniRocket',
        },
        {
          key: 'hwang',
          name: '황',
          label: '로켓 6발 산탄',
          type: 'projectile',
          projectileName: '로켓',
          pelletCount: 6,      // 로켓 6발
          spreadDegrees: 60,   // 기본공격과 같은 탄퍼짐 각도
          damage: 1000,        // 로켓 1개당 피해 (1레벨 기준)
          speed: 640,
          radius: 8,
          lifetime: 0.85,      // 사거리 ≈ 544px
          visual: 'rocket',
        },
        {
          key: 'mun',
          name: '문',
          label: '불덩이 투척',
          type: 'fireLob',     // 불덩이를 포물선으로 던져(벽을 넘음) 착지 지점에 불길을 만듦. 불길 안의 적은 느려지고 지속 피해를 받음
          distance: 440,       // 최대 투척 거리(px) - 조준으로 minDistance ~ distance 사이 조절
          minDistance: 0,
          flightTime: 1,       // 던진 뒤 착지까지 걸리는 시간(초)
          arcHeight: 120,      // 포물선 최고 높이(px) - 화면 연출용
          radius: 14,
          visual: 'fireball',
          poolRadius: 120,     // 불길 반경(px)
          poolLifetime: 4,     // 불길이 유지되는 시간(초)
          poolTickInterval: 0.25, // 이 간격(초)마다 피해
          poolDamage: 125,     // 틱당 피해 (1레벨 기준) -> 0.25초마다 125 = 1초당 500
          poolVisual: 'firePool',
          slowMultiplier: 0.7, // 불길 안에 있는 적의 이동속도 배율 (0.7 = 30% 감소)
        },
      ],
    },
    // 하이퍼 차지: 이동속도 +5%, 공격력 +5%, 받는 피해 -5%, 발동 중 궁극기를 쓰면 4종(이/서/황/문)이 한꺼번에 나감
    hyper: {
      name: '하이퍼 차지',
      duration: 10,
      chargeMultiplier: 0.45,
      speedMultiplier: 1.05,
      damageMultiplier: 1.05,
      damageTakenMultiplier: 0.95,
      ultimateAllOptions: true,
    },
    gadget: {
      name: '폭발 로켓',
      type: 'rocketBlast',     // 조준한 방향으로 로켓 1발 발사: 적/터렛/닭이나 벽에 닿으면(또는 사거리 끝에서) 폭발해서 범위 안의 적에게 피해
      explodeDamage: 1800,     // 폭발 피해 (1레벨 기준)
      explodeRadius: 120,      // 폭발 범위(px)
      explodeVisual: 'rocketExplosion', // 거대 로켓 궁극기와 같은 폭발 이펙트
      speed: 520,
      radius: 12,
      lifetime: 1.15,          // 사거리 ≈ 598px
      visual: 'rocket',
    },
  },
  guji: {
    id: 'guji',
    name: '구지',
    moveSpeedTier: 'slow', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 5500, // 1레벨 기준 체력
    basic: {
      name: '포격',
      damage: 500,          // 발사 지점에서 아주 가까이 맞았을 때의 피해 (1레벨 기준) = minDamage
      distanceScaling: true, // true면 날아간 거리에 비례해서 피해가 minDamage -> maxDamage 로 커짐
      minDamage: 500,       // 매우 가까이서 맞혔을 때 (1레벨 기준)
      maxDamage: 3000,      // 사거리 끝에서 맞혔을 때 (1레벨 기준) - 최대 3,000 (3,500에서 조정)
      speed: 500,           // px/초
      radius: 12,           // 총알 크기 (보통)
      lifetime: 1,          // 초 -> 사거리 = 500px
      visual: 'cannonball',
    },
    ultimate: {
      name: '폭탄 점프',
      type: 'leap',          // 바라보는 방향으로 (느리게) 점프. 점프하기 전에 서 있던 자리에 폭탄을 남김 (착지 피해는 없음)
      damage: 0,             // 착지 피해 없음
      distance: 600,         // 최대 점프 거리(px)
      minDistance: 0,      // 최소 점프 거리(px). 조준에 따라 minDistance ~ distance 사이로 조절됨
      duration: 2.5,         // 최대 거리로 뛸 때 공중에 떠 있는 시간(초) - 느린 점프. 이 동안은 조작 불가 + 피격/총알 무시
      landRadius: 0,
      dropBomb: {
        fuseTime: 1,         // 남긴 폭탄이 터질 때까지 걸리는 시간(초)
        tickInterval: 999,   // 지속 피해 없음 (사용 안 함)
        tickDamage: 0,
        radius: 130,         // 폭발 범위(px)
        explodeDamage: 2000, // 폭발 피해 (1레벨 기준)
        slowMultiplier: 1,
        visual: 'gujiBomb',
      },
    },
    // 하이퍼 차지: 이동속도 +10%, 공격력 +5%, 받는 피해 -20%, 기본공격 탄속 +30%(사거리 그대로), 궁극기 폭탄 범위/피해 +50%
    hyper: {
      name: '하이퍼 차지',
      duration: 10,
      chargeMultiplier: 0.45,
      speedMultiplier: 1.1,
      damageMultiplier: 1.05,
      damageTakenMultiplier: 0.8,
      projectileSpeedMultiplier: 1.3,
      ultimateRadiusMultiplier: 1.5,
      ultimateBombDamageMultiplier: 1.5,
    },
    gadget: {
      name: '밀쳐내기',
      type: 'shockwave',     // 조준 불필요, 즉시 발동. 주변의 적에게 피해를 주고 바깥으로 밀쳐냄
      instant: true,
      pushRadius: 150,       // 이 거리 안에 있는 적에게 적용
      pushDistance: 200,     // 밀려나는 거리(px)
      damage: 100,           // 피해 (1레벨 기준)
    },
  },
  baechu: {
    id: 'baechu',
    name: '배추',
    ultimateChargePerHit: ULTIMATE_CHARGE_PER_HIT * 0.39, // 궁극기 충전: 기존의 30%에서 다시 30% 증가
    startUltimateFull: true, // 배추 전용: 게임을 궁극기가 가득 찬 상태로 시작
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 11000, // 1레벨 기준 체력
    basic: {
      name: '배추 회오리',
      type: 'melee',        // 발사체가 아니라 즉시 판정되는 근접 공격. angleDegrees 가 360이면 자신을 중심으로 한 원 전체(광역)가 범위가 됨
      damage: 500,          // 탄창 1개당 피해 (1레벨 기준) - 탄창 10개→5개로 줄이는 대신 250에서 2배
      angleDegrees: 360,    // 주변을 빙 둘러 원을 그리며 공격
      range: 130,           // 원의 반경(px)
      maxAmmo: 5,           // 탄창 5개 (기존 10개) (기어 '큰 탄창'은 장착 불가)
      shotInterval: 0.2,    // 공격 속도: 0.2초에 탄창 1개씩 소비 (기존 0.1초) (shotInterval 이 없는 캐릭터는 FIRE_COOLDOWN_MS 를 씀)
      ammoRegenSeconds: 0.385, // 재장전 속도 30% 증가: 탄창 1개당 0.5초 -> 0.385초
      noReloadWhileFiring: true, // 연사하는 동안에는 재장전이 멈춤
      visual: 'cabbageRing', // 배춧잎이 돌며 퍼지는 원형 연출
      effectLife: 0.5,      // 연출이 화면에 남는 시간(초)
    },
    ultimate: {
      name: '배추 돌진',
      type: 'bounceDash',   // 조준 방향으로 돌진. 벽/맵 끝에 부딪히면 방향을 꺾어 튕김
      distance: 650,        // 튕긴 구간까지 합친 총 이동 거리(px)
      speed: 1100,          // 돌진 속도(px/초)
      damage: 1800,         // 돌진에 부딪힌 적에게 즉시 주는 피해 (1레벨 기준)
      poolDamage: 300,      // 하이퍼 차지 중 남는 화염이 0.2초마다 주는 피해 (1레벨 기준)
    },
    gadget: {
      name: '배춧잎 치유',
      type: 'healCharge',    // 조준 불필요, 즉시 발동. 이후 기본공격 charges번 동안, 공격할 때마다 원 안의 아군(자신 제외)의 체력을 healAmount씩 회복시킴
      instant: true,
      charges: 10,           // 효과가 적용되는 기본공격 횟수
      healAmount: 200,       // 기본공격 1번당 범위 안 아군 한 명이 회복하는 양 (1레벨 기준)
    },
    // 하이퍼 차지: 이동속도 +30%, 공격력 +25%, 받는 피해 -35%, 발동 중 궁극기(배추 돌진)가 50% 더 빨라지고 지나간 길에 화염이 남음
    hyper: {
      name: '하이퍼 차지',
      duration: 10,
      chargeMultiplier: 0.45 / 1.3, // 궁극기 충전만 늘리고 하이퍼 충전 속도는 그대로
      speedMultiplier: 1.3,
      damageMultiplier: 1.25,
      damageTakenMultiplier: 0.65,
      basicRangeMultiplier: 1.2, // 발동 중 기본공격(배추 회오리) 사거리 배율 (1.2 = 20% 증가, 반경 130 -> 156)
      ultimateProjectileSpeedMultiplier: 1.5, // 발동 중 궁극기로 던지는 배추의 비행 속도 배율 (1.5 = 50% 증가 -> 착지까지 걸리는 시간이 1/1.5로 줄어듦)
    },
  },
  jinjeong: {
    id: 'jinjeong',
    name: '진정',
    moveSpeedTier: 'normal', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 5500, // 1레벨 기준
    basic: {
      name: '광역 휘두르기',
      type: 'melee',        // 발사체가 아니라 즉시 판정되는 근접 공격
      damage: 1300,         // 부채꼴 안의 모든 적에게 주는 피해 (1레벨 기준)
      allyHeal: 700,        // 같은 부채꼴 안의 아군(자신 제외)을 회복시키는 양 (1레벨 기준, 레벨이 오르면 공격력 배율만큼 늘어남) - 500에서 상향
      angleDegrees: 75,     // 바라보는 방향을 중심으로 한 부채꼴의 전체 각도(중심각)
      range: 170,           // 부채꼴 반경(사거리)
      visual: 'jinjeongFan',
      effectLife: 0.4,
    },
    ultimate: {
      name: '단체 회복',
      type: 'teamHeal',     // 조준 없이 즉시 발동, 자신을 포함한 살아있는 모든 아군의 체력을 healAmount씩 회복
      healAmount: 2000,
    },
    gadget: {
      name: '뿔피리 불기',
      type: 'teamSpeedBoost', // 조준 불필요, 즉시 발동해서 자신을 포함한 모든 아군의 이동속도가 duration초 동안 빨라짐
      instant: true,
      duration: 4,          // 지속 시간(초)
      speedMultiplier: 1.25, // 이동속도 배율 (1.25 = 25% 증가)
    },
    // 하이퍼 차지: 이동속도 +20%, 공격력 +10%, 받는 피해 -10%, 발동 중 궁극기(단체 회복)를 쓰면 자신을 포함한 모든 아군이 1초 동안 무적
    hyper: {
      name: '하이퍼 차지',
      duration: 10,
      chargeMultiplier: 0.45,
      speedMultiplier: 1.2,
      damageMultiplier: 1.1,
      damageTakenMultiplier: 0.9,
      ultimateAllyInvincibleSec: 1, // 발동 중 궁극기를 쓰면 자신을 포함한 모든 아군이 이 시간(초) 동안 어떤 피해도 받지 않음
    },
  },
  jungan: {
    id: 'jungan',
    name: '중간',
    moveSpeedTier: 'fast', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%)
    maxHp: 5500, // 1레벨 기준
    basic: {
      name: '양팔 모으기',
      type: 'melee',          // 발사체가 아니라 즉시 판정되는 근접 공격
      damage: 1500,           // 부채꼴 안의 모든 적에게 주는 광역 피해 (1레벨 기준)
      angleDegrees: 250,      // 양팔을 벌린 범위: 조준 방향을 중심으로 한 부채꼴의 전체 각도(중심각)
      centerDamage: 3000,     // 양팔이 모이는 지점(조준 방향 정면)에서 맞은 적은 광역 피해 대신 이 피해를 받음 (1레벨 기준, 겹쳐서 더해지지 않음)
      centerAngleDegrees: 30, // '양팔이 모이는 지점'으로 치는 정면 부채꼴의 전체 각도 (몸 크기만큼 너그럽게 판정)
      range: 130,             // 부채꼴 반경(사거리)
      noReloadWhileAttacking: true, // [밸런스] 공격 대기(선딜) 중에는 재장전이 멈춤 (공격이 나간 뒤 이어서 재장전)
      delay: 0.5,             // 공격 버튼을 누르고 이 시간(초)이 지난 뒤에 실제 공격이 나감. 기다리는 동안에는 이동 가능 (공격 방향은 누른 순간의 조준 방향으로 고정, 업할 선딜과 달리 움직임을 막지 않음)
      visual: 'junganArms',
      effectLife: 0.35,
    },
    ultimate: {
      name: '잡아 찢기',
      type: 'grab',           // 조준한 방향으로 손을 뻗어 닿은 첫 적을 끌어와서 양손으로 찢음 (손은 벽을 무시하고 지나가며, 끌려오는 적도 벽을 뚫고 오면서 벽에 박힘)
      range: 750,             // 손이 뻗어나가는 최대 거리(px)
      handSpeed: 1800,        // 손이 뻗어나가는 속도(px/초)
      pullSpeed: 1500,        // 적을 끌어오는 속도(px/초)
      wallSlamDamage: 1000,   // 끌려오다가 벽에 박을 때마다(벽 하나에 한 번) 받는 피해 (1레벨 기준)
      tearDamage: 2500,       // 끌고 온 뒤 양손으로 찢을 때 주는 피해 (1레벨 기준)
      tearDuration: 0.9,      // 찢는 모션(붙잡고 -> 찢기) 시간(초). 모션이 끝나는 순간 피해가 들어감
    },
    gadget: {
      name: '질주 보호막',
      type: 'guardBoost',          // 조준 불필요, 즉시 발동해서 duration초 동안 이동속도 증가 + 받는 피해 감소(보호막)
      instant: true,
      duration: 5,                 // 지속 시간(초)
      speedMultiplier: 1.05,       // 이동속도 배율 (1.05 = 5% 증가)
      damageTakenMultiplier: 0.9,  // 받는 피해 배율 (0.9 = 10% 감소)
    },
    // 하이퍼 차지: 캐릭터를 최고 레벨(11)까지 키운 뒤 코인으로 획득하는 추가 스킬. 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다.
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.3,     // 이동속도 배율 (1.3 = 30% 증가)
      damageMultiplier: 1.15,   // 공격력 배율 (1.15 = 15% 강화)
      damageTakenMultiplier: 0.75, // 받는 피해 배율 (0.75 = 25% 감소)
      basicRangeMultiplier: 1.25,       // 발동 중 기본공격(양팔 모으기) 사거리 배율 (1.25 = 25% 증가, 130 -> 162.5) - 판정과 화면에 보이는 범위가 같이 늘어남
      basicCenterAngleMultiplier: 1.5,  // 발동 중 기본공격 크리티컬(정면 3000 피해)이 들어가는 범위(각도) 배율 (1.5 = 50% 증가, 30도 -> 45도)
    },
  },
  minmulgogi: {
    id: 'minmulgogi',
    name: '보들보들 민물고기',
    moveSpeedTier: 'fast', // 이동속도 단계: slow(느림 -10%) / normal(보통) / fast(빠름 +10%) - 어쌔신이라 빠름
    maxHp: 5300, // 1레벨 기준
    canCrossWater: true, // 물 지형을 걸어서 건널 수 있음 (다른 캐릭터는 물을 못 지나감. 진짜 벽은 똑같이 막힘)
    basic: {
      name: '파닥 돌진',
      type: 'terrainDash',    // 서 있는 곳에 따라 달라지는 공격: 일반 땅 = 돌진, 물이나 덤불 속 = 점프
      damage: 2000,           // 돌진/점프 둘 다 같은 피해 (1레벨 기준)
      // 일반 땅: 바라보는 방향으로 돌진하며 지나간 모든 적을 관통해서 피해 (실제 이동 거리 = speed * (duration + 0.041) ≈ 150px)
      speed: 748,             // 돌진 속도(px/초). [밸런스] 최대 돌진 거리 +20% (기존 623 -> 실제 이동 ≈150px, 지금 ≈180px)
      duration: 0.2,          // 돌진 시간(초)
      lifetime: 0.241,        // (클라이언트 사거리 표시용: speed * lifetime = 실제 돌진 거리 ≈ 180px)
      // 물이나 덤불 속: 바라보는 방향으로 점프해서 착지한 곳 주변의 모든 적에게 피해 (점프하는 동안은 모든 피해를 받지 않음)
      jumpDistance: Math.round(dashDistance(748, 0.2)), // 점프 '최대' 거리(px) = 돌진 거리와 같음 (위 speed/duration 기준 ≈180). 조준으로 jumpMinDistance ~ 이 값 사이를 조절. 벽이 있으면 벽 앞까지만
      jumpMinDistance: 30,    // 점프 '최소' 거리(px)
      jumpDuration: 0.35,     // 공중에 떠 있는 시간(초)
      jumpLandRadius: 85,     // 착지 피해 범위(반경, px)
      ammoRegenSeconds: 3,    // [밸런스] 일반 땅에서의 재장전 시간 (탄창 1개당). 기존 3.5초 (그 전 2.4초)
      ammoRegenSecondsInTerrain: 4, // [밸런스] 물이나 덤불 위에 서 있는 동안의 재장전 시간 (탄창 1개당)
      showAmmoGauge: true,    // 화면의 탄창 표시를 '탄창별 게이지'로 보여줌 (채워지는 중인 탄창이 얼마나 찼는지 표시)
    },
    ultimate: {
      name: '물속 숨기',
      type: 'stealth',        // 조준 불필요, 즉시 발동해서 duration초 동안 적에게 보이지 않음
      duration: 4,
      stealthStrikeHpPercent: 0.25, // [밸런스] 은신 중 첫 기본공격이 맞힌 적의 '현재 체력'의 이 비율만큼 추가 피해 (0.25 = 25%, 은신이 끝나면 사라짐)
    },
    gadget: {
      name: '분노의 파닥',
      type: 'rageBoost',      // 조준 불필요, 즉시 발동해서 duration초 동안 이동속도 증가 + 재장전 속도 증가 (몸 주변에 붉은 기운)
      instant: true,
      duration: 4,
      speedMultiplier: 1.2,   // 이동속도 배율 (1.2 = 20% 빨라짐)
      reloadMultiplier: 1.25, // 재장전 속도 배율 (1.25 = 25% 빨라짐)
    },
    // 하이퍼 차지: 이동속도 +20%, 공격력 +10%, 받는 피해 -10%. 발동 중 적에게 피해를 줄 때마다 탄창 0.25개 즉시 재장전 + 준 피해의 50% 회복, 궁극기(물속 숨기) 은신 +3초
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%). 발동 중에는 충전되지 않음
      speedMultiplier: 1.2,     // 이동속도 배율 (1.2 = 20% 증가)
      damageMultiplier: 1.1,    // 공격력 배율 (1.1 = 10% 강화)
      damageTakenMultiplier: 0.9, // 받는 피해 배율 (0.9 = 10% 감소)
      hitReloadAmmo: 0.25,      // 발동 중 적에게 피해를 줄 때마다 즉시 재장전되는 탄창 수 (0.25개 = 탄창 1개 재장전 시간의 25%)
      lifesteal: 0.5,           // 발동 중 적에게 준 피해의 이 비율만큼 체력 회복 (0.5 = 50%)
      ultimateStealthBonusSec: 3, // 발동 중 궁극기(물속 숨기)를 쓰면 은신 지속시간이 이만큼(초) 늘어남
    },
  },
  // 어준 마스크: 컨트롤러. 퍼지는 스프레이(브롤스타즈 엠즈 방식) + 밀쳐내기 가젯 + 마스크 감금 궁극기
  eojun: {
    id: 'eojun',
    name: '어준 마스크',
    moveSpeedTier: 'normal', // 이동속도 단계: 보통
    maxHp: 5500, // 1레벨 기준 체력
    basic: {
      name: '소독 스프레이',
      damage: 800,         // 1번 닿을 때 피해 (1레벨 기준). 구름 안에 계속 있으면 0.5초마다 다시 맞음 (최대 maxHits번)
      speed: 500,          // 가장 먼 구름의 평균 탄속(px/초). 처음에는 빠르고 점점 느려지다 멈춤. 가장 먼 구름 중심 = speed x spray.travel = 200px
      radius: 10,          // 발사 순간의 구름 반경
      lifetime: 1.6,       // 초. 가장 먼 구름이 사라지는 시간 (가까운 구름은 puffs 의 life 만큼만 남음)
      range: 260,          // 구름 가장자리까지 포함한 사거리(px) - 조준선 표시/설명/AI용
      pelletCount: 1,
      spreadDegrees: 0,    // 세 갈래 모양은 puffs 의 angle 로 만듦
      visual: 'maskSpray',
      // dist: 이동 거리 비율 / radius: 다 퍼졌을 때 반경 / angle: 조준선에서 벌어지는 각도 / life: 남아 있는 시간(초)
      spray: { travel: 0.4, puffs: [
        // 분사구 근처는 한 덩어리, 멀어질수록 왼쪽·가운데·오른쪽 세 갈래로 벌어짐
        { dist: 0.14, radius: 17, angle: 0, life: 0.8 },
        { dist: 0.4, radius: 18, angle: -11, life: 1.05 }, { dist: 0.42, radius: 18, angle: 0, life: 1.05 }, { dist: 0.4, radius: 18, angle: 11, life: 1.05 },
        { dist: 0.68, radius: 23, angle: -14, life: 1.35 }, { dist: 0.71, radius: 23, angle: 0, life: 1.35 }, { dist: 0.68, radius: 23, angle: 14, life: 1.35 },
        { dist: 0.96, radius: 28, angle: -15, life: 1.6 }, { dist: 1, radius: 29, angle: 0, life: 1.6 }, { dist: 0.96, radius: 28, angle: 15, life: 1.6 },
      ], endRadius: 29, minDistance: 100, interval: 0.5, maxHits: 3, wallRadius: 8, chargePerHit: 0.5 }, // minDistance: 발사 위치에서 이 거리(px)보다 가까운 대상은 피해 없음 / travel: 날아가는 시간(초), 이후에는 그 자리에 머묾 / 모든 구름은 타격 기록을 공유해서 겹쳐 맞아도 0.5초에 1번만 피해 / chargePerHit: 1번 맞힐 때 차는 궁극기 게이지 비율
      ammoRegenSeconds: 1.54, // 탄창 1개당 재장전 시간 (재장전 속도 30% 증가: 2.0 -> 1.54)
    },
    ultimate: {
      name: '마스크 발사',
      type: 'projectile',  // 조준한 방향으로 마스크를 발사. 처음 맞은 적 1명을 가둠
      damage: 0,
      speed: 600,
      radius: 18,
      lifetime: 1.0,       // 사거리 600px
      visual: 'faceMask',
      maskSeconds: 5,      // 맞은 적이 공격/재장전/이동을 못 하는 시간(초). 이 동안 어떤 피해도 받지 않음
    },
    // 하이퍼 차지: 이동속도 +20%, 공격력 +25%, 받는 피해 -10%, 스프레이 범위/사거리 +20%, 마스크에 갇힌 적은 0.5초마다 최대 체력의 3% 피해
    hyper: {
      name: '하이퍼 차지',
      duration: 10,
      chargeMultiplier: 0.45,
      speedMultiplier: 1.2,
      damageMultiplier: 1.25,
      damageTakenMultiplier: 0.9,
      basicRangeMultiplier: 1.2,
      sprayAreaMultiplier: 1.2,
      maskBurnRatio: 0.03,
      maskBurnInterval: 0.5,
    },
    gadget: {
      name: '거리두기',
      type: 'shockwave',   // 주변의 적을 바깥으로 밀쳐냄 (피해 없음)
      instant: true,
      pushRadius: 160,
      pushDistance: 200,
      damage: 0,
    },
  },
  // 당황: 컨트롤러. '당'(투척 공격)으로 시작하고, 궁극기로 AI가 조종하는 '황'(3연사)을 불러 같이 싸움. 가젯으로 당/황이 서로 몸을 바꿈.
  // 플레이어(진짜 사람)가 죽으면 황이 살아 있어도 사망 판정 (황이 사라짐). 황이 쓰러지는 건 사망이 아님
  danghwang: {
    id: 'danghwang',
    name: '당황',
    moveSpeedTier: 'normal',
    maxHp: 4500, // 1레벨 기준 (당/황 공통) - 기존 5000에서 너프
    basic: {
      name: '당 투척',
      damage: 1280,        // 1레벨 기준 - 기존 1600에서 20% 감소
      speed: 480,
      radius: 12,
      lifetime: 0.875,     // 사거리 ≈ 420px
      visual: 'dangThrow', // 던지는 덩어리
      showAmmoGauge: true,
    },
    // '황'의 기본공격 (황이 플레이어/AI의 몸에 들어가 있을 때 사용)
    hwang: {
      name: '황 3연사',
      type: 'burstShot',   // 한 번 누르면 bulletCount발을 짧은 간격으로 연달아 발사 (조준 방향 고정)
      bulletCount: 3,
      interval: 0.09,
      damage: 288,         // 총알 1개당 (1레벨 기준) - 기존 480에서 40% 감소
      speed: 700,
      radius: 6,
      lifetime: 0.4286,    // 사거리 = speed * lifetime ≈ 300px
      visual: 'hwangBullet',
      showAmmoGauge: true,
    },
    ultimate: {
      name: '짝꿍 소환',
      type: 'summonPartner', // 즉시 발동: 이미 같이 싸우는 짝꿍이 없을 때만 사용 가능. 지금 내 몸이 당이면 황을, 황이면 당을 AI로 소환
    },
    // 하이퍼 차지: 이동속도 +10%, 공격력 +20%, 받는 피해 -5%. 당의 덩어리는 유도탄, 황의 총알은 탄속 +20% (AI 짝꿍에게도 적용)
    hyper: {
      name: '하이퍼 차지',
      duration: 10,
      chargeMultiplier: 0.45,
      speedMultiplier: 1.1,
      damageMultiplier: 1.2,
      damageTakenMultiplier: 0.95,
      dangHomingTurnRate: 2.5,          // 당 유도탄이 1초에 꺾을 수 있는 각도(라디안, 약 143도)
      hwangProjectileSpeedMultiplier: 1.2,
    },
    gadget: {
      name: '육체 교환',
      type: 'bodySwap',    // 즉시 발동: 당과 황의 위치/몸이 서로 바뀌어 이제 내가 반대쪽으로 플레이. 둘 다 있을 때만 사용 가능
      instant: true,
      healAmount: 1500,    // 사용하면 당과 황 모두 이만큼 회복
    },
  },
  maxim: {
    id: 'maxim',
    name: '맥심',
    moveSpeedTier: 'normal',
    maxHp: 4500, // 1레벨 기준
    ultimateChargePerHit: 42.5, // 궁극기 충전 속도 2.5배 (기본값 17 x 2.5). 폭탄 3개를 다 맞히면 기본공격 1번만큼 충전
    basic: {
      name: '삼각 폭탄 투척',
      type: 'lob',         // 포물선 투척: 사거리가 길고 벽/적에 막히지 않음. 착지하면 폭발 대신 지뢰 폭탄 3개가 정삼각형 꼭짓점 모양으로 깔림
      damage: 0,
      distance: 700,       // 최대 투척 거리(px) - 엑헤(546)/나이보다 길다
      minDistance: 0,
      flightTime: 2,       // 던진 뒤 착지까지 걸리는 시간(초) - 거리와 상관없이 항상 같음
      ammoRegenSeconds: 4, // 재장전 시간: 탄창 1개당 4초
      arcHeight: 160,      // 포물선 최고 높이(px) - 화면 연출용
      radius: 12,
      visual: 'maximBomb',
      explodeDamage: 0,    // 착지 자체는 피해 없음 (폭탄이 터질 때 피해)
      explodeRadius: 80,   // 폭탄 한 개의 폭발 반경 (착지 경고 원 / AI 회피 판정에도 쓰임)
      mine: {
        count: 3,          // 폭탄 개수 (정삼각형의 꼭짓점)
        triRadius: 42,     // 착지 지점에서 각 폭탄까지의 거리(px)
        fuse: 2.5,         // 착지해서 설치된 뒤 터질 때까지 걸리는 시간(초) (0.75 -> 2.5)
        damage: 1200,      // 폭탄 한 개의 폭발 피해 (1레벨 기준)
        radius: 24,        // 폭발 반경(px) - 기존 80에서 70% 감소
        triggerRadius: 22, // 적이 이 거리 안(몸 가장자리 기준)에 닿으면 즉시 폭발
      },
    },
    ultimate: {
      name: '추격 폭탄',
      type: 'summonBomb',  // 조준 불필요, 즉시 발동. 적을 자동으로 추격하는 폭탄을 설치
      hp: 4500,            // 폭탄의 체력 (적이 공격하면 터지지 않고 부서짐)
      damage: 2500,        // 적에게 닿아 터질 때의 피해 (1레벨 기준)
      explodeRadius: 100,  // 폭발 반경(px)
      moveSpeed: 210,      // 이동속도(px/초)
      chaseRange: 700,     // 이 거리 안의 적을 추격
      radius: 13,          // 몸통 크기(px) - 기존 20에서 약 35% 감소 (그리는 크기/피격 판정 모두 이 값을 씀)
      duration: 10,        // 폭탄이 남아있는 시간(초). 시간이 다 되면 터지지 않고 사라짐
      hitUltCharge: 30,    // 추격 폭탄이 적에게 맞으면 곧바로 채워지는 궁극기 게이지(%)
    },
    gadget: {
      name: '자폭 신호',
      type: 'maximBlast',  // 즉시 발동: delay초 동안 받는 피해 감소 -> 그 뒤 폭발해서 주변 적에게 피해 + 밀쳐냄
      instant: true,
      delay: 1,
      damageTakenMultiplier: 0.5, // 받는 피해 50% 감소
      damage: 1500,        // 폭발 피해 (1레벨 기준)
      pushRadius: 170,     // 폭발 반경(px)
      pushDistance: 200,   // 밀려나는 거리(px)
    },
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.18,   // 게이지 충전량 배율. 맥심은 궁극기 충전량(ultimateChargePerHit)이 기본의 2.5배라서, 다른 캐릭터와 같은 속도로 차도록 0.45 / 2.5 = 0.18 (거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.1,     // 이동속도 배율 (1.1 = 10% 증가)
      damageMultiplier: 1.1,    // 공격력 배율 (1.1 = 10% 강화)
      damageTakenMultiplier: 0.95, // 받는 피해 배율 (0.95 = 5% 감소)
      mineCount: 6,             // 발동 중 기본공격: 폭탄 3개 대신 6개가 정육각형 모양으로 설치됨
      mineRingRadius: 60,       // 정육각형의 중심에서 각 폭탄까지의 거리(px) (= 이웃한 폭탄 사이의 거리)
      ultimateBombCount: 3,     // 발동 중 궁극기: 추격 폭탄이 1개 대신 3개 나옴
    },
  },
  // 수: 쌍권총 딜러. 모든 연사는 왼손/오른손을 번갈아 가며 발사 (handOffset = 조준선에서 손까지의 옆 거리)
  su: {
    id: 'su',
    name: '수',
    moveSpeedTier: 'normal',
    maxHp: 5000, // 1레벨 기준
    ultimateChargePerHit: 4, // 6발을 다 맞히면 24% (약 25발 적중 시 궁극기 완충)
    basic: {
      name: '쌍권총 연사',
      type: 'burstShot',
      bulletCount: 6,
      interval: 0.12,      // 총알 사이 간격(초). 연사 조금 느리게 (0.09 -> 0.12)
      handOffset: 7,       // 양팔이 가운데로 모이게 (기존 13)
      convergeDist: 300,   // 양손 총알이 이 거리(px)에서 조준선 한가운데로 모이도록 살짝 안쪽으로 발사
      damage: 500,         // 총알 1개당 (1레벨 기준)
      speed: 448,          // 탄속 30% 감소 (640 -> 448)
      radius: 4,           // 총알 크기 축소 (기존 6)
      lifetime: 1.343,     // 사거리 ≈ 600px (탄속이 느려진 만큼 수명을 늘려 사거리는 그대로 유지)
      visual: 'rifleBullet',
      noOverlap: true,               // 연사가 끝나기 전에는 다음 연사를 시작할 수 없음
      noReloadWhileAttacking: true,  // 연사 중에는 재장전 정지
      showAmmoGauge: true,
    },
    ultimate: {
      name: '거대탄 난사',
      type: 'burst',
      bulletCount: 10,
      interval: 0.11,
      handOffset: 8,       // 양팔이 가운데로 모이게 (기존 16)
      convergeDist: 350,   // 양손 총알이 이 거리(px)에서 조준선 한가운데로 모이도록 살짝 안쪽으로 발사
      projectileName: '거대한 총알',
      damage: 750,         // 총알 1개당 (1레벨 기준)
      speed: 750,
      radius: 10,          // 총알 크기 축소 (기존 16)
      lifetime: 0.93,      // 사거리 ≈ 700px
      visual: 'suBigBullet', // 기본 모양은 기본공격과 같은 총알(rifleBullet). 스킨이 궁극기 총알만 따로 바꿀 수 있게 이름을 구분함
    },
    gadget: {
      name: '관통탄',
      type: 'burst',
      bulletCount: 1,
      interval: 0,
      pierceWalls: true,   // 벽을 관통
      damage: 1200,        // 1레벨 기준
      speed: 1000,
      radius: 8,
      lifetime: 0.85,      // 사거리 ≈ 850px
      visual: 'suPierceBullet', // 기본 모양은 기본공격과 같은 총알(rifleBullet). 스킨이 가젯 총알만 따로 바꿀 수 있게 이름을 구분함
    },
    // 하이퍼 차지: 기본공격을 적중시켜 게이지를 채우고, 가득 차면 발동한다. 발동 중 이동속도 +10%, 공격력 +25%, 받는 피해 -5%, 기본공격/궁극기 총알 크기 +10%, 탄속 +10% (사거리는 그대로)
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.1,     // 이동속도 배율 (1.1 = 10% 증가)
      damageMultiplier: 1.25,   // 공격력 배율 (1.25 = 25% 강화)
      damageTakenMultiplier: 0.95, // 받는 피해 배율 (0.95 = 5% 감소)
      projectileRadiusMultiplier: 1.1, // 발동 중 기본공격/궁극기 총알 크기 배율 (가젯 총알은 제외)
      projectileSpeedMultiplier: 1.1,  // 발동 중 기본공격/궁극기 탄속 배율 (사거리는 그대로 유지, 가젯 총알은 제외)
    },
  },
  // 지방이: 브롤스타즈의 볼트처럼 굴러다니며 몸으로 부딪혀 싸우는 탱커. 속도가 빠를수록 충돌 피해가 커짐
  jibangi: {
    id: 'jibangi',
    name: '지방이',
    moveSpeedTier: 'normal',
    maxHp: 8000, // 1레벨 기준 - 기존 10000에서 너프
    roll: JIBANGI_ROLL, // 패시브 '구르기': 가속 + 충돌 피해
    basic: {
      name: '열 배출',
      type: 'vent',          // 투사체 없음. 누르면 자기 주변에 열을 내뿜어 광역 피해를 주고, 잠깐 빨라짐 (탄창 1개 소모. 구르기 자체는 탄창을 쓰지 않음)
      damage: 1500,          // 주변 광역 피해 (1레벨 기준)
      blastRadius: 140,      // 광역 범위: 자신을 중심으로 한 반지름(px)
      maxAmmo: 2,            // 탄창 2개
      ammoRegenSeconds: 2.2, // 재장전 시간: 탄창 1개당 2.2초
      ventSeconds: 1.5,      // 쓴 뒤 빨라지는 시간(초)
      ventSpeedMult: 1.3,    // 효과 중 이동속도 배율
      ventRollBoost: 0.5,    // 쓰는 순간 구르기 속도(0~1)가 이만큼 올라감
      roll: JIBANGI_ROLL,    // 설명 문구 생성용
    },
    ultimate: {
      name: '오버드라이브',
      type: 'overdrive',     // 조준 불필요, 즉시 발동
      duration: 5,           // 지속 시간(초)
      damageTakenMultiplier: 0.7, // 받는 피해 30% 감소
      startRollRatio: 0.5,   // 쓰는 순간 구르기 속도가 최소 이만큼으로 올라감
    },
    gadget: {
      name: '오일 교환',
      type: 'shield',        // 조준 불필요, 즉시 발동해서 shieldHp만큼의 피해를 대신 흡수하는 보호막을 두름
      instant: true,
      shieldHp: 3000,
    },
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45,   // 게이지 충전량 배율. 발동 중에는 충전되지 않음
      speedMultiplier: 1.1,     // 이동속도 배율
      damageMultiplier: 1.25,   // 공격력 배율 (충돌 피해에도 적용)
      damageTakenMultiplier: 0.9, // 받는 피해 배율
    },
  },
  // 마정원: 탱커. 양손 주먹으로 한 번씩 때리는 근접 공격 + 앞으로 돌진해 적을 띄우는 가젯 + 느리게 점프해 광역 피해를 주는 궁극기
  majeongwon: {
    id: 'majeongwon',
    name: '마정원',
    moveSpeedTier: 'fast', // 이동속도: 빠름
    maxHp: 9500, // 1레벨 기준
    ultimateChargePerHit: 15, // 주먹 1번 적중당 궁극기 충전량(%). 한 번 공격(주먹 2번)을 다 맞히면 30%
    basic: {
      name: '양손 주먹',
      type: 'multiStab',     // 모카의 찌르기와 같은 방식: 한 번 누르면 stabCount번 연달아 판정 (왼주먹 -> 오른주먹)
      fist: true,            // 설명 문구에서 '주먹'으로 표시
      damage: 600,           // 주먹 1번당 피해 (1레벨 기준) -> 탄창 1개(= 공격 1번)로 2번 때려서 1200
      stabCount: 2,          // 양손 1번씩
      stabInterval: 0.257,   // 주먹 사이 간격(초) - 펀치 속도 30% 느리게 (기존 0.18초 -> 0.18 / 0.7)
      angleDegrees: 80,      // 부채꼴 각도
      range: MAJEONGWON_PUNCH_RANGE, // 사거리(px)
      hitAssist: true,
      hitPadding: 10,
      effectLife: 0.25,
      ammoRegenSeconds: AMMO_REGEN_SECONDS, // 재장전: 탄창 1개당 기본 시간
      noReloadWhileAttacking: true, // 주먹을 휘두르는 동안에는 재장전이 멈춤
      visual: 'stab',
    },
    ultimate: {
      name: '대지 도약',
      type: 'leap',          // 벽을 무시하고 점프, 착지 지점 주변 적에게 광역 피해
      damage: 1250,          // 착지 광역 피해 (1레벨 기준)
      distance: 420,         // 최대 점프 거리(px)
      minDistance: 0,
      duration: 1.3,         // 최대 거리로 뛸 때 공중에 떠 있는 시간(초). 다른 점프(모카 0.55초)보다 훨씬 느림
      landRadius: 85,        // 착지 광역 피해 반경(px) - 기존 170에서 50% 감소
      minDuration: 0.15,     // 아주 가까이 뛸 때도 점프 시간이 이 값(초)보다 짧아지지는 않음 (거리에 비례해서 줄어듦: 가까울수록 빨리 착지)
      hitUltCharge: 30,      // 착지로 적을 한 명이라도 맞히면 곧바로 채워지는 궁극기 게이지(%)
    },
    // 하이퍼 차지: 이동속도 +15%, 공격력 +10%, 받는 피해 -10%, 점프 속도 +20%, 착지 피해 범위 +20%, 궁극기 충전 +20%
    hyper: {
      name: '하이퍼 차지',
      duration: 10,
      chargeMultiplier: 0.45,
      speedMultiplier: 1.15,
      damageMultiplier: 1.1,
      damageTakenMultiplier: 0.9,
      ultimateLeapSpeedMultiplier: 1.2,
      ultimateLandRadiusMultiplier: 1.2,
      ultimateChargeMultiplier: 1.2,
    },
    gadget: {
      name: '돌진 띄우기',
      type: 'launchDash',    // 조준한 방향으로 기본공격 사거리만큼 돌진. 부딪힌 적은 공중에 띄워짐 (충돌 피해 + 착지 피해)
      // instant 없음: 가젯 버튼을 누르면 '장전'되고, 조준한 뒤 공격 입력으로 발사한다
      speed: MAJEONGWON_DASH_SPEED,
      duration: MAJEONGWON_PUNCH_RANGE / MAJEONGWON_DASH_SPEED, // 이동 거리 = speed x duration = 기본공격 사거리
      damage: 500,           // 부딪힌 적이 받는 충돌 피해 (1레벨 기준)
      landDamage: 500,       // 띄워졌던 적이 땅에 떨어질 때 받는 피해 (1레벨 기준)
      cooldownSec: 7,        // 가젯 재사용 대기시간(초)
      hitUltCharge: 20,      // 돌진이 적에게 적중하면 곧바로 채워지는 궁극기 게이지(%) (한 번 사용에 1번)
      launchDuration: 1.0,   // 적이 공중에 떠 있는 시간(초). 이 동안은 조작 불가 + 피격/총알 무시
    },
  },
  // 고민: 서포터. 독 투척(적: 즉시 피해 + 중독 / 아군: 통과하며 회복) / 벽을 넘는 광역 회복약 궁극기 / 아군 전체 회복 가젯
  gomin: {
    id: 'gomin',
    name: '고민',
    moveSpeedTier: 'fast', // 이동속도: 빠름
    maxHp: 5700, // 1레벨 기준 체력
    basic: {
      name: '독 발사',
      damage: 500,           // 맞는 즉시 피해 (1레벨 기준)
      tickDamage: 300,       // 중독 피해 1번 (1레벨 기준)
      toxicTicks: 3,         // 중독 피해 횟수
      toxicInterval: 0.5,    // 중독 피해 간격(초)
      allyHeal: 600,         // 아군에게 닿으면 회복 (1레벨 기준). 아군은 통과해서 지나감
      speed: 500,            // px/초
      radius: 14.4,          // 지기 기본공격 구체(12)보다 20% 큼
      lifetime: 1.4,         // 사거리 = 500 x 1.4 = 700px
      visual: 'toxicOrb',
      ammoRegenSeconds: 2.2, // 탄창 1개당 재장전 시간
    },
    ultimate: {
      name: '특효약 투척',
      type: 'healLob',       // 벽을 넘어 던지고, 착지하면 범위 안의 아군은 회복 / 적은 피해 + 감속
      damage: 1700,          // 적 피해 (1레벨 기준)
      allyHeal: 2500,        // 아군(자신 포함) 회복 (1레벨 기준)
      distance: 700,         // 최대 투척 거리(px)
      minDistance: 0,
      flightTime: 1.0,       // 착지까지 걸리는 시간(초)
      arcHeight: 130,
      radius: 14,            // 날아가는 약병 크기
      landRadius: 200,       // 효과 범위 반경(px)
      slowMult: 0.9,         // 적 이동속도 배율 (10% 감소)
      slowSec: 2,
      visual: 'healBomb',
    },
    // 하이퍼 차지: 이동속도 +15%, 공격력 +10%, 받는 피해 -10%, 재장전 1.5초, 독구슬 크기 +20%, 특효약 범위 +30% / 회복량 +50%
    hyper: {
      name: '하이퍼 차지',
      duration: 10,
      chargeMultiplier: 0.45,
      speedMultiplier: 1.15,
      damageMultiplier: 1.1,
      damageTakenMultiplier: 0.9,
      reloadSeconds: 1.5,
      basicRadiusMultiplier: 1.2,
      healLobRadiusMultiplier: 1.3,
      healLobHealMultiplier: 1.5,
    },
    gadget: {
      name: '응급 처방',
      type: 'allHeal',       // 즉시 발동: 거리와 상관없이 자신을 포함한 모든 아군 회복
      instant: true,
      ammoCost: 1,           // 탄창 1개 소모
      allyHeal: 1200,        // 1레벨 기준
    },
  },
  // 해물파전: 어쌔신. 발차기(근접) + 사거리 끝에서 날아가는 신발 / 연쇄 돌진 궁극기 / 회전 발차기(기절) 가젯
  haemulpajeon: {
    id: 'haemulpajeon',
    name: '해물파전',
    ultimateChargePerHit: 25, // 신발/발차기가 적중할 때마다 궁극기 25% 충전
    moveSpeedTier: 'normal', // 이동속도: 보통
    maxHp: 7000, // 1레벨 기준 체력
    basic: {
      name: '발차기',
      type: 'kickShoe',      // 발차기(근접 부채꼴)를 한 번 하고, 발차기 사거리 끝에서 신발이 발사됨
      noReloadWhileAttacking: true, // 신발/발차기 딜레이 동안 재장전 정지
      damage: 1700,          // 발차기 피해 (1레벨 기준) - 기존 2200 -> 2000 -> 1800 -> 1700 으로 너프
      range: 110,            // 발차기 사거리(px)
      angleDegrees: 75,      // 발차기 부채꼴 각도
      hitAssist: true,
      hitPadding: 8,
      effectLife: 0.25,
      ammoRegenSeconds: AMMO_REGEN_SECONDS,
      visual: 'kickFoot',
      // 신발: 발차기 사거리 끝(spawnOffset = 위 range 와 같게 유지)에서 같은 방향으로 날아감
      shoe: { name: '신발', damage: 500, speed: 560, radius: 11, lifetime: 0.45, spawnOffset: 110, visual: 'shoe' },
    },
    ultimate: {
      name: '연쇄 돌진',
      type: 'chainDash',     // 앞으로 돌진해 처음 닿은 대상에게 피해 -> 100px 안에 또 대상이 있으면 곧바로 그 대상에게 돌진 (최대 maxDashes번)
      damage: 1080,          // 돌진 1번이 닿을 때마다 주는 피해 (1레벨 기준) - 2000 -> 1800 -> 1080 (40% 감소)
      range: 300,            // 첫 돌진 최대 거리(px). 아무것도 안 닿으면 여기서 끝남
      speed: 1500,           // 첫 돌진 속도(px/초)
      chainSpeed: 2200,      // 연쇄 돌진 속도(px/초)
      chainRange: 100,       // 맞힌 자리에서 이 거리(px) 안에 아직 안 맞힌 적/설치물이 있으면 연쇄
      maxDashes: 4,          // 최대 돌진(적중) 횟수 (처음 돌진 포함)
      redashRange: 250,      // 연쇄 돌진이 끝난 직후, 끝난 자리에서 이 거리(px) 안에 적/설치물이 있으면 가장 가까운 대상에게 한 번 더 돌진 (궁극기 1번에 재돌진은 1번만)
    },
    hyper: {
      name: '하이퍼 차지',
      duration: 10,             // 지속 시간(초)
      chargeMultiplier: 0.45 * 17 / 25, // 하이퍼 충전 속도는 예전 그대로   // 게이지 충전량 배율 (0.45 = 궁극기 충전량의 45%, 거기에 전체 보너스 +15%가 곱해짐). 발동 중에는 충전되지 않음
      speedMultiplier: 1.25,    // 이동속도 배율 (1.25 = 25% 증가)
      damageMultiplier: 1.2,    // 공격력 배율 (1.2 = 20% 강화)
      damageTakenMultiplier: 0.9, // 받는 피해 배율 (0.9 = 10% 감소)
      ultimateStunSec: 1,       // 발동 중 궁극기(연쇄 돌진)로 맞힌 적을 기절시키는 시간(초)
      ultimateBreakWalls: true, // 발동 중 궁극기 돌진 중 벽에 부딪히면 벽을 부수고 멈추지 않고 계속 돌진
    },
    gadget: {
      name: '회전 발차기',
      type: 'spinStun',      // 조준 불필요, 즉시 주변 사방으로 발을 휘둘러 범위 안의 적을 기절시킴 (피해 없음)
      instant: true,
      cooldownSec: 18,
      stunRadius: 110,       // 기절 범위(반경, px)
      stunDuration: 0.5,     // 기절 시간(초)
    },
  },
};

// ===== 캐릭터 설명(캐릭터 선택 화면용) 자동 생성 =====
// 위 CHARACTERS 의 실제 수치에서 설명 문구를 만들어 클라이언트에 내려준다.
// 그래서 대미지/체력/시간 등을 바꾸면 캐릭터 선택 화면의 스펙도 자동으로 같이 바뀐다 (설명을 따로 고칠 필요 없음).
const fmtNum = (n) => Number(n).toLocaleString('en-US');
const fmtMult = (n) => String(Math.round(n * 100) / 100);
const rangeOf = (spec) => (spec.spray ? spec.range : spec.speed && spec.lifetime ? Math.round(spec.speed * spec.lifetime) : 0);

const gadgetRangeFor = (g) => (g.pushRadius || g.stunRadius || 150) * 0.9; // 밀치기 가젯을 AI가 쓸 거리
function describeBasic(b) {
  if (b.type === 'vent') {
    const r = b.roll;
    return { name: b.name, damage: b.damage, desc: `[탱커] 패시브 '구르기': 같은 방향으로 계속 달리면 점점 빨라져요 (${r.rampSeconds}초 만에 최고 이동속도 ${fmtMult(r.maxSpeedMult)}배). 멈추거나 방향을 크게 꺾거나 벽에 부딪히면 속도가 초기화돼요. 달리면서 몸으로 부딪히면 현재 속도에 따라 ${fmtNum(r.minDamage)}~${fmtNum(r.maxDamage)} 피해를 주고 (같은 적은 ${r.hitCooldownSec}초마다, 부딪히면 속도 ${Math.round(r.hitSpeedLoss * 100)}% 감소) 적을 밀쳐내요. 구르기는 탄창을 쓰지 않아요. 기본공격(열 배출)은 탄창 1개를 써서 자기 주변 반경 ${b.blastRadius}px의 적에게 광역 ${fmtNum(b.damage)} 피해를 주고, ${b.ventSeconds}초 동안 이동속도가 ${Math.round((b.ventSpeedMult - 1) * 100)}% 빨라져요. 탄창 ${b.maxAmmo}개, 재장전은 탄창 1개당 ${b.ammoRegenSeconds}초` };
  }
  if (b.spray) return { name: b.name, damage: b.damage, desc: `[컨트롤러] 세 갈래로 퍼지는 스프레이 구름을 뿌림 (사거리 약 ${rangeOf(b)}, ${b.spray.minDistance}px 안의 가까운 적에게는 피해 없음). 구름은 적을 관통하고 그 자리에 머물다 발사 ${b.lifetime}초 후 사라짐. 구름 안의 적은 ${b.spray.interval}초마다 ${fmtNum(b.damage)} 피해 (겹쳐도 동일, 한 번에 최대 ${b.spray.maxHits}회). 뿌린 구름이 모두 사라질 때까지는 다시 공격하거나 재장전할 수 없음, 재장전 ${b.ammoRegenSeconds}초` };
  const parts = [];
  let damage = null;
  const poolLabel = b.type === 'skullwater' ? '물웅덩이' : b.type === 'poopgas' ? '똥가루 구름' : b.type === 'eggthrow' ? '흰자' : '웅덩이';

  if (b.type === 'combo') {
    // 시스템: 탄창 3개가 각각 다른 공격 + 공격마다 이동 방향으로 돌진
    b.combo.forEach((c, i) => {
      const r = rangeOf(c);
      if (c.pierceTargets) parts.push(`${i + 1}번째 탄창: ${c.name} 1개를 발사해 지나가는 범위 안의 모든 적에게 광역 피해 (한 명당 ${fmtNum(c.damage)} 피해, 사거리 약 ${r})`);
      else if (c.pelletCount > 1) parts.push(`${i + 1}번째 탄창: ${c.name} ${c.pelletCount}개를 중심각 ${c.spreadDegrees}도 범위로 발사 (개당 ${fmtNum(c.damage)} 피해, 사거리 약 ${r})`);
      else parts.push(`${i + 1}번째 탄창: ${c.name} (${fmtNum(c.damage)} 피해, 사거리 약 ${r})`);
    });
    if (b.dash) parts.push(`공격할 때마다 투사체를 발사한 직후 이동 중인 방향으로 약 ${fmtNum(Math.round(b.dash.speed * b.dash.duration))}px 돌진 (가만히 서 있으면 돌진 없이 공격만 함)`);
    if (b.reloadAllAtOnce) parts.push(`탄창 ${MAX_AMMO}개를 모두 사용하면 ${b.ammoRegenSeconds}초 뒤에 한꺼번에 재장전`);
  } else if (b.type === 'charge') {
    // 똥파리: 탄창 없이 누르고 있는 동안 충전하는 공격
    parts.push(`탄창 없는 충전 공격: 누르고 있는 동안 최대 ${b.chargeTime}초까지 충전, 충전할수록 ${fmtNum(b.minDamage)}~${fmtNum(b.maxDamage)} 피해`);
    parts.push(`충전 중 이동속도 ${Math.round((1 - b.chargeSpeedMultiplier) * 100)}% 감소`);
    if (b.fireCooldown > 0) parts.push(`발사 후 ${b.fireCooldown}초 동안 다음 발사 불가`);
    const r = rangeOf(b);
    if (r) parts.push(`사거리 약 ${r}`);
  } else if (b.type === 'lob' && b.mine) {
    // 맥심: 착지 지점에 지뢰 폭탄 여러 개를 정삼각형으로 깔음
    damage = b.mine.damage;
    parts.push(`폭탄을 포물선으로 멀리 던져(벽을 넘어감) 착지 지점에 폭탄 ${b.mine.count}개를 정삼각형 꼭짓점 모양으로 설치, 던지는 거리는 조준으로 ${fmtNum(b.minDistance || 0)}~${fmtNum(b.distance)}px 조절 (거리와 상관없이 ${b.flightTime}초 뒤에 착지)`);
    parts.push(`폭탄은 ${b.mine.fuse}초 뒤 폭발해 반경 ${b.mine.radius} 안의 적에게 개당 ${fmtNum(b.mine.damage)} 피해, 적이 닿으면 즉시 폭발`);
  } else if (b.type === 'lob' && b.eggSplat) {
    // 엑헤: 포물선으로 던져 착지하면 깨지는 계란 (깨진 자리 직접 피해 + 흰자 웅덩이)
    damage = b.directDamage || b.poolFirstDamage;
    parts.push(`계란을 포물선으로 던져 땅에 떨어지면 깨짐 (벽을 넘어감), 던지는 거리는 조준으로 ${fmtNum(b.minDistance || 0)}~${fmtNum(b.distance)}px 조절 (거리와 상관없이 ${b.flightTime || 1}초 뒤에 착지)`);
    if (b.directDamage > 0) parts.push(`깨진 자리에 있던 적에게 ${fmtNum(b.directDamage)} 피해 + 흰자가 반경 ${b.poolRadius}로 퍼져 닿은 적에게 ${b.poolTickInterval}초마다 ${fmtNum(b.poolDamage)} 피해 (${b.poolLifetime}초 후 소멸)`);
    else parts.push(`깨진 자리에 흰자가 반경 ${b.poolRadius}로 퍼져, 닿은 적은 처음 ${fmtNum(b.poolFirstDamage || b.poolDamage)} 피해를 받고 이후 ${b.poolTickInterval}초마다 ${fmtNum(b.poolDamage)} 피해 (${b.poolLifetime}초 후 소멸)`);
  } else if (b.toxicTicks > 0) {
    // 고민: 독 발사
    damage = b.damage;
    parts.push(`[서포터] 커다란 독 덩어리를 발사 (사거리 ${Math.round(b.speed * b.lifetime)}). 맞은 적은 ${fmtNum(b.damage)} 피해 + 중독되어 ${b.toxicInterval}초마다 ${fmtNum(b.tickDamage)} 피해를 ${b.toxicTicks}번 더 받음. 아군은 통과하면서 ${fmtNum(b.allyHeal)} 회복`);
  } else if (b.type === 'lob') {
    // 나이: 포물선으로 던져 착지하면 폭발하는 실내화
    damage = b.explodeDamage;
    parts.push(`실내화를 포물선으로 던져 땅에 착지하면 폭발 (벽을 넘어감), 던지는 거리는 조준으로 ${fmtNum(b.minDistance || 0)}~${fmtNum(b.distance)}px 조절 (거리와 상관없이 ${b.flightTime || 1.25}초 뒤에 착지), 폭발 반경 ${b.explodeRadius} 안의 적에게 ${fmtNum(b.explodeDamage)} 피해${b.selfKnockback ? ' (폭발 범위 안에 자신이 있으면 피해 없이 날아감)' : ''}`);
  } else if (b.type === 'dash') {
    damage = b.damage;
    parts.push(`바라보는 방향으로 약 ${fmtNum(Math.round(dashDistance(b.speed, b.duration)))}px를 돌진, 적을 관통하며 지나간 모든 적에게 ${fmtNum(b.damage)} 피해`);
  } else if (b.type === 'terrainDash') {
    // 보들보들 민물고기: 서 있는 곳에 따라 돌진 또는 점프
    damage = b.damage;
    parts.push(`일반 땅에서는 바라보는 방향으로 약 ${fmtNum(Math.round(dashDistance(b.speed, b.duration)))}px를 돌진, 적을 관통하며 지나간 모든 적에게 ${fmtNum(b.damage)} 피해`);
    parts.push(`물이나 덤불 속에서 쓰면 돌진 대신 바라보는 방향으로 최대 ${fmtNum(b.jumpDistance)}px(돌진 거리와 같음)까지 조준한 거리만큼 점프해서, 착지한 곳 반경 ${fmtNum(b.jumpLandRadius)}px 안의 모든 적에게 ${fmtNum(b.damage)} 피해 (점프하는 동안은 피해를 받지 않음)`);
  } else if (b.type === 'stoneSplit' && b.split) {
    // 미지의 돌: 짧은 거리를 날아가다 사거리 끝에서 여러 조각으로 갈라지는 돌
    damage = b.damage;
    const sr = Math.round(b.split.speed * b.split.lifetime);
    parts.push(`돌을 던져 사거리 약 ${rangeOf(b)}까지 날아가며, 갈라지기 전에 적에게 맞으면 ${fmtNum(b.damage)} 피해`);
    parts.push(`사거리 끝에서 돌이 ${b.split.count}개의 조각으로 탄퍼짐 ${b.split.spreadDegrees}도로 퍼지며 약 ${sr}px를 더 날아가고, 조각에 맞으면 조각 1개당 ${fmtNum(b.split.damage)} 피해 (벽에 먼저 닿으면 갈라지지 않고 부서짐)`);
  } else if (b.type === 'burstShot') {
    parts.push(`${b.randomSpreadDegrees ? `조준 방향 기준 ${b.randomSpreadDegrees}도 안에서 조금씩 퍼지게 ` : ''}${b.handOffset ? '양손으로 번갈아 가며 ' : ''}총알 ${b.bulletCount}발을 연사 (발당 ${fmtNum(b.damage)} 피해, 사거리 약 ${rangeOf(b)})`);
  } else if (b.type === 'multiStab' && b.fist) {
    damage = b.damage;
    parts.push(`[탱커] 양손 주먹으로 한 번씩, 총 ${b.stabCount}번 때림 (주먹 한 번당 ${fmtNum(b.damage)} 피해, 전방 ${b.angleDegrees}도, 사거리 ${b.range}로 짧음). 탄창 1개로 최대 ${fmtNum(b.damage * b.stabCount)} 피해`);
  } else if (b.type === 'multiStab') {
    damage = b.damage;
    parts.push(`양손으로 ${b.stabCount}번 빠르게 찌름 (한 번당 ${fmtNum(b.damage)} 피해, 전방 ${b.angleDegrees}도, 사거리 ${b.range}로 짧음)`);
  } else if (b.type === 'kickShoe') {
    damage = b.damage;
    parts.push(`[어쌔신] 바라보는 방향 전방 ${b.angleDegrees}도 부채꼴(사거리 ${b.range})로 발차기를 한 번 해서 ${fmtNum(b.damage)} 피해. 발차기 사거리 끝에서 ${b.shoe.name}이 날아가 맞은 적에게 ${fmtNum(b.shoe.damage)} 피해 (신발 사거리 약 ${rangeOf(b.shoe)}, 발차기와 신발을 모두 맞으면 최대 ${fmtNum(b.damage + b.shoe.damage)} 피해)`);
  } else if (b.type === 'quake') {
    damage = b.damage;
    parts.push(`망치를 내려쳐 조준 방향 전방 ${b.angleDegrees}도 부채꼴(사거리 ${b.range})에 지진을 일으켜 ${fmtNum(b.damage)} 피해 + ${b.stunDuration}초 기절${b.windup ? ` (체력이 가득 차면 공격 후 ${b.windup}초 뒤에 발동, 체력이 적을수록 비례해서 더 빨리 발동(최소 ${b.windupMin || 0}초), 그동안 이동 불가 + 공격 방향 고정)` : ''}`);
  } else if (b.type === 'melee' && b.angleDegrees >= 360) {
    // 배추: 자신을 중심으로 원을 그리며 주변 전체에 광역 피해
    damage = b.damage;
    parts.push(`자신을 중심으로 반경 ${b.range}의 원을 그리며 범위 안의 모든 적에게 ${fmtNum(b.damage)} 피해 (광역 공격)`);
    if (b.shotInterval > 0) parts.push(`${b.shotInterval}초에 탄창 1개씩 소비하며 연사 (공격 버튼을 누르고 있으면 계속 공격)`);
  } else if (b.type === 'melee') {
    damage = b.damage;
    parts.push(`전방 ${b.angleDegrees}도 부채꼴 범위(사거리 ${b.range})를 휘둘러 ${fmtNum(b.damage)} 피해를 주고${b.knockback ? ` ${b.knockback}만큼 뒤로 밀쳐냄` : ' 범위 안의 모든 적을 맞힘 (광역 피해)'}`);
    if (b.allyHeal > 0) parts.push(`같은 범위 안의 아군(자신 제외)은 ${fmtNum(b.allyHeal)}씩 회복`);
    if (b.centerDamage > 0) parts.push(`양팔이 모이는 조준 방향 정면(약 ${b.centerAngleDegrees || 30}도)에서 맞은 적은 광역 피해 대신 ${fmtNum(b.centerDamage)} 피해`);
    if (b.delay > 0) parts.push(`공격 버튼을 누르고 ${b.delay}초 뒤에 발동 (기다리는 동안 이동 가능, 공격 방향은 누른 순간으로 고정)`);
  } else if (b.currentHpRatio > 0) {
    // 진우Park의 하트: 고정 피해가 아니라 대상의 현재 체력 비율로 피해를 줌
    parts.push(`하트를 발사해 적의 현재 체력의 ${Math.round(b.currentHpRatio * 100)}% 피해 (보호막이 있으면 보호막까지 합친 체력 기준)${b.executeBelowHp > 0 ? `, 맞은 적의 체력이 ${fmtNum(b.executeBelowHp)} 이하면 즉사` : ''}${b.minDamage > 0 ? `, 최소 ${fmtNum(b.minDamage)} 피해` : ''}`);
    const r = rangeOf(b);
    if (r) parts.push(`사거리 약 ${r}`);
  } else if (b.poolOnImpact) {
    // 해골물 / 똥가루 / 계란처럼 맞은 자리에 웅덩이를 남기는 공격
    if (b.pelletCount > 1) parts.push(`${b.pelletCount}발 동시 발사`);
    if (b.directDamage > 0) parts.push(`적 직접 적중 시 ${fmtNum(b.directDamage)} 피해`);
    const pool = [`닿은 적에게 ${b.poolTickInterval}초마다 ${fmtNum(b.poolDamage)} 피해`];
    if (b.poolHeal > 0) pool.push(`아군 ${b.poolTickInterval}초마다 ${fmtNum(b.poolHeal)} 회복`);
    pool.push(`${b.poolLifetime}초 후 소멸`);
    pool.push('적 터렛·닭도 피해');
    parts.push(`${poolLabel} 생성 (${pool.join(', ')})`);
    if (b.poolOnExpire) parts.push('최대 사거리에서도 깨짐');
    const r = rangeOf(b);
    if (r) parts.push(`사거리 약 ${r}`);
  } else if (b.wave && b.pelletCount > 1) {
    parts.push(`가시 ${b.pelletCount}개를 탄퍼짐 ${b.spreadDegrees}도로 발사 (${b.centerStraight ? `가운데 1개는 직선으로 곧게 날아가 ${fmtNum(b.damage)} 피해, 양옆 ${b.pelletCount - 1}개는 개당 ${fmtNum(b.sideDamage != null ? b.sideDamage : b.damage)} 피해` : `개당 ${fmtNum(b.damage)} 피해`}${b.closeRange ? `, 발사 지점에서 ${b.closeRange.distance}px 안에서 맞히면 피해 ${Math.round((1 - b.closeRange.damageMultiplier) * 100)}% 감소` : ''}), ${b.centerStraight ? '양옆 가시는' : '가시는 직선이 아니라'} 구불구불한 궤도를 그리며 느리게 날아감`);
    const r = rangeOf(b);
    if (r) parts.push(`사거리 약 ${r}`);
  } else if (b.pelletCount > 1) {
    parts.push(`${b.visual === 'rocket' ? '로켓' : '펠릿'} ${b.pelletCount}발 동시 발사 (발당 ${fmtNum(b.damage)} 피해, 탄퍼짐 ${b.spreadDegrees}도)`);
    const r = rangeOf(b);
    if (r) parts.push(`사거리 약 ${r}`);
  } else if (b.distanceScaling) {
    const r = rangeOf(b);
    parts.push(`멀리 날아갈수록 피해가 강해짐: 아주 가까이서 맞으면 ${fmtNum(b.minDamage)}, 사거리 끝에서 맞으면 ${fmtNum(b.maxDamage)} 피해`);
    if (r) parts.push(`사거리 약 ${r}`);
  } else {
    damage = b.damage;
    const r = rangeOf(b);
    if (r) parts.push(`사거리 약 ${r}`);
  }
  if (b.pierceWalls) parts.push('벽(장애물)을 그대로 통과');
  if (b.bounceWalls) parts.push(`벽(장애물)이나 맵 끝에 닿으면 튕겨 나옴${b.bounceRangeBonus ? `, 튕기면 사거리 ${Math.round(b.bounceRangeBonus * 100)}% 추가 증가` : ''}`);
  if (b.maxAmmo != null && b.maxAmmo !== MAX_AMMO && b.type !== 'combo') parts.push(`탄창 ${b.maxAmmo}개`);
  if (b.ammoRegenSecondsInTerrain) {
    parts.push(`재장전은 탄창 1개당 ${b.ammoRegenSeconds}초 (물이나 덤불 위에서는 ${b.ammoRegenSecondsInTerrain}초)`);
  } else if (b.ammoRegenSeconds && b.ammoRegenSeconds > AMMO_REGEN_SECONDS) {
    parts.push(`재장전 시간 ${Math.round((b.ammoRegenSeconds / AMMO_REGEN_SECONDS - 1) * 100)}% 증가`);
  } else if (b.ammoRegenSeconds && b.ammoRegenSeconds < 1) {
    parts.push(`재장전은 탄창 1개당 ${b.ammoRegenSeconds}초`);
  } else if (b.ammoRegenSeconds && b.ammoRegenSeconds < AMMO_REGEN_SECONDS) {
    parts.push(`재장전 속도 ${Math.round((AMMO_REGEN_SECONDS / b.ammoRegenSeconds - 1) * 100)}% 빠름`);
  }
  if (b.noReloadWhileAttacking) parts.push('공격하는 동안에는 재장전이 멈춤');
  if (b.orbit) parts.push(`${b.orbit.hitsToActivate > 0 ? `기본공격을 ${b.orbit.hitsToActivate}번 적중시키면 몸 주위에 원 ${b.orbit.count}개가 생겨서 계속 돌게 됨 (죽으면 사라지고 다시 ${b.orbit.hitsToActivate}번 맞혀야 함)` : `몸 주위에 원 ${b.orbit.count}개가 계속 돌고 있음`}. ${b.orbit.duration > 0 ? `원은 생긴 뒤 ${b.orbit.duration}초가 지나면 사라짐. ` : ''}원에 닿은 적은 ${fmtNum(b.orbit.damage)} 피해 (원에 닿는 순간 즉시 피해, 원마다 따로 적용). 원에 맞춰도 궁극기가 충전됨`);
  return { name: b.name, damage, desc: parts.join(', ') };
}

function describeUltimate(u) {
  if (u.type === 'overdrive') return { name: u.name, damage: null, desc: `조준 불필요, ${u.duration}초 동안 받는 피해가 ${Math.round((1 - u.damageTakenMultiplier) * 100)}% 줄고 가속이 더 빨라지며, 달리는 동안 구르기 속도가 높게 유지돼요` };
  let damage = null;
  let desc = '';
  if (u.type === 'ropeSmash') return { name: u.name, damage: u.damage, desc: `게이지 1번 충전에 ${u.uses}번 사용. 조준 방향으로 밧줄을 던져(사거리 ${Math.round(u.speed * u.lifetime)}) 걸린 곳으로 돌진, 도착 지점 ${u.blastRadius}px 안의 적에게 ${fmtNum(u.damage)} 피해 + ${u.stunDuration}초 기절 (빗나가도 1번 소모)` };
  if (u.type === 'station') return { name: u.name, damage: null, desc: `게이지 1번 충전에 ${u.uses}번 사용. 조준 발사: 그 위치에 역 설치 (최대 ${u.maxStations}개). 오토에임: ${u.startRange}px 안의 역으로 이동해 연결된 선로(역 간격 ${u.linkRange}px 이하)를 모두 지나감, 부딪힌 적에게 ${fmtNum(u.rideDamage)} 피해` };
  if (u.maskSeconds > 0) return { name: u.name, damage, desc: `조준한 방향으로 마스크를 발사 (사거리 약 ${rangeOf(u)}). 처음 맞은 적 1명은 ${u.maskSeconds}초 동안 마스크에 갇혀 공격/재장전/이동 불가 (스킬도 사용 불가). 갇힌 동안에는 어떤 피해도 받지 않음` };
  switch (u.type) {
    case 'projectile': {
      const r = rangeOf(u);
      if (u.launchDuration > 0) {
        desc = `조준한 방향으로 거대한 소용돌이를 발사${r ? ` (사거리 약 ${r})` : ''}${u.pierceWalls ? ', 벽을 통과함' : ''}. 맞은 적들(관통)은 ${u.launchDuration}초 동안 하늘로 떠올라 조작 불가가 되고, 땅에 떨어질 때 ${fmtNum(u.landDamage)} 피해`;
      } else if (u.explodeDamage > 0) {
        desc = `조준한 방향으로 ${u.projectileName || '폭발하는 투사체'} 발사${r ? ` (사거리 약 ${r})` : ''}. 적이나 벽에 닿거나 사거리 끝에서 폭발해 반경 ${u.explodeRadius} 안의 모든 적에게 ${fmtNum(u.explodeDamage)} 광역 피해`;
      } else if (u.pelletCount > 1) {
        desc = `조준한 방향으로 ${u.projectileName || '큰 총알'} ${u.pelletCount}발${u.projectileName ? ` 탄퍼짐 ${u.spreadDegrees}도로` : ''} 발사 (발당 ${fmtNum(u.damage)} 피해${r ? `, 사거리 약 ${r}` : ''})`;
      } else {
        damage = u.damage;
        desc = `조준한 방향으로 발사${r ? ` (사거리 약 ${r})` : ''}${u.pierceWalls ? ', 벽을 통과함' : ''}`;
      }
      break;
    }
    case 'lightning':
      damage = u.damage;
      desc = `주변 고정된 위치에 번개 ${u.strikeCount}회 낙하 (조준 불필요)`;
      break;
    case 'stealth':
      desc = `${u.duration}초 동안 적에게 보이지 않음`;
      break;
    case 'dash':
      desc = `바라보는 방향으로 약 ${fmtNum(Math.round(u.speed * u.duration))}px를 매우 빠르게 돌진, 적을 관통하며 지나간 모든 적에게 ${fmtNum(u.damage)} 피해${u.stunDuration ? ` + ${u.stunDuration}초 기절` : ''}${u.invincibleDuringDash ? '. 돌진하는 동안은 무적' : ''}`;
      break;
    case 'chainDash':
      desc = `조준한 방향으로 최대 약 ${fmtNum(u.range)}px를 빠르게 돌진해 처음 닿은 대상(적, 터렛·문·상자 같은 설치물 포함)에게 ${fmtNum(u.damage)} 피해. 맞힌 자리에서 ${u.chainRange}px 안에 아직 맞히지 않은 적이나 설치물이 있으면 곧바로 그 대상에게 돌진해서 또 ${fmtNum(u.damage)} 피해를 줌 (최대 ${u.maxDashes}번 돌진, 같은 대상은 한 번만 맞힘)${u.redashRange ? `. 연쇄가 끝난 직후 ${u.redashRange}px 안에 적이 있으면 가장 가까운 적에게 한 번 더 돌진해서 같은 방식으로 연쇄 (재돌진은 1번만)` : ''}`;
      break;
    case 'pushDash':
      damage = u.damage;
      desc = `조준한 방향으로 약 ${fmtNum(u.range)}px를 돌진 (벽에 닿으면 멈춤). 돌진하다 적에게 닿으면 ${fmtNum(u.damage)} 피해를 주고, 그 적은 돌진이 끝날 때까지 앞으로 밀려가며 ${u.tickInterval}초마다 ${fmtNum(u.tickDamage)} 피해를 받음. 밀려가는 동안은 아무것도 할 수 없고, 돌진 능력(꽈리·변기통 등)도 끊겨서 그대로 밀려남`;
      break;
    case 'totem':
      desc = `조준 불필요, 체력 ${fmtNum(u.hp)}의 토템을 설치 (토템 반경 ${u.auraRadius}px 안의 자신을 포함한 아군 공격력 +${Math.round(u.damageBonus * 100)}%, 내 토템은 1개만 유지)`;
      break;
    case 'turret':
      desc = `조준 불필요, 체력 ${fmtNum(u.hp)}의 자동 사격 터렛을 설치 (사거리 ${u.range}, ${u.fireInterval}초마다 ${fmtNum(u.damage)} 피해 저격탄 발사)`;
      break;
    case 'heal':
      desc = '조준 불필요, 즉시 체력을 가득 채움';
      break;
    case 'phase':
      desc = `조준 불필요, ${u.duration}초 동안 이동속도가 ${Math.round((u.speedMultiplier - 1) * 100)}% 빨라지고 벽을 뚫고 이동할 수 있음 (끝났을 때 벽 안이면 가까운 빈 자리로 밀려남)`;
      break;
    case 'grab':
      desc = `조준한 방향으로 손을 뻗어(사거리 ${fmtNum(u.range)}, 벽은 무시하고 지나감) 처음 닿은 적을 끌어옴. 적은 벽을 뚫고 끌려오다가 벽에 박을 때마다 ${fmtNum(u.wallSlamDamage)} 피해를 받고, 끌려온 뒤 양손으로 붙잡혀 찢기며 ${fmtNum(u.tearDamage)} 피해를 받음 (잡고 있는 동안 중간도 움직일 수 없음)`;
      break;
    case 'teamHeal':
      desc = `조준 불필요, 자신을 포함한 모든 아군의 체력을 즉시 ${fmtNum(u.healAmount)}씩 회복 (최대 체력까지)`;
      break;
    case 'timedBomb':
      desc = `조준 불필요, 자신의 위치에 설치. 반경 ${u.radius} 안의 적에게 ${u.tickInterval}초마다 ${fmtNum(u.tickDamage)} 피해 + 이동속도 ${Math.round((1 - u.slowMultiplier) * 100)}% 감소, ${u.fuseTime}초 뒤 ${fmtNum(u.explodeDamage)} 피해로 폭발`;
      break;
    case 'burst': {
      const r = rangeOf(u);
      desc = `조준한 방향으로 ${u.handOffset ? '양손으로 번갈아 ' : ''}${u.projectileName || '고추'} ${u.bulletCount}개를 연달아 발사 (개당 ${fmtNum(u.damage)} 피해${r ? `, 사거리 약 ${r}` : ''})`;
      break;
    }
    case 'leap':
      if (u.dropBomb) {
        desc = `조준한 방향으로 벽을 무시하고 천천히 점프, 거리는 조준으로 ${fmtNum(u.minDistance || 0)}~${fmtNum(u.distance)}px 조절 (공중에서는 피격 불가). 점프하기 전에 있던 자리에 폭탄을 남기고, ${u.dropBomb.fuseTime}초 뒤 반경 ${u.dropBomb.radius} 안의 적에게 ${fmtNum(u.dropBomb.explodeDamage)} 피해`;
        break;
      }
      damage = u.damage;
      desc = `조준한 방향으로 벽을 무시하고 ${u.duration >= 1 ? '느린 속도로 ' : ''}점프, 거리는 조준으로 ${fmtNum(u.minDistance || 0)}~${fmtNum(u.distance)}px 조절 (공중에서는 피격 불가), 착지 지점 반경 ${u.landRadius} 안의 적에게 ${fmtNum(u.damage)} 피해${u.knockback ? ` + ${fmtNum(u.knockback)}만큼 밀쳐냄` : ''}${u.stunDuration ? ` + ${u.stunDuration}초 기절` : ''}${u.reloadAmmo ? ` (사용하면 즉시 탄창 ${MAX_AMMO}개 재장전)` : ''}${u.hitUltCharge ? `. 적을 맞히면 궁극기 게이지가 즉시 ${u.hitUltCharge}% 충전됨` : ''}`;
      break;
    case 'blackhole':
      desc = `조준한 거리(${fmtNum(u.minDistance || 0)}~${fmtNum(u.distance)}px)로 거대한 중력 구체를 벽을 무시하고 던져 착지 지점에 반경 ${u.landRadius}의 블랙홀을 ${u.duration}초 동안 만듦. 블랙홀 범위에 들어간 적은 즉시 가운데로 빨려 들어가고, 블랙홀이 사라질 때까지 계속 가운데로 끌려가 이동할 수 없음. 범위 안의 모든 투사체는 중앙으로 모여 그곳의 적을 맞히면 바로 사라짐`;
      break;
    case 'quake':
      damage = u.damage;
      desc = `망치를 매우 강하게 내리쳐 조준 방향 전방 ${u.angleDegrees}도 부채꼴(사거리 ${u.range})의 적에게 ${fmtNum(u.damage)} 피해 + ${u.stunDuration}초 기절`;
      break;
    case 'summonBomb':
      desc = `조준 불필요, 체력 ${fmtNum(u.hp)}의 폭탄을 설치. ${u.duration}초 동안 적을 자동으로 추격하다가 적에게 닿으면 폭발해서 반경 ${u.explodeRadius} 안의 적에게 ${fmtNum(u.damage)} 피해 (적이 공격해 체력이 0이 되면 터지지 않고 부서짐)`;
      break;
    case 'summonChicken':
      desc = `조준 불필요, 체력 ${fmtNum(u.hp)}의 닭을 소환. ${u.duration}초 동안 적을 자동으로 추격하다가 사거리 안에 들어오면 적에게 돌격해서 ${fmtNum(u.damage)} 피해 (${u.attackInterval}초마다 돌격 가능)`;
      break;
    case 'healLob':
      damage = u.damage;
      desc = `조준한 거리(최대 ${fmtNum(u.distance)}px)로 특효약을 던짐 (벽을 넘음, ${u.flightTime}초 뒤 착지). 반경 ${u.landRadius} 안의 아군(자신 포함)은 ${fmtNum(u.allyHeal)} 회복, 적은 ${fmtNum(u.damage)} 피해 + ${u.slowSec}초 동안 이동속도 ${Math.round((1 - u.slowMult) * 100)}% 감소`;
      break;
    case 'fireLob':
      desc = `조준한 거리(${fmtNum(u.minDistance || 0)}~${fmtNum(u.distance)}px)로 불덩이를 포물선으로 던져(벽을 넘음, ${u.flightTime}초 뒤 착지) 착지 지점에 반경 ${u.poolRadius}의 불길을 ${u.poolLifetime}초 동안 만듦. 불길 안의 적은 이동속도 ${Math.round((1 - u.slowMultiplier) * 100)}% 감소 + 1초당 ${fmtNum(Math.round(u.poolDamage / u.poolTickInterval))} 피해`;
      break;
    case 'bounceDash':
      desc = `조준한 방향으로 ${fmtNum(u.distance)}px를 돌진. 벽이나 맵 끝에 부딪히면 방향을 꺾어 튕겨 나감. 부딪힌 적에게 ${fmtNum(u.damage)} 피해. 하이퍼 차지 중에는 지나간 길에 화염이 남아 닿은 적에게 0.2초마다 ${fmtNum(u.poolDamage)} 피해`;
      break;
    case 'teleportLob':
      desc = `조준한 거리(${fmtNum(u.minDistance || 0)}~${fmtNum(u.distance)}px)로 배추를 포물선으로 던져(벽을 넘음) ${u.flightTime}초 뒤 착지하면, 배추가 떨어진 그 위치로 순간이동 (배추가 느리게 날아가므로 상대가 눈치챌 수 있음)`;
      break;
    case 'randomUlt':
      desc = `궁극기가 다 충전되면 ${u.options.length}개 중 하나가 무작위로 정해지고, 어떤 궁극기인지 궁극기 버튼 밑에 표시됨. ` + u.options.map((o) => `[${o.name}] ${describeUltimate(o).desc}`).join(' / ');
      break;
    default:
      if (u.damage) damage = u.damage;
  }
  if (u.maxCharges > 1) desc += `. 궁극기를 쓰기 전에도 충전이 멈추지 않고 최대 ${u.maxCharges}개까지 모아둘 수 있음`;
  if (u.passiveCharge > 0) desc += `. 가만히 있어도 1초에 궁극기 게이지가 ${u.passiveCharge}%씩 자동으로 충전됨`;
  return { name: u.name, damage, desc };
}

function describeGadget(g) {
  let desc = '';
  switch (g.type) {
    case 'stationRecycle':
      desc = `주변(${g.range}px)에 있는 내 역 1개를 삭제하고 궁극기 게이지를 ${g.chargeAmount}% 채움`;
      break;
    case 'allHeal':
      desc = `조준 불필요, 자신을 포함한 모든 아군의 체력을 각각 ${fmtNum(g.allyHeal)} 회복`;
      break;
    case 'burst': {
      if (g.bulletCount === 1) {
        const r = rangeOf(g);
        if (g.pierceWalls) {
          desc = `조준한 방향으로 벽을 관통하는 총알 1발을 발사${r ? ` (사거리 약 ${r})` : ''}, ${fmtNum(g.damage)} 피해`;
        } else if (g.knockback) {
          desc = `조준한 방향으로 큼직한 감자칩 1개를 던져 ${fmtNum(g.damage)} 피해를 주고, 맞은 적을 ${fmtNum(g.knockback)}px 뒤로 밀쳐냄${r ? ` (사거리 약 ${r})` : ''}`;
        } else {
          desc = `조준한 방향으로 탄속이 매우 빠른 총알 1발을 발사${r ? ` (사거리 약 ${r})` : ''}, ${fmtNum(g.damage)} 피해`;
        }
      } else {
        desc = `조준한 방향으로 총알 ${g.bulletCount}발을 빠르게 연달아 발사, 발당 ${fmtNum(g.damage)} 피해`;
      }
      break;
    }
    case 'reloadAmmo':
      desc = '즉시 탄창을 가득 채움';
      break;
    case 'samjang': {
      const dist = Math.round((g.speed || 0) * (g.duration || 0));
      desc = `조준한 방향으로 몸이 쌈장(스킨을 장착하면 먹구름, 루돌프 스킨은 산타 썰매)으로 변해 ${g.duration}초 동안 약 ${dist}px 이동, 변해 있는 동안 어떤 피해도 받지 않고 벽을 통과함 (맵 끝은 넘지 못함)`;
      break;
    }
    case 'leap': {
      desc = `조준한 거리(최대 약 ${g.distance}px)만큼 벽을 넘어 점프, 점프하는 동안은 피해를 받지 않음. 착지 지점에 정확히 있던 적은 ${fmtNum(g.directDamage)} 피해, 착지 지점 근처 범위의 적은 ${fmtNum(g.damage)} 피해를 받고 ${g.knockback}px 밀려남`;
      break;
    }
    case 'windShot': {
      const r = rangeOf(g);
      desc = `조준한 방향으로 작은 바람을 발사${r ? ` (사거리 약 ${r})` : ''}, 맞은 적의 보호막을 피해 없이 즉시 파괴`;
      break;
    }
    case 'shield':
      desc = `${fmtNum(g.shieldHp)} 피해를 막아주는 보호막을 두름 (다 막으면 사라짐)`;
      break;
    case 'reflect':
      desc = `${g.duration}초 동안 반사 방어막을 둘러 자신에게 날아오는 모든 투사체를 원래 쏜 사람 쪽으로 튕겨냄`;
      break;
    case 'invincible':
      desc = `${g.duration}초 동안 모든 피해를 받지 않음`;
      break;
    case 'speedBoost':
      desc = `${g.duration}초 동안 이동속도 ${fmtMult(g.speedMultiplier)}배`;
      break;
    case 'guardBoost':
      desc = `조준 불필요, ${g.duration}초 동안 이동속도 ${Math.round((g.speedMultiplier - 1) * 100)}% 증가 + 받는 피해 ${Math.round((1 - g.damageTakenMultiplier) * 100)}% 감소 (보호막)`;
      break;
    case 'teamSpeedBoost':
      desc = `조준 불필요, 뿔피리를 불어 ${g.duration}초 동안 자신을 포함한 모든 아군의 이동속도가 ${Math.round((g.speedMultiplier - 1) * 100)}% 빨라짐`;
      break;
    case 'spinStun':
      desc = `조준 불필요, 주변 사방으로 발을 휘둘러 반경 ${g.stunRadius}px 안의 모든 적을 ${g.stunDuration}초 동안 기절시킴 (피해는 없음)`;
      break;
    case 'launchDash':
      desc = `조준한 방향으로 기본공격 사거리만큼(약 ${fmtNum(Math.round(g.speed * g.duration))}px) 순식간에 돌진. 돌진하다 부딪힌 적은 ${fmtNum(g.damage)} 피해를 받고 ${g.launchDuration}초 동안 공중에 떠올랐다가(조작 불가, 피격 불가) 땅에 떨어질 때 ${fmtNum(g.landDamage)} 피해를 받음${g.hitUltCharge ? `. 적에게 적중하면 궁극기 게이지가 즉시 ${g.hitUltCharge}% 충전됨` : ''}`;
      break;
    case 'sprint':
      desc = `조준한 방향으로 ${fmtNum(Math.round(g.speed * g.duration))}px를 순식간에 돌진, 피해나 기절을 주지 않는 도주용 (적을 통과함)`;
      break;
    case 'stealth':
      desc = `조준 불필요, ${g.duration}초 동안 적에게 보이지 않는 은신 상태가 됨${g.stealthStrikeHpPercent ? `. 은신 중 첫 기본공격은 맞힌 적의 현재 체력의 ${Math.round(g.stealthStrikeHpPercent * 100)}%만큼 추가 피해를 줌 (은신이 끝나면 사라짐)` : ''}`;
      break;
    case 'totemTeleport':
      desc = '즉시 내 토템의 위치로 순간이동 (설치된 토템이 없으면 사용할 수 없음)';
      break;
    case 'teleport':
      desc = `조준한 방향으로 ${fmtNum(g.distance)}px를 즉시 순간이동 (벽을 넘어갈 수 있고, 도착 지점이 벽 안이면 가까운 빈 자리로 이동)`;
      break;
    case 'rageBoost':
      desc = `조준 불필요, ${g.duration}초 동안 이동속도가 ${Math.round((g.speedMultiplier - 1) * 100)}% 빨라지고 재장전 속도가 ${Math.round((g.reloadMultiplier - 1) * 100)}% 빨라짐. 사용하는 동안 몸 주변에 붉은 기운이 나옴`;
      break;
    case 'reloadBoost':
      desc = `${g.duration}초 동안 재장전 속도 ${Math.round((g.speedMultiplier - 1) * 100)}% 빨라짐`;
      break;
    case 'heal':
      desc = `체력을 즉시 ${fmtNum(g.healAmount)} 회복 (최대 체력까지)`;
      break;
    case 'grapple':
      desc = `조준한 방향으로 밧줄을 발사 (사거리 ${fmtNum(Math.round(g.speed * g.lifetime))}), 벽에 맞으면 그 벽 바로 앞까지, 적에게 맞으면 그 적 바로 앞까지 순식간에 돌진 (빗나가도 쿨다운 소모)`;
      break;
    case 'ultCharge':
      desc = `${g.duration}초에 걸쳐 궁극기 게이지를 ${g.amount}%만큼 천천히 채움`;
      break;
    case 'powerCharge':
      desc = `${g.chargeTime}초 동안 이동/공격 불가 상태가 되지만, 이후 ${g.boostDuration}초 동안 공격력 ${fmtMult(g.damageMultiplier)}배`;
      break;
    case 'maximBlast':
      desc = `즉시 발동, ${g.delay}초 동안 받는 피해 ${Math.round((1 - g.damageTakenMultiplier) * 100)}% 감소. ${g.delay}초가 지나면 폭발해서 반경 ${g.pushRadius} 안의 적에게 ${fmtNum(g.damage)} 피해를 주고 ${g.pushDistance}px 밀쳐냄`;
      break;
    case 'shieldPush':
      desc = `${fmtNum(g.shieldHp)} 피해를 막아주는 보호막을 두르고, 반경 ${g.pushRadius} 안의 적을 ${g.pushDistance}px 밀쳐냄 (피해는 주지 않음)`;
      break;
    case 'shockwave':
      desc = `주변에 충격파를 일으켜 반경 ${g.pushRadius} 안의 적을 ${g.pushDistance}px 밀쳐냄${g.damage > 0 ? ` + ${fmtNum(g.damage)} 피해` : ' (피해는 주지 않음)'}`;
      break;
    case 'rocketBlast': {
      const r = rangeOf(g);
      desc = `조준한 방향으로 로켓을 발사${r ? ` (사거리 약 ${r})` : ''}. 적이나 벽에 닿으면 폭발해서 반경 ${g.explodeRadius} 안의 적에게 ${fmtNum(g.explodeDamage)} 피해`;
      break;
    }
    case 'healCharge':
      desc = `조준 불필요, 사용하면 이후 기본공격 ${g.charges}번 동안 공격할 때마다 원 안에 있는 아군(자신 제외)의 체력을 각각 ${fmtNum(g.healAmount)}씩 회복`;
      break;
    case 'poopBomb': {
      const r = rangeOf(g);
      desc = `조준한 방향으로 폭발하는 똥을 발사${r ? ` (사거리 약 ${r})` : ''}. 적이나 벽에 닿으면 폭발해서 반경 ${g.explodeRadius} 안의 적에게 ${fmtNum(g.explodeDamage)} 피해`;
      break;
    }
    default:
      break;
  }
  const ammoNote = g.ammoCost > 0 ? ` (사용할 때 탄창 ${g.ammoCost}개 소모)` : '';
  return { name: g.name, desc: desc ? `${desc}${ammoNote} (${g.cooldownSec > 0 ? g.cooldownSec : GADGET_COOLDOWN_SEC}초마다 사용 가능)` : '' };
}

// ===== 캐릭터 강화(레벨) 시스템 =====
// 코인으로 캐릭터마다 1레벨 -> 11레벨까지 강화한다. 레벨은 캐릭터별로 따로 저장된다. (1레벨 = 기존 스펙 그대로)
// hp: 체력 배율 / atk: 공격력 배율 (기본공격·궁극기·가젯·물웅덩이·폭탄 등 모든 대미지에 적용) / cost: 이 레벨로 올리는 데 드는 코인
// 밸런스 기준: 11레벨 = 체력 +35%, 공격력 +30%. (1레벨 상대로 맞붙으면 약 1.75배 유리 -> 실력으로 뒤집을 수 있는 수준)
// 레벨 1->11 강화 총비용은 2,720코인 (1:1 승리 보상 45코인 기준 약 60승). 수치를 바꾸고 싶으면 이 표만 고치면 된다.
const MAX_CHARACTER_LEVEL = 13;
// 12레벨: 기어 장착 칸 +1 / 13레벨: 스타파워(캐릭터 전용 슈퍼파워) 구매 가능. 12~13레벨은 능력치 배율은 11레벨과 같고, 위 해금 효과만 추가된다.
const GEAR_EXTRA_SLOT_LEVEL = 12;
const STAR_POWER_REQUIRED_LEVEL = 13;
const STAR_POWER_PRICE = 2000; // 스타파워 1개 가격 (코인)
// 하이퍼 차지(추가 스킬): 최고 레벨을 찍은 캐릭터가 코인으로 획득. hyper 스펙이 있는 캐릭터에만 존재한다. (현재는 미남, 지기, 슈, 변기통, 시스템, 엑헤, 모카, 원효대사, 보배, 성스럽다, 여똥이, 진정, 배추, 업할, 진우Park, 똥파리, 중간, 수 등)
const HYPER_PRICE = 1000;
const HYPER_REQUIRED_LEVEL = 11; // 하이퍼 차지는 기존처럼 11레벨 달성 시 구매 가능 (최대 레벨이 13이 되어도 그대로)
const LEVEL_TABLE = [
  null, // 0번 칸은 사용하지 않음 (레벨은 1부터)
  { hp: 1.000, atk: 1.00, cost: 0 },
  { hp: 1.035, atk: 1.03, cost: 40 },
  { hp: 1.070, atk: 1.06, cost: 60 },
  { hp: 1.105, atk: 1.09, cost: 90 },
  { hp: 1.140, atk: 1.12, cost: 130 },
  { hp: 1.175, atk: 1.15, cost: 180 },
  { hp: 1.210, atk: 1.18, cost: 240 },
  { hp: 1.245, atk: 1.21, cost: 320 },
  { hp: 1.280, atk: 1.24, cost: 420 },
  { hp: 1.315, atk: 1.27, cost: 540 },
  { hp: 1.350, atk: 1.30, cost: 700 },
  { hp: 1.350, atk: 1.30, cost: 900 },   // 12레벨: 능력치는 11레벨과 같음, 기어 칸 +1
  { hp: 1.350, atk: 1.30, cost: 1200 },  // 13레벨: 능력치는 11레벨과 같음, 스타파워 구매 가능
];
const LEVEL_TABLE_PUBLIC = LEVEL_TABLE.slice(1).map((t, i) => ({ level: i + 1, hp: t.hp, atk: t.atk, cost: t.cost }));
const DAMAGE_KEYS = new Set(['damage', 'sideDamage', 'minDamage', 'maxDamage', 'directDamage', 'poolDamage', 'poolFirstDamage', 'tickDamage', 'explodeDamage', 'landDamage', 'allyHeal', 'centerDamage', 'wallSlamDamage', 'tearDamage', 'rideDamage', 'railFireDamage', 'comboBonus']); // 공격력 배율을 적용할 수치 이름 (allyHeal: 진정의 기본공격 아군 회복량)
function clampLevel(v) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, MAX_CHARACTER_LEVEL);
}
function levelOf(u, charId) { return clampLevel(u && u.levels && u.levels[charId]); }
function roundTo(v, unit) { return Math.round(v / unit) * unit; }
function scaleDamageDeep(value, mult) {
  if (Array.isArray(value)) return value.map((v) => scaleDamageDeep(v, mult));
  if (value && typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value)) {
      const v = value[k];
      out[k] = DAMAGE_KEYS.has(k) && typeof v === 'number' ? roundTo(v * mult, 5) : scaleDamageDeep(v, mult);
    }
    return out;
  }
  return value;
}
// 레벨이 적용된 캐릭터 스펙: 체력과 모든 대미지 수치를 배율만큼 키운 복사본 (1레벨은 원본 그대로). 서버가 직접 계산하므로 클라이언트는 조작할 수 없다.
// 소환물(터렛/닭)의 체력과 보호막 수치는 그대로 두고, 소환물이 주는 대미지만 공격력 배율을 받는다.
const leveledCharacterCache = new Map();
function getLeveledCharacter(id, level) {
  const base = CHARACTERS[id] || CHARACTERS[DEFAULT_CHARACTER_ID];
  const lv = clampLevel(level);
  if (lv === 1) return base;
  const cacheKey = `${base.id}:${lv}`;
  let c = leveledCharacterCache.get(cacheKey);
  if (!c) {
    const t = LEVEL_TABLE[lv];
    c = {
      ...base,
      maxHp: roundTo(base.maxHp * t.hp, 10),
      basic: scaleDamageDeep(base.basic, t.atk),
      ultimate: scaleDamageDeep(base.ultimate, t.atk),
      gadget: base.gadget ? scaleDamageDeep(base.gadget, t.atk) : base.gadget,
    };
    if (base.hwang) c.hwang = scaleDamageDeep(base.hwang, t.atk);
    leveledCharacterCache.set(cacheKey, c);
  }
  return c;
}

function describeHyper(hy) {
  const pct = (m) => Math.round(Math.abs(m - 1) * 100);
  const parts = [];
  const effCharge = (hy.chargeMultiplier != null ? hy.chargeMultiplier : 1) * HYPER_CHARGE_BONUS;
  const buffs = hy.speedMultiplier && hy.speedMultiplier !== 1 ? [`이동속도 ${pct(hy.speedMultiplier)}% 증가`] : [];
  if (hy.damageMultiplier && hy.damageMultiplier !== 1) buffs.push(`공격력 ${pct(hy.damageMultiplier)}% 강화`); // 1이면 공격력 배율 없음 (진우Park: 아래 기본공격 비율 문구로 대신 설명)
  if (hy.damageTakenMultiplier && hy.damageTakenMultiplier !== 1) buffs.push(`받는 피해 ${pct(hy.damageTakenMultiplier)}% 감소`);
  parts.push(`기본공격을 적중시켜 게이지를 채우고(궁극기보다 충전량 ${pct(effCharge)}% ${effCharge < 1 ? '감소' : '증가'}) 발동하면 ${hy.duration}초 동안 ${buffs.join(', ')}`);
  parts.push('발동 중에는 하이퍼 차지 게이지가 충전되지 않음');
  if (hy.ultimateAllOptions) parts.push('발동 중 궁극기를 쓰면 4종이 한꺼번에 발사됨 (문 불덩이는 제자리에 투척)');
  if (hy.ultimateBombDamageMultiplier) parts.push(`발동 중 궁극기 폭발 피해 ${pct(hy.ultimateBombDamageMultiplier)}% 증가`);
  if (hy.dangHomingTurnRate) parts.push('발동 중 당의 덩어리는 적 쪽으로 조금씩 방향을 트는 유도탄이 되고, 황의 총알 탄속은 20% 증가 (AI 짝꿍에게도 적용)');
  if (hy.ultimateLeapSpeedMultiplier) parts.push(`발동 중 궁극기 점프 속도 ${pct(hy.ultimateLeapSpeedMultiplier)}% 증가`);
  if (hy.maskBurnRatio) parts.push('발동 중 기본공격 범위 20% 증가, 마스크에 갇힌 적은 0.5초마다 최대 체력의 3% 피해');
  if (hy.healLobRadiusMultiplier) parts.push(`발동 중 재장전 ${hy.reloadSeconds}초, 독구슬 크기 ${pct(hy.basicRadiusMultiplier)}% 증가, 특효약 범위 ${pct(hy.healLobRadiusMultiplier)}% · 회복량 ${pct(hy.healLobHealMultiplier)}% 증가`);
  if (hy.basicSplitCount) parts.push(`발동 중 기본공격 돌이 ${hy.basicSplitCount}갈래로 나뉨`);
  if (hy.ultimateDashSpeedMultiplier) parts.push(`발동 중 궁극기 돌진 속도 ${pct(hy.ultimateDashSpeedMultiplier)}% 증가 (최대 700px)`);
  if (hy.orbitCountMultiplier) parts.push(`발동 중 주변을 도는 원의 개수가 ${hy.orbitCountMultiplier}배가 되고, 원에 같은 적이 맞는 간격도 그만큼 짧아져 ${hy.orbitCountMultiplier}배 더 자주 맞음`);
  if (hy.ultimateBoomerang) parts.push('발동 중 궁극기를 쓰면 앞으로 날아갔다가 다시 돌아오며, 갈 때와 올 때 모두 적을 맞힘');
  if (hy.ultimateDashReturn) parts.push('발동 중 궁극기를 쓰면 돌진했다가 출발한 자리로 다시 돌아오며, 갈 때와 올 때 모두 피해와 기절을 줌');
  if (hy.ultimateRadiusMultiplier) parts.push(`발동 중 궁극기의 공격 범위 ${pct(hy.ultimateRadiusMultiplier)}% 증가`);
  if (hy.ultimateLandStun) parts.push(`발동 중 궁극기로 띄운 적이 땅에 떨어지면 ${hy.ultimateLandStun}초 동안 기절`);
  if (hy.ultimateAllyInvincibleSec) parts.push(`발동 중 궁극기를 쓰면 자신을 포함한 모든 아군이 ${hy.ultimateAllyInvincibleSec}초 동안 어떤 피해도 받지 않는 무적 상태가 됨`);
  if (hy.ultimateStrikeCount) parts.push(`발동 중 궁극기를 쓰면 번개가 ${hy.ultimateStrikeCount}개 떨어짐`);
  if (hy.ultimateProjectileSpeedMultiplier) parts.push(`발동 중 궁극기로 던지는 배추가 ${pct(hy.ultimateProjectileSpeedMultiplier)}% 더 빠른 속도로 날아감`);
  if (hy.ultimateChargeMultiplier) parts.push(`발동 중 궁극기 충전량 ${pct(hy.ultimateChargeMultiplier)}% 증가`);
  if (hy.basicCurrentHpRatio) parts.push(`발동 중 기본공격(하트)이 적의 현재 체력(보호막 포함)의 ${Math.round(hy.basicCurrentHpRatio * 100)}%만큼 피해를 줌`);
  if (hy.basicChargeRateMultiplier) parts.push(`발동 중 기본공격 충전 속도 ${pct(hy.basicChargeRateMultiplier)}% 증가`);
  if (hy.chargingDamageTakenMultiplier) parts.push(`발동 중 기본공격을 충전하는 동안 받는 피해 ${100 - Math.round(hy.chargingDamageTakenMultiplier * 100)}% 추가 감소`);
  if (hy.ultimateStunSec) parts.push(`발동 중 궁극기(연쇄 돌진)로 맞힌 적은 ${hy.ultimateStunSec}초 동안 기절`);
  if (hy.ultimateBreakWalls) parts.push('발동 중 궁극기 돌진 중 벽에 부딪히면 벽을 부수고 멈추지 않고 계속 돌진');
  if (hy.basicFlightTime) parts.push(`발동 중 기본공격(실내화)이 던진 뒤 ${hy.basicFlightTime}초 만에 바로 터짐`);
  if (hy.ultimateSlowMultiplier) parts.push(`발동 중 궁극기 착지 지점에서 ${hy.ultimateSlowRadius}px 안의 적은 ${hy.ultimateSlowSec}초 동안 이동속도가 ${100 - Math.round(hy.ultimateSlowMultiplier * 100)}% 느려짐`);
  if (hy.ultimateLandRadiusMultiplier) parts.push(`발동 중 궁극기 착지 피해 범위 ${pct(hy.ultimateLandRadiusMultiplier)}% 증가`);
  if (hy.blackholeRadiusMultiplier) parts.push(`발동 중 궁극기(중력 덩어리) 블랙홀 범위 ${pct(hy.blackholeRadiusMultiplier)}% 증가`);
  if (hy.blackholeSlowMultiplier) parts.push(`발동 중 만든 블랙홀 주변(블랙홀 반경의 ${hy.blackholeSlowRadiusMultiplier || 1.5}배 안)의 적은 이동속도가 ${100 - Math.round(hy.blackholeSlowMultiplier * 100)}% 느려짐`);
  if (hy.ultimateDistanceMultiplier) parts.push(`발동 중 궁극기 점프 거리 ${pct(hy.ultimateDistanceMultiplier)}% 증가`);
  if (hy.dashDistanceMultiplier) parts.push(`발동 중 기본공격(돌진) 거리 ${pct(hy.dashDistanceMultiplier)}% 증가`);
  if (hy.basicCenterAngleMultiplier) parts.push(`발동 중 기본공격 크리티컬(정면 큰 피해) 범위 ${pct(hy.basicCenterAngleMultiplier)}% 증가`);
  if (hy.turretBulletSpeedMultiplier) parts.push(`발동 중 저격 터렛 탄속 ${pct(hy.turretBulletSpeedMultiplier)}% 증가`);
  if (hy.basicRangeMultiplier) parts.push(`발동 중 기본공격 사거리 ${pct(hy.basicRangeMultiplier)}% 증가`);
  if (hy.basicAngleMultiplier) parts.push(`발동 중 기본공격 범위(각도) ${pct(hy.basicAngleMultiplier)}% 증가`);
  if (hy.ultimateOmni) parts.push('발동 중 궁극기(대지 강타)가 조준 방향이 아니라 모든 방향(360도)으로 퍼져 사거리 안의 모든 적을 맞힘');
  if (hy.ultimateBounceTime) parts.push(`발동 중 궁극기의 고추가 적을 관통하고 벽에 튕기며 ${hy.ultimateBounceTime}초 동안 날아다니다 사라짐`);
  if (hy.poolRadiusMultiplier) parts.push(`발동 중 기본공격 웅덩이 범위 ${pct(hy.poolRadiusMultiplier)}% 증가`);
  if (hy.poolHeal) parts.push(`발동 중 기본공격 구름 안의 아군과 자신이 0.2초마다 ${hy.poolHeal} 회복 (1레벨 기준)`);
  if (hy.poolLifetimeMultiplier) parts.push(`발동 중 기본공격 웅덩이 지속시간 ${pct(hy.poolLifetimeMultiplier)}% 증가`);
  if (hy.ultimateSummonAttackSpeedMultiplier) parts.push(`발동 중 궁극기로 소환한 닭의 공격 속도 ${pct(hy.ultimateSummonAttackSpeedMultiplier)}% 증가`);
  if (hy.mineCount) parts.push(`발동 중 기본공격 폭탄이 ${hy.mineCount}개 설치됨 (정육각형 모양)`);
  if (hy.ultimateBombCount) parts.push(`발동 중 궁극기를 쓰면 추격 폭탄이 ${hy.ultimateBombCount}개 나옴`);
  if (hy.projectileRadiusMultiplier) parts.push(`발동 중 기본공격과 궁극기 총알 크기 ${pct(hy.projectileRadiusMultiplier)}% 증가`);
  if (hy.projectileSpeedMultiplier) parts.push(`발동 중 기본공격과 궁극기 탄속 ${pct(hy.projectileSpeedMultiplier)}% 증가 (사거리는 그대로)`);
  if (hy.hitReloadAmmo) parts.push(`발동 중 적에게 피해를 줄 때마다 즉시 탄창 ${hy.hitReloadAmmo}개를 재장전`);
  if (hy.lifesteal) parts.push(`발동 중 적에게 준 피해의 ${Math.round(hy.lifesteal * 100)}%만큼 체력을 회복`);
  if (hy.ultimateStealthBonusSec) parts.push(`발동 중 궁극기(물속 숨기)를 쓰면 은신 지속시간이 ${hy.ultimateStealthBonusSec}초 증가`);
  if (hy.ultimateWallPass) parts.push('발동 중 궁극기(은신)를 쓰면 은신하는 동안 벽을 통과할 수 있고, 은신이 끝났을 때 벽 안에 있으면 밖으로 밀려남');
  if (hy.rangeMultiplier) parts.push(hy.rangeMultiplier >= 2 ? `발동 중 기본공격과 궁극기 사거리 ${hy.rangeMultiplier}배` : `발동 중 기본공격과 궁극기 사거리 ${pct(hy.rangeMultiplier)}% 증가`);
  if (hy.turretFireInterval) parts.push(`발동 중 저격 터렛이 ${hy.turretFireInterval}초마다 한 발씩 발사`);
  if (hy.turretBulletBounce) parts.push('발동 중 저격 터렛의 총알이 벽/맵 끝에 닿으면 튕겨 나옴 (적에게 맞으면 사라짐)');
  if (hy.railFireSeconds) parts.push(`발동 중 궁극기로 지나온 선로가 ${hy.railFireSeconds}초 동안 불타며, 닿은 적은 ${hy.railFireInterval}초마다 피해 (1레벨 500)`);
  return { name: hy.name, desc: parts.join('. ') + '.' };
}
// 하이퍼 차지를 획득한 캐릭터 id 목록 (하이퍼 스펙이 있는 캐릭터만 인정)
function ownedHypersOf(u) {
  return (u && u.hypers ? u.hypers : []).filter((id) => CHARACTERS[id] && CHARACTERS[id].hyper);
}
function hasHyper(u, charId) {
  return !!(CHARACTERS[charId] && CHARACTERS[charId].hyper && u && (u.hypers || []).includes(charId));
}

// ===== 기어 =====
// 기어 상점(유저마다 4칸)에서 코인으로 구매해 보유 기어가 되고, 원하는 캐릭터에 장착해서 능력치를 올린다. 한 캐릭터에 최대 GEAR_MAX_PER_CHARACTER개까지 장착.
// 상점 칸을 하나 사면 그 칸은 다른 기어(등급 확률에 따라 무작위)로 바뀐다. 구매한 기어는 장착 캐릭터를 자유롭게 옮기거나 해제할 수 있다.
const GEAR_MAX_PER_CHARACTER = 3;
// 이 캐릭터에 장착할 수 있는 기어 수: 기본 3개, 캐릭터가 12레벨 이상이면 4개
function gearMaxFor(u, charId) { return GEAR_MAX_PER_CHARACTER + (levelOf(u, charId) >= GEAR_EXTRA_SLOT_LEVEL ? 1 : 0); }
const GEAR_SHOP_SIZE = 4;
const GEAR_SELL_RATIO = 0.5; // 보유 기어를 팔 때 돌려받는 비율 (구매 가격의 50%)
// 등급: 가격 / 상점 칸에 나올 확률 가중치 (카탈로그에 기어가 있는 등급끼리만 비교)
const GEAR_RARITIES = {
  super_rare: { id: 'super_rare', name: '초희귀', price: 100, weight: 50, color: '#3db8ff' },
  epic: { id: 'epic', name: '영웅', price: 200, weight: 25, color: '#b06bff' },
  mythic: { id: 'mythic', name: '신화', price: 500, weight: 15, color: '#ff5a5a' },
  legendary: { id: 'legendary', name: '전설', price: 1000, weight: 10, color: '#ffc933' },
};
// 기어 목록. effect 에 적힌 값들이 합산(덧셈)되어 장착한 캐릭터에 적용된다.
//  reloadSpeed: 재장전 속도 증가율 (0.1 = 10% 빨라짐. 같은 기어를 여러 개 달면 0.1씩 더해짐)
//  fullHpDamageReduction: 체력이 가득 차 있을 때 받는 피해 감소율 (0.5 = 50% 감소. 같은 기어를 여러 개 달면 각각 곱해져서 100%를 넘지 않음: 2개면 75% 감소)
//  fullAmmoRangeBonus: 탄창이 GEAR_FULL_AMMO(3)개일 때 쏘는 발사체 기본공격의 사거리 증가율 (0.2 = 20% 증가. 같은 기어를 여러 개 달면 0.2씩 더해짐)
//  lowHpDamageBonus: 체력이 최대 체력의 GEAR_LOW_HP_RATIO(50%) 이하일 때 공격력 증가율 (0.15 = 15% 강화. 같은 기어를 여러 개 달면 0.15씩 더해짐)
//  healBonus: 모든 회복량 증가율 (0.5 = 50% 증가. 자연 회복/가젯 회복/물웅덩이 회복에 적용. 같은 기어를 여러 개 달면 0.5씩 더해짐)
//  startShield: 매치 시작 때 두르는 보호막 수치 (900 = 900 피해 흡수). 보호막이 사라진 뒤 체력이 가득 찬 채로 GEAR_SHIELD_REGEN_MS 동안 피해를 입지 않으면 다시 생김
//  ultChargeBonus: 궁극기 충전 속도 증가율 (0.1 = 10% 더 빨리 참. 기본공격 적중 충전 + 가젯 충전 모두 적용)
//  projectileSpeedBonus: 투사체(발사체)가 날아가는 속도 증가율 (0.1 = 10% 빨라짐. 사거리는 그대로)
//  lowHpSpeedBonus: 체력이 최대 체력의 GEAR_LOW_HP_SPEED_RATIO(30%) 이하일 때 이동속도 증가율 (0.4 = 40% 빨라짐)
//  chainDamageBonus: 기본공격(평타)을 한 뒤 GEAR_CHAIN_WINDOW_MS(0.5초) 안에 다시 기본공격을 하면 그 공격의 피해 증가율 (0.2 = 20%). 연속으로 공격해도 겹쳐서 커지지 않고 항상 20%만 적용됨
//  damageTakenUltCharge: 체력이 깎이는 피해를 입으면 (잃은 체력 ÷ 최대 체력) × 100 × 이 값 만큼 궁극기 게이지(%)가 참 (0.3 이면 최대 체력의 50%를 잃을 때 게이지 15%). 보호막이 막은 피해는 제외
//  gadgetCooldownSec: 가젯 재사용 대기시간(초)을 이 값으로 줄임 (기본 GADGET_COOLDOWN_SEC). 여러 개면 가장 짧은 값
//  bandageHeal: 피해를 입고 체력이 최대 체력의 GEAR_BANDAGE_RATIO(20%) 이하가 되면 체력을 즉시 이만큼 회복 (살아 있는 상태에서만. 한 번 쓰면 죽었다가 부활할 때까지 다시 쓸 수 없음. 회복 기어의 회복량 증가 적용)
const GEAR_BANDAGE_RATIO = 0.2;
//  maxAmmoBonus: 기본공격 탄창 수가 이만큼 늘어남 (1 = 3개 → 4개). 탄창 수가 고정인 캐릭터(시스템)에는 장착할 수 없음 (gearAllowedOn)
//  moveSpeedMult: 이동속도 배율 (0.9 = 10% 느려짐. 곱셈으로 적용)
//  hyperDurationBonusSec: 하이퍼 차지 발동 시 지속시간이 이 시간(초)만큼 늘어남 (2 = 2초 증가. 하이퍼 차지를 가진 캐릭터에만 의미가 있음. 같은 기어를 여러 개 달면 2초씩 더해짐)
//  lifesteal: 적 플레이어에게 준 피해(체력에 실제로 들어간 만큼)의 이 비율만큼 체력을 회복 (0.25 = 25%). 물웅덩이/똥가루/흰자 같은 지속 피해(noLifesteal)는 제외하고 직접 피해만 해당. 회복 기어의 회복량 증가 적용
//  ultStealthSec: 궁극기를 쓰면 이 시간(초) 동안 은신 (적에게 보이지 않음. 원효대사처럼 은신 자체가 궁극기인 캐릭터에는 효과 없음). 여러 개면 가장 긴 값
const GEAR_CHAIN_WINDOW_MS = 500;
const GEAR_LOW_HP_RATIO = 0.5;
const GEAR_LOW_HP_SPEED_RATIO = 0.3;
const GEAR_SHIELD_REGEN_MS = 5000; // 재생 보호막 기어: 체력이 가득 찬 상태로 피해 없이 버텨야 하는 시간
const GEAR_FULL_AMMO = 3; // '탄창이 3개일 때' 기준 (쏘기 직전 탄창 수가 이 값 이상일 때 발동)
const GEAR_CATALOG = [
  { id: 'long_shot', name: '풀탄창 사거리', rarity: 'super_rare', desc: '탄창이 3개일 때 사거리 20% 증가', effect: { fullAmmoRangeBonus: 0.2 } },
  { id: 'comeback_power', name: '위기의 힘', rarity: 'super_rare', desc: '체력이 50% 이하일 때 공격력 15% 강화', effect: { lowHpDamageBonus: 0.15 } },
  { id: 'heal_boost', name: '회복 기어', rarity: 'super_rare', desc: '모든 회복량 50% 증가', effect: { healBonus: 0.5 } },
  { id: 'fast_ult', name: '궁극기 가속', rarity: 'super_rare', desc: '궁극기 충전 속도 10% 증가', effect: { ultChargeBonus: 0.1 } },
  { id: 'fast_projectile', name: '빠른 투사체', rarity: 'epic', desc: '투사체가 날아가는 속도 20% 증가', effect: { projectileSpeedBonus: 0.2 } },
  { id: 'quick_reload', name: '빠른 재장전', rarity: 'epic', desc: '재장전 속도 15% 증가', effect: { reloadSpeed: 0.15 } },
  { id: 'regen_shield', name: '재생 보호막', rarity: 'epic', desc: '시작할 때 900 피해를 흡수하는 보호막을 두름. 보호막이 사라져도 체력이 가득 찬 채로 5초 동안 피해를 입지 않으면 다시 생김', effect: { startShield: 900 } },
  { id: 'desperate_dash', name: '필사의 질주', rarity: 'mythic', desc: '체력이 30% 이하일 때 이동속도 40% 증가', effect: { lowHpSpeedBonus: 0.4 } },
  { id: 'overwhelming', name: '파죽지세', rarity: 'legendary', desc: '기본공격 후 0.5초 안에 다시 기본공격을 하면 20% 추가 피해 (연속으로 공격해도 20%만 적용)', effect: { chainDamageBonus: 0.2 } },
  { id: 'sacrifice', name: '희생 정신', rarity: 'epic', desc: '피해를 입으면 잃은 체력에 비례해 궁극기 게이지가 참 (최대 체력의 50%를 잃으면 게이지 15%)', effect: { damageTakenUltCharge: 0.3 } },
  { id: 'quick_gadget', name: '빠른 가젯', rarity: 'epic', desc: '가젯 재사용 대기시간이 12초로 줄어듦', effect: { gadgetCooldownSec: 12 } },
  { id: 'bandage', name: '붕대', rarity: 'legendary', desc: '체력이 20% 이하가 되면 체력을 즉시 3000 회복 (죽었다가 부활하면 다시 사용 가능)', effect: { bandageHeal: 3000 } },
  { id: 'assassin', name: '암살자', rarity: 'mythic', desc: '궁극기를 사용하면 1.5초 동안 은신', effect: { ultStealthSec: 1.5 } },
  { id: 'full_hp_guard', name: '만땅 방어', rarity: 'mythic', desc: '체력이 가득 차 있을 때 받는 피해량 50% 감소', effect: { fullHpDamageReduction: 0.5 } },
  { id: 'hyper_extend', name: '하이퍼 연장', rarity: 'mythic', desc: '하이퍼 차지 지속시간이 2초 증가', effect: { hyperDurationBonusSec: 2 } },
  { id: 'big_mag', name: '속도기어', rarity: 'epic', desc: '이동속도 10% 증가', effect: { moveSpeedMult: 1.1 } }, // id 는 예전 '큰 탄창' 그대로 둠 (이미 가진 유저의 기어가 사라지지 않게)
  { id: 'lifesteal', name: '흡수', rarity: 'mythic', desc: '적에게 준 피해의 25%를 체력으로 회복 (원효대사·여똥이·엑헤의 지속 피해로는 회복하지 않음)', effect: { lifesteal: 0.25 } },
];
function gearById(id) { return GEAR_CATALOG.find((g) => g.id === id) || null; }
// 탄창이 무조건 3개여야 하는 캐릭터 (시스템: 탄창 3개가 각각 다른 콤보 공격이라 탄창 수를 바꿀 수 없음)
// 플레이어가 시작할 때의 탄창 수: 캐릭터별 spec.maxAmmo(또는 기본 MAX_AMMO) + 기어 '큰 탄창'(탄창 수 고정 캐릭터 제외). 버피(기본공격, 배추)는 탄창 수를 그 값까지 늘림
function startingMaxAmmo(character, characterId, gear) {
  const base = (character.basic.maxAmmo != null ? character.basic.maxAmmo : MAX_AMMO) + (fixedAmmoCharacter(characterId) ? 0 : ((gear && gear.maxAmmoBonus) || 0));
  return Math.max(base, (gear && gear.buffyBasicMaxAmmo) || 0);
}
function fixedAmmoCharacter(charId) {
  const ch = CHARACTERS[charId];
  return !!(ch && (ch.id === 'system' || (ch.basic && (ch.basic.combo || ch.basic.maxAmmo != null))));
}
// 이 기어를 이 캐릭터에 장착할 수 있는지 (탄창 수를 늘리는 기어(maxAmmoBonus)가 생기면 탄창 수가 고정인 캐릭터에는 막는다. 지금 카탈로그에는 해당 기어가 없음)
function gearAllowedOn(gearId, charId) {
  const g = gearById(gearId);
  if (g && g.effect && g.effect.maxAmmoBonus && fixedAmmoCharacter(charId)) return false;
  return true;
}
function gearSellPriceOf(gearId) { return Math.floor(gearPriceOf(gearId) * GEAR_SELL_RATIO); }
function gearPriceOf(gearId) { const g = gearById(gearId); return g ? GEAR_RARITIES[g.rarity].price : 0; }
// 상점 칸에 새로 올릴 기어: 먼저 등급을 가중치로 뽑고, 그 등급의 기어 중 하나를 무작위로 고름
function rollShopGear() {
  const rarities = Object.values(GEAR_RARITIES).filter((r) => GEAR_CATALOG.some((g) => g.rarity === r.id));
  const total = rarities.reduce((a, r) => a + r.weight, 0);
  let roll = Math.random() * total;
  let picked = rarities[rarities.length - 1];
  for (const r of rarities) { roll -= r.weight; if (roll < 0) { picked = r; break; } }
  const pool = GEAR_CATALOG.filter((g) => g.rarity === picked.id);
  return pool[Math.floor(Math.random() * pool.length)].id;
}
function newGearShopSlots() { return Array.from({ length: GEAR_SHOP_SIZE }, () => rollShopGear()); }
// 보유 기어 목록 [{ uid, gearId, charId|null }] (카탈로그에 없는 기어는 무시)
function ownedGearsOf(u) {
  return ((u && u.gears) || []).filter((g) => g && typeof g.uid === 'string' && gearById(g.gearId)).map((g) => ({ uid: g.uid, gearId: g.gearId, charId: g.charId && CHARACTERS[g.charId] ? g.charId : null }));
}
// ===== 스타파워 =====
// 캐릭터 전용 슈퍼파워. 캐릭터를 13레벨까지 키운 뒤 스타파워 상점에서 코인(STAR_POWER_PRICE)으로 구매하고,
// 구매한 것 중 하나를 골라 캐릭터에 장착한다 (한 캐릭터에 동시에 1개만 장착). effect 값은 gearBonusOf 에서 기어/버피와 같은 방식으로 합산된다.
//  maxAmmoBonus: 탄창 수 증가 / moveSpeedMult: 이동속도 배율(곱셈)
const STAR_POWER_CATALOG = [
  // 변태
  { id: 'byuntae_star1', charId: 'byuntae', slot: 1, name: '탄창 털이', desc: '궁극기 역 이동 돌진에 맞은 적은 탄창 1개를 잃음', effect: { ultAmmoLoss: 1 } },
  { id: 'byuntae_star2', charId: 'byuntae', slot: 2, name: '급행열차', desc: '역 이동 속도 25% 증가 + 돌진 충돌 피해 25% 증가', effect: { rideSpeedMult: 1.25, rideDamageMult: 1.25 } },
  // 해물파전
  //  ultGuardMult/ultGuardSec: 궁극기를 쓰면 ultGuardSec초 동안 받는 피해 배율 / ultHitChargePct: 궁극기로 적을 맞히면 즉시 충전되는 궁극기 게이지(%) (궁극기 1번에 적 1명당 1번)
  { id: 'haemulpajeon_star1', charId: 'haemulpajeon', slot: 1, name: '바삭한 방어', desc: '궁극기를 사용하면 1.5초 동안 받는 피해가 35% 감소', effect: { ultGuardMult: 0.65, ultGuardSec: 1.5 } },
  { id: 'haemulpajeon_star2', charId: 'haemulpajeon', slot: 2, name: '연쇄 충전', desc: '궁극기로 적을 맞히면 즉시 궁극기 게이지 35% 충전 (적 1명당 1번, 2명을 맞히면 70%)', effect: { ultHitChargePct: 35 } },
  { id: 'minam_star1', charId: 'minam', slot: 1, name: '대용량 탄창', desc: '기본공격 탄창이 1개 늘어남 (3개 → 4개)', effect: { maxAmmoBonus: 1 } },
  { id: 'minam_star2', charId: 'minam', slot: 2, name: '날쌘 발걸음', desc: '이동속도 15% 증가', effect: { moveSpeedMult: 1.15 } },
  // 중간
  //  basicHitSlowMult/basicHitSlowSec: 기본공격에 맞은 적의 이동속도 배율/지속시간(초) / nonCharDamageMult: 캐릭터가 아닌 대상(상자·문·터렛·닭 등)에게 주는 피해 배율
  { id: 'jungan_star1', charId: 'jungan', slot: 1, name: '둔화의 손길', desc: '기본공격에 맞은 적의 이동속도가 1초 동안 15% 감소', effect: { basicHitSlowMult: 0.85, basicHitSlowSec: 1 } },
  { id: 'jungan_star2', charId: 'jungan', slot: 2, name: '파괴 본능', desc: '캐릭터가 아닌 대상(상자, 문, 터렛, 닭 등)에게 주는 피해 50% 증가', effect: { nonCharDamageMult: 1.5 } },
  // 지기
  //  gateGuardMult/gateGuardRadius: 문지기 모드에서 자기 팀 문과 이 거리(px) 안에 있으면 그 문이 받는 피해 배율 / basicSpeedRampMax: 기본공격 탄속이 사거리 끝에서 최대 이 배율까지 점점 빨라짐 (사거리는 그대로)
  { id: 'jigi_star1', charId: 'jigi', slot: 1, name: '문 수호자', desc: '문지기 모드에서 지기가 자신의 팀 문과 100px 거리 안에 있으면 그 문이 받는 피해가 25% 감소', effect: { gateGuardMult: 0.75, gateGuardRadius: 100 } },
  { id: 'jigi_star2', charId: 'jigi', slot: 2, name: '가속 구슬', desc: '기본공격(던지기)의 구슬이 멀리 날아갈수록 점점 빨라져서, 사거리 끝에서는 탄속이 최대 1.5배가 됨 (사거리는 그대로)', effect: { basicSpeedRampMax: 1.5 } },
  // 구지
  //  viewMult: 시야(화면에 보이는 범위) 배율 - 1.5 = 가로/세로 50% 더 넓게 보임 (큰 맵에서 카메라 배율이 줄어듦) / basicHitReloadAmmo: 기본공격이 적을 맞히면 즉시 재장전되는 탄창 수
  { id: 'guji_star1', charId: 'guji', slot: 1, name: '매의 눈', desc: '시야가 50% 넓어져서 멀리 있는 적도 볼 수 있음', effect: { viewMult: 1.5 } },
  { id: 'guji_star2', charId: 'guji', slot: 2, name: '속사 포격', desc: '기본공격이 적을 적중시키면 즉시 탄창 0.3개를 재장전', effect: { basicHitReloadAmmo: 0.3 } },
  // 모카
  //  killHealAmount: 적을 처치하면 즉시 회복하는 체력 / ultDamageMult: 궁극기(도약 강습)로 주는 피해 배율
  { id: 'mocha_star1', charId: 'mocha', slot: 1, name: '전리품 커피', desc: '적을 처치하면 즉시 체력 2000 회복', effect: { killHealAmount: 2000 } },
  { id: 'mocha_star2', charId: 'mocha', slot: 2, name: '강습 강화', desc: '궁극기(도약 강습)를 통한 피해가 50% 강해짐', effect: { ultDamageMult: 1.5 } },
  // 변기통
  //  fullAmmoLaunch: 탄창이 가득 찬 상태에서 기본공격을 하면 맞은 적을 fullAmmoLaunchSec초 동안 공중에 띄우고, 착지할 때 fullAmmoLaunchLandDamage(1레벨 기준, 레벨 공격력 배율 적용) 추가 피해
  //  lowHpRatio 이하로 체력이 떨어지면 기본공격 사거리 x lowHpRangeMult, 밀치는 거리 x lowHpKnockbackMult
  { id: 'byeongitong_star1', charId: 'byeongitong', slot: 1, name: '헛스윙', desc: '탄창이 가득 차 있을 때 기본공격을 하면 맞은 적을 공중에 띄움. 착지할 때 1레벨 기준 500의 추가 피해를 줌', effect: { fullAmmoLaunch: true, fullAmmoLaunchSec: 1, fullAmmoLaunchLandDamage: 500 } },
  { id: 'byeongitong_star2', charId: 'byeongitong', slot: 2, name: '강타', desc: '체력이 40% 이하로 떨어지면 기본공격 사거리가 15% 증가하고, 밀치는 거리가 50% 증가함', effect: { lowHpRatio: 0.4, lowHpRangeMult: 1.15, lowHpKnockbackMult: 1.5 } },
  // 슈
  //  ultKnockback/ultSlowMult/ultSlowSec: 궁극기(메가 샷건)에 맞은 적을 밀쳐내는 거리(px) / 이동속도 배율 / 지속시간(초)
  //  lowHpSpreadDegrees: 체력이 spreadLowHpRatio 이하로 떨어지면 기본공격(샷건)의 탄퍼짐 각도가 이 값이 됨
  { id: 'syu_star1', charId: 'syu', slot: 1, name: '충격파 샷건', desc: '궁극기(메가 샷건)에 맞은 적을 밀쳐내고, 2초 동안 이동속도를 20% 느리게 만듦', effect: { ultKnockback: 100, ultSlowMult: 0.8, ultSlowSec: 2 } },
  { id: 'syu_star2', charId: 'syu', slot: 2, name: '위기의 조준', desc: '체력이 30% 이하가 되면 기본공격의 탄퍼짐 각도가 30도가 됨', effect: { spreadLowHpRatio: 0.3, lowHpSpreadDegrees: 30 } },
  // 원효대사
  //  allyHealMult: 자신을 제외한 아군에게 주는 회복량(물웅덩이) 배율 / stealthDamageMult: 은신(궁극기) 중에 주는 피해 배율
  { id: 'wonhyo_star1', charId: 'wonhyo', slot: 1, name: '자비로운 물', desc: '자신을 제외한 아군에게 주는 회복량이 50% 증가', effect: { allyHealMult: 1.5 } },
  { id: 'wonhyo_star2', charId: 'wonhyo', slot: 2, name: '그림자 수행', desc: '은신하는 동안 주는 피해가 25% 증가', effect: { stealthDamageMult: 1.25 } },
  // 수
  //  moveSpeedMult: 항상 적용되는 이동속도 배율 / firingSpeedMult: 총알을 발사하는 중(연사 중)의 이동속도 배율 (평소 배율 대신 이 값이 적용됨 = 위 배율에 곱해져 합쳐서 이 값이 됨)
  //  edgeDamageMult/edgeRangeRatio: 총알이 사거리의 edgeRangeRatio(0.8 = 80%) 이상 날아간 뒤(사거리 끝)에 맞으면 피해 배율
  { id: 'su_star1', charId: 'su', slot: 1, name: '달리는 총잡이', desc: '이동속도가 15% 증가하고, 총알을 발사하는 중에는 이동속도가 25% 증가', effect: { moveSpeedMult: 1.15, firingSpeedMult: 1.25 } },
  { id: 'su_star2', charId: 'su', slot: 2, name: '원거리 사수', desc: '사거리 끝에서(사거리의 80% 이상 날아간 뒤) 총알에 맞은 적은 15%의 추가 피해를 받음', effect: { edgeDamageMult: 1.15, edgeRangeRatio: 0.8 } },
  // 마정원
  //  ultSpeedMult/ultSpeedSec: 궁극기(대지 도약)로 착지한 뒤 이 시간(초) 동안 이동속도 배율 / ultAmmoLoss: 궁극기에 맞은 적이 잃는 탄창 수
  { id: 'majeongwon_star1', charId: 'majeongwon', slot: 1, name: '착지 질주', desc: '궁극기(대지 도약)를 사용하고 착지한 뒤 4초 동안 이동속도가 25% 빨라짐', effect: { ultSpeedMult: 1.25, ultSpeedSec: 4 } },
  { id: 'majeongwon_star2', charId: 'majeongwon', slot: 2, name: '탄약 파괴', desc: '궁극기에 맞은 적은 탄창 1개를 잃음', effect: { ultAmmoLoss: 1 } },
  // 성스럽다
  //  maxTurrets: 궁극기(저격 터렛)를 동시에 설치해 둘 수 있는 최대 개수 (기본 1개. 넘으면 가장 오래된 터렛부터 사라짐) / turretHpBonus: 궁극기 터렛의 체력 증가량
  { id: 'seongseureopda_star1', charId: 'seongseureopda', slot: 1, name: '터렛 증설', desc: '궁극기(저격 터렛)를 최대 2개까지 설치할 수 있음', effect: { maxTurrets: 2 } },
  { id: 'seongseureopda_star2', charId: 'seongseureopda', slot: 2, name: '강화 장갑', desc: '궁극기(저격 터렛)의 체력이 3,000 증가', effect: { turretHpBonus: 3000 } },
  // 여똥이
  //  ultGadgetCdReduce: 궁극기를 쓰면 즉시 가젯 재사용 대기시간이 이만큼(초) 줄어듦 / basicPoolSlowMult: 기본공격(똥가루 구름)에 닿은 적의 이동속도 배율 (0.9 = 10% 감소)
  { id: 'yeoddongi_star1', charId: 'yeoddongi', slot: 1, name: '간식 재충전', desc: '궁극기를 사용하면 즉시 가젯의 쿨타임이 2초 감소', effect: { ultGadgetCdReduce: 2 } },
  { id: 'yeoddongi_star2', charId: 'yeoddongi', slot: 2, name: '끈적한 똥가루', desc: '기본공격(똥가루)에 닿은 적의 이동속도가 10% 감소', effect: { basicPoolSlowMult: 0.9 } },
  // 꽈리
  //  fullAmmoDashMult: 탄창이 가득 찼을 때 쓴 기본공격(돌진 박치기)의 돌진 거리 배율 (1.3 = 30% 증가)
  //  panicSpeedBonus/panicHpRatio/panicSpeedSec: 체력이 panicHpRatio 이하가 되면 즉시 panicSpeedSec초 동안 이동속도가 panicSpeedBonus(1 = 100%)만큼 증가. 체력이 그 비율을 넘게 회복한 뒤 다시 내려가면 또 발동
  { id: 'gwari_star1', charId: 'gwari', slot: 1, name: '풀파워 돌진', desc: '탄창이 가득 차 있을 때 기본공격(돌진 박치기)의 돌진 거리가 30% 증가', effect: { fullAmmoDashMult: 1.3 } },
  { id: 'gwari_star2', charId: 'gwari', slot: 2, name: '죽기 살기', desc: '체력이 10% 이하가 되면 즉시 1초 동안 이동속도가 100% 증가. 체력을 회복한 뒤 다시 10% 이하가 되면 또 발동', effect: { panicSpeedBonus: 1, panicHpRatio: 0.1, panicSpeedSec: 1 } },
  // 보배
  //  ultBreakWalls: 궁극기 폭발 범위에 닿는 벽을 파괴 / hyperTripleShot: 하이퍼 차지 중에만 기본공격을 여러 발로 (탄속은 hyperTripleSpeedMult 배, 사거리는 그대로)
  { id: 'bobae_star1', charId: 'bobae', slot: 1, name: '벽 부수는 잔소리', desc: '궁극기(보배 폭발)가 터질 때 폭발 범위에 닿는 벽을 파괴', effect: { ultBreakWalls: true } },
  { id: 'bobae_star2', charId: 'bobae', slot: 2, name: '삼중 보배', desc: '하이퍼 차지 발동 중에만 기본공격이 탄퍼짐 각도 40도로 3개 발사되는 대신, 탄속이 20% 감소 (사거리는 그대로)', effect: { hyperTripleShot: 3, hyperTripleSpreadDegrees: 40, hyperTripleSpeedMult: 0.8 } },
];
function starPowerById(id) { return STAR_POWER_CATALOG.find((x) => x.id === id) || null; }
function ownedStarPowersOf(u) { // 보유한 스타파워 id 목록 (카탈로그에 없는 값/중복은 무시)
  return [...new Set(((u && Array.isArray(u.starPowers)) ? u.starPowers : []).filter((id) => typeof id === 'string' && starPowerById(id)))];
}
function equippedStarPowerOf(u, charId) { // 이 캐릭터에 장착 중인 스타파워 id (보유하고 있고 그 캐릭터의 것일 때만 인정)
  const id = u && u.equippedStarPowers && u.equippedStarPowers[charId];
  const sp = id ? starPowerById(id) : null;
  return sp && sp.charId === charId && ownedStarPowersOf(u).includes(sp.id) ? sp.id : null;
}
function equippedStarPowersMapOf(u) {
  const out = {};
  for (const id in CHARACTERS) { const sp = equippedStarPowerOf(u, id); if (sp) out[id] = sp; }
  return out;
}
function starPowerCatalogPublic() {
  return STAR_POWER_CATALOG.map((x) => ({ id: x.id, charId: x.charId, charName: CHARACTERS[x.charId] ? CHARACTERS[x.charId].name : x.charId, slot: x.slot, name: x.name, desc: x.desc }));
}

// ===== 버피 =====
// 캐릭터 전용 강화 아이템. 버피 상점에서 블링(✨)으로 무작위로 뽑고, 가지고만 있으면 그 캐릭터에 자동으로 적용된다.
// 종류: basic(기본공격 버피) / gadget(가젯 버피) / hyper(하이퍼차지 버피). 캐릭터마다 종류별로 하나씩 있고, 같은 버피는 중복해서 뽑히지 않는다.
const BUFFY_PRICE = 2000; // 버피 1개 뽑기 가격 (블링)
const BUFFY_KIND_NAMES = { basic: '기본공격 버피', gadget: '가젯 버피', hyper: '하이퍼차지 버피' };
const BUFFY_CATALOG = [
  // 짭새
  { id: 'jjapsae_basic', charId: 'jjapsae', kind: 'basic', desc: '기본공격이 사거리 끝부분(마지막 30%)에서 맞으면 추가 피해 200', effect: { basicEdgeFlat: 200, basicEdgeFrom: 0.7 } },
  { id: 'jjapsae_gadget', charId: 'jjapsae', kind: 'gadget', desc: '가젯(은신) 중 이동속도 20% 증가', effect: { stealthSpeedMult: 1.2 } },
  { id: 'jjapsae_hyper', charId: 'jjapsae', kind: 'hyper', desc: '하이퍼 차지 발동 중 궁극기 충전 속도 30% 증가', effect: { hyperUltChargeMult: 1.3 } },
  // 해물파전
  { id: 'haemulpajeon_basic', charId: 'haemulpajeon', kind: 'basic', desc: '기본공격으로 나가는 신발에 맞은 적의 이동속도가 1초 동안 5% 감소', effect: { shoeSlowMult: 0.95, shoeSlowSec: 1 } },
  { id: 'haemulpajeon_gadget', charId: 'haemulpajeon', kind: 'gadget', desc: '궁극기를 사용하면 즉시 가젯 쿨타임이 2초 감소', effect: { ultGadgetCdReduce: 2 } },
  { id: 'haemulpajeon_hyper', charId: 'haemulpajeon', kind: 'hyper', desc: '하이퍼 차지 발동 중 받는 피해가 20% 추가로 감소 + 궁극기 충전 속도 50% 증가', effect: { hyperTakenMult: 0.8, hyperUltChargeMult: 1.5 } },
  // 미남
  { id: 'minam_basic', charId: 'minam', kind: 'basic', desc: '기본공격 투사체 크기 10% 증가', effect: { basicRadiusMult: 1.1 } },
  { id: 'minam_gadget', charId: 'minam', kind: 'gadget', desc: '가젯 공격에 맞은 적의 이동속도가 1초 동안 30% 감소', effect: { gadgetSlowMult: 0.7, gadgetSlowSec: 1 } },
  { id: 'minam_hyper', charId: 'minam', kind: 'hyper', desc: '하이퍼 차지 지속시간 2초 증가 + 하이퍼 차지 발동 중 궁극기 범위 10% 증가', effect: { hyperDurationBonusSec: 2, hyperUltRadiusMult: 1.1 } },
  // 지기
  { id: 'jigi_basic', charId: 'jigi', kind: 'basic', desc: '기본공격(던지기) 후 0.2초 동안 이동속도 10% 증가', effect: { basicSpeedMult: 1.1, basicSpeedSec: 0.2 } },
  { id: 'jigi_gadget', charId: 'jigi', kind: 'gadget', desc: '가젯을 사용하면 2초 동안 받는 피해가 10% 감소하는 임시 보호막 생성', effect: { gadgetShieldTakenMult: 0.9, gadgetShieldSec: 2 } },
  { id: 'jigi_hyper', charId: 'jigi', kind: 'hyper', desc: '하이퍼 차지 지속시간 2초 증가 + 하이퍼 차지 발동 중 궁극기(벼락지기) 번개 범위 50% 증가', effect: { hyperDurationBonusSec: 2, hyperUltRadiusMult: 1.5 } },
  // 원효대사
  { id: 'wonhyo_basic', charId: 'wonhyo', kind: 'basic', desc: '기본공격(해골물) 웅덩이 지속시간 0.2초 증가', effect: { basicPoolLifeBonusSec: 0.2 } },
  { id: 'wonhyo_gadget', charId: 'wonhyo', kind: 'gadget', desc: '가젯을 사용하면 2초 동안 재장전 속도 30% 증가', effect: { gadgetReloadBoostMult: 1.3, gadgetReloadBoostSec: 2 } },
  { id: 'wonhyo_hyper', charId: 'wonhyo', kind: 'hyper', desc: '하이퍼 차지 지속시간 2초 증가 + 하이퍼 차지 발동 중 궁극기(은신)를 쓰면 은신하는 동안 이동속도 15% 추가 증가', effect: { hyperDurationBonusSec: 2, hyperUltSpeedMult: 1.15 } },
  // 슈
  { id: 'syu_basic', charId: 'syu', kind: 'basic', desc: '기본공격(샷건) 총알 7개를 모두 맞히면 2초 동안 이동속도 30% 증가', effect: { allHitSpeedMult: 1.3, allHitSpeedSec: 2 } },
  { id: 'syu_gadget', charId: 'syu', kind: 'gadget', desc: '가젯(보호막)이 유지되는 동안 100px 안에 있는 적의 이동속도 10% 감소', effect: { gadgetAuraSlowMult: 0.9, gadgetAuraRadius: 100 } },
  { id: 'syu_hyper', charId: 'syu', kind: 'hyper', desc: '하이퍼 차지 발동 중 기본공격 탄퍼짐 각도가 40도가 됨', effect: { hyperSpreadDegrees: 40 } },
  // 변기통
  { id: 'byeongitong_basic', charId: 'byeongitong', kind: 'basic', desc: '기본공격(뚫어뻥)으로 적을 맞히면 0.2초 동안 이동속도 30% 증가', effect: { basicHitSpeedMult: 1.3, basicHitSpeedSec: 0.2 } },
  { id: 'byeongitong_gadget', charId: 'byeongitong', kind: 'gadget', desc: '가젯을 사용하면 0.5초 동안 받는 피해가 20% 감소하는 임시 보호막 생성', effect: { gadgetShieldTakenMult: 0.8, gadgetShieldSec: 0.5 } },
  { id: 'byeongitong_hyper', charId: 'byeongitong', kind: 'hyper', desc: '하이퍼 차지 발동 중 받는 피해가 20% 추가로 감소', effect: { hyperTakenMult: 0.8 } },
  // 여똥이
  { id: 'yeoddongi_basic', charId: 'yeoddongi', kind: 'basic', desc: '기본공격(똥가루) 탄속 5% 증가 (사거리는 그대로)', effect: { basicProjSpeedMult: 1.05 } },
  { id: 'yeoddongi_gadget', charId: 'yeoddongi', kind: 'gadget', desc: '가젯(프링글스)으로 적을 밀치고 나면 2초 동안 받는 피해가 10% 감소하는 임시 보호막 생성', effect: { gadgetShieldTakenMult: 0.9, gadgetShieldSec: 2, gadgetShieldOnKnockback: true } },
  { id: 'yeoddongi_hyper', charId: 'yeoddongi', kind: 'hyper', desc: '하이퍼 차지 발동 중 0.5초마다 체력 500 회복', effect: { hyperRegenAmount: 500, hyperRegenIntervalSec: 0.5 } },
  // 성스럽다
  { id: 'seongseureopda_basic', charId: 'seongseureopda', kind: 'basic', desc: '벽에 튕긴 뒤에 맞은 칼은 10% 추가 피해를 줌', effect: { bounceDamageMult: 1.1 } },
  { id: 'seongseureopda_gadget', charId: 'seongseureopda', kind: 'gadget', desc: '가젯(저격 사격)의 총알이 적을 맞혀도 사라지지 않고 관통함', effect: { gadgetPierce: true } },
  { id: 'seongseureopda_hyper', charId: 'seongseureopda', kind: 'hyper', desc: '하이퍼 차지 발동 중 투사체 크기가 5% 증가', effect: { hyperProjRadiusMult: 1.05 } },
  // 진정
  { id: 'jinjeong_basic', charId: 'jinjeong', kind: 'basic', desc: '기본공격(광역 휘두르기)을 할 때마다 자신도 체력 500 회복', effect: { basicSelfHeal: 500 } },
  { id: 'jinjeong_gadget', charId: 'jinjeong', kind: 'gadget', desc: '가젯(뿔피리 불기)을 사용하면 자신을 포함한 모든 아군이 5초 동안 0.5초마다 체력 250 회복', effect: { gadgetTeamRegenAmount: 250, gadgetTeamRegenIntervalSec: 0.5, gadgetTeamRegenSec: 5 } },
  { id: 'jinjeong_hyper', charId: 'jinjeong', kind: 'hyper', desc: '하이퍼 차지 지속시간 2초 증가 + 하이퍼 차지 발동 중 자신과 모든 아군의 재장전 속도 10% 증가', effect: { hyperDurationBonusSec: 2, hyperTeamReloadMult: 1.1 } },
  // 모카
  { id: 'mocha_basic', charId: 'mocha', kind: 'basic', desc: '기본공격(양손 찌르기) 탄창이 1개 더 늘어남 (3개 → 4개)', effect: { maxAmmoBonus: 1 } },
  { id: 'mocha_gadget', charId: 'mocha', kind: 'gadget', desc: '가젯(밧줄 돌진)을 사용하면 2초 동안 받는 피해가 25% 감소하는 임시 보호막을 즉시 얻음', effect: { gadgetShieldTakenMult: 0.75, gadgetShieldSec: 2 } },
  // 엑헤
  { id: 'ekhe_basic', charId: 'ekhe', kind: 'basic', desc: '기본공격(계란 던지기)을 사용하면 즉시 체력 100 회복', effect: { basicHealAmount: 100 } },
  { id: 'ekhe_gadget', charId: 'ekhe', kind: 'gadget', desc: '가젯(수호의 파동)으로 적을 밀쳐낸 뒤 0.5초 동안 이동속도가 50% 증가', effect: { gadgetPushSpeedMult: 1.5, gadgetPushSpeedSec: 0.5 } },
  { id: 'ekhe_hyper', charId: 'ekhe', kind: 'hyper', desc: '하이퍼 차지 발동 중 닭을 최대 2마리까지 소환할 수 있음', effect: { hyperMaxChickens: 2 } },
  // 중간
  { id: 'jungan_basic', charId: 'jungan', kind: 'basic', desc: '기본공격(양팔 모으기)을 누르고 발동을 기다리는 0.5초 동안 받는 피해가 25% 감소 + 기본공격 사거리 10% 증가', effect: { basicDelayGuardMult: 0.75, basicRangeMult: 1.1 } },
  { id: 'jungan_gadget', charId: 'jungan', kind: 'gadget', desc: '가젯(질주 보호막)이 유지되는 동안 150px 안에 있는 적의 이동속도와 재장전 속도가 10% 감소', effect: { gadgetAuraSlowMult: 0.9, gadgetAuraReloadMult: 0.9, gadgetAuraRadius: 150, gadgetAuraDuringGuard: true } },
  { id: 'jungan_hyper', charId: 'jungan', kind: 'hyper', desc: '하이퍼 차지 지속시간 2초 증가 + 하이퍼 차지 발동 중 벽을 통과하여 이동', effect: { hyperDurationBonusSec: 2, hyperWallPass: true } },
  // 진우Park
  { id: 'jinwoopark_basic', charId: 'jinwoopark', kind: 'basic', desc: '기본공격(하트)을 맞추면 적의 이동속도가 0.5초 동안 10% 감소', effect: { basicHitSlowMult: 0.9, basicHitSlowSec: 0.5 } },
  { id: 'jinwoopark_gadget', charId: 'jinwoopark', kind: 'gadget', desc: '가젯(소다 마시기)을 사용하면 3초 동안 이동속도가 10% 증가', effect: { gadgetSpeedMult: 1.1, gadgetSpeedSec: 3 } },
  { id: 'jinwoopark_hyper', charId: 'jinwoopark', kind: 'hyper', desc: '하이퍼 차지 지속시간 2초 증가 + 궁극기(소다Bang)를 적에게 맞추면 즉시 궁극기 게이지 30% 충전', effect: { hyperDurationBonusSec: 2, ultHitCharge: 30 } },
  // 꽈리
  { id: 'gwari_basic', charId: 'gwari', kind: 'basic', desc: '기본공격(돌진 박치기) 돌진이 끝난 뒤 0.25초 동안 받는 피해가 20% 감소', effect: { basicDashGuardMult: 0.8, basicDashGuardSec: 0.25 } },
  { id: 'gwari_gadget', charId: 'gwari', kind: 'gadget', desc: '가젯(쌈장 변신)을 사용한 뒤(변신이 끝나면) 1.5초 동안 이동속도가 20% 증가', effect: { gadgetSpeedMult: 1.2, gadgetSpeedSec: 1.5 } },
  { id: 'gwari_hyper', charId: 'gwari', kind: 'hyper', desc: '하이퍼 차지 발동 중 적을 처치하면 즉시 탄창을 모두 재장전', effect: { hyperKillReload: true } },
  // 보배
  { id: 'bobae_basic', charId: 'bobae', kind: 'basic', desc: '기본공격(보배 던지기) 탄속 25% 증가 (사거리는 그대로)', effect: { basicProjSpeedMult: 1.25 } },
  { id: 'bobae_gadget', charId: 'bobae', kind: 'gadget', desc: '가젯(보조배터리 충전)의 무방비 상태가 1.5초가 아니라 1초 동안만 지속됨', effect: { gadgetChargeTimeSec: 1 } },
  { id: 'bobae_hyper', charId: 'bobae', kind: 'hyper', desc: '하이퍼 차지 발동 중 기본공격 투사체 크기 25% 증가', effect: { hyperProjRadiusMult: 1.25 } },
  // 배추
  { id: 'baechu_basic', charId: 'baechu', kind: 'basic', desc: '기본공격(배추 회오리) 탄창이 2개 더 늘어남 (5개 → 7개)', effect: { basicMaxAmmo: 7 } },
  { id: 'baechu_gadget', charId: 'baechu', kind: 'gadget', desc: '가젯(배춧잎 치유)을 사용하면 즉시 자신의 체력 3000 회복', effect: { gadgetSelfHeal: 3000 } },
  { id: 'baechu_hyper', charId: 'baechu', kind: 'hyper', desc: '하이퍼 차지 발동 중 궁극기(배추 돌진)를 쓰면, 돌진이 끝난 지점에서 넓은 범위(반경 220)가 폭발해 적에게 1500 피해 (1레벨 기준)', effect: { hyperTeleportBlastDamage: 1500, hyperTeleportBlastRadius: 220 } },
  // 업할
  { id: 'uphal_basic', charId: 'uphal', kind: 'basic', desc: '기본공격(망치 지진)의 선딜이 체력이 가득 찼을 때 기준 1.5초에서 1.25초로 짧아짐 (체력이 적을수록 비례해서 더 짧아지는 건 그대로)', effect: { basicWindupSec: 1.25 } },
  { id: 'uphal_gadget', charId: 'uphal', kind: 'gadget', desc: '가젯(방어막)을 사용하면 즉시 3초 동안 받는 피해가 10% 감소하는 임시 보호막을 얻음', effect: { gadgetShieldTakenMult: 0.9, gadgetShieldSec: 3 } },
  { id: 'uphal_hyper', charId: 'uphal', kind: 'hyper', desc: '하이퍼 차지 발동 중 1초마다 체력 300 회복', effect: { hyperRegenAmount: 300, hyperRegenIntervalSec: 1 } },
  // 시스템
  { id: 'system_basic', charId: 'system', kind: 'basic', desc: '기본공격(시스템 콤보) 1번·2번 탄창이 2초에 1개씩 재장전됨 (3번째 탄창까지 모두 쓰면 기존처럼 4초 뒤 한꺼번에 재장전)', effect: { comboPartialReloadSec: 2 } },
  { id: 'system_gadget', charId: 'system', kind: 'gadget', desc: '가젯(점프 강타)으로 적을 맞히면 즉시 궁극기 게이지 25% 충전', effect: { gadgetUltCharge: 25 } },
  { id: 'system_hyper', charId: 'system', kind: 'hyper', desc: '하이퍼 차지 발동 중 궁극기(거대 소용돌이)가 탄퍼짐 각도 100도로 3개 발사됨', effect: { hyperUltPellets: 3, hyperUltSpreadDegrees: 100 } },
  { id: 'mocha_hyper', charId: 'mocha', kind: 'hyper', desc: '하이퍼 차지 발동 중 재장전 속도 25% 증가', effect: { hyperReloadMult: 1.25 } },
  // 똥파리
  { id: 'ddongpari_basic', charId: 'ddongpari', kind: 'basic', desc: '기본공격(똥 날리기)을 충전하는 동안 이동속도가 감소하지 않음', effect: { basicNoChargeSlow: true } },
  { id: 'ddongpari_gadget', charId: 'ddongpari', kind: 'gadget', desc: '가젯(폭탄 똥)의 폭발 범위 30% 증가', effect: { gadgetRadiusMult: 1.3 } },
  { id: 'ddongpari_hyper', charId: 'ddongpari', kind: 'hyper', desc: '하이퍼 차지 발동 중 궁극기(가시 발사)의 크기가 50% 증가 + 탄퍼짐 각도 45도로 5발 발사', effect: { hyperUltRadiusMult: 1.5, hyperUltPellets: 5, hyperUltSpreadDegrees: 45 } },
  // 보들보들 민물고기
  { id: 'minmulgogi_basic', charId: 'minmulgogi', kind: 'basic', desc: '기본공격(파닥 돌진/점프)으로 적을 맞히면 즉시 체력 500 회복 (공격 한 번에 한 번만)', effect: { basicHitHeal: 500 } },
  { id: 'minmulgogi_gadget', charId: 'minmulgogi', kind: 'gadget', desc: '가젯(분노의 파닥)을 발동하면 모든 아군의 이동속도도 같이 빨라짐', effect: { gadgetTeamSpeed: true } },
  { id: 'minmulgogi_hyper', charId: 'minmulgogi', kind: 'hyper', desc: '하이퍼 차지 발동 중 기본공격 점프의 범위가 15% 증가', effect: { hyperJumpRadiusMult: 1.15 } },
  // 나이
  { id: 'nai_basic', charId: 'nai', kind: 'basic', desc: '기본공격(실내화) 폭발에 자신이 맞으면 벽을 무시하고 점프', effect: { selfBlastWallJump: true } },
  { id: 'nai_gadget', charId: 'nai', kind: 'gadget', desc: '가젯(반사 방어막)이 유지되는 동안 이동속도 20% 증가', effect: { reflectSpeedMult: 1.2 } },
  { id: 'nai_hyper', charId: 'nai', kind: 'hyper', desc: '하이퍼 차지 지속시간 3초 증가 + 발동 중 기본공격 폭발 범위 20% 증가, 궁극기 충전 속도 50% 증가 + 궁극기(슛)를 적에게 맞추면 즉시 궁극기 게이지 40% 충전', effect: { hyperDurationBonusSec: 3, hyperBasicBlastMult: 1.2, hyperUltChargeMult: 1.5, ultHitCharge: 40 } },
  // 근수니
  { id: 'geunsuni_basic', charId: 'geunsuni', kind: 'basic', desc: '기본공격 가시 3개 중 가운데 가시가 벽을 통과', effect: { centerThornPierceWalls: true } },
  { id: 'geunsuni_gadget', charId: 'geunsuni', kind: 'gadget', desc: '가젯(순간이동)을 쓴 뒤 1초 동안 은신', effect: { teleportStealthSec: 1 } },
  { id: 'geunsuni_hyper', charId: 'geunsuni', kind: 'hyper', desc: '하이퍼 차지 발동 중에 쓴 궁극기(중력 덩어리)가 블랙홀 범위에 닿는 벽을 빨아들여 없앰', effect: { hyperBlackholeBreakWalls: true } },
  // 수
  { id: 'su_basic', charId: 'su', kind: 'basic', desc: '기본공격(쌍권총 연사) 총알 6발을 모두 맞히면 즉시 체력 500 회복', effect: { allHitHeal: 500 } },
  { id: 'su_gadget', charId: 'su', kind: 'gadget', desc: '가젯(관통탄)이 벽을 통과하는 대신 벽을 부수면서 지나감 (부서진 벽은 경기가 끝날 때까지 사라짐)', effect: { gadgetBreakWalls: true } },
  { id: 'su_hyper', charId: 'su', kind: 'hyper', desc: '하이퍼 차지 발동 중 이동속도가 추가로 10% 증가', effect: { hyperSpeedMult: 1.1 } },
  // 변태
  { id: 'byuntae_basic', charId: 'byuntae', kind: 'basic', desc: '기본공격(가스) 직선 범위(폭) 10% 증가', effect: { basicRadiusMult: 1.1 } },
  { id: 'byuntae_gadget', charId: 'byuntae', kind: 'gadget', desc: '가젯을 사용하면 즉시 3초 동안 받는 피해가 20% 감소하는 임시 보호막을 얻음', effect: { gadgetShieldTakenMult: 0.8, gadgetShieldSec: 3 } },
  { id: 'byuntae_hyper', charId: 'byuntae', kind: 'hyper', desc: '하이퍼 차지 지속시간 2초 증가 + 발동 중 기본공격 3갈래 발사, 궁극기 충돌 피해 2배', effect: { hyperDurationBonusSec: 2, hyperBasicPellets: 3, hyperRideDamageMult: 2 } },
  // 미지의 돌
  { id: 'dol_basic', charId: 'dol', kind: 'basic', desc: '기본공격(돌 던지기)을 사용할 때마다 즉시 체력 150 회복', effect: { basicHealAmount: 150 } },
  { id: 'dol_gadget', charId: 'dol', kind: 'gadget', desc: '가젯(충격파)으로 밀친 적의 이동속도를 1초 동안 20% 감소', effect: { gadgetPushSlowMult: 0.8, gadgetPushSlowSec: 1 } },
  { id: 'dol_hyper', charId: 'dol', kind: 'hyper', desc: '하이퍼 차지 발동 중 이동속도 20% 증가', effect: { hyperSpeedMult: 1.2 } },
].map((b) => ({ ...b, name: BUFFY_KIND_NAMES[b.kind] }));
function buffyById(id) { return BUFFY_CATALOG.find((b) => b.id === id) || null; }
function ownedBuffiesOf(u) { // 보유한 버피 id 목록 (카탈로그에 없는 값/중복은 무시)
  return [...new Set(((u && Array.isArray(u.buffies)) ? u.buffies : []).filter((id) => typeof id === 'string' && buffyById(id)))];
}
function buffyCatalogPublic() {
  return BUFFY_CATALOG.map((b) => ({ id: b.id, charId: b.charId, charName: CHARACTERS[b.charId] ? CHARACTERS[b.charId].name : b.charId, kind: b.kind, name: b.name, desc: b.desc }));
}

// 캐릭터에 장착된 기어들의 효과 합계 (최대 장착 수까지만 인정)
function gearBonusOf(u, charId) {
  // reloadSpeed: 재장전 속도 증가율(덧셈) / fullHpTakenMult: 체력이 가득 찰 때 받는 피해 배율(곱셈, 1 = 효과 없음) / lowHpDamageBonus: 체력 50% 이하일 때 공격력 증가율(덧셈) / fullAmmoRangeBonus: 탄창이 가득(3개)일 때 사거리 증가율(덧셈)
  const total = { reloadSpeed: 0, fullHpTakenMult: 1, lowHpDamageBonus: 0, fullAmmoRangeBonus: 0, healBonus: 0, startShield: 0, ultChargeBonus: 0, projectileSpeedBonus: 0, lowHpSpeedBonus: 0, chainDamageBonus: 0, damageTakenUltCharge: 0, gadgetCooldownSec: 0, bandageHeal: 0, ultStealthSec: 0, lifesteal: 0, hyperDurationBonusSec: 0, maxAmmoBonus: 0, moveSpeedMult: 1, buffyBasicRadiusMult: 1, buffyGadgetSlowMult: 1, buffyGadgetSlowSec: 0, buffyHyperUltRadiusMult: 1, buffyBasicSpeedMult: 1, buffyBasicSpeedSec: 0, buffyGadgetShieldMult: 1, buffyGadgetShieldSec: 0, buffyBasicPoolLifeBonus: 0, buffyGadgetReloadMult: 1, buffyGadgetReloadSec: 0, buffyHyperUltSpeedMult: 1, buffyAllHitSpeedMult: 1, buffyAllHitSpeedSec: 0, buffyAuraSlowMult: 1, buffyAuraRadius: 0, buffyHyperSpreadDegrees: 0, buffyHitSpeedMult: 1, buffyHitSpeedSec: 0, buffyHyperTakenMult: 1, buffyBounceDamageMult: 1, buffyGadgetPierce: false, buffyHyperProjRadiusMult: 1, buffyBasicProjSpeedMult: 1, buffyShieldOnKnock: false, buffyHyperRegenAmount: 0, buffyHyperRegenInterval: 0.5, buffyBasicSelfHeal: 0, buffyGadgetTeamRegenAmount: 0, buffyGadgetTeamRegenInterval: 0.5, buffyGadgetTeamRegenSec: 0, buffyHyperTeamReloadMult: 1, buffyHyperReloadMult: 1, buffyBasicWindupSec: 0, buffyGadgetChargeSec: 0, buffyDashGuardMult: 1, buffyDashGuardSec: 0, buffyGadgetSpeedMult: 1, buffyGadgetSpeedSec: 0, buffyHyperKillReload: false, buffyBasicHeal: 0, buffyPushSpeedMult: 1, buffyPushSpeedSec: 0, buffyHyperMaxChickens: 1, buffyBasicSlowMult: 1, buffyBasicSlowSec: 0, buffyUltHitCharge: 0, buffyDelayGuardMult: 1, buffyBasicRangeMult: 1, buffyAuraReloadMult: 1, buffyAuraDuringGuard: false, buffyHyperWallPass: false, buffyBasicNoChargeSlow: false, buffyGadgetRadiusMult: 1, buffyBasicHitHeal: 0, buffyGadgetTeamSpeed: false, buffyHyperJumpRadiusMult: 1, buffyAllHitHeal: 0, buffyGadgetBreakWalls: false, buffyHyperSpeedMult: 1, buffyBasicMaxAmmo: 0, buffyGadgetSelfHeal: 0, buffyHyperTeleportBlastDamage: 0, buffyHyperTeleportBlastRadius: 0, buffySelfBlastWallJump: false, buffyReflectSpeedMult: 1, buffyHyperBasicBlastMult: 1, buffyHyperUltChargeMult: 1, buffyCenterThornPierce: false, buffyTeleportStealthSec: 0, buffyHyperBlackholeBreakWalls: false };
  const seenGearIds = new Set(); // 같은 기어는 한 캐릭터에 한 번만 효과 적용 (이전 데이터의 중복 장착 대비)
  for (const g of ownedGearsOf(u).filter((x) => x.charId === charId).filter((x) => !seenGearIds.has(x.gearId) && seenGearIds.add(x.gearId)).slice(0, gearMaxFor(u, charId))) {
    if (!gearAllowedOn(g.gearId, charId)) continue; // 장착할 수 없는 캐릭터에 (잘못) 붙어 있어도 효과는 적용하지 않음
    const eff = gearById(g.gearId).effect || {};
    total.maxAmmoBonus += eff.maxAmmoBonus || 0;
    if (eff.moveSpeedMult) total.moveSpeedMult *= eff.moveSpeedMult;
    total.reloadSpeed += eff.reloadSpeed || 0;
    if (eff.fullHpDamageReduction) total.fullHpTakenMult *= 1 - eff.fullHpDamageReduction;
    total.lowHpDamageBonus += eff.lowHpDamageBonus || 0;
    total.fullAmmoRangeBonus += eff.fullAmmoRangeBonus || 0;
    total.healBonus += eff.healBonus || 0;
    total.startShield += eff.startShield || 0;
    total.ultChargeBonus += eff.ultChargeBonus || 0;
    total.projectileSpeedBonus += eff.projectileSpeedBonus || 0;
    total.lowHpSpeedBonus += eff.lowHpSpeedBonus || 0;
    total.ultStealthSec = Math.max(total.ultStealthSec, eff.ultStealthSec || 0);
    total.bandageHeal = Math.max(total.bandageHeal, eff.bandageHeal || 0); // 한 번만 발동하므로 겹치지 않음
    total.damageTakenUltCharge += eff.damageTakenUltCharge || 0;
    total.lifesteal += eff.lifesteal || 0;
    total.hyperDurationBonusSec += eff.hyperDurationBonusSec || 0;
    if (eff.gadgetCooldownSec > 0) total.gadgetCooldownSec = total.gadgetCooldownSec > 0 ? Math.min(total.gadgetCooldownSec, eff.gadgetCooldownSec) : eff.gadgetCooldownSec;
    total.chainDamageBonus = Math.max(total.chainDamageBonus, eff.chainDamageBonus || 0); // 겹쳐서 커지지 않음
  }
  // 버피: 이 캐릭터의 전용 버피를 가지고 있으면 효과 적용
  for (const id of ownedBuffiesOf(u)) {
    const bf = buffyById(id);
    if (!bf || bf.charId !== charId) continue;
    const e = bf.effect || {};
    if (e.basicRadiusMult) total.buffyBasicRadiusMult *= e.basicRadiusMult;
    if (e.gadgetSlowMult) { total.buffyGadgetSlowMult = e.gadgetSlowMult; total.buffyGadgetSlowSec = e.gadgetSlowSec || 1; }
    if (e.hyperDurationBonusSec) total.hyperDurationBonusSec += e.hyperDurationBonusSec;
    if (e.hyperUltRadiusMult) total.buffyHyperUltRadiusMult *= e.hyperUltRadiusMult;
    if (e.basicEdgeFlat) { total.buffyEdgeFlat = e.basicEdgeFlat; total.buffyEdgeFrom = e.basicEdgeFrom; } // 버피(기본공격, 짭새): 사거리 끝 추가 피해
    if (e.stealthSpeedMult) total.buffyStealthSpeedMult = e.stealthSpeedMult; // 버피(가젯, 짭새): 은신 중 이동속도
    if (e.basicSpeedMult) { total.buffyBasicSpeedMult = e.basicSpeedMult; total.buffyBasicSpeedSec = e.basicSpeedSec || 0.2; }
    if (e.basicPoolLifeBonusSec) total.buffyBasicPoolLifeBonus += e.basicPoolLifeBonusSec;
    if (e.allHitSpeedMult) { total.buffyAllHitSpeedMult = e.allHitSpeedMult; total.buffyAllHitSpeedSec = e.allHitSpeedSec || 2; }
    if (e.gadgetAuraSlowMult) { total.buffyAuraSlowMult = e.gadgetAuraSlowMult; total.buffyAuraRadius = e.gadgetAuraRadius || 100; }
    if (e.hyperSpreadDegrees) total.buffyHyperSpreadDegrees = e.hyperSpreadDegrees;
    if (e.hyperBasicPellets) total.buffyHyperBasicPellets = e.hyperBasicPellets; // 버피(하이퍼차지, 변태): 기본공격 갈래 수
    if (e.hyperRideDamageMult) total.buffyHyperRideMult = e.hyperRideDamageMult; // 버피(하이퍼차지, 변태): 역 이동 충돌 피해 배율
    if (e.gadgetReloadBoostMult) { total.buffyGadgetReloadMult = e.gadgetReloadBoostMult; total.buffyGadgetReloadSec = e.gadgetReloadBoostSec || 2; }
    if (e.hyperUltSpeedMult) total.buffyHyperUltSpeedMult *= e.hyperUltSpeedMult;
    if (e.basicHitSpeedMult) { total.buffyHitSpeedMult = e.basicHitSpeedMult; total.buffyHitSpeedSec = e.basicHitSpeedSec || 0.2; }
    if (e.hyperTakenMult) total.buffyHyperTakenMult *= e.hyperTakenMult;
    if (e.shoeSlowMult) { total.buffyShoeSlowMult = e.shoeSlowMult; total.buffyShoeSlowSec = e.shoeSlowSec || 1; } // 버피(기본공격, 해물파전): 신발에 맞은 적 감속
    if (e.ultGadgetCdReduce) total.buffyUltGadgetCdReduce = e.ultGadgetCdReduce; // 버피(가젯, 해물파전): 궁극기를 쓰면 가젯 쿨타임 감소(초)
    if (e.bounceDamageMult) total.buffyBounceDamageMult *= e.bounceDamageMult;
    if (e.gadgetPierce) total.buffyGadgetPierce = true;
    if (e.hyperProjRadiusMult) total.buffyHyperProjRadiusMult *= e.hyperProjRadiusMult;
    if (e.gadgetShieldTakenMult) { total.buffyGadgetShieldMult = e.gadgetShieldTakenMult; total.buffyGadgetShieldSec = e.gadgetShieldSec || 2; total.buffyShieldOnKnock = !!e.gadgetShieldOnKnockback; } // gadgetShieldOnKnockback: 가젯을 쓰는 순간이 아니라 가젯으로 적을 밀친 뒤에 보호막이 생김
    if (e.basicProjSpeedMult) total.buffyBasicProjSpeedMult *= e.basicProjSpeedMult;
    if (e.hyperRegenAmount) { total.buffyHyperRegenAmount = e.hyperRegenAmount; total.buffyHyperRegenInterval = e.hyperRegenIntervalSec || 0.5; }
    if (e.basicSelfHeal) total.buffyBasicSelfHeal += e.basicSelfHeal;
    if (e.gadgetTeamRegenAmount) { total.buffyGadgetTeamRegenAmount = e.gadgetTeamRegenAmount; total.buffyGadgetTeamRegenInterval = e.gadgetTeamRegenIntervalSec || 0.5; total.buffyGadgetTeamRegenSec = e.gadgetTeamRegenSec || 5; }
    if (e.hyperTeamReloadMult) total.buffyHyperTeamReloadMult *= e.hyperTeamReloadMult;
    if (e.maxAmmoBonus) total.maxAmmoBonus += e.maxAmmoBonus; // 버피(기본공격, 모카): 탄창 수 증가 (기어 '큰 탄창'과 같은 값을 써서 플레이어 생성 시 maxAmmo/ammo 에 반영됨)
    if (e.basicDashGuardMult) { total.buffyDashGuardMult = e.basicDashGuardMult; total.buffyDashGuardSec = e.basicDashGuardSec || 0.25; } // 버피(기본공격, 꽈리): 돌진이 끝난 뒤 잠깐 받는 피해 감소
    if (e.gadgetSpeedMult) { total.buffyGadgetSpeedMult = e.gadgetSpeedMult; total.buffyGadgetSpeedSec = e.gadgetSpeedSec || 1.5; } // 버피(가젯, 꽈리): 쌈장 변신이 끝난 뒤 잠깐 이동속도 증가
    if (e.basicHitSlowMult) { total.buffyBasicSlowMult = e.basicHitSlowMult; total.buffyBasicSlowSec = e.basicHitSlowSec || 0.5; } // 버피(기본공격, 진우Park): 맞은 적의 이동속도를 잠깐 낮춤
    if (e.basicDelayGuardMult) total.buffyDelayGuardMult = e.basicDelayGuardMult; // 버피(기본공격, 중간): 발동을 기다리는 동안 받는 피해 배율
    if (e.basicRangeMult) total.buffyBasicRangeMult *= e.basicRangeMult; // 버피(기본공격, 중간): 기본공격 사거리 배율
    if (e.gadgetAuraReloadMult) total.buffyAuraReloadMult = e.gadgetAuraReloadMult; // 버피(가젯, 중간): 주변 적의 재장전 속도 배율
    if (e.gadgetAuraDuringGuard) total.buffyAuraDuringGuard = true; // 버피(가젯, 중간): 보호막 대신 '질주 보호막'이 유지되는 동안 효과 유지
    if (e.hyperWallPass) total.buffyHyperWallPass = true; // 버피(하이퍼차지, 중간): 하이퍼 차지 발동 중 벽 통과
    if (e.ultHitCharge) total.buffyUltHitCharge += e.ultHitCharge; // 버피(하이퍼차지, 진우Park): 궁극기(착지)가 적에게 맞으면 즉시 궁극기 게이지 충전(%)
    if (e.gadgetPushSlowMult) { total.buffyPushSlowMult = e.gadgetPushSlowMult; total.buffyPushSlowSec = e.gadgetPushSlowSec || 1; } // 버피(가젯, 미지의 돌): 밀친 적 감속
    if (e.basicHealAmount) total.buffyBasicHeal += e.basicHealAmount; // 버피(기본공격, 엑헤): 기본공격을 쓸 때마다 즉시 체력 회복
    if (e.gadgetPushSpeedMult) { total.buffyPushSpeedMult = e.gadgetPushSpeedMult; total.buffyPushSpeedSec = e.gadgetPushSpeedSec || 0.5; } // 버피(가젯, 엑헤): 적을 밀쳐낸 뒤 잠깐 이동속도 증가
    if (e.hyperMaxChickens) total.buffyHyperMaxChickens = Math.max(total.buffyHyperMaxChickens, e.hyperMaxChickens); // 버피(하이퍼차지, 엑헤): 하이퍼 차지 중 동시에 둘 수 있는 닭 수
    if (e.hyperKillReload) total.buffyHyperKillReload = true; // 버피(하이퍼차지, 꽈리): 하이퍼 차지 발동 중 적을 처치하면 탄창 전부 재장전
    if (e.gadgetChargeTimeSec) total.buffyGadgetChargeSec = e.gadgetChargeTimeSec; // 버피(가젯, 보배): 보조배터리 충전의 무방비(충전) 시간(초)
    if (e.basicWindupSec) total.buffyBasicWindupSec = e.basicWindupSec; // 버피(기본공격, 업할): 체력이 가득 찼을 때의 선딜(초)
    if (e.comboPartialReloadSec) total.buffyPartialReloadSec = e.comboPartialReloadSec; // 버피(기본공격, 시스템): 1·2번 탄창은 이 시간(초)마다 1개씩 재장전
    if (e.gadgetUltCharge) total.buffyGadgetUltCharge = (total.buffyGadgetUltCharge || 0) + e.gadgetUltCharge; // 버피(가젯, 시스템): 가젯으로 적을 맞히면 궁극기 게이지 충전(%)
    if (e.hyperUltPellets) { total.buffyHyperUltPellets = e.hyperUltPellets; total.buffyHyperUltSpreadDegrees = e.hyperUltSpreadDegrees || 0; } // 버피(하이퍼차지, 시스템): 하이퍼 중 궁극기 발사 수/탄퍼짐 각도
    if (e.basicHitHeal) total.buffyBasicHitHeal += e.basicHitHeal; // 버피(기본공격, 보들보들 민물고기): 기본공격으로 적을 맞히면 즉시 회복
    if (e.gadgetTeamSpeed) total.buffyGadgetTeamSpeed = true; // 버피(가젯, 보들보들 민물고기): 가젯 발동 시 아군도 이동속도 증가
    if (e.hyperJumpRadiusMult) total.buffyHyperJumpRadiusMult *= e.hyperJumpRadiusMult; // 버피(하이퍼차지, 보들보들 민물고기): 하이퍼 중 기본공격 점프 범위 배율
    if (e.allHitHeal) total.buffyAllHitHeal += e.allHitHeal; // 버피(기본공격, 수): 한 번에 나간 총알을 모두 맞히면 즉시 회복
    if (e.gadgetBreakWalls) total.buffyGadgetBreakWalls = true; // 버피(가젯, 수): 가젯 총알이 벽을 부수며 지나감
    if (e.hyperSpeedMult) total.buffyHyperSpeedMult *= e.hyperSpeedMult; // 버피(하이퍼차지, 수): 하이퍼 중 이동속도 추가 배율
    if (e.basicNoChargeSlow) total.buffyBasicNoChargeSlow = true; // 버피(기본공격, 똥파리): 충전 중 이동속도 감소 없음
    if (e.gadgetRadiusMult) total.buffyGadgetRadiusMult *= e.gadgetRadiusMult; // 버피(가젯, 똥파리): 가젯 폭발 범위 배율
    if (e.hyperReloadMult) total.buffyHyperReloadMult *= e.hyperReloadMult; // 버피(하이퍼차지, 모카): 발동 중 자신의 재장전 속도 배율
    if (e.basicMaxAmmo) total.buffyBasicMaxAmmo = Math.max(total.buffyBasicMaxAmmo, e.basicMaxAmmo); // 버피(기본공격, 배추): 탄창 수를 이 값으로 (배추는 탄창 수가 고정이라 기어 '큰 탄창' 대신 따로 처리)
    if (e.selfBlastWallJump) total.buffySelfBlastWallJump = true; // 버피(기본공격, 나이): 자기 폭발에 맞으면 벽을 넘어 점프
    if (e.reflectSpeedMult) total.buffyReflectSpeedMult = e.reflectSpeedMult; // 버피(가젯, 나이): 반사 방어막 중 이동속도 증가
    if (e.hyperBasicBlastMult) total.buffyHyperBasicBlastMult = e.hyperBasicBlastMult; // 버피(하이퍼차지, 나이): 하이퍼 중 기본공격 폭발 범위
    if (e.hyperUltChargeMult) total.buffyHyperUltChargeMult = e.hyperUltChargeMult; // 버피(하이퍼차지, 나이): 하이퍼 중 궁극기 충전 속도
    if (e.centerThornPierceWalls) total.buffyCenterThornPierce = true; // 버피(기본공격, 근수니): 가운데 가시가 벽 통과
    if (e.teleportStealthSec) total.buffyTeleportStealthSec = e.teleportStealthSec; // 버피(가젯, 근수니): 순간이동 후 은신
    if (e.hyperBlackholeBreakWalls) total.buffyHyperBlackholeBreakWalls = true; // 버피(하이퍼차지, 근수니): 블랙홀이 벽을 삭제
    if (e.gadgetSelfHeal) total.buffyGadgetSelfHeal += e.gadgetSelfHeal; // 버피(가젯, 배추): 가젯을 쓰면 즉시 자신의 체력 회복
    if (e.hyperTeleportBlastDamage) { total.buffyHyperTeleportBlastDamage = e.hyperTeleportBlastDamage; total.buffyHyperTeleportBlastRadius = e.hyperTeleportBlastRadius || 200; } // 버피(하이퍼차지, 배추): 하이퍼 중 궁극기로 순간이동하면 도착 지점에서 광역 폭발 (피해는 1레벨 기준)
  }
  // 스타파워: 이 캐릭터에 장착한 스타파워의 효과 (탄창 수는 기어 '큰 탄창'과 같은 값에 더해져 플레이어 생성 시 반영, 이동속도는 기어 이동속도 배율에 곱해짐)
  const spId = equippedStarPowerOf(u, charId);
  if (spId) {
    const se = starPowerById(spId).effect || {};
    if (se.maxAmmoBonus) total.maxAmmoBonus += se.maxAmmoBonus;
    if (se.moveSpeedMult) total.moveSpeedMult *= se.moveSpeedMult;
    if (se.basicHitSlowMult) { total.buffyBasicSlowMult = se.basicHitSlowMult; total.buffyBasicSlowSec = se.basicHitSlowSec || 1; } // 맞은 적 감속 (버피 '기본공격 감속'과 같은 값을 써서 플레이어 생성 시 반영)
    if (se.nonCharDamageMult) total.nonCharDamageMult = (total.nonCharDamageMult || 1) * se.nonCharDamageMult; // 캐릭터가 아닌 대상에게 주는 피해 배율
    if (se.gateGuardMult) { total.gateGuardMult = se.gateGuardMult; total.gateGuardRadius = se.gateGuardRadius || 100; } // 지기: 자기 팀 문 근처에 있으면 문이 받는 피해 감소
    if (se.basicSpeedRampMax) total.basicSpeedRampMax = se.basicSpeedRampMax; // 지기: 기본공격 탄속이 멀어질수록 빨라짐
    if (se.killHealAmount) total.killHealAmount = (total.killHealAmount || 0) + se.killHealAmount; // 모카: 적을 처치하면 즉시 체력 회복
    if (se.ultDamageMult) total.ultDamageMult = (total.ultDamageMult || 1) * se.ultDamageMult; // 모카: 궁극기로 주는 피해 배율
    if (se.fullAmmoLaunch) { total.starFullLaunchLandDamage = se.fullAmmoLaunchLandDamage || 0; total.starFullLaunchSec = se.fullAmmoLaunchSec || 1; } // 변기통 '헛스윙': 탄창이 가득 찼을 때 기본공격에 맞은 적을 공중에 띄움
    if (se.allyHealMult) total.starAllyHealMult = (total.starAllyHealMult || 1) * se.allyHealMult; // 원효대사 '자비로운 물': 자신을 제외한 아군에게 주는 회복량 배율
    if (se.stealthDamageMult) total.starStealthDamageMult = (total.starStealthDamageMult || 1) * se.stealthDamageMult; // 원효대사 '그림자 수행': 은신 중 주는 피해 배율
    if (se.ultKnockback) { total.starUltKnockback = se.ultKnockback; total.starUltSlowMult = se.ultSlowMult || 1; total.starUltSlowSec = se.ultSlowSec || 2; } // 슈 '충격파 샷건': 궁극기에 맞은 적을 밀쳐내고 느리게 함
    if (se.lowHpSpreadDegrees) { total.starLowHpSpreadDegrees = se.lowHpSpreadDegrees; total.starSpreadLowHpRatio = se.spreadLowHpRatio || 0.3; } // 슈 '위기의 조준': 체력이 낮을 때 기본공격 탄퍼짐 각도 변경
    if (se.firingSpeedMult) total.starFiringSpeedExtra = se.firingSpeedMult / (se.moveSpeedMult || 1); // 수 '달리는 총잡이': 연사 중에는 평소 이동속도 배율에 이 값이 더 곱해져 합쳐서 firingSpeedMult 가 됨
    if (se.edgeDamageMult) { total.starEdgeDamageMult = se.edgeDamageMult; total.starEdgeRatio = se.edgeRangeRatio || 0.8; } // 수 '원거리 사수': 사거리 끝에서 맞으면 추가 피해
    if (se.ultSpeedMult) { total.starUltSpeedMult = se.ultSpeedMult; total.starUltSpeedSec = se.ultSpeedSec || 4; } // 마정원 '착지 질주': 궁극기 착지 후 잠깐 이동속도 증가
    if (se.ultAmmoLoss) total.starUltAmmoLoss = (total.starUltAmmoLoss || 0) + se.ultAmmoLoss; // 마정원 '탄약 파괴': 궁극기에 맞은 적이 탄창을 잃음
    if (se.rideSpeedMult) total.starRideSpeedMult = se.rideSpeedMult; // 변태 '급행열차'
    if (se.rideDamageMult) total.starRideDamageMult = se.rideDamageMult;
    if (se.ultBreakWalls) total.starUltBreakWalls = true; // 보배: 궁극기 폭발이 벽을 파괴
    if (se.hyperTripleShot) { total.starHyperShots = se.hyperTripleShot; total.starHyperShotSpread = se.hyperTripleSpreadDegrees; total.starHyperShotSpeed = se.hyperTripleSpeedMult; } // 보배: 하이퍼 중 기본공격 여러 발
    if (se.viewMult) total.starViewMult = (total.starViewMult || 1) * se.viewMult; // 구지 '매의 눈': 시야 배율 (클라이언트가 카메라 배율을 줄여서 더 넓게 보여줌)
    if (se.basicHitReloadAmmo) total.starHitReload = (total.starHitReload || 0) + se.basicHitReloadAmmo; // 구지 '속사 포격': 기본공격 적중 시 즉시 재장전되는 탄창 수
    if (se.fullAmmoDashMult) total.starFullDashMult = (total.starFullDashMult || 1) * se.fullAmmoDashMult; // 꽈리 '풀파워 돌진': 탄창이 가득 찼을 때 돌진 거리 배율
    if (se.panicSpeedBonus) { total.starPanicSpeedBonus = se.panicSpeedBonus; total.starPanicRatio = se.panicHpRatio || 0.1; total.starPanicSec = se.panicSpeedSec || 1; } // 꽈리 '죽기 살기': 체력이 낮아지면 잠깐 이동속도 증가
    if (se.ultGuardMult) { total.starUltGuardMult = se.ultGuardMult; total.starUltGuardSec = se.ultGuardSec || 1.5; } // 해물파전 '바삭한 방어': 궁극기를 쓰면 잠깐 받는 피해 감소
    if (se.ultHitChargePct) total.starUltHitChargePct = se.ultHitChargePct; // 해물파전 '연쇄 충전': 궁극기로 적을 맞히면 게이지 충전(%)
    if (se.ultGadgetCdReduce) total.starUltGadgetCdReduce = (total.starUltGadgetCdReduce || 0) + se.ultGadgetCdReduce; // 여똥이 '간식 재충전': 궁극기를 쓰면 가젯 쿨타임 감소(초)
    if (se.basicPoolSlowMult) total.starPoolSlowMult = Math.min(total.starPoolSlowMult || 1, se.basicPoolSlowMult); // 여똥이 '끈적한 똥가루': 똥가루 구름에 닿은 적 감속
    if (se.maxTurrets) total.starMaxTurrets = Math.max(total.starMaxTurrets || 1, se.maxTurrets); // 성스럽다 '터렛 증설': 동시에 설치할 수 있는 터렛 수
    if (se.turretHpBonus) total.starTurretHpBonus = (total.starTurretHpBonus || 0) + se.turretHpBonus; // 성스럽다 '강화 장갑': 터렛 체력 증가량
    if (se.lowHpRangeMult) { total.starLowHpRatio = se.lowHpRatio || 0.4; total.starLowHpRangeMult = se.lowHpRangeMult; total.starLowHpKnockbackMult = se.lowHpKnockbackMult || 1; } // 변기통 '강타': 체력이 낮을 때 사거리/밀치는 거리 증가
  }
  return total;
}
function gearShopView(u) {
  const slots = u && Array.isArray(u.gearShop) ? u.gearShop : [];
  if (slots.length !== GEAR_SHOP_SIZE || !slots.every((id) => gearById(id))) return []; // 아직 만들어지지 않음 (상점을 처음 열 때 gearShopInit 으로 만들어짐)
  return slots.map((gearId, slot) => ({ slot, gearId, price: gearPriceOf(gearId) }));
}

const characterInfoCache = new Map();
function buildCharacterInfo(levels) {
  const out = {};
  for (const id in CHARACTERS) {
    const lv = clampLevel(levels && levels[id]);
    const cacheKey = `${id}:${lv}`;
    let info = characterInfoCache.get(cacheKey);
    if (!info) {
      const c = getLeveledCharacter(id, lv);
      info = {
        id,
        name: c.name,
        level: lv,
        maxHp: c.maxHp,
        moveSpeedLabel: MOVE_SPEED_TIERS[getMoveSpeedTier(c)].label, // 캐릭터 카드에 표시할 이동속도 단계
        basic: (() => { const bi = describeBasic(c.basic); if (c.canCrossWater) bi.desc = `[패시브] 물 위를 걸어서 건널 수 있음 (다른 캐릭터는 물을 못 지나감). ${bi.desc}`; return bi; })(),
        ultimate: describeUltimate(c.ultimate),
        gadget: c.gadget ? describeGadget(c.gadget) : null,
        hyper: c.hyper ? describeHyper(c.hyper) : null, // 하이퍼 차지가 있는 캐릭터만 (미남)
      };
      if (c.hwang) { // 당황: 자동 설명 대신 직접 만든 설명 (레벨 수치 반영)
        const h = c.hwang;
        info.basic = { name: c.basic.name, damage: c.basic.damage, desc: `[컨트롤러] "당"으로 시작 (체력 ${fmtNum(c.maxHp)}). 바라보는 방향으로 덩어리를 던져 ${fmtNum(c.basic.damage)} 피해 (사거리 ${rangeOf(c.basic)}). 내 몸이 "황"일 때는 사거리 ${rangeOf(h)}에 ${fmtNum(h.damage)} 피해 총알 ${h.bulletCount}연사 (체력 ${fmtNum(c.maxHp)}).` };
        info.ultimate = { name: c.ultimate.name, desc: '조준 불필요, AI가 조종하는 짝꿍을 불러 같이 싸움. 내가 당이면 황이, 황이면 당이 나옴. 이미 짝꿍이 있으면 사용 불가. 짝꿍이 쓰러지는 건 사망이 아니지만, 내가 쓰러지면 짝꿍이 살아 있어도 사망 판정.' };
        info.gadget = { name: c.gadget.name, desc: `조준 불필요, 즉시 나와 짝꿍의 위치와 몸이 바뀌어 이제 반대쪽으로 플레이. 사용하면 당과 황 모두 체력 ${fmtNum(c.gadget.healAmount)} 회복 (당과 황이 둘 다 있을 때만 사용 가능, ${GADGET_COOLDOWN_SEC}초마다 사용 가능)` };
      }
      characterInfoCache.set(cacheKey, info);
    }
    out[id] = info;
  }
  return out;
}
const DEFAULT_CHARACTER_ID = 'minam';

// ===== 쿠폰(코드) 설정 =====
// 코드 입력창에 이 코드를 입력하면 코인을 받는다. 코드는 대문자로 적고(입력은 대소문자/공백 상관없음),
// 계정당 같은 코드는 한 번만 사용할 수 있다. 코드를 추가/변경하려면 여기만 고치면 된다.
const REDEEM_CODES = {
  'FREE1972': { coins: 200 },
  'SIU1972': { coins: 500 },
  'EVENT1972': { coins: 1500 },
};
function normalizeCode(raw) {
  return String(raw || '').replace(/\s+/g, '').toUpperCase();
}

// ===== 이벤트 설정 =====
// 진행 중인 이벤트는 메인화면에 카드로 뜨고, 계정마다 한 번씩 코인을 받을 수 있다. (신규 가입자도 가입 후 받을 수 있음)
// 이벤트를 끝내려면: enabled 를 false 로 바꾸거나, endsAt 에 종료 시각(예: new Date('2026-10-31T23:59:59+09:00').getTime())을 넣고 재배포.
// 새 이벤트를 추가하려면 id 가 겹치지 않게 항목을 하나 더 적으면 된다. (이미 받은 기록은 id 기준으로 저장되어, id 를 바꾸면 모두 다시 받을 수 있게 됨)
// 보석(gems): 코인과 별개의 재화. 이벤트(gems 항목)로 받고, 지금은 기어 상점 리셋에 쓴다. 이벤트 한 개에 coins 와 gems 를 함께 줄 수 있다.
const GEM_SHOP_RESET_COST = 5; // 기어 상점 리셋 비용(보석)
const EVENTS = [
  { id: 'buffy_key_all_20261218', enabled: true, name: '버피 열쇠 선물', buffyKeys: 1, desc: '모든 유저에게 🔑 버피 열쇠 1개를 선물로 드려요! 버피 상점에서 원하는 버피를 1개 골라 얻을 수 있어요. 계정마다 한 번씩, 새로 가입한 분도 받을 수 있어요.', endsAt: null },
  { id: 'gift_all_20261209', enabled: true, name: '대방출 선물 이벤트', coins: 50000, gems: 100, bling: 15000, desc: '모든 유저에게 🪙 코인 50,000개 + ✨ 블링 15,000개 + 💎 보석 100개를 선물로 드려요! 계정마다 한 번씩, 새로 가입한 분도 받을 수 있어요.', endsAt: null },
  { id: 'bling_20000', enabled: false, name: '2만 블링 선물', coins: 0, gems: 0, bling: 20000, desc: '모든 유저에게 ✨ 블링 20,000개를 선물로 드려요! 버피 상점에서 버피를 10번 뽑을 수 있어요.', endsAt: null },
  { id: 'coin_10000', enabled: false, name: '1만 코인 대방출', coins: 10000, gems: 0, desc: '모든 유저에게 10,000코인을 무료로 드려요!', endsAt: null },
  { id: 'gem_100', enabled: false, name: '보석 대방출', coins: 0, gems: 100, desc: '모든 유저에게 보석 100개를 무료로 드려요! 보석 5개로 기어 상점을 리셋할 수 있어요.', endsAt: null },
  { id: 'anggimochi', enabled: false, name: '앙기모찌', coins: 2000, desc: '모든 유저에게 2,000코인을 무료로 드려요!', endsAt: null },
];
// ===== 🎫 짭브롤 패스 이벤트 =====
// 사람과 하는 모든 모드(1:1, 2:2, 경쟁전, 쏘우다운 등)에서 '사람'을 처치한 킬이 누적되고, 킬 20개마다 1단계씩 오른다.
// AI전 / 훈련장 / 보스전 / AI 짝꿍·소환수 킬은 세지 않는다. 20단계 보상을 받으면 칭호 '앙기모찌'가 지급된다.
// 끝내려면 enabled 를 false 로 바꾸고 재배포 (이미 쌓인 킬/받은 보상/칭호는 그대로 남음).
const TITLES = {
  anggimochi: { id: 'anggimochi', name: '앙기모찌' },
  // 🎄 크리스마스 이벤트 상점 한정 칭호 (눈꽃으로 구매)
  xmas_merry: { id: 'xmas_merry', name: '메리 크리스마스' },
  xmas_snow: { id: 'xmas_snow', name: '눈꽃 수집가' },
};
// 캐릭터 트로피 칭호: 그 캐릭터의 트로피가 TROPHY_TITLE_REQUIRED 이상이 되면 자동으로 지급된다. 한 번 얻으면 트로피가 줄어도 유지된다.
// 칭호는 칭호 설정에서 캐릭터마다 장착한다. (여기 없는 캐릭터는 칭호가 없음)
const TROPHY_TITLE_REQUIRED = 1000;
const CHARACTER_TITLE_NAMES = {
  dalgyalgwisin: '귀신', minam: '스페이스바', jigi: '쥑이네', wonhyo: '썩은물', byeongitong: '뚫어', seongseureopda: '지방이',
  yeoddongi: '손가락에 묻어', bobae: '엄...', ekhe: '달걀노른자', gwari: '쌈장', mocha: '골드커피',
  uphal: 'UP', jinwoopark: 'sodaPOP', system: '올백!', ddongpari: '탱커', nai: '인공지능',
  geunsuni: '여자', jjapsae: '경찰', dol: '알파메일', chacha: '이서서서', guji: '국밥',
  baechu: '63빌딩', jinjeong: 'calm down', jungan: '찢어', minmulgogi: '성대결절', danghwang: '스럽네', syu: '초인', maxim: '펑!', su: '쌍권총', eojun: '마스크 필수', byuntae: '방귀대장', perman: '밧줄 사냥꾼', jibangi: '굴러간다', majeongwon: '철권', haemulpajeon: '바삭바삭',
};
const TROPHY_TITLE_LIST = [];
for (const charId of Object.keys(CHARACTER_TITLE_NAMES)) {
  const id = `trophy${TROPHY_TITLE_REQUIRED}_${charId}`;
  TITLES[id] = { id, name: CHARACTER_TITLE_NAMES[charId], charId, requiredTrophies: TROPHY_TITLE_REQUIRED };
  TROPHY_TITLE_LIST.push(TITLES[id]);
}
// 아직 못 받았지만 조건(캐릭터 트로피 1000 이상)을 채운 캐릭터 칭호 id 목록
function missingTrophyTitles(u) {
  const have = (u && u.titles) || [];
  return TROPHY_TITLE_LIST.filter((t) => CHARACTERS[t.charId] && ((u && u.trophies && u.trophies[t.charId]) || 0) >= t.requiredTrophies && !have.includes(t.id)).map((t) => t.id);
}
const PASS = {
  id: 'jjabrol_pass_2026', enabled: true, name: '짭브롤 패스', killsPerLevel: 20,
  rewards: [ // 블링 위주 + 코인/보석. 5·10·15·20단계는 큰 보상
    { bling: 2000, coins: 300 }, { bling: 3000, gems: 5 }, { bling: 3000, coins: 500 }, { bling: 4000, gems: 10 },
    { bling: 5000, coins: 1000, gems: 10 }, { bling: 4000, coins: 600 }, { bling: 5000, gems: 10 }, { bling: 5000, coins: 800 },
    { bling: 6000, gems: 15 }, { bling: 10000, coins: 2000, gems: 30 }, { bling: 6000, coins: 1000 }, { bling: 6000, gems: 15 },
    { bling: 7000, coins: 1200 }, { bling: 7000, gems: 20 }, { bling: 12000, coins: 3000, gems: 40 }, { bling: 8000, coins: 1500 },
    { bling: 8000, gems: 25 }, { bling: 9000, coins: 2000 }, { bling: 10000, gems: 30 }, { bling: 20000, coins: 5000, gems: 100, title: 'anggimochi' },
  ],
};
function passClaimCode(level) { return `PASS:${PASS.id}:${level}`; }
function passView(u) {
  if (!PASS.enabled) return null;
  const maxLevel = PASS.rewards.length;
  const kills = Math.max(0, u.passKills || 0);
  const level = Math.min(maxLevel, Math.floor(kills / PASS.killsPerLevel));
  const claimedList = u.redeemed || [];
  return {
    id: PASS.id, name: PASS.name, killsPerLevel: PASS.killsPerLevel, kills, level, maxLevel,
    rewards: PASS.rewards.map((r, i) => ({ level: i + 1, coins: r.coins || 0, gems: r.gems || 0, bling: r.bling || 0, title: r.title ? (TITLES[r.title] || {}).name || null : null, claimed: claimedList.includes(passClaimCode(i + 1)) })),
  };
}
function titlesView(u) {
  const have = new Set(u.titles || []);
  const locked = TROPHY_TITLE_LIST.filter((t) => CHARACTERS[t.charId] && !have.has(t.id)).map((t) => ({
    id: t.id, name: t.name, charId: t.charId, charName: CHARACTERS[t.charId].name, trophies: Math.min(t.requiredTrophies, (u.trophies && u.trophies[t.charId]) || 0), need: t.requiredTrophies,
  }));
  return { owned: (u.titles || []).filter((id) => TITLES[id]).map((id) => ({ id, name: TITLES[id].name })), equipped: { ...(u.equippedTitles || {}) }, locked };
}
function titleNameOfSocket(sock, charId) {
  const d = sock && sock.data;
  const id = d && d.equippedTitles && d.equippedTitles[charId];
  return id && TITLES[id] ? TITLES[id].name : null;
}
function creditPassKill(match, shooter, target) { // 사람이 사람을 처치했을 때만 패스 킬 +1
  if (!PASS.enabled || !shooter || !target || shooter.id === target.id) return;
  if (match.ai || match.training || match.boss) return;
  if (shooter.isBot || target.isBot || shooter.isCompanion || shooter.minion || target.isDummy) return;
  if (shooter.team === target.team && match.gameMode !== 'showdown') return;
  const key = match.accounts && match.accounts[shooter.id];
  if (!key || !(match.accounts && match.accounts[target.id])) return;
  db.addPassKills(key, 1).catch((e) => console.error('패스 킬 저장 실패', key, e));
}

function eventClaimCode(ev) { return `EVENT:${ev.id}`; } // 받은 기록은 쿠폰 사용 기록(redeemed)에 함께 저장 (유저가 코드창에 직접 입력해서 받을 수는 없음)
function activeEvents() {
  const now = Date.now();
  return EVENTS.filter((e) => e.enabled && (!e.endsAt || now < e.endsAt));
}

// ===== 일일 뽑기 (스타드롭 스타일) =====
// 마지막으로 뽑은 때부터 2시간(DAILY_DRAW_COOLDOWN_MS)이 지나면 다시 뽑을 수 있고, 등급에 따라 50~1,000코인이 나온다.
// 높은 등급일수록 확률(weight)이 낮다. 등급/확률/코인 범위는 이 표만 고치면 된다. (코인은 min~max 사이에서 10 단위로 뽑힘)
// 현재 기대값: 한 번에 평균 약 200코인. 결과는 항상 서버가 정하고, 클라이언트는 연출만 한다.
const DAILY_DRAW_COOLDOWN_MS = 2 * 60 * 60 * 1000; // 뽑기 간격 (2시간). 바꾸려면 이 값만 고치면 된다
const DAILY_DRAW_TIERS = [
  { id: 'rare',      name: '희귀',   min: 50,  max: 100,  weight: 50 },
  { id: 'superrare', name: '초희귀', min: 150, max: 250,  weight: 28 },
  { id: 'epic',      name: '영웅',   min: 300, max: 450,  weight: 14 },
  { id: 'mythic',    name: '신화',   min: 500, max: 700,  weight: 6 },
  { id: 'legendary', name: '전설',   min: 800, max: 1000, weight: 2 },
];
const DAILY_DRAW_TOTAL_WEIGHT = DAILY_DRAW_TIERS.reduce((s, t) => s + t.weight, 0);
const DAILY_DRAW_TIERS_PUBLIC = DAILY_DRAW_TIERS.map((t) => ({ id: t.id, name: t.name, min: t.min, max: t.max, chance: Math.round((t.weight / DAILY_DRAW_TOTAL_WEIGHT) * 1000) / 10 }));
function rollDailyDraw() {
  let r = crypto.randomInt(DAILY_DRAW_TOTAL_WEIGHT);
  let tier = DAILY_DRAW_TIERS[DAILY_DRAW_TIERS.length - 1];
  for (const t of DAILY_DRAW_TIERS) {
    if (r < t.weight) { tier = t; break; }
    r -= t.weight;
  }
  const steps = Math.floor((tier.max - tier.min) / 10);
  return { tier: tier.id, coins: tier.min + 10 * crypto.randomInt(steps + 1) };
}
function dailyDrawView(u) {
  const now = Date.now();
  // 하루 1회 시절의 옛 기록은 뽑은 시각(at)이 없으므로 바로 뽑을 수 있게 둔다
  const last = u.dailyDraw && u.dailyDraw.at ? u.dailyDraw : null;
  const remainingMs = last ? Math.max(0, last.at + DAILY_DRAW_COOLDOWN_MS - now) : 0;
  return {
    available: remainingMs <= 0,
    remainingMs,                    // 다음 뽑기까지 남은 시간(ms). 클라이언트는 받은 시각부터 이 값을 줄여가며 카운트다운한다
    cooldownMs: DAILY_DRAW_COOLDOWN_MS,
    last: last ? { tier: last.tier, coins: last.coins } : null, // 마지막으로 뽑은 결과
    tiers: DAILY_DRAW_TIERS_PUBLIC,
  };
}

// ===== 🍫 빼빼로 데이 이벤트: 빼빼로 강화 뽑기 =====
// 모든 계정에 뽑기 기회 PEPERO_DRAWS(11)번. 1번 뽑을 때 강화를 PEPERO_STEPS(6)번 도전하고, 강화마다 50% 확률로 성공한다.
// 성공 횟수 n 에 따른 코인: 0번=0, 1번=1, 2번=11, 3번=111, ... 6번=111111 (1이 n개 이어진 숫자)
// 이벤트를 끝내려면: enabled 를 false 로 바꾸거나 endsAt 에 종료 시각(예: new Date('2026-11-12T23:59:59+09:00').getTime())을 넣고 재배포.
// 다시 처음부터 열고 싶으면 id 를 바꾸지 말고 코드 키(PEPERO_DB_FIELD)를 바꾸면 모두 다시 11번을 얻는다.
const PEPERO_EVENT = { id: 'pepero_day_2026', enabled: false, endsAt: null }; // 2026-12-09 짭브롤 패스 시작과 함께 종료
const PEPERO_DRAWS = 11;      // 계정당 뽑기 기회
const PEPERO_STEPS = 6;       // 1번 뽑을 때 강화 도전 횟수
const PEPERO_CHANCE_PCT = 50; // 강화 1번 성공 확률(%)
function peperoCoinsFor(successes) { return successes <= 0 ? 0 : Number('1'.repeat(successes)); }
const PEPERO_TABLE = Array.from({ length: PEPERO_STEPS + 1 }, (_, n) => ({ successes: n, coins: peperoCoinsFor(n) }));
function peperoActive() { return !!PEPERO_EVENT.enabled && (!PEPERO_EVENT.endsAt || Date.now() < PEPERO_EVENT.endsAt); }
// 결과는 항상 서버가 정한다. 강화 한 번 한 번의 성공/실패를 모두 알려줘서 클라이언트는 연출만 한다.
function rollPepero() {
  const steps = [];
  let successes = 0;
  for (let i = 0; i < PEPERO_STEPS; i++) {
    const ok = crypto.randomInt(100) < PEPERO_CHANCE_PCT;
    steps.push(ok);
    if (ok) successes++;
  }
  return { steps, successes, coins: peperoCoinsFor(successes) };
}
function peperoView(u) {
  if (!peperoActive()) return null;
  const used = Math.min(PEPERO_DRAWS, (u && u.peperoUsed) || 0);
  return {
    total: PEPERO_DRAWS,
    used,
    remaining: PEPERO_DRAWS - used,
    steps: PEPERO_STEPS,
    chance: PEPERO_CHANCE_PCT,
    earned: (u && u.peperoCoins) || 0, // 이번 이벤트로 지금까지 받은 코인 합계
    table: PEPERO_TABLE,
    endsAt: PEPERO_EVENT.endsAt || null,
  };
}

// ===== 🎄 크리스마스 이벤트 상점 =====
// 새 화폐 🎄 눈꽃: 이벤트 기간 동안 하루에 한 번(한국 시간 자정 기준) XMAS_DAILY_SNOW 개를 메인화면에서 받을 수 있고, 눈꽃으로 상점의 칭호/스킨을 산다.
// 구매한 칭호/스킨은 이벤트가 끝나도 계속 쓸 수 있다. (상점은 endsAt 이후 닫힘)
// 끝내려면: enabled 를 false 로 바꾸거나 endsAt 을 바꾸고 재배포. 가격/품목은 아래 표만 고치면 된다. (id 는 한 번 정하면 바꾸지 말 것)
const XMAS_EVENT = { id: 'xmas_2026', enabled: true, endsAt: new Date('2026-12-31T23:59:59+09:00').getTime() };
const XMAS_DAILY_SNOW = 200; // 하루에 받는 눈꽃 (12/12~12/31 매일 받으면 총 4,000개. 히든 스킨 3종(각 2,500)을 다 사려면 AI 쏘우다운 뽑기권 등으로 눈꽃을 더 모아야 함)
// 🎟️ 쏘우다운(AI전·사람전 공통) 순위별 눈꽃 뽑기권 (1등/2등/3등). 바꾸려면 이 표만 고치면 된다.
const SHOWDOWN_SNOW_TICKETS = [3, 2, 1];
const XMAS_ITEMS = [
  { id: 'xmas_item_merry', kind: 'title', refId: 'xmas_merry', price: 500 },
  { id: 'xmas_item_snow', kind: 'title', refId: 'xmas_snow', price: 1000 },
  { id: 'xmas_item_cookie', kind: 'skin', refId: 'byeongitong_cookie', price: 2500 },
  { id: 'xmas_item_rudolph', kind: 'skin', refId: 'gwari_rudolph', price: 2500 },
  { id: 'xmas_item_santa', kind: 'skin', refId: 'mocha_santa', price: 2500 },
  { id: 'xmas_item_snowman', kind: 'skin', refId: 'jungan_snowman', price: 1500 },
];
function xmasActive() { return !!XMAS_EVENT.enabled && (!XMAS_EVENT.endsAt || Date.now() < XMAS_EVENT.endsAt); }
function xmasDayKey() { return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); } // 한국 시간 기준 오늘 날짜 (YYYY-MM-DD)
// 🎟️ 눈꽃 뽑기: 쏘우다운(AI전·사람전)에서 1등 3장/2등 2장/3등 1장의 뽑기권을 받고, 상점에서 뽑으면 눈꽃 100~1000개가 나온다 (이벤트 기간 중에만).
// 등급/확률/범위는 이 표만 고치면 된다. 눈꽃은 min~max 사이에서 10 단위로 뽑힘. 기대값은 한 번에 평균 약 300개. 결과는 항상 서버가 정한다.
const SNOW_DRAW_TIERS = [
  { id: 'common',    name: '일반', min: 100, max: 200,  weight: 50 },
  { id: 'rare',      name: '희귀', min: 250, max: 400,  weight: 30 },
  { id: 'epic',      name: '영웅', min: 450, max: 600,  weight: 13 },
  { id: 'legendary', name: '전설', min: 650, max: 800,  weight: 5 },
  { id: 'mythic',    name: '신화', min: 850, max: 1000, weight: 2 },
];
const SNOW_DRAW_TOTAL_WEIGHT = SNOW_DRAW_TIERS.reduce((a, t) => a + t.weight, 0);
const SNOW_DRAW_TIERS_PUBLIC = SNOW_DRAW_TIERS.map((t) => ({ id: t.id, name: t.name, min: t.min, max: t.max, chance: Math.round((t.weight / SNOW_DRAW_TOTAL_WEIGHT) * 1000) / 10 }));
function rollSnowDraw() {
  let r = crypto.randomInt(SNOW_DRAW_TOTAL_WEIGHT);
  let tier = SNOW_DRAW_TIERS[SNOW_DRAW_TIERS.length - 1];
  for (const t of SNOW_DRAW_TIERS) {
    if (r < t.weight) { tier = t; break; }
    r -= t.weight;
  }
  const steps = Math.floor((tier.max - tier.min) / 10);
  return { tier: tier.id, tierName: tier.name, snow: tier.min + 10 * crypto.randomInt(steps + 1) };
}
function xmasItemInfo(it, u) {
  if (it.kind === 'skin') {
    const sk = SKINS[it.refId];
    return { id: it.id, kind: 'skin', refId: it.refId, name: sk.name, desc: sk.desc, tier: sk.tier || '', characterId: sk.characterId, price: it.price, owned: (u.skins || []).includes(it.refId) };
  }
  const t = TITLES[it.refId];
  return { id: it.id, kind: 'title', refId: it.refId, name: t.name, desc: '', tier: '', characterId: '', price: it.price, owned: (u.titles || []).includes(it.refId) };
}
function xmasView(u) {
  if (!xmasActive()) return null;
  return {
    snow: u.snow || 0,
    dailyAmount: XMAS_DAILY_SNOW,
    claimedToday: u.snowClaimDay === xmasDayKey(),
    tickets: u.snowTickets || 0, // 🎟️ 눈꽃 뽑기권 (쏘우다운 1~3등)
    drawTiers: SNOW_DRAW_TIERS_PUBLIC,
    endsAt: XMAS_EVENT.endsAt || null,
    items: XMAS_ITEMS.map((it) => xmasItemInfo(it, u)),
  };
}

// ===== 계정 / 코인 / 캐릭터 잠금해제 시스템 =====
// 가격이 0인 캐릭터는 모든 계정이 처음부터 사용할 수 있고, 나머지는 코인으로 잠금해제해야 함 (가격은 여기서 자유롭게 수정)
const CHARACTER_PRICES = {
  dalgyalgwisin: 300,
  minam: 0,
  jigi: 0,
  syu: 100,
  wonhyo: 150,
  byeongitong: 150,
  seongseureopda: 200,
  yeoddongi: 200,
  bobae: 250,
  ekhe: 300,
  gwari: 300,
  mocha: 300,
  uphal: 300,
  jinwoopark: 300,
  system: 300,
  ddongpari: 300,
  nai: 300,
  geunsuni: 300,
  jjapsae: 300,
  dol: 300,
  chacha: 300,
  guji: 300,
  baechu: 300,
  jinjeong: 300,
  jungan: 300,
  minmulgogi: 300,
  danghwang: 300,
  maxim: 300,
  su: 300,
  eojun: 300,
  byuntae: 300,
  perman: 300,
  jibangi: 300,
  majeongwon: 300,
  haemulpajeon: 300,
  gomin: 300,
};
CHARACTER_PRICES[DEFAULT_CHARACTER_ID] = 0; // 기본 캐릭터는 항상 무료 (사용 가능한 캐릭터가 하나도 없는 상황 방지)
function priceOf(id) {
  return Object.prototype.hasOwnProperty.call(CHARACTER_PRICES, id) ? CHARACTER_PRICES[id] : 200; // 가격표에 없는 새 캐릭터의 기본 가격
}
const FREE_CHARACTER_IDS = Object.keys(CHARACTERS).filter((id) => priceOf(id) === 0);
function allPrices() {
  const out = {};
  for (const id in CHARACTERS) out[id] = priceOf(id);
  return out;
}
// ===== 스킨 =====
// 스킨은 외형(발사체 모양)만 바꾸고 성능(피해/속도/사거리/체력 등)은 전혀 바꾸지 않는다.
// visuals: { 원래 발사체 모양: 스킨 적용 시 모양 } - 여기에 적힌 모양만 바뀌고 나머지는 그대로다.
// 새 스킨은 아래에 한 줄(블록)만 추가하면 상점/장착/구매 처리가 자동으로 따라온다.
const SKIN_PRICE = 500;
// 💎 스킨 상점의 코인 → 보석 교환 (한 번에 coins 를 내면 gems 를 받음)
const GEM_EXCHANGE = { coins: 1000, gems: 15 };
// ===== 💎 보석 스킨 (스킨 상점 전용 프리미엄 스킨) =====
// gemPrice 가 있는 스킨은 코인 스킨(캐릭터 선택 화면)이 아니라 '💎 스킨 상점'에서 보석으로만 살 수 있다. 장착은 캐릭터 선택 화면에서 다른 스킨과 똑같이 한다.
const SKINS = {
  byuntae_conductor: {
    id: 'byuntae_conductor', characterId: 'byuntae', name: '폭주 기관장', price: null, gemPrice: 50, premium: true,
    desc: '금빛 기관장 모자와 황동 방독면을 쓴 증기 열차의 지배자! 가스는 보랏빛 증기가 되고, 역은 황금 정거장, 하이퍼 선로는 푸른 불꽃으로 타올라요. (외형만 바뀌고 성능은 그대로예요)',
    visuals: { gasCloud: 'steamCloud' },
  },
  baechu_galaxy: {
    id: 'baechu_galaxy',
    characterId: 'baechu',
    name: '은하 수호자',
    price: null,
    gemPrice: 50,
    premium: true,
    desc: '은하를 품은 배추의 수호자! 별이 흐르는 보랏빛 몸에 수정 잎 왕관을 쓰고, 기본공격은 소용돌이 은하, 궁극기는 고리 두른 행성이 날아가요. 하이퍼 차지 중에는 별의 궤도가 두 겹으로 늘어나요. (외형만 바뀌고 성능은 그대로예요)',
    visuals: { cabbageRing: 'galaxyRing', cabbage: 'ringPlanet' },
  },
  ddongpari_pharaoh: {
    id: 'ddongpari_pharaoh',
    characterId: 'ddongpari',
    name: '황금 스카라베 파라오',
    price: null,
    gemPrice: 50,
    premium: true,
    desc: '태양을 굴리는 신성한 풍뎅이의 왕! 파라오 두건과 청록빛 황금 날개를 두르고, 기본공격은 타오르는 태양 구슬, 궁극기는 황금 창이 날아가요. 하이퍼 차지 중에는 날개가 커지고 태양 후광이 떠올라요. (외형만 바뀌고 성능은 그대로예요)',
    visuals: { poopShot: 'scarabSun', thorn: 'pharaohSpear', poopBomb: 'sunBomb' },
  },
  minam_legend: {
    id: 'minam_legend',
    characterId: 'minam',
    name: '전설의 갑옷',
    price: null,
    gemPrice: 50,
    premium: true,
    desc: '황금빛 문양이 새겨진 전설의 갑옷을 입은 미남! 투구의 붉은 깃털과 어깨 갑옷, 몸을 감싸는 황금 오라가 빛나요. 기본공격은 황금빛 에너지탄, 궁극기는 황금색 덩어리가 날아가요. (외형만 바뀌고 성능은 그대로예요)',
    visuals: { rifleBullet: 'legendBolt', clown: 'legendOrb' }, // 기본공격 = 황금 에너지탄, 궁극기 = 황금색 덩어리
  },
  system_jiujitsu: {
    id: 'system_jiujitsu',
    characterId: 'system',
    name: '주짓수 챔피언',
    price: null,
    gemPrice: 50,
    premium: true,
    desc: '검은 띠를 두른 전설의 주짓수 챔피언으로 변신! 기본공격 3연타는 1타 날아가는 발차기, 2타 주먹, 3타 활활 타오르는 불주먹이 되고, 궁극기는 불회오리가 휘몰아쳐요. 가젯 점프로 착지하면 주변에서 불꽃 폭발이 일어나요. (외형만 바뀌고 성능은 그대로예요)',
    // sysOrb(1타)를 발 모양으로, sysThrow(2타)를 주먹으로, vortex(3타)를 불주먹으로, bigVortex(궁극기)를 불회오리로, leapLand(가젯 점프 착지)를 불꽃 폭발로 바꿈. 피해/속도/사거리/띄우기/범위는 그대로
    visuals: { sysOrb: 'footKick', sysThrow: 'fist', vortex: 'fireFist', bigVortex: 'fireTornado', leapLand: 'jiujitsuBlast' },
  },
  jigi_storm: {
    id: 'jigi_storm',
    characterId: 'jigi',
    name: '번개 마법사',
    price: null,
    gemPrice: 50,
    premium: true,
    desc: '번개를 부리는 전설의 마법사 지기! 푸른 로브에 뾰족 모자, 지직거리는 번개 지팡이를 들었어요. 기본공격은 전기 덩어리가 날아가고, 궁극기는 정해진 자리마다 하늘에서 번개가 내리꽂혀요. 하이퍼 차지가 발동되면 온몸이 하얗게 빛나는 각성 모습으로 변하고 번개도 훨씬 강렬해져요. (외형만 바뀌고 성능은 그대로예요)',
    visuals: { orb: 'stormOrb', lightning: 'stormStrike' }, // 기본공격 = 전기 덩어리, 궁극기 = 지정된 위치에 내리꽂는 번개
    hyperVisuals: { orb: 'stormOrbHyper', lightning: 'stormStrikeHyper' }, // 하이퍼 차지 발동(각성) 중에는 더 크고 강렬한 모양으로 바뀜
  },
  su_robot: {
    id: 'su_robot',
    characterId: 'su',
    name: '전투 로봇',
    price: SKIN_PRICE,
    desc: '멋진 전투 로봇으로 변신! 기본공격은 번개 총알이 나가고, 가젯은 기계의 팔이 발사되고, 궁극기는 훨씬 강력해 보이는 거대한 번개 총알이 나가요. (외형만 바뀌고 성능은 그대로예요)',
    // rifleBullet(기본공격)을 번개 총알로, suPierceBullet(가젯)을 날아가는 기계 팔로, suBigBullet(궁극기)을 거대한 번개 총알로 바꿈. 피해/속도/사거리/크기는 그대로
    visuals: { rifleBullet: 'robotBolt', suPierceBullet: 'robotArm', suBigBullet: 'robotBigBolt' },
  },
  majeongwon_thug: {
    id: 'majeongwon_thug',
    characterId: 'majeongwon',
    name: '깡패',
    price: null,
    gemPrice: 50,
    premium: true,
    desc: '선글라스에 흉터, 금목걸이까지 두른 동네 깡패로 변신! 기본공격은 황금 너클을 낀 묵직한 주먹이 "퍽!" 하고 날아가고, 궁극기는 거대한 주먹이 내리꽂히며 바닥이 쩍쩍 갈라지는 범위 공격이 돼요. (외형만 바뀌고 성능은 그대로예요)',
    // stab(기본공격 주먹 연출)을 깡패 주먹으로, leapLand(궁극기 착지 연출)를 거대 주먹 내려찍기로 바꿈. 피해/범위/사거리/점프 거리는 그대로
    visuals: { stab: 'thugFist', leapLand: 'thugSlam' },
  },
  dol_banana: {
    id: 'dol_banana',
    characterId: 'dol',
    name: '바나나 차차',
    price: SKIN_PRICE,
    desc: '노랗게 잘 익은 바나나로 변신! 기본공격은 바나나가 날아가다 사거리 끝에서 5갈래의 바나나 조각으로 갈라지고, 궁극기는 바나나 껍질이 미끄러지듯 돌진해요. 가젯을 쓰면 사방으로 바나나가 발사되며 주변의 적을 밀쳐내요. (외형만 바뀌고 성능은 그대로예요)',
    // stone(돌)을 바나나로, stoneShard(갈라진 조각)를 바나나 조각으로, stoneRush(돌진 연출)를 바나나 미끄럼 돌진으로, shockwave(가젯 연출)를 사방으로 발사되는 바나나로 바꿈. 피해/속도/사거리/밀치기 범위는 그대로
    visuals: { stone: 'banana', stoneShard: 'bananaPiece', stoneRush: 'bananaRush', shockwave: 'bananaBurst' },
  },
  minam_ninja: {
    id: 'minam_ninja',
    characterId: 'minam',
    name: '닌자',
    price: SKIN_PRICE,
    desc: '기본공격은 표창, 궁극기는 수리검이 나가요. (외형만 바뀌고 성능은 그대로예요)',
    visuals: { rifleBullet: 'shuriken', clown: 'bigShuriken' },
  },
  jigi_chicken: {
    id: 'jigi_chicken',
    characterId: 'jigi',
    name: '문치킨',
    price: SKIN_PRICE,
    desc: '기본공격은 구슬 대신 치킨을 던지고, 궁극기는 번개 대신 치킨이 떨어져요. 치킨집 사장님으로 변신! (외형만 바뀌고 성능은 그대로예요)',
    // 발사체 모양(orb)과 궁극기 번개 이펙트(lightning)를 치킨으로 바꿈
    visuals: { orb: 'chickenThrow', lightning: 'chickenDrop' },
  },
  syu_superman: {
    id: 'syu_superman',
    characterId: 'syu',
    name: '슈퍼맨',
    price: SKIN_PRICE,
    desc: '기본공격은 작은 주먹 7개, 궁극기는 큰 주먹 10개가 나가요. 슈퍼맨으로 변신! (외형만 바뀌고 성능은 그대로예요)',
    // 슈의 샷건은 기본공격 펠릿 7개(bullet), 궁극기 큰 총알 10개(slug)가 나간다. 개수/피해/탄퍼짐은 그대로 두고 모양만 주먹으로 바꿈
    visuals: { bullet: 'smallFist', slug: 'bigFist' },
  },
  wonhyo_fire: {
    id: 'wonhyo_fire',
    characterId: 'wonhyo',
    name: '불',
    price: SKIN_PRICE,
    desc: '기본공격은 해골물 대신 화염구가 나가고, 터지면 물웅덩이 대신 불이 활활 타올라요. 붉은 승복의 불꽃 스님으로 변신! (외형만 바뀌고 성능은 그대로예요. 궁극기 은신도 똑같아요)',
    // 발사체 모양(skull)과 터진 뒤 남는 웅덩이 모양(skullWater)을 불로 바꿈. 피해/회복/범위/지속시간은 그대로
    visuals: { skull: 'fireball', skullWater: 'firePool' },
  },
  byeongitong_hero: {
    id: 'byeongitong_hero',
    characterId: 'byeongitong',
    name: '용사',
    price: SKIN_PRICE,
    desc: '기본공격은 뚫어뻥 대신 멋진 검을 휘둘러 번쩍이는 검기를 그리고, 변기 돌진은 검을 앞세운 푸른 돌진 베기로 바뀌어요. 검사의 모습으로 변신! (외형만 바뀌고 성능은 그대로예요)',
    // 근접 공격 연출(plunger)을 검 휘두르기로 바꿈. 돌진 연출과 겉모습은 클라이언트의 스킨 외형(SKIN_LOOKS)이 담당. 피해/범위/넉백/돌진 성능은 그대로
    visuals: { plunger: 'heroSword' },
  },
  byeongitong_cookie: {
    id: 'byeongitong_cookie',
    characterId: 'byeongitong',
    name: '쿠키 왕자',
    price: null,
    eventOnly: true, // 🎄 크리스마스 이벤트 상점에서 눈꽃으로만 살 수 있음 (코인/보석 상점에는 안 나옴)
    tier: 'hidden',  // 히든 등급
    desc: '[히든] 겉모습이 쿠키 왕자로 변해요! 금빛 왕관과 하얀 털 망토를 두른 쿠키 왕자가 기본공격으로 쿠키로 만든 크리스마스 트리를 휘두르고, 궁극기 돌진은 눈송이와 사탕 지팡이가 휘날리는 크리스마스 돌진이 돼요. 하이퍼 차지가 발동되면 표정이 화난 표정으로 바뀌어요. (외형만 바뀌고 성능은 그대로예요)',
    // 근접 공격 연출(plunger)을 쿠키 트리 휘두르기로 바꿈. 겉모습/돌진 연출/화난 표정은 클라이언트의 스킨 외형(SKIN_LOOKS)이 담당. 피해/범위/넉백/돌진 성능은 그대로
    visuals: { plunger: 'cookieTree' },
  },
  seongseureopda_poop: {
    id: 'seongseureopda_poop',
    characterId: 'seongseureopda',
    name: '똥',
    price: SKIN_PRICE,
    desc: '겉모습이 똥으로 변해요! 기본공격과 가젯은 칼/총알 대신 화살촉이 똥인 화살이 나가고, 궁극기로 설치하는 터렛은 변기통이 돼요. (외형만 바뀌고 성능은 그대로예요)',
    // knife(기본공격), sniperBullet(가젯)을 똥 화살로, turret(궁극기 터렛)을 변기통으로 바꿈. 피해/속도/사거리/체력은 그대로
    visuals: { knife: 'poopArrow', sniperBullet: 'poopArrow', turret: 'toiletTurret' },
  },
  bobae_jinsoon: {
    id: 'bobae_jinsoon',
    characterId: 'bobae',
    name: '진순',
    price: SKIN_PRICE,
    desc: '순한맛 라면으로 변신! 기본공격은 보배 대신 라면 스프가 날아가고, 궁극기는 폭탄 대신 보글보글 물이 끓는 냄비가 나와 뜨거운 물이 퍼져요. (외형만 바뀌고 성능은 그대로예요)',
    // bobae(기본공격 발사체)를 라면 스프 봉지로, bobaeBomb(궁극기 설치물)을 끓는 냄비로 바꿈. 피해/속도/사거리/범위/지속시간은 그대로
    visuals: { bobae: 'ramenSoup', bobaeBomb: 'ramenPot' },
  },
  bobae_holyknight: {
    id: 'bobae_holyknight',
    characterId: 'bobae',
    name: '성광 기사',
    price: null,
    gemPrice: 200, // 💎 스킨 상점 전용 (보석 200개)
    premium: true,
    desc: '금빛 갑옷과 붉은 망토를 두른 빛의 영웅으로 변신! 기본공격은 눈부신 빛의 보석이 날아가고, 궁극기는 거대한 성검이 땅에 꽂힌 뒤 빛기둥이 솟아올라요. 하이퍼 차지가 발동하면 황금 빛 날개가 펼쳐지고, 가젯을 쓰면 빛이 몸으로 모여들어요. 성능은 그대로이고 겉모습과 효과만 바뀌어요.',
    // bobae(기본공격 발사체)를 빛의 보석으로, bobaeBomb(궁극기 설치물)을 성검으로 바꿈. 피해/속도/사거리/범위/지속시간은 그대로
    visuals: { bobae: 'holyGem', bobaeBomb: 'holySword' },
  },
  gomin_neondoctor: {
    id: 'gomin_neondoctor',
    characterId: 'gomin',
    name: '네온 닥터',
    price: null,
    gemPrice: 100, // 💎 스킨 상점 전용 (보석 100개)
    premium: true,
    desc: '네온빛 미래 도시의 천재 의사로 변신! 형광 바이저와 흰 코트를 입고 의료 드론 2대가 주위를 돌아요. 기본공격은 빛나는 네온 캡슐, 궁극기는 육각형 홀로그램 치료장이 펼쳐지고, 가젯을 쓰면 아군에게 홀로그램 스캔이 지나가요. 성능은 그대로이고 겉모습과 효과만 바뀌어요.',
    // toxicOrb(기본공격)를 네온 캡슐로, healBomb(궁극기 투척물/착지)을 드론 포드/홀로그램 치료장으로, healAura(가젯 연출)를 홀로그램 스캔으로 바꿈. 피해/회복/범위는 그대로
    visuals: { toxicOrb: 'neonCapsule', healBomb: 'neonPod', healAura: 'neonScan' },
  },
  ekhe_poison: {
    id: 'ekhe_poison',
    characterId: 'ekhe',
    name: '독 마법사',
    price: SKIN_PRICE,
    desc: '사악한 독 마법사로 변신! 기본공격은 계란 대신 독이 나가 독이 퍼지고, 궁극기는 닭 대신 검은 고양이가 나와요. (외형만 바뀌고 성능은 그대로예요)',
    // egg(기본공격 발사체)를 독병으로, eggWhite(터진 뒤 퍼지는 흰자)를 독 장판으로, chicken(궁극기 소환수)을 검은 고양이로 바꿈. 피해/범위/지속시간/체력은 그대로
    visuals: { egg: 'poisonVial', eggWhite: 'poisonPool', chicken: 'blackCat' },
  },
  system_mad: {
    id: 'system_mad',
    characterId: 'system',
    name: '미친 과학자',
    price: SKIN_PRICE,
    desc: '헝클어진 머리에 번쩍이는 고글, 하얀 실험 가운을 입은 미친 과학자로 변신! 기본공격 3연타는 1타 반도체 칩, 2타 배터리, 3타 날아가는 기계 3대로 바뀌고, 궁극기는 번개가 휘몰아치는 전기 회오리 바람이 돼요. (외형만 바뀌고 성능은 그대로예요)',
    // sysOrb(1타)를 반도체로, sysThrow(2타)를 배터리로, vortex(3타)를 날아가는 기계로, bigVortex(궁극기)를 전기 회오리로 바꿈. 피해/속도/사거리/띄우기는 그대로
    visuals: { sysOrb: 'chip', sysThrow: 'battery', vortex: 'machine', bigVortex: 'elecTornado' },
  },
  system_comedown: {
    id: 'system_comedown',
    characterId: 'system',
    name: '너 오늘 내려와',
    price: null,
    gemPrice: 100, // 💎 스킨 상점 전용 (보석 100개)
    premium: true,
    tier: 'ultra', // 울트라 전설 스킨 (스킨 상점에서 '울트라 전설' 배지로 표시됨)
    desc: '[울트라 전설] 안경 쓴 여자 선생님의 모습으로 변신! 기본공격 3연타가 1타 A4 용지("2의 거듭제곱"), 2타 반성문처럼 생긴 직사각형 "회복적 성찰문", 3타 "명보" 직사각형으로 바뀌고, 궁극기 소용돌이에는 "내려와" 글씨가 크게 나와요. (외형만 바뀌고 성능은 그대로예요)',
    // 캐릭터 외형 = 여자 선생님(클라이언트 SKIN_LOOKS.system_comedown). sysOrb(1타)를 A4 용지 비율 직사각형 "2의 거듭제곱"으로, sysThrow(2타)를 반성문 모양 직사각형 "회복적 성찰문"으로, vortex(3타)를 "명보" 직사각형으로, bigVortex(궁극기)를 "내려와" 글씨 소용돌이로 바꿈. 피해/속도/사거리/띄우기/판정 크기는 그대로
    visuals: { sysOrb: 'powTwo', sysThrow: 'reflectLetter', vortex: 'myeongbo', bigVortex: 'comeDown' },
  },
  minmulgogi_devil: {
    id: 'minmulgogi_devil',
    characterId: 'minmulgogi',
    name: '악마',
    price: null,
    gemPrice: 50, // 💎 스킨 상점 전용 (보석 50개)
    premium: true,
    desc: '보들보들 민물고기가 뿔과 박쥐 날개, 뾰족한 꼬리를 가진 무시무시한 악마로 변신! 번뜩이는 눈과 송곳니, 몸을 감싸는 검붉은 어둠의 오라가 일렁여요. 기본공격(돌진/점프)을 하면 악마의 기운이 사방으로 퍼져나가요. (외형만 바뀌고 성능은 그대로예요)',
    // dash = 땅에서 돌진할 때 지나간 길에 악마의 기운이 퍼짐, leapLand = 물/덤불에서 점프해 착지하면 악마의 기운이 폭발하듯 퍼짐. 피해/범위/속도는 그대로
    visuals: { dash: 'devilDash', leapLand: 'devilBlast' },
  },
  jjapsae_police: {
    id: 'jjapsae_police',
    characterId: 'jjapsae',
    name: '경찰',
    price: null,
    gemPrice: 50, // 💎 스킨 상점 전용 (보석 50개)
    premium: true,
    desc: '남색 제복에 경찰 모자, 선글라스, 반짝이는 배지를 단 멋진 경찰로 변신! 몸 주위에는 빨강·파랑 경광등이 번쩍이고, 몸을 도는 원도 사이렌 불빛이 돼요. 기본공격은 빨간색 빛이 날아가고, 궁극기 [질주]를 쓰면 경광등 잔상과 폴리스 라인이 길을 따라 펼쳐져요. (외형만 바뀌고 성능은 그대로예요)',
    // thorn(기본공격 가시)을 빨간색 빛으로, ultDash(궁극기 돌진 연출)를 경찰 출동 연출로 바꿈. 피해/속도/사거리/판정 크기는 그대로
    visuals: { thorn: 'redLight', ultDash: 'policeDash' },
  },
  haemulpajeon_monkey: {
    id: 'haemulpajeon_monkey',
    characterId: 'haemulpajeon',
    name: '원숭이',
    price: null,
    gemPrice: 50, // 💎 스킨 상점 전용 (보석 50개)
    premium: true,
    desc: '털북숭이 원숭이로 변신! 기본공격을 쓰면 원숭이가 양손을 휙휙 휘두르고, 사거리 끝에서는 신발 대신 바나나가 날아가요. 궁극기 [연쇄 돌진]을 쓰면 눈이 시뻘게진 원숭이가 발광하며 달려들어요. (외형만 바뀌고 성능은 그대로예요)',
    // kickFoot(기본공격 발차기 연출)을 원숭이 손 휘두르기로, shoe(발차기 끝에서 날아가는 신발)를 바나나로, chainDash/chainHit(궁극기 돌진 궤적/적중 연출)을 발광 연출로 바꿈. 피해/사거리/판정은 그대로
    visuals: { kickFoot: 'monkeyHands', shoe: 'banana', chainDash: 'monkeyRage', chainHit: 'monkeyRageHit' },
  },
  haemulpajeon_kimchi: {
    id: 'haemulpajeon_kimchi',
    characterId: 'haemulpajeon',
    name: '김치전',
    price: null,
    gemPrice: 150,
    premium: true,
    desc: '온몸이 김치로 변신! 기본공격은 신발 대신 배추김치가 날아가고, 가까이에서는 김치전을 날려요. 가젯을 쓰면 김치전이 주위를 돌고, 궁극기를 쓰면 김치 가루가 흩날려요. (외형만 바뀌고 성능은 그대로예요)',
    visuals: { kickFoot: 'kimchiPancake', shoe: 'kimchiLeaf', spinKick: 'kimchiSpin', chainDash: 'kimchiDust', chainHit: 'kimchiDustHit' },
  },
  haemulpajeon_powersuit: {
    id: 'haemulpajeon_powersuit',
    characterId: 'haemulpajeon',
    name: '파워 슈트',
    price: null,
    gemPrice: 100, // 💎 스킨 상점 전용 (보석 100개)
    premium: true,
    desc: '파란색과 은색 파워 슈트를 입은 히어로로 변신! 기본공격을 쓰면 손바닥을 쭉 뻗어 레이저를 쏘고, 사거리 끝에서는 신발 대신 레이저 탄이 날아가요. 궁극기 [연쇄 돌진]을 쓰면 슈퍼 히어로처럼 빛줄기를 남기며 날아가고, 하이퍼 차지가 발동하면 눈부신 에너지 오라와 회전 고리가 몸을 감싸요. 성능은 그대로이고 겉모습과 효과만 바뀌어요.',
    // kickFoot(기본공격 발차기 연출)을 손바닥 레이저로, shoe(발차기 끝에서 날아가는 신발)를 레이저 탄으로, chainDash/chainHit(궁극기 돌진 궤적/적중 연출)을 슈퍼 히어로 비행으로 바꿈. 피해/속도/사거리/판정 크기는 그대로
    visuals: { kickFoot: 'armorBlast', shoe: 'laserBolt', chainDash: 'heroFlight', chainHit: 'heroFlightHit' },
  },
  jinjeong_pajeon: {
    id: 'jinjeong_pajeon',
    characterId: 'jinjeong',
    name: '해물파전',
    price: SKIN_PRICE,
    desc: '안경을 쓴 곱슬머리 남학생으로 변신! 기본공격은 부채꼴을 휘두르는 대신 따끈한 해물파전이 빙글빙글 날아가 철퍼덕 떨어지며 파·새우·오징어가 사방으로 흩어져요. (외형만 바뀌고 성능은 그대로예요)',
    // 근접 공격 연출(jinjeongFan)을 해물파전으로 바꿈. 겉모습(안경 쓴 곱슬머리 남학생)은 클라이언트의 스킨 외형(SKIN_LOOKS)이 담당. 피해/회복/범위는 그대로
    visuals: { jinjeongFan: 'haemulPajeon' },
  },
  nai_chef: {
    id: 'nai_chef',
    characterId: 'nai',
    name: '주방장',
    price: SKIN_PRICE,
    desc: '하얀 조리복에 높은 요리모자를 쓴 주방장으로 변신! 기본공격은 실내화 대신 은쟁반을 던져 터지는 범위 피해 공격이 되고, 궁극기는 불꽃이 활활 타오르는 프라이팬 강타로, 반사 방어막은 반짝이는 은색 요리 뚜껑 모양으로 바뀌어요. (외형만 바뀌고 성능은 그대로예요)',
    // slipper(기본공격 투척물)를 쟁반으로, slipperExplosion(폭발)을 쟁반 폭발로, leapLand(궁극기 착지)를 프라이팬 강타로 바꿈. 피해/범위/사거리/기절은 그대로
    visuals: { slipper: 'tray', slipperExplosion: 'trayExplosion', leapLand: 'chefLand' },
  },
  uphal_magma: {
    id: 'uphal_magma',
    characterId: 'uphal',
    name: '마그마',
    price: SKIN_PRICE,
    desc: '용암을 두른 화산 거인으로 변신! 뿔 달린 현무암 갑옷과 이글거리는 용암 망치를 들고, 내려칠 준비를 하면 망치가 달아오르며, 지진은 땅이 갈라져 용암과 불기둥이 솟구치는 화산 폭발이 돼요. (외형만 바뀌고 성능은 그대로예요)',
    // quake(기본공격/궁극기 지진 연출)를 용암 균열 + 불기둥으로 바꿈. 피해/범위/기절/선딜은 그대로
    visuals: { quake: 'magmaQuake' },
  },
  geunsuni_astronomer: {
    id: 'geunsuni_astronomer',
    characterId: 'geunsuni',
    name: '천문학자',
    price: SKIN_PRICE,
    desc: '별을 읽는 천문학자로 변신! 가시 발사는 긴 꼬리의 혜성과 반짝이는 별이 되고, 중력 덩어리는 고리 행성을 던져 나선 은하를 펼쳐요. 순간이동은 별자리를 이으며 이동하고, 하이퍼 차지가 발동되면 별자리 천구와 유성우가 펼쳐져요. (외형만 바뀌고 성능은 그대로예요)',
    // thorn(기본공격), gravitySphere(궁극기 구체), teleport(가젯) 연출만 바꿈. 블랙홀(은하)과 하이퍼 차지 연출은 서버가 이 스킨을 보고 알려줌
    visuals: { thorn: 'astroStar', gravitySphere: 'astroPlanet', teleport: 'astroWarp' },
  },
  perman_phantom: {
    id: 'perman_phantom',
    characterId: 'perman',
    name: '달빛 괴도',
    price: null,
    gemPrice: 200, // 💎 스킨 상점 전용 (보석 200개)
    premium: true,
    desc: '실크햇과 은빛 가면, 붉은 망토의 밤의 괴도로 변신! 4연속 주먹은 초승달 충격파와 트럼프 카드가 터지고, 밧줄은 초승달 갈고리가 달린 황금 와이어가 돼요. 궁극기 착지에는 보름달과 카드 폭풍, 장미 꽃잎이 펼쳐지고, 돌진할 때는 달빛 잔상이 남아요. (외형만 바뀌고 성능은 그대로예요)',
    visuals: { permanPunch: 'phantomPunch', heavyRope: 'moonRope', ropeShock: 'moonBurst' },
  },
  danghwang_brothers: {
    id: 'danghwang_brothers',
    characterId: 'danghwang',
    name: '형님과 아우',
    price: null,
    gemPrice: 100, // 💎 스킨 상점 전용 (보석 100개)
    premium: true,
    desc: '당은 흰 정장에 선글라스를 쓴 형님으로, 황은 초록 추리닝의 씩씩한 아우로 변신! 형님은 황금 돈가방을 던지고, 아우는 의리 동전을 3연사해요. 짝꿍을 부르면 "아우야!" "형님!" 외침이 터지고, 몸 바꾸기는 "의리!", 하이퍼 차지는 "형제의 의리!" 연출과 전용 오라가 나와요. (외형만 바뀌고 성능은 그대로예요)',
    visuals: { dangThrow: 'broBag', hwangBullet: 'broCoin', bossSlam: 'broCall', bodySwap: 'broSwap' },
    hyperVisuals: { dangThrow: 'broBagHyper', hwangBullet: 'broCoinHyper' },
  },
  mocha_pixel: {
    id: 'mocha_pixel',
    characterId: 'mocha',
    name: '픽셀 모카',
    price: null,
    gemPrice: 300,
    premium: true,
    desc: '8비트 픽셀 전사로 변신! 양손 찌르기는 픽셀 광선검, 밧줄 돌진은 네모 사슬 갈고리, 도약 강습은 픽셀 잔상과 충격파로 바뀌고 모든 움직임이 레트로 게임처럼 끊겨 보여요. (외형만 바뀌고 성능은 그대로예요)',
    visuals: { stab: 'pixelStab', leapLand: 'pixelLand', grapple: 'pixelRope' },
  },
  mocha_shadow: {
    id: 'mocha_shadow',
    characterId: 'mocha',
    name: '섀도우',
    price: SKIN_PRICE,
    desc: '붉은 눈이 빛나는 그림자 암살자로 변신! 양손 찌르기는 진홍빛 쌍검이 잔상과 초승달 검기를 남기고, 도약 강습은 어둠 속을 가르며 날아가 착지하면 그림자 가시가 사방으로 터져요. (외형만 바뀌고 성능은 그대로예요)',
    // stab(기본공격 찌르기 연출)을 진홍 쌍검으로, leapLand(궁극기 착지 연출)를 그림자 폭발로 바꿈. 피해/범위/사거리/점프 거리는 그대로
    visuals: { stab: 'shadowStab', leapLand: 'shadowLand' },
  },
  gwari_car: {
    id: 'gwari_car',
    characterId: 'gwari',
    name: '자동차',
    price: SKIN_PRICE,
    desc: '겉모습이 빨간 스포츠카로 변해요! 기본공격 돌진은 타이어 자국과 불꽃을 남기며 질주하는 드리프트 돌진이 되고, 궁극기는 고추 대신 타이어 3개가 굴러가요. (외형만 바뀌고 성능은 그대로예요)',
    // chili(궁극기 발사체)를 타이어로, dash(기본공격 돌진 연출)를 자동차 질주로 바꿈. 피해/속도/사거리/돌진 거리는 그대로
    visuals: { chili: 'tire', dash: 'carDash' },
  },
  jungan_snowman: {
    id: 'jungan_snowman',
    characterId: 'jungan',
    name: '눈사람',
    price: null,
    eventOnly: true, // 🎄 크리스마스 이벤트 상점에서 눈꽃으로만 살 수 있음 (코인/보석 상점에는 안 나옴)
    desc: '겉모습이 목도리와 실크햇을 쓴 눈사람으로 변해요! 기본공격 양팔 모으기는 사탕 지팡이 팔이 얼음빛 부채꼴로 모이며 눈꽃이 터지고, 궁극기 잡아 찢기는 사탕 지팡이 팔과 빨간 벙어리장갑으로 잡아서 눈덩이와 오너먼트가 터지며 찢어요. 하이퍼 차지가 발동되면 얼음 가시와 빛으로 만든 크리스마스 트리, 눈보라가 몰아치는 화려한 연출이 나와요. (외형만 바뀌고 성능은 그대로예요)',
    // junganArms(기본공격 양팔 모으기 연출)를 눈사람 팔로 바꿈. 하이퍼 차지 발동 중에는 황금빛(hyperVisuals).
    // 궁극기(잡아 찢기) 손/팔 모양과 찢는 순간 폭발은 클라이언트가 스킨을 보고 눈사람 스타일로 그림. 피해/범위/사거리는 그대로
    visuals: { junganArms: 'snowArms' },
    hyperVisuals: { junganArms: 'snowArmsHyper' },
  },
  mocha_santa: {
    id: 'mocha_santa',
    characterId: 'mocha',
    name: '산타',
    price: null,
    eventOnly: true, // 🎄 크리스마스 이벤트 상점에서 눈꽃으로만 살 수 있음 (코인/보석 상점에는 안 나옴)
    tier: 'hidden',  // 히든 등급
    desc: '[히든] 겉모습이 산타클로스로 변해요! 빨간 옷에 하얀 수염, 방울 달린 산타 모자를 쓴 모카가 기본공격으로 단검 대신 산타 주먹 펀치를 날리고, 궁극기 도약 강습은 착지 지점에서 커다란 선물 상자가 펑 터지며 선물이 사방으로 흩어져요. 하이퍼 차지가 발동되면 선물 비와 황금 빛기둥, 사탕 지팡이 소용돌이가 펼쳐지는 화려한 연출이 나와요. (외형만 바뀌고 성능은 그대로예요)',
    // stab(기본공격 찌르기 연출)을 산타 주먹으로, leapLand(궁극기 착지 연출)를 선물 폭발로 바꿈. 하이퍼 차지 발동 중에는 황금 주먹/황금 선물 폭발(hyperVisuals)로 바뀜.
    // 겉모습/하이퍼 오라/발동 연출은 클라이언트의 스킨 외형(SKIN_LOOKS)이 담당. 피해/범위/사거리/점프 거리는 그대로
    visuals: { stab: 'santaPunch', leapLand: 'giftBlast' },
    hyperVisuals: { stab: 'santaPunchHyper', leapLand: 'giftBlastHyper' },
  },
  gwari_rudolph: {
    id: 'gwari_rudolph',
    characterId: 'gwari',
    name: '루돌프',
    price: null,
    eventOnly: true, // 🎄 크리스마스 이벤트 상점에서 눈꽃으로만 살 수 있음 (코인/보석 상점에는 안 나옴)
    tier: 'hidden',  // 히든 등급
    desc: '[히든] 겉모습이 반짝이는 빨간 코의 루돌프로 변해요! 기본공격 돌진을 하면 뒤에서 산타의 썰매가 따라붙고, 궁극기는 고추 대신 알록달록한 선물 상자가 연사돼요. 하이퍼 차지가 발동되면 하늘로 솟는 황금 빛기둥과 황금 썰매, 오로라와 선물 폭죽이 터지는 화려한 연출이 펼쳐져요. (외형만 바뀌고 성능은 그대로예요)',
    // chili(궁극기 발사체)를 선물 상자로, dash(기본공격 돌진 연출)를 산타 썰매로 바꿈. 하이퍼 차지 발동 중에는 황금 선물 상자/황금 썰매(hyperVisuals)로 바뀜.
    // 겉모습/하이퍼 오라/발동 연출은 클라이언트의 스킨 외형(SKIN_LOOKS)이 담당. 피해/속도/사거리/돌진 거리는 그대로
    visuals: { chili: 'giftBox', dash: 'sleighDash' },
    hyperVisuals: { chili: 'giftBoxHyper', dash: 'sleighDashHyper' },
  },
  yeoddongi_gigachanne: {
    id: 'yeoddongi_gigachanne',
    characterId: 'yeoddongi',
    name: '기가차네',
    price: SKIN_PRICE,
    desc: '얼음을 다루는 용사로 변신! 기본공격은 똥 대신 얼음 3개가 나가 냉기가 퍼지고, 가젯은 감자칩 대신 얼음 소용돌이를 발사해요. (외형만 바뀌고 성능은 그대로예요. 궁극기 간식 처먹기도 똑같아요)',
    // poop(기본공격 발사체)을 얼음 조각으로, poopGas(터진 뒤 남는 똥가루 구름)를 냉기 구름으로, pringles(가젯)를 얼음 소용돌이로 바꿈. 개수/피해/범위/넉백/사거리는 그대로
    visuals: { poop: 'iceShard', poopGas: 'frostPool', pringles: 'iceVortex' },
  },
  jinwoopark_lumi: {
    id: 'jinwoopark_lumi',
    characterId: 'jinwoopark',
    name: '루미',
    price: SKIN_PRICE,
    desc: '긴 보라색 머리에 흰 드레스, 금색 포인트가 반짝이는 여자 가수로 변신! 기본공격은 하트 대신 마이크가 날아가고, 궁극기 착지는 금색 폭발과 함께 \'GOLDEN\' 글자가 떠올라요. (외형만 바뀌고 성능은 그대로예요)',
    // heart(기본공격 발사체)를 마이크로, leapLand(궁극기 착지 연출)를 금색 폭발(+GOLDEN 글자)로 바꿈. 피해 비율/속도/사거리/착지 범위/밀쳐내기는 그대로
    visuals: { heart: 'microphone', leapLand: 'goldenBlast' },
  },
};
function getSkin(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(SKINS, id) ? SKINS[id] : null;
}
function skinCatalogPublic() {
  return Object.values(SKINS).map((k) => ({ id: k.id, characterId: k.characterId, name: k.name, price: k.price, gemPrice: k.gemPrice || 0, tier: k.tier || '', eventOnly: !!k.eventOnly, desc: k.desc }));
}
function ownedSkinsOf(u) {
  return (u && u.skins ? u.skins : []).filter((id) => SKINS[id]);
}
// 그 캐릭터에 지금 장착 중인 스킨 id (보유하지 않았거나 다른 캐릭터용이면 null = 기본 스킨)
function equippedSkinOf(u, charId) {
  const id = u && u.equippedSkins ? u.equippedSkins[charId] : null;
  const skin = getSkin(id);
  if (!skin || skin.characterId !== charId) return null;
  return (u.skins || []).includes(id) ? id : null;
}
// 발사체 모양에 스킨을 적용 (스킨이 없거나 해당 모양을 안 바꾸면 원래 모양 그대로)
function skinVisual(p, visual) {
  const skin = p && p.skin ? SKINS[p.skin] : null;
  // 하이퍼 차지 발동 중이면 스킨의 '각성' 모양(hyperVisuals)이 있는 발사체/이펙트는 그 모양으로 (지기 번개 마법사)
  if (skin && skin.hyperVisuals && visual && p.hasHyper && p.hyperUntil && Date.now() < p.hyperUntil && Object.prototype.hasOwnProperty.call(skin.hyperVisuals, visual)) return skin.hyperVisuals[visual];
  if (skin && visual && Object.prototype.hasOwnProperty.call(skin.visuals, visual)) return skin.visuals[visual];
  return visual;
}

function effectiveUnlocked(u) {
  return Array.from(new Set([...FREE_CHARACTER_IDS, ...(u.unlocked || [])])).filter((id) => CHARACTERS[id]);
}
// 캐릭터별 트로피 등급 (min: 해당 등급이 되기 위한 최소 트로피). 패배하면 트로피가 깎이므로 등급도 내려갈 수 있음
// step이 있는 등급은 끝없이 이어지는 단계 등급이다: min부터 step마다 1단계씩 올라간다.
// 마스터: 1000이상 마스터1, 2000이상 마스터2, 3000이상 마스터3 ... (단계 계산은 클라이언트 rankInfo에서 함)
const TROPHY_RANKS = [
  { name: '브론즈', icon: '🥉', min: 0 },
  { name: '실버', icon: '🥈', min: 100 },
  { name: '골드', icon: '🥇', min: 300 },
  { name: '다이아', icon: '💎', min: 600 },
  { name: '마스터', icon: '👑', min: 1000, step: 1000 },
];
// ===== 트로피 로드 (트로피 보상) =====
// 기준: 모든 캐릭터의 트로피 총합(랭킹과 같은 기준). 총합이 trophies 이상이 되면 보상을 한 번 받을 수 있다.
// 이미 받은 보상은 트로피가 다시 줄어도 유지되고(다시 받을 수는 없음), 받은 기록은 이벤트처럼 redeemed 에 저장된다.
// 보상을 바꾸거나 늘리려면 아래 표만 고치면 된다. (id 는 한 번 정하면 바꾸지 말 것: 받은 기록의 기준이 됨)
const TROPHY_REWARDS = [
  { id: 'tr_50',   trophies: 50,   coins: 100 },
  { id: 'tr_100',  trophies: 100,  coins: 150 },
  { id: 'tr_200',  trophies: 200,  coins: 200 },
  { id: 'tr_300',  trophies: 300,  coins: 300 },
  { id: 'tr_500',  trophies: 500,  coins: 400 },
  { id: 'tr_750',  trophies: 750,  coins: 500 },
  { id: 'tr_1000', trophies: 1000, coins: 700 },
  { id: 'tr_1500', trophies: 1500, coins: 1000 },
  { id: 'tr_2000', trophies: 2000, coins: 1500 },
  { id: 'tr_3000', trophies: 3000, coins: 2000 },
  // ---- 3000 이후 확장 구간 (50000까지) ----
  { id: 'tr_3500',  trophies: 3500,  coins: 2200 },
  { id: 'tr_4000',  trophies: 4000,  coins: 2400 },
  { id: 'tr_5000',  trophies: 5000,  coins: 2800 },
  { id: 'tr_6000',  trophies: 6000,  coins: 3200 },
  { id: 'tr_7000',  trophies: 7000,  coins: 3600 },
  { id: 'tr_8000',  trophies: 8000,  coins: 4000 },
  { id: 'tr_9000',  trophies: 9000,  coins: 4400 },
  { id: 'tr_10000', trophies: 10000, coins: 4800 },
  { id: 'tr_12000', trophies: 12000, coins: 5400 },
  { id: 'tr_14000', trophies: 14000, coins: 6000 },
  { id: 'tr_16000', trophies: 16000, coins: 6600 },
  { id: 'tr_18000', trophies: 18000, coins: 7200 },
  { id: 'tr_20000', trophies: 20000, coins: 7800 },
  { id: 'tr_25000', trophies: 25000, coins: 8400 },
  { id: 'tr_30000', trophies: 30000, coins: 8800 },
  { id: 'tr_35000', trophies: 35000, coins: 9200 },
  { id: 'tr_40000', trophies: 40000, coins: 9600 },
  { id: 'tr_45000', trophies: 45000, coins: 9800 },
  { id: 'tr_50000', trophies: 50000, coins: 10000 },
];
function trophyRewardCode(r) { return `TROPHYROAD:${r.id}`; }

// ===== 트로피 로드+ (캐릭터별 티어 보상) =====
// 기준: 캐릭터 하나하나의 트로피. 그 캐릭터의 티어(TROPHY_RANKS: 실버/골드/다이아/마스터1·2·3...)가 올라갈 때마다 코인과 보석을 한 번씩 받을 수 있다.
// 받은 기록은 redeemed 에 `TRPLUS:캐릭터id:티어id` 로 저장되고, 트로피가 줄어도 유지된다. (캐릭터마다 따로 받음)
// 보상을 바꾸려면 아래 표/식만 고치면 된다. (티어 id 는 한 번 정하면 바꾸지 말 것: 받은 기록의 기준이 됨)
const TROPHY_PLUS_MASTER_LEVELS = 20; // 마스터 몇 단계까지 보상을 줄지 (마스터20 = 트로피 20,000)
const TROPHY_PLUS_REWARD_BY_RANK = {
  '실버': { coins: 200, gems: 2 },
  '골드': { coins: 400, gems: 3 },
  '다이아': { coins: 700, gems: 5 },
};
function trophyPlusMasterReward(level) { return { coins: 1000 + 200 * (level - 1), gems: 8 + level }; } // 마스터1: 🪙1,000 💎9 → 마스터20: 🪙4,800 💎28
const TROPHY_PLUS_TIERS = (() => {
  const out = [];
  TROPHY_RANKS.forEach((rk, idx) => {
    if (!(rk.min > 0)) return; // 브론즈(0)는 시작 등급이라 보상 없음
    if (rk.step) {
      for (let lv = 1; lv <= TROPHY_PLUS_MASTER_LEVELS; lv++) {
        out.push({ id: `r${idx}_${lv}`, name: `${rk.name}${lv}`, icon: rk.icon, trophies: rk.min + rk.step * (lv - 1), ...trophyPlusMasterReward(lv) });
      }
    } else {
      const rw = TROPHY_PLUS_REWARD_BY_RANK[rk.name] || { coins: Math.round(rk.min * 0.7), gems: 3 };
      out.push({ id: `r${idx}`, name: rk.name, icon: rk.icon, trophies: rk.min, coins: rw.coins, gems: rw.gems });
    }
  });
  return out;
})();
function trophyPlusCode(charId, tier) { return `TRPLUS:${charId}:${tier.id}`; }
function trophyRoadPlusView(u) {
  const redeemed = new Set(u.redeemed || []);
  const chars = [];
  for (const id of effectiveUnlocked(u)) {
    if (!CHARACTERS[id]) continue;
    chars.push({ id, trophies: (u.trophies && u.trophies[id]) || 0, claimed: TROPHY_PLUS_TIERS.filter((t) => redeemed.has(trophyPlusCode(id, t))).map((t) => t.id) });
  }
  return { tiers: TROPHY_PLUS_TIERS, chars };
}
// 지금 받을 수 있는(달성했고 아직 안 받은) [캐릭터id, 티어] 목록. charId 를 주면 그 캐릭터만
function trophyPlusClaimable(u, charId) {
  const redeemed = new Set(u.redeemed || []);
  const out = [];
  for (const id of effectiveUnlocked(u)) {
    if (!CHARACTERS[id] || (charId && id !== charId)) continue;
    const tr = (u.trophies && u.trophies[id]) || 0;
    for (const t of TROPHY_PLUS_TIERS) if (tr >= t.trophies && !redeemed.has(trophyPlusCode(id, t))) out.push({ charId: id, tier: t });
  }
  return out;
}
function trophyRoadView(u) {
  const redeemed = u.redeemed || [];
  return {
    total: trophyTotal(u),
    rewards: TROPHY_REWARDS.map((r) => ({ id: r.id, trophies: r.trophies, coins: r.coins, claimed: redeemed.includes(trophyRewardCode(r)) })),
  };
}
// ===== 랭킹 =====
// 순위 기준: 모든 캐릭터의 트로피 총합(많을수록 위). 총합이 같으면 승수 > 이름 순으로 정렬하고, 총합이 같은 사람은 같은 순위를 쓴다.
// 트로피가 0인 계정은 랭킹 목록에 올리지 않는다 (내 순위는 0이어도 계산해서 보여줌).
const RANKING_LIMIT = 50;          // 랭킹 화면에 보여줄 최대 인원
const RANKING_CACHE_MS = 10 * 1000; // 상위 목록 캐시 시간 (요청이 몰려도 DB 조회를 줄이기 위함)
// 캐릭터별 랭킹: 그 캐릭터의 트로피만으로 순위를 매긴다. charId 가 없으면(null) 전체 트로피 총합
function trophyScore(u, charId) {
  return charId ? ((u.trophies && u.trophies[charId]) || 0) : trophyTotal(u);
}
function trophyTotal(u) {
  let sum = 0;
  for (const id in CHARACTERS) sum += (u.trophies && u.trophies[id]) || 0; // 삭제된 캐릭터의 옛 트로피는 합산하지 않음
  return sum;
}
// 이미 정렬된 목록에 순위를 붙인다 (총합이 같으면 같은 순위)
function withRanks(rows) {
  let rank = 0;
  let prevTotal = null;
  return rows.map((r, i) => {
    if (r.total !== prevTotal) { rank = i + 1; prevTotal = r.total; }
    return { ...r, rank };
  });
}
let rankingCache = {}; // 범위별 캐시: { 'all' 또는 캐릭터 id: { at, top } }

// ===== 일일 미션 =====
// 미션은 매일 0시(한국 시간)에 진행도와 보상 수령 기록이 초기화된다.
// 진행도는 '점수로 승패가 갈린 정상 종료 매치'에서만 올라간다 (상대가 나가서 끝난 매치는 제외 - 부계정으로 쉽게 올리는 것을 방지).
// metric: play(매치 1판) / win(승리 1회) / kills(그 매치에서 처치한 수) / win2v2(2:2 승리 1회)
// 새 미션을 추가하거나 보상(reward, 코인)/목표(goal)를 바꾸려면 여기만 고치면 된다.
const MISSIONS = [
  { id: 'play3', name: '매치 3판 플레이', metric: 'play', goal: 3, reward: 30 },
  { id: 'win2', name: '매치 2번 승리', metric: 'win', goal: 2, reward: 50 },
  { id: 'kill15', name: '적 15명 처치', metric: 'kills', goal: 15, reward: 40 },
  { id: 'win2v2', name: '2:2 매치 1번 승리', metric: 'win2v2', goal: 1, reward: 40 },
];
function missionDay() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); // 한국 시간(UTC+9) 기준 날짜 YYYY-MM-DD
}
// 한 매치 결과(이긴 여부, 모드, 처치 수)를 미션별 증가량으로 변환
function missionIncrements(won, mode, kills) {
  const incs = {};
  for (const m of MISSIONS) {
    const v = m.metric === 'play' ? 1
      : m.metric === 'win' ? (won ? 1 : 0)
      : m.metric === 'kills' ? kills
      : m.metric === 'win2v2' ? (won && mode === '2v2' ? 1 : 0)
      : 0;
    if (v > 0) incs[m.id] = v;
  }
  return incs;
}
function missionsView(u) {
  const m = u.missions && u.missions.day === missionDay() ? u.missions : { progress: {}, claimed: [] };
  return MISSIONS.map((ms) => ({
    id: ms.id,
    name: ms.name,
    goal: ms.goal,
    reward: ms.reward,
    progress: Math.min(ms.goal, (m.progress && m.progress[ms.id]) || 0),
    claimed: (m.claimed || []).includes(ms.id),
  }));
}

// ===== 무한 미션 =====
// 일일 미션과 별개로, 클리어하고 보상을 받으면 곧바로 다음 미션으로 새로고침되어 계속 도전할 수 있는 미션이다. (날짜가 바뀌어도 초기화되지 않음)
// 칸(미션 id)마다 tiers 목록을 순서대로 돌려가며(마지막 단계 다음은 다시 처음 단계) 새 목표가 나온다. 각 칸의 몇 번째인지(cleared)와 현재 진행도(progress)만 저장한다.
// 진행도는 일일 미션과 같은 조건('점수로 승패가 갈린 정상 종료 매치')에서만 오르고, 목표를 넘겨서 쌓인 진행도는 다음 미션으로 이월된다.
// 보상(reward, 코인)/목표(goal)를 바꾸거나 단계를 늘리려면 아래 tiers 만 고치면 된다. name 의 {g} 는 목표 수치로 바뀐다.
const REPEAT_MISSIONS = [
  { id: 'rp_play', metric: 'play', name: '매치 {g}판 플레이', tiers: [{ goal: 2, reward: 15 }, { goal: 4, reward: 35 }, { goal: 6, reward: 60 }] },
  { id: 'rp_win', metric: 'win', name: '매치 {g}번 승리', tiers: [{ goal: 1, reward: 20 }, { goal: 2, reward: 45 }, { goal: 3, reward: 75 }] },
  { id: 'rp_kills', metric: 'kills', name: '적 {g}명 처치', tiers: [{ goal: 8, reward: 20 }, { goal: 15, reward: 40 }, { goal: 25, reward: 70 }] },
  { id: 'rp_win2v2', metric: 'win2v2', name: '2:2 매치 {g}번 승리', tiers: [{ goal: 1, reward: 25 }, { goal: 2, reward: 55 }] },
];
// 무한 미션 칸(missionId)의 cleared번째(0부터) 미션 정보. 없는 칸이면 null
function repeatTierFor(missionId, cleared) {
  const m = REPEAT_MISSIONS.find((x) => x.id === missionId);
  if (!m) return null;
  const t = m.tiers[Math.max(0, cleared | 0) % m.tiers.length];
  return { id: m.id, goal: t.goal, reward: t.reward, name: m.name.replace('{g}', String(t.goal)) };
}
function repeatIncrements(won, mode, kills) {
  const incs = {};
  for (const m of REPEAT_MISSIONS) {
    const v = m.metric === 'play' ? 1
      : m.metric === 'win' ? (won ? 1 : 0)
      : m.metric === 'kills' ? kills
      : m.metric === 'win2v2' ? (won && mode === '2v2' ? 1 : 0)
      : 0;
    if (v > 0) incs[m.id] = v;
  }
  return incs;
}
function repeatMissionsView(u) {
  return REPEAT_MISSIONS.map((m) => {
    const r = (u.repeatMissions && u.repeatMissions[m.id]) || {};
    const cleared = r.cleared || 0;
    const t = repeatTierFor(m.id, cleared);
    return { id: m.id, name: t.name, goal: t.goal, reward: t.reward, progress: Math.min(t.goal, r.progress || 0), cleared };
  });
}

// ===== 공지사항 =====
// 메인 화면의 '공지사항' 버튼을 누르면 보이는 목록이다 (위에 있을수록 최신). 새 공지를 올리려면 배열 맨 앞에 항목을 추가하면 된다.
// id 는 겹치지 않게 (클라이언트는 가장 최신 공지의 id 를 기억해서, 아직 안 읽은 공지가 있으면 버튼에 빨간 점을 띄운다)
// date: 표시용 날짜 문자열 / tag: 'new'(신규) | 'balance'(밸런스) | 'fix'(수정) | 'etc' / items: 항목별 한 줄 설명
const ANNOUNCEMENTS = [
  {
    id: '2026-12-27-gomin-hyper',
    date: '2026-12-27',
    tag: 'new',
    title: '고민 하이퍼 차지 추가',
    items: [
      '이동속도 15% 증가, 공격력 10% 강화, 받는 피해 10% 감소',
      '재장전 1.5초, 기본공격 범위 20% 증가, 특효약 범위 30% · 회복량 50% 증가',
    ],
  },
  {
    id: '2026-12-27-mask-hyper',
    date: '2026-12-27',
    tag: 'new',
    title: '어준 마스크 하이퍼 차지 추가',
    items: [
      '이동속도 20% 증가, 공격력 25% 강화, 받는 피해 10% 감소',
      '기본공격 범위·사거리 20% 증가, 마스크에 갇힌 적은 0.5초마다 최대 체력의 3% 피해',
    ],
  },
  {
    id: '2026-12-27-egg-charge-nerf',
    date: '2026-12-27',
    tag: 'balance',
    title: '달걀귀신 조정',
    items: ['궁극기와 하이퍼 차지 충전 속도 70% 감소', '조준할 때 총알이 퍼지는 범위와 토템 효과 범위 표시'],
  },
  {
    id: '2026-12-27-majeongwon-hyper',
    date: '2026-12-27',
    tag: 'new',
    title: '마정원 하이퍼 차지 추가',
    items: [
      '이동속도 15% 증가, 공격력 10% 강화, 받는 피해 10% 감소',
      '궁극기 점프 속도 20% 증가, 착지 피해 범위 20% 증가, 궁극기 충전 속도 20% 증가',
    ],
  },
  {
    id: '2026-12-27-egg-hyper',
    date: '2026-12-27',
    tag: 'new',
    title: '달걀귀신 하이퍼 차지 추가',
    items: ['발동 중 공격력 25% 강화'],
  },
  {
    id: '2026-12-27-danghwang-hyper',
    date: '2026-12-27',
    tag: 'new',
    title: '당황 하이퍼 차지 추가',
    items: [
      '이동속도 10% 증가, 공격력 20% 강화, 받는 피해 5% 감소 (AI 짝꿍에게도 적용)',
      '당의 덩어리는 유도탄, 황의 총알 탄속 20% 증가',
    ],
  },
  {
    id: '2026-12-27-guji-hyper',
    date: '2026-12-27',
    tag: 'new',
    title: '구지 하이퍼 차지 추가',
    items: [
      '이동속도 10% 증가, 공격력 5% 강화, 받는 피해 20% 감소',
      '기본공격 탄속 30% 증가, 궁극기 폭발 범위와 피해 50% 증가',
    ],
  },
  {
    id: '2026-12-27-chacha-hyper',
    date: '2026-12-27',
    tag: 'new',
    title: '차차 하이퍼 차지 추가',
    items: [
      '이동속도 5% 증가, 공격력 5% 강화, 받는 피해 5% 감소',
      '발동 중 궁극기를 쓰면 4종이 한꺼번에 발사 (문 불덩이는 제자리)',
    ],
  },
  {
    id: '2026-12-27-dol-hyper',
    date: '2026-12-27',
    tag: 'new',
    title: '미지의 돌 하이퍼 차지 추가',
    items: [
      '이동속도 15% 증가, 공격력 10% 강화, 받는 피해 10% 감소',
      '궁극기 돌진 속도 50% 증가, 기본공격 5갈래 → 7갈래',
      '궁극기 돌진 거리는 최대 700px로 제한',
    ],
  },
  {
    id: '2026-12-27-jjapsae-buffy',
    date: '2026-12-27',
    tag: 'new',
    title: '짭새 버피 추가',
    items: [
      '기본공격: 사거리 끝부분에서 맞으면 추가 피해 200',
      '가젯: 은신 중 이동속도 20% 증가',
      '하이퍼차지: 발동 중 궁극기 충전 속도 30% 증가',
    ],
  },
  {
    id: '2026-12-27-baechu-galaxy',
    date: '2026-12-27',
    tag: 'new',
    title: '새 스킨: 배추 [은하 수호자]',
    items: ['은하 소용돌이와 고리 행성을 다루는 배추의 첫 스킨이 나왔어요. (💎 50, 성능은 그대로)'],
  },
  {
    id: '2026-12-27-ddongpari-pharaoh',
    date: '2026-12-27',
    tag: 'new',
    title: '새 스킨: 똥파리 [황금 스카라베 파라오]',
    items: ['태양 구슬과 황금 창을 쏘는 똥파리의 첫 스킨이 나왔어요. (💎 50, 성능은 그대로)'],
  },
  {
    id: '2026-12-27-bobae-reload',
    date: '2026-12-27',
    tag: 'balance',
    title: '보배 재장전 조정',
    items: ['보배 기본공격 재장전: 탄창 1개당 1.8초 → 3초'],
  },
  {
    id: '2026-12-27-danghwang-nerf',
    date: '2026-12-27',
    tag: 'balance',
    title: '당황 너프',
    items: [
      '당/황 체력 5,000 → 4,500 (1레벨 기준)',
      '당 [당 투척] 피해 1,600 → 1,280 (20% 감소)',
      '황 [황 3연사] 총알 1개당 피해 480 → 288 (40% 감소)',
    ],
  },
  {
    id: '2026-12-26-gomin-neondoctor',
    date: '2026-12-26',
    tag: 'new',
    title: '새 스킨: 고민 [네온 닥터]',
    items: [
      '💎 스킨 상점에서 💎 100보석으로 살 수 있어요. (고민을 잠금해제해야 살 수 있어요)',
      '네온 캡슐, 홀로그램 치료장, 주위를 도는 의료 드론까지!',
      '외형만 바뀌고 성능은 그대로예요.',
    ],
  },
  {
    id: '2026-12-26-bobae-holyknight',
    date: '2026-12-26',
    tag: 'new',
    title: '새 스킨: 보배 [성광 기사]',
    items: [
      '💎 스킨 상점에서 💎 200보석으로 살 수 있어요. (보배를 잠금해제해야 살 수 있어요)',
      '기본공격은 빛의 보석, 궁극기는 거대한 성검과 빛기둥! 하이퍼 차지 때는 황금 빛 날개가 펼쳐져요.',
      '외형만 바뀌고 성능은 그대로예요.',
    ],
  },
  {
    id: '2026-12-26-gomin',
    date: '2026-12-26',
    tag: 'new',
    title: '새 캐릭터 「고민」 추가! (서포터)',
    items: [
      '체력 5,700 / 탄창 3개 (1개당 2.5초) / 🪙 300 코인으로 잠금해제할 수 있어요. (수치는 1레벨 기준)',
      '기본공격 [독 발사]: 적에게 500 피해 + 0.5초마다 300 피해 3번. 아군은 통과하며 600 회복.',
      '가젯 [응급 처방]: 탄창 1개를 써서 자신을 포함한 모든 아군을 1,200씩 회복.',
      '궁극기 [특효약 투척]: 벽을 넘겨 던져 범위 안의 아군은 2,500 회복, 적은 1,700 피해 + 2초 동안 이동속도 10% 감소.',
    ],
  },
  {
    id: '2026-12-26-haemulpajeon-star1-nerf',
    date: '2026-12-26',
    tag: 'balance',
    title: '해물파전 스타파워 조정',
    items: [
      '스타파워 [바삭한 방어] 지속시간: 2.5초 → 1.5초 (너프, 받는 피해 35% 감소는 그대로)',
    ],
  },
  {
    id: '2026-12-25-jjapsae-orbit-nerf',
    date: '2026-12-25',
    tag: 'balance',
    title: '짭새 밸런스 조정',
    items: [
      '몸 주위를 도는 원의 회전 속도가 40% 느려졌어요.',
      '도는 원의 피해: 1,500 → 1,200 (너프, 1레벨 기준)',
    ],
  },
  {
    id: '2026-12-25-haemulpajeon-star-buffy',
    date: '2026-12-25',
    tag: 'new',
    title: '해물파전 스타파워 2개 + 버피 3개 추가!',
    items: [
      '스타파워 [바삭한 방어]: 궁극기를 사용하면 2.5초 동안 받는 피해가 35% 감소해요.',
      '스타파워 [연쇄 충전]: 궁극기로 적을 맞히면 즉시 궁극기 게이지가 35% 충전돼요. (적 1명당 1번)',
      '기본공격 버피: 신발에 맞은 적의 이동속도가 1초 동안 5% 감소해요.',
      '가젯 버피: 궁극기를 사용하면 즉시 가젯 쿨타임이 2초 감소해요.',
      '하이퍼차지 버피: 발동 중 받는 피해가 20% 추가로 감소하고 궁극기 충전 속도가 50% 빨라져요.',
    ],
  },
  {
    id: '2026-12-25-soccer',
    date: '2026-12-25',
    tag: 'new',
    title: '슈퍼축구 모드가 돌아왔어요',
    items: [
      '1:1, 2:2 모드 투표에서 고를 수 있어요. 먼저 2골을 넣으면 승리!',
      '공을 가진 동안에는 공격·가젯·궁극기를 못 쓰고 이동속도가 10% 느려져요.',
      '공격 버튼을 누르면 탄창 1개를 써서 공을 차요. 죽으면 공은 그 자리에 남아요.',
    ],
  },
  {
    id: '2026-12-25-ai-5v5',
    date: '2026-12-25',
    tag: 'new',
    title: 'AI 5:5 랜덤 모드가 생겼어요',
    items: [
      'AI 팀원 4명과 함께 AI 5명을 상대해요.',
      '판마다 랜덤 모드 1개: 궁극기 충전 50% 증가 / 이동속도·탄속 20% 증가 / 재장전 속도 30% 증가 / 체력 30% 감소',
      '녹아웃 독구름이 라운드 시작 45초 뒤부터 나와요.',
      '문치킨 스킨의 치킨이 또렷하게 보이도록 고쳤어요.',
    ],
  },
  {
    id: '2026-12-25-geunsuni-buffy',
    date: '2026-12-25',
    tag: 'new',
    title: '근수니 버피가 추가됐어요',
    items: [
      '기본공격 버피: 가시 3개 중 가운데 가시가 벽을 통과해요.',
      '가젯 버피: 순간이동 후 1초 동안 은신해요.',
      '하이퍼차지 버피: 발동 중에 쓴 중력 덩어리가 범위에 닿는 벽을 빨아들여 없애요.',
    ],
  },
  {
    id: '2026-12-24-nai-buffy',
    date: '2026-12-24',
    tag: 'new',
    title: '나이 버피가 추가됐어요',
    items: [
      '기본공격 버피: 실내화 폭발에 자신이 맞으면 벽을 넘어 점프해요.',
      '가젯 버피: 반사 방어막이 유지되는 동안 이동속도가 20% 빨라져요.',
      '하이퍼차지 버피: 지속시간 3초 증가, 발동 중 폭발 범위 20% 증가·궁극기 충전 속도 50% 증가. 궁극기를 적에게 맞추면 게이지가 40% 충전돼요.',
    ],
  },
  {
    id: '2026-12-24-haemulpajeon-nerf',
    date: '2026-12-24',
    tag: 'balance',
    title: '해물파전 밸런스 조정',
    items: [
      '해물파전 기본공격 [발차기] 피해: 1,800 → 1,700 (너프, 1레벨 기준). 발차기와 신발을 모두 맞히면 최대 2,200',
      '해물파전 궁극기 [연쇄 돌진] 돌진 1번당 피해: 2,000 → 1,800 (너프, 1레벨 기준)',
    ],
  },
  {
    id: '2026-12-23-powersuit-skin',
    date: '2026-12-23',
    tag: 'new',
    title: '새 스킨: 해물파전 [파워 슈트]',
    items: [
      '해물파전 보석 전용 스킨 [파워 슈트] 추가 (💎 100개): 파란색/은색 파워 슈트 히어로로 변신',
      '기본공격: 손바닥을 뻗어 레이저 발사, 사거리 끝에서는 레이저 탄이 날아감',
      '궁극기: 슈퍼 히어로처럼 빛줄기를 남기며 날아가는 효과 / 하이퍼 차지: 에너지 오라와 회전 고리 효과 (성능 변화 없음)',
    ],
  },
  {
    id: '2026-12-23-nerf-and-feel',
    date: '2026-12-23',
    tag: 'balance',
    title: '밸런스 조정 및 타격감 개선',
    items: [
      '짭새 [은신] 가젯 재사용 대기시간 15초 → 22초 (너프)',
      '똥파리 체력 5,500 → 5,000 (너프, 1레벨 기준)',
      '달걀귀신 [토템 이동] 가젯 재사용 대기시간 15초 → 24초 (너프)',
      '타격감 개선: 피격 시 화면 흔들림/붉은 테두리, 타격 불꽃, 더 크게 튀어오르는 피해 숫자',
      '달걀귀신 토템 위에 체력 숫자 표시',
    ],
  },
  {
    id: '2026-12-23-dalgyalgwisin-new',
    date: '2026-12-23',
    tag: 'new',
    title: '새 캐릭터: 달걀귀신',
    items: [
      '달걀귀신 추가 [대미지 딜러]: 체력 7,000, 이동속도 매우 느림(보통보다 25% 느림)',
      '기본공격 [난사]: 작은 총알 10발을 조준 방향 기준 12도 안에서 조금씩 퍼지게 연사(브롤스타즈 8비트 방식) (발당 350 피해), 난사 중에는 재장전 불가',
      '궁극기 [토템 설치]: 체력 4,000의 토템 설치, 반경 300px 안의 자신을 포함한 아군 공격력 +25% (토템은 1개만 유지)',
      '가젯 [토템 이동]: 내 토템의 위치로 즉시 순간이동 (토템이 없으면 사용 불가)',
    ],
  },
  {
    id: '2026-12-23-danghwang-nerf',
    date: '2026-12-23',
    tag: 'balance',
    title: '당황 밸런스 조정',
    items: [
      '당황 기본공격 피해 20% 감소 (너프, 1레벨 기준): 당 [당 투척] 2,000 → 1,600 / 황 [황 3연사] 총알 1개당 600 → 480',
    ],
  },
  {
    id: '2026-12-23-jibangi-balance',
    date: '2026-12-23',
    tag: 'balance',
    title: '지방이 밸런스 조정',
    items: [
      '지방이 패시브 [구르기] 충돌 최대 피해(최고 속도일 때): 2,000 → 1,300 (너프, 1레벨 기준. 최소 피해 500은 그대로)',
      '지방이 체력: 10,000 → 8,000 (너프, 1레벨 기준)',
    ],
  },
  {
    id: '2026-12-23-haemulpajeon-hyper',
    date: '2026-12-23',
    tag: 'new',
    title: '해물파전 하이퍼 차지 추가!',
    items: [
      '해물파전도 하이퍼 차지를 쓸 수 있어요! (11레벨 달성 후 1000코인) 발동하면 10초 동안 이동속도 25% 증가, 공격력 20% 강화, 받는 피해 10% 감소.',
      '발동 중 궁극기 [연쇄 돌진]으로 맞힌 적은 1초 동안 기절하고, 돌진 중 벽에 부딪히면 벽을 부수고 멈추지 않고 계속 돌진해요.',
    ],
  },
  {
    id: '2026-12-23-nai-hyper',
    date: '2026-12-23',
    tag: 'new',
    title: '나이 하이퍼 차지 추가 + 밸런스 조정',
    items: [
      '나이도 하이퍼 차지를 쓸 수 있어요! (11레벨 달성 후 1000코인) 발동하면 10초 동안 이동속도 10% 증가, 공격력 5% 강화, 받는 피해 10% 감소.',
      '발동 중 기본공격(실내화)은 던진 뒤 0.75초 만에 바로 터지고, 궁극기(슛)는 착지 피해 범위가 30% 넓어지며 착지 지점에서 200px 안의 적은 3초 동안 이동속도가 30% 느려져요.',
      '나이 기본공격 [실내화 던지기] 폭발 피해: 2,500 → 2,200 (너프, 1레벨 기준)',
    ],
  },
  {
    id: '2026-12-23-haemulpajeon-kick-nerf',
    date: '2026-12-23',
    tag: 'balance',
    title: '해물파전 밸런스 조정',
    items: [
      '해물파전 기본공격 [발차기] 피해: 2,000 → 1,800 (너프, 1레벨 기준). 신발 500 피해는 그대로라서 발차기와 신발을 모두 맞히면 최대 2,300 피해예요.',
    ],
  },
  {
    id: '2026-12-23-haemulpajeon-redash',
    date: '2026-12-23',
    tag: 'balance',
    title: '해물파전 궁극기 재돌진',
    items: [
      '해물파전 궁극기 [연쇄 돌진]이 끝난 직후, 끝난 자리에서 250px 안에 적이 있으면 가장 가까운 적에게 한 번 더 돌진해서 같은 방식으로 연쇄해요. (재돌진은 궁극기 1번에 1번만, 벽에 가려진 적/은신·무적인 적은 대상이 아니에요)',
    ],
  },
  {
    id: '2026-12-22-jibangi-balance',
    date: '2026-12-22',
    tag: 'balance',
    title: '지방이 밸런스 조정',
    items: [
      '지방이 패시브 [구르기] 최고 속도일 때 이동속도 증가: +100% → +50% (너프)',
      '지방이 패시브 [구르기] 충돌 최소 피해(가장 느릴 때): 1,000 → 500 (너프, 1레벨 기준. 최고 속도일 때 2,000은 그대로)',
    ],
  },
  {
    id: '2026-12-22-haemulpajeon-monkey',
    date: '2026-12-22',
    tag: 'new',
    title: '🐵 해물파전 스킨 「원숭이」 추가! + 밸런스 조정',
    items: [
      '💎 스킨 상점에서 보석 50개로 해물파전 스킨 「원숭이」를 살 수 있어요. (해물파전을 잠금해제해야 살 수 있어요)',
      '털북숭이 원숭이로 변신! 기본공격을 쓰면 양손을 휙휙 휘두르고, 사거리 끝에서는 신발 대신 바나나가 날아가요. 궁극기 [연쇄 돌진]을 쓰면 눈이 시뻘게진 원숭이가 발광하며 달려들어요. (외형만 바뀌고 성능은 그대로예요)',
      '해물파전 기본공격 [발차기] 피해: 2,200 → 2,000 (너프, 1레벨 기준)',
    ],
  },
  {
    id: '2026-12-22-duel-gauge',
    date: '2026-12-22',
    tag: 'balance',
    title: '듀얼 모드 게이지 이어받기',
    items: [
      '듀얼에서 캐릭터가 쓰러져도 궁극기 게이지와 하이퍼 차지 게이지가 사라지지 않고, 다음에 나오는 캐릭터가 그대로 이어받아요.',
    ],
  },
  {
    id: '2026-12-22-gwari-starpower',
    date: '2026-12-22',
    tag: 'new',
    title: '꽈리 스타파워 2개 추가!',
    items: [
      '[풀파워 돌진]: 탄창이 가득 차 있을 때 기본공격(돌진 박치기)의 돌진 거리가 30% 길어져요.',
      '[죽기 살기]: 체력이 10% 이하가 되면 즉시 1초 동안 이동속도가 100% 빨라져요. 체력을 회복한 뒤 다시 10% 이하가 되면 또 발동해요.',
    ],
  },
  {
    id: '2026-12-21-yeoddongi-starpower',
    date: '2026-12-21',
    tag: 'new',
    title: '여똥이 스타파워 2개 추가!',
    items: [
      '[간식 재충전]: 궁극기(간식 처먹기)를 사용하면 즉시 가젯(프링글스)의 쿨타임이 2초 감소해요.',
      '[끈적한 똥가루]: 기본공격(똥가루)에 닿은 적의 이동속도가 10% 감소해요.',
    ],
  },
  {
    id: '2026-12-21-seongseureopda-starpower',
    date: '2026-12-21',
    tag: 'new',
    title: '성스럽다 스타파워 2개 추가!',
    items: [
      '[터렛 증설]: 궁극기(저격 터렛)를 최대 2개까지 설치할 수 있어요. 3번째를 설치하면 가장 오래된 터렛이 사라져요.',
      '[강화 장갑]: 궁극기(저격 터렛)의 체력이 3,000 증가해요. (6,000 → 9,000)',
    ],
  },
  {
    id: '2026-12-20-haemulpajeon',
    date: '2026-12-20',
    tag: 'new',
    title: '🦶 새 캐릭터 「해물파전」 추가!',
    items: [
      '이동속도가 보통인 어쌔신이에요. 체력 7000 (1레벨 기준) / 🪙 300 코인으로 잠금해제할 수 있어요.',
      '기본공격 「발차기」: 가까운 적에게 발차기를 한 번 해서 2200 피해를 줘요. 발차기 사거리 끝에서 신발이 날아가 맞은 적에게 500 피해를 한 번 더 줘요.',
      '가젯 「회전 발차기」: 주변 사방으로 발을 휘둘러 가까이 있는 모든 적을 0.5초 동안 기절시켜요.',
      '궁극기 「연쇄 돌진」: 앞으로 빠르게 돌진해 닿은 대상에게 2000 피해! 100px 안에 또 다른 적이나 설치물(터렛·문·상자 등)이 있으면 곧바로 그쪽으로 돌진해 계속 피해를 줘요. 최대 4번까지 이어져요.',
    ],
  },
  {
    id: '2026-12-20-majeongwon',
    date: '2026-12-20',
    tag: 'new',
    title: '🥊 새 캐릭터 「마정원」 추가!',
    items: [
      '이동속도가 빠른 탱커예요. 체력 9500 (1레벨 기준).',
      '기본공격 「양손 주먹」: 양손 주먹으로 한 번씩 때려요. 주먹 한 번당 600 피해, 탄창 1개로 최대 1200 피해를 줄 수 있어요.',
      '가젯 「돌진 띄우기」: 기본공격 사거리만큼 앞으로 돌진해요. 부딪힌 적은 500 피해를 받고 공중에 떠올랐다가, 땅에 떨어질 때 500 피해를 한 번 더 받아요.',
      '궁극기 「대지 도약」: 느린 속도로 점프해서 날아가 착지 지점 주변 적에게 1250 광역 피해를 줘요.',
    ],
  },
  {
    id: '2026-12-19-duel',
    date: '2026-12-19',
    tag: 'new',
    title: '🔁 새 모드 「듀얼」 추가!',
    items: [
      '2명이 각자 캐릭터 3개를 순서대로 골라 싸우는 릴레이 모드예요. 캐릭터를 3개 이상 가지고 있으면 참가할 수 있어요.',
      '1번 캐릭터가 먼저 싸우고, 쓰러지면 2초 뒤 2번, 3번 캐릭터가 이어서 나와요. 캐릭터 3개를 모두 잃은 쪽이 패배!',
      '상대의 캐릭터 순서는 나올 때까지 알 수 없어요. 이기면 🪙 60코인과, 사용한 캐릭터 3개가 각각 🏆 10 트로피를 받아요. 캐릭터마다 연승이 쌓이면 더 받을 수 있어요. (AI 듀얼은 코인만 받고 트로피는 변하지 않아요)',
    ],
  },
  {
    id: '2026-12-19-jibangi',
    date: '2026-12-19',
    tag: 'new',
    title: '🛞 새 캐릭터 「지방이」 추가!',
    items: [
      '굴러다니며 몸으로 부딪혀 싸우는 탱커예요. 체력 10000 (1레벨 기준).',
      '같은 방향으로 계속 달리면 점점 빨라지고, 몸으로 부딪히면 속도에 따라 1000~2000 피해를 줘요. 멈추거나 방향을 꺾거나 벽에 부딪히면 속도가 초기화돼요.',
      '기본공격 「열 배출」은 탄창 1개로 주변에 광역 피해 + 잠깐 이동속도 증가 (구르기는 탄창을 쓰지 않아요), 궁극기 「오버드라이브」는 받는 피해 감소 + 빠른 가속, 가젯 「오일 교환」은 보호막이에요.',
    ],
  },
  {
    id: '2026-12-18-buffy-key',
    date: '2026-12-18',
    tag: 'new',
    title: '🔑 버피 열쇠 선물 이벤트!',
    items: [
      '모든 유저에게 🔑 버피 열쇠를 1개씩 드려요. 메인 화면의 이벤트 카드에서 받아 가세요. (계정마다 한 번)',
      '버피 열쇠 1개로 버피 상점에서 아직 없는 버피 중 원하는 1개를 골라 얻을 수 있어요.',
    ],
  },
  {
    id: '2026-12-13-jungan-snowman',
    date: '2026-12-13',
    tag: 'new',
    title: '⛄ 중간 스킨 「눈사람」 추가!',
    items: [
      '🎄 크리스마스 이벤트 상점에서 눈꽃 1,500개로 중간 스킨 「눈사람」을 살 수 있어요. (중간을 잠금해제해야 살 수 있어요)',
      '겉모습이 빨강/초록 목도리와 호랑가시나무 장식 실크햇을 쓴 눈사람으로 바뀌어요.',
      '기본공격은 사탕 지팡이 팔이 얼음빛 부채꼴로 모이며 눈꽃이 터져요.',
      '궁극기 잡아 찢기는 사탕 지팡이 팔과 빨간 벙어리장갑으로 잡고, 찢는 순간 눈덩이/얼음 조각/오너먼트가 터져요.',
      '하이퍼 차지가 발동되면 얼음 가시, 빛으로 만든 크리스마스 트리, 눈보라가 펼쳐지고 황금빛 오라가 몸을 감싸요.',
      '(외형만 바뀌고 성능은 그대로예요)',
    ],
  },
  {
    id: '2026-12-12-mocha-santa',
    date: '2026-12-12',
    tag: 'new',
    title: '🎅 모카 히든 스킨 「산타」 추가!',
    items: [
      '🎄 크리스마스 이벤트 상점에서 눈꽃 2,500개로 히든 등급 모카 스킨 「산타」를 살 수 있어요. (모카를 잠금해제해야 살 수 있어요)',
      '겉모습이 빨간 옷과 하얀 수염, 방울 달린 모자를 쓴 산타로 바뀌어요.',
      '기본공격은 단검 대신 산타 주먹 펀치가 나가요.',
      '궁극기를 쓰면 착지 지점에 커다란 선물 상자가 떨어져 펑 터지며 선물이 사방으로 흩어져요.',
      '하이퍼 차지가 발동되면 선물 비, 황금 빛기둥, 사탕 지팡이 소용돌이가 펼쳐지고, 주먹과 선물 폭발이 황금빛으로 바뀌어요.',
      '(외형만 바뀌고 성능은 그대로예요)',
    ],
  },
  {
    id: '2026-12-12-gwari-rudolph',
    date: '2026-12-12',
    tag: 'new',
    title: '🦌 꽈리 히든 스킨 「루돌프」 추가!',
    items: [
      '🎄 크리스마스 이벤트 상점에서 눈꽃 2,500개로 히든 등급 꽈리 스킨 「루돌프」를 살 수 있어요. (꽈리를 잠금해제해야 살 수 있어요)',
      '겉모습이 반짝이는 빨간 코의 루돌프로 바뀌어요.',
      '기본공격 돌진 박치기를 하면 뒤에서 산타의 썰매가 따라붙어요.',
      '궁극기는 고추 대신 알록달록한 선물 상자가 연사돼요.',
      '하이퍼 차지가 발동되면 황금 빛기둥, 황금 썰매, 오로라, 선물 폭죽이 터지는 화려한 연출이 나와요.',
      '(외형만 바뀌고 성능은 그대로예요)',
    ],
  },
  {
    id: '2026-12-12-xmas-event',
    date: '2026-12-12',
    tag: 'new',
    title: '🎄 크리스마스 이벤트 상점 오픈!',
    items: [
      '메인 화면의 🎄 크리스마스 이벤트 상점에서 하루에 한 번 🎄 눈꽃 200개를 받을 수 있어요. (12월 31일까지)',
      '눈꽃으로 크리스마스 한정 칭호 「메리 크리스마스」「눈꽃 수집가」와 히든 등급 변기통 스킨 「쿠키 왕자」를 살 수 있어요.',
      '「쿠키 왕자」: 기본공격은 쿠키로 만든 크리스마스 트리를 휘두르고, 궁극기 돌진은 크리스마스 연출로 바뀌어요. 하이퍼 차지가 발동되면 화난 표정이 돼요. (외형만 바뀌고 성능은 그대로, 변기통을 잠금해제해야 살 수 있어요)',
      '🎟️ 쏘우다운(AI전·사람전)에서 1등을 하면 눈꽃 뽑기권 3장, 2등은 2장, 3등은 1장을 받아요! 상점에서 뽑으면 🎄 눈꽃 100~1,000개가 나와요.',
      '이벤트가 끝나도 구매한 칭호와 스킨은 계속 쓸 수 있어요.',
    ],
  },
  {
    id: '2026-12-12-danghwang-gem',
    date: '2026-12-12',
    tag: 'balance',
    title: '당황 쨍그랩 수정',
    items: [
      '[쨍그랩] 당황의 AI 짝꿍이 먹은 보석이 이제 플레이어(당황 본인)에게 들어와요.',
    ],
  },
  {
    id: '2026-12-12-jungan-crit-fix',
    date: '2026-12-12',
    tag: 'balance',
    title: '중간 기본공격 수정',
    items: [
      '[문지기 모드] 중간의 기본공격 크리티컬(정면)이 문에 줄 때 광역 피해와 겹쳐서 너무 크게 들어가던 문제를 고쳤어요. 이제 캐릭터에게 주는 크리티컬 피해와 같은 값(13레벨 기준 3,900)이 들어가요.',
      '[쏘우다운] 중간의 기본공격이 정면(크리티컬 범위)으로 상자에 맞으면 크리티컬 피해가 들어가요.',
    ],
  },
  {
    id: '2026-12-12-mocha-starpower',
    date: '2026-12-12',
    tag: 'new',
    title: '모카 스타파워 2개 추가!',
    items: [
      '[전리품 커피]: 적을 처치하면 즉시 체력이 2,000 회복돼요.',
      '[강습 강화]: 궁극기(도약 강습)로 주는 피해가 50% 강해져요.',
    ],
  },
  {
    id: '2026-12-12-jigi-starpower',
    date: '2026-12-12',
    tag: 'new',
    title: '지기 스타파워 2개 추가!',
    items: [
      '[문 수호자]: 문지기 모드에서 지기가 자신의 팀 문과 100px 거리 안에 있으면, 그 문이 받는 피해가 25% 감소해요.',
      '[가속 구슬]: 기본공격(던지기)의 구슬이 멀리 날아갈수록 점점 빨라져요. 사거리 끝에서는 탄속이 최대 1.5배가 돼요. (사거리는 그대로)',
    ],
  },
  {
    id: '2026-12-11-zonekeeper-mode',
    date: '2026-12-11',
    tag: 'new',
    title: '새 게임 모드 [자리지기] 추가!',
    items: [
      '매칭이 되면 [녹아우], [문지기], [쨍그랩], [자리지기] 중 어떤 모드로 할지 정해요.',
      '[자리지기]: 맵 중앙의 큰 원(지름 225px)을 밟고 있으면 우리 팀 게이지가 0.5초에 0.8%씩 차올라요.',
      '원을 먼저 밟은 팀이 자리를 차지하고, 자리를 차지한 팀만 게이지를 올릴 수 있어요.',
      '1:1, 2:2 맵이 세로로 길어졌어요! 시작할 때는 상대 진영이 보이지 않고, 앞으로 나아가면 화면이 따라 움직여요.',
      '자리를 빼앗으려면 원 안에 우리 팀만 있어야 해요. 먼저 게이지 100%를 채우는 팀이 승리!',
    ],
  },
  {
    id: '2026-12-09-gift-event',
    date: '2026-12-09',
    tag: 'new',
    title: '🎁 대방출 선물 이벤트!',
    items: [
      '메인 화면의 이벤트 카드에서 🪙 코인 50,000개 + ✨ 블링 15,000개 + 💎 보석 100개를 한 번에 받을 수 있어요.',
      '계정마다 한 번씩 받을 수 있고, 새로 가입한 분도 받을 수 있어요.',
    ],
  },
  {
    id: '2026-12-09-jjabrol-pass',
    date: '2026-12-09',
    tag: 'new',
    title: '🎫 짭브롤 패스 이벤트 시작!',
    items: ['기존 이벤트는 모두 종료되었어요.', '사람과 하는 모든 모드에서 적을 처치하면 킬이 누적돼요. 킬 20개마다 1단계, 총 20단계!', '블링 · 코인 · 보석 보상이 가득! 20단계를 마치면 칭호 「앙기모찌」를 얻어요.', '칭호는 메인 화면의 칭호 설정에서 캐릭터마다 장착할 수 있고, 대결 시작 화면에서 닉네임 밑에 표시돼요.'],
  },
  {
    id: '2026-12-09-showdown',
    date: '2026-12-09',
    tag: 'new',
    title: '새 모드 "쏘우다운"이 나왔어요',
    items: [
      '5명이 모이면 시작하는 개인전이에요. 맵은 기존 맵의 가로·세로 4배이고, 카메라가 내 캐릭터를 따라다녀요.',
      '맵 곳곳의 상자(체력 6000)를 부수면 에너지 드링크가 나와요. 마실 때마다 체력과 공격력이 10%씩 늘어나요. 쓰러지면 가진 드링크의 절반을 떨궈요.',
      '게임이 시작되고 30초가 지나면 맵 가장자리에서 독구름이 빠르게 몰려와요. 독구름에 닿으면 1초에 최대 체력의 20% 피해를 받으니 중앙으로 모이세요!',
      '마지막까지 살아남은 1등은 트로피 +40, 2등 +15, 3등 +5, 4등 -10, 5등 -25. 쓰러지면 바로 내 순위와 결과가 나와요.',
      'AI 쏘우다운으로 AI 4명과도 할 수 있어요 (1등을 하면 AI전 보상).',
      '시작하고 3분이 지나면 맵 가장자리에서 독구름이 서서히 중앙으로 모여와요. 독구름에 닿으면 1초에 최대 체력의 20% 피해를 받아요.',
    ],
  },
  {
    id: '2026-12-08-system-buffy',
    date: '2026-12-08',
    tag: 'new',
    title: '시스템 버피가 추가됐어요',
    items: [
      '기본공격 버피: 1번·2번 탄창이 2초에 1개씩 재장전돼요. 3번째 탄창까지 모두 쓰면 4초 뒤 한꺼번에 재장전돼요.',
      '가젯 버피: 가젯(점프 강타)으로 적을 맞히면 즉시 궁극기 게이지가 25% 충전돼요.',
      '하이퍼차지 버피: 하이퍼 차지 발동 중 궁극기(거대 소용돌이)가 탄퍼짐 각도 100도로 3개 발사돼요.',
    ],
  },
  {
    id: '2026-12-13-danghwang-balance',
    date: '2026-12-13',
    tag: 'balance',
    title: '당황 밸런스 패치',
    items: [
      'AI가 조종하는 당황의 짝꿍(당/황)은 이제 궁극기·하이퍼 차지 게이지를 채울 수 없어요.',
    ],
  },
  {
    id: '2026-12-13-su',
    date: '2026-12-13',
    tag: 'new',
    title: '새 캐릭터 \"수\"가 나왔어요',
    items: [
      '딜러 수는 체력 5000이에요. 기본공격은 양손으로 번갈아 총알 6발을 연사해요 (발당 500 피해). 연사 중에는 재장전이 멈춰요.',
      '궁극기 \"거대탄 난사\": 거대한 총알 10발을 양손으로 연사해요 (발당 750 피해).',
      '가젯 \"관통탄\": 벽을 관통하는 총알 1발을 발사해 1200 피해를 줘요.',
    ],
  },
  {
    id: '2026-12-16-eojun',
    date: '2026-12-16',
    tag: 'new',
    title: '새 캐릭터 "어준 마스크"가 나왔어요',
    items: [
      '컨트롤러 어준 마스크는 체력 5500이에요. 기본공격은 세 갈래로 갈라지는 스프레이를 뿌려요. 구름은 가까운 쪽부터 사라지고, 안에 있는 적은 0.5초마다 800 피해를 받아요 (한 번에 최대 3회). 바로 앞의 가까운 적에게는 피해가 없어요. 뿌린 스프레이가 사라질 때까지는 다시 공격하거나 재장전할 수 없어요.',
      '가젯 "거리두기": 주변의 적을 밀쳐내요.',
      '궁극기 "마스크 발사": 맞은 적은 5초 동안 공격, 재장전, 이동을 할 수 없어요. 대신 그동안에는 어떤 피해도 받지 않아요.',
    ],
  },
  {
    id: '2026-12-13-maxim',
    date: '2026-12-13',
    tag: 'new',
    title: '새 캐릭터 "맥심"이 나왔어요',
    items: [
      '투척수 맥심은 체력 4500이에요. 기본공격은 폭탄을 멀리(최대 700px) 던져 벽을 넘어 착지시키면, 그 자리에 폭탄 3개가 정삼각형 모양으로 설치돼요. 폭탄은 착지 2.5초 뒤에 터지며 개당 1200 피해를 주고, 적이 닿으면 즉시 터져요.',
      '가젯 "자폭 신호": 즉시 1초 동안 받는 피해가 50% 줄고, 1초 뒤 폭발해서 주변 적에게 1500 피해를 주고 밀쳐내요.',
      '궁극기 "추격 폭탄": 적을 자동으로 쫓아가는 폭탄(체력 4500)을 설치해요. 적에게 닿아 터지면 즉시 2500 피해를 줘요. 적이 부수면 터지지 않고, 10초가 지나면 사라져요.',
    ],
  },
  {
    id: '2026-12-04-danghwang',
    date: '2026-12-04',
    tag: 'new',
    title: '새 캐릭터 "당황"이 나왔어요',
    items: [
      '컨트롤러 당황은 체력 5000의 "당"(2000 피해 투척)으로 시작해요. 궁극기를 쓰면 AI가 조종하는 "황"(사거리 300, 600 피해 3연사, 체력 5000)이 나와 같이 싸워요.',
      '가젯 "육체 교환": 당과 황의 위치와 몸이 바뀌고, 내가 황으로 플레이해요. 사용하면 둘 다 체력 1500 회복. 당과 황이 둘 다 있을 때만 쓸 수 있어요.',
      '당황 본인(플레이어)이 쓰러지면 황이 살아 있어도 사망이에요. 황이 쓰러지는 건 사망이 아니에요.',
    ],
  },
  {
    id: '2026-12-03-ai-aggressive',
    date: '2026-12-03',
    tag: 'balance',
    title: 'AI가 더 공격적으로 바뀌었어요',
    items: [
      'AI가 체력이 아주 낮아질 때까지 쉽게 도망치지 않고, 회복하면 더 빨리 다시 싸우러 와요.',
      '더 가까이 붙어서 싸우고, 반응과 공격 속도가 빨라졌어요. 탄창이 비어도 쉽게 물러나지 않아요.',
      '궁극기·가젯·하이퍼 차지를 더 자주 써요. 약해진 적은 놓치지 않고 쫓고, 적이 안 보이면 적 진영 쪽으로 전진해서 찾아요.',
    ],
  },
  {
    id: '2026-12-03-minmulgogi-reload',
    date: '2026-12-03',
    tag: 'balance',
    title: '보들보들 민물고기 밸런스 패치',
    items: [
      '일반 땅에서의 재장전 시간: 탄창 1개당 3.5초 → 3초 (물이나 덤불 위에서는 그대로 4초)',
    ],
  },
  {
    id: '2026-12-03-jinjeong-pajeon',
    date: '2026-12-03',
    tag: 'new',
    title: '진정 스킨 [해물파전] 추가!',
    items: [
      '스킨 상점에서 🪙 코인으로 구매할 수 있어요.',
      '안경을 쓴 곱슬머리 남학생으로 변신! 기본공격은 따끈한 해물파전이 날아가 파·새우·오징어가 사방으로 흩어져요.',
      '외형만 바뀌고 성능은 그대로예요.',
    ],
  },
  {
    id: '2026-12-03-poison-cloud',
    date: '2026-12-03',
    tag: 'new',
    title: '녹아우 2:2 독구름 추가!',
    items: [
      '2:2 녹아우에서 라운드가 시작되고 3분이 지나면 맵 가장자리에서 독구름이 천천히 밀려와요.',
      '독구름에 닿으면 1초에 최대 체력의 20% 피해를 받아요. 독구름은 플레이어들을 맵 중앙으로 몰아가요.',
      '독구름은 라운드마다 처음부터 다시 시작해요.',
    ],
  },
  {
    id: '2026-12-03-reload-balance',
    date: '2026-12-03',
    tag: 'balance',
    title: '짭새 · 모카 · 업할 밸런스 패치',
    items: [
      '짭새 기본공격(가시 발사) 재장전 시간: 탄창 1개당 2.4초 (기존 1.8초)',
      '모카: 양손 찌르기 4번이 나가는 동안에는 재장전이 멈춰요.',
      '업할: 망치 지진 공격 대기(선딜) 중에는 재장전이 멈춰요.',
    ],
  },
  {
    id: '2026-12-02-jjapsae-police',
    date: '2026-12-02',
    tag: 'new',
    title: '짭새 스킨 [경찰] 추가!',
    items: [
      '💎 스킨 상점에서 💎 50보석으로 구매할 수 있어요.',
      '경찰 모자와 선글라스, 반짝이는 배지를 단 경찰로 변신! 몸 주위에 빨강·파랑 경광등이 번쩍여요.',
      '기본공격은 빨간색 빛으로 바뀌고, 몸을 도는 원은 사이렌 불빛이 돼요.',
      '궁극기 [질주]: 경광등 잔상과 폴리스 라인이 길을 따라 펼쳐져요.',
      '외형만 바뀌고 성능은 그대로예요.',
    ],
  },
  {
    id: '2026-12-02-jjapsae-balance',
    date: '2026-12-02',
    tag: 'balance',
    title: '짭새 밸런스 패치',
    items: [
      '궁극기 [질주]의 돌진 속도가 40% 느려졌어요.',
      '궁극기 [질주]의 돌진 거리가 35% 줄었어요.',
    ],
  },
  {
    id: '2026-12-02-minmulgogi-devil',
    date: '2026-12-02',
    tag: 'new',
    title: '보들보들 민물고기 스킨 [악마] 추가!',
    items: [
      '💎 스킨 상점에서 💎 50보석으로 구매할 수 있어요.',
      '뿔과 박쥐 날개, 뾰족한 꼬리를 가진 멋진 악마로 변신! 몸 주위에 검붉은 어둠의 오라가 일렁여요.',
      '기본공격(돌진/점프)을 하면 악마의 기운이 사방으로 퍼져나가요.',
      '외형만 바뀌고 성능은 그대로예요.',
    ],
  },
  {
    id: '2026-12-02-minmulgogi-balance',
    date: '2026-12-02',
    tag: 'balance',
    title: '보들보들 민물고기 밸런스 패치',
    items: [
      '궁극기 [물속 숨기]로 은신한 뒤 첫 번째 기본공격이 맞힌 적의 현재 체력의 25%만큼 추가 피해를 줘요.',
      '돌진은 지나간 적마다, 점프는 착지 범위 안의 적마다 각각 적용돼요. 은신이 끝나면 효과도 사라져요.',
      '물이나 덤불 속에서 기본공격으로 점프할 때 점프 거리를 조절할 수 있어요. 최대 거리는 돌진 거리(약 180px)와 같아요.',
      '기본공격 [파닥 돌진]의 최대 돌진 거리와 점프 거리가 20% 늘어났어요. (약 150px -> 약 180px)',
      '재장전 시간이 탄창 1개당 3.5초가 되었고, 물이나 덤불 위에서는 4초가 돼요. (기존 2.4초)',
      '화면 아래 탄창 표시가 탄창별 게이지로 바뀌어서, 채워지는 중인 탄창이 얼마나 찼는지 볼 수 있어요.',
    ],
  },
  {
    id: '2026-11-29-minmulgogi',
    date: '2026-11-29',
    tag: 'new',
    title: '새 캐릭터 [보들보들 민물고기] 추가!',
    items: [
      '새 어쌔신 보들보들 민물고기가 등장했어요! 체력 5,300(1레벨 기준) / 이동속도 빠름 / 🪙 300 코인으로 잠금해제할 수 있어요.',
      '물을 건널 수 있어요. 다른 캐릭터는 지나갈 수 없는 물 위도 걸어 다닐 수 있어요.',
      '기본공격 [파닥 돌진]: 일반 땅에서는 앞으로 돌진하고, 물이나 덤불 속에서 쓰면 점프해요. 돌진이든 점프든 2,000 피해(1레벨 기준)를 줘요.',
      '가젯 [분노의 파닥]: 4초 동안 이동속도가 20%, 재장전 속도가 25% 빨라지고 몸 주변에 붉은 기운이 나와요.',
      '궁극기 [물속 숨기]: 4초 동안 은신해요.',
    ],
  },
  {
    id: '2026-11-28-training-dummy',
    date: '2026-11-28',
    tag: 'etc',
    title: '훈련장 허수아비 변경',
    items: [
      '허수아비가 체력을 회복하지 않아요. 체력이 다 닳으면 쓰러지고, 3초 뒤에 제자리에서 풀 체력으로 부활해요.',
    ],
  },
  {
    id: '2026-11-27-gwari-minam-balance',
    date: '2026-11-27',
    tag: 'balance',
    title: '꽈리 · 미남 밸런스 조정',
    items: [
      '꽈리: 기본공격 돌진 시간이 0.15초 → 0.3초로 늘어나서 돌진 속도가 느려졌어요. (돌진하는 거리는 그대로예요)',
      '꽈리: 기본공격 재장전 시간이 탄창 1개당 2.34초 → 2.6초로 늘어났어요.',
      '미남: 가젯 연발 사격을 쓰려면 이제 탄창 1개를 소모해요. 탄창이 없으면 쓸 수 없어요.',
    ],
  },
  {
    id: '2026-11-27-duo-ban-pick',
    date: '2026-11-27',
    tag: 'balance',
    title: '2:2 벤/픽 규칙 변경',
    items: [
      '같은 캐릭터를 두 사람이 벤할 수 없어요. 먼저 벤한 사람이 우선이고, 벤된 캐릭터는 바로 모두에게 보여요.',
      '캐릭터 선택 순서: 한 팀의 1번 → 상대 팀 2명 → 마지막으로 처음 고른 팀의 남은 1명 순서예요. 어느 팀이, 누가 먼저인지는 무작위예요.',
    ],
  },
  {
    id: '2026-11-27-duo-mode-map',
    date: '2026-11-27',
    tag: 'balance',
    title: '2:2 모드/맵이 먼저 정해져요',
    items: [
      '2:2에서 매칭되면 게임 모드와 맵이 무작위로 먼저 정해져요. 그다음 벤 → 캐릭터 선택 순서로 진행하고, 끝나면 바로 시작해요.',
      '벤/선택 화면 위쪽에서 이번 판의 게임 모드와 맵을 확인할 수 있어요.',
    ],
  },
  {
    id: '2026-11-26-duo-order',
    date: '2026-11-26',
    tag: 'balance',
    title: '2:2 선택 순서 변경',
    items: [
      '2:2 벤/픽에서 캐릭터를 고르는 순서가 총 트로피와 상관없이 무작위로 정해져요.',
      '가로 화면(모바일)에서도 벤/픽 화면을 위아래로 스크롤해서 우리 팀과 상대 팀을 확인할 수 있어요.',
    ],
  },
  {
    id: '2026-11-26-jungan-buffy',
    date: '2026-11-26',
    tag: 'new',
    title: '중간 버피 추가! / 3:3 모드 종료',
    items: [
      '기본공격 버피: 양팔 모으기가 발동되기를 기다리는 0.5초 동안 받는 피해가 25% 감소하고, 기본공격 사거리가 10% 늘어나요.',
      '가젯 버피: 질주 보호막이 유지되는 동안 150px 안의 적은 이동속도와 재장전 속도가 10% 느려져요.',
      '하이퍼차지 버피: 하이퍼 차지 지속시간이 2초 늘어나고, 발동 중 벽을 통과해서 이동할 수 있어요.',
      '사람과 하는 3:3 모드가 없어졌어요. 1:1, 2:2, 경쟁전을 이용해 주세요.',
    ],
  },
  {
    id: '2026-11-25-duo-draft',
    date: '2026-11-25',
    tag: 'new',
    title: '2:2 매칭 방식이 바뀌었어요! (벤 · 픽)',
    items: [
      '사람과 하는 2:2는 이제 캐릭터를 고르기 전에 먼저 매칭돼요. 4명이 모이면 캐릭터를 골라요.',
      '2:2 참가 조건: 캐릭터를 8개 이상 보유해야 해요.',
      '벤 단계: 4명이 동시에 캐릭터를 1개씩 벤(선택 금지)할 수 있어요. 같은 캐릭터를 두 사람이 벤할 수는 없어요. 먼저 벤한 사람이 우선이고, 벤된 캐릭터는 바로 공개돼요.',
      '매칭되면 게임 모드와 맵이 무작위로 먼저 정해져요. (투표는 없어졌어요) 모드와 맵을 보고 벤/선택을 해요.',
      '선택 순서: 한 팀의 1명이 먼저 고르고 → 상대 팀 2명 → 마지막으로 처음 고른 팀의 남은 1명이 골라요. (어느 팀이, 누가 먼저인지는 무작위) 이미 뽑힌 캐릭터는 고를 수 없어요.',
      '모두 고르면 바로 게임이 시작돼요.',
      '벤/선택 중에 누가 나가면 기록 없이 매칭이 취소돼요.',
    ],
  },
  {
    id: '2026-11-25-jinwoopark-buffy',
    date: '2026-11-25',
    tag: 'new',
    title: '진우Park 버피 추가!',
    items: [
      '기본공격 버피: 하트를 맞추면 적의 이동속도가 0.5초 동안 10% 감소해요.',
      '가젯 버피: 소다 마시기를 쓰면 3초 동안 이동속도가 10% 빨라져요.',
      '하이퍼차지 버피: 하이퍼 차지 지속시간이 2초 늘어나고, 궁극기를 적에게 맞추면 즉시 궁극기 게이지가 30% 충전돼요.',
    ],
  },
  {
    id: '2026-11-25-jungan-hyper',
    date: '2026-11-25',
    tag: 'new',
    title: '중간 하이퍼 차지 추가!',
    items: [
      '중간에게 하이퍼 차지가 생겼어요. 발동 중 이동속도 30% 증가, 공격력 15% 강화, 받는 피해 25% 감소예요.',
      '발동 중 기본공격(양팔 모으기) 사거리가 25% 늘어나요.',
      '발동 중 기본공격 정면 크리티컬(3000 피해)이 들어가는 범위가 50% 늘어나요. (30도 → 45도)',
    ],
  },
  {
    id: '2026-11-25-seongseureopda-hyper',
    date: '2026-11-25',
    tag: 'balance',
    title: '성스럽다 하이퍼 차지 조정',
    items: [
      '하이퍼 차지 발동 중 저격 터렛 총알의 탄속이 35% 빨라져요.',
    ],
  },
  {
    id: '2026-11-24-seongseureopda-nerf',
    date: '2026-11-24',
    tag: 'balance',
    title: '성스럽다 밸런스 조정',
    items: [
      '체력이 6000 → 5500으로 줄었어요.',
      '이동속도가 빠름 → 보통으로 줄었어요.',
      '기본공격(칼 던지기)이 벽에 튕기면 사거리가 50%가 아니라 25% 늘어나요.',
      '궁극기 저격 터렛이 0.75초가 아니라 1.25초에 한 발씩 발사해요.',
      '궁극기 저격 터렛의 탄속이 30% 느려졌어요.',
      '가젯 저격 사격을 쓰려면 이제 탄창 1개를 소모해요. 탄창이 없으면 쓸 수 없어요.',
    ],
  },
  {
    id: '2026-11-23-ddongpari-hyper',
    date: '2026-11-23',
    tag: 'new',
    title: '똥파리 하이퍼 차지 추가!',
    items: [
      '똥파리에게 하이퍼 차지가 생겼어요. 발동 중 이동속도 20% 증가, 공격력 10% 강화, 받는 피해 10% 감소예요.',
      '발동 중 기본공격(똥 날리기) 충전 속도가 25% 빨라져요. (완전 충전 2초 → 1.6초)',
      '발동 중 기본공격을 충전하는 동안에는 받는 피해가 30% 더 줄어요.',
    ],
  },
  {
    id: '2026-11-23-ekhe-buffy',
    date: '2026-11-23',
    tag: 'new',
    title: '엑헤 버피 추가!',
    items: [
      '기본공격 버피: 계란을 던지면 즉시 체력을 100 회복해요.',
      '가젯 버피: 수호의 파동으로 적을 밀쳐내면 0.5초 동안 이동속도가 50% 빨라져요.',
      '하이퍼차지 버피: 하이퍼 차지 발동 중 닭을 최대 2마리까지 소환할 수 있어요.',
    ],
  },
  {
    id: '2026-11-22-gwari-buffy',
    date: '2026-11-22',
    tag: 'new',
    title: '꽈리 버피 추가!',
    items: [
      '기본공격 버피: 돌진 박치기가 끝난 뒤 0.25초 동안 받는 피해가 20% 감소해요.',
      '가젯 버피: 쌈장 변신이 끝나면 1.5초 동안 이동속도가 20% 빨라져요.',
      '하이퍼차지 버피: 하이퍼 차지 발동 중 적을 처치하면 즉시 탄창을 모두 재장전해요.',
    ],
  },
  {
    id: '2026-11-22-bobae-buffy',
    date: '2026-11-22',
    tag: 'new',
    title: '보배 버피 추가!',
    items: [
      '기본공격 버피: 보배 던지기의 탄속이 25% 빨라져요. (사거리는 그대로)',
      '가젯 버피: 보조배터리 충전의 무방비 상태가 1.5초 → 1초로 짧아져요.',
      '하이퍼차지 버피: 하이퍼 차지 발동 중 기본공격 투사체 크기가 25% 커져요.',
    ],
  },
  {
    id: '2026-11-22-jinwoopark-hyper',
    date: '2026-11-22',
    tag: 'new',
    title: '진우Park 하이퍼 차지 추가!',
    items: [
      '진우Park에게 하이퍼 차지가 생겼어요. 발동 중 이동속도 25% 증가, 받는 피해 5% 감소예요.',
      '발동 중 기본공격(하트)은 적 현재 체력의 40%만큼 피해를 줘요. (기본 35%)',
      '발동 중 궁극기 [소다Bang]은 점프 사거리와 착지 피해 범위가 각각 50% 증가해요.',
    ],
  },
  {
    id: '2026-11-22-uphal-buffy',
    date: '2026-11-22',
    tag: 'new',
    title: '업할 버피 추가!',
    items: [
      '기본공격 버피: 망치 지진의 선딜이 체력이 가득 찼을 때 기준 1.5초 → 1.25초로 짧아져요.',
      '가젯 버피: 방어막을 쓰면 즉시 3초 동안 받는 피해가 10% 감소하는 임시 보호막을 얻어요.',
      '하이퍼차지 버피: 하이퍼 차지 발동 중 1초마다 체력을 300씩 회복해요.',
    ],
  },
  {
    id: '2026-11-22-uphal-hyper',
    date: '2026-11-22',
    tag: 'new',
    title: '업할 하이퍼 차지 추가!',
    items: [
      '업할에게 하이퍼 차지가 생겼어요. 발동 중 이동속도 15% 증가, 공격력 20% 강화, 받는 피해 35% 감소예요.',
      '하이퍼 차지 발동 중 궁극기 [대지 강타]를 쓰면 조준 방향이 아니라 모든 방향으로 지진이 퍼져요.',
    ],
  },
  {
    id: '2026-11-22-mocha-buffy',
    date: '2026-11-22',
    tag: 'new',
    title: '모카 버피 추가!',
    items: [
      '기본공격 버피: 탄창이 1개 더 늘어나요. (3개 → 4개)',
      '가젯 버피: 밧줄 돌진을 쓰면 2초 동안 받는 피해가 25% 감소하는 임시 보호막을 즉시 얻어요.',
      '하이퍼차지 버피: 하이퍼 차지 발동 중 재장전 속도가 25% 빨라져요.',
    ],
  },
  {
    id: '2026-11-15-jungan',
    date: '2026-11-15',
    tag: 'new',
    title: '새 캐릭터 [중간] 추가!',
    items: [
      '새 어쌔신 중간이 등장했어요! 체력 5,500(1레벨 기준) / 이동속도 빠름 / 🪙 300 코인으로 잠금해제할 수 있어요.',
      '기본공격 [양팔 모으기]: 250도 범위로 양팔을 벌렸다 모아 범위 안의 적에게 1,500 피해, 양팔이 모이는 조준 방향 정면에서 맞은 적은 3,000 피해를 받아요.',
      '궁극기 [잡아 찢기]: 조준한 방향으로 벽을 무시하는 손을 뻗어 처음 닿은 적을 끌고 와요. 끌려오다 벽에 박을 때마다 1,000 피해, 끌려온 뒤 양손으로 찢어서 2,500 피해를 줘요. 가젯 [질주 보호막]: 5초 동안 이동속도가 5% 빨라지고 받는 피해가 10% 감소하는 보호막을 얻어요.',
    ],
  },
  {
    id: '2026-11-14-jinjeong',
    date: '2026-11-14',
    tag: 'new',
    title: '새 캐릭터 [진정] 추가!',
    items: [
      '새 서포터 진정이 등장했어요! 체력 5,500(1레벨 기준) / 🪙 300 코인으로 잠금해제할 수 있어요.',
      '기본공격 [광역 휘두르기]: 전방 75도 부채꼴 안의 적에게 1,300 피해, 같은 범위 안의 아군은 700 회복해요.',
      '궁극기 [단체 회복]: 자신을 포함한 모든 아군의 체력을 즉시 2,000씩 회복해요.',
      '가젯 [뿔피리 불기]: 4초 동안 자신을 포함한 모든 아군의 이동속도가 25% 빨라져요.',
    ],
  },
  {
    id: '2026-11-13-jjapsae',
    date: '2026-11-13',
    tag: 'new',
    title: '새 캐릭터 [짭새] 추가!',
    items: [
      '새 캐릭터 짭새가 등장했어요! 체력 6,000(1레벨 기준) / 🪙 300 코인으로 잠금해제할 수 있어요.',
      '기본공격 [가시 발사]: 멋진 가시를 날려요. 사거리 250, 1,500 피해!',
      '짭새 주변에는 원 3개가 계속 돌고 있어요. 원에 닿은 적은 1,500 피해를 받아요. (원에 닿는 순간 즉시 피해를 받아요)',
      '궁극기 [질주]: 조준한 방향으로 300px를 빠르게 돌진해요. 돌진하다 적에게 닿으면 2,000 피해! 궁극기는 사용하기 전에도 충전이 멈추지 않고 최대 3개까지 모아둘 수 있어요.',
      '도는 원에 맞춰도 궁극기가 충전되고, 짭새의 궁극기 충전 속도는 2배예요!',
      '가젯 [은신]: 2초 동안 적에게 보이지 않아요.',
    ],
  },
  {
    id: '2026-11-12-system-comedown-look',
    date: '2026-11-12',
    tag: 'new',
    title: '시스템 울트라 전설 스킨 [너 오늘 내려와] 외형 변경',
    items: [
      '캐릭터가 안경 쓴 여자 선생님의 모습으로 바뀌었어요. (흰 블라우스, 붉은 리본, 이름표)',
      '기본공격 1번째 탄창: A4 용지 비율의 직사각형 종이에 "2의 거듭제곱" 글씨가 적혀 날아가요.',
      '기본공격 2번째 탄창: 반성문처럼 줄 쳐진 직사각형 "회복적 성찰문"이 날아가요.',
      '외형만 바뀌고 피해/속도/사거리 등 성능은 그대로예요.',
    ],
  },
  {
    id: '2026-11-11-system-nerf2',
    date: '2026-11-11',
    tag: 'balance',
    title: '[시스템] 체력·사거리 감소',
    items: [
      '체력: 6,000 → 5,700 (1레벨 기준)',
      '기본공격 1번째 [원거리 구슬] 사거리 30% 감소: 약 800 → 약 560',
      '기본공격 2번째 [던지는 구슬] 사거리 30% 감소: 약 480 → 약 336',
    ],
  },
  {
    id: '2026-11-11-system-gadget-nerf',
    date: '2026-11-11',
    tag: 'balance',
    title: '[시스템] 가젯 조정',
    items: [
      '가젯 [점프 강타]: 착지 지점에 정확히 있던 적이 받는 피해 2,000 → 1,500 (1레벨 기준, 너프)',
    ],
  },
  {
    id: '2026-11-11-yeoddongi-nerf',
    date: '2026-11-11',
    tag: 'balance',
    title: '[여똥이] 공격력 감소',
    items: [
      '여똥이 공격력 20% 감소 (너프)',
      '기본공격 [똥가루 뿌리기] 똥가루 지속 피해: 0.2초마다 175 → 140 (1레벨 기준)',
      '가젯 [프링글스] 피해: 2,000 → 1,600 (1레벨 기준)',
    ],
  },
  {
    id: '2026-11-11-gemgrab-hold',
    date: '2026-11-11',
    tag: 'balance',
    title: '[쨍그랩] 승리 조건 변경',
    items: [
      '이제 팀 보석을 15개 이상 모은 뒤 10초 동안 유지해야 승리해요. (기존: 20개를 모으면 바로 승리)',
      '유지하는 동안 보석이 15개 아래로 내려가면(보석을 든 팀원이 쓰러져 떨구는 등) 10초가 처음부터 다시 시작돼요.',
      '남은 유지 시간이 화면 위쪽 보석 바 아래에 표시돼요. 상대가 유지 중이면 보석을 든 적을 쓰러뜨려 막으세요!',
    ],
  },
  {
    id: '2026-11-11-ekhe-ammo',
    date: '2026-11-11',
    tag: 'balance',
    title: '[엑헤] 탄창 변경',
    items: [
      '기본공격 [계란 던지기] 탄창: 3개 → 1개',
      '재장전 시간: 1.8초 → 2초',
      '탄창 수가 고정이라 기어 [큰 탄창]은 장착할 수 없어요.',
    ],
  },
  {
    id: '2026-11-10-seongseureopda-buffy',
    date: '2026-11-10',
    tag: 'new',
    title: '성스럽다 버피 추가!',
    items: [
      '기본공격 버피: 벽에 튕긴 뒤에 맞은 칼은 10% 추가 피해를 줘요.',
      '가젯 버피: 저격 사격 총알이 적을 맞혀도 사라지지 않고 관통해요.',
      '하이퍼차지 버피: 하이퍼 차지 발동 중 투사체 크기가 5% 증가해요.',
    ],
  },
  {
    id: '2026-11-10-byeongitong-gadget-aim',
    date: '2026-11-10',
    tag: 'balance',
    title: '변기통 가젯 조준 사용',
    items: [
      '변기통의 가젯 [질주]를 이제 장전 후 조준해서 사용해요. 가젯 버튼으로 장전하고, 원하는 방향을 조준한 뒤 공격 입력으로 발사해요. 다시 누르면 장전이 취소돼요.',
    ],
  },
  {
    id: '2026-11-10-byeongitong-buffy',
    date: '2026-11-10',
    tag: 'new',
    title: '변기통 버피 추가!',
    items: [
      '기본공격 버피: 뚫어뻥으로 적을 맞히면 0.2초 동안 이동속도 30% 증가',
      '가젯 버피: 가젯을 사용하면 0.5초 동안 받는 피해 20% 감소 (임시 보호막)',
      '하이퍼차지 버피: 하이퍼 차지 발동 중 받는 피해 20% 추가 감소',
    ],
  },
  {
    id: '2026-11-10-inplace-jump-throw',
    date: '2026-11-10',
    tag: 'balance',
    title: '제자리 점프 · 제자리 투척',
    items: [
      '점프하는 캐릭터(점프 궁극기/가젯)가 이제 제자리에서도 점프할 수 있어요. (최소 거리 제한 삭제)',
      '던지는 캐릭터(투척 기본공격/궁극기)도 이제 자기 발밑 제자리에 던질 수 있어요.',
      'PC는 마우스를 캐릭터 위에 두면, 모바일은 조준 스틱을 살짝만 당기면 제자리로 나가요.',
    ],
  },
  {
    id: '2026-11-10-uphal-hp',
    date: '2026-11-10',
    tag: 'balance',
    title: '업할 체력 상향',
    items: [
      '업할 체력: 10,000 → 12,000 (1레벨 기준)',
    ],
  },
  {
    id: '2026-11-10-pepero-day',
    date: '2026-11-10',
    tag: 'new',
    title: '🍫 빼빼로 데이 이벤트!',
    items: [
      '메인 화면의 🍫 빼빼로 뽑기에서 모든 유저가 11번의 뽑기 기회를 받아요!',
      '한 번 뽑을 때마다 빼빼로를 6번 강화해요. 강화 1번 성공 확률은 50%예요.',
      '강화에 성공한 횟수만큼 코인을 받아요: 0번 0코인 / 1번 1코인 / 2번 11코인 / 3번 111코인 / 4번 1,111코인 / 5번 11,111코인 / 6번 111,111코인!',
    ],
  },
  {
    id: '2026-11-08-system-jiujitsu',
    date: '2026-11-08',
    tag: 'new',
    title: '시스템 전설 스킨 [주짓수 챔피언] 추가!',
    items: [
      '💎 스킨 상점에서 💎 50보석으로 구매할 수 있어요.',
      '검은 띠를 두른 주짓수 선수로 변신! 몸 주위에 불꽃 오라가 일렁여요.',
      '기본공격 3연타: 1타 날아가는 발, 2타 주먹, 3타 불주먹',
      '궁극기: 불회오리 / 가젯 [점프 강타]: 착지하면 불꽃 폭발',
      '외형만 바뀌고 성능은 그대로예요.',
    ],
  },
  {
    id: '2026-11-08-guji',
    date: '2026-11-08',
    tag: 'new',
    title: '신규 캐릭터 [구지] 추가',
    items: [
      '체력 5,500 (1레벨 기준), 이동속도 느림',
      '기본공격 [포격]: 멀리 날아갈수록 피해가 강해져요. 아주 가까이서 맞으면 500, 사거리 끝(500)에서 맞으면 3,000 피해',
      '궁극기 [폭탄 점프]: 서 있던 자리에 폭탄을 남기고 천천히 점프해요. 폭탄은 1초 뒤 터지며 반경 130 안의 적에게 2,000 피해',
      '가젯 [밀쳐내기]: 반경 150 안의 적에게 100 피해를 주고 200만큼 밀쳐내요.',
    ],
  },
  {
    id: '2026-11-08-chacha-gadget',
    date: '2026-11-08',
    tag: 'new',
    title: '차차 가젯 추가!',
    items: [
      '차차에게 가젯 [폭발 로켓]이 생겼어요.',
      '조준한 방향으로 로켓을 발사해요. 적이나 벽에 닿으면 폭발해서 반경 120 안의 적에게 1,800 피해를 줘요.',
    ],
  },
  {
    id: '2026-11-08-bling-event',
    date: '2026-11-08',
    tag: 'new',
    title: '✨ 2만 블링 선물 이벤트!',
    items: [
      '메인 화면의 이벤트 카드에서 ✨ 블링 20,000개를 받을 수 있어요. 계정마다 한 번씩, 새로 가입한 분도 받을 수 있어요.',
      '블링 2,000개로 버피 상점에서 캐릭터 전용 버피를 10번 뽑을 수 있어요!',
    ],
  },
  {
    id: '2026-11-08-boss-change',
    date: '2026-11-08',
    tag: 'balance',
    title: '[보스전] 보석 재도전 폐지',
    items: [
      '보스전은 하루에 1번만 도전할 수 있어요. 보석 10개로 다시 도전하는 기능은 없어졌어요.',
    ],
  },
  {
    id: '2026-11-08-ekhe-hyper',
    date: '2026-11-08',
    tag: 'new',
    title: '[엑헤] 하이퍼 차지 추가',
    items: [
      '엑헤도 최고 레벨(11)을 찍으면 하이퍼 차지를 획득할 수 있어요.',
      '발동하면 10초 동안 이동속도 10% 증가, 공격력 10% 강화, 받는 피해 5% 감소',
      '발동 중 기본공격 [계란 던지기]의 흰자 범위 20% 증가',
      '발동 중 궁극기 [닭 소환]으로 나온 닭의 공격 속도 50% 증가 (돌격 대기시간 1.5초 → 1초)',
    ],
  },
  {
    id: '2026-11-07-chacha-nerf',
    date: '2026-11-07',
    tag: 'balance',
    title: '[차차] 기본공격 조정',
    items: [
      '기본공격 [로켓 발사] 탄속 20% 감소: 480 → 384',
      '기본공격 [로켓 발사] 사거리 30% 감소: 약 544 → 약 381',
    ],
  },
  {
    id: '2026-11-07-chacha-balance',
    date: '2026-11-07',
    tag: 'balance',
    title: '[차차] 밸런스 조정',
    items: [
      '기본공격 [로켓 발사] 탄속 감소: 640 → 480 (사거리는 그대로)',
      '궁극기 충전 속도 25% 증가',
    ],
  },
  {
    id: '2026-11-07-chacha',
    date: '2026-11-07',
    tag: 'new',
    title: '신규 캐릭터 [차차] 추가',
    items: [
      '체력 6,000 (1레벨 기준)',
      '기본공격 [로켓 발사]: 로켓 3개를 탄퍼짐 60도로 발사 (개당 1,250 피해)',
      '궁극기는 충전이 끝나면 [이] [서] [황] [문] 중 하나가 무작위로 정해지고, 궁극기 버튼 밑에 표시돼요.',
      '[이]: 거대한 로켓을 발사, 폭발 범위 안의 적에게 3,000 광역 피해',
      '[서]: 작은 로켓 5개를 빠르게 연사, 로켓당 1,300 피해',
      '[황]: 탄퍼짐 60도로 로켓 6개 발사, 개당 1,000 피해',
      '[문]: 불덩이를 던져 불길을 만듦, 범위 안의 적은 이동속도 30% 감소 + 1초당 500 피해',
    ],
  },
  {
    id: '2026-11-07-ekhe-pool-nerf',
    date: '2026-11-07',
    tag: 'balance',
    title: '엑헤 기본공격 너프',
    items: [
      '엑헤 흰자 지속 피해(첫 피해 제외): 0.2초마다 252 → 약 176 (30% 감소, 1레벨 기준)',
    ],
  },
  {
    id: '2026-11-07-move-speed-tier-2',
    date: '2026-11-07',
    tag: 'balance',
    title: '캐릭터 이동속도 조정',
    items: [
      '지기 이동속도: 보통 → 빠름 (+10%)',
      '똥파리 이동속도: 보통 → 빠름 (+10%)',
      '원효대사 이동속도: 보통 → 느림 (-10%)',
      '여똥이 이동속도: 보통 → 느림 (-10%)',
    ],
  },
  {
    id: '2026-11-07-gear-quick-reload',
    date: '2026-11-07',
    tag: 'balance',
    title: '기어 [빠른 재장전] 버프',
    items: [
      '기어 [빠른 재장전]: 재장전 속도 증가량 10% → 15%',
    ],
  },
  {
    id: '2026-11-07-gear-fast-projectile',
    date: '2026-11-07',
    tag: 'balance',
    title: '기어 [빠른 투사체] 버프',
    items: [
      '기어 [빠른 투사체]: 투사체 속도 증가량 10% → 20%',
    ],
  },
  {
    id: '2026-11-07-uphal-windup-hp',
    date: '2026-11-07',
    tag: 'balance',
    title: '업할 기본공격 선딜 조정',
    items: [
      '업할 기본공격(망치 지진)의 선딜이 체력에 비례해서 줄어들어요. 체력이 가득 차 있으면 1.5초 뒤, 체력이 줄어들수록 더 빨리 내리쳐요. (체력 50% → 0.75초, 최소 0.2초)',
    ],
  },
  {
    id: '2026-11-07-uphal-balance',
    date: '2026-11-07',
    tag: 'balance',
    title: '업할 기본공격 조정',
    items: [
      '업할 기본공격(망치 지진) 공격 범위: 28도 → 33.6도 (20% 증가)',
      '업할 기본공격(망치 지진) 선딜(1초) 동안 공격 방향을 바꿀 수 없어요. 공격 버튼을 누른 순간의 방향으로 지진이 나가요.',
    ],
  },
  {
    id: '2026-11-07-nai-flight-time',
    date: '2026-11-07',
    tag: 'balance',
    title: '나이 기본공격 착지 시간 조정',
    items: [
      '나이의 실내화가 던진 뒤 땅에 떨어지기까지 걸리는 시간: 2초 → 1.25초',
    ],
  },
  {
    id: '2026-11-06-move-speed-tier',
    date: '2026-11-06',
    tag: 'balance',
    title: '캐릭터별 이동속도 단계 추가',
    items: [
      '캐릭터마다 이동속도가 느림(보통보다 10% 느림) / 보통 / 빠름(보통보다 10% 빠름) 세 단계로 나뉘어요.',
      '모카, 슈, 성스럽다의 이동속도가 빠름이 됐어요. 다른 캐릭터는 지금과 같은 보통이에요.',
      '캐릭터 카드에서 이동속도 단계를 볼 수 있어요.',
    ],
  },
  {
    id: '2026-11-06-mobile-attack-cancel',
    date: '2026-11-06',
    tag: 'new',
    title: '모바일 공격 취소 추가',
    items: [
      '모바일에서 공격 스틱을 끌어 조준하다가 손가락을 스틱 가운데(점선 원)로 되돌리면 공격이 취소돼요.',
      '취소 구역에 들어오면 스틱이 붉게 바뀌고, 이 상태로 손가락을 떼면 공격이 나가지 않아요. 다시 바깥으로 끌면 조준이 이어져요.',
    ],
  },
  {
    id: '2026-11-06-mobile-floating-stick',
    date: '2026-11-06',
    tag: 'new',
    title: '모바일 이동 조이스틱 개선',
    items: [
      '모바일에서 이동 조이스틱이 손가락을 따라다녀요. 손가락이 스틱 밖으로 밀려도 스틱이 함께 움직여서 조작이 끊기지 않아요.',
      '손가락을 떼면 스틱은 원래 자리로 돌아가요.',
    ],
  },
  {
    id: '2026-11-06-coin-10000-event',
    date: '2026-11-06',
    tag: 'new',
    title: '🪙 1만 코인 대방출 이벤트!',
    items: [
      '모든 유저에게 10,000코인을 무료로 드려요!',
      '메인 화면의 이벤트 카드에서 받을 수 있고, 계정마다 한 번씩 받을 수 있어요. 새로 가입한 분도 받을 수 있어요.',
    ],
  },
  {
    id: '2026-11-06-system-third-ammo',
    date: '2026-11-06',
    tag: 'balance',
    title: '시스템 기본공격 조정',
    items: [
      '시스템의 3번째 탄창(소용돌이) 공격력: 3,000 → 2,500 (1레벨 기준)',
    ],
  },
  {
    id: '2026-11-03-ekhe-first-tick',
    date: '2026-11-03',
    tag: 'balance',
    title: '엑헤 기본공격 변경',
    items: [
      '엑헤의 계란은 이제 깨진 자리에 직접 주는 피해가 없어요.',
      '흰자에 닿은 적은 첫 번째 피해로 1,440(1레벨 기준)을 받고, 그 뒤로는 0.2초마다 252 피해를 받아요. (지속 피해 30% 감소: 360 → 252)',
    ],
  },
  {
    id: '2026-11-03-ekhe-pool-charge',
    date: '2026-11-03',
    tag: 'balance',
    title: '엑헤 궁극기 충전 변경',
    items: [
      '엑헤의 흰자 지속 피해로도 궁극기 게이지가 충전돼요.',
      '흰자 위에 1초 내내 서 있는 적에게 지속 피해를 주면, 계란 직접 적중 1번만큼 충전돼요.',
    ],
  },
  {
    id: '2026-11-03-jinwoopark-buff',
    date: '2026-11-03',
    tag: 'balance',
    title: '진우Park 기본공격 버프',
    items: [
      '진우Park의 하트가 주는 비례 피해: 적 현재 체력(+보호막)의 30% → 35%',
    ],
  },
  {
    id: '2026-11-03-ekhe-buff',
    date: '2026-11-03',
    tag: 'balance',
    title: '엑헤 기본공격 버프',
    items: [
      '엑헤의 계란이 던진 뒤 1초 뒤에 땅에 떨어져요.',
      '엑헤 기본공격 공격력이 2배로 늘었어요. 계란이 깨진 자리에 직접 맞으면 720 → 1,440, 흰자에 닿으면 0.2초마다 180 → 360 피해예요. (1레벨 기준)',
    ],
  },
  {
    id: '2026-11-03-nai-balance',
    date: '2026-11-03',
    tag: 'balance',
    title: '나이 기본공격 조정',
    items: [
      '나이의 실내화가 던진 뒤 땅에 떨어지기까지 걸리는 시간: 1.5초 → 2초',
      '나이의 실내화 폭발 범위: 30% 감소',
    ],
  },
  {
    id: '2026-11-01-halloween-end',
    date: '2026-11-01',
    tag: 'etc',
    title: '🎃 할로윈 이벤트 종료',
    items: [
      '할로윈 이벤트가 끝났어요. 함께해 주셔서 고마워요! 🎃👻',
      'AI전 승리 보너스 코인(50~500코인)은 더 이상 지급되지 않아요. 이미 받은 코인은 그대로 유지돼요.',
    ],
  },
  {
    id: '2026-10-31-gwari-gadget',
    date: '2026-10-31',
    tag: 'balance',
    title: '꽈리 가젯 변경',
    items: [
      '꽈리의 가젯이 [재장전 가속]에서 [쌈장 변신]으로 바뀌었어요.',
      '조준한 방향으로 몸이 쌈장으로 변해 2초 동안 이동해요. 변해 있는 동안은 어떤 피해도 받지 않고 벽을 통과할 수 있어요. 맵 끝은 넘어갈 수 없어요.',
      '스킨을 장착하고 있으면 쌈장 대신 먹구름이 되어 이동해요.',
    ],
  },
  {
    id: '2026-10-31-system-change',
    date: '2026-10-31',
    tag: 'balance',
    title: '시스템 변경',
    items: [
      '기본공격 후 돌진하는 거리가 약 30% 줄었어요. (약 77px → 약 54px)',
      '가젯이 [긴급 재장전]에서 [파괴 바람]으로 바뀌었어요. 조준한 방향으로 작은 바람을 발사해서, 맞은 적의 보호막을 피해 없이 즉시 파괴해요.',
    ],
  },
  {
    id: '2026-10-31-ranked',
    date: '2026-10-31',
    tag: 'new',
    title: '🏆 경쟁전 추가!',
    items: [
      '메인 화면에 [경쟁전]이 생겼어요. 1:1로만 진행돼요.',
      '매칭되면 티어가 높은 사람이 먼저 캐릭터를 고르고, 나중에 고르는 사람은 상대가 고른 캐릭터를 보고 골라요. (선택 시간 20초, 시간이 지나면 무작위 선택)',
      '이기면 경쟁전 점수 50~100점을 얻고, 지면 25~50점을 잃어요. (0점 아래로는 내려가지 않아요)',
      '티어: 브론즈(0~99) / 실버(100~299) / 골드(300~499) / 다이아(500~999) / 페인(1000~1999) / 초인(2000~2999) / 프로(3000~)',
      '코인·트로피·전적은 일반 1:1과 똑같이 반영돼요. 경기 도중 나가면 패배로 처리돼요.',
    ],
  },
  {
    id: '2026-10-31-minam-gadget',
    date: '2026-10-31',
    tag: 'balance',
    title: '미남 가젯 [연발 사격] 변경',
    items: [
      '미남 가젯 [연발 사격]: 총알 3개가 빠르게 날아가는 건 그대로이고, 총알 1개당 피해가 1레벨 기준 1,500에서 750으로 줄었어요.',
    ],
  },
  {
    id: '2026-10-31-big-mag',
    date: '2026-10-31',
    tag: 'new',
    title: '새 기어 [큰 탄창] 추가!',
    items: [
      '영웅 등급 기어 [큰 탄창]이 기어 상점에 추가됐어요. 장착하면 탄창이 3개에서 4개로 늘어나지만, 이동속도가 10% 감소해요.',
      '탄창이 3개로 고정인 시스템에는 장착할 수 없어요.',
    ],
  },
  {
    id: '2026-10-30-ai-battle',
    date: '2026-10-30',
    tag: 'balance',
    title: 'AI전 개편 · AI가 더 똑똑해졌어요',
    items: [
      'AI 대결의 쉬움/어려움 구분이 없어지고 [AI전] 하나로 합쳐졌어요. 보상은 이기면 🪙 50코인 + 🏆 트로피 30이에요. (전적·연승에는 영향이 없어요)',
      'AI가 날아오는 투사체와 투척물 착지 지점을 보고 피해요.',
      '움직이는 적을 더 정확하게 예측해서 조준하고, 벽 뒤에 숨은 적에게는 낭비하지 않고 각을 잡아요.',
      '내 사거리와 상대 사거리를 비교해서, 사거리가 길면 거리를 유지하며 싸우고 짧으면 빠르게 붙어서 싸워요.',
      '마무리 타이밍에 궁극기를 사용하고, 맞으면 움직임 패턴을 바꿔서 쉽게 읽히지 않아요.',
      'AI도 매 판 무작위 기어 3개를 장착하고, 하이퍼 차지가 있는 캐릭터는 게이지가 차면 하이퍼 차지를 사용해요.',
    ],
  },
  {
    id: '2026-10-29-dol',
    date: '2026-10-29',
    tag: 'new',
    title: '새 캐릭터 [미지의 돌] 추가!',
    items: [
      '새 캐릭터 미지의 돌이 등장했어요! 체력 5,500(1레벨 기준) / 🪙 300 코인으로 잠금해제할 수 있어요.',
      '기본공격 [돌 던지기]: 짧은 거리를 날아가는 돌을 던져요. 갈라지기 전에 적에게 맞으면 2,000 피해!',
      '돌이 사거리 끝에 닿으면 5개의 조각으로 100도 범위로 퍼지며 짧은 거리를 더 날아가요. 조각에 맞으면 조각 1개당 400 피해를 줘요. (벽에 먼저 닿으면 갈라지지 않아요)',
      '궁극기 [바위 돌진]: 앞으로 돌진해요. 돌진하다 적에게 닿으면 1,500 피해를 주고, 그 적은 돌진이 끝날 때까지 앞으로 밀려가며 0.5초마다 500 피해를 받아요.',
      '밀려가는 동안 적은 아무것도 할 수 없어요. 꽈리·변기통처럼 돌진하는 캐릭터도 돌진이 끊긴 채 그대로 밀려나요. 돌이나 밀려가는 적이 벽에 닿으면 돌진이 멈춰요.',
    ],
  },
  {
    id: '2026-10-29-geunsuni-teleport-symmetry',
    date: '2026-10-29',
    tag: 'fix',
    title: '근수니 순간이동 범위 표시 / 가시 대칭',
    items: [
      '근수니 가젯 [순간이동]을 장전하면 최대 이동 범위와 도착 지점이 화면에 표시돼요.',
      '근수니 기본공격 [가시 발사]의 양옆 가시가 좌우 대칭으로 구불거리며 날아가요.',
    ],
  },
  {
    id: '2026-10-28-geunsuni-basic-change',
    date: '2026-10-28',
    tag: 'balance',
    title: '근수니 기본공격 변경',
    items: [
      '근수니 기본공격 [가시 발사]: 가운데 가시 1개는 구불거리지 않고 앞으로 곧게 날아가요.',
      '양옆으로 구불구불 날아가는 가시 2개의 피해가 1레벨 기준 개당 1,000으로 바뀌었어요. (가운데 가시는 1,500 그대로)',
    ],
  },
  {
    id: '2026-10-28-geunsuni',
    date: '2026-10-28',
    tag: 'new',
    title: '새 캐릭터 [근수니] 추가!',
    items: [
      '새 캐릭터 근수니가 등장했어요! 체력 5,500(1레벨 기준)',
      '기본공격 [가시 발사]: 개당 1,500 피해의 가시 3개를 60도로 퍼뜨려 발사해요. 가시는 직선이 아니라 구불구불한 궤도로 느리게 날아가요.',
      '궁극기 [중력 덩어리]: 거대한 구체를 벽을 무시하고 던져 블랙홀을 만들어요. 블랙홀 범위에 들어온 적은 즉시 가운데로 빨려 들어가고, 범위 안의 모든 투사체는 중앙으로 모여요.',
      '시스템 기본공격이 투사체를 먼저 발사한 뒤 이동 방향으로 돌진하도록 바뀌었어요.',
    ],
  },
  {
    id: '2026-10-27-halloween-start',
    date: '2026-10-27',
    tag: 'new',
    title: '🎃 할로윈 이벤트 시작!',
    items: [
      '할로윈 이벤트가 시작됐어요! 🎃👻',
      'AI전에서 승리할 때마다 기본 보상에 더해 🪙 50~500코인을 추가로 받아요!',
      '추가 코인은 승리할 때마다 무작위로 정해지고, 이벤트는 종료 공지가 나올 때까지 계속돼요.',
      '기어 상점 버튼도 메인 화면 맨 위로 옮겨서 더 쉽게 찾을 수 있어요.',
    ],
  },
  {
    id: '2026-10-22-wonhyo-hyper',
    date: '2026-10-22',
    tag: 'new',
    title: '원효대사 하이퍼 차지 추가!',
    items: [
      '하이퍼 차지 발동 중 이동속도 10% 증가, 공격력 5% 강화, 받는 피해 5% 감소!',
      '기본공격(해골물)의 웅덩이 지속시간과 범위가 50% 증가해요.',
      '이 상태로 궁극기(은신)를 쓰면 은신하는 동안 벽을 통과할 수 있어요. 은신이 끝났을 때 벽에 끼어 있으면 밖으로 밀려나요.',
    ],
  },
  {
    id: '2026-10-18-gemgrab-mode',
    date: '2026-10-18',
    tag: 'new',
    title: '새 게임 모드 [쨍그랩] 추가!',
    items: [
      '매칭이 되면 [녹아우], [문지기], [쨍그랩] 중 어떤 모드로 할지 투표해요. 표가 같으면 무작위로 정해져요.',
      '[쨍그랩]: 맵 중앙의 구멍에서 5초에 한 번 보라색 보석이 나와요. 보석에 닿으면 획득하고, 머리 위에 가진 보석 수가 보여요.',
      '죽으면 가지고 있던 보석을 모두 떨구고 죽어요. 떨어진 보석은 누구나 주울 수 있어요.',
      '우리 팀이 가진 보석이 합쳐서 20개가 되면 승리해요!',
    ],
  },
  {
    id: '2026-10-14-gatekeeper-mode',
    date: '2026-10-14',
    tag: 'new',
    title: '새 게임 모드 [문지기] 추가 + 리스폰 변경!',
    items: [
      '매칭이 되면 [녹아우]와 [문지기] 중 어떤 모드로 할지 투표해요. 표가 같으면 무작위로 정해져요.',
      '[녹아우]: 상대를 먼저 쓰러뜨려 목표 킬 수에 도달하면 승리해요.',
      '[문지기]: 상대 리스폰 근처에 있는 문을 공격해서 먼저 파괴하면 승리해요. 문은 모든 공격으로 부술 수 있어요.',
      '리스폰 위치가 정해졌어요. 한 팀은 맵 위쪽, 다른 팀은 맵 아래쪽에서 시작하고 다시 나타나요.',
      '리스폰한 직후 3초 동안은 무적이에요.',
    ],
  },
  {
    id: '2026-10-14-mocha-hyper-balance',
    date: '2026-10-14',
    tag: 'balance',
    title: '모카 하이퍼 차지 추가 + 밸런스 조정',
    items: [
      '모카에게 하이퍼 차지가 생겼어요. 발동 중 이동속도 30% 증가, 공격력 25% 강화예요. (받는 피해는 그대로)',
      '발동 중에는 궁극기 충전량이 80% 늘고, 궁극기 [도약 강습]의 점프 거리가 25% 늘어요.',
      '모든 캐릭터의 하이퍼 차지 게이지 충전량이 15% 증가했어요.',
      '변기통 체력(1레벨 기준): 8,000 → 7,500 (너프)',
    ],
  },
  {
    id: '2026-10-14-system-mad',
    date: '2026-10-14',
    tag: 'new',
    title: '시스템 스킨 [미친 과학자] + 하이퍼 차지 추가!',
    items: [
      '시스템의 새 스킨 [미친 과학자]가 상점에 나왔어요. 헝클어진 머리와 번쩍이는 고글, 하얀 실험 가운 차림이에요.',
      '기본공격 3연타가 1타 반도체 칩, 2타 배터리, 3타 날아가는 기계 3대로 바뀌고, 궁극기는 번개가 휘몰아치는 전기 회오리가 돼요. (외형만 바뀌고 성능은 그대로예요)',
      '시스템에게 하이퍼 차지가 생겼어요. 발동 중 이동속도 20% 증가, 공격력 25% 증가, 받는 피해 5% 감소예요.',
      '발동 중 궁극기 [거대 소용돌이]는 크기(공격 범위)가 50% 커지고, 띄워진 적이 땅에 떨어지면 2초 동안 기절해요.',
    ],
  },
  {
    id: '2026-10-13-byeongitong-hyper',
    date: '2026-10-13',
    tag: 'new',
    title: '변기통 하이퍼 차지 추가!',
    items: [
      '변기통에게 하이퍼 차지가 생겼어요. 발동 중 이동속도 15% 증가, 공격력 10% 증가, 받는 피해 10% 감소예요.',
      '발동 중에 궁극기 [변기 돌진]을 쓰면 돌진했다가 출발한 자리로 다시 돌아오면서, 갈 때와 올 때 모두 피해와 기절을 줘요.',
    ],
  },
  {
    id: '2026-10-13-nai-chef',
    date: '2026-10-13',
    tag: 'new',
    title: '나이 스킨 [주방장] 추가!',
    items: [
      '나이의 새 스킨 [주방장]이 상점에 나왔어요. 하얀 조리복과 높은 요리모자를 쓴 주방장으로 변신해요.',
      '기본공격은 실내화 대신 은쟁반을 던져요. 쟁반이 떨어지면 접시 파편이 튀며 터져서 범위 피해를 줘요.',
      '궁극기는 프라이팬을 내려찍고 불꽃이 활활 타오르는 강타로, 반사 방어막은 반짝이는 은색 요리 뚜껑 모양으로 바뀌어요.',
      '(외형만 바뀌고 성능은 그대로예요)',
    ],
  },
  {
    id: '2026-10-13-balance-2',
    date: '2026-10-13',
    tag: 'balance',
    title: '밸런스 조정',
    items: [
      '엑헤 궁극기 [닭 소환] 닭의 체력: 8,000 → 5,000 (너프)',
      '성스럽다 궁극기 [저격 터렛 설치] 터렛의 체력: 4,000 → 6,000 (버프)',
      '여똥이 기본공격 [똥가루 뿌리기] 공격력 30% 감소: 똥가루 지속 피해 0.2초마다 250 → 175 (너프)',
    ],
  },
  {
    id: '2026-10-13-ekhe-balance',
    date: '2026-10-13',
    tag: 'balance',
    title: '엑헤 밸런스 조정',
    items: [
      '엑헤 기본공격 [계란 던지기] 공격력 40% 감소',
      '직접 적중 피해: 1,200 → 720',
      '흰자 지속 피해: 0.2초마다 300 → 180',
    ],
  },
  {
    id: '2026-10-11-uphal-magma',
    date: '2026-10-11',
    tag: 'new',
    title: '업할 스킨 [마그마] 추가!',
    items: [
      '업할의 새 스킨 [마그마]가 상점에 나왔어요. 뿔 달린 현무암 갑옷에 용암이 흐르는 화산 거인으로 변신해요.',
      '지진을 내려칠 준비를 하면 용암 망치가 점점 달아오르고, 지진이 터지면 땅이 갈라지며 용암 균열과 불기둥이 솟구쳐요. 궁극기는 더 크고 많은 불기둥이 터져요.',
      '(외형만 바뀌고 성능은 그대로예요)',
    ],
  },
  {
    id: '2026-10-11-mocha-shadow',
    date: '2026-10-11',
    tag: 'new',
    title: '모카 스킨 [섀도우] 추가!',
    items: [
      '모카의 새 스킨 [섀도우]가 상점에 나왔어요. 붉은 눈이 빛나는 그림자 암살자로 변신해요.',
      '양손 찌르기는 진홍빛 쌍검이 잔상과 초승달 검기를 남기고, 도약 강습은 어둠 속을 가르며 날아가 착지하면 그림자 가시가 터져요.',
      '(외형만 바뀌고 성능은 그대로예요)',
    ],
  },
  {
    id: '2026-10-11-gwari-car',
    date: '2026-10-11',
    tag: 'new',
    title: '꽈리 스킨 [자동차] 추가!',
    items: [
      '꽈리의 새 스킨 [자동차]가 상점에 나왔어요. 겉모습이 빨간 스포츠카로 바뀌어요.',
      '기본공격 돌진은 타이어 자국, 불꽃, 먼지를 남기며 질주하는 연출로 바뀌어요.',
      '궁극기는 고추 대신 타이어 3개가 굴러가요. (외형만 바뀌고 성능은 그대로예요)',
    ],
  },
  {
    id: '2026-10-11-nai-gadget',
    date: '2026-10-11',
    tag: 'new',
    title: '나이 가젯 추가!',
    items: [
      '나이에게 가젯 [반사 방어막]이 생겼어요.',
      '2초 동안 방어막을 둘러서, 자신에게 날아오는 적의 모든 투사체를 원래 쏜 사람 쪽으로 튕겨내요. 튕겨낸 투사체는 나이의 것이 돼서 원래 쏜 사람에게 피해를 줘요.',
      '실내화 같은 포물선 투척도 착지 폭발이 방어막에 닿으면 던진 곳으로 되돌아가요. 사용 후 15초 뒤에 다시 쓸 수 있어요.',
    ],
  },
  {
    id: '2026-10-10-daily-draw',
    date: '2026-10-10',
    tag: 'new',
    title: '일일 뽑기 추가! · AI 대결 코인 보상',
    items: [
      '메인 화면에 [일일 뽑기]가 생겼어요. 하루에 한 번(매일 0시 한국 시간에 초기화) 50 ~ 1,000 코인을 뽑을 수 있어요!',
      '등급은 희귀 / 초희귀 / 영웅 / 신화 / 전설이 있고, 높은 등급일수록 더 많은 코인이 나와요. 확률은 뽑기 화면에서 확인할 수 있어요.',
      `AI 대결에서 이기면 이제 ${AI_COIN_REWARD}코인을 받아요. (트로피, 전적, 미션은 여전히 기록되지 않아요.)`,
      '앙기모찌 이벤트가 종료되었어요. 참여해 주셔서 감사합니다!',
    ],
  },
  {
    id: '2026-10-09-nai',
    date: '2026-10-09',
    tag: 'new',
    title: '새 캐릭터 [나이] 등장!',
    items: [
      '투척수 [나이]가 추가됐어요. 체력은 1레벨 기준 6,000이에요.',
      '기본 공격 [실내화 던지기]: 실내화를 포물선으로 던져요. 벽을 넘어 날아가서 땅에 착지하면 폭발하고, 폭발 범위의 적에게 2,000 피해(1레벨 기준)를 줘요. 던지는 거리는 조준으로 조절할 수 있어요.',
      '궁극기 [슛]: 조준한 곳으로 점프해서 착지 지점의 적에게 1,500 피해(1레벨 기준)를 주고 1초 동안 기절시켜요.',
    ],
  },
  {
    id: '2026-10-07-ddongpari-gadget',
    date: '2026-10-07',
    tag: 'new',
    title: '똥파리 가젯 추가!',
    items: [
      '똥파리에게 가젯 [폭탄 똥]이 생겼어요.',
      '조준한 방향으로 똥을 발사해요. 적이나 벽에 닿으면 폭발해서 반경 130 안의 적에게 1,500 피해(1레벨 기준)를 줘요.',
      '아무것도 맞히지 못해도 사거리 끝에서 폭발해요. 사용 후 15초 뒤에 다시 쓸 수 있어요.',
    ],
  },
  {
    id: '2026-10-07-ddongpari',
    date: '2026-10-07',
    tag: 'new',
    title: '신규 캐릭터 「똥파리」 출시!',
    items: [
      '탄창 없이 충전해서 쏘는 캐릭터 똥파리가 추가되었어요. 🪙 300 코인으로 잠금해제할 수 있어요. (체력 5,500)',
      '기본공격 [똥 날리기]: 공격 버튼을 누르고 있는 동안 충전해요. 오래 충전할수록 피해가 800 ~ 3,000(1레벨 기준)까지 세져요. 최대 3초 충전, 손을 떼면 발사!',
      '똥을 발사하면 1.5초 동안은 다음 똥을 발사할 수 없어요.',
      '충전하는 동안에는 이동속도가 30% 느려져요. 기절하거나 쓰러지면 충전이 취소돼요.',
      '궁극기 [가시 발사]: 벽(장애물)을 통과하는 가시를 조준한 방향으로 발사해 2,500 피해(1레벨 기준)를 줘요.',
    ],
  },
  {
    id: '2026-10-07-system-ult-wall',
    date: '2026-10-07',
    tag: 'balance',
    title: '시스템 궁극기 변경',
    items: [
      '시스템 궁극기 [거대 소용돌이]가 이제 벽(장애물)에 닿아도 사라지지 않고 그대로 통과해요. (맵 가장자리에서는 사라져요)',
    ],
  },
  {
    id: '2026-10-07-system-nerf',
    date: '2026-10-07',
    tag: 'balance',
    title: '시스템 밸런스 조정',
    items: [
      '시스템 체력: 6,500 → 6,000 (1레벨 기준)',
    ],
  },
  {
    id: '2026-10-07-fewer-walls',
    date: '2026-10-07',
    tag: 'etc',
    title: '맵 벽 줄이기',
    items: [
      '모든 맵의 벽 수를 줄여서 시야와 이동이 더 시원해졌어요. (고전 사원: 벽 9개 → 5개, 사거리: 벽 12개 → 6개)',
    ],
  },
  {
    id: '2026-10-07-jinwoopark-buff',
    date: '2026-10-07',
    tag: 'balance',
    title: '진우Park 버프',
    items: [
      '진우Park 기본공격(하트 발사하기) 피해: 적 현재 체력의 25% → 30% (보호막이 있으면 보호막까지 합친 체력 기준)',
    ],
  },
  {
    id: '2026-10-07-dash-pierce',
    date: '2026-10-07',
    tag: 'balance',
    title: '돌진 공격 개선',
    items: [
      '피해를 주는 모든 돌진 공격(꽈리의 돌진 박치기, 변기통의 변기 돌진)이 이제 적을 관통해요. 닿는 순간 멈추지 않고 그대로 지나가며, 지나간 적마다 한 번씩 피해와 기절을 줘요.',
      '돌진이 더 자연스럽게 보이도록 움직임을 부드럽게 다듬었어요. 처음엔 빠르다가 점점 느려지며 멈춰요.',
      '돌진 중 벽에 닿으면 튕겨나가거나 벽을 따라 미끄러지지 않고, 닿은 자리에서 그대로 멈춰요.',
      '시스템의 돌진은 총알을 쏜 0.2초 뒤에 시작돼요.',
    ],
  },
  {
    id: '2026-10-06-system',
    date: '2026-10-06',
    tag: 'new',
    title: '신규 캐릭터 「시스템」 출시!',
    items: [
      '탄창이 특별한 캐릭터 시스템이 추가되었어요. 🪙 300 코인으로 잠금해제할 수 있어요. (체력 6,000)',
      '기본공격 [시스템 콤보]: 탄창 3개가 각각 다른 공격이에요. 1번 탄창은 원거리 구슬(1,000 피해), 2번 탄창은 중거리로 던지는 구슬(1,500 피해), 3번 탄창은 중심각 90도 범위로 소용돌이 3개를 날려요(개당 3,000 피해, 사거리 약 150).',
      '탄창 3개를 모두 사용해야 3초 뒤에 한꺼번에 재장전돼요.',
      '공격할 때마다 투사체를 먼저 발사하고, 발사한 직후 지금 이동 중인 방향으로 짧게 돌진해요. (가만히 서 있을 땐 돌진하지 않아요)',
      '궁극기 [거대 소용돌이]: 거대한 소용돌이를 날려 맞은 적들을 하늘로 띄워요. 벽에 닿아도 사라지지 않고 통과해요. 떠 있는 동안은 움직일 수 없고, 땅에 떨어질 때 1,500 피해를 입어요.',
      '가젯 [긴급 재장전]: 탄창을 즉시 가득 채워요.',
    ],
  },
  {
    id: '2026-10-05-jinwoopark-uphal-balance',
    date: '2026-10-05',
    tag: 'balance',
    title: '진우Park · 업할 밸런스 조정',
    items: [
      '진우Park 궁극기 [소다Bang] 피해: 3,000 → 2,000 (1레벨 기준)',
      '진우Park 궁극기 [소다Bang] 최대 점프 거리: 300 → 180 (40% 감소)',
      '업할 체력: 9,000 → 10,000 (1레벨 기준)',
    ],
  },
  {
    id: '2026-10-05-jinwoopark',
    date: '2026-10-05',
    tag: 'new',
    title: '신규 캐릭터 「진우Park」 출시!',
    items: [
      '하트를 쏘는 캐릭터 진우Park이 추가되었어요. 🪙 300 코인으로 잠금해제할 수 있어요. (체력 6,500)',
      '기본공격 [하트 발사하기]: 중거리로 하트를 발사해 맞은 적의 현재 체력의 30% 피해를 줘요. 보호막이 있으면 보호막까지 합친 체력의 30%예요.',
      '하트에 맞은 적의 체력이 750 이하라면 즉사해요!',
      '궁극기 [소다Bang]: 벽을 무시하고 조준한 방향으로 중거리(100~180)를 점프해, 착지 지점 주변 적에게 2,000 피해를 주고 바깥으로 밀쳐내요. 점프 중에는 공격을 받지 않아요.',
      '가젯 [소다 마시기]: 체력을 즉시 2,000 회복해요.',
    ],
  },
  {
    id: '2026-10-05-uphal-mocha-balance',
    date: '2026-10-05',
    tag: 'balance',
    title: '업할 · 모카 밸런스 조정',
    items: [
      '업할 기본공격(망치 지진) 공격 범위: 40도 → 28도 (30% 감소)',
      '업할 기본공격(망치 지진) 사거리: 280 → 196 (30% 감소)',
      '업할 기본공격(망치 지진) 기절 시간: 0.5초 → 0.3초',
      '업할 기본공격(망치 지진)은 이제 공격 버튼을 누른 뒤 1초 뒤에 발동해요. 그동안 이동할 수 없지만 조준 방향은 돌릴 수 있고, 발동 전에는 붉은 경고 범위가 표시돼요. 선딜 중 기절하면 공격이 취소돼요.',
      '모카 기본공격(양손 찌르기) 사거리: 75 → 90 (20% 증가)',
      '모카 궁극기(도약 강습) 최대 점프 거리: 380 → 304 (20% 감소)',
      '모카 기본공격 판정 개선: 상대 몸이 부채꼴 가장자리에 조금만 걸쳐도 맞고, 위치 오차를 감안한 추가 판정 거리도 생겼어요.',
    ],
  },
  {
    id: '2026-10-05-jigi-balance',
    date: '2026-10-05',
    tag: 'balance',
    title: '지기 밸런스 조정',
    items: [
      '지기 기본공격(던지기) 피해: 2,500 → 2,000 (1레벨 기준)',
      '지기 기본공격(던지기) 탄속: 420 → 360 (조금 느려졌어요. 사거리는 그대로예요)',
    ],
  },
  {
    id: '2026-10-05-halloween-teaser',
    date: '2026-10-05',
    tag: 'etc',
    title: '🎃 할로윈 이벤트 예고!',
    items: [
      '곧 할로윈 이벤트가 찾아와요! 🎃👻',
      '이벤트 내용과 기간은 준비되는 대로 공지사항으로 알려드릴게요. 조금만 기다려 주세요!',
    ],
  },
  {
    id: '2026-10-05-gwari-balance',
    date: '2026-10-05',
    tag: 'balance',
    title: '꽈리 밸런스 조정',
    items: [
      '꽈리 기본공격 [돌진 박치기] 돌진 거리: 약 198 → 약 129 (35% 감소)',
    ],
  },
  {
    id: '2026-10-05-uphal',
    date: '2026-10-05',
    tag: 'new',
    title: '신규 캐릭터 「업할」 출시!',
    items: [
      '망치를 휘두르는 탱커 캐릭터 업할이 추가되었어요. 🪙 300 코인으로 잠금해제할 수 있어요. (체력 9,000)',
      '기본공격 [망치 지진]: 조준 방향으로 중거리 지진을 일으켜 2,000 피해를 주고 0.5초 동안 기절시켜요.',
      '궁극기 [대지 강타]: 망치를 매우 강하게 내리쳐 더 넓고 먼 범위의 적에게 3,000 피해 + 2초 기절!',
      '가젯 [방어막]: 3,000 피해를 막아주는 방어막을 즉시 얻어요.',
    ],
  },
  {
    id: '2026-10-05-mocha',
    date: '2026-10-05',
    tag: 'new',
    title: '신규 캐릭터 「모카」 출시!',
    items: [
      '어쌔신 캐릭터 모카가 추가되었어요. 🪙 300 코인으로 잠금해제할 수 있어요.',
      '기본공격 [양손 찌르기]: 양손으로 4번 빠르게 찌릅니다. (한 번당 450 피해, 사거리 짧음, 재장전 속도 50% 빠름)',
      '궁극기 [도약 강습]: 벽을 무시하고 조준한 방향으로 점프해 착지 지점 주변 적에게 1,000 피해! 점프 중에는 공격을 받지 않아요.',
      '점프 거리는 조준으로 조절할 수 있어요. (PC: 마우스 위치 / 모바일: 오른쪽 스틱을 당긴 정도, 100~380)',
      '가젯 [기합 충전]: 4초에 걸쳐 궁극기 게이지를 50% 채웁니다.',
    ],
  },
  {
    id: '2026-10-05-mocha-balance',
    date: '2026-10-05',
    tag: 'balance',
    title: '모카 밸런스 조정',
    items: [
      '모카 체력: 5,500 → 4,500 (1레벨 기준)',
      '모카 기본공격 피해: 500 → 450 (1레벨 기준, 찌르기 한 번당)',
    ],
  },
  {
    id: '2026-10-05-dash-fix',
    date: '2026-10-05',
    tag: 'fix',
    title: '돌진 버그 수정',
    items: [
      '변기통의 궁극기와 꽈리의 기본공격으로 돌진한 직후 뒤로 밀려나던 문제를 수정했어요.',
      '돌진뿐 아니라 기절/넉백이 끝난 직후에도 위치가 튀던 현상이 함께 개선되었어요.',
    ],
  },
];

// 개발자 모드에서 올린 공지(저장소에 보관) + 코드에 적힌 공지(ANNOUNCEMENTS)를 합친 전체 목록. 개발자 공지가 항상 위(최신)에 온다.
let customAnnouncements = []; // 최신순
const MAX_CUSTOM_ANNOUNCEMENTS = 100;
const NOTICE_TAGS = ['new', 'balance', 'fix', 'etc'];
function allAnnouncements() {
  return [...customAnnouncements.map(({ createdAt, ...a }) => ({ ...a, custom: true })), ...ANNOUNCEMENTS];
}

// 마스터 수치의 합: 모든 캐릭터의 마스터 단계(마스터1=1, 마스터2=2 ...)를 더한 값. 대결(VS) 화면에 표시
function masterSumOf(u) {
  const master = TROPHY_RANKS.find((r) => r.step);
  return Object.keys(CHARACTERS).reduce((sum, id) => {
    const t = (u.trophies && u.trophies[id]) || 0;
    return sum + (t >= master.min ? Math.floor((t - master.min) / master.step) + 1 : 0);
  }, 0);
}
// 참가자(사람)들의 마스터 합을 읽어 이 경기의 사람들에게 보냄. 경기 시작을 늦추지 않도록 matchFound 를 보낸 뒤에 따로 처리
async function sendMasterSums(entries) {
  const humans = entries.filter((e) => !e.isBot && e.userKey);
  const sums = {};
  await Promise.all(humans.map(async (e) => {
    try {
      const u = await db.findUser(e.userKey);
      if (u) sums[e.socket.id] = masterSumOf(u);
    } catch (err) {
      console.error('마스터 합 조회 실패', e.userKey, err);
    }
  }));
  entries.filter((e) => !e.isBot).forEach((e) => e.socket.emit('masterSums', sums));
}
function publicProfile(u) {
  const trophies = {};
  for (const id in CHARACTERS) trophies[id] = (u.trophies && u.trophies[id]) || 0;
  const streaks = {};
  for (const id in CHARACTERS) streaks[id] = (u.streaks && u.streaks[id]) || 0;
  const levels = {};
  for (const id in CHARACTERS) levels[id] = levelOf(u, id);
  const gearMaxByChar = {};
  for (const id in CHARACTERS) gearMaxByChar[id] = gearMaxFor(u, id);
  const equippedSkins = {};
  for (const id in CHARACTERS) { const sk = equippedSkinOf(u, id); if (sk) equippedSkins[id] = sk; }
  return { username: u.name, coins: u.coins, gems: u.gems || 0, bling: u.bling || 0, buffyKeys: u.buffyKeys || 0, gemResetCost: GEM_SHOP_RESET_COST, wins: u.wins || 0, losses: u.losses || 0, unlocked: effectiveUnlocked(u), prices: allPrices(),
    skinCatalog: skinCatalogPublic(), skins: ownedSkinsOf(u), equippedSkins, hypers: ownedHypersOf(u), gears: ownedGearsOf(u), gearShop: gearShopView(u), gearCatalog: GEAR_CATALOG.map((g) => ({ id: g.id, name: g.name, rarity: g.rarity, desc: g.desc, excludeChars: Object.keys(CHARACTERS).filter((cid) => !gearAllowedOn(g.id, cid)) })), gearRarities: Object.values(GEAR_RARITIES), gearMax: GEAR_MAX_PER_CHARACTER, gearMaxByChar, gearExtraSlotLevel: GEAR_EXTRA_SLOT_LEVEL, starPowers: ownedStarPowersOf(u), equippedStarPowers: equippedStarPowersMapOf(u), starPowerCatalog: starPowerCatalogPublic(), starPowerPrice: STAR_POWER_PRICE, starPowerRequiredLevel: STAR_POWER_REQUIRED_LEVEL, gearSellRatio: GEAR_SELL_RATIO, hyperPrice: HYPER_PRICE, hyperRequiredLevel: HYPER_REQUIRED_LEVEL, buffies: ownedBuffiesOf(u), buffyCatalog: buffyCatalogPublic(), buffyPrice: BUFFY_PRICE, trophyRoad: trophyRoadView(u), trophyRoadPlus: trophyRoadPlusView(u), rankedRoad: rankedRoadView(u), trophies, streaks, missions: missionsView(u), repeatMissions: repeatMissionsView(u), ranks: TROPHY_RANKS, characters: buildCharacterInfo(levels), levels, levelTable: LEVEL_TABLE_PUBLIC, maxLevel: MAX_CHARACTER_LEVEL, isAdmin: u.key === ADMIN_KEY, announcements: allAnnouncements(), dailyDraw: dailyDrawView(u), pepero: peperoView(u), boss: bossView(u),
    aiBonusEvent: halloweenBonusView(),
    pass: passView(u), titles: titlesView(u),
    xmas: xmasView(u), // 🎄 크리스마스 이벤트 상점 (진행 중이 아니면 null)
    gemExchange: GEM_EXCHANGE,
    rankedEligibility: rankedEligibility(u),
    duoEligibility: duoEligibility(u), // 2:2 참가 조건(캐릭터 8개 이상) 충족 여부와 현재 보유 수 - 클라이언트가 안내에 사용
    rankedScore: u.rankedScore || 0, rankedTiers: RANKED_TIERS.map((t) => ({ id: t.id, name: t.name, min: t.min, icon: t.icon })),
    events: activeEvents().map((e) => ({ id: e.id, name: e.name, coins: e.coins || 0, gems: e.gems || 0, bling: e.bling || 0, buffyKeys: e.buffyKeys || 0, desc: e.desc, endsAt: e.endsAt || null, claimed: (u.redeemed || []).includes(eventClaimCode(e)) })) };
}

// ----- 저장소 -----
// MONGODB_URI 환경변수가 있으면 MongoDB(영구 저장)를, 없으면 JSON 파일을 사용한다.
// 주의: Render는 재시작/재배포 때 서버 파일이 초기화되므로, 실제 서비스에서는 반드시 MONGODB_URI를 설정할 것.
// (정적 파일 서빙 폴더 밖인 임시 폴더를 기본값으로 써서, 계정 파일이 브라우저로 내려받아지지 않게 함)
const USERS_FILE = process.env.USERS_FILE || path.join(os.tmpdir(), 'brawl-users.json');
const ANNOUNCE_FILE = process.env.ANNOUNCE_FILE || path.join(os.tmpdir(), 'brawl-announcements.json'); // 개발자 모드로 올린 공지 (MongoDB를 쓰면 DB에 저장됨)

function cloneUser(u) {
  return u ? { ...u, unlocked: [...(u.unlocked || [])], skins: [...(u.skins || [])], hypers: [...(u.hypers || [])], buffies: [...(u.buffies || [])], starPowers: [...(u.starPowers || [])], equippedStarPowers: { ...(u.equippedStarPowers || {}) }, gears: (u.gears || []).map((g) => ({ ...g })), gearShop: [...(u.gearShop || [])], equippedSkins: { ...(u.equippedSkins || {}) }, trophies: { ...(u.trophies || {}) }, streaks: { ...(u.streaks || {}) }, levels: { ...(u.levels || {}) }, redeemed: [...(u.redeemed || [])], titles: [...(u.titles || [])], equippedTitles: { ...(u.equippedTitles || {}) }, missions: u.missions ? { day: u.missions.day, progress: { ...(u.missions.progress || {}) }, claimed: [...(u.missions.claimed || [])] } : undefined, repeatMissions: u.repeatMissions ? JSON.parse(JSON.stringify(u.repeatMissions)) : undefined, dailyDraw: u.dailyDraw ? { ...u.dailyDraw } : undefined } : null;
}

function createFileDb() {
  let users = {};
  let announcements = [];
  let saveTimer = null;
  function scheduleSave() {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      const tmp = USERS_FILE + '.tmp';
      fs.writeFile(tmp, JSON.stringify(users), (err) => {
        if (err) return console.error('계정 파일 저장 실패', err);
        fs.rename(tmp, USERS_FILE, (e) => e && console.error('계정 파일 저장 실패', e));
      });
    }, 300);
  }
  return {
    kind: 'file',
    async init() {
      try { users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')); } catch (e) { users = {}; }
      console.warn(`[계정] JSON 파일 저장소 사용 중 (${USERS_FILE}). Render에서는 재시작 시 데이터가 사라질 수 있으니 MONGODB_URI 설정을 권장합니다.`);
    },
    async findUser(key) { return cloneUser(users[key]); },
    async createUser(u) {
      if (users[u.key]) return false;
      users[u.key] = cloneUser(u);
      scheduleSave();
      return true;
    },
    // newStreak: 그 캐릭터의 새 연승 수 (null이면 연승 기록을 건드리지 않음)
    async addResult(key, coins, won, charId, trophies, newStreak, skipCount) {
      const u = users[key];
      if (!u) return null;
      u.coins += coins;
      if (trophies && charId) {
        u.trophies = u.trophies || {};
        u.trophies[charId] = Math.max(0, (u.trophies[charId] || 0) + trophies);
        const gained = missingTrophyTitles(u); // 캐릭터 트로피 칭호
        if (gained.length) u.titles = [...(u.titles || []), ...gained];
      }
      if (newStreak != null && charId) {
        u.streaks = u.streaks || {};
        u.streaks[charId] = newStreak;
      }
      if (!skipCount) { if (won) u.wins = (u.wins || 0) + 1; else u.losses = (u.losses || 0) + 1; } // skipCount: 듀얼처럼 한 매치에서 캐릭터 여러 개를 정산할 때 승/패 횟수는 한 번만 셈
      scheduleSave();
      return cloneUser(u);
    },
    async buyCharacter(key, charId, price) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if (u.unlocked.includes(charId)) return { ok: false, reason: 'already', user: cloneUser(u) };
      if (u.coins < price) return { ok: false, reason: 'coins', user: cloneUser(u) };
      u.coins -= price;
      u.unlocked.push(charId);
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 코인 → 보석 교환: 코인 차감과 보석 지급을 한 번에 처리
    async exchangeGems(key, coinCost, gems) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if ((u.coins || 0) < coinCost) return { ok: false, reason: 'coins', user: cloneUser(u) };
      u.coins -= coinCost;
      u.gems = (u.gems || 0) + gems;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    async buySkin(key, skinId, price, currency = 'coins') {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      u.skins = u.skins || [];
      if (u.skins.includes(skinId)) return { ok: false, reason: 'already', user: cloneUser(u) };
      const field = currency === 'gems' ? 'gems' : 'coins';
      if ((u[field] || 0) < price) return { ok: false, reason: 'coins', user: cloneUser(u) };
      u[field] = (u[field] || 0) - price;
      u.skins.push(skinId);
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 🎟️ 눈꽃 뽑기권 지급 / 뽑기 (뽑기권 1장 사용 + 눈꽃 지급을 한 번에)
    async addSnowTicket(key, n = 1) {
      const u = users[key];
      if (!u) return null;
      u.snowTickets = (u.snowTickets || 0) + n;
      scheduleSave();
      return cloneUser(u);
    },
    async drawSnow(key, snow) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if ((u.snowTickets || 0) < 1) return { ok: false, reason: 'noTicket', user: cloneUser(u) };
      u.snowTickets -= 1;
      u.snow = (u.snow || 0) + snow;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 🎄 크리스마스 이벤트: 하루 한 번 눈꽃 받기 / 눈꽃으로 칭호·스킨 구매
    async claimSnow(key, dayKey, amount) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if (u.snowClaimDay === dayKey) return { ok: false, reason: 'already', user: cloneUser(u) };
      u.snow = (u.snow || 0) + amount;
      u.snowClaimDay = dayKey;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    async buyXmasItem(key, kind, refId, price) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      const field = kind === 'skin' ? 'skins' : 'titles';
      u[field] = u[field] || [];
      if (u[field].includes(refId)) return { ok: false, reason: 'already', user: cloneUser(u) };
      if ((u.snow || 0) < price) return { ok: false, reason: 'snow', user: cloneUser(u) };
      u.snow -= price;
      u[field].push(refId);
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 하이퍼 차지 구매: 최고 레벨 + 코인 차감 + 지급을 한 번에 처리
    // 기어 상점 칸이 아직 없으면 만들어 줌
    async ensureGearShop(key, slots) {
      const u = users[key];
      if (!u) return null;
      if (!Array.isArray(u.gearShop) || u.gearShop.length !== GEAR_SHOP_SIZE || !u.gearShop.every((id) => gearById(id))) { u.gearShop = slots; scheduleSave(); }
      return cloneUser(u);
    },
    // 기어 구매: slot 칸에 expectedGearId 가 그대로 있고 코인이 충분할 때만. 칸은 newGearId 로 바뀌고, 산 기어는 보유 목록에 추가됨(장착 캐릭터 없음)
    async buyGear(key, slot, expectedGearId, price, newGearId, uid) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if (!Array.isArray(u.gearShop) || u.gearShop[slot] !== expectedGearId) return { ok: false, reason: 'stale', user: cloneUser(u) };
      if (u.coins < price) return { ok: false, reason: 'coins', user: cloneUser(u) };
      u.coins -= price;
      u.gears = u.gears || [];
      u.gears.push({ uid, gearId: expectedGearId, charId: null });
      u.gearShop[slot] = newGearId;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 기어 상점 리셋: 보석 cost 개를 쓰고 상점 칸 전체를 새 기어(newSlots)로 바꿈
    async resetGearShop(key, cost, newSlots) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if ((u.gems || 0) < cost) return { ok: false, reason: 'gems', user: cloneUser(u) };
      u.gems -= cost;
      u.gearShop = [...newSlots];
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 기어 판매: 보유 목록에서 uid 기어를 지우고 refund 코인을 돌려줌 (장착 중이어도 판매 가능). expectedGearId 는 서버가 계산한 환급액의 기준
    async sellGear(key, uid, expectedGearId, refund) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      const idx = (u.gears || []).findIndex((x) => x.uid === uid && x.gearId === expectedGearId);
      if (idx < 0) return { ok: false, reason: 'notOwned', user: cloneUser(u) };
      u.gears.splice(idx, 1);
      u.coins = (u.coins || 0) + refund;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 기어 장착/해제/이동: charId 가 null 이면 해제. 한 캐릭터에 max개까지만
    async equipGear(key, uid, charId, max) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      const g = (u.gears || []).find((x) => x.uid === uid);
      if (!g) return { ok: false, reason: 'notOwned', user: cloneUser(u) };
      // 한 번 캐릭터에 장착한 기어는 다른 캐릭터로 옮기거나 해제할 수 없음 (같은 캐릭터로 다시 요청하면 그대로 성공)
      if (g.charId) return g.charId === (charId || null) ? { ok: true, user: cloneUser(u) } : { ok: false, reason: 'locked', user: cloneUser(u) };
      if (charId && (u.gears || []).some((x) => x.charId === charId && x.uid !== uid && x.gearId === g.gearId)) return { ok: false, reason: 'duplicate', user: cloneUser(u) };
      if (charId && (u.gears || []).filter((x) => x.charId === charId && x.uid !== uid).length >= max) return { ok: false, reason: 'full', user: cloneUser(u) };
      g.charId = charId || null;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 스타파워 구매: 캐릭터가 requiredLevel 이상이고 코인이 충분할 때만 (이미 가진 스타파워는 실패)
    async buyStarPower(key, spId, charId, price, requiredLevel) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      u.starPowers = u.starPowers || [];
      if (u.starPowers.includes(spId)) return { ok: false, reason: 'already', user: cloneUser(u) };
      if (levelOf(u, charId) < requiredLevel) return { ok: false, reason: 'level', user: cloneUser(u) };
      if (u.coins < price) return { ok: false, reason: 'coins', user: cloneUser(u) };
      u.coins -= price;
      u.starPowers.push(spId);
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 스타파워 장착/해제: spId 가 null 이면 해제. 보유한 스타파워만 장착 가능
    async equipStarPower(key, charId, spId) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if (spId && !(u.starPowers || []).includes(spId)) return { ok: false, reason: 'notOwned', user: cloneUser(u) };
      u.equippedStarPowers = u.equippedStarPowers || {};
      if (spId) u.equippedStarPowers[charId] = spId; else delete u.equippedStarPowers[charId];
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    async buyHyper(key, charId, price, requiredLevel) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      u.hypers = u.hypers || [];
      if (u.hypers.includes(charId)) return { ok: false, reason: 'already', user: cloneUser(u) };
      if (levelOf(u, charId) < requiredLevel) return { ok: false, reason: 'level', user: cloneUser(u) };
      if (u.coins < price) return { ok: false, reason: 'coins', user: cloneUser(u) };
      u.coins -= price;
      u.hypers.push(charId);
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 스킨 장착/해제. skinId 가 null 이면 기본 스킨으로 되돌림. 보유한 스킨만 장착 가능
    async equipSkin(key, charId, skinId) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if (skinId && !(u.skins || []).includes(skinId)) return { ok: false, reason: 'notOwned', user: cloneUser(u) };
      u.equippedSkins = u.equippedSkins || {};
      if (skinId) u.equippedSkins[charId] = skinId; else delete u.equippedSkins[charId];
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    async upgradeCharacter(key, charId, fromLevel, cost) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if (levelOf(u, charId) !== fromLevel) return { ok: false, reason: 'level', user: cloneUser(u) };
      if (u.coins < cost) return { ok: false, reason: 'coins', user: cloneUser(u) };
      u.coins -= cost;
      u.levels = u.levels || {};
      u.levels[charId] = fromLevel + 1;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 여러 보상을 한꺼번에 받기: codes 중 하나라도 이미 받았으면 아무것도 지급하지 않고 'used' (호출한 쪽이 목록을 다시 계산해서 재시도)
    async redeemCodes(key, codes, coins, gems = 0) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      u.redeemed = u.redeemed || [];
      if (codes.some((c) => u.redeemed.includes(c))) return { ok: false, reason: 'used', user: cloneUser(u) };
      u.redeemed.push(...codes);
      u.coins += coins;
      if (gems) u.gems = (u.gems || 0) + gems;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    async redeemCode(key, code, coins, gems = 0, bling = 0, buffyKeys = 0) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      u.redeemed = u.redeemed || [];
      if (u.redeemed.includes(code)) return { ok: false, reason: 'used', user: cloneUser(u) };
      u.redeemed.push(code);
      u.coins += coins;
      if (gems) u.gems = (u.gems || 0) + gems;
      if (bling) u.bling = (u.bling || 0) + bling;
      if (buffyKeys) u.buffyKeys = (u.buffyKeys || 0) + buffyKeys;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 🍫 빼빼로 뽑기: 남은 기회가 있을 때만 기회 1회 차감(사용 횟수 +1) + 코인 지급
    async claimPepero(key, maxDraws, coins) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if ((u.peperoUsed || 0) >= maxDraws) return { ok: false, reason: 'used', user: cloneUser(u) };
      u.peperoUsed = (u.peperoUsed || 0) + 1;
      u.peperoCoins = (u.peperoCoins || 0) + coins;
      u.coins += coins;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 일일 뽑기: 마지막으로 뽑은 지 cooldownMs 가 지났을 때만 코인 지급 + 뽑은 시각 기록 저장
    async claimDailyDraw(key, now, cooldownMs, tier, coins) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if (u.dailyDraw && u.dailyDraw.at && now < u.dailyDraw.at + cooldownMs) return { ok: false, reason: 'used', user: cloneUser(u) };
      u.coins += coins;
      u.dailyDraw = { at: now, tier, coins };
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 보스전: 오늘(day) 아직 도전하지 않았을 때만 도전 기록을 남긴다 (하루 1번)
    async claimBossAttempt(key, day) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if (u.bossDay === day) return { ok: false, reason: 'used', user: cloneUser(u) };
      u.bossDay = day;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    async releaseBossAttempt(key, day) { // 매치가 시작되지 못했을 때 도전 기회를 돌려줌
      const u = users[key];
      if (u && u.bossDay === day) { delete u.bossDay; scheduleSave(); }
    },
    // 보석 차감 (보스전 추가 도전용): 보석이 충분할 때만 cost 개를 씀
    async spendGems(key, cost) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if ((u.gems || 0) < cost) return { ok: false, reason: 'gems', user: cloneUser(u) };
      u.gems -= cost;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    async addGems(key, gems) { // 보석 지급/환불 (보스전이 시작되지 못했을 때 등)
      const u = users[key];
      if (!u) return null;
      u.gems = (u.gems || 0) + gems;
      scheduleSave();
      return cloneUser(u);
    },
    // 버피 뽑기: 블링을 내고 버피 1개를 얻음 (이미 가진 버피면 실패)
    async buyBuffy(key, buffyId, price) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      u.buffies = u.buffies || [];
      if (u.buffies.includes(buffyId)) return { ok: false, reason: 'already', user: cloneUser(u) };
      if ((u.bling || 0) < price) return { ok: false, reason: 'bling', user: cloneUser(u) };
      u.bling -= price;
      u.buffies.push(buffyId);
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 🔑 버피 열쇠 지급 (이벤트/개발자 모드). 열쇠는 코인/보석/블링과 별개의 아이템
    async addBuffyKeys(key, n) {
      const u = users[key];
      if (!u) return null;
      u.buffyKeys = (u.buffyKeys || 0) + n;
      scheduleSave();
      return cloneUser(u);
    },
    // 🔑 버피 열쇠 사용: 열쇠 1개를 내고 고른 버피 1개를 얻음 (열쇠가 없거나 이미 가진 버피면 실패)
    async useBuffyKey(key, buffyId) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      u.buffies = u.buffies || [];
      if (u.buffies.includes(buffyId)) return { ok: false, reason: 'already', user: cloneUser(u) };
      if ((u.buffyKeys || 0) < 1) return { ok: false, reason: 'noKey', user: cloneUser(u) };
      u.buffyKeys -= 1;
      u.buffies.push(buffyId);
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    async addPassKills(key, n) {
      const u = users[key];
      if (!u) return null;
      u.passKills = (u.passKills || 0) + n;
      scheduleSave();
      return cloneUser(u);
    },
    async grantTitle(key, titleId) {
      const u = users[key];
      if (!u) return null;
      u.titles = u.titles || [];
      if (!u.titles.includes(titleId)) u.titles.push(titleId);
      scheduleSave();
      return cloneUser(u);
    },
    // 칭호 장착/해제 (캐릭터별). 보유한 칭호만 장착 가능
    async setTitle(key, charId, titleId) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if (titleId && !(u.titles || []).includes(titleId)) return { ok: false, reason: 'notOwned', user: cloneUser(u) };
      u.equippedTitles = u.equippedTitles || {};
      if (titleId) u.equippedTitles[charId] = titleId; else delete u.equippedTitles[charId];
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 블링(✨) 지급 (보스전 보상). 블링은 코인/보석과 별개의 재화
    async addBling(key, bling) {
      const u = users[key];
      if (!u) return null;
      u.bling = (u.bling || 0) + bling;
      scheduleSave();
      return cloneUser(u);
    },
    // 코인만 지급 (AI 대결 승리 보상 등)
    async addCoins(key, coins) {
      const u = users[key];
      if (!u) return null;
      u.coins += coins;
      scheduleSave();
      return cloneUser(u);
    },
    // AI 대결 승리 보상: 코인 + 해당 캐릭터 트로피만 올림 (승/패 전적, 연승, 미션은 건드리지 않음)
    async addAiReward(key, coins, charId, trophies) {
      const u = users[key];
      if (!u) return null;
      u.coins += coins;
      if (trophies && CHARACTERS[charId]) {
        u.trophies = u.trophies || {};
        u.trophies[charId] = Math.max(0, (u.trophies[charId] || 0) + trophies);
        const gained = missingTrophyTitles(u); // 캐릭터 트로피 칭호
        if (gained.length) u.titles = [...(u.titles || []), ...gained];
      }
      scheduleSave();
      return cloneUser(u);
    },
    // 경쟁전 점수 증감 (0점 아래로는 내려가지 않음). { before, after, user } 를 돌려줌
    async addRankedScore(key, delta) {
      const u = users[key];
      if (!u) return null;
      const before = u.rankedScore || 0;
      const after = Math.max(0, before + delta);
      u.rankedScore = after;
      scheduleSave();
      return { before, after, user: cloneUser(u) };
    },
    // 미션 진행도 누적 (날짜가 바뀌었으면 먼저 초기화). incs: { 미션id: 증가량 }
    async addMissionProgress(key, day, incs) {
      const u = users[key];
      if (!u) return;
      if (!u.missions || u.missions.day !== day) u.missions = { day, progress: {}, claimed: [] };
      for (const id in incs) if (incs[id] > 0) u.missions.progress[id] = (u.missions.progress[id] || 0) + incs[id];
      scheduleSave();
    },
    // 미션 보상 수령: 목표 달성 + 아직 안 받은 경우에만 코인 지급
    async claimMission(key, day, missionId, goal, coins) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      if (!u.missions || u.missions.day !== day) u.missions = { day, progress: {}, claimed: [] };
      const m = u.missions;
      if (m.claimed.includes(missionId)) return { ok: false, reason: 'claimed', user: cloneUser(u) };
      if ((m.progress[missionId] || 0) < goal) return { ok: false, reason: 'notDone', user: cloneUser(u) };
      m.claimed.push(missionId);
      u.coins += coins;
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 무한 미션 진행도 누적. incs: { 미션id: 증가량 }
    async addRepeatProgress(key, incs) {
      const u = users[key];
      if (!u) return;
      if (!u.repeatMissions) u.repeatMissions = {};
      for (const id in incs) {
        if (!(incs[id] > 0)) continue;
        const r = u.repeatMissions[id] || (u.repeatMissions[id] = { cleared: 0, progress: 0 });
        r.progress = (r.progress || 0) + incs[id];
      }
      scheduleSave();
    },
    // 무한 미션 보상 수령: 목표 달성 시 코인 지급 + 다음 미션으로 새로고침 (목표를 넘긴 진행도는 다음 미션으로 이월)
    async claimRepeatMission(key, missionId) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      const r = (u.repeatMissions && u.repeatMissions[missionId]) || { cleared: 0, progress: 0 };
      const tier = repeatTierFor(missionId, r.cleared || 0);
      if (!tier) return { ok: false, reason: 'noMission', user: cloneUser(u) };
      if ((r.progress || 0) < tier.goal) return { ok: false, reason: 'notDone', user: cloneUser(u) };
      if (!u.repeatMissions) u.repeatMissions = {};
      u.repeatMissions[missionId] = { cleared: (r.cleared || 0) + 1, progress: (r.progress || 0) - tier.goal };
      u.coins += tier.reward;
      scheduleSave();
      return { ok: true, user: cloneUser(u), tier };
    },
    // 계정 정보 변경 (아이디 표시명/키, 비밀번호 해시). changes: { newKey, newName, salt, hash } - 바꿀 항목만 들어옴
    async updateAccount(key, changes) {
      const u = users[key];
      if (!u) return { ok: false, reason: 'noUser' };
      const newKey = changes.newKey || key;
      if (newKey !== key && users[newKey]) return { ok: false, reason: 'taken' };
      if (changes.newName) u.name = changes.newName;
      if (changes.salt && changes.hash) { u.salt = changes.salt; u.hash = changes.hash; }
      if (newKey !== key) { u.key = newKey; users[newKey] = u; delete users[key]; }
      scheduleSave();
      return { ok: true, user: cloneUser(u) };
    },
    // 트로피 총합 상위 목록 (총합 0 제외)
    async getRankingTop(limit, charId = null) {
      const rows = Object.values(users)
        .map((u) => ({ key: u.key, name: u.name, total: trophyScore(u, charId), wins: u.wins || 0 }))
        .filter((r) => r.total > 0)
        .sort((a, b) => b.total - a.total || b.wins - a.wins || String(a.name).localeCompare(String(b.name)));
      return withRanks(rows.slice(0, limit));
    },
    // 내 순위 = 나보다 총합이 높은 사람 수 + 1
    async getRankOf(key, charId = null) {
      const u = users[key];
      if (!u) return null;
      const total = trophyScore(u, charId);
      const higher = Object.values(users).filter((o) => trophyScore(o, charId) > total).length;
      return { name: u.name, total, rank: higher + 1, players: Object.keys(users).length };
    },
    async deleteUser(key) {
      if (!users[key]) return false;
      delete users[key];
      scheduleSave();
      return true;
    },
    // 마지막 접속 시각 기록 (유저 현황의 '오프라인' 표시용)
    async touchLastSeen(key) {
      const u = users[key];
      if (!u) return;
      u.lastSeenAt = Date.now();
      scheduleSave();
    },
    // 최근에 접속했던 순서로 계정 목록 (접속 기록이 없는 옛 계정은 맨 뒤)
    async getRecentUsers(limit) {
      return Object.values(users)
        .map((u) => ({ key: u.key, name: u.name, lastSeenAt: u.lastSeenAt || 0 }))
        .sort((a, b) => b.lastSeenAt - a.lastSeenAt || String(a.name).localeCompare(String(b.name)))
        .slice(0, limit);
    },
    // 개발자 모드로 올린 공지 저장/삭제
    async loadAnnouncements() {
      try { announcements = JSON.parse(fs.readFileSync(ANNOUNCE_FILE, 'utf8')); } catch (e) { announcements = []; }
      return announcements.map((a) => ({ ...a }));
    },
    async addAnnouncement(a) {
      announcements.unshift({ ...a });
      fs.writeFile(ANNOUNCE_FILE, JSON.stringify(announcements), (err) => err && console.error('공지 파일 저장 실패', err));
    },
    async deleteAnnouncement(id) {
      const before = announcements.length;
      announcements = announcements.filter((a) => a.id !== id);
      if (announcements.length === before) return false;
      fs.writeFile(ANNOUNCE_FILE, JSON.stringify(announcements), (err) => err && console.error('공지 파일 저장 실패', err));
      return true;
    },
    async countUsers() { return Object.keys(users).length; },
    // 정지 / 정지 해제 / 현재 정지 중인 계정 목록 (개발자 모드)
    async setBan(key, until, reason) {
      const u = users[key];
      if (!u) return null;
      u.bannedUntil = until; u.banReason = reason; u.bannedAt = Date.now();
      scheduleSave();
      return cloneUser(u);
    },
    async clearBan(key) {
      const u = users[key];
      if (!u) return null;
      delete u.bannedUntil; delete u.banReason; delete u.bannedAt;
      scheduleSave();
      return cloneUser(u);
    },
    async getBannedUsers() {
      const now = Date.now();
      return Object.values(users)
        .filter((u) => u.bannedUntil && u.bannedUntil > now)
        .map((u) => ({ key: u.key, name: u.name, bannedUntil: u.bannedUntil, reason: u.banReason || '' }))
        .sort((a, b) => b.bannedUntil - a.bannedUntil)
        .slice(0, 100);
    },
  };
}

function createMongoDb(uri) {
  let col = null;
  let annCol = null;
  const projection = { _id: 0 };
  return {
    kind: 'mongo',
    async init() {
      const { MongoClient } = require('mongodb');
      const client = new MongoClient(uri);
      await client.connect();
      col = client.db(process.env.MONGODB_DB || 'brawl').collection('users');
      annCol = client.db(process.env.MONGODB_DB || 'brawl').collection('announcements');
      await annCol.createIndex({ id: 1 }, { unique: true });
      await col.createIndex({ key: 1 }, { unique: true });
      await col.createIndex({ lastSeenAt: -1 }); // 유저 현황(최근 접속 순) 조회용
      console.log('[계정] MongoDB 연결 완료');
    },
    async findUser(key) { return col.findOne({ key }, { projection }); },
    async createUser(u) {
      try { await col.insertOne({ ...u }); return true; } catch (e) { if (e && e.code === 11000) return false; throw e; }
    },
    async addResult(key, coins, won, charId, trophies, newStreak, skipCount) {
      const inc = { coins, wins: !skipCount && won ? 1 : 0, losses: !skipCount && !won ? 1 : 0 };
      const path = `trophies.${charId}`; // charId는 서버가 검증한 캐릭터 id만 들어옴
      if (trophies && CHARACTERS[charId]) inc[path] = trophies;
      const update = { $inc: inc };
      if (newStreak != null && CHARACTERS[charId]) update.$set = { [`streaks.${charId}`]: newStreak };
      let user = await col.findOneAndUpdate({ key }, update, { returnDocument: 'after', projection });
      // 패배로 트로피가 0 미만이 되었다면 0으로 보정
      if (user && trophies < 0 && user.trophies && user.trophies[charId] < 0) {
        user = await col.findOneAndUpdate({ key }, { $set: { [path]: 0 } }, { returnDocument: 'after', projection });
      }
      return this._grantTrophyTitles(key, user); // 캐릭터 트로피 1000 이상이면 칭호 지급
    },
    // 캐릭터 트로피 칭호: 조건을 채웠는데 아직 없는 칭호를 한 번에 지급 ($addToSet 이라 여러 번 불려도 한 번만 들어감)
    async _grantTrophyTitles(key, user) {
      if (!user) return user;
      const missing = missingTrophyTitles(user);
      if (!missing.length) return user;
      return (await col.findOneAndUpdate({ key }, { $addToSet: { titles: { $each: missing } } }, { returnDocument: 'after', projection })) || user;
    },
    async buyCharacter(key, charId, price) {
      // 코인 차감과 잠금해제를 한 번의 원자적 연산으로 처리 (중복 클릭/동시 요청으로 코인이 이중 차감되지 않음)
      const updated = await col.findOneAndUpdate(
        { key, coins: { $gte: price }, unlocked: { $ne: charId } },
        { $inc: { coins: -price }, $push: { unlocked: charId } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      if ((user.unlocked || []).includes(charId)) return { ok: false, reason: 'already', user };
      return { ok: false, reason: 'coins', user };
    },
    // 코인 → 보석 교환: 코인 차감과 보석 지급을 한 번의 원자적 연산으로 처리 (중복 클릭/동시 요청으로 이중 차감되지 않음)
    async exchangeGems(key, coinCost, gems) {
      const updated = await col.findOneAndUpdate(
        { key, coins: { $gte: coinCost } },
        { $inc: { coins: -coinCost, gems } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'coins', user };
    },
    async buySkin(key, skinId, price, currency = 'coins') {
      // 코인(또는 보석) 차감과 스킨 지급을 한 번의 원자적 연산으로 처리 (중복 클릭/동시 요청으로 이중 차감되지 않음)
      const field = currency === 'gems' ? 'gems' : 'coins';
      const updated = await col.findOneAndUpdate(
        { key, [field]: { $gte: price }, skins: { $ne: skinId } },
        { $inc: { [field]: -price }, $push: { skins: skinId } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      if ((user.skins || []).includes(skinId)) return { ok: false, reason: 'already', user };
      return { ok: false, reason: 'coins', user };
    },
    // 🎟️ 눈꽃 뽑기권 지급 / 뽑기 (뽑기권 1장 사용 + 눈꽃 지급을 한 번의 원자적 연산으로 처리해서, 연타해도 뽑기권보다 많이 뽑을 수 없음)
    async addSnowTicket(key, n = 1) {
      return col.findOneAndUpdate({ key }, { $inc: { snowTickets: n } }, { returnDocument: 'after', projection });
    },
    async drawSnow(key, snow) {
      const updated = await col.findOneAndUpdate(
        { key, snowTickets: { $gte: 1 } },
        { $inc: { snowTickets: -1, snow } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'noTicket', user };
    },
    // 🎄 크리스마스 이벤트: 하루 한 번 눈꽃 받기 / 눈꽃으로 칭호·스킨 구매 (한 번의 원자적 연산이라 중복 클릭/동시 요청으로 두 번 받거나 이중 차감되지 않음)
    async claimSnow(key, dayKey, amount) {
      const updated = await col.findOneAndUpdate(
        { key, snowClaimDay: { $ne: dayKey } },
        { $inc: { snow: amount }, $set: { snowClaimDay: dayKey } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'already', user };
    },
    async buyXmasItem(key, kind, refId, price) {
      const field = kind === 'skin' ? 'skins' : 'titles'; // kind 는 서버 품목표에서만 옴
      const updated = await col.findOneAndUpdate(
        { key, snow: { $gte: price }, [field]: { $ne: refId } },
        { $inc: { snow: -price }, $push: { [field]: refId } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      if ((user[field] || []).includes(refId)) return { ok: false, reason: 'already', user };
      return { ok: false, reason: 'snow', user };
    },
    // 하이퍼 차지 구매: 레벨 확인 + 코인 차감 + 지급을 한 번의 원자적 연산으로 처리 (중복 클릭/동시 요청으로 이중 차감되지 않음)
    // 기어 상점 칸이 아직 없으면 만들어 줌
    async ensureGearShop(key, slots) {
      const updated = await col.findOneAndUpdate(
        { key, $or: [{ gearShop: { $exists: false } }, { [`gearShop.${GEAR_SHOP_SIZE - 1}`]: { $exists: false } }] },
        { $set: { gearShop: slots } },
        { returnDocument: 'after', projection }
      );
      return updated || col.findOne({ key }, { projection });
    },
    // 기어 구매: slot 칸에 expectedGearId 가 그대로 있고 코인이 충분할 때만 한 번에(원자적으로) 처리
    async buyGear(key, slot, expectedGearId, price, newGearId, uid) {
      const slotPath = `gearShop.${slot}`; // slot 은 서버가 0~3 정수로 검증한 값
      const updated = await col.findOneAndUpdate(
        { key, coins: { $gte: price }, [slotPath]: expectedGearId },
        { $inc: { coins: -price }, $push: { gears: { uid, gearId: expectedGearId, charId: null } }, $set: { [slotPath]: newGearId } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      if (!Array.isArray(user.gearShop) || user.gearShop[slot] !== expectedGearId) return { ok: false, reason: 'stale', user };
      return { ok: false, reason: 'coins', user };
    },
    // 기어 상점 리셋: 보석이 충분할 때만 보석 cost 개를 쓰고 상점 칸 전체를 새 기어로 바꿈 (원자적)
    async resetGearShop(key, cost, newSlots) {
      const updated = await col.findOneAndUpdate(
        { key, gems: { $gte: cost } },
        { $inc: { gems: -cost }, $set: { gearShop: newSlots } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'gems', user };
    },
    // 기어 판매: 보유 목록에서 uid 기어를 지우고 refund 코인을 돌려줌 (장착 중이어도 판매 가능)
    async sellGear(key, uid, expectedGearId, refund) {
      const updated = await col.findOneAndUpdate(
        { key, gears: { $elemMatch: { uid, gearId: expectedGearId } } },
        { $inc: { coins: refund }, $pull: { gears: { uid } } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'notOwned', user };
    },
    // 기어 장착/해제/이동: charId 가 null 이면 해제. 한 캐릭터에 max개까지만
    async equipGear(key, uid, charId, max) {
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      const gears = user.gears || [];
      const owned = gears.find((x) => x.uid === uid);
      if (!owned) return { ok: false, reason: 'notOwned', user };
      // 한 번 캐릭터에 장착한 기어는 다른 캐릭터로 옮기거나 해제할 수 없음 (같은 캐릭터로 다시 요청하면 그대로 성공)
      if (owned.charId) return owned.charId === (charId || null) ? { ok: true, user } : { ok: false, reason: 'locked', user };
      const target = gears.find((x) => x.uid === uid);
      if (charId && gears.some((x) => x.charId === charId && x.uid !== uid && x.gearId === target.gearId)) return { ok: false, reason: 'duplicate', user };
      if (charId && gears.filter((x) => x.charId === charId && x.uid !== uid).length >= max) return { ok: false, reason: 'full', user };
      const updated = await col.findOneAndUpdate(
        { key, gears: { $elemMatch: { uid, charId: null } } }, // 아직 아무 캐릭터에도 장착하지 않은 기어일 때만 (동시에 두 번 눌러도 한 번만 장착됨)
        { $set: { 'gears.$[g].charId': charId || null } },
        { arrayFilters: [{ 'g.uid': uid }], returnDocument: 'after', projection }
      );
      if (!updated) return { ok: false, reason: 'locked', user: (await col.findOne({ key }, { projection })) || user };
      return { ok: true, user: updated };
    },
    // 스타파워 구매: 코인 차감 + 보유 목록 추가를 한 번의 원자적 연산으로 (중복 클릭/동시 요청에도 한 번만 구매됨)
    async buyStarPower(key, spId, charId, price, requiredLevel) {
      const levelPath = `levels.${charId}`; // charId 는 서버가 검증한 캐릭터 id만 들어옴
      const updated = await col.findOneAndUpdate(
        { key, coins: { $gte: price }, starPowers: { $ne: spId }, [levelPath]: { $gte: requiredLevel } },
        { $inc: { coins: -price }, $push: { starPowers: spId } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      if ((user.starPowers || []).includes(spId)) return { ok: false, reason: 'already', user };
      if (levelOf(user, charId) < requiredLevel) return { ok: false, reason: 'level', user };
      return { ok: false, reason: 'coins', user };
    },
    // 스타파워 장착/해제: spId 가 null 이면 해제. 보유한 스타파워만 장착 가능
    async equipStarPower(key, charId, spId) {
      const path = `equippedStarPowers.${charId}`;
      const filter = spId ? { key, starPowers: spId } : { key };
      const update = spId ? { $set: { [path]: spId } } : { $unset: { [path]: '' } };
      const updated = await col.findOneAndUpdate(filter, update, { returnDocument: 'after', projection });
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'notOwned', user };
    },
    async buyHyper(key, charId, price, requiredLevel) {
      const levelPath = `levels.${charId}`;
      const updated = await col.findOneAndUpdate(
        { key, coins: { $gte: price }, hypers: { $ne: charId }, [levelPath]: { $gte: requiredLevel } },
        { $inc: { coins: -price }, $push: { hypers: charId } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      if ((user.hypers || []).includes(charId)) return { ok: false, reason: 'already', user };
      if (levelOf(user, charId) < requiredLevel) return { ok: false, reason: 'level', user };
      return { ok: false, reason: 'coins', user };
    },
    // 스킨 장착/해제. skinId 가 null 이면 기본 스킨으로 되돌림. 보유한 스킨만 장착 가능
    async equipSkin(key, charId, skinId) {
      const path = `equippedSkins.${charId}`; // charId 는 서버가 검증한 캐릭터 id만 들어옴
      const filter = skinId ? { key, skins: skinId } : { key };
      const update = skinId ? { $set: { [path]: skinId } } : { $unset: { [path]: '' } };
      const updated = await col.findOneAndUpdate(filter, update, { returnDocument: 'after', projection });
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'notOwned', user };
    },
    async upgradeCharacter(key, charId, fromLevel, cost) {
      // 코인 차감과 레벨 상승을 한 번의 원자적 연산으로 처리 (중복 클릭/동시 요청으로 코인이 이중 차감되거나 레벨이 두 번 오르지 않음)
      const levelPath = `levels.${charId}`;
      const levelFilter = fromLevel === 1
        ? { $or: [{ [levelPath]: { $exists: false } }, { [levelPath]: 1 }] }
        : { [levelPath]: fromLevel };
      const updated = await col.findOneAndUpdate(
        { key, coins: { $gte: cost }, ...levelFilter },
        { $inc: { coins: -cost }, $set: { [levelPath]: fromLevel + 1 } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      if (levelOf(user, charId) !== fromLevel) return { ok: false, reason: 'level', user };
      return { ok: false, reason: 'coins', user };
    },
    async redeemCodes(key, codes, coins, gems = 0) {
      // 모두 아직 안 받은 상태일 때만 한 번에 지급 + 기록 (원자적)
      const updated = await col.findOneAndUpdate(
        { key, redeemed: { $nin: codes } },
        { $inc: gems ? { coins, gems } : { coins }, $push: { redeemed: { $each: codes } } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'used', user };
    },
    async redeemCode(key, code, coins, gems = 0, bling = 0, buffyKeys = 0) {
      // 사용 기록 확인과 코인/보석/블링/버피 열쇠 지급을 한 번의 원자적 연산으로 처리 (동시에 여러 번 눌러도 한 번만 지급됨)
      const inc = { coins };
      if (gems) inc.gems = gems;
      if (bling) inc.bling = bling;
      if (buffyKeys) inc.buffyKeys = buffyKeys;
      const updated = await col.findOneAndUpdate(
        { key, redeemed: { $ne: code } },
        { $inc: inc, $push: { redeemed: code } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'used', user };
    },
    async claimPepero(key, maxDraws, coins) {
      // 🍫 남은 기회 확인 + 기회 차감 + 코인 지급을 한 번의 원자적 연산으로 처리 (동시에 여러 번 눌러도 11번을 넘길 수 없음)
      // peperoUsed 필드가 아직 없는 계정도 조건에 맞는다 ($not + $gte)
      const updated = await col.findOneAndUpdate(
        { key, peperoUsed: { $not: { $gte: maxDraws } } },
        { $inc: { coins, peperoUsed: 1, peperoCoins: coins } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'used', user };
    },
    async claimDailyDraw(key, now, cooldownMs, tier, coins) {
      // 마지막 뽑기로부터 간격이 지났는지 확인 + 코인 지급 + 기록 저장을 한 번의 원자적 연산으로 처리 (동시에 여러 번 눌러도 한 번만 지급됨)
      // 옛 기록(하루 1회 시절, 뽑은 시각 at 이 없음)은 바로 뽑을 수 있다
      const updated = await col.findOneAndUpdate(
        { key, $or: [{ 'dailyDraw.at': { $exists: false } }, { 'dailyDraw.at': { $lte: now - cooldownMs } }] },
        { $inc: { coins }, $set: { dailyDraw: { at: now, tier, coins } } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'used', user };
    },
    async claimBossAttempt(key, day) {
      // 오늘 아직 도전하지 않은 계정만 한 번의 원자적 연산으로 도전 기록 (동시에 여러 번 눌러도 한 번만 성공)
      const updated = await col.findOneAndUpdate({ key, bossDay: { $ne: day } }, { $set: { bossDay: day } }, { returnDocument: 'after', projection });
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'used', user };
    },
    async releaseBossAttempt(key, day) {
      await col.updateOne({ key, bossDay: day }, { $unset: { bossDay: '' } });
    },
    async spendGems(key, cost) {
      // 보석이 충분할 때만 한 번의 원자적 연산으로 차감 (동시에 여러 번 눌러도 이중 차감/마이너스 없음)
      const updated = await col.findOneAndUpdate({ key, gems: { $gte: cost } }, { $inc: { gems: -cost } }, { returnDocument: 'after', projection });
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'gems', user };
    },
    async addGems(key, gems) {
      return col.findOneAndUpdate({ key }, { $inc: { gems } }, { returnDocument: 'after', projection });
    },
    async buyBuffy(key, buffyId, price) {
      // 블링이 충분하고 아직 없는 버피일 때만 한 번의 원자적 연산으로 차감 + 지급
      const updated = await col.findOneAndUpdate(
        { key, bling: { $gte: price }, buffies: { $ne: buffyId } },
        { $inc: { bling: -price }, $push: { buffies: buffyId } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      if ((user.buffies || []).includes(buffyId)) return { ok: false, reason: 'already', user };
      return { ok: false, reason: 'bling', user };
    },
    async addBling(key, bling) {
      return col.findOneAndUpdate({ key }, { $inc: { bling } }, { returnDocument: 'after', projection });
    },
    async addBuffyKeys(key, n) {
      return col.findOneAndUpdate({ key }, { $inc: { buffyKeys: n } }, { returnDocument: 'after', projection });
    },
    async useBuffyKey(key, buffyId) {
      // 열쇠가 있고 아직 없는 버피일 때만 한 번의 원자적 연산으로 열쇠 차감 + 버피 지급 (동시에 여러 번 눌러도 열쇠 1개로 1번만)
      const updated = await col.findOneAndUpdate(
        { key, buffyKeys: { $gte: 1 }, buffies: { $ne: buffyId } },
        { $inc: { buffyKeys: -1 }, $push: { buffies: buffyId } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      if ((user.buffies || []).includes(buffyId)) return { ok: false, reason: 'already', user };
      return { ok: false, reason: 'noKey', user };
    },
    async addPassKills(key, n) {
      return col.findOneAndUpdate({ key }, { $inc: { passKills: n } }, { returnDocument: 'after', projection });
    },
    async grantTitle(key, titleId) {
      return col.findOneAndUpdate({ key }, { $addToSet: { titles: titleId } }, { returnDocument: 'after', projection });
    },
    async setTitle(key, charId, titleId) {
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      if (titleId && !(user.titles || []).includes(titleId)) return { ok: false, reason: 'notOwned', user };
      const path = `equippedTitles.${charId}`; // charId 는 서버가 검증한 캐릭터 id만 들어옴
      const updated = await col.findOneAndUpdate({ key }, titleId ? { $set: { [path]: titleId } } : { $unset: { [path]: '' } }, { returnDocument: 'after', projection });
      return { ok: true, user: updated };
    },
    async addCoins(key, coins) {
      return col.findOneAndUpdate({ key }, { $inc: { coins } }, { returnDocument: 'after', projection });
    },
    // AI 대결 승리 보상: 코인 + 해당 캐릭터 트로피만 올림 (승/패 전적, 연승, 미션은 건드리지 않음)
    async addAiReward(key, coins, charId, trophies) {
      const inc = { coins };
      if (trophies && CHARACTERS[charId]) inc[`trophies.${charId}`] = trophies; // charId는 서버가 검증한 캐릭터 id만 들어옴
      const user = await col.findOneAndUpdate({ key }, { $inc: inc }, { returnDocument: 'after', projection });
      return this._grantTrophyTitles(key, user); // 캐릭터 트로피 1000 이상이면 칭호 지급
    },
    // 날짜가 바뀐 계정의 미션 기록을 오늘 것으로 초기화 (이미 오늘 날짜면 아무 일도 하지 않음)
    async resetMissionsIfNewDay(key, day) {
      await col.updateOne({ key, 'missions.day': { $ne: day } }, { $set: { missions: { day, progress: {}, claimed: [] } } });
    },
    // 경쟁전 점수 증감 (0점 아래로는 내려가지 않음). 한 번의 원자적 연산으로 처리하고 { before, after, user } 를 돌려줌
    async addRankedScore(key, delta) {
      const beforeDoc = await col.findOneAndUpdate(
        { key },
        [{ $set: { rankedScore: { $max: [0, { $add: [{ $ifNull: ['$rankedScore', 0] }, delta] }] } } }],
        { returnDocument: 'before', projection }
      );
      if (!beforeDoc) return null;
      const before = beforeDoc.rankedScore || 0;
      const after = Math.max(0, before + delta);
      return { before, after, user: { ...beforeDoc, rankedScore: after } };
    },
    async addMissionProgress(key, day, incs) {
      const inc = {};
      for (const id in incs) if (incs[id] > 0) inc[`missions.progress.${id}`] = incs[id]; // id는 서버가 정의한 미션 id만 들어옴
      if (!Object.keys(inc).length) return;
      await this.resetMissionsIfNewDay(key, day);
      await col.updateOne({ key }, { $inc: inc });
    },
    async claimMission(key, day, missionId, goal, coins) {
      await this.resetMissionsIfNewDay(key, day);
      // 달성 여부 확인 + 중복 수령 방지 + 코인 지급을 한 번의 원자적 연산으로 처리
      const updated = await col.findOneAndUpdate(
        { key, 'missions.day': day, [`missions.progress.${missionId}`]: { $gte: goal }, 'missions.claimed': { $ne: missionId } },
        { $inc: { coins }, $push: { 'missions.claimed': missionId } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      if (user.missions && (user.missions.claimed || []).includes(missionId)) return { ok: false, reason: 'claimed', user };
      return { ok: false, reason: 'notDone', user };
    },
    async addRepeatProgress(key, incs) {
      const inc = {};
      for (const id in incs) if (incs[id] > 0) inc[`repeatMissions.${id}.progress`] = incs[id]; // id는 서버가 정의한 미션 id만 들어옴
      if (!Object.keys(inc).length) return;
      await col.updateOne({ key }, { $inc: inc });
    },
    async claimRepeatMission(key, missionId) {
      const cur = await col.findOne({ key }, { projection });
      if (!cur) return { ok: false, reason: 'noUser' };
      const r = (cur.repeatMissions && cur.repeatMissions[missionId]) || {};
      const cleared = r.cleared || 0;
      const tier = repeatTierFor(missionId, cleared);
      if (!tier) return { ok: false, reason: 'noMission', user: cur };
      const cKey = `repeatMissions.${missionId}.cleared`;
      const pKey = `repeatMissions.${missionId}.progress`;
      // 달성 여부 + 중복 수령 방지(몇 번째 미션인지 확인) + 코인 지급 + 다음 미션으로 새로고침을 한 번의 원자적 연산으로 처리
      const clearedCond = cleared === 0 ? [{ [cKey]: 0 }, { [cKey]: { $exists: false } }] : [{ [cKey]: cleared }];
      const updated = await col.findOneAndUpdate(
        { key, [pKey]: { $gte: tier.goal }, $or: clearedCond },
        { $inc: { coins: tier.reward, [cKey]: 1, [pKey]: -tier.goal } },
        { returnDocument: 'after', projection }
      );
      if (updated) return { ok: true, user: updated, tier };
      const user = await col.findOne({ key }, { projection });
      if (!user) return { ok: false, reason: 'noUser' };
      return { ok: false, reason: 'notDone', user };
    },
    async updateAccount(key, changes) {
      const set = {};
      if (changes.newName) set.name = changes.newName;
      if (changes.newKey && changes.newKey !== key) set.key = changes.newKey;
      if (changes.salt && changes.hash) { set.salt = changes.salt; set.hash = changes.hash; }
      try {
        // key에는 unique 인덱스가 있어서, 이미 있는 아이디로 바꾸려 하면 중복 오류(11000)로 거절된다
        const user = await col.findOneAndUpdate({ key }, { $set: set }, { returnDocument: 'after', projection });
        return user ? { ok: true, user } : { ok: false, reason: 'noUser' };
      } catch (e) {
        if (e && e.code === 11000) return { ok: false, reason: 'taken' };
        throw e;
      }
    },
    // 트로피 총합 계산식 (현재 존재하는 캐릭터의 트로피만 합산)
    _scoreExpr(charId) { // 캐릭터별 랭킹이면 그 캐릭터의 트로피, 아니면 전체 총합 (charId 는 서버가 CHARACTERS 에 있는 값만 넘김)
      return charId && CHARACTERS[charId] && /^\w+$/.test(charId) ? { $ifNull: ['$trophies.' + charId, 0] } : this._totalExpr(); // 평범한 경로 방식이라 MongoDB 버전과 상관없이 동작
    },
    _totalExpr() {
      const ids = Object.keys(CHARACTERS);
      return {
        $sum: {
          $map: {
            input: { $filter: { input: { $objectToArray: { $ifNull: ['$trophies', {}] } }, as: 't', cond: { $in: ['$$t.k', ids] } } },
            as: 't',
            in: '$$t.v',
          },
        },
      };
    },
    async getRankingTop(limit, charId = null) {
      const rows = await col.aggregate([
        { $project: { _id: 0, key: 1, name: 1, wins: { $ifNull: ['$wins', 0] }, total: this._scoreExpr(charId) } },
        { $match: { total: { $gt: 0 } } },
        { $sort: { total: -1, wins: -1, name: 1 } },
        { $limit: limit },
      ]).toArray();
      return withRanks(rows);
    },
    async getRankOf(key, charId = null) {
      const mine = await col.aggregate([
        { $match: { key } },
        { $project: { _id: 0, name: 1, total: this._scoreExpr(charId) } },
      ]).toArray();
      if (!mine.length) return null;
      const higher = await col.aggregate([
        { $project: { total: this._scoreExpr(charId) } },
        { $match: { total: { $gt: mine[0].total } } },
        { $count: 'n' },
      ]).toArray();
      const players = await col.estimatedDocumentCount();
      return { name: mine[0].name, total: mine[0].total, rank: (higher[0] ? higher[0].n : 0) + 1, players };
    },
    async deleteUser(key) {
      const r = await col.deleteOne({ key });
      return r.deletedCount > 0;
    },
    async touchLastSeen(key) {
      await col.updateOne({ key }, { $set: { lastSeenAt: Date.now() } });
    },
    async getRecentUsers(limit) {
      const rows = await col.find({}, { projection: { _id: 0, key: 1, name: 1, lastSeenAt: 1 } })
        .sort({ lastSeenAt: -1, name: 1 }).limit(limit).toArray();
      return rows.map((r) => ({ key: r.key, name: r.name, lastSeenAt: r.lastSeenAt || 0 }));
    },
    async loadAnnouncements() {
      return annCol.find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(200).toArray();
    },
    async addAnnouncement(a) { await annCol.insertOne({ ...a }); },
    async deleteAnnouncement(id) {
      const r = await annCol.deleteOne({ id });
      return r.deletedCount > 0;
    },
    async countUsers() { return col.estimatedDocumentCount(); },
    async setBan(key, until, reason) {
      return col.findOneAndUpdate({ key }, { $set: { bannedUntil: until, banReason: reason, bannedAt: Date.now() } }, { returnDocument: 'after', projection });
    },
    async clearBan(key) {
      return col.findOneAndUpdate({ key }, { $unset: { bannedUntil: '', banReason: '', bannedAt: '' } }, { returnDocument: 'after', projection });
    },
    async getBannedUsers() {
      const rows = await col.find({ bannedUntil: { $gt: Date.now() } }, { projection: { _id: 0, key: 1, name: 1, bannedUntil: 1, banReason: 1 } })
        .sort({ bannedUntil: -1 }).limit(100).toArray();
      return rows.map((r) => ({ key: r.key, name: r.name, bannedUntil: r.bannedUntil, reason: r.banReason || '' }));
    },
  };
}

const db = process.env.MONGODB_URI ? createMongoDb(process.env.MONGODB_URI) : createFileDb();

// ----- 비밀번호 해시 (Node 내장 scrypt, 별도 패키지 불필요) -----
const scryptAsync = util.promisify(crypto.scrypt);
async function hashPassword(password, saltHex) {
  const buf = await scryptAsync(password, Buffer.from(saltHex, 'hex'), 64);
  return buf.toString('hex');
}
function safeEqualHex(a, b) {
  const ba = Buffer.from(String(a), 'hex');
  const bb = Buffer.from(String(b), 'hex');
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}
const DUMMY_SALT = crypto.randomBytes(16).toString('hex'); // 없는 아이디도 같은 시간이 걸리게 해서 아이디 존재 여부가 드러나지 않게 함

// ----- 무차별 대입 / 대량 가입 방지 (메모리 기반 간단한 제한) -----
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMITS = { loginFail: 8, register: 5, redeemFail: 10 }; // 10분 동안 허용되는 횟수
const rateBuckets = new Map();
function clientIp(socket) {
  const xff = String(socket.handshake.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xff || socket.handshake.address || 'unknown';
}
function isRateLimited(kind, id) {
  const b = rateBuckets.get(`${kind}:${id}`);
  return !!b && b.resetAt > Date.now() && b.count >= RATE_LIMITS[kind];
}
function hitRate(kind, id) {
  const k = `${kind}:${id}`;
  const now = Date.now();
  let b = rateBuckets.get(k);
  if (!b || b.resetAt <= now) { b = { count: 0, resetAt: now + RATE_WINDOW_MS }; rateBuckets.set(k, b); }
  b.count += 1;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of rateBuckets) if (b.resetAt <= now) rateBuckets.delete(k);
}, 60 * 1000);

const USERNAME_RE = /^[A-Za-z0-9_가-힣]{2,12}$/;
function validateRegisterInput(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') return '잘못된 요청입니다.';
  if (!USERNAME_RE.test(username)) return '아이디는 2~12자의 한글/영문/숫자/밑줄(_)만 사용할 수 있습니다.';
  if (password.length < 4 || password.length > 64) return '비밀번호는 4~64자여야 합니다.';
  return null;
}

// onlineUsers: 현재 로그인 중인 계정 -> 소켓 id (한 계정이 동시에 두 곳에서 접속하지 못하게 함)
const onlineUsers = new Map();

// ===== 접속 상태 / 접속 기기 =====
// 유저 현황(메인화면)에 보여줄 상태: 'battle'(전투 중) / 'online'(접속 중) / 'offline'(오프라인)
// 접속 기기는 클라이언트가 알려주는 값('mobile' | 'desktop')을 쓰되, 값이 없거나 이상하면 User-Agent로 추측한다.
// (표시용 정보일 뿐이라 클라이언트가 속여도 게임에는 영향이 없다)
const PRESENCE_LIST_LIMIT = 40;   // 유저 현황 목록에 보여줄 최대 인원
const PRESENCE_CACHE_MS = 3000;   // 오프라인 목록(DB 조회) 캐시 시간
let presenceCache = { at: 0, rows: null, total: 0 };
function normalizeDevice(raw, userAgent) {
  if (raw === 'mobile' || raw === 'desktop') return raw;
  return /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(String(userAgent || '')) ? 'mobile' : 'desktop';
}
function statusOfSocket(socketId) {
  const m = matches[socketToMatch[socketId]];
  return m && !m.over ? 'battle' : 'online';
}
async function buildPresence(viewerKey) {
  const now = Date.now();
  const onlineRows = [];
  let battleCount = 0;
  for (const [key, sid] of onlineUsers) {
    const s = io.sockets.sockets.get(sid);
    if (!s) continue;
    const status = statusOfSocket(sid);
    if (status === 'battle') battleCount += 1;
    onlineRows.push({ name: s.data.displayName, status, device: s.data.device || 'desktop', isMe: key === viewerKey });
  }
  // 전투 중 -> 접속 중 순서, 같은 상태끼리는 이름순
  onlineRows.sort((a, b) => (a.status === b.status ? String(a.name).localeCompare(String(b.name)) : a.status === 'battle' ? -1 : 1));

  // 오프라인 목록: 최근 접속 순. DB 조회는 잠깐 캐시한다 (유저 현황을 여러 명이 동시에 보고 있어도 DB 부하가 늘지 않게)
  if (!presenceCache.rows || now - presenceCache.at > PRESENCE_CACHE_MS) {
    const [rows, total] = await Promise.all([db.getRecentUsers(PRESENCE_LIST_LIMIT + onlineUsers.size), db.countUsers()]);
    presenceCache = { at: now, rows, total };
  }
  const shownOnline = onlineRows.slice(0, PRESENCE_LIST_LIMIT);
  const offlineRows = presenceCache.rows
    .filter((r) => !onlineUsers.has(r.key))
    .slice(0, Math.max(0, PRESENCE_LIST_LIMIT - shownOnline.length))
    .map((r) => ({ name: r.name, status: 'offline', agoMs: r.lastSeenAt ? Math.max(0, now - r.lastSeenAt) : null }));

  return {
    users: [...shownOnline, ...offlineRows],
    counts: {
      battle: battleCount,
      online: onlineRows.length - battleCount,
      offline: Math.max(0, presenceCache.total - onlineRows.length),
    },
  };
}

function releaseAccount(socket) {
  const key = socket.data.userKey;
  if (key && onlineUsers.get(key) === socket.id) {
    onlineUsers.delete(key);
    db.touchLastSeen(key).catch((e) => console.error('마지막 접속 시각 저장 실패', e)); // 로그아웃/연결 종료 시각 = 마지막 접속
  }
  socket.data.userKey = null;
  socket.data.displayName = null;
  socket.data.unlocked = new Set();
}

function registerAuthHandlers(socket) {
  socket.data.userKey = null;
  socket.data.displayName = null;
  socket.data.unlocked = new Set();
  let authBusy = false;

  function attachAccount(user) {
    socket.data.userKey = user.key;
    socket.data.displayName = user.name;
    socket.data.unlocked = new Set(effectiveUnlocked(user));
    socket.data.equippedTitles = { ...(user.equippedTitles || {}) };
    onlineUsers.set(user.key, socket.id);
    db.touchLastSeen(user.key).catch((e) => console.error('마지막 접속 시각 저장 실패', e));
  }

  socket.on('register', async (data, ack) => {
    if (typeof ack !== 'function') return;
    if (authBusy) return ack({ ok: false, message: '처리 중입니다. 잠시만 기다려주세요.' });
    authBusy = true;
    try {
      if (socket.data.userKey) return ack({ ok: false, message: '이미 로그인되어 있습니다.' });
      const username = data && data.username;
      const password = data && data.password;
      const err = validateRegisterInput(username, password);
      if (err) return ack({ ok: false, message: err });

      const ip = clientIp(socket);
      if (isRateLimited('register', ip)) return ack({ ok: false, message: '가입 시도가 너무 많습니다. 잠시 후 다시 시도해주세요.' });
      hitRate('register', ip);

      const salt = crypto.randomBytes(16).toString('hex');
      const hash = await hashPassword(password, salt);
      const user = {
        key: username.toLowerCase(), // 대소문자만 다른 아이디는 같은 아이디로 취급
        name: username,
        salt,
        hash,
        coins: 0,
        unlocked: [...FREE_CHARACTER_IDS],
        wins: 0,
        losses: 0,
        createdAt: Date.now(),
      };
      const created = await db.createUser(user);
      if (!created) return ack({ ok: false, message: '이미 사용 중인 아이디입니다.' });

      attachAccount(user);
      ack({ ok: true, profile: publicProfile(user) });
    } catch (e) {
      console.error('register 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    } finally {
      authBusy = false;
    }
  });

  socket.on('login', async (data, ack) => {
    if (typeof ack !== 'function') return;
    if (authBusy) return ack({ ok: false, message: '처리 중입니다. 잠시만 기다려주세요.' });
    authBusy = true;
    try {
      if (socket.data.userKey) return ack({ ok: false, message: '이미 로그인되어 있습니다.' });
      const username = data && data.username;
      const password = data && data.password;
      if (typeof username !== 'string' || typeof password !== 'string' || username.length > 12 || password.length > 64) {
        return ack({ ok: false, message: '아이디 또는 비밀번호가 올바르지 않습니다.' });
      }
      const key = username.toLowerCase();
      if (isRateLimited('loginFail', key)) return ack({ ok: false, message: '로그인 실패가 너무 많습니다. 잠시 후 다시 시도해주세요.' });

      let user = await db.findUser(key);
      const computed = await hashPassword(password, user ? user.salt : DUMMY_SALT);
      if (!user || !safeEqualHex(computed, user.hash)) {
        hitRate('loginFail', key);
        return ack({ ok: false, message: '아이디 또는 비밀번호가 올바르지 않습니다.' });
      }

      if (isActiveBan(user)) return ack({ ok: false, message: banMessage(user) }); // 비밀번호가 맞은 경우에만 정지 사실을 알려줌

      const existing = onlineUsers.get(key);
      if (existing && existing !== socket.id && io.sockets.sockets.has(existing)) {
        return ack({ ok: false, message: '이미 다른 곳에서 접속 중인 계정입니다.' });
      }

      rateBuckets.delete(`loginFail:${key}`);
      for (const titleId of missingTrophyTitles(user)) user = (await db.grantTitle(key, titleId)) || user; // 이미 트로피 1000 이상인 기존 유저도 로그인할 때 칭호를 받음
      attachAccount(user);
      ack({ ok: true, profile: publicProfile(user) });
    } catch (e) {
      console.error('login 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    } finally {
      authBusy = false;
    }
  });

  socket.on('logout', (ack) => {
    if (typeof ack !== 'function') ack = () => {};
    if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false });
    releaseAccount(socket);
    ack({ ok: true });
  });

  // 계정 설정: 아이디 및/또는 비밀번호 변경. 항상 현재 비밀번호를 다시 확인한다.
  // 매치 중이거나 대기열에 있는 동안은 계정 키가 바뀌면 정산이 꼬일 수 있어서 변경할 수 없다.
  socket.on('updateAccount', async (data, ack) => {
    if (typeof ack !== 'function') return;
    if (authBusy) return ack({ ok: false, message: '처리 중입니다. 잠시만 기다려주세요.' });
    authBusy = true;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 변경할 수 없습니다.' });

      const currentPassword = data && data.currentPassword;
      const newUsername = data && typeof data.newUsername === 'string' ? data.newUsername.trim() : '';
      const newPassword = data && typeof data.newPassword === 'string' ? data.newPassword : '';
      if (typeof currentPassword !== 'string' || !currentPassword || currentPassword.length > 64) return ack({ ok: false, message: '현재 비밀번호를 입력하세요.' });
      if (!newUsername && !newPassword) return ack({ ok: false, message: '변경할 아이디나 새 비밀번호를 입력하세요.' });
      if (newUsername && !USERNAME_RE.test(newUsername)) return ack({ ok: false, message: '아이디는 2~12자의 한글/영문/숫자/밑줄(_)만 사용할 수 있습니다.' });
      if (newPassword && (newPassword.length < 4 || newPassword.length > 64)) return ack({ ok: false, message: '비밀번호는 4~64자여야 합니다.' });
      // 개발자 아이디는 다른 사람이 빼앗지 못하게 보호: 남이 이 아이디로 바꿀 수 없고, 개발자 계정도 다른 이름으로 바꿀 수 없다
      if (newUsername && newUsername.toLowerCase() === ADMIN_KEY && key !== ADMIN_KEY) return ack({ ok: false, message: '사용할 수 없는 아이디입니다.' });
      if (newUsername && key === ADMIN_KEY && newUsername.toLowerCase() !== ADMIN_KEY) return ack({ ok: false, message: '개발자 계정의 아이디는 변경할 수 없습니다.' });

      if (isRateLimited('loginFail', key)) return ack({ ok: false, message: '비밀번호 오류가 너무 많습니다. 잠시 후 다시 시도해주세요.' });
      const user = await db.findUser(key);
      if (!user) return ack({ ok: false, message: '계정을 찾을 수 없습니다.' });
      const computed = await hashPassword(currentPassword, user.salt);
      if (!safeEqualHex(computed, user.hash)) {
        hitRate('loginFail', key);
        return ack({ ok: false, message: '현재 비밀번호가 올바르지 않습니다.' });
      }

      const changes = {};
      if (newUsername && newUsername !== user.name) {
        changes.newName = newUsername;
        const newKey = newUsername.toLowerCase(); // 대소문자만 다른 아이디는 같은 아이디로 취급 (대소문자만 바꾸는 경우는 표시명만 바뀜)
        if (newKey !== key) changes.newKey = newKey;
      }
      if (newPassword) {
        const salt = crypto.randomBytes(16).toString('hex');
        changes.salt = salt;
        changes.hash = await hashPassword(newPassword, salt);
      }
      if (!changes.newName && !changes.hash) return ack({ ok: false, message: '변경된 내용이 없습니다.' });

      const r = await db.updateAccount(key, changes);
      if (!r.ok) {
        return ack({ ok: false, message: r.reason === 'taken' ? '이미 사용 중인 아이디입니다.' : '계정 정보를 바꾸지 못했습니다.' });
      }

      rateBuckets.delete(`loginFail:${key}`);
      rankingCache = {}; // 랭킹에 바뀐 아이디가 바로 반영되도록 캐시 비우기
      presenceCache = { at: 0, rows: null, total: 0 }; // 유저 현황에도 바뀐 아이디가 바로 보이도록
      // 아이디(키)가 바뀌었으면 이 소켓의 로그인 정보와 접속 중 목록도 새 키로 옮긴다
      if (changes.newKey) {
        if (onlineUsers.get(key) === socket.id) onlineUsers.delete(key);
        onlineUsers.set(changes.newKey, socket.id);
        socket.data.userKey = changes.newKey;
      }
      socket.data.displayName = r.user.name;
      const parts = [];
      if (changes.newName) parts.push('아이디');
      if (changes.hash) parts.push('비밀번호');
      ack({ ok: true, message: `✅ ${parts.join('와 ')}가 변경되었습니다.`, profile: publicProfile(r.user) });
    } catch (e) {
      console.error('updateAccount 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    } finally {
      authBusy = false;
    }
  });

  // 계정 삭제: 현재 비밀번호를 다시 확인한 뒤 계정과 모든 기록(코인/트로피/캐릭터/미션)을 완전히 지운다. 되돌릴 수 없다.
  socket.on('deleteAccount', async (data, ack) => {
    if (typeof ack !== 'function') return;
    if (authBusy) return ack({ ok: false, message: '처리 중입니다. 잠시만 기다려주세요.' });
    authBusy = true;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 계정을 삭제할 수 없습니다.' });
      if (key === ADMIN_KEY) return ack({ ok: false, message: '개발자 계정은 삭제할 수 없습니다.' }); // 삭제되면 아이디를 다른 사람이 선점할 수 있음

      const currentPassword = data && data.currentPassword;
      if (typeof currentPassword !== 'string' || !currentPassword || currentPassword.length > 64) return ack({ ok: false, message: '현재 비밀번호를 입력하세요.' });
      if (isRateLimited('loginFail', key)) return ack({ ok: false, message: '비밀번호 오류가 너무 많습니다. 잠시 후 다시 시도해주세요.' });

      const user = await db.findUser(key);
      if (!user) return ack({ ok: false, message: '계정을 찾을 수 없습니다.' });
      const computed = await hashPassword(currentPassword, user.salt);
      if (!safeEqualHex(computed, user.hash)) {
        hitRate('loginFail', key);
        return ack({ ok: false, message: '현재 비밀번호가 올바르지 않습니다.' });
      }

      const deleted = await db.deleteUser(key);
      if (!deleted) return ack({ ok: false, message: '계정을 삭제하지 못했습니다.' });

      rateBuckets.delete(`loginFail:${key}`);
      rankingCache = {}; // 삭제된 계정이 랭킹에 남지 않도록 캐시 비우기
      presenceCache = { at: 0, rows: null, total: 0 }; // 삭제된 계정이 유저 현황에 남지 않도록
      releaseAccount(socket); // 로그인 상태 해제 (이 뒤로는 모든 요청이 '로그인 필요'로 거절됨)
      console.log(`[계정] 삭제됨: ${key}`);
      ack({ ok: true, message: '계정이 삭제되었습니다.' });
    } catch (e) {
      console.error('deleteAccount 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    } finally {
      authBusy = false;
    }
  });

  // 유저 현황 조회: 접속 중/전투 중인 유저 + 최근 접속했던 오프라인 유저. 로그인한 사람만 볼 수 있고, 너무 자주 요청하지 못하게 한다.
  let lastPresenceAt = 0;
  socket.on('getPresence', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      const now = Date.now();
      if (now - lastPresenceAt < 1000) return ack({ ok: false, message: '잠시 후 다시 시도해주세요.' });
      lastPresenceAt = now;
      ack({ ok: true, ...(await buildPresence(key)) });
    } catch (e) {
      console.error('getPresence 오류', e);
      ack({ ok: false, message: '유저 현황을 불러오지 못했습니다.' });
    }
  });

  // 랭킹 조회: 트로피 총합 상위 목록 + 내 순위. 상위 목록은 잠깐 캐시하고, 한 소켓이 너무 자주 요청하지 못하게 한다.
  let lastRankingAt = 0;
  socket.on('getRanking', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      const now = Date.now();
      if (now - lastRankingAt < 600) return ack({ ok: false, message: '잠시 후 다시 시도해주세요.' });
      lastRankingAt = now;

      // 캐릭터별 랭킹: characterId 가 CHARACTERS 에 있는 값이면 그 캐릭터의 트로피 기준, 아니면 전체 트로피 총합
      const reqChar = data && typeof data.characterId === 'string' && Object.prototype.hasOwnProperty.call(CHARACTERS, data.characterId) ? data.characterId : null;
      const scope = reqChar || 'all';
      const cached = rankingCache[scope];
      if (!cached || !cached.top || now - cached.at > RANKING_CACHE_MS) {
        rankingCache[scope] = { at: now, top: await db.getRankingTop(RANKING_LIMIT, reqChar) };
      }
      const me = await db.getRankOf(key, reqChar);
      ack({
        ok: true,
        characterId: reqChar,
        // 다른 사람의 계정 키는 내보내지 않고, 내 항목만 isMe로 표시한다
        top: rankingCache[scope].top.map((r) => ({ rank: r.rank, name: r.name, total: r.total, wins: r.wins, isMe: r.key === key })),
        me: me ? { rank: me.rank, total: me.total, name: me.name } : null,
        players: me ? me.players : 0,
      });
    } catch (e) {
      console.error('getRanking 오류', e);
      ack({ ok: false, message: '랭킹을 불러오지 못했습니다.' });
    }
  });

  // 코인으로 캐릭터 잠금해제. 가격/보유 여부는 항상 서버가 판단한다 (클라이언트가 보낸 값은 신뢰하지 않음)
  // 코드 입력: 정해진 코드를 입력하면 코인을 지급 (계정당 코드별 1회)
  socket.on('redeemCode', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (isRateLimited('redeemFail', key)) return ack({ ok: false, message: '시도 횟수가 너무 많습니다. 잠시 후 다시 시도해주세요.' });

      const code = normalizeCode(data && data.code);
      if (!code || code.length > 40) { hitRate('redeemFail', key); return ack({ ok: false, message: '올바르지 않은 코드입니다.' }); }
      const reward = Object.prototype.hasOwnProperty.call(REDEEM_CODES, code) ? REDEEM_CODES[code] : null;
      if (!reward) { hitRate('redeemFail', key); return ack({ ok: false, message: '올바르지 않은 코드입니다.' }); }

      const r = await db.redeemCode(key, code, reward.coins);
      if (r.ok) return ack({ ok: true, message: `🎉 ${reward.coins.toLocaleString()} 코인을 받았습니다!`, profile: publicProfile(r.user) });
      const message = r.reason === 'used' ? '이미 사용한 코드입니다.' : '코드 사용에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('redeemCode 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 🍫 빼빼로 뽑기: 계정당 PEPERO_DRAWS 번. 강화 결과(6번의 성공/실패)와 코인은 서버가 정하고, 기회 차감/코인 지급은 저장소가 원자적으로 처리한다.
  socket.on('peperoDraw', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (!peperoActive()) return ack({ ok: false, message: '진행 중인 빼빼로 이벤트가 아닙니다.' });
      const roll = rollPepero();
      const r = await db.claimPepero(key, PEPERO_DRAWS, roll.coins);
      if (r.ok) {
        console.log(`[빼빼로] ${socket.data.displayName}: 강화 ${roll.successes}회 성공 → ${roll.coins}코인 (${r.user.peperoUsed}/${PEPERO_DRAWS})`);
        return ack({ ok: true, steps: roll.steps, successes: roll.successes, coins: roll.coins, profile: publicProfile(r.user) });
      }
      ack({ ok: false, message: r.reason === 'used' ? '빼빼로 뽑기 기회를 모두 사용했어요!' : '뽑기에 실패했습니다.', profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('peperoDraw 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 일일 뽑기: 2시간마다 한 번. 등급/코인은 서버가 정하고, 아직 뽑을 때가 아닌지는 저장소가 원자적으로 판단한다 (중복 클릭/동시 요청에도 한 번만 지급)
  socket.on('dailyDraw', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      const roll = rollDailyDraw();
      const r = await db.claimDailyDraw(key, Date.now(), DAILY_DRAW_COOLDOWN_MS, roll.tier, roll.coins);
      if (r.ok) {
        console.log(`[뽑기] ${socket.data.displayName}: ${roll.tier} ${roll.coins}코인`);
        return ack({ ok: true, tier: roll.tier, coins: roll.coins, profile: publicProfile(r.user) });
      }
      let message = '뽑기에 실패했습니다.';
      if (r.reason === 'used') {
        const leftMin = Math.max(1, Math.ceil((r.user ? dailyDrawView(r.user).remainingMs : DAILY_DRAW_COOLDOWN_MS) / 60000));
        message = `아직 뽑기 시간이 안 됐어요. ${leftMin >= 60 ? `${Math.floor(leftMin / 60)}시간 ` : ''}${leftMin % 60 ? `${leftMin % 60}분 ` : ''}뒤에 다시 오세요!`;
      }
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('dailyDraw 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 이벤트 보상 받기: 진행 중인 이벤트인지, 이미 받았는지는 항상 서버가 판단한다 (클라이언트가 보낸 값은 이벤트 id만 사용). 계정당 1회, 중복 클릭에도 한 번만 지급.
  // 트로피 로드 보상 받기: 트로피 총합/수령 여부는 항상 서버가 판단하고, 지급은 원자적으로 한 번만 된다
  socket.on('claimTrophyReward', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      const reward = TROPHY_REWARDS.find((r) => r.id === (data && data.rewardId));
      if (!reward) return ack({ ok: false, message: '존재하지 않는 보상입니다.' });

      const before = await db.findUser(key);
      if (!before) return ack({ ok: false, message: '계정을 찾을 수 없습니다.' });
      if ((before.redeemed || []).includes(trophyRewardCode(reward))) return ack({ ok: false, message: '이미 받은 보상입니다.', profile: publicProfile(before) });
      if (trophyTotal(before) < reward.trophies) return ack({ ok: false, message: '아직 트로피가 부족합니다.', profile: publicProfile(before) });

      const r = await db.redeemCode(key, trophyRewardCode(reward), reward.coins);
      if (r.ok) {
        console.log(`[트로피 로드] ${socket.data.displayName}: 🏆${reward.trophies} 보상 ${reward.coins}코인 수령`);
        return ack({ ok: true, message: `🎉 트로피 ${reward.trophies.toLocaleString()} 달성 보상! ${reward.coins.toLocaleString()} 코인을 받았습니다!`, profile: publicProfile(r.user) });
      }
      const message = r.reason === 'used' ? '이미 받은 보상입니다.' : '보상 받기에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('claimTrophyReward 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 경쟁전 로드: 점수 보상 받기 (rewardId 를 주면 그 보상 하나, 없으면 지금 받을 수 있는 보상 전부)
  socket.on('claimRankedRoad', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      const rewardId = data && typeof data.rewardId === 'string' ? data.rewardId : null;
      if (rewardId && !RANKED_ROAD.some((r) => r.id === rewardId)) return ack({ ok: false, message: '존재하지 않는 보상입니다.' });
      let user = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const before = await db.findUser(key);
        if (!before) return ack({ ok: false, message: '계정을 찾을 수 없습니다.' });
        user = before;
        let list = rankedRoadClaimable(before);
        if (rewardId) {
          if ((before.redeemed || []).includes(rankedRoadCode(RANKED_ROAD.find((r) => r.id === rewardId)))) return ack({ ok: false, message: '이미 받은 보상입니다.', profile: publicProfile(before) });
          list = list.filter((r) => r.id === rewardId);
          if (!list.length) return ack({ ok: false, message: '아직 경쟁전 점수가 부족합니다.', profile: publicProfile(before) });
        }
        if (!list.length) return ack({ ok: false, message: '지금 받을 수 있는 보상이 없어요.', profile: publicProfile(before) });
        const coins = list.reduce((a, x) => a + x.coins, 0);
        const gems = list.reduce((a, x) => a + x.gems, 0);
        const r = await db.redeemCodes(key, list.map(rankedRoadCode), coins, gems);
        if (r.ok) {
          console.log(`[경쟁전 로드] ${socket.data.displayName}: 보상 ${list.length}개 수령 (${coins}코인 ${gems}보석)`);
          return ack({ ok: true, message: `🎉 경쟁전 보상 ${list.length}개를 받았어요! 🪙 ${coins.toLocaleString()}${gems ? ` + 💎 ${gems.toLocaleString()}` : ''}`, profile: publicProfile(r.user) });
        }
        if (r.reason !== 'used') break; // 동시에 다른 곳에서 받은 경우에만 목록을 다시 계산해서 재시도
        user = r.user || before;
      }
      ack({ ok: false, message: '보상 받기에 실패했습니다. 잠시 후 다시 시도해주세요.', profile: user ? publicProfile(user) : undefined });
    } catch (e) {
      console.error('claimRankedRoad 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 트로피 로드+: 캐릭터 한 명의 티어 보상 하나 받기
  socket.on('claimTrophyPlus', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      const charId = data && data.characterId;
      const tier = TROPHY_PLUS_TIERS.find((t) => t.id === (data && data.tierId));
      if (typeof charId !== 'string' || !CHARACTERS[charId] || !tier) return ack({ ok: false, message: '존재하지 않는 보상입니다.' });

      const before = await db.findUser(key);
      if (!before) return ack({ ok: false, message: '계정을 찾을 수 없습니다.' });
      if (!effectiveUnlocked(before).includes(charId)) return ack({ ok: false, message: '잠금해제한 캐릭터만 받을 수 있습니다.', profile: publicProfile(before) });
      if ((before.redeemed || []).includes(trophyPlusCode(charId, tier))) return ack({ ok: false, message: '이미 받은 보상입니다.', profile: publicProfile(before) });
      if (((before.trophies && before.trophies[charId]) || 0) < tier.trophies) return ack({ ok: false, message: '아직 트로피가 부족합니다.', profile: publicProfile(before) });

      const r = await db.redeemCode(key, trophyPlusCode(charId, tier), tier.coins, tier.gems);
      if (r.ok) {
        console.log(`[트로피 로드+] ${socket.data.displayName}: ${CHARACTERS[charId].name} ${tier.name} 보상 ${tier.coins}코인 ${tier.gems}보석 수령`);
        return ack({ ok: true, message: `🎉 ${CHARACTERS[charId].name} ${tier.name} 달성 보상! 🪙 ${tier.coins.toLocaleString()} + 💎 ${tier.gems.toLocaleString()} 을(를) 받았습니다!`, profile: publicProfile(r.user) });
      }
      ack({ ok: false, message: r.reason === 'used' ? '이미 받은 보상입니다.' : '보상 받기에 실패했습니다.', profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('claimTrophyPlus 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 트로피 로드+: 받을 수 있는 보상을 전부(또는 characterId 를 주면 그 캐릭터 것만) 한 번에 받기
  socket.on('claimTrophyPlusAll', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      const onlyChar = data && typeof data.characterId === 'string' && CHARACTERS[data.characterId] ? data.characterId : null;
      let user = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const before = await db.findUser(key);
        if (!before) return ack({ ok: false, message: '계정을 찾을 수 없습니다.' });
        user = before;
        const list = trophyPlusClaimable(before, onlyChar);
        if (!list.length) return ack({ ok: false, message: '지금 받을 수 있는 보상이 없어요.', profile: publicProfile(before) });
        const coins = list.reduce((a, x) => a + x.tier.coins, 0);
        const gems = list.reduce((a, x) => a + x.tier.gems, 0);
        const r = await db.redeemCodes(key, list.map((x) => trophyPlusCode(x.charId, x.tier)), coins, gems);
        if (r.ok) {
          console.log(`[트로피 로드+] ${socket.data.displayName}: 보상 ${list.length}개 한 번에 수령 (${coins}코인 ${gems}보석)`);
          return ack({ ok: true, message: `🎉 보상 ${list.length}개를 받았어요! 🪙 ${coins.toLocaleString()} + 💎 ${gems.toLocaleString()}`, profile: publicProfile(r.user) });
        }
        if (r.reason !== 'used') break; // 동시에 다른 곳에서 받은 경우에만 목록을 다시 계산해서 재시도
        user = r.user || before;
      }
      ack({ ok: false, message: '보상 받기에 실패했습니다. 잠시 후 다시 시도해주세요.', profile: user ? publicProfile(user) : undefined });
    } catch (e) {
      console.error('claimTrophyPlusAll 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  socket.on('claimEvent', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (isRateLimited('redeemFail', key)) return ack({ ok: false, message: '시도 횟수가 너무 많습니다. 잠시 후 다시 시도해주세요.' });
      const ev = activeEvents().find((e) => e.id === (data && data.eventId));
      if (!ev) { hitRate('redeemFail', key); return ack({ ok: false, message: '진행 중인 이벤트가 아닙니다.' }); }

      const evCoins = ev.coins || 0;
      const evGems = ev.gems || 0;
      const evBling = ev.bling || 0;
      const evKeys = ev.buffyKeys || 0;
      const r = await db.redeemCode(key, eventClaimCode(ev), evCoins, evGems, evBling, evKeys);
      if (r.ok) {
        const rewardText = [evCoins ? `${evCoins.toLocaleString()}코인` : '', evGems ? `보석 ${evGems.toLocaleString()}개` : '', evBling ? `블링 ${evBling.toLocaleString()}개` : '', evKeys ? `🔑 버피 열쇠 ${evKeys.toLocaleString()}개` : ''].filter(Boolean).join(' + ');
        console.log(`[이벤트] ${ev.name}: ${socket.data.displayName} 님이 ${rewardText} 수령`);
        return ack({ ok: true, message: `🎉 ${ev.name} 이벤트! ${rewardText}를 받았습니다!`, profile: publicProfile(r.user) });
      }
      const message = r.reason === 'used' ? '이미 이 이벤트의 보상을 받았습니다.' : '보상을 받지 못했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('claimEvent 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 🎫 짭브롤 패스: 도달한 단계의 보상 받기 (서버가 킬 수/단계/중복 수령을 모두 판단)
  socket.on('claimPass', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (!PASS.enabled) return ack({ ok: false, message: '진행 중인 패스가 아닙니다.' });
      if (isRateLimited('redeemFail', key)) return ack({ ok: false, message: '시도 횟수가 너무 많습니다. 잠시 후 다시 시도해주세요.' });
      const level = Number(data && data.level);
      if (!Number.isInteger(level) || level < 1 || level > PASS.rewards.length) return ack({ ok: false, message: '존재하지 않는 단계입니다.' });
      const cur = await db.findUser(key);
      if (!cur) return ack({ ok: false, message: '계정을 찾을 수 없습니다.' });
      const view = passView(cur);
      if (view.level < level) { hitRate('redeemFail', key); return ack({ ok: false, message: `아직 ${level}단계에 도달하지 못했어요. (킬 ${view.kills}/${level * PASS.killsPerLevel})`, profile: publicProfile(cur) }); }
      const rw = PASS.rewards[level - 1];
      const r = await db.redeemCode(key, passClaimCode(level), rw.coins || 0, rw.gems || 0, rw.bling || 0);
      let user = r.user;
      if ((r.ok || r.reason === 'used') && rw.title) user = (await db.grantTitle(key, rw.title)) || user; // 칭호 지급은 여러 번 불려도 한 번만 들어감
      if (r.ok) {
        const text = [rw.bling ? `블링 ${rw.bling.toLocaleString()}개` : '', rw.coins ? `${rw.coins.toLocaleString()}코인` : '', rw.gems ? `보석 ${rw.gems.toLocaleString()}개` : '', rw.title ? `칭호 '${TITLES[rw.title].name}'` : ''].filter(Boolean).join(' + ');
        console.log(`[짭브롤 패스] ${socket.data.displayName} 님 ${level}단계 보상 수령: ${text}`);
        return ack({ ok: true, message: `🎫 ${level}단계 보상! ${text}를 받았습니다!`, profile: publicProfile(user) });
      }
      ack({ ok: false, message: r.reason === 'used' ? '이미 받은 보상입니다.' : '보상을 받지 못했습니다.', profile: user ? publicProfile(user) : undefined });
    } catch (e) {
      console.error('claimPass 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 🏷️ 칭호 설정: 캐릭터마다 보유한 칭호 하나를 장착하거나(titleId) 해제(null)한다. 매치 중에는 바꿀 수 없음
  socket.on('setTitle', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id]) return ack({ ok: false, message: '매치 중에는 바꿀 수 없습니다.' });
      const charId = data && data.characterId;
      if (typeof charId !== 'string' || !CHARACTERS[charId]) return ack({ ok: false, message: '존재하지 않는 캐릭터입니다.' });
      let titleId = null;
      if (data && data.titleId != null) {
        if (typeof data.titleId !== 'string' || !TITLES[data.titleId]) return ack({ ok: false, message: '존재하지 않는 칭호입니다.' });
        titleId = data.titleId;
      }
      const r = await db.setTitle(key, charId, titleId);
      if (!r.ok) return ack({ ok: false, message: r.reason === 'notOwned' ? '아직 얻지 못한 칭호예요.' : '칭호를 바꾸지 못했습니다.', profile: r.user ? publicProfile(r.user) : undefined });
      socket.data.equippedTitles = { ...(r.user.equippedTitles || {}) };
      ack({ ok: true, message: titleId ? `'${TITLES[titleId].name}' 칭호를 장착했어요!` : '칭호를 해제했어요.', profile: publicProfile(r.user) });
    } catch (e) {
      console.error('setTitle 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  socket.on('unlockCharacter', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id]) return ack({ ok: false, message: '매치 중에는 잠금해제할 수 없습니다.' });
      const charId = data && data.characterId;
      if (typeof charId !== 'string' || !CHARACTERS[charId]) return ack({ ok: false, message: '존재하지 않는 캐릭터입니다.' });
      if (socket.data.unlocked.has(charId)) return ack({ ok: false, message: '이미 잠금해제된 캐릭터입니다.' });

      const r = await db.buyCharacter(key, charId, priceOf(charId));
      if (r.user) socket.data.unlocked = new Set(effectiveUnlocked(r.user));
      if (r.ok) return ack({ ok: true, profile: publicProfile(r.user) });

      const message = r.reason === 'coins' ? '코인이 부족합니다.'
        : r.reason === 'already' ? '이미 잠금해제된 캐릭터입니다.'
        : '잠금해제에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('unlockCharacter 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 스킨 구매: 가격/보유 여부는 항상 서버 기준. 구매만으로는 적용되지 않고, 장착(equipSkin)해야 적용된다.
  socket.on('buySkin', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 스킨을 구매할 수 없습니다.' });
      const skin = getSkin(data && data.skinId);
      if (!skin) return ack({ ok: false, message: '존재하지 않는 스킨입니다.' });
      if (skin.gemPrice) return ack({ ok: false, message: '이 스킨은 💎 스킨 상점에서 보석으로만 살 수 있어요.' });
      if (skin.eventOnly) return ack({ ok: false, message: '이 스킨은 이벤트 상점에서만 살 수 있어요.' });
      if (!socket.data.unlocked.has(skin.characterId)) return ack({ ok: false, message: '먼저 캐릭터를 잠금해제해야 합니다.' });

      const r = await db.buySkin(key, skin.id, skin.price);
      if (r.ok) return ack({ ok: true, message: `${skin.name} 스킨을 구매했어요! 장착하면 적용돼요.`, profile: publicProfile(r.user) });

      const message = r.reason === 'coins' ? '코인이 부족합니다.'
        : r.reason === 'already' ? '이미 보유한 스킨입니다.'
        : '스킨 구매에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('buySkin 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 💎 스킨 상점: 코인 → 보석 교환 (교환 비율은 항상 서버 기준)
  socket.on('exchangeGems', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      const r = await db.exchangeGems(key, GEM_EXCHANGE.coins, GEM_EXCHANGE.gems);
      if (r.ok) {
        console.log(`[보석 교환] ${socket.data.displayName}: 🪙${GEM_EXCHANGE.coins} → 💎${GEM_EXCHANGE.gems}`);
        return ack({ ok: true, message: `🪙 ${GEM_EXCHANGE.coins.toLocaleString()} 코인을 💎 ${GEM_EXCHANGE.gems.toLocaleString()} 보석으로 교환했어요!`, profile: publicProfile(r.user) });
      }
      ack({ ok: false, message: r.reason === 'coins' ? '코인이 부족합니다.' : '교환에 실패했습니다.', profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('exchangeGems 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 💎 스킨 상점: 보석 스킨 구매. 가격/보유 여부/캐릭터 잠금해제는 항상 서버 기준
  socket.on('buyGemSkin', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 스킨을 구매할 수 없습니다.' });
      const skin = getSkin(data && data.skinId);
      if (!skin || !skin.gemPrice) return ack({ ok: false, message: '존재하지 않는 스킨입니다.' });
      if (!socket.data.unlocked.has(skin.characterId)) return ack({ ok: false, message: '먼저 캐릭터를 잠금해제해야 합니다.' });
      const r = await db.buySkin(key, skin.id, skin.gemPrice, 'gems');
      if (r.ok) {
        console.log(`[스킨 상점] ${socket.data.displayName}: ${skin.name} 구매 (💎${skin.gemPrice})`);
        return ack({ ok: true, message: `${skin.name} 스킨을 구매했어요! 캐릭터 선택 화면에서 장착하면 적용돼요.`, profile: publicProfile(r.user) });
      }
      const message = r.reason === 'coins' ? '보석이 부족합니다.'
        : r.reason === 'already' ? '이미 보유한 스킨입니다.'
        : '스킨 구매에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('buyGemSkin 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 🎄 크리스마스 이벤트: 오늘의 눈꽃 받기 (하루 1회, 진행 중인지/오늘 받았는지는 항상 서버가 판단)
  socket.on('xmasClaim', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (!xmasActive()) return ack({ ok: false, message: '진행 중인 이벤트가 아닙니다.' });
      const r = await db.claimSnow(key, xmasDayKey(), XMAS_DAILY_SNOW);
      if (r.ok) {
        console.log(`[크리스마스] ${socket.data.displayName} 님이 눈꽃 ${XMAS_DAILY_SNOW}개 수령`);
        return ack({ ok: true, message: `🎄 눈꽃 ${XMAS_DAILY_SNOW.toLocaleString()}개를 받았어요! 내일 또 받을 수 있어요.`, profile: publicProfile(r.user) });
      }
      ack({ ok: false, message: r.reason === 'already' ? '오늘 눈꽃은 이미 받았어요. 내일 또 받을 수 있어요!' : '눈꽃을 받지 못했습니다.', profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('xmasClaim 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 🎟️ 눈꽃 뽑기: 뽑기권 1장을 쓰고 눈꽃 100~1000개를 받는다. 뽑기권 보유/이벤트 진행 여부는 항상 서버가 판단하고, 결과도 서버가 정한다
  socket.on('xmasDraw', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (!xmasActive()) return ack({ ok: false, message: '크리스마스 이벤트가 끝났어요.' });
      const roll = rollSnowDraw();
      const r = await db.drawSnow(key, roll.snow);
      if (r.ok) {
        console.log(`[눈꽃 뽑기] ${socket.data.displayName}: ${roll.tierName} 🎄${roll.snow}`);
        return ack({ ok: true, snow: roll.snow, tier: roll.tier, tierName: roll.tierName, message: `🎄 눈꽃 ${roll.snow.toLocaleString()}개를 뽑았어요!`, profile: publicProfile(r.user) });
      }
      ack({ ok: false, message: r.reason === 'noTicket' ? '눈꽃 뽑기권이 없어요. 쏘우다운에서 3등 안에 들면 받을 수 있어요!' : '뽑기에 실패했습니다.', profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('xmasDraw 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 🎄 크리스마스 이벤트 상점: 눈꽃으로 칭호/스킨 구매. 품목/가격/보유 여부/눈꽃 잔액은 항상 서버 기준
  socket.on('xmasBuy', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (!xmasActive()) return ack({ ok: false, message: '크리스마스 이벤트 상점이 닫혔어요.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 구매할 수 없습니다.' });
      const item = XMAS_ITEMS.find((it) => it.id === (data && data.itemId));
      if (!item) return ack({ ok: false, message: '존재하지 않는 상품입니다.' });
      const skin = item.kind === 'skin' ? getSkin(item.refId) : null;
      if (item.kind === 'skin' && !skin) return ack({ ok: false, message: '존재하지 않는 스킨입니다.' });
      if (skin && !socket.data.unlocked.has(skin.characterId)) return ack({ ok: false, message: `먼저 ${CHARACTERS[skin.characterId].name} 캐릭터를 잠금해제해야 합니다.` });
      const r = await db.buyXmasItem(key, item.kind, item.refId, item.price);
      if (r.ok) {
        const name = item.kind === 'skin' ? skin.name : TITLES[item.refId].name;
        console.log(`[크리스마스 상점] ${socket.data.displayName}: ${name} 구매 (🎄${item.price})`);
        return ack({ ok: true, message: item.kind === 'skin' ? `${name} 스킨을 구매했어요! 캐릭터 선택 화면에서 장착하면 적용돼요.` : `'${name}' 칭호를 구매했어요! 칭호 설정에서 장착하세요.`, profile: publicProfile(r.user) });
      }
      const message = r.reason === 'snow' ? '눈꽃이 부족합니다.' : r.reason === 'already' ? '이미 보유한 상품입니다.' : '구매에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('xmasBuy 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 하이퍼 차지 구매: 최고 레벨(11) + 1000코인. 조건/가격은 항상 서버 기준으로 판단한다. 구매하면 다음 매치부터 사용할 수 있다.
  socket.on('buyHyper', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 구매할 수 없습니다.' });
      const charId = data && data.characterId;
      if (typeof charId !== 'string' || !CHARACTERS[charId] || !CHARACTERS[charId].hyper) return ack({ ok: false, message: '하이퍼 차지가 없는 캐릭터입니다.' });
      if (!socket.data.unlocked.has(charId)) return ack({ ok: false, message: '먼저 캐릭터를 잠금해제해야 합니다.' });

      const r = await db.buyHyper(key, charId, HYPER_PRICE, HYPER_REQUIRED_LEVEL);
      if (r.ok) return ack({ ok: true, message: `${CHARACTERS[charId].name}의 ${CHARACTERS[charId].hyper.name}${(() => { const c = CHARACTERS[charId].hyper.name.charCodeAt(CHARACTERS[charId].hyper.name.length - 1) - 0xAC00; return c >= 0 && c % 28 !== 0 ? '을' : '를'; })()} 획득했어요!`, profile: publicProfile(r.user) });

      const message = r.reason === 'coins' ? '코인이 부족합니다.'
        : r.reason === 'level' ? `${HYPER_REQUIRED_LEVEL}레벨을 달성해야 획득할 수 있습니다.`
        : r.reason === 'already' ? '이미 획득한 하이퍼 차지입니다.'
        : '하이퍼 차지 획득에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('buyHyper 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 스타파워 구매: 캐릭터 13레벨 + 2000코인. 조건/가격은 항상 서버 기준. 처음 산 스타파워는 자동으로 장착된다.
  socket.on('buyStarPower', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 구매할 수 없습니다.' });
      const sp = starPowerById(data && data.starPowerId);
      if (!sp || !CHARACTERS[sp.charId]) return ack({ ok: false, message: '존재하지 않는 스타파워입니다.' });
      if (!socket.data.unlocked.has(sp.charId)) return ack({ ok: false, message: '먼저 캐릭터를 잠금해제해야 합니다.' });

      const r = await db.buyStarPower(key, sp.id, sp.charId, STAR_POWER_PRICE, STAR_POWER_REQUIRED_LEVEL);
      if (r.ok) {
        let user = r.user;
        if (!equippedStarPowerOf(user, sp.charId)) { // 이 캐릭터에 장착 중인 스타파워가 없으면 방금 산 것을 바로 장착
          const e = await db.equipStarPower(key, sp.charId, sp.id);
          if (e.ok) user = e.user;
        }
        return ack({ ok: true, message: `${CHARACTERS[sp.charId].name}의 스타파워 '${sp.name}'을(를) 획득했어요!`, profile: publicProfile(user) });
      }
      const message = r.reason === 'coins' ? `코인이 부족합니다. (필요: 🪙 ${STAR_POWER_PRICE.toLocaleString()})`
        : r.reason === 'level' ? `${CHARACTERS[sp.charId].name}을(를) Lv.${STAR_POWER_REQUIRED_LEVEL}까지 키워야 구매할 수 있습니다.`
        : r.reason === 'already' ? '이미 구매한 스타파워입니다.'
        : '스타파워 구매에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('buyStarPower 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 스타파워 장착/해제: starPowerId 를 보내면 그 캐릭터의 스타파워를 장착(기존 것은 교체), null 이면 해제. 보유한 스타파워만 장착 가능.
  socket.on('equipStarPower', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 바꿀 수 없습니다.' });
      const charId = data && data.characterId;
      if (typeof charId !== 'string' || !CHARACTERS[charId]) return ack({ ok: false, message: '존재하지 않는 캐릭터입니다.' });
      let spId = null;
      if (data && data.starPowerId != null) {
        const sp = starPowerById(data.starPowerId);
        if (!sp || sp.charId !== charId) return ack({ ok: false, message: '이 캐릭터의 스타파워가 아닙니다.' });
        spId = sp.id;
      }
      const r = await db.equipStarPower(key, charId, spId);
      if (r.ok) return ack({ ok: true, profile: publicProfile(r.user) });
      const message = r.reason === 'notOwned' ? '보유하지 않은 스타파워입니다.' : '스타파워 장착에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('equipStarPower 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 버피 뽑기: 블링 BUFFY_PRICE 를 내고, 아직 없는 버피 중 하나를 무작위로 얻는다
  socket.on('drawBuffy', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 뽑을 수 없습니다.' });
      const u = await db.findUser(key);
      if (!u) return ack({ ok: false, message: '계정 정보를 찾을 수 없습니다.' });
      const owned = new Set(ownedBuffiesOf(u));
      const pool = BUFFY_CATALOG.filter((b) => !owned.has(b.id));
      if (!pool.length) return ack({ ok: false, message: '모든 버피를 이미 모았어요!', profile: publicProfile(u) });
      if ((u.bling || 0) < BUFFY_PRICE) return ack({ ok: false, message: `블링이 부족합니다. (필요: ✨ ${BUFFY_PRICE.toLocaleString()})`, profile: publicProfile(u) });
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const r = await db.buyBuffy(key, pick.id, BUFFY_PRICE);
      if (r.ok) return ack({ ok: true, buffyId: pick.id, message: `${CHARACTERS[pick.charId].name}의 ${pick.name}를 뽑았어요!`, profile: publicProfile(r.user) });
      const message = r.reason === 'bling' ? `블링이 부족합니다. (필요: ✨ ${BUFFY_PRICE.toLocaleString()})` : r.reason === 'already' ? '이미 가진 버피가 나왔어요. 다시 뽑아 주세요.' : '버피를 뽑지 못했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('drawBuffy 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 🔑 버피 열쇠 사용: 열쇠 1개를 내고, 아직 없는 버피 중 원하는 1개를 골라 얻는다 (서버가 열쇠 수/중복 보유/버피 id 를 모두 다시 확인)
  socket.on('useBuffyKey', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 쓸 수 없습니다.' });
      const buffy = buffyById(data && data.buffyId);
      if (!buffy) return ack({ ok: false, message: '존재하지 않는 버피입니다.' });
      const r = await db.useBuffyKey(key, buffy.id);
      if (r.ok) {
        console.log(`[버피 열쇠] ${socket.data.displayName} 님이 ${buffy.id} 획득`);
        return ack({ ok: true, buffyId: buffy.id, message: `${CHARACTERS[buffy.charId].name}의 ${buffy.name}를 얻었어요!`, profile: publicProfile(r.user) });
      }
      const message = r.reason === 'noKey' ? '버피 열쇠가 없습니다.' : r.reason === 'already' ? '이미 가진 버피예요.' : '버피를 얻지 못했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('useBuffyKey 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 기어 상점 열기: 내 상점 4칸이 아직 없으면 만들어서 프로필을 돌려준다
  socket.on('gearShopInit', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      const user = await db.ensureGearShop(key, newGearShopSlots());
      if (!user) return ack({ ok: false, message: '계정 정보를 찾을 수 없습니다.' });
      ack({ ok: true, profile: publicProfile(user) });
    } catch (e) {
      console.error('gearShopInit 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 기어 상점 리셋: 보석 GEM_SHOP_RESET_COST 개를 내고 상점 4칸을 모두 새로 뽑는다
  socket.on('resetGearShop', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 리셋할 수 없습니다.' });
      const r = await db.resetGearShop(key, GEM_SHOP_RESET_COST, newGearShopSlots());
      if (r.ok) return ack({ ok: true, message: `보석 ${GEM_SHOP_RESET_COST}개를 써서 기어 상점을 새로 고쳤어요!`, profile: publicProfile(r.user) });
      const message = r.reason === 'gems' ? '보석이 부족합니다.' : '상점을 리셋하지 못했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('resetGearShop 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 기어 구매: 상점 slot(0~3)번 칸의 기어를 등급 가격만큼의 코인으로 산다. 산 칸은 다른 기어로 바뀐다.
  socket.on('buyGear', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 구매할 수 없습니다.' });
      const slot = data && data.slot;
      if (!Number.isInteger(slot) || slot < 0 || slot >= GEAR_SHOP_SIZE) return ack({ ok: false, message: '잘못된 상점 칸입니다.' });

      const u = await db.findUser(key);
      const shop = gearShopView(u);
      if (!shop.length) return ack({ ok: false, message: '기어 상점을 다시 열어주세요.', profile: u ? publicProfile(u) : undefined });
      const gear = gearById(shop[slot].gearId);
      const r = await db.buyGear(key, slot, gear.id, GEAR_RARITIES[gear.rarity].price, rollShopGear(), crypto.randomBytes(8).toString('hex'));
      if (r.ok) return ack({ ok: true, message: `${GEAR_RARITIES[gear.rarity].name} 기어 '${gear.name}'을(를) 구매했어요! 보유 기어에서 캐릭터에 장착하세요.`, profile: publicProfile(r.user) });

      const message = r.reason === 'coins' ? '코인이 부족합니다.'
        : r.reason === 'stale' ? '상점이 갱신되었어요. 다시 확인해주세요.'
        : '기어 구매에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('buyGear 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 기어 장착/해제/이동: characterId 를 보내면 그 캐릭터에 장착(다른 캐릭터에 달려 있으면 옮김), null 이면 해제. 한 캐릭터에 최대 3개.
  socket.on('sellGear', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 판매할 수 없습니다.' });
      const uid = data && data.uid;
      if (typeof uid !== 'string') return ack({ ok: false, message: '잘못된 기어입니다.' });

      const u = await db.findUser(key);
      const owned = u && (u.gears || []).find((x) => x && x.uid === uid);
      const gear = owned && gearById(owned.gearId);
      if (!gear) return ack({ ok: false, message: '보유하지 않은 기어입니다.', profile: u ? publicProfile(u) : undefined });
      const refund = gearSellPriceOf(gear.id);
      const r = await db.sellGear(key, uid, gear.id, refund);
      if (r.ok) return ack({ ok: true, message: `${GEAR_RARITIES[gear.rarity].name} 기어 '${gear.name}'을(를) 판매하고 🪙 ${refund.toLocaleString()} 코인을 받았어요.`, profile: publicProfile(r.user) });
      ack({ ok: false, message: r.reason === 'notOwned' ? '보유하지 않은 기어입니다.' : '기어 판매에 실패했습니다.', profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('sellGear 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  socket.on('equipGear', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 바꿀 수 없습니다.' });
      const uid = data && data.uid;
      const charId = data && data.characterId != null ? data.characterId : null;
      if (typeof uid !== 'string') return ack({ ok: false, message: '잘못된 기어입니다.' });
      if (charId !== null && (typeof charId !== 'string' || !CHARACTERS[charId])) return ack({ ok: false, message: '잘못된 캐릭터입니다.' });
      if (charId !== null && !socket.data.unlocked.has(charId)) return ack({ ok: false, message: '잠금해제한 캐릭터에만 장착할 수 있습니다.' });

      let maxSlots = GEAR_MAX_PER_CHARACTER; // 캐릭터가 12레벨 이상이면 4개 (gearMaxFor)
      if (charId !== null) { // 장착할 수 없는 조합(큰 탄창 + 탄창 수 고정 캐릭터)은 서버에서 막는다
        const owner = await db.findUser(key);
        maxSlots = gearMaxFor(owner, charId);
        const og = ownedGearsOf(owner).find((x) => x.uid === uid);
        if (og && !gearAllowedOn(og.gearId, charId)) return ack({ ok: false, message: `${CHARACTERS[charId].name}은(는) 탄창이 3개로 고정이라 '${gearById(og.gearId).name}' 기어를 장착할 수 없어요.` });
      }
      const r = await db.equipGear(key, uid, charId, maxSlots);
      if (r.ok) return ack({ ok: true, profile: publicProfile(r.user) });
      const message = r.reason === 'full' ? `이 캐릭터에는 기어를 최대 ${maxSlots}개까지 장착할 수 있어요.${maxSlots === GEAR_MAX_PER_CHARACTER ? ` (Lv.${GEAR_EXTRA_SLOT_LEVEL}을 달성하면 1개 더 장착할 수 있어요)` : ''}`
        : r.reason === 'locked' ? '한 번 장착한 기어는 다른 캐릭터로 바꾸거나 해제할 수 없어요.'
        : r.reason === 'duplicate' ? '같은 기어는 한 캐릭터에 하나만 장착할 수 있어요.'
        : r.reason === 'notOwned' ? '보유하지 않은 기어입니다.'
        : '기어 장착에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('equipGear 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 스킨 장착/해제: skinId 를 보내면 장착, null 이면 기본 스킨으로 되돌린다. 보유한 스킨만 장착할 수 있다.
  socket.on('equipSkin', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 스킨을 바꿀 수 없습니다.' });
      const charId = data && data.characterId;
      if (typeof charId !== 'string' || !CHARACTERS[charId]) return ack({ ok: false, message: '존재하지 않는 캐릭터입니다.' });
      let skinId = null;
      if (data && data.skinId != null) {
        const skin = getSkin(data.skinId);
        if (!skin || skin.characterId !== charId) return ack({ ok: false, message: '이 캐릭터에 쓸 수 없는 스킨입니다.' });
        skinId = skin.id;
      }
      const r = await db.equipSkin(key, charId, skinId);
      if (r.ok) return ack({ ok: true, profile: publicProfile(r.user) });
      const message = r.reason === 'notOwned' ? '보유하지 않은 스킨입니다.' : '스킨 장착에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('equipSkin 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 캐릭터 강화: 코인으로 해당 캐릭터의 레벨을 1 올린다. 현재 레벨/비용/코인은 항상 서버 기준으로 판단한다.
  socket.on('upgradeCharacter', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      if (socketToMatch[socket.id] || isQueued(socket.id)) return ack({ ok: false, message: '매치 중이거나 대기 중에는 강화할 수 없습니다.' });
      const charId = data && data.characterId;
      if (typeof charId !== 'string' || !CHARACTERS[charId]) return ack({ ok: false, message: '존재하지 않는 캐릭터입니다.' });
      if (!socket.data.unlocked.has(charId)) return ack({ ok: false, message: '잠금해제된 캐릭터만 강화할 수 있습니다.' });

      const before = await db.findUser(key);
      if (!before) return ack({ ok: false, message: '계정을 찾을 수 없습니다.' });
      const current = levelOf(before, charId);
      if (current >= MAX_CHARACTER_LEVEL) return ack({ ok: false, message: '이미 최고 레벨입니다.', profile: publicProfile(before) });

      const r = await db.upgradeCharacter(key, charId, current, LEVEL_TABLE[current + 1].cost);
      if (r.ok) return ack({ ok: true, message: `${CHARACTERS[charId].name} Lv.${current + 1} 강화 완료!`, profile: publicProfile(r.user) });

      const message = r.reason === 'coins' ? '코인이 부족합니다.'
        : r.reason === 'level' ? '이미 강화가 진행되었습니다. 화면을 갱신했어요.'
        : '강화에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('upgradeCharacter 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 무한 미션 보상 받기: 달성하면 코인을 받고 곧바로 다음 미션으로 새로고침된다 (달성 여부/몇 번째 미션인지는 서버가 판단, 클라이언트가 보낸 값은 미션 id만 사용)
  socket.on('claimRepeatMission', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      const missionId = data && data.missionId;
      if (!REPEAT_MISSIONS.some((m) => m.id === missionId)) return ack({ ok: false, message: '존재하지 않는 미션입니다.' });

      const r = await db.claimRepeatMission(key, missionId);
      if (r.ok) {
        const next = repeatMissionsView(r.user).find((m) => m.id === missionId);
        return ack({ ok: true, message: `🎉 ${r.tier.reward.toLocaleString()} 코인을 받았습니다! 새 미션: ${next.name}`, profile: publicProfile(r.user) });
      }
      const message = r.reason === 'notDone' ? '아직 목표를 달성하지 못했습니다.' : '보상 받기에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('claimRepeatMission 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 미션 보상 받기: 달성 여부/중복 수령은 항상 서버가 판단한다 (클라이언트가 보낸 값은 미션 id만 사용)
  socket.on('claimMission', async (data, ack) => {
    if (typeof ack !== 'function') return;
    try {
      const key = socket.data.userKey;
      if (!key) return ack({ ok: false, message: '로그인이 필요합니다.' });
      const missionId = data && data.missionId;
      const mission = MISSIONS.find((m) => m.id === missionId);
      if (!mission) return ack({ ok: false, message: '존재하지 않는 미션입니다.' });

      const r = await db.claimMission(key, missionDay(), mission.id, mission.goal, mission.reward);
      if (r.ok) return ack({ ok: true, message: `🎉 ${mission.reward.toLocaleString()} 코인을 받았습니다!`, profile: publicProfile(r.user) });
      const message = r.reason === 'claimed' ? '이미 보상을 받은 미션입니다.'
        : r.reason === 'notDone' ? '아직 목표를 달성하지 못했습니다.'
        : '보상 받기에 실패했습니다.';
      ack({ ok: false, message, profile: r.user ? publicProfile(r.user) : undefined });
    } catch (e) {
      console.error('claimMission 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });
}

// 매치 결과 정산: 승리 팀에는 코인 + 승수, 패배 팀에는 패수를 기록한다 (매치당 한 번만 실행)
// AI 연습 대결 정산: 사람이 점수로 이겼을 때만 난이도별 코인 + 고정 트로피(쓴 캐릭터)를 지급한다.
// 전적(승/패)과 연승, 미션은 기록하지 않으므로 AI 승리는 연승을 올리지도 끊지도 않는다. 졌을 때는 트로피가 깎이지 않는다.
async function settleAiMatch(match, winnerTeam, reason) {
  if (reason !== 'scoreLimit' && reason !== 'gateDestroyed' && reason !== 'gemsCollected' && reason !== 'zoneFilled' && reason !== 'goalsReached' && reason !== 'roundsWon' && reason !== 'showdownWon' && reason !== 'duelEnd') return; // 모드와 상관없이 정상적으로 승부가 난 경우에만 보상
  const diff = aiDifficultyOf(match.aiDifficulty);
  for (const pid in match.players) {
    const p = match.players[pid];
    if (p.isBot || p.team !== winnerTeam) continue;
    const key = match.accounts[pid];
    if (!key) continue;
    try {
      const bonus = rollHalloweenBonus(); // 🎃 할로윈 이벤트 중이면 승리할 때마다 50~500코인 추가 (기본 보상과 한 번에 지급)
      let user = await db.addAiReward(key, diff.coinReward + bonus, p.characterId, match.mode === 'duel' ? 0 : diff.trophyReward); // AI 듀얼은 캐릭터 3개가 섞여 있어 트로피는 주지 않고 코인만
      // AI 2:2 승리: 내가 직접 적을 처치한 횟수(p.score) 1번마다 블링 지급 (내 편 AI의 처치는 포함하지 않음)
      const kills = match.mode === '2v2' ? Math.max(0, p.score || 0) : 0;
      const blingReward = kills * AI_2V2_KILL_BLING;
      if (blingReward > 0) {
        const withBling = await db.addBling(key, blingReward);
        if (withBling) user = withBling;
      }
      if (reason === 'showdownWon' && xmasActive()) { // 🎟️ AI 쏘우다운 1등: 눈꽃 뽑기권 1장 (프로필 갱신보다 먼저 지급해서 새 뽑기권 수가 같이 내려감)
        const withTicket = await db.addSnowTicket(key, SHOWDOWN_SNOW_TICKETS[0]); // 1등: 3장
        if (withTicket) user = withTicket;
      }
      const s = io.sockets.sockets.get(pid);
      if (s && user) {
        s.emit('profileUpdate', publicProfile(user));
        if (bonus > 0) s.emit('aiBonus', { coins: bonus });
        if (blingReward > 0) s.emit('aiBling', { kills, bling: blingReward });
      }
    } catch (e) {
      console.error('AI 대결 보상 지급 실패', key, e);
    }
  }
}

async function settleMatch(match, winnerTeam, reason, leaverId) {
  if (match.ai) {
    if (match.aiSettled) return;
    match.aiSettled = true;
    await settleAiMatch(match, winnerTeam, reason);
    return;
  }
  if (match.settled) return;
  match.settled = true;
  const cfg = MODES[match.mode];
  const half = reason === 'opponentLeft'; // 상대가 나가서 얻은 승리는 보상을 절반만 지급
  const coinReward = half ? Math.floor((cfg.coinReward || 0) / 2) : (cfg.coinReward || 0);
  const trophyReward = half ? Math.floor((cfg.trophyReward || 0) / 2) : (cfg.trophyReward || 0);
  const trophyLoss = cfg.trophyLoss || 0;
  for (const pid in match.players) {
    const key = match.accounts[pid];
    if (!key) continue;
    const p = match.players[pid];
    const won = p.team === winnerTeam;
    // 패배 페널티: 점수로 져서 끝난 매치는 패배한 팀 전원, 중도 이탈로 끝난 매치는 나간 사람만 (남은 팀원은 깎이지 않음)
    const penalized = !won && (reason === 'scoreLimit' || reason === 'gateDestroyed' || reason === 'gemsCollected' || reason === 'zoneFilled' || reason === 'goalsReached' || reason === 'roundsWon' || pid === leaverId);
    try {
      // 듀얼: 이긴 사람은 라인업의 캐릭터 3개가 각각 트로피를 얻고(연승 보너스는 캐릭터마다 따로), 진 사람은 3개의 연승이 모두 끊김. 일반 모드는 쓴 캐릭터 1개만
      const duelIds = match.mode === 'duel' && match.duel && match.duel[pid] ? [...new Set(match.duel[pid].lineup.map((l) => l.characterId))].filter((id) => CHARACTERS[id]) : null;
      const settleIds = duelIds && duelIds.length ? duelIds : [p.characterId];
      const duelLoss = !!duelIds && !won && (reason === 'duelEnd' || pid === leaverId);
      const before = won || duelLoss ? await db.findUser(key) : null;
      let user = null;
      let newStreak = null;
      let streakBonus = 0;
      const duelGains = [];
      for (let ci = 0; ci < settleIds.length; ci++) {
        const cid = settleIds[ci];
        // 연승 계산: 이 매치에서 쓴 캐릭터의 직전 연승 수를 서버 저장소에서 읽는다
        const previousStreak = won ? ((before && before.streaks && before.streaks[cid]) || 0) : 0;
        // 연승 보너스는 기본 보상과 같은 비율로 계산 (상대 이탈 승리는 기본 보상이 절반이라 보너스도 절반)
        const bonus = won ? streakBonusTrophies(trophyReward, previousStreak) : 0;
        const delta = won ? trophyReward + bonus : (penalized ? -trophyLoss : 0);
        // 승리: 연승 +1 / 페널티 받는 패배: 연승 0 / 페널티 없는 패배(팀원 이탈 등): 연승 유지 (듀얼 패배는 3개 모두 0)
        const ns = won ? previousStreak + 1 : (penalized || duelLoss ? 0 : null);
        if (cid === p.characterId) { newStreak = ns; streakBonus = bonus; }
        if (duelIds && won) duelGains.push({ characterId: cid, name: CHARACTERS[cid].name, gain: delta, bonus });
        if (ci === 0) {
          // 미션 진행도 누적 (정상 종료된 매치만). addResult보다 먼저 해서 아래 profileUpdate에 최신 진행도가 담기게 함
          if (reason === 'scoreLimit' || reason === 'gateDestroyed' || reason === 'gemsCollected' || reason === 'zoneFilled' || reason === 'goalsReached' || reason === 'roundsWon') {
            await db.addMissionProgress(key, missionDay(), missionIncrements(won, match.mode, p.score || 0));
            await db.addRepeatProgress(key, repeatIncrements(won, match.mode, p.score || 0)); // 무한 미션도 같은 조건으로 누적
          }
        }
        user = await db.addResult(key, ci === 0 && won ? coinReward : 0, won, cid, delta, ns, ci > 0) || user; // 코인/승패 횟수는 첫 번째 정산에서만
      }
      const s = io.sockets.sockets.get(pid);
      if (s && user) {
        s.data.unlocked = new Set(effectiveUnlocked(user));
        s.emit('profileUpdate', {
          ...publicProfile(user),
          lastResult: { characterId: p.characterId, won, streak: newStreak != null ? newStreak : ((user.streaks && user.streaks[p.characterId]) || 0), streakBonus, duelGains: duelGains.length ? duelGains : undefined },
        });
      }
    } catch (e) {
      console.error('매치 결과 저장 실패', key, e);
    }
  }
  if (match.ranked) await settleRankedMatch(match, winnerTeam, reason, leaverId); // 경쟁전 점수 (일반 정산이 끝난 뒤 한 번만 실행됨)
}

// 플레이어 색상 팔레트 (랜덤 배정)
const COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#e67e22', '#1abc9c', '#fd79a8'];

// ===== 매칭 대기열 / 매치 상태 =====
// queues: { '1v1': [...], '2v2': [...] } - 모드별 대기열. 각 항목은 { socket, name, characterId }
const queues = {};
for (const mode in MODES) queues[mode] = [];

// ===== 🏆 경쟁전 =====
// 1:1 전용. 매칭되면 티어가 높은 사람부터 캐릭터를 고른다(드래프트). 이긴 사람은 경쟁전 점수 50~100을 얻고, 진 사람은 25~50점을 잃는다 (0점 아래로는 내려가지 않음).
// 티어는 점수 구간으로 정해진다 (구간의 시작 점수 포함): 브론즈 0~99 / 실버 100~299 / 골드 300~499 / 다이아 500~999 / 페인 1000~1999 / 초인 2000~2999 / 프로 3000~
// 코인/트로피/전적/연승/미션은 일반 1:1 대결과 똑같이 정산되고, 경쟁전 점수는 그에 더해 따로 쌓인다.
const RANKED_TIERS = [
  { id: 'bronze', name: '브론즈', min: 0, icon: '🥉' },
  { id: 'silver', name: '실버', min: 100, icon: '🥈' },
  { id: 'gold', name: '골드', min: 300, icon: '🥇' },
  { id: 'diamond', name: '다이아', min: 500, icon: '💎' },
  { id: 'fame', name: '페인', min: 1000, icon: '🌟' },
  { id: 'superhuman', name: '초인', min: 2000, icon: '⚡' },
  { id: 'pro', name: '프로', min: 3000, icon: '👑' },
];
const RANKED_WIN_MIN = 50, RANKED_WIN_MAX = 100;   // 승리 시 얻는 점수 범위
const RANKED_LOSS_MIN = 25, RANKED_LOSS_MAX = 50;  // 패배 시 잃는 점수 범위
const RANKED_REQ_LEVEL = 9, RANKED_REQ_COUNT = 2;       // 경쟁전 참가 조건: 레벨 9 이상인 캐릭터를 2개 이상 보유
function rankedEligibility(u) {
  const have = effectiveUnlocked(u).filter((id) => levelOf(u, id) >= RANKED_REQ_LEVEL).length;
  return { ok: have >= RANKED_REQ_COUNT, have, level: RANKED_REQ_LEVEL, need: RANKED_REQ_COUNT };
}
const RANKED_PICK_MS = 20000;                      // 캐릭터 선택 제한 시간 (시간이 지나면 무작위로 자동 선택)
function rankedTierIndex(score) {
  let idx = 0;
  for (let i = 0; i < RANKED_TIERS.length; i++) if ((score || 0) >= RANKED_TIERS[i].min) idx = i;
  return idx;
}
function rankedTierOf(score) { return RANKED_TIERS[rankedTierIndex(score)]; }
// ===== 🏅 경쟁전 로드 =====
// 경쟁전 점수가 목표에 닿으면 코인/보석 보상을 한 번 받을 수 있다. 받은 기록은 redeemed 에 `RANKEDROAD:id` 로 저장되어 점수가 내려가도 유지된다.
// 보상을 바꾸려면 아래 표만 고치면 된다. (id 는 한 번 정하면 바꾸지 말 것: 받은 기록의 기준이 됨)
const RANKED_ROAD = [
  { id: 'rr_50', score: 50, coins: 30, gems: 3 },
  { id: 'rr_100', score: 100, coins: 50, gems: 10 },     // 실버 진입
  { id: 'rr_200', score: 200, coins: 60, gems: 12 },
  { id: 'rr_300', score: 300, coins: 80, gems: 18 },     // 골드 진입
  { id: 'rr_400', score: 400, coins: 100, gems: 20 },
  { id: 'rr_500', score: 500, coins: 150, gems: 30 },     // 다이아 진입
  { id: 'rr_650', score: 650, coins: 150, gems: 32 },
  { id: 'rr_800', score: 800, coins: 200, gems: 38 },
  { id: 'rr_1000', score: 1000, coins: 300, gems: 60 }, // 페인 진입
  { id: 'rr_1250', score: 1250, coins: 250, gems: 45 },
  { id: 'rr_1500', score: 1500, coins: 300, gems: 55 },
  { id: 'rr_1750', score: 1750, coins: 350, gems: 65 },
  { id: 'rr_2000', score: 2000, coins: 500, gems: 110 }, // 초인 진입
  { id: 'rr_2500', score: 2500, coins: 500, gems: 110 },
  { id: 'rr_3000', score: 3000, coins: 800, gems: 170 }, // 프로 진입
  { id: 'rr_4000', score: 4000, coins: 900, gems: 200 },
  { id: 'rr_5000', score: 5000, coins: 1500, gems: 300 },
];
function rankedRoadCode(r) { return `RANKEDROAD:${r.id}`; }
function rankedRoadView(u) {
  const redeemed = new Set(u.redeemed || []);
  return {
    score: u.rankedScore || 0,
    rewards: RANKED_ROAD.map((r) => ({ id: r.id, score: r.score, coins: r.coins, gems: r.gems, claimed: redeemed.has(rankedRoadCode(r)) })),
  };
}
function rankedRoadClaimable(u) {
  const redeemed = new Set(u.redeemed || []);
  return RANKED_ROAD.filter((r) => (u.rankedScore || 0) >= r.score && !redeemed.has(rankedRoadCode(r)));
}
function randIntRange(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }

queues.ranked = []; // 경쟁전 대기열: { socket, name, userKey, rankedScore } (MODES 에는 넣지 않음 - 인원/보상 설정은 일반 1:1 을 그대로 씀)
const rankedDrafts = {};   // draftId -> 캐릭터 선택 중인 경쟁전 상태
const socketToDraft = {};  // socketId -> draftId
let rankedDraftCounter = 0;

// 점수 차이가 가장 적은 사람끼리 짝지음 (가장 오래 기다린 사람 기준). 같은 계정끼리는 매칭하지 않는다.
function tryRankedMatchmaking() {
  const beforeLength = queues.ranked.length;
  queues.ranked = queues.ranked.filter((q) => q.socket.connected);
  let matched = false;
  while (queues.ranked.length >= 2) {
    const first = queues.ranked[0];
    let bestIdx = -1;
    let bestDiff = Infinity;
    for (let i = 1; i < queues.ranked.length; i++) {
      const q = queues.ranked[i];
      if (q.userKey === first.userKey) continue;
      const d = Math.abs((q.rankedScore || 0) - (first.rankedScore || 0));
      if (d < bestDiff) { bestDiff = d; bestIdx = i; }
    }
    if (bestIdx < 0) break;
    const second = queues.ranked.splice(bestIdx, 1)[0];
    queues.ranked.shift();
    startRankedDraft(first, second);
    matched = true;
  }
  if (matched || queues.ranked.length !== beforeLength) broadcastQueueStatus('ranked');
}

// 두 사람이 매칭되면 캐릭터 선택 단계를 연다. 티어가 높은 사람이 먼저 고르고(같은 티어면 무작위), 나중에 고르는 사람은 먼저 고른 캐릭터를 보고 고른다.
function startRankedDraft(a, b) {
  const ta = rankedTierIndex(a.rankedScore), tb = rankedTierIndex(b.rankedScore);
  let order = [a, b];
  if (tb > ta || (tb === ta && Math.random() < 0.5)) order = [b, a];
  rankedDraftCounter += 1;
  const draft = { id: `draft_${rankedDraftCounter}`, entries: order, picks: {}, turn: 0, endsAt: 0, timer: null, finishing: false };
  rankedDrafts[draft.id] = draft;
  order.forEach((e) => { socketToDraft[e.socket.id] = draft.id; });
  rankedSetTurnTimer(draft);
  emitRankedDraft(draft);
}

// 이 사람이 고를 수 있는 캐릭터: 잠금해제한 캐릭터. 나중에 고르는 사람은 먼저 고른 캐릭터를 고를 수 없다 (고를 수 있는 게 그것뿐이면 예외로 허용)
function rankedOptionsFor(draft, socket) {
  const all = [...socket.data.unlocked].filter((id) => CHARACTERS[id]);
  const firstId = draft.entries[0].socket.id;
  if (socket.id === firstId) return all;
  const taken = draft.picks[firstId];
  const rest = all.filter((id) => id !== taken);
  return rest.length ? rest : all;
}

function emitRankedDraft(draft) {
  const cur = draft.entries[draft.turn];
  draft.entries.forEach((e, idx) => {
    const other = draft.entries[1 - idx];
    const tMe = rankedTierOf(e.rankedScore), tOp = rankedTierOf(other.rankedScore);
    const myTurn = cur.socket.id === e.socket.id;
    e.socket.emit('rankedDraft', {
      draftId: draft.id,
      you: { name: e.name, tier: tMe.name, icon: tMe.icon, score: e.rankedScore || 0 },
      opponent: { name: other.name, tier: tOp.name, icon: tOp.icon, score: other.rankedScore || 0 },
      youFirst: idx === 0,
      yourTurn: myTurn,
      endsInMs: Math.max(0, draft.endsAt - Date.now()),
      opponentPick: idx === 1 ? (draft.picks[other.socket.id] || null) : null, // 먼저 고른 캐릭터는 나중에 고르는 사람에게 보임
      options: myTurn ? rankedOptionsFor(draft, e.socket) : [],
    });
  });
}

function rankedSetTurnTimer(draft) {
  if (draft.timer) clearTimeout(draft.timer);
  draft.endsAt = Date.now() + RANKED_PICK_MS;
  draft.timer = setTimeout(() => {
    const d = rankedDrafts[draft.id];
    if (!d || d.finishing) return;
    const e = d.entries[d.turn];
    const opts = rankedOptionsFor(d, e.socket);
    if (!opts.length) { rankedCancelDraftFor(e.socket.id); return; }
    rankedApplyPick(d, e, opts[Math.floor(Math.random() * opts.length)]); // 시간 초과: 무작위 자동 선택
  }, RANKED_PICK_MS + 500);
}

function rankedApplyPick(draft, entry, characterId) {
  draft.picks[entry.socket.id] = characterId;
  if (draft.turn === 0) {
    draft.turn = 1;
    rankedSetTurnTimer(draft);
    emitRankedDraft(draft);
  } else {
    finishRankedDraft(draft);
  }
}

// 둘 다 골랐으면 서버 저장소에서 레벨/스킨/하이퍼/기어를 읽어 일반 1:1 매치로 시작한다
async function finishRankedDraft(draft) {
  if (draft.finishing) return;
  draft.finishing = true;
  if (draft.timer) { clearTimeout(draft.timer); draft.timer = null; }
  const entries = [];
  for (const e of draft.entries) {
    const characterId = draft.picks[e.socket.id];
    let trophies = 0, level = 1, skin = null, hyper = false, gear = null;
    try {
      const u = await db.findUser(e.userKey);
      trophies = (u && u.trophies && u.trophies[characterId]) || 0;
      level = levelOf(u, characterId);
      skin = equippedSkinOf(u, characterId);
      hyper = hasHyper(u, characterId);
      gear = gearBonusOf(u, characterId);
    } catch (err) {
      console.error('경쟁전 캐릭터 정보 조회 실패', e.userKey, err);
    }
    entries.push({ socket: e.socket, name: e.name, characterId, userKey: e.userKey, trophies, level, skin, hyper, gear });
  }
  delete rankedDrafts[draft.id];
  draft.entries.forEach((e) => { if (socketToDraft[e.socket.id] === draft.id) delete socketToDraft[e.socket.id]; });
  if (entries.some((e) => !e.socket.connected || socketToMatch[e.socket.id])) { // 조회하는 사이에 누가 나간 경우: 점수 변화 없이 취소
    entries.forEach((e) => { if (e.socket.connected) e.socket.emit('rankedCancelled', { message: '상대가 나가서 경쟁전이 취소됐어요. 점수는 변하지 않아요.' }); });
    return;
  }
  startMatch('1v1', entries, { ranked: true });
}

// 캐릭터 선택 중에 누가 나가면 점수 변화 없이 취소하고, 남은 사람에게 알린다
function rankedCancelDraftFor(socketId) {
  const id = socketToDraft[socketId];
  const draft = id && rankedDrafts[id];
  if (!draft) { delete socketToDraft[socketId]; return; }
  if (draft.finishing) return; // 마무리 중이면 finishRankedDraft 가 연결 상태를 확인해서 처리
  if (draft.timer) { clearTimeout(draft.timer); draft.timer = null; }
  delete rankedDrafts[id];
  draft.entries.forEach((e) => {
    delete socketToDraft[e.socket.id];
    if (e.socket.id !== socketId && e.socket.connected) e.socket.emit('rankedCancelled', { message: '상대가 나가서 경쟁전이 취소됐어요. 점수는 변하지 않아요.' });
  });
}

// ===== 사람과 하는 2:2: 매칭 -> 벤 -> 픽 -> (게임 종류/맵 투표) -> 시작 =====
// 예전에는 캐릭터를 먼저 고르고 대기열에 들어갔지만, 이제는 4명이 매칭된 뒤에 캐릭터를 정한다.
//  0) 매칭되자마자 게임 종류(녹아우/문지기/쨍그랩)와 맵을 무작위로 정해서 모두에게 알려 준다 (투표 없음). 벤/픽은 이 모드와 맵을 보면서 한다.
//  1) 벤 단계: 4명이 동시에 각자 캐릭터 1개씩 벤(선택 금지)한다. 벤된 캐릭터는 아무도 고를 수 없다. (시간이 지나면 벤 없이 넘어감)
//     같은 캐릭터를 두 사람이 벤할 수 없다: 먼저 벤한 사람이 확정되고, 벤 목록은 바로 모두에게 공개되어 이미 벤된 캐릭터는 고를 수 없다.
//  2) 픽 단계: 한 팀(무작위)의 1명(무작위)이 먼저 고르고 -> 상대 팀 2명(무작위 순서) -> 마지막으로 처음 고른 팀의 남은 팀원이 고른다. 이미 뽑힌 캐릭터는 고를 수 없다.
//  3) 다 고르면 미리 정해진 모드/맵으로 startMatch 가 바로 시작한다 (투표 단계 없음).
// 총 트로피(그 사람이 가진 모든 캐릭터의 트로피 합)는 이제 순서에는 쓰지 않고 화면 표시용으로만 보여준다.
const DUO_BAN_MS = 15000;   // 벤 시간 (모두 벤하면 바로 끝남)
const DUO_PICK_MS = 20000;  // 한 사람당 캐릭터 선택 시간 (시간이 지나면 무작위로 자동 선택)
// 2:2 참가 조건: 캐릭터를 8개 이상 보유. (벤 4개 + 상대가 고른 캐릭터 3개를 빼도 항상 고를 캐릭터가 1개 이상 남도록)
const DUO_REQ_CHARACTERS = 8;
function duoEligibility(u) {
  const have = u ? effectiveUnlocked(u).length : 0;
  return { ok: have >= DUO_REQ_CHARACTERS, have, need: DUO_REQ_CHARACTERS };
}
const duoDrafts = {};       // draftId -> 벤/픽 진행 상태
const socketToDuoDraft = {}; // socketId -> draftId
let duoDraftCounter = 0;

function totalTrophiesOf(u) {
  const t = (u && u.trophies) || {};
  return Object.keys(t).reduce((sum, id) => sum + (Number(t[id]) || 0), 0);
}

// 큐에서 4명이 모이면 호출: 앞의 2명은 A팀, 뒤의 2명은 B팀 (기존 매칭과 같은 팀 배정)
function startDuoDraft(entries) {
  const teamA = entries.slice(0, 2);
  const teamB = entries.slice(2, 4);
  const sumOf = (t) => t.reduce((sum, e) => sum + (e.totalTrophies || 0), 0);
  const totals = { A: sumOf(teamA), B: sumOf(teamB) }; // 화면 표시용 (순서에는 쓰지 않음)
  // 캐릭터를 고르는 순서: 먼저 고르는 팀(무작위)의 1번 -> 상대 팀 2명 -> 먼저 고른 팀의 나머지 1명. 누가 몇 번째인지는 모두 무작위 (총 트로피와 상관없음)
  const shuffled = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const firstIsA = Math.random() < 0.5;
  const first = shuffled(firstIsA ? teamA : teamB);
  const second = shuffled(firstIsA ? teamB : teamA);
  const pickOrder = [first[0], second[0], second[1], first[1]];
  duoDraftCounter += 1;
  const modeIds = Object.keys(GAME_MODES);
  const mapLayout = pickRandomMapLayout();
  const draft = {
    id: `duo_${duoDraftCounter}`,
    entries, teamA, teamB, totals,
    gameMode: modeIds[Math.floor(Math.random() * modeIds.length)], // 이번 매치의 게임 종류 (무작위, 벤/픽 전에 미리 정해짐)
    mapId: mapLayout.id,                                            // 이번 매치의 맵 (무작위)
    pickOrder,     // 캐릭터를 고르는 순서: 한 팀 1명 -> 상대 팀 2명 -> 처음 팀의 남은 1명 (팀/사람은 무작위)
    phase: 'ban',
    bans: {},      // socketId -> 벤한 캐릭터 id ('' 이면 벤하지 않음). 키가 없으면 아직 안 정함
    banned: [],    // 벤 단계가 끝난 뒤 확정된 벤 목록
    picks: {},     // socketId -> 고른 캐릭터 id
    turn: 0,
    endsAt: 0, timer: null, finishing: false,
  };
  duoDrafts[draft.id] = draft;
  entries.forEach((e) => { socketToDuoDraft[e.socket.id] = draft.id; });
  duoSetTimer(draft, DUO_BAN_MS);
  emitDuoDraft(draft);
}

// 지금까지 벤된 캐릭터 목록 (벤 단계 중에는 실시간으로 늘어남. 같은 캐릭터를 두 사람이 벤할 수 없으므로 중복 없음)
function duoCurrentBans(draft) {
  return [...new Set(Object.values(draft.bans).filter((id) => id && CHARACTERS[id]))];
}

// 이 사람이 고를 수 있는 캐릭터: 잠금해제했고, 벤되지 않았고, 아직 아무도 고르지 않은 캐릭터. 하나도 없으면 조건을 차례로 완화(멈춤 방지)
function duoOptionsFor(draft, socket) {
  const all = [...socket.data.unlocked].filter((id) => CHARACTERS[id]);
  const banned = new Set(draft.banned);
  const taken = new Set(Object.values(draft.picks));
  let opts = all.filter((id) => !banned.has(id) && !taken.has(id));
  if (!opts.length) opts = all.filter((id) => !taken.has(id));
  if (!opts.length) opts = all;
  return opts;
}

function emitDuoDraft(draft) {
  const curEntry = draft.phase === 'pick' ? draft.pickOrder[draft.turn] : null;
  const teamOf = (e) => (draft.teamA.includes(e) ? 'A' : 'B');
  draft.entries.forEach((me) => {
    if (!me.socket.connected) return;
    const myTeam = teamOf(me);
    const sideOf = (e) => (e === me ? 'me' : (teamOf(e) === myTeam ? 'ally' : 'enemy'));
    const myBan = draft.bans[me.socket.id];
    const yourTurn = draft.phase === 'ban' ? myBan === undefined : curEntry === me;
    const mapLayout = duelMapOf(MAP_LAYOUTS.find((m) => m.id === draft.mapId) || MAP_LAYOUTS[0]); // 2:2 는 세로로 늘린 맵
    me.socket.emit('duoDraft', {
      draftId: draft.id,
      gameMode: { id: draft.gameMode, name: GAME_MODES[draft.gameMode].name, desc: GAME_MODES[draft.gameMode].desc }, // 미리 정해진 게임 종류
      map: { id: mapLayout.id, name: mapLayout.name, walls: mapLayout.walls, bushes: mapLayout.bushes }, // 미리 정해진 맵 (화면에 미리보기를 그림)
      arena: { width: DEFAULT_ARENA_W, height: DUEL_ARENA_H },
      phase: draft.phase,                         // 'ban' | 'pick'
      endsInMs: Math.max(0, draft.endsAt - Date.now()),
      players: draft.pickOrder.map((e, idx) => ({
        name: e.name,
        side: sideOf(e),                          // 'me' | 'ally' | 'enemy'
        total: e.totalTrophies || 0,              // 그 사람의 총 트로피
        order: idx + 1,                           // 캐릭터를 고르는 순서 (1~4)
        characterId: draft.picks[e.socket.id] || null,
        current: !!curEntry && curEntry === e,
        banned: draft.bans[e.socket.id] !== undefined, // 벤 단계에서 벤을 끝냈는지 (무엇을 벤했는지는 단계가 끝날 때까지 비공개)
      })),
      teamTotals: { mine: draft.totals[myTeam], enemy: draft.totals[myTeam === 'A' ? 'B' : 'A'] },
      firstSide: sideOf(draft.pickOrder[0]) === 'enemy' ? 'enemy' : 'mine', // 먼저 고르는 팀
      bans: draft.phase === 'pick' ? draft.banned : duoCurrentBans(draft), // 벤 단계에서도 실시간으로 공개 (이미 벤된 캐릭터는 다른 사람이 벤할 수 없으므로)
      myBan: myBan === undefined ? null : (myBan || ''), // null = 아직 안 함, '' = 벤하지 않음
      yourTurn,
      options: draft.phase === 'ban' ? (myBan === undefined ? Object.keys(CHARACTERS).filter((id) => !duoCurrentBans(draft).includes(id)) : []) : (curEntry === me ? duoOptionsFor(draft, me.socket) : []),
    });
  });
}

function duoSetTimer(draft, ms) {
  if (draft.timer) clearTimeout(draft.timer);
  draft.endsAt = Date.now() + ms;
  draft.timer = setTimeout(() => {
    const d = duoDrafts[draft.id];
    if (!d || d.finishing) return;
    if (d.phase === 'ban') { duoFinishBans(d); return; } // 시간 초과: 아직 안 한 사람은 벤 없이 넘어감
    const e = d.pickOrder[d.turn];
    const opts = duoOptionsFor(d, e.socket);
    if (!opts.length) { duoCancelDraftFor(e.socket.id); return; }
    duoApplyPick(d, e, opts[Math.floor(Math.random() * opts.length)]); // 시간 초과: 무작위 자동 선택
  }, ms + 500);
}

function duoApplyBan(draft, entry, characterId) {
  if (draft.bans[entry.socket.id] !== undefined) return true; // 한 번만 벤할 수 있음 (이미 한 사람의 재요청은 무시)
  if (characterId && duoCurrentBans(draft).includes(characterId)) return false; // 이미 다른 사람이 벤한 캐릭터: 먼저 벤한 사람이 우선, 이 요청은 거절
  draft.bans[entry.socket.id] = characterId || '';
  if (draft.entries.every((e) => draft.bans[e.socket.id] !== undefined)) duoFinishBans(draft);
  else emitDuoDraft(draft); // 누가 벤을 끝냈는지, 어떤 캐릭터가 벤됐는지 모두에게 바로 표시
  return true;
}

function duoFinishBans(draft) {
  if (draft.phase !== 'ban') return;
  draft.banned = [...new Set(draft.entries.map((e) => draft.bans[e.socket.id]).filter((id) => id && CHARACTERS[id]))];
  draft.phase = 'pick';
  draft.turn = 0;
  duoSetTimer(draft, DUO_PICK_MS);
  emitDuoDraft(draft);
}

function duoApplyPick(draft, entry, characterId) {
  draft.picks[entry.socket.id] = characterId;
  draft.turn += 1;
  if (draft.turn >= draft.pickOrder.length) { finishDuoDraft(draft); return; }
  duoSetTimer(draft, DUO_PICK_MS);
  emitDuoDraft(draft);
}

// 4명이 모두 골랐으면 서버 저장소에서 레벨/스킨/하이퍼/기어/트로피를 읽어 일반 2:2 매치로 시작 (이후 게임 종류/맵 투표는 startMatch 가 연다)
async function finishDuoDraft(draft) {
  if (draft.finishing) return;
  draft.finishing = true;
  if (draft.timer) { clearTimeout(draft.timer); draft.timer = null; }
  const ordered = [...draft.teamA, ...draft.teamB]; // startMatch 는 앞의 2명을 A팀, 뒤의 2명을 B팀으로 배정
  const finalEntries = [];
  for (const e of ordered) {
    const characterId = draft.picks[e.socket.id];
    let trophies = 0, level = 1, skin = null, hyper = false, gear = null;
    try {
      const u = await db.findUser(e.userKey);
      trophies = (u && u.trophies && u.trophies[characterId]) || 0;
      level = levelOf(u, characterId);
      skin = equippedSkinOf(u, characterId);
      hyper = hasHyper(u, characterId);
      gear = gearBonusOf(u, characterId);
    } catch (err) {
      console.error('2:2 캐릭터 정보 조회 실패', e.userKey, err);
    }
    finalEntries.push({ socket: e.socket, name: e.name, characterId, userKey: e.userKey, trophies, level, skin, hyper, gear });
  }
  delete duoDrafts[draft.id];
  draft.entries.forEach((e) => { if (socketToDuoDraft[e.socket.id] === draft.id) delete socketToDuoDraft[e.socket.id]; });
  if (finalEntries.some((e) => !e.socket.connected || socketToMatch[e.socket.id])) { // 조회하는 사이에 누가 나간 경우: 기록 없이 취소
    finalEntries.forEach((e) => { if (e.socket.connected) e.socket.emit('duoDraftCancelled', { message: '누군가 나가서 2:2 매칭이 취소됐어요. 다시 매칭을 시작해 주세요.' }); });
    return;
  }
  startMatch('2v2', finalEntries, { presetMode: draft.gameMode, presetMapId: draft.mapId }); // 모드/맵은 벤/픽 전에 이미 정해졌으므로 투표 없이 바로 시작
}

// 벤/픽 중에 누가 나가면 (기록 없이) 취소하고 남은 사람에게 알린다
function duoCancelDraftFor(socketId) {
  const id = socketToDuoDraft[socketId];
  const draft = id && duoDrafts[id];
  if (!draft) { delete socketToDuoDraft[socketId]; return; }
  if (draft.finishing) return; // 마무리 중이면 finishDuoDraft 가 연결 상태를 확인해서 처리
  if (draft.timer) { clearTimeout(draft.timer); draft.timer = null; }
  delete duoDrafts[id];
  draft.entries.forEach((e) => {
    delete socketToDuoDraft[e.socket.id];
    if (e.socket.id !== socketId && e.socket.connected) e.socket.emit('duoDraftCancelled', { message: '누군가 나가서 2:2 매칭이 취소됐어요. 다시 매칭을 시작해 주세요.' });
  });
}

// 경쟁전 점수 정산: 정상 종료는 이긴 사람 +50~100 / 진 사람 -25~50. 중도 이탈로 끝나면 나간 사람은 패배로 감점, 남은 사람은 승리로 점수를 얻는다.
async function settleRankedMatch(match, winnerTeam, reason, leaverId) {
  const normalEnd = reason === 'scoreLimit' || reason === 'gateDestroyed' || reason === 'gemsCollected' || reason === 'zoneFilled' || reason === 'goalsReached' || reason === 'roundsWon';
  for (const pid in match.players) {
    const key = match.accounts[pid];
    if (!key) continue;
    const p = match.players[pid];
    const won = p.team === winnerTeam;
    const lost = !won && (normalEnd || pid === leaverId);
    if (!won && !lost) continue;
    const delta = won ? randIntRange(RANKED_WIN_MIN, RANKED_WIN_MAX) : -randIntRange(RANKED_LOSS_MIN, RANKED_LOSS_MAX);
    try {
      const r = await db.addRankedScore(key, delta);
      if (!r) continue;
      const s = io.sockets.sockets.get(pid);
      if (!s) continue; // 나간 사람에게는 보낼 곳이 없음 (점수는 이미 저장됨)
      const tBefore = rankedTierIndex(r.before), tAfter = rankedTierIndex(r.after);
      const t = RANKED_TIERS[tAfter];
      s.emit('rankedResult', { won, delta: r.after - r.before, score: r.after, tierId: t.id, tierName: t.name, icon: t.icon, tierChange: tAfter - tBefore });
    } catch (e) {
      console.error('경쟁전 점수 저장 실패', key, e);
    }
  }
}

// matches: { [matchId]: matchState } - 진행 중인 매치들. 매치끼리는 서로 상태를 절대 공유하지 않음
const matches = {};
let matchIdCounter = 0;
// socketToMatch: { [socketId]: matchId } - 이 소켓이 현재 어느 매치에 속해 있는지
const socketToMatch = {};

let bulletIdCounter = 0;
let effectIdCounter = 0;
let waterPoolIdCounter = 0;
let turretIdCounter = 0;
let bombIdCounter = 0;
let chickenIdCounter = 0;

function randomSpawnPoint(walls) {
  // 벽과 겹치지 않는 위치를 찾을 때까지 여러 번 무작위로 시도 (여유 반지름을 둬서 벽에 바짝 붙어 끼는 것도 방지)
  for (let i = 0; i < 40; i++) {
    const x = PLAYER_RADIUS + 10 + Math.random() * (ARENA_WIDTH - (PLAYER_RADIUS + 10) * 2);
    const y = PLAYER_RADIUS + 10 + Math.random() * (ARENA_HEIGHT - (PLAYER_RADIUS + 10) * 2);
    if (!collidesWithWalls(walls, x, y, PLAYER_RADIUS + 10)) return { x, y };
  }
  // 40번을 시도해도 못 찾은 극히 드문 경우를 대비해, 모든 맵에서 벽이 없도록 설계된
  // 네 귀퉁이 및 중앙을 순서대로 확인해서 실제로 비어있는 지점을 반환 (벽에 끼는 버그 방지용 안전장치)
  const fallbackCandidates = [
    { x: 60, y: 60 },
    { x: ARENA_WIDTH - 60, y: 60 },
    { x: 60, y: ARENA_HEIGHT - 60 },
    { x: ARENA_WIDTH - 60, y: ARENA_HEIGHT - 60 },
    { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2 },
  ];
  for (const c of fallbackCandidates) {
    if (!collidesWithWalls(walls, c.x, c.y, PLAYER_RADIUS)) return c;
  }
  return fallbackCandidates[0];
}

// 팀별 고정 스폰 위치: A팀은 맵 위쪽, B팀은 맵 아래쪽. 같은 팀원은 가로로 나란히 서고(slot 순서), 벽에 겹치면 가까운 빈 곳으로 비킨다.
// 리스폰할 때도 같은 위치(자기 팀 쪽)에서 다시 나타난다.
function teamSpawnPoint(walls, team, slot, teamSize) {
  const baseY = team === 'A' ? 55 : ARENA_HEIGHT - 55;
  const dirY = team === 'A' ? 1 : -1; // 맵 안쪽 방향
  const baseX = (ARENA_WIDTH * ((slot || 0) + 1)) / ((teamSize || 1) + 1);
  for (let dy = 0; dy <= 120; dy += 12) {
    for (const dx of [0, 14, -14, 28, -28, 42, -42]) {
      const x = baseX + dx;
      const y = baseY + dirY * dy;
      if (x < PLAYER_RADIUS + 10 || x > ARENA_WIDTH - PLAYER_RADIUS - 10) continue;
      if (!collidesWithWalls(walls, x, y, PLAYER_RADIUS + 10)) return { x, y };
    }
  }
  return randomSpawnPoint(walls); // 극히 드문 경우의 안전장치
}

// 문지기 모드의 문: 터렛과 같은 방식의 '맞을 수 있는 구조물'이라서 총알/근접/폭발/궁극기 등 기존 모든 공격이 그대로 통한다.
// 쏘지는 않고(isGate), 체력이 0이 되면 그 팀이 패배한다 (updateMatch 뒤의 checkGates 가 판정).
function createGates(match) {
  match.gates = {};
  for (const team of ['A', 'B']) {
    const baseY = team === 'A' ? 125 : ARENA_HEIGHT - 125; // 자기 팀 스폰 근처 (맵 중앙 라인)
    const dirY = team === 'A' ? 1 : -1;
    let pos = { x: ARENA_WIDTH / 2, y: baseY };
    outer:
    for (let dy = 0; dy <= 110; dy += 10) {
      for (const dx of [0, 24, -24, 48, -48, 72, -72]) {
        const x = ARENA_WIDTH / 2 + dx;
        const y = baseY + dirY * dy;
        if (!collidesWithWalls(match.walls, x, y, GATE_RADIUS + 8)) { pos = { x, y }; break outer; }
      }
    }
    turretIdCounter += 1;
    const gate = {
      id: turretIdCounter,
      ownerId: null,
      team,
      x: pos.x,
      y: pos.y,
      hp: GATE_HP,
      maxHp: GATE_HP,
      radius: GATE_RADIUS,
      isGate: true,
      range: 0,
      fireInterval: 9999,
      fireCooldown: 9999,
      damage: 0,
      bulletSpeed: 0,
      bulletRadius: 0,
      bulletLifetime: 0,
      visual: 'gate',
    };
    match.turrets.push(gate);
    match.gates[team] = gate;
  }
}

// AI 연습 대결에서 문 파괴/보석 승리로 끝났을 때 matchOver 에 담을 보상 정보 (사람이 이겼을 때만 난이도별 코인/트로피)
function aiOverExtras(match, winnerTeam) {
  if (!match.ai) return { coinReward: MODES[match.mode].coinReward || 0, ai: false };
  const diff = aiDifficultyOf(match.aiDifficulty);
  const humanWon = Object.values(match.players).some((pl) => !pl.isBot && pl.team === winnerTeam);
  return { coinReward: humanWon ? diff.coinReward : 0, ai: true, aiDifficultyName: diff.name, aiTrophyReward: humanWon ? diff.trophyReward : 0 };
}

// 스타파워(지기 '문 수호자'): 지기가 자기 팀 문과 가까이 있는 동안 그 문이 받는 피해를 줄인다.
// 문에 피해를 주는 곳(총알/근접/폭발/궁극기 등)이 많아서, 한 틱 동안 문 체력이 줄어든 양을 보고 그중 일부를 되돌려 주는 방식으로 모든 공격에 똑같이 적용한다.
// 여러 명의 보호가 겹쳐도 가장 큰 감소 하나만 적용 (겹쳐서 더 줄어들지 않음)
function applyGateGuard(match) {
  if (match.gameMode !== 'gatekeeper' || !match.gates) return;
  if (!match.gateGuardHp) match.gateGuardHp = {};
  for (const team of ['A', 'B']) {
    const g = match.gates[team];
    if (!g) continue;
    const prev = match.gateGuardHp[team];
    if (prev == null) { match.gateGuardHp[team] = g.hp; continue; }
    const lost = prev - g.hp; // 지난 틱 이후 문이 잃은 체력
    if (lost > 0) {
      let mult = 1;
      for (const pid in match.players) {
        const p = match.players[pid];
        if (!p.alive || p.team !== team || !(p.gateGuardMult < 1)) continue;
        if (Math.hypot(p.x - g.x, p.y - g.y) <= (p.gateGuardRadius || 100)) mult = Math.min(mult, p.gateGuardMult);
      }
      if (mult < 1) {
        g.hp = Math.min(g.maxHp, g.hp + lost * (1 - mult));
        if (g.hp > 0 && !match.turrets.includes(g)) match.turrets.push(g); // 치명타로 체력이 0 아래로 내려가 목록에서 빠졌더라도, 감소 덕분에 살아남았으면 다시 넣음
      }
    }
    match.gateGuardHp[team] = g.hp;
  }
}

// 문이 부서졌는지 확인해서, 부서졌다면 상대 팀 승리로 매치를 끝낸다
function checkGates(match) {
  if (match.over || match.gameMode !== 'gatekeeper' || !match.gates) return;
  const aDown = match.gates.A.hp <= 0;
  const bDown = match.gates.B.hp <= 0;
  if (!aDown && !bDown) return;
  const brokenTeam = aDown && bDown ? (Math.random() < 0.5 ? 'A' : 'B') : (aDown ? 'A' : 'B');
  const winnerTeam = brokenTeam === 'A' ? 'B' : 'A';
  match.over = true;
  io.to(match.id).emit('matchOver', { stats: matchStats(match),
    reason: 'gateDestroyed',
    winnerTeam,
    brokenTeam,
    teamScore: match.teamScore,
    ...aiOverExtras(match, winnerTeam),
  });
  settleMatch(match, winnerTeam, 'gateDestroyed');
  setTimeout(() => endMatch(match.id), MATCH_CLEANUP_DELAY_MS);
}

// ===== 쨍그랩 모드 =====
// 맵 한가운데 구멍에서 5초마다 보라색 보석이 튀어나온다. 살아있는 플레이어가 닿으면 획득(머리 위에 보유 수 표시),
// 죽으면 가진 보석을 모두 그 자리 근처에 떨군다. 팀원이 가진 보석을 합쳐서 GEM_WIN_COUNT개 이상이 된 뒤 GEM_HOLD_MS 동안 유지하면 그 팀이 승리한다.
function gemHole() {
  return { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2, r: GEM_HOLE_RADIUS };
}

// 구멍 자리에 있는 벽(중앙 기둥 등)은 치운다. 원본 맵(MAP_LAYOUTS)은 건드리지 않고 새 배열을 돌려줌
function carveGemHole(walls) {
  const h = gemHole();
  return walls.filter((w) => !circleIntersectsRect(h.x, h.y, h.r + 14, w));
}

// (cx, cy) 주변 minD~maxD 거리에서 벽과 겹치지 않는 보석 착지 위치를 찾는다 (못 찾으면 null)
function pickGemLanding(match, cx, cy, minD, maxD) {
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = minD + Math.random() * (maxD - minD);
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    const m = GEM_RADIUS + 4;
    if (x < m || x > ARENA_WIDTH - m || y < m || y > ARENA_HEIGHT - m) continue;
    if (collidesWithWalls(match.walls, x, y, GEM_RADIUS + 2)) continue;
    return { x, y };
  }
  return null;
}

function addGem(match, fromX, fromY, land) {
  gemIdCounter += 1;
  match.gems.push({
    id: gemIdCounter,
    x: Math.round(land.x), y: Math.round(land.y),     // 착지 위치
    fx: Math.round(fromX), fy: Math.round(fromY),     // 튀어나오기 시작한 위치 (클라이언트가 이 사이를 포물선으로 그림)
    pickableAt: Date.now() + GEM_LAND_MS,
  });
  match.gemsDirty = true;
}

// 죽은 플레이어가 가진 보석을 전부 주변에 떨군다
function dropGems(match, p) {
  const n = p.gems || 0;
  if (!n || !match.gems) return;
  p.gems = 0;
  for (let i = 0; i < n; i++) {
    const land = pickGemLanding(match, p.x, p.y, 15, 85) || { x: p.x, y: p.y };
    addGem(match, p.x, p.y, land);
  }
}

function gemTeamTotals(match) {
  const t = { A: 0, B: 0 };
  for (const pid in match.players) {
    const p = match.players[pid];
    t[p.team] += p.gems || 0;
  }
  return t;
}

function endGemMatch(match, winnerTeam) {
  match.over = true;
  io.to(match.id).emit('matchOver', { stats: matchStats(match),
    reason: 'gemsCollected',
    winnerTeam,
    teamScore: match.teamScore,
    gemTotals: gemTeamTotals(match),
    ...aiOverExtras(match, winnerTeam),
  });
  settleMatch(match, winnerTeam, 'gemsCollected');
  setTimeout(() => endMatch(match.id), MATCH_CLEANUP_DELAY_MS);
}

// 매 틱: 보석 생성 + 획득 + 승리 판정 (쨍그랩 모드가 아니면 아무것도 안 함)
function updateGemGrab(match, now) {
  if (match.over || match.gameMode !== 'gemgrab' || !match.gems) return;
  if (now < match.startsAt) return; // 대결/투표 화면 동안은 보석이 안 나옴

  // 5초마다 구멍에서 보석 1개
  if (now >= match.gemNextAt) {
    match.gemNextAt += GEM_SPAWN_MS;
    if (match.gemNextAt <= now) match.gemNextAt = now + GEM_SPAWN_MS;
    if (match.gems.length < GEM_MAX_ON_GROUND) {
      const h = gemHole();
      const land = pickGemLanding(match, h.x, h.y, 40, 115) || { x: h.x, y: h.y + 20 };
      addGem(match, h.x, h.y, land);
    }
  }

  // 획득: 살아있고 공중(점프)에 있지 않은 플레이어가 보석에 닿으면 가져감
  for (const pid in match.players) {
    const p = match.players[pid];
    if (!p.alive || p.leaping || p.airborneTimeLeft > 0) continue;
    for (let i = match.gems.length - 1; i >= 0; i--) {
      const g = match.gems[i];
      if (now < g.pickableAt) continue;
      if (Math.hypot(g.x - p.x, g.y - p.y) > PLAYER_RADIUS + GEM_RADIUS + GEM_PICKUP_EXTRA) continue;
      match.gems.splice(i, 1);
      // 당황의 AI 짝꿍이 먹은 보석은 소환한 주인(플레이어)에게 들어감 (주인이 죽어서 없으면 짝꿍이 가짐)
      let gemOwner = p;
      if (p.isCompanion && p.ownerId) {
        const summoner = match.players[p.ownerId];
        if (summoner && summoner.alive) gemOwner = summoner;
      }
      gemOwner.gems = (gemOwner.gems || 0) + 1;
      match.gemsDirty = true;
    }
  }

  // 승리 판정: 팀 보석이 GEM_WIN_COUNT개 이상인 동안 타이머가 흐르고, 개수가 모자라지면(죽어서 떨굼 등) 타이머가 초기화된다.
  // 두 팀이 동시에 조건을 채웠다면 먼저 시작한 팀이 유리하고, GEM_HOLD_MS 를 먼저 채우는 팀이 승리한다.
  const totals = gemTeamTotals(match);
  if (!match.gemHoldStart) match.gemHoldStart = { A: null, B: null };
  for (const team of ['A', 'B']) {
    if (totals[team] >= GEM_WIN_COUNT) {
      if (match.gemHoldStart[team] == null) match.gemHoldStart[team] = now;
    } else {
      match.gemHoldStart[team] = null;
    }
  }
  const ready = ['A', 'B'].filter((t) => match.gemHoldStart[t] != null && now - match.gemHoldStart[t] >= GEM_HOLD_MS);
  if (ready.length) {
    ready.sort((a, b) => (match.gemHoldStart[a] - match.gemHoldStart[b]) || (totals[b] - totals[a]));
    endGemMatch(match, ready[0]);
  }
}

// 클라이언트에 보여줄 유지 타이머: 팀별 남은 시간(ms). 아직 조건을 못 채웠으면 null
function gemHoldView(match, now) {
  if (match.gameMode !== 'gemgrab' || !match.gemHoldStart) return undefined;
  const out = { A: null, B: null };
  for (const team of ['A', 'B']) {
    const st = match.gemHoldStart[team];
    out[team] = st == null ? null : Math.max(0, GEM_HOLD_MS - (now - st));
  }
  return out;
}

// 보석 목록이 바뀐 틱에만 방 전체에 보낸다 (매 틱 state 에 싣지 않아서 트래픽을 아낌)
function flushGems(match) {
  if (!match.gems || !match.gemsDirty) return;
  match.gemsDirty = false;
  io.to(match.id).emit('gems', {
    list: match.gems.map((g) => [g.id, g.x, g.y, g.fx, g.fy]),
    nextInMs: Math.max(0, match.gemNextAt - Date.now()),
  });
}

// ===== 자리지기 모드 =====
// 맵 한가운데 지름 225px 원을 '밟고' 있으면 게이지가 0.5초에 0.8%씩 찬다. 원을 먼저 밟은 팀이 자리를 차지하고, 그 팀만 게이지를 올릴 수 있다.
// 자리를 빼앗으려면 원 안에 '상대 팀만' 있어야 한다 (우리 팀이 한 명이라도 살아서 원 안에 있으면 자리를 지킴). 먼저 100%가 된 팀이 승리.
function zoneCircle() {
  return { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2, r: ZONE_RADIUS };
}

// 원 자리에 있는 벽은 치운다. 원본 맵(MAP_LAYOUTS)은 건드리지 않고 새 배열을 돌려줌
function carveZone(walls) {
  const z = zoneCircle();
  return walls.filter((w) => !circleIntersectsRect(z.x, z.y, z.r + 14, w));
}

// ===== 슈퍼축구 (1:1, 2:2 전용) =====
const SOCCER_WIN_GOALS = 2;          // 먼저 이 점수를 내면 승리
const SOCCER_GOAL_W = 200;           // 골대 가로 길이
const SOCCER_GOAL_DEPTH = 36;        // 맵 끝에서 이 깊이 안으로 공이 들어가면 골
const SOCCER_BALL_R = 13;
const SOCCER_KICK_SPEED = 519;       // 찬 공의 처음 속도 (px/초) - 620에서 낮춰 날아가는 거리 30% 감소
const SOCCER_FRICTION = 520;         // 공이 느려지는 정도 (px/초^2) -> 약 260px 굴러감
const SOCCER_HOLDER_SPEED = 0.9;     // 공을 가진 사람의 이동속도 배율
const SOCCER_REPICK_MS = 400;        // 찬 사람이 다시 잡을 수 있게 되기까지
const SOCCER_GOAL_PAUSE_MS = 3000;   // 골이 들어간 뒤 다시 시작하기까지
// 골대 앞 구역 (벽을 치우고 리스폰 앞 벽도 세우지 않음)
function soccerGoalZones() {
  const x1 = ARENA_WIDTH / 2 - SOCCER_GOAL_W / 2 - 30, x2 = ARENA_WIDTH / 2 + SOCCER_GOAL_W / 2 + 30;
  return [{ x1, x2, y1: 0, y2: 130 }, { x1, x2, y1: ARENA_HEIGHT - 130, y2: ARENA_HEIGHT }];
}
function carveSoccer(walls) {
  const zones = soccerGoalZones();
  return walls.filter((w) => !circleIntersectsRect(ARENA_WIDTH / 2, ARENA_HEIGHT / 2, 80, w)
    && !zones.some((z) => w.x < z.x2 && w.x + w.width > z.x1 && w.y < z.y2 && w.y + w.height > z.y1));
}
function newSoccerBall() {
  return { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2, vx: 0, vy: 0, holder: null, noPickupId: null, noPickupUntil: 0 };
}
const holdsBall = (match, p) => !!(match.soccer && p && match.soccer.ball.holder === p.id);
function kickBall(match, p) {
  const now = Date.now();
  if (p.ammo <= 0 || now - p.lastShotAt < FIRE_COOLDOWN_MS) return;
  p.ammo -= 1;
  p.lastShotAt = now;
  const b = match.soccer.ball;
  b.holder = null;
  b.vx = Math.cos(p.angle) * SOCCER_KICK_SPEED;
  b.vy = Math.sin(p.angle) * SOCCER_KICK_SPEED;
  b.noPickupId = p.id;
  b.noPickupUntil = now + SOCCER_REPICK_MS;
}
function updateSoccer(match, now, dt) {
  if (match.over || match.gameMode !== 'soccer' || !match.soccer || now < match.startsAt) return;
  const b = match.soccer.ball;
  const walls = match.walls.filter((w) => !w.isWater);
  const blocked = (x, y) => walls.some((w) => circleIntersectsRect(x, y, SOCCER_BALL_R, w));
  const holder = b.holder ? match.players[b.holder] : null;
  if (b.holder && (!holder || !holder.alive)) { b.holder = null; b.vx = 0; b.vy = 0; } // 죽거나 나가면 공은 그 자리에 남음
  if (b.holder) {
    // 몸 앞에 공을 둠. 앞이 벽이면 몸 위치에 둠 (벽 너머로 차는 것을 막음)
    const hx = holder.x + Math.cos(holder.angle) * (PLAYER_RADIUS + 6);
    const hy = holder.y + Math.sin(holder.angle) * (PLAYER_RADIUS + 6);
    const front = !blocked(hx, hy);
    b.x = Math.max(SOCCER_BALL_R, Math.min(ARENA_WIDTH - SOCCER_BALL_R, front ? hx : holder.x));
    b.y = Math.max(SOCCER_BALL_R, Math.min(ARENA_HEIGHT - SOCCER_BALL_R, front ? hy : holder.y));
  } else {
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 0) {
      const steps = Math.max(1, Math.ceil((speed * dt) / 8));
      for (let i = 0; i < steps; i += 1) { // 벽/맵 끝에 부딪히면 튕김 (가로, 세로 따로 판정)
        const nx = b.x + (b.vx * dt) / steps;
        if (nx < SOCCER_BALL_R || nx > ARENA_WIDTH - SOCCER_BALL_R || blocked(nx, b.y)) b.vx = -b.vx; else b.x = nx;
        const ny = b.y + (b.vy * dt) / steps;
        if (ny < SOCCER_BALL_R || ny > ARENA_HEIGHT - SOCCER_BALL_R || blocked(b.x, ny)) b.vy = -b.vy; else b.y = ny;
      }
      const slow = Math.max(0, speed - SOCCER_FRICTION * dt) / speed;
      b.vx *= slow; b.vy *= slow;
    }
    let best = null, bestD = PLAYER_RADIUS + SOCCER_BALL_R;
    for (const pid in match.players) {
      const p = match.players[pid];
      if (!p.alive || p.isCompanion || p.leaping || p.dashing || p.hop || p.airborneTimeLeft > 0 || (p.windupUntil && now < p.windupUntil)) continue;
      if (pid === b.noPickupId && now < b.noPickupUntil) continue;
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    if (best) { b.holder = best.id; b.vx = 0; b.vy = 0; best.chargeStartAt = 0; best.chargeRatio = 0; }
  }
  if (Math.abs(b.x - ARENA_WIDTH / 2) < SOCCER_GOAL_W / 2) {
    if (b.y <= SOCCER_GOAL_DEPTH) scoreSoccerGoal(match, 'B');                      // 위쪽 골대는 A팀 것
    else if (b.y >= ARENA_HEIGHT - SOCCER_GOAL_DEPTH) scoreSoccerGoal(match, 'A');  // 아래쪽 골대는 B팀 것
  }
}
function scoreSoccerGoal(match, team) {
  const s = match.soccer;
  s.goals[team] += 1;
  s.ball = newSoccerBall();
  if (s.goals[team] >= SOCCER_WIN_GOALS) {
    match.over = true;
    io.to(match.id).emit('matchOver', { stats: matchStats(match), reason: 'goalsReached', winnerTeam: team, teamScore: match.teamScore, goals: { ...s.goals }, ...aiOverExtras(match, team) });
    settleMatch(match, team, 'goalsReached');
    setTimeout(() => endMatch(match.id), MATCH_CLEANUP_DELAY_MS);
    return;
  }
  // 모두 시작 위치에서 다시 시작
  clearRoundField(match);
  match.blackHoles = [];
  match.startsAt = Date.now() + SOCCER_GOAL_PAUSE_MS;
  for (const pid in match.players) {
    const pl = match.players[pid];
    respawnPlayer(match, pl, SOCCER_GOAL_PAUSE_MS + 800);
    pl.lastServerControlAt = Date.now();
  }
  io.to(match.id).emit('soccerGoal', { team, goals: { ...s.goals }, startsInMs: SOCCER_GOAL_PAUSE_MS });
}

function endZoneMatch(match, winnerTeam) {
  match.over = true;
  io.to(match.id).emit('matchOver', { stats: matchStats(match),
    reason: 'zoneFilled',
    winnerTeam,
    teamScore: match.teamScore,
    zoneGauge: { A: Math.round(match.zone.A * 10) / 10, B: Math.round(match.zone.B * 10) / 10 },
    ...aiOverExtras(match, winnerTeam),
  });
  settleMatch(match, winnerTeam, 'zoneFilled');
  setTimeout(() => endMatch(match.id), MATCH_CLEANUP_DELAY_MS);
}

// 매 틱: 원 안 인원 계산 -> 점령 팀 갱신 -> 점령 팀 게이지 증가 -> 승리 판정 (자리지기 모드가 아니면 아무것도 안 함)
function updateZoneKeeper(match, now) {
  if (match.over || match.gameMode !== 'zonekeeper' || !match.zone) return;
  const zs = match.zone;
  if (now < match.startsAt) { zs.lastAt = now; return; } // 대결/카운트다운 동안은 게이지가 안 참
  const elapsed = Math.min(ZONE_MAX_STEP_MS, Math.max(0, now - (zs.lastAt || now)));
  zs.lastAt = now;

  const c = zoneCircle();
  const inside = { A: 0, B: 0 };
  for (const pid in match.players) {
    const p = match.players[pid];
    if (!p.alive || p.isDummy || p.leaping || p.airborneTimeLeft > 0) continue; // 죽었거나 점프(공중) 중이면 밟은 게 아님
    if (p.team !== 'A' && p.team !== 'B') continue;
    if (Math.hypot(p.x - c.x, p.y - c.y) <= c.r + ZONE_STEP_EXTRA) {
      inside[p.team] += 1;
      if (!p.isCompanion && !p.minion) statOf(match, p).zoneMs += elapsed; // 통계: 원을 밟고 있던 시간
    }
  }
  zs.inside = inside;

  // 점령: 아무도 없는 자리는 '혼자 먼저 들어온 팀'이 차지. 이미 점령된 자리는 점령 팀이 원 안에 한 명도 없고 상대 팀만 있을 때 빼앗김
  if (!zs.owner) {
    if (inside.A > 0 && inside.B === 0) zs.owner = 'A';
    else if (inside.B > 0 && inside.A === 0) zs.owner = 'B';
  } else {
    const other = zs.owner === 'A' ? 'B' : 'A';
    if (inside[zs.owner] === 0 && inside[other] > 0) zs.owner = other;
  }

  // 점령 팀이 원 안에 있는 동안만 그 팀 게이지가 참 (상대가 같이 있어도 점령 팀 게이지는 계속 오름)
  if (zs.owner && inside[zs.owner] > 0) {
    zs[zs.owner] = Math.min(ZONE_WIN_PCT, zs[zs.owner] + (ZONE_GAIN_PCT * elapsed) / ZONE_GAIN_INTERVAL_MS);
    if (zs[zs.owner] >= ZONE_WIN_PCT) endZoneMatch(match, zs.owner);
  }
}

// 클라이언트에 보낼 현황: o=점령 팀(없으면 null), A/B=게이지(%), n=원 안의 팀별 인원
function zoneView(match) {
  if (match.gameMode !== 'zonekeeper' || !match.zone) return undefined;
  const zs = match.zone;
  const ins = zs.inside || { A: 0, B: 0 };
  return { o: zs.owner || null, A: Math.round(zs.A * 10) / 10, B: Math.round(zs.B * 10) / 10, n: { A: ins.A, B: ins.B } };
}

// 맵 투표 집계: 맵 id -> 득표 수
function mapVoteCounts(match) {
  const counts = {};
  MAP_LAYOUTS.forEach((m) => { counts[m.id] = 0; });
  for (const sid in match.mapVotes) {
    const v = match.mapVotes[sid];
    if (counts[v] != null) counts[v] += 1;
  }
  return counts;
}

// ===== 리스폰 앞 벽 =====
// 모든 맵에서 각 팀 스폰(=리스폰) 위치 바로 앞(맵 안쪽)에 짧은 가로 벽을 하나씩 세운다. 스폰/리스폰 직후 정면에서 바로 맞는 일을 줄여 준다.
// 벽은 스폰 자리 폭만큼만 세우고 양옆은 비워서 돌아 나갈 수 있다. 문지기 모드의 문, 슈퍼 축구의 골대 앞 비움 구역과는 겹치지 않게 그 부분을 잘라낸다.
const SPAWN_WALL_W = 100;        // 벽 가로 길이
const SPAWN_WALL_H = 18;         // 벽 두께
const SPAWN_WALL_GAP = 22;       // 스폰한 캐릭터 몸(반지름 20)에서 벽까지 띄우는 거리
const SPAWN_WALL_MIN_PIECE = 24; // 문/골대 구역을 잘라내고 남은 조각이 이보다 짧으면 버림
function addSpawnWalls(match) {
  const teamSize = MODES[match.mode].teamSize;
  const blockers = []; // { x1, x2, y1, y2 }: 이 직사각형 안에는 벽을 세우지 않음
  if (match.gates) {
    for (const t of ['A', 'B']) {
      const g = match.gates[t];
      if (!g) continue;
      const R = g.radius + 14; // 문 반경 + 여유 (문 주변으로 지나다닐 길을 남김)
      blockers.push({ x1: g.x - R, x2: g.x + R, y1: g.y - R, y2: g.y + R });
    }
  }
  const wallW = teamSize >= 5 ? 60 : SPAWN_WALL_W; // 5:5 는 벽 사이로 지나갈 수 있게 좁게
  if (match.soccer) blockers.push(...soccerGoalZones());
  const added = [];
  for (const team of ['A', 'B']) {
    for (let slot = 0; slot < teamSize; slot++) {
      const sp = teamSpawnPoint(match.walls, team, slot, teamSize); // 실제 스폰/리스폰 위치 (원래 맵 벽을 피해 옮겨진 위치 포함)
      const dirY = team === 'A' ? 1 : -1; // 맵 안쪽 방향
      const edgeY = sp.y + dirY * (PLAYER_RADIUS + SPAWN_WALL_GAP);
      const y = dirY > 0 ? edgeY : edgeY - SPAWN_WALL_H;
      let x1 = Math.max(0, sp.x - wallW / 2);
      let x2 = Math.min(ARENA_WIDTH, sp.x + wallW / 2);
      if (y < 0 || y + SPAWN_WALL_H > ARENA_HEIGHT) continue;
      // 문/골대 구역과 겹치는 가로 구간을 잘라냄
      let pieces = [[x1, x2]];
      for (const b of blockers) {
        if (y + SPAWN_WALL_H <= b.y1 || y >= b.y2) continue; // 세로로 안 겹치면 상관없음
        const next = [];
        for (const [a, c] of pieces) {
          if (c <= b.x1 || a >= b.x2) { next.push([a, c]); continue; }
          if (a < b.x1) next.push([a, b.x1]);
          if (c > b.x2) next.push([b.x2, c]);
        }
        pieces = next;
      }
      for (const [a, c] of pieces) {
        if (c - a < SPAWN_WALL_MIN_PIECE) continue;
        const rect = { x: Math.round(a), y: Math.round(y), width: Math.round(c - a), height: SPAWN_WALL_H };
        // 스폰한 캐릭터가 벽에 끼지 않는지 확인 (벽이 캐릭터 몸과 겹치면 세우지 않음)
        if (circleIntersectsRect(sp.x, sp.y, PLAYER_RADIUS + 4, rect)) continue;
        added.push(rect);
      }
    }
  }
  match.walls = [...match.walls, ...added];
}

// ===== 1:1 / 2:2 세로 맵 =====
// 1:1, 2:2 매치는 가로는 그대로(770) 두고 세로만 길게(1300) 쓴다. 한 화면에 맵 전체가 안 들어오므로 클라이언트는 내 캐릭터를 따라가는 카메라를 쓰고,
// 시작할 때는 내 진영(위/아래 끝)만 보여서 상대 진영은 보이지 않는다. 쏘우다운/보스전/훈련장은 그대로.
const DUEL_ARENA_H = 1300;
const _duelMapCache = {};
// 원본 맵(770x700)의 벽/덤불을 세로로 늘린 복사본을 돌려줌: 맵 중앙 기준으로 위치만 DUEL_ARENA_H / DEFAULT_ARENA_H 배로 벌리고 크기는 그대로 (좌우/상하 대칭 유지)
function duelMapOf(map) {
  if (!map) return map;
  if (_duelMapCache[map.id]) return _duelMapCache[map.id];
  const k = DUEL_ARENA_H / DEFAULT_ARENA_H;
  const stretch = (rects) => (rects || []).map((r) => {
    const cy = r.y + r.height / 2;
    const ncy = DUEL_ARENA_H / 2 + (cy - DEFAULT_ARENA_H / 2) * k;
    return { ...r, y: Math.round(ncy - r.height / 2) };
  });
  return (_duelMapCache[map.id] = { ...map, walls: stretch(map.walls), bushes: stretch(map.bushes) });
}

// 매치의 맵을 바꾸고, 모든 참가자를 새 맵의 자기 팀 스폰 위치로 옮긴다 (경기 시작 전, 투표가 끝난 직후에만 호출)
function applyMapToMatch(match, map) {
  if (match.arenaH && match.arenaH !== DEFAULT_ARENA_H) map = duelMapOf(map); // 1:1/2:2 는 세로로 늘린 맵
  match.mapId = map.id;
  match.walls = map.walls;
  match.bushes = map.bushes;
  const teamSize = MODES[match.mode].teamSize;
  for (const pid in match.players) {
    const pl = match.players[pid];
    const sp = teamSpawnPoint(match.walls, pl.team, pl.spawnSlot || 0, teamSize);
    pl.x = sp.x;
    pl.y = sp.y;
  }
}

// 투표 현황(게임 모드 + 맵)을 매치 참가자 모두에게 알림
function broadcastVoteUpdate(match) {
  const counts = {};
  Object.keys(GAME_MODES).forEach((k) => { counts[k] = 0; });
  for (const sid in match.votes) { if (counts[match.votes[sid]] != null) counts[match.votes[sid]] += 1; }
  io.to(match.id).emit('modeVoteUpdate', { counts, mapCounts: mapVoteCounts(match) });
}

// 모든 사람이 게임 모드와 맵 둘 다 투표했으면 바로 결정
function resolveVoteIfAllVoted(match) {
  const humans = Object.values(match.players).filter((pl) => !pl.isBot);
  if (humans.every((pl) => match.votes[pl.id] && match.mapVotes[pl.id])) resolveModeVote(match.id);
}

// 매칭된 사람들의 투표를 집계해서 이번 매치의 게임 종류를 정한다. 최다 득표 종류로 하고, 표가 같으면(아무도 투표 안 한 경우 포함) 무작위로 고른다.
// 이 매치에서 고를 수 있는 게임 종류 (슈퍼축구는 1:1, 2:2 전용)
function gameModeIdsFor(match) {
  return Object.keys(GAME_MODES).filter((id) => id !== 'soccer' || MODES[match.mode].teamSize <= 2);
}

function resolveModeVote(matchId) {
  const match = matches[matchId];
  if (!match || match.over || !match.voteOpen) return;
  match.voteOpen = false;
  if (match.voteTimer) { clearTimeout(match.voteTimer); match.voteTimer = null; }
  const counts = {};
  gameModeIdsFor(match).forEach((k) => { counts[k] = 0; });
  for (const sid in match.votes) {
    const v = match.votes[sid];
    if (counts[v] != null) counts[v] += 1;
  }
  const max = Math.max(...Object.values(counts));
  const top = Object.keys(counts).filter((k) => counts[k] === max);
  const chosen = top[Math.floor(Math.random() * top.length)];
  match.gameMode = chosen;

  // 맵 투표 집계: 최다 득표 맵으로 하고, 표가 같으면(아무도 투표 안 한 경우 포함) 무작위. 정해진 맵의 벽/덤불로 바꾸고 모두를 새 스폰 위치로 옮긴다 (문은 새 맵 기준으로 만들어야 해서 맵 적용 뒤에 생성)
  const mapCounts = mapVoteCounts(match);
  const mapMax = Math.max(...Object.values(mapCounts));
  const mapTop = Object.keys(mapCounts).filter((k) => mapCounts[k] === mapMax);
  const chosenMap = MAP_LAYOUTS.find((m) => m.id === mapTop[Math.floor(Math.random() * mapTop.length)]) || MAP_LAYOUTS[0];
  applyMapToMatch(match, chosenMap);

  setupGameModeForMatch(match, chosen);
  io.to(matchId).emit('modeVoteResult', modeResultPayload(match, chosen, chosenMap, { counts, tie: top.length > 1, mapCounts, mapTie: mapTop.length > 1 }));
}

// 게임 종류가 정해진 뒤 필요한 설정 (문/보석 구멍/라운드제/리스폰 앞 벽/카운트다운).
// 투표로 정해질 때(resolveModeVote)와 2:2 벤/픽 전에 미리 정해졌을 때(startMatch 의 presetMode) 둘 다 이 함수를 씀. 플레이어가 만들어지고 맵이 적용된 뒤에 호출해야 함
function setupGameModeForMatch(match, chosen) {
  match.gameMode = chosen;
  if (chosen === 'gatekeeper') createGates(match);
  if (chosen === 'gemgrab') match.walls = carveGemHole(match.walls); // 중앙 구멍 자리의 벽은 치움
  if (chosen === 'zonekeeper') { match.walls = carveZone(match.walls); match.zone = { owner: null, A: 0, B: 0, lastAt: 0, inside: { A: 0, B: 0 } }; } // 자리지기: 중앙 원 자리의 벽은 치우고 게이지 초기화
  if (chosen === 'soccer') { match.walls = carveSoccer(match.walls); match.soccer = { ball: newSoccerBall(), goals: { A: 0, B: 0 } }; }
  match.roundsActive = chosen === 'knockout' && !match.boss && MODES[match.mode].teamSize >= 2; // 녹아우 2:2 는 라운드제
  if (match.roundsActive) { match.round = 1; match.roundWins = { A: 0, B: 0 }; match.roundEnding = false; }
  match.poisonOn = !!match.roundsActive && MODES[match.mode].teamSize >= 2; // 독구름은 팀전 녹아우(2:2, 5:5)에서만 (라운드 시작 후 45초)
  addSpawnWalls(match); // 모든 맵: 리스폰 위치 앞에 벽 추가 (문/골대 구역은 피함). 모드별 벽 정리와 문 생성이 끝난 뒤에 해야 서로 겹치지 않음
  match.startsAt = Date.now() + MATCH_COUNTDOWN_MS; // 결과를 보여준 뒤 카운트다운 시작
  if (chosen === 'gemgrab') {
    match.gems = [];
    match.gemNextAt = match.startsAt + GEM_SPAWN_MS; // 경기가 시작되고 5초 뒤에 첫 보석
    match.gemsDirty = true;                          // 다음 틱에 빈 목록 + 다음 보석까지 남은 시간을 한 번 보냄
  }
}

// 클라이언트에 보내는 '게임 종류/맵 결정' 정보 (modeVoteResult). extra 에는 투표 집계(counts/tie/mapCounts/mapTie) 또는 preset 표시를 넣음
function modeResultPayload(match, chosen, chosenMap, extra) {
  return {
    gameMode: chosen,
    gameModeName: GAME_MODES[chosen].name,
    mapId: chosenMap.id,
    mapName: chosenMap.name,
    walls: match.walls, // 쨍그랩이면 중앙 구멍 자리의 벽이 빠진 목록
    bushes: match.bushes, // 세로로 늘린 맵이면 늘어난 덤불 위치
    startsInMs: MATCH_COUNTDOWN_MS,
    winScore: match.winScore,
    rounds: match.roundsActive ? { max: KNOCKOUT_ROUNDS_MAX, toWin: KNOCKOUT_ROUNDS_TO_WIN } : null, // 라운드제면 최대 라운드 수/승리에 필요한 라운드 수
    gateHp: GATE_HP,
    gemWin: GEM_WIN_COUNT,
    gemHoldMs: GEM_HOLD_MS,
    hole: chosen === 'gemgrab' ? gemHole() : null,
    zone: chosen === 'zonekeeper' ? zoneCircle() : null, // 자리지기 중앙 원 { x, y, r }
    zoneWinPct: ZONE_WIN_PCT,
    ...extra,
  };
}

// 탱커 패시브: '희생 정신' 기어와 같은 효과 (index.html 의 CHARACTER_ROLES 에서 tank 인 캐릭터). 기어를 함께 껴도 중복되지 않음
const TANK_PASSIVE_IDS = new Set(['byeongitong', 'uphal', 'baechu', 'jibangi', 'majeongwon']);
const TANK_PASSIVE_ULT_CHARGE = 0.3;

function buildPlayer(socketId, name, characterId, team, spawn, level, skinId, hyperOwned, gear) {
  const character = getLeveledCharacter(characterId, level); // 레벨에 맞게 체력/대미지가 강화된 스펙 (1레벨은 기본 스펙)
  return {
    level: clampLevel(level),
    skin: skinId || null, // 장착한 스킨 id (외형만 바꿈. 성능에는 영향 없음)
    id: socketId,
    name,
    team, // 'A' 또는 'B'
    x: spawn.x,
    y: spawn.y,
    angle: 0,
    hp: character.maxHp,
    maxHp: character.maxHp,
    alive: true,
    gems: 0, // 쨍그랩 모드: 현재 가지고 있는 보석 수 (죽으면 모두 떨굼)
    invisible: false, // 은신 궁극기 사용 중이면 true (적에게는 보이지 않음)
    inBush: false,     // 덤불 안에 있으면 true (같은 덤불에 있는 적을 제외하고는 보이지 않음)
    stealthId: 0,      // 은신 발동 회차 (타이머가 중첩될 때 오래된 타이머가 새 은신을 끄지 않도록 함)
    stealthStrikeReady: false, // 보들보들 민물고기: 은신 후 첫 기본공격의 '현재 체력 비례 추가피해'가 준비된 상태 (기본공격을 하거나 은신이 끝나면 꺼짐)
    stealthStrikePct: 0,       // 위 추가피해 비율 (서버 전용)
    dashStealthPct: 0,         // 이번 기본공격 돌진에 실린 추가피해 비율 (서버 전용)
    leapStealthPct: 0,         // 이번 기본공격 점프에 실린 추가피해 비율 (서버 전용)
    dashing: false,     // 변기통의 돌진 궁극기를 사용 중이면 true (이동/공격 입력이 무시되고 서버가 위치를 직접 제어함)
    pushDash: null,     // 미지의 돌의 '바위 돌진' 진행 상태 { carried: [{ id, fwd, lat, tickTimer }], hitIds: [] }. null 이면 돌진 중이 아님 (dashing 과 함께 켜짐)
    carriedBy: null,    // 미지의 돌의 돌진에 밀려가고 있으면 그 돌 플레이어의 id (클라이언트 연출용)
    dashDirX: 0,
    dashDirY: 0,
    dashTimeLeft: 0,
    dashSpeed: 0,        // 이번 돌진의 속도(px/초) - 궁극기 돌진과 가젯 돌진이 서로 다른 속도를 쓰기 때문에 돌진을 시작할 때 기록함
    dashHarmless: false, // true면 피해/기절 없이 이동만 하는 돌진 (변기통의 가젯 '질주'). 적과 부딪혀도 멈추지 않고 통과함
    dashDamage: 0,       // 이번 돌진이 적에게 주는 피해 (궁극기 돌진 / 꽈리의 기본공격 돌진이 서로 다름)
    dashStun: 0,         // 이번 돌진이 주는 기절 시간(초)
    dashHitIds: [],      // 이번 돌진(관통)에서 이미 피해를 준 대상 id 목록
    dashCharge: false,   // true면 이 돌진의 적중이 궁극기 게이지를 채움 (기본공격 돌진)
    gearReloadBonus: (gear && gear.reloadSpeed) || 0, // 장착한 기어의 재장전 속도 증가율 (0.4 = 40% 빨라짐). 가젯의 재장전 가속과 곱해져서 적용됨
    gearRangeBonus: (gear && gear.fullAmmoRangeBonus) || 0, // 장착한 기어: 탄창이 3개일 때 발사체 기본공격 사거리 증가율 (0.2 = 20%). 클라이언트 조준선 표시에도 쓰임
    gearLowHpDamageBonus: (gear && gear.lowHpDamageBonus) || 0, // 장착한 기어: 체력이 50% 이하일 때 공격력 증가율 (0.15 = 15% 강화)
    gearFullHpTakenMult: (gear && gear.fullHpTakenMult) || 1, // 장착한 기어: 체력이 가득 차 있을 때 받는 피해 배율 (0.5 = 50% 감소)
    gearUltChargeMult: 1 + ((gear && gear.ultChargeBonus) || 0),       // 장착한 기어: 궁극기 충전 속도 배율 (1.1 = 10% 빠름)
    gearProjectileSpeedMult: 1 + ((gear && gear.projectileSpeedBonus) || 0), // 장착한 기어: 투사체 속도 배율 (1.1 = 10% 빠름)
    gearMoveSpeedMult: (gear && gear.moveSpeedMult) || 1, // 장착한 기어(속도기어)/스타파워: 이동속도 배율 (1.1 = 10% 증가)
    moveSpeedTierMult: MOVE_SPEED_TIERS[getMoveSpeedTier(character)].mult, // 캐릭터의 이동속도 단계 배율 (느림 0.9 / 보통 1 / 빠름 1.1)
    gearLowHpSpeedBonus: (gear && gear.lowHpSpeedBonus) || 0,         // 장착한 기어: 체력 30% 이하일 때 이동속도 증가율
    gearChainBonus: (gear && gear.chainDamageBonus) || 0, // 장착한 기어(파죽지세): 0.5초 안에 이어서 평타를 칠 때의 추가 피해율 (0.2 = 20%)
    lastBasicAttackAt: 0,   // 마지막으로 기본공격을 한 시각(ms) - 파죽지세용
    gearChainOn: false,     // 가장 최근 기본공격이 '0.5초 안에 이어진 공격'이었는지 - 파죽지세용
    gearSacrificeCharge: Math.max((gear && gear.damageTakenUltCharge) || 0, TANK_PASSIVE_IDS.has(character.id) ? TANK_PASSIVE_ULT_CHARGE : 0), // 장착한 기어(희생 정신): 잃은 체력 비율에 곱해 궁극기 게이지로 바꾸는 값
    gearGadgetCooldown: (gear && gear.gadgetCooldownSec) || 0,    // 장착한 기어(빠른 가젯): 가젯 재사용 대기시간(초). 0이면 기본값
    gadgetCooldownTotal: GADGET_COOLDOWN_SEC, // 이번 가젯 쿨다운의 전체 길이(초) - 클라이언트 버튼 표시용
    gearLifesteal: (gear && gear.lifesteal) || 0, // 장착한 기어(흡수): 적에게 준 직접 피해 중 체력으로 회복하는 비율 (0.25 = 25%)
    buffyBasicRadiusMult: (gear && gear.buffyBasicRadiusMult) || 1,       // 버피(기본공격): 기본공격 투사체 크기 배율
    buffyGadgetSlowMult: (gear && gear.buffyGadgetSlowMult) || 1,         // 버피(가젯): 가젯에 맞은 적의 이동속도 배율 (1 = 효과 없음)
    buffyGadgetSlowSec: (gear && gear.buffyGadgetSlowSec) || 0,           // 버피(가젯): 감속 지속시간(초)
    buffyHyperUltRadiusMult: (gear && gear.buffyHyperUltRadiusMult) || 1, // 버피(하이퍼차지): 하이퍼 차지 발동 중 궁극기 범위 배율
    buffyBasicSpeedMult: (gear && gear.buffyBasicSpeedMult) || 1,         // 버피(기본공격): 기본공격 후 이동속도 배율
    buffyBasicSpeedSec: (gear && gear.buffyBasicSpeedSec) || 0,           // 버피(기본공격): 이동속도 증가 지속시간(초)
    buffyEdgeFlat: (gear && gear.buffyEdgeFlat) || 0,
    buffyEdgeFrom: (gear && gear.buffyEdgeFrom) || 0.7,
    buffyStealthSpeedMult: (gear && gear.buffyStealthSpeedMult) || 1,
    buffySpeedUntil: 0,                                                    // 이 시각(ms) 전까지 위 이동속도 증가가 적용됨
    buffyGadgetShieldMult: (gear && gear.buffyGadgetShieldMult) || 1,     // 버피(가젯): 임시 보호막이 있는 동안 받는 피해 배율
    buffyGadgetShieldSec: (gear && gear.buffyGadgetShieldSec) || 0,       // 버피(가젯): 임시 보호막 지속시간(초)
    buffyShieldOnKnock: !!(gear && gear.buffyShieldOnKnock),              // 버피(가젯): true 이면 가젯으로 적을 밀친 뒤에 보호막이 생김 (여똥이). false 이면 가젯을 쓰는 순간 생김
    buffyBasicProjSpeedMult: (gear && gear.buffyBasicProjSpeedMult) || 1, // 버피(기본공격): 기본공격 탄속 배율 (사거리는 그대로 유지)
    buffyHyperRegenAmount: (gear && gear.buffyHyperRegenAmount) || 0,     // 버피(하이퍼차지): 하이퍼 차지 발동 중 주기마다 회복하는 체력
    buffyHyperRegenInterval: (gear && gear.buffyHyperRegenInterval) || 0.5, // 버피(하이퍼차지): 위 회복이 일어나는 주기(초)
    buffyHyperRegenNext: 0,                                                // 다음 회복 시각(ms)
    buffyBasicSelfHeal: (gear && gear.buffyBasicSelfHeal) || 0,           // 버피(기본공격, 진정): 기본공격을 할 때마다 자신이 회복하는 체력
    buffyGadgetTeamRegenAmount: (gear && gear.buffyGadgetTeamRegenAmount) || 0,     // 버피(가젯, 진정): 가젯 사용 시 모든 아군이 주기마다 회복하는 체력
    buffyGadgetTeamRegenInterval: (gear && gear.buffyGadgetTeamRegenInterval) || 0.5, // 위 회복 주기(초)
    buffyGadgetTeamRegenSec: (gear && gear.buffyGadgetTeamRegenSec) || 0,           // 위 회복이 이어지는 시간(초)
    buffyDelayGuardMult: (gear && gear.buffyDelayGuardMult) || 1,                   // 버피(기본공격, 중간): 발동을 기다리는 동안 받는 피해 배율 (1 = 효과 없음)
    buffyDelayGuardUntil: 0,                                                       // 이 시각(ms) 전까지 위 피해 감소 유지
    starAllyHealMult: (gear && gear.starAllyHealMult) || 1,                         // 스타파워(원효대사 '자비로운 물'): 자신을 제외한 아군에게 주는 회복량 배율 (1 = 효과 없음)
    starStealthDamageMult: (gear && gear.starStealthDamageMult) || 1,               // 스타파워(원효대사 '그림자 수행'): 은신(invisible) 중 주는 피해 배율 (1 = 효과 없음)
    starUltKnockback: (gear && gear.starUltKnockback) || 0,                         // 스타파워(슈 '충격파 샷건'): 궁극기에 맞은 적을 밀쳐내는 거리(px). 0 = 효과 없음
    starUltSlowMult: (gear && gear.starUltSlowMult) || 1,                           // ...맞은 적의 이동속도 배율 (1 = 효과 없음)
    starUltSlowSec: (gear && gear.starUltSlowSec) || 2,                             // ...느려지는 시간(초)
    starLowHpSpreadDegrees: (gear && gear.starLowHpSpreadDegrees) || 0,             // 스타파워(슈 '위기의 조준'): 체력이 낮을 때 기본공격 탄퍼짐 각도 (0 = 효과 없음)
    starUltBreakWalls: !!(gear && gear.starUltBreakWalls),
    starHyperShots: (gear && gear.starHyperShots) || 0,
    starRideSpeedMult: (gear && gear.starRideSpeedMult) || 1,
    starRideDamageMult: (gear && gear.starRideDamageMult) || 1,
    starHyperShotSpread: (gear && gear.starHyperShotSpread) || 0,
    starHyperShotSpeed: (gear && gear.starHyperShotSpeed) || 1,
    starSpreadLowHpRatio: (gear && gear.starSpreadLowHpRatio) || 0,                 // ...이 비율 이하로 체력이 떨어지면 적용
    starFullLaunchLandDamage: (gear && gear.starFullLaunchLandDamage) || 0,         // 스타파워(변기통 '헛스윙'): 띄운 적이 착지할 때 주는 추가 피해(1레벨 기준). 0 = 효과 없음
    starFullLaunchSec: (gear && gear.starFullLaunchSec) || 1,                       // ...공중에 띄우는 시간(초)
    starFullAmmoShot: false,                                                        // 이번 기본공격을 탄창이 가득 찬 상태에서 쏘았는지 (shoot 에서 기록, performMeleeAttack 에서 사용)
    starLowHpRatio: (gear && gear.starLowHpRatio) || 0,                             // 스타파워(변기통 '강타'): 이 비율 이하로 체력이 떨어지면 아래 배율 적용 (클라이언트도 조준선에 사용)
    starLowHpRangeMult: (gear && gear.starLowHpRangeMult) || 1,                     // ...기본공격 사거리 배율
    starLowHpKnockbackMult: (gear && gear.starLowHpKnockbackMult) || 1,             // ...밀치는 거리 배율
    buffyBasicRangeMult: (gear && gear.buffyBasicRangeMult) || 1,                   // 버피(기본공격, 중간): 기본공격 사거리 배율 (클라이언트도 조준선에 사용)
    buffyAuraReloadMult: (gear && gear.buffyAuraReloadMult) || 1,                   // 버피(가젯, 중간): 주변 적의 재장전 속도 배율
    buffyAuraReloadCur: 1,                                                         // (맞는 쪽) 현재 적용 중인 재장전 배율
    buffyAuraDuringGuard: !!(gear && gear.buffyAuraDuringGuard),                    // 버피(가젯, 중간): 질주 보호막이 유지되는 동안 주변 적에게 효과 (클라이언트도 범위 표시에 사용)
    buffyHyperWallPass: !!(gear && gear.buffyHyperWallPass),                        // 버피(하이퍼차지, 중간): 하이퍼 차지 발동 중 벽 통과
    buffyBasicSlowMult: (gear && gear.buffyBasicSlowMult) || 1,                     // 버피(기본공격, 진우Park): 맞은 적의 이동속도 배율 (1 = 효과 없음)
    buffyBasicSlowSec: (gear && gear.buffyBasicSlowSec) || 0,                       // 버피(기본공격, 진우Park): 그 지속시간(초)
    gateGuardMult: (gear && gear.gateGuardMult) || 1,                               // 스타파워(지기): 문지기 모드에서 자기 팀 문 근처에 있으면 그 문이 받는 피해 배율 (1 = 효과 없음)
    gateGuardRadius: (gear && gear.gateGuardRadius) || 0,                           // 스타파워(지기): 위 효과가 적용되는 문과의 거리(px)
    killHealAmount: (gear && gear.killHealAmount) || 0,                             // 스타파워(모카): 적을 처치하면 즉시 회복하는 체력 (0 = 효과 없음)
    ultDamageMult: (gear && gear.ultDamageMult) || 1,                               // 스타파워(모카): 궁극기(도약 강습)로 주는 피해 배율 (1 = 효과 없음)
    basicSpeedRampMax: (gear && gear.basicSpeedRampMax) || 0,                       // 스타파워(지기): 기본공격 탄속이 사거리 끝에서 최대 이 배율까지 빨라짐 (0 = 효과 없음)
    nonCharDamageMult: (gear && gear.nonCharDamageMult) || 1,                       // 스타파워(중간): 캐릭터가 아닌 대상(상자/문/터렛/닭)에게 주는 피해 배율 (1 = 효과 없음)
    buffyUltHitCharge: (gear && gear.buffyUltHitCharge) || 0,                       // 버피(하이퍼차지, 진우Park): 궁극기가 적에게 맞으면 즉시 충전되는 궁극기 게이지(%)
    buffyPartialReloadSec: (gear && gear.buffyPartialReloadSec) || 0,               // 버피(기본공격, 시스템): 1·2번 탄창 재장전 시간(초). 0 = 효과 없음
    buffyGadgetUltCharge: (gear && gear.buffyGadgetUltCharge) || 0,                 // 버피(가젯, 시스템): 가젯이 적을 맞히면 즉시 충전되는 궁극기 게이지(%)
    buffyHyperUltPellets: (gear && gear.buffyHyperUltPellets) || 0,                 // 버피(하이퍼차지, 시스템): 하이퍼 중 궁극기 발사 수
    buffyHyperUltSpreadDegrees: (gear && gear.buffyHyperUltSpreadDegrees) || 0,     // 버피(하이퍼차지, 시스템): 그 탄퍼짐 각도
    buffyBasicNoChargeSlow: !!(gear && gear.buffyBasicNoChargeSlow),               // 버피(기본공격, 똥파리): 충전 중 이동속도 감소 없음
    buffyGadgetRadiusMult: (gear && gear.buffyGadgetRadiusMult) || 1,               // 버피(가젯, 똥파리): 가젯 폭발 범위 배율
    buffyBasicHitHeal: (gear && gear.buffyBasicHitHeal) || 0,                       // 버피(기본공격, 보들보들 민물고기): 기본공격 적중 시 즉시 회복량
    buffyGadgetTeamSpeed: !!(gear && gear.buffyGadgetTeamSpeed),                    // 버피(가젯, 보들보들 민물고기): 가젯이 아군 이동속도도 올림
    buffyHyperJumpRadiusMult: (gear && gear.buffyHyperJumpRadiusMult) || 1,         // 버피(하이퍼차지, 보들보들 민물고기): 하이퍼 중 점프 범위 배율
    buffyAllHitHeal: (gear && gear.buffyAllHitHeal) || 0,                           // 버피(기본공격, 수): 총알을 모두 맞혔을 때 즉시 회복량
    buffyGadgetBreakWalls: !!(gear && gear.buffyGadgetBreakWalls),                  // 버피(가젯, 수): 가젯 총알이 벽을 부숨
    buffyHyperSpeedMult: (gear && gear.buffyHyperSpeedMult) || 1,                   // 버피(하이퍼차지, 수): 하이퍼 중 이동속도 추가 배율
    starUltSpeedMult: (gear && gear.starUltSpeedMult) || 1,                         // 스타파워(마정원 '착지 질주'): 궁극기 착지 후 이동속도 배율 (1 = 효과 없음)
    starUltSpeedSec: (gear && gear.starUltSpeedSec) || 0,                           // ...지속 시간(초)
    starUltSpeedUntil: 0,                                                           // ...이 시각 전까지 적용
    starUltAmmoLoss: (gear && gear.starUltAmmoLoss) || 0,                           // 스타파워(마정원 '탄약 파괴'): 궁극기에 맞은 적이 잃는 탄창 수
    starFiringSpeedExtra: (gear && gear.starFiringSpeedExtra) || 1,                 // 스타파워(수 '달리는 총잡이'): 연사 중 추가 이동속도 배율
    starEdgeDamageMult: (gear && gear.starEdgeDamageMult) || 1,                     // 스타파워(수 '원거리 사수'): 사거리 끝에서 맞췄을 때 피해 배율
    starFullDashMult: (gear && gear.starFullDashMult) || 1,                         // 스타파워(꽈리 '풀파워 돌진'): 탄창이 가득 찼을 때 돌진 거리 배율 (1 = 효과 없음)
    starFullDashShot: false,                                                        // ...가장 최근 기본공격이 탄창이 가득 찬 상태에서 쏜 것인지
    starPanicSpeedBonus: (gear && gear.starPanicSpeedBonus) || 0,                   // 스타파워(꽈리 '죽기 살기'): 체력이 낮아질 때 증가하는 이동속도 (1 = 100%)
    starPanicRatio: (gear && gear.starPanicRatio) || 0.1,                           // ...발동하는 체력 비율
    starPanicSec: (gear && gear.starPanicSec) || 1,                                 // ...지속 시간(초)
    starPanicUsed: false,                                                           // ...이미 발동했는지 (체력이 그 비율을 넘게 회복하면 다시 사용 가능)
    starPanicUntil: 0,                                                              // ...이 시각(ms) 전까지 이동속도 증가
    starUltGuardMult: (gear && gear.starUltGuardMult) || 1,                         // 스타파워(해물파전 '바삭한 방어'): 궁극기 사용 후 받는 피해 배율
    starUltGuardSec: (gear && gear.starUltGuardSec) || 0,                           // ...지속 시간(초)
    starUltGuardUntil: 0,                                                           // ...이 시각(ms) 전까지 적용 (클라이언트도 보호막 표시에 사용)
    starUltHitChargePct: (gear && gear.starUltHitChargePct) || 0,                   // 스타파워(해물파전 '연쇄 충전'): 궁극기로 적 1명을 맞힐 때 충전되는 게이지(%)
    buffyShoeSlowMult: (gear && gear.buffyShoeSlowMult) || 1,                       // 버피(기본공격, 해물파전): 신발에 맞은 적의 이동속도 배율
    buffyShoeSlowSec: (gear && gear.buffyShoeSlowSec) || 0,                         // ...지속 시간(초)
    buffyUltGadgetCdReduce: (gear && gear.buffyUltGadgetCdReduce) || 0,             // 버피(가젯, 해물파전): 궁극기를 쓰면 줄어드는 가젯 쿨타임(초)
    starUltGadgetCdReduce: (gear && gear.starUltGadgetCdReduce) || 0,               // 스타파워(여똥이 '간식 재충전'): 궁극기를 쓰면 줄어드는 가젯 쿨타임(초)
    starPoolSlowMult: (gear && gear.starPoolSlowMult) || 1,                         // 스타파워(여똥이 '끈적한 똥가루'): 똥가루 구름에 닿은 적의 이동속도 배율 (1 = 효과 없음)
    starMaxTurrets: (gear && gear.starMaxTurrets) || 1,                             // 스타파워(성스럽다 '터렛 증설'): 동시에 설치할 수 있는 저격 터렛 수 (1 = 효과 없음)
    starTurretHpBonus: (gear && gear.starTurretHpBonus) || 0,                       // 스타파워(성스럽다 '강화 장갑'): 저격 터렛 체력 증가량
    starViewMult: (gear && gear.starViewMult) || 1,                                // 스타파워(구지 '매의 눈'): 시야 배율 (클라이언트도 사용하므로 전송됨)
    starHitReload: (gear && gear.starHitReload) || 0,                               // 스타파워(구지 '속사 포격'): 기본공격 적중 시 즉시 재장전되는 탄창 수
    starEdgeRatio: (gear && gear.starEdgeRatio) || 0.8,                             // 스타파워(수 '원거리 사수'): 사거리의 이 비율 이상 날아간 뒤부터 사거리 끝으로 침
    firingUntil: 0,                                                                // 이 시각(ms) 전까지 총알을 발사하는 중(연사)으로 침
    buffyBurstCur: null,                                                           // 지금 연사 중인 기본공격의 { id, total } (버피: 모두 맞혔는지 세는 용도)
    reloadMode: 'all',                                                             // 시스템 버피: 지금 재장전 방식 ('part' = 한 발씩, 'all' = 한꺼번에)
    leapIsUlt: false,                                                              // 지금 진행 중인 점프가 궁극기인지 (착지 때 궁극기 전용 효과를 구분)
    buffyBasicHeal: (gear && gear.buffyBasicHeal) || 0,                             // 버피(기본공격, 엑헤): 기본공격을 쓸 때마다 즉시 회복하는 체력
    buffyPushSpeedMult: (gear && gear.buffyPushSpeedMult) || 1,                     // 버피(가젯, 엑헤): 적을 밀쳐낸 뒤 이동속도 배율
    buffyPushSlowMult: (gear && gear.buffyPushSlowMult) || 0,
    buffyPushSlowSec: (gear && gear.buffyPushSlowSec) || 1,
    buffyPushSpeedSec: (gear && gear.buffyPushSpeedSec) || 0,                       // 버피(가젯, 엑헤): 그 지속시간(초)
    buffyPushSpeedUntil: 0,                                                        // 이 시각(ms) 전까지 위 이동속도 증가 유지
    buffyHyperMaxChickens: (gear && gear.buffyHyperMaxChickens) || 1,               // 버피(하이퍼차지, 엑헤): 하이퍼 차지 발동 중 동시에 둘 수 있는 닭 수 (1 = 효과 없음)
    buffyDashGuardMult: (gear && gear.buffyDashGuardMult) || 1,                     // 버피(기본공격, 꽈리): 돌진이 끝난 뒤 받는 피해 배율 (1 = 효과 없음)
    buffyDashGuardSec: (gear && gear.buffyDashGuardSec) || 0,                       // 버피(기본공격, 꽈리): 그 지속시간(초)
    buffyDashGuardUntil: 0,                                                        // 이 시각(ms) 전까지 위 피해 감소 유지 (클라이언트도 이 값으로 보호막을 그림)
    buffyGadgetSpeedMult: (gear && gear.buffyGadgetSpeedMult) || 1,                 // 버피(가젯, 꽈리): 쌈장 변신이 끝난 뒤 이동속도 배율
    buffyGadgetSpeedSec: (gear && gear.buffyGadgetSpeedSec) || 0,                   // 버피(가젯, 꽈리): 그 지속시간(초)
    buffyGadgetSpeedUntil: 0,                                                      // 이 시각(ms) 전까지 위 이동속도 증가 유지
    buffyHyperKillReload: !!(gear && gear.buffyHyperKillReload),                    // 버피(하이퍼차지, 꽈리): 하이퍼 차지 발동 중 적을 처치하면 탄창을 전부 재장전
    buffyGadgetChargeSec: (gear && gear.buffyGadgetChargeSec) || 0,                 // 버피(가젯, 보배): 보조배터리 충전의 무방비 시간(초). 0이면 효과 없음 (원래 chargeTime 사용)
    buffyBasicWindupSec: (gear && gear.buffyBasicWindupSec) || 0,                   // 버피(기본공격, 업할): 체력이 가득 찼을 때의 망치 선딜(초). 0이면 효과 없음 (원래 기본공격 선딜 사용)
    buffyGadgetSelfHeal: (gear && gear.buffyGadgetSelfHeal) || 0,                   // 버피(가젯, 배추): 가젯을 쓰면 즉시 회복하는 자신의 체력
    buffyHyperTeleportBlastDamage: (gear && gear.buffyHyperTeleportBlastDamage) || 0, // 버피(하이퍼차지, 배추): 하이퍼 중 궁극기 순간이동 도착 지점의 폭발 피해 (1레벨 기준). 0이면 효과 없음
    buffyHyperTeleportBlastRadius: (gear && gear.buffyHyperTeleportBlastRadius) || 0, // 그 폭발의 반경(px)
    buffyHyperReloadMult: (gear && gear.buffyHyperReloadMult) || 1,                 // 버피(하이퍼차지, 모카): 하이퍼 차지 발동 중 자신의 재장전 속도 배율
    buffyHyperTeamReloadMult: (gear && gear.buffyHyperTeamReloadMult) || 1,         // 버피(하이퍼차지, 진정): 하이퍼 차지 발동 중 자신과 모든 아군의 재장전 속도 배율
    teamRegenUntil: 0,     // (받는 쪽) 이 시각(ms) 전까지 진정의 가젯 버피로 주기적으로 회복
    teamRegenAmount: 0,
    teamRegenInterval: 0.5,
    teamRegenNext: 0,
    buffyBasicPoolLifeBonus: (gear && gear.buffyBasicPoolLifeBonus) || 0, // 버피(기본공격): 기본공격 웅덩이 지속시간 증가(초)
    buffyGadgetReloadMult: (gear && gear.buffyGadgetReloadMult) || 1,     // 버피(가젯): 가젯 사용 후 재장전 속도 배율
    buffyGadgetReloadSec: (gear && gear.buffyGadgetReloadSec) || 0,       // 버피(가젯): 재장전 가속 지속시간(초)
    buffyHyperUltSpeedMult: (gear && gear.buffyHyperUltSpeedMult) || 1,   // 버피(하이퍼차지): 하이퍼 차지 발동 중 궁극기(은신)를 쓰면 추가 이동속도 배율
    buffyAllHitSpeedMult: (gear && gear.buffyAllHitSpeedMult) || 1,       // 버피(기본공격): 한 번에 나간 총알을 모두 맞혔을 때의 이동속도 배율
    buffyAllHitSpeedSec: (gear && gear.buffyAllHitSpeedSec) || 0,         // 버피(기본공격): 그 이동속도 증가 지속시간(초)
    buffyAllHitUntil: 0,                                                   // 이 시각(ms) 전까지 위 이동속도 증가가 적용됨
    buffyShotHits: {},                                                     // 발사(shotId)별로 적에게 맞은 총알 수 (모두 맞았는지 세는 용도)
    buffyAuraSlowMult: (gear && gear.buffyAuraSlowMult) || 1,             // 버피(가젯): 보호막이 있는 동안 주변 적의 이동속도 배율
    buffyAuraRadius: (gear && gear.buffyAuraRadius) || 0,                 // 버피(가젯): 그 효과가 닿는 거리(px). 0이면 효과 없음 (클라이언트도 이 값으로 범위를 그림)
    buffyAuraSlowUntil: 0,                                                 // (맞는 쪽) 이 시각(ms) 전까지 주변 슈의 보호막 때문에 느려짐
    buffyAuraSlowCur: 1,                                                   // (맞는 쪽) 현재 적용 중인 배율
    buffyHyperSpreadDegrees: (gear && gear.buffyHyperSpreadDegrees) || 0, // 버피(하이퍼차지): 하이퍼 차지 발동 중 기본공격 탄퍼짐 각도
    buffyHyperBasicPellets: (gear && gear.buffyHyperBasicPellets) || 0,
    buffyHyperRideMult: (gear && gear.buffyHyperRideMult) || 1,
    buffyUltSpeedUntil: 0,                                                 // 이 시각(ms) 전까지 위 이동속도 증가가 적용됨
    buffyHitSpeedMult: (gear && gear.buffyHitSpeedMult) || 1,             // 버피(기본공격): 기본공격으로 적을 맞히면 이동속도 배율 (변기통)
    buffyHitSpeedSec: (gear && gear.buffyHitSpeedSec) || 0,               // 버피(기본공격): 그 이동속도 증가 지속시간(초)
    buffyBounceDamageMult: (gear && gear.buffyBounceDamageMult) || 1,     // 버피(기본공격): 벽에 튕긴 투사체의 피해 배율 (성스럽다)
    buffyGadgetPierce: !!(gear && gear.buffyGadgetPierce),                // 버피(가젯): 가젯 투사체가 적을 관통함 (성스럽다)
    buffyHyperProjRadiusMult: (gear && gear.buffyHyperProjRadiusMult) || 1, // 버피(하이퍼차지): 하이퍼 차지 발동 중 투사체 크기 배율 (성스럽다)
    buffyHitSpeedUntil: 0,                                                 // 이 시각(ms) 전까지 위 이동속도 증가가 적용됨
    buffyHyperTakenMult: (gear && gear.buffyHyperTakenMult) || 1,         // 버피(하이퍼차지): 하이퍼 차지 발동 중 받는 피해 추가 배율 (변기통)
    buffyShieldUntil: 0,                                                   // 이 시각(ms) 전까지 임시 보호막 유지 (클라이언트도 이 값으로 보호막을 그림)
    gearHyperDurationBonus: (gear && gear.hyperDurationBonusSec) || 0, // 장착한 기어(하이퍼 연장): 하이퍼 차지 지속시간 증가(초)
    hyperDurationTotal: 0, // 이번(또는 마지막) 하이퍼 차지의 전체 지속시간(초, 기어 증가 포함) - 클라이언트 남은 시간 표시용
    gearBandageHeal: (gear && gear.bandageHeal) || 0, // 장착한 기어(붕대): 체력이 20% 이하가 될 때 즉시 회복하는 양
    bandageUsed: false,                               // 이번 목숨에서 붕대를 이미 썼는지 (리스폰하면 다시 사용 가능)
    gearUltStealthSec: (gear && gear.ultStealthSec) || 0, // 장착한 기어(암살자): 궁극기를 쓰면 이 시간(초) 동안 은신
    gearHealMult: 1 + ((gear && gear.healBonus) || 0), // 장착한 기어: 모든 회복량 배율 (1.5 = 50% 증가)
    gearShieldMax: (gear && gear.startShield) || 0,    // 장착한 기어: 재생 보호막 수치 (0이면 기어 없음)
    lastHitAt: Date.now(),  // 마지막으로 피해를 입은 시각 (보호막이 막은 피해 포함) - 재생 보호막 기어용
    fullHpSince: 0,         // 체력이 가득 찬 상태가 시작된 시각 (가득 차 있지 않으면 0) - 재생 보호막 기어용
    reloadBoostUntil: 0,       // 이 시각(ms) 전까지 재장전 속도 증가 (꽈리의 가젯 '재장전 가속')
    reloadBoostMultiplier: 1,
    roll: character.roll || null, // 지방이의 패시브 '구르기' 수치 (없으면 null)
    rollRatio: 0,              // 지방이: 현재 구르기 속도 (0~1). 같은 방향으로 계속 달리면 오르고, 멈추거나 꺾으면 0
    rollDirX: 0, rollDirY: 0,  // 지방이: 구르던 방향 (방향이 꺾였는지 판단용)
    rollHitAt: {},             // 지방이: 대상별 마지막으로 부딪힌 시각(ms)
    ventUntil: 0,              // 지방이: 열 배출 효과가 끝나는 시각(ms)
    overdriveUntil: 0,         // 지방이: 오버드라이브가 끝나는 시각(ms)
    overdriveTakenMult: 1,     // 지방이: 오버드라이브 중 받는 피해 배율
    rageUntil: 0,              // 이 시각(ms) 전까지 몸 주변에 붉은 기운 표시 (보들보들 민물고기의 가젯 '분노의 파닥')
    canCrossWater: !!character.canCrossWater, // 물 지형을 건널 수 있는지 (클라이언트도 이 값으로 이동 충돌을 계산)
    leapChargesUlt: false,     // 지금 진행 중인 점프의 착지 피해가 궁극기 게이지를 채우는지 (기본공격 점프만 true)
    maskedUntil: 0,    // 이 시각 전까지 마스크에 갇힘 (어준 마스크 궁극기)
    stunnedUntil: 0,   // 이 시각(ms, Date.now() 기준) 전까지는 기절 상태 (이동/공격 불가)
    windupUntil: 0,    // 이 시각(ms) 전까지는 공격 선딜 중 (업할의 망치 지진) - 이동 불가, 조준 방향도 고정
    windupTotal: 0,    // 이번 선딜의 전체 길이(ms) - 클라이언트가 경고 범위 진행도를 그릴 때 사용
    windupAngle: 0,    // 이번 선딜이 시작된 순간의 조준 방향 - 선딜 중에는 이 방향으로 고정
    windupMovable: false, // true 이면 선딜(발동 대기) 중에도 이동할 수 있음 (중간의 양팔 모으기)
    windupId: 0,       // 선딜 취소/무효화용 번호 (타이머 핸들은 상태에 넣지 않음 - 클라이언트로 전송되는 객체이므로)
    knockbackDirX: 0,   // 넉백(밀쳐냄) 진행 방향
    knockbackDirY: 0,
    knockbackDistance: 0, // 넉백으로 이동해야 할 총 거리(px)
    knockbackTimeLeft: 0, // 넉백이 끝날 때까지 남은 시간(초). 0보다 크면 매 틱 점점 감속하며 이동
    knockbackTotalTime: 0, // 이번 넉백의 전체 지속 시간(초) - 감속 계산의 기준값
    buffySelfBlastWallJump: !!(gear && gear.buffySelfBlastWallJump),
    buffyReflectSpeedMult: (gear && gear.buffyReflectSpeedMult) || 1,
    buffyHyperBasicBlastMult: (gear && gear.buffyHyperBasicBlastMult) || 1,
    buffyHyperUltChargeMult: (gear && gear.buffyHyperUltChargeMult) || 1,
    buffyCenterThornPierce: !!(gear && gear.buffyCenterThornPierce),
    buffyTeleportStealthSec: (gear && gear.buffyTeleportStealthSec) || 0,
    buffyHyperBlackholeBreakWalls: !!(gear && gear.buffyHyperBlackholeBreakWalls),
    hop: null,   // 버피(나이) 벽 넘기 점프의 출발/착지 지점
    hopLeft: 0,  // 점프 남은 시간(초) - 화면 연출용
    hopTotal: 0,
    score: 0,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    characterId: character.id,
    characterName: character.name,
    basic: character.basic,
    form: character.hwang ? 'dang' : null, // 당황: 지금 이 몸이 'dang'(당) 인지 'hwang'(황) 인지
    dangSpec: character.hwang ? character.basic : null,
    hwangSpec: character.hwang || null,
    isCompanion: false, // 당황: 궁극기로 소환된 AI 짝꿍이면 true
    ownerId: null,
    ultimate: rollRandomUltimate(character.ultimate), // 차차처럼 궁극기가 랜덤인 캐릭터는 4개 중 지금 뽑힌 궁극기 (클라이언트도 이 값을 그대로 씀)
    ultimateRandom: !!(character.ultimate && character.ultimate.type === 'randomUlt'), // true 면 궁극기 버튼 밑에 지금 뽑힌 궁극기 이름을 보여줌
    ultimateChargePerHit: character.ultimateChargePerHit || ULTIMATE_CHARGE_PER_HIT, // 캐릭터별로 다르게 설정 가능 (예: 슈는 펠릿이 많아 더 낮게)
    ultimateCharge: character.startUltimateFull ? 100 : 0, // 0~100 (궁극기를 여러 개 모을 수 있는 캐릭터는 0~ultMaxCharge. 100마다 궁극기 1개)
    ultMaxCharge: 100 * ((character.ultimate && character.ultimate.maxCharges) || 1), // 모을 수 있는 궁극기 개수 x 100
    ultUses: (character.ultimate && character.ultimate.uses) || 0, // 변태: 게이지 1번에 남은 사용 횟수
    stationRide: null,
    orbit: character.basic && character.basic.orbit ? { count: character.basic.orbit.count, radius: character.basic.orbit.radius, orbRadius: character.basic.orbit.orbRadius, speed: character.basic.orbit.speed, t0: Date.now(), until: 0, need: character.basic.orbit.hitsToActivate || 0, hits: 0, active: !(character.basic.orbit.hitsToActivate > 0) } : null, // 몸 주위를 도는 원 (짭새). 각도 = speed x (서버시각 - t0)
    // 하이퍼 차지: 획득한 플레이어(+hyper 스펙이 있는 캐릭터)만 가짐. 게이지는 궁극기처럼 기본공격 적중으로 참
    hasHyper: !!(hyperOwned && character.hyper),
    hyper: hyperOwned && character.hyper ? character.hyper : null,
    hyperCharge: 0,  // 0~100
    hyperUntil: 0,   // 이 시각(ms) 전까지 하이퍼 차지 발동 중
    wallPassUntil: 0, // 이 시각(ms) 전까지 벽 통과 (원효대사 하이퍼 + 은신, 중간의 궁극기)
    grab: null, // 중간의 '잡아 찢기' 진행 상태 (null 이면 사용 중이 아님)
    grabbedBy: null, // 지금 누구에게 붙잡혀 끌려가는 중인지
    phaseSpeedUntil: 0, // 이 시각(ms) 전까지 이동속도 증가 (중간의 궁극기 '유령 질주')
    phaseSpeedMult: 1,
    wallPass: false,
    ejecting: false,  // 벽 통과가 끝나 벽 밖으로 밀려나는 중
    hyperLeft: 0,    // 남은 발동 시간(초) - 클라이언트 표시용 (서버/클라이언트 시계가 달라서 시각 대신 남은 시간을 보냄)
    gadget: character.gadget || null, // 캐릭터 전용 가젯 (없으면 null)
    gadgetCooldownLeft: 0, // 가젯 재사용까지 남은 시간(초). 0이면 사용 가능
    healCharges: 0,        // 배추의 가젯: 남은 '아군 회복 기본공격' 횟수 (0이면 효과 없음)
    healChargeAmount: 0,   // 그 기본공격 1번당 아군 한 명이 회복하는 양 (1레벨 기준 - 사용 시점에 정해짐)
    leaping: false,       // 모카의 궁극기 점프 중이면 true (공중: 조작 불가, 피격/총알 무시). 꽈리의 쌈장 변신 중에도 같은 상태를 씀
    samjang: false,        // 꽈리의 가젯 '쌈장 변신' 중이면 true ('sauce' 쌈장 / 'cloud' 먹구름 / 'sleigh' 루돌프 썰매 모양은 samjangForm)
    samjangForm: null,
    leapTimeLeft: 0,
    leapTotal: 0,
    leapStartX: 0, leapStartY: 0, leapTargetX: 0, leapTargetY: 0,
    leapEndsAt: 0,         // 점프 중 입력을 막기 위해 걸어둔 기절 시각(착지 때 같은 값이면 해제)
    leapDamage: 0, leapRadius: 0,
    leapDirectDamage: 0, leapDirectRadius: 0, // 정확히 착지한 적에게 주는 피해/반경 (시스템의 가젯 '점프 강타'). 0이면 없음
    leapKnockback: 0,      // 점프 착지 때 적을 밀쳐내는 거리(px) (진우Park의 소다Bang). 0이면 밀치지 않음
    leapStun: 0,           // 점프 착지 때 적을 기절시키는 시간(초) (나이의 슛). 0이면 기절시키지 않음
    ultGadgetLeft: 0,      // 모카의 가젯: 궁극기 게이지가 천천히 채워지는 남은 시간(초)
    ultGadgetRate: 0,      // 초당 채워지는 게이지(%)
    reflectUntil: 0,       // 이 시각(ms) 전까지 반사 방어막이 켜져 있음 (나이의 가젯 '반사 방어막')
    invincibleUntil: 0,    // 이 시각(ms, Date.now() 기준) 전까지는 무적 상태 (현재 사용하는 캐릭터는 없지만 'invincible' 가젯용으로 남겨둠)
    shieldHp: (gear && gear.startShield) || 0, // 남은 보호막 수치 (슈의 가젯 / 재생 보호막 기어). 0이면 보호막 없음 (기어가 있으면 시작할 때 이미 두르고 있음)
    shieldMax: (gear && gear.startShield) || 0, // 이번에 발동한 보호막의 최대치 (화면 표시용)
    speedMultiplier: 1,     // 이동속도 배율. 매 틱 1로 초기화된 뒤 보배 폭탄 범위 등에 의해 낮아질 수 있음
    speedBoostUntil: 0,      // 이 시각(ms) 전까지 이동속도 증가 (원효대사의 가젯 '초인적인 힘')
    speedBoostMultiplier: 1,
    gadgetGuardUntil: 0,     // 이 시각(ms) 전까지 가젯 보호막으로 받는 피해 감소 (중간의 가젯 '질주 보호막')
    gadgetGuardMult: 1,      // 그동안 적용되는 받는 피해 배율
    chargingUntil: 0,        // 이 시각(ms) 전까지 충전 중 (보배의 가젯 '보조배터리 충전') - 이동/공격 불가
    damageBoostFrom: 0,      // damageBoostFrom ~ damageBoostUntil (ms) 동안 공격력 증가
    damageBoostUntil: 0,
    damageBoostMultiplier: 1,
    reloadAllAtOnce: !!character.basic.reloadAllAtOnce, // true면 탄창을 모두 쓴 뒤에야 재장전이 시작되고 한꺼번에 가득 참 (시스템)
    moveDirX: 0,           // 마지막으로 실제로 이동한 방향(단위벡터) - 시스템의 공격 돌진 방향
    moveDirY: 0,
    lastMoveAt: 0,         // 마지막으로 실제로 이동한 시각(ms)
    airborneTimeLeft: 0,   // 시스템의 궁극기에 맞아 하늘에 떠 있는 남은 시간(초). 0보다 크면 조작 불가 + 피격/총알 무시
    airborneTotal: 0,
    airborneLandDamage: 0,
    airborneBy: null,
    airborneStunUntil: 0,
    ammo: startingMaxAmmo(character, characterId, gear), // 캐릭터별 탄창 수(spec.maxAmmo) + 기어 '큰 탄창' 증가 + 버피(배추)
    maxAmmo: startingMaxAmmo(character, characterId, gear),
    chargeStartAt: 0,      // 똥파리: 공격 버튼을 누르기 시작한 시각(ms). 0이면 충전 중이 아님 (충전 시간은 서버가 직접 잼)
    chargeRatio: 0,        // 똥파리: 현재 충전 진행도(0~1) - 클라이언트가 충전 게이지를 그릴 때 사용
    ammoRegenSeconds: character.basic.ammoRegenSeconds || AMMO_REGEN_SECONDS, // 캐릭터별 기본공격 재장전 시간
    ammoRegenSecondsInTerrain: character.basic.ammoRegenSecondsInTerrain || 0, // 물/덤불 위에서의 재장전 시간 (0 = 지형과 상관없음, 서버 전용)
    ammoRegenProgress: 0, // 채워지는 중인 탄창이 얼마나 찼는지 (0~1, 탄창 게이지 표시용)
    ammoRegenElapsed: 0,
    lastShotAt: 0,
    lastDamageAt: Date.now(),
  };
}

// 랜덤 궁극기(차차): options 중 하나를 같은 확률로 뽑는다. 일반 캐릭터의 궁극기는 그대로 돌려줌
function rollRandomUltimate(base) {
  if (!base || base.type !== 'randomUlt' || !Array.isArray(base.options) || !base.options.length) return base;
  return base.options[Math.floor(Math.random() * base.options.length)];
}
// 궁극기를 쓴 뒤 다음 궁극기를 다시 무작위로 뽑는다 (레벨이 적용된 수치로)
function rerollRandomUltimate(p) {
  if (!p.ultimateRandom) return;
  const base = getLeveledCharacter(p.characterId, p.level).ultimate;
  if (base && base.type === 'randomUlt') p.ultimate = rollRandomUltimate(base);
}

// 대미지 적용 + 사망/리스폰/점수/승리 판정을 한 곳에서 관리 (총알 피격, 번개 피격이 공용으로 사용)
// match: 이 대미지가 발생한 매치. 다른 매치의 상태에는 절대 영향을 주지 않는다.
// 아군 피해 여부는 호출하는 쪽(총알 충돌 / 번개 판정)에서 이미 걸러서 넘겨준다.
// 공격자의 현재 공격력 배율 (보배의 가젯 '보조배터리 충전' 등)
function getDamageMultiplier(p) {
  if (!p) return 1;
  const now = Date.now();
  let mult = 1;
  if (p.powerScale) mult *= p.powerScale; // 보신이 소환한 AI: 공격력 50%
  if (p.drinks > 0) mult *= 1 + SHOWDOWN_DRINK_BONUS * p.drinks; // 쏘우다운: 에너지 드링크 1개당 공격력 +10%
  if (p.damageBoostUntil && now >= p.damageBoostFrom && now < p.damageBoostUntil) mult *= p.damageBoostMultiplier || 1;
  if (p.hyperUntil && now < p.hyperUntil && p.hyper) mult *= p.hyper.damageMultiplier || 1; // 하이퍼 차지: 공격력 강화
  if (p.gearLowHpDamageBonus > 0 && p.hp <= p.maxHp * GEAR_LOW_HP_RATIO) mult *= 1 + p.gearLowHpDamageBonus; // 기어: 체력이 50% 이하일 때 공격력 강화
  if (p.totemDamageMult > 1) mult *= p.totemDamageMult; // 달걀귀신 토템 오라: 반경 안 아군 공격력 증가
  if (p.starStealthDamageMult > 1 && p.invisible) mult *= p.starStealthDamageMult; // 스타파워(원효대사): 은신하는 동안 주는 피해 증가
  return mult;
}
// 버피(하이퍼차지, 진정): 같은 팀에 하이퍼 차지가 발동 중인 진정이 있으면 자신과 모든 아군의 재장전 속도가 빨라짐 (여러 명이면 가장 큰 배율 하나만 적용)
function teamHyperReloadMult(match, p, now) {
  let best = 1;
  for (const qid in match.players) {
    const q = match.players[qid];
    if (!q.alive || q.team !== p.team) continue;
    if (q.buffyHyperTeamReloadMult > best && q.hasHyper && q.hyper && q.hyperUntil && now < q.hyperUntil) best = q.buffyHyperTeamReloadMult;
  }
  return best;
}
// 버피(하이퍼차지, 모카): 자신의 하이퍼 차지가 발동 중일 때만 재장전 속도가 빨라짐 (진정처럼 아군에게 퍼지지 않는 자기 전용 효과)
// 하이퍼 차지(똥파리): 발동 중에는 기본공격 충전이 빨라짐. baseSec(원래 완전 충전 시간)를 실제 충전 시간으로 바꿔 줌
function effectiveChargeTime(p, baseSec, now) {
  const on = p.hasHyper && p.hyper && p.hyper.basicChargeRateMultiplier && p.hyperUntil && now < p.hyperUntil;
  return on ? baseSec / p.hyper.basicChargeRateMultiplier : baseSec;
}
// 버피(가젯, 중간): 중간의 질주 보호막 근처에 있는 동안 재장전이 느려짐 (이동속도 감소와 같이 매 틱 갱신되어 0.15초만 유지)
function auraReloadMult(p, now) {
  return p.buffyAuraSlowUntil && now < p.buffyAuraSlowUntil ? (p.buffyAuraReloadCur || 1) : 1;
}
function selfHyperReloadMult(p, now) {
  if (!p.hasHyper || !p.hyper || !p.hyperUntil || now >= p.hyperUntil) return 1;
  const fixed = p.hyper.reloadSeconds ? (p.ammoRegenSeconds || AMMO_REGEN_SECONDS) / p.hyper.reloadSeconds : 1; // 고민 하이퍼: 재장전 시간 고정
  return (p.buffyHyperReloadMult > 1 ? p.buffyHyperReloadMult : 1) * fixed;
}
// 받는 피해 배율 (하이퍼 차지 발동 중에는 받는 피해 감소)
function getDamageTakenMultiplier(p) {
  let mult = 1;
  if (p && p.hyperUntil && Date.now() < p.hyperUntil && p.hyper) { mult *= p.hyper.damageTakenMultiplier || 1; mult *= p.buffyHyperTakenMult || 1; } // 버피(하이퍼차지): 발동 중 받는 피해 추가 감소
  // 기어: 체력이 가득 차 있을 때(이 공격을 받기 직전 기준) 받는 피해 감소. 하이퍼 차지 감소와 곱해져서 적용됨
  if (p && p.gearFullHpTakenMult < 1 && p.hp >= p.maxHp) mult *= p.gearFullHpTakenMult;
  if (p && p.buffyShieldUntil && Date.now() < p.buffyShieldUntil) mult *= p.buffyGadgetShieldMult || 1; // 버피(가젯): 임시 보호막
  if (p && p.chargeStartAt && p.hyperUntil && Date.now() < p.hyperUntil && p.hyper && p.hyper.chargingDamageTakenMultiplier) mult *= p.hyper.chargingDamageTakenMultiplier; // 하이퍼 차지(똥파리): 발동 중 기본공격을 충전하는 동안 받는 피해 추가 감소
  if (p && p.starUltGuardUntil && Date.now() < p.starUltGuardUntil) mult *= p.starUltGuardMult || 1; // 스타파워(해물파전 '바삭한 방어'): 궁극기 사용 직후 받는 피해 감소
  if (p && p.buffyDelayGuardUntil && Date.now() < p.buffyDelayGuardUntil) mult *= p.buffyDelayGuardMult || 1; // 버피(기본공격, 중간): 공격 발동을 기다리는 동안 받는 피해 감소
  if (p && p.buffyDashGuardUntil && Date.now() < p.buffyDashGuardUntil) mult *= p.buffyDashGuardMult || 1; // 버피(기본공격, 꽈리): 돌진 직후 잠깐 받는 피해 감소
  if (p && p.overdriveUntil && Date.now() < p.overdriveUntil) mult *= p.overdriveTakenMult || 1; /* 지방이: 오버드라이브 중 받는 피해 감소 */ if (p && p.gadgetGuardUntil && Date.now() < p.gadgetGuardUntil) mult *= p.gadgetGuardMult || 1; // 가젯(중간의 질주 보호막): 받는 피해 감소
  return mult;
}
// 기본공격이 적중했을 때 궁극기 게이지와 하이퍼 차지 게이지를 함께 채움
function chargeGauges(shooter, chargeScale = 1) {
  if (shooter.isCompanion) return; // [밸런스] 당황의 AI 짝꿍은 궁극기/하이퍼 게이지를 채울 수 없음
  // 하이퍼 차지 발동 중 궁극기 충전량 증가 (모카): hyper.ultimateChargeMultiplier 배
  const hyperActive = shooter.hasHyper && shooter.hyperUntil && Date.now() < shooter.hyperUntil;
  const ultGain = chargeScale * shooter.ultimateChargePerHit * (shooter.gearUltChargeMult || 1) * (hyperActive && shooter.hyper && shooter.hyper.ultimateChargeMultiplier ? shooter.hyper.ultimateChargeMultiplier : 1) * (hyperActive && shooter.buffyHyperUltChargeMult ? shooter.buffyHyperUltChargeMult : 1) * (shooter.modUltCharge || 1);
  shooter.ultimateCharge = Math.min(shooter.ultMaxCharge || 100, shooter.ultimateCharge + ultGain);
  // 하이퍼 차지 게이지: 궁극기보다 적게 차고(chargeMultiplier × 전체 보너스), 발동 중에는 충전되지 않음
  if (shooter.hasHyper && !hyperActive) {
    const mult = (shooter.hyper && shooter.hyper.chargeMultiplier != null ? shooter.hyper.chargeMultiplier : 1) * HYPER_CHARGE_BONUS;
    shooter.hyperCharge = Math.min(100, (shooter.hyperCharge || 0) + chargeScale * shooter.ultimateChargePerHit * mult);
  }
}

// 하이퍼 차지가 발동 중인지
// 버피(기본공격, 보들보들 민물고기): 기본공격이 적을 맞히면 즉시 체력 회복 (최대 체력 초과 불가, 회복 기어 적용). 공격 한 번에 한 번만 호출됨
function buffyBasicHitHeal(match, p) { buffyHealSelf(match, p, p.buffyBasicHitHeal); }
function buffyHealSelf(match, p, amount) {
  if (!p || !p.alive || !(amount > 0)) return;
  const hpBefore = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + amount * (p.gearHealMult || 1));
  const gained = Math.round(p.hp - hpBefore);
  if (gained > 0) {
    effectIdCounter += 1;
    match.effects.push({ id: effectIdCounter, type: 'healPlus', x: p.x, y: p.y, amount: gained, ownerId: p.id, life: 0.8, maxLife: 0.8 });
  }
}
function hyperActiveOf(p) { return !!(p && p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil); }
// 적에게 준 피해 중 체력으로 회복하는 비율: 기어 '흡수' + 하이퍼 차지(보들보들 민물고기: 발동 중 50%)
function lifestealFracOf(p) { return (p.gearLifesteal || 0) + (hyperActiveOf(p) && p.hyper.lifesteal ? p.hyper.lifesteal : 0); }
// 탄창 재장전 진행도를 fraction(0.25 = 탄창 0.25개)만큼 즉시 채움. 진행도가 1개 분량을 넘으면 탄창이 1개 차오름 (탄창이 가득 차 있거나 한꺼번에 재장전하는 캐릭터(시스템)는 해당 없음)
function addReloadProgress(p, fraction) {
  if (!p || p.reloadAllAtOnce || p.ammo >= p.maxAmmo) return;
  const regenSec = p.ammoRegenSeconds || AMMO_REGEN_SECONDS;
  p.ammoRegenElapsed = (p.ammoRegenElapsed || 0) + regenSec * fraction;
  while (p.ammoRegenElapsed >= regenSec && p.ammo < p.maxAmmo) { p.ammo += 1; p.ammoRegenElapsed -= regenSec; }
  if (p.ammo >= p.maxAmmo) p.ammoRegenElapsed = 0;
}
// 닭/터렛/보스 같은 구조물에 피해를 줄 때 쓰는 공용 함수. 체력을 깎고, '보스'를 때렸을 때만 플레이어를 때릴 때와 같은 효과를 적용한다:
//  - 기어 '흡수': 준 피해의 일부를 회복 (지속 피해는 noLifesteal 로 제외)
//  - 궁극기/하이퍼 차지 게이지 충전 (charge: true 일 때. 가젯/궁극기/지속 피해는 플레이어를 때릴 때처럼 충전하지 않음)
// 일반 닭/터렛은 예전처럼 체력만 깎임 (동작 변화 없음)
function hitChicken(match, target, damage, shooterId, { charge = false, chargeScale = 1, noLifesteal = false } = {}) {
  const before = target.hp;
  target.hp -= damage;
  if ((target.boss || target.isGate) && damage > 0) { // 통계: 문과 보스에게 준 피해 (당황의 AI 짝꿍이 준 건 주인 몫)
    let attacker = match.players[shooterId];
    if (attacker && attacker.isCompanion) attacker = match.players[attacker.ownerId];
    recordDamage(match, attacker, target, Math.min(damage, Math.max(0, before)), false);
  }
  if (!target.boss || !(damage > 0)) return;
  const shooter = match.players[shooterId];
  if (!shooter || shooter.team === target.team) return;
  if (!noLifesteal && lifestealFracOf(shooter) > 0 && shooter.alive) {
    const dealt = Math.min(damage, Math.max(0, before));
    shooter.hp = Math.min(shooter.maxHp, shooter.hp + Math.round(dealt * lifestealFracOf(shooter) * (shooter.gearHealMult || 1)));
  }
  if (shooter.alive && hyperActiveOf(shooter) && shooter.hyper.hitReloadAmmo > 0) addReloadProgress(shooter, shooter.hyper.hitReloadAmmo); // 하이퍼 차지(보들보들 민물고기): 보스에게 피해를 줘도 탄창 즉시 재장전
  if (charge) chargeGauges(shooter, chargeScale);
}

// 총알이 대상에게 줄 기본 피해: 비율형 총알(하트)은 대상의 현재 체력 + 보호막의 비율, 그 외는 고정 피해
// 적을 맞혀도 사라지지 않고 계속 날아가면서 대상마다 한 번씩 피해를 주는 총알인지: 부메랑 / 튕기는 고추 / 관통형 광역 총알(시스템의 3번째 소용돌이).
// (띄우기 소용돌이(launchDuration)는 따로 처리하므로 제외)
function isPiercingDamageBullet(b) {
  return !!(b.boomerang || b.bounce || (b.pierceTargets && !(b.launchDuration > 0)));
}

function bulletDamageFor(b, target) {
  // 문지기 모드의 문: 비율형 총알(진우Park의 하트)은 비율 대신 고정 피해 (처형 판정도 문에는 적용하지 않음)
  if (target.isGate && b.currentHpRatio > 0) return JINWOOPARK_GATE_DAMAGE;
  // 처형: 현재 체력이 기준 이하면 보호막까지 뚫고 확실히 죽을 만큼의 피해를 줌
  if (b.executeBelowHp > 0 && (target.hp || 0) <= b.executeBelowHp) return (target.hp || 0) + (target.shieldHp || 0) + 1;
  if (b.currentHpRatio > 0) return Math.max(1, b.minHitDamage || 0, Math.round(((target.hp || 0) + (target.shieldHp || 0)) * b.currentHpRatio)); // 최소 피해 적용 (진우Park)
  if (b.closeRange && Math.hypot(b.x - b.originX, b.y - b.originY) < b.closeRange.distance) return b.damage * b.closeRange.damageMultiplier; // 가까운 거리 피해 감소
  if (b.distScale) { // 거리 비례 피해 (구지): 날아간 거리 / 사거리 비율만큼 최소 -> 최대 피해로 커짐
    const ratio = Math.max(0, Math.min(1, Math.hypot(b.x - b.originX, b.y - b.originY) / b.distScale.range));
    return roundTo(b.distScale.min + (b.distScale.max - b.distScale.min) * ratio, 5);
  }
  if (b.bounced && b.bounceDamageMult > 1) return roundTo(b.damage * b.bounceDamageMult, 5); // 버피(기본공격): 벽에 튕긴 뒤 맞으면 추가 피해
  if (b.edgeFlat && b.maxLife > 0 && b.life <= b.maxLife * (1 - b.edgeFlat.from)) return b.damage + b.edgeFlat.add; // 버피(짭새): 사거리 끝 추가 피해
  if (b.edgeBonus && b.maxLife > 0 && b.life <= b.maxLife * (1 - b.edgeBonus.from)) return roundTo(b.damage * b.edgeBonus.mult, 5); // 스타파워(수 '원거리 사수'): 사거리 끝에서 맞으면 추가 피해
  return b.damage;
}

// 어준 마스크의 궁극기: 대상을 seconds초 동안 마스크에 가둔다.
// 공격/재장전/이동/스킬 불가(stunnedUntil) + 모든 피해/밀침/상태이상 무시(invincibleUntil). 하던 돌진/선딜/충전/잡기는 끊긴다.
function isMasked(p, now = Date.now()) { return !!(p && p.maskedUntil && now < p.maskedUntil); }
function maskTarget(match, target, seconds) {
  if (target.invincibleUntil && Date.now() < target.invincibleUntil) return; // 리스폰 무적/이미 갇힌 대상에게는 효과 없음
  if (target.isGate) return; // 문지기 모드의 문은 가둘 수 없음 (무적이 되면 안 됨)
  const until = Date.now() + seconds * 1000;
  target.maskedUntil = until;
  target.invincibleUntil = until;
  target.stunnedUntil = Math.max(target.stunnedUntil || 0, until);
  if (target.pushDash) endPushDash(match, target);
  target.dashing = false;
  target.dashTimeLeft = 0;
  target.knockbackTimeLeft = 0;
  target.chargeStartAt = 0;
  target.chargeRatio = 0;
  target.windupUntil = 0;
  target.windupId = (target.windupId || 0) + 1;
  target.comboDashId = (target.comboDashId || 0) + 1;
  target.stabUntil = 0;
  if (target.grab) {
    releaseGrabbed(match, target, target.grab.targetId ? match.players[target.grab.targetId] : null);
    target.grab = null;
  }
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'stoneBurst', x: target.x, y: target.y, angle: 0, spread: 360, life: 0.35, maxLife: 0.35 });
}

// 스프레이 구름: 같은 대상을 interval초 간격으로 최대 maxHits번까지만 맞힘
function sprayTryHit(b, key, now = Date.now()) {
  const h = b.sprayHits[key] || { n: 0, at: 0 };
  if (h.n >= b.spray.maxHits || now - h.at < b.spray.interval * 1000 - 10) return false;
  b.sprayHits[key] = { n: h.n + 1, at: now };
  return true;
}

// 어준 마스크: 내가 뿌린 스프레이 구름이 하나라도 남아 있는 동안은 다시 공격하거나 재장전할 수 없음
function sprayCloudsActive(match, p) {
  if (!p || !p.basic || !p.basic.spray) return false;
  for (const b of match.bullets) if (b.spray && b.ownerId === p.id) return true;
  return false;
}

// 스프레이의 근거리 사각지대: 발사한 위치에서 minDistance(px)보다 가까운 대상에게는 구름이 닿아도 피해가 없음
function sprayTooClose(b, target) {
  return Math.hypot(target.x - b.originX, target.y - b.originY) < (b.spray.minDistance || 0);
}

// 시스템의 궁극기: 대상을 duration초 동안 하늘로 띄운다. 이 동안은 기절과 같이 조작 불가 + 모든 피해/총알 무시이고,
// 시간이 끝나(땅에 떨어지)면 updateMatch가 landDamage 피해를 준다.
function launchTarget(match, target, b) {
  if (!target.alive || target.leaping || target.airborneTimeLeft > 0) return;
  if (target.invincibleUntil && Date.now() < target.invincibleUntil) return; // 무적이면 띄워지지 않음
  const total = b.launchDuration;
  target.airborneTotal = total;
  target.airborneTimeLeft = total;
  target.airborneLandDamage = b.landDamage;
  target.airborneLandStun = b.landStun || 0; // 착지 후 추가 기절 시간(초)
  target.airborneBy = b.ownerId;
  target.airborneStunUntil = Date.now() + total * 1000;
  target.stunnedUntil = target.airborneStunUntil;
  target.dashing = false; // 돌진/선딜 중이었다면 끊김
  target.windupUntil = 0;
  target.windupId = (target.windupId || 0) + 1;
}

// 은신: seconds 초 동안 적에게 보이지 않는 상태가 됨 (다시 은신하면 마지막 은신 기준으로 끝남)
function startStealth(match, p, seconds) {
  p.invisible = true;
  p.stealthId = (p.stealthId || 0) + 1;
  const myStealthId = p.stealthId;
  const stealthTargetId = p.id;
  setTimeout(() => {
    const m = matches[match.id];
    if (!m) return;
    const player = m.players[stealthTargetId];
    if (!player) return;
    if (player.stealthId !== myStealthId) return; // 이미 새 은신/리스폰으로 대체된 타이머는 무시
    player.invisible = false;
    player.stealthStrikeReady = false; // 은신이 끝나면 '첫 기본공격' 보너스도 사라짐
  }, seconds * 1000);
}
// 물이나 덤불 위에 있으면 재장전이 spec.ammoRegenSecondsInTerrain 초로 느려지도록 배율(기본 재장전 시간 / 지형 재장전 시간)을 돌려줌 (보들보들 민물고기)
function terrainReloadMult(match, p) {
  if (!(p.ammoRegenSecondsInTerrain > 0)) return 1;
  const onTerrain = match.walls.some((w) => w.isWater && pointInRect(p.x, p.y, w)) || isInBush(match.bushes, p.x, p.y);
  return onTerrain ? (p.ammoRegenSeconds || AMMO_REGEN_SECONDS) / p.ammoRegenSecondsInTerrain : 1;
}
// [밸런스] 보들보들 민물고기 '암습': 은신 후 첫 기본공격이 맞힌 적의 '현재 체력' 비례 추가 피해.
// 추가 피해량은 기본 피해를 주기 '전'의 현재 체력으로 계산하고(stealthStrikeExtra), 기본 피해 뒤에 고정 피해로 한 번 더 줌(applyStealthStrike).
// 관통 돌진이면 지나간 적마다, 점프 착지면 범위 안의 적마다 각각 적용. 문(isGate)에는 적용하지 않음.
function stealthStrikeExtra(target, pct) {
  if (!(pct > 0) || !target || target.isGate) return 0;
  return Math.max(0, Math.round(Math.max(0, target.hp) * pct));
}
function applyStealthStrike(match, p, target, extra) {
  if (!(extra > 0) || !target || !target.alive || match.over) return;
  applyDamage(match, target, extra, p.id, { chargeShooter: false, exact: true });
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'stealthStrike', x: target.x, y: target.y, life: 0.6, maxLife: 0.6 });
}
// 기어 '파죽지세': 기본공격을 할 때마다 호출. 직전 기본공격 후 0.5초 안이면 이번 공격에 추가 피해가 붙음 (이전 공격이 빗나갔어도 상관없음)
function markBasicAttack(p, now) {
  p.gearChainOn = p.gearChainBonus > 0 && p.lastBasicAttackAt > 0 && now - p.lastBasicAttackAt <= GEAR_CHAIN_WINDOW_MS;
  p.lastBasicAttackAt = now;
  if (p.buffyBasicSpeedMult > 1) p.buffySpeedUntil = now + (p.buffyBasicSpeedSec || 0.2) * 1000; // 버피(기본공격): 공격 후 잠깐 이동속도 증가
}
// chain 이 true 인 공격의 피해 배율 (한 번만 곱해지므로 연속 공격해도 20%만 증가)
function gearChainMult(shooter, chain) {
  return chain && shooter && shooter.gearChainBonus > 0 ? 1 + shooter.gearChainBonus : 1;
}

// noLifesteal: true 이면 기어 '흡수'가 발동하지 않음 (원효대사 물웅덩이 / 여똥이 똥가루 / 엑헤 흰자 같은 지속 피해용)
// ===== 경기 통계: 준 피해 / 받은 피해 / 처치 (경기가 끝날 때 클라이언트로 보냄) =====
// 터렛 목록의 물체(문/상자/터렛/토템) 체력을 깎는 공통 함수. 문에 준 피해는 여기서 통계에 기록
function hurtObject(match, obj, amount, attackerId) {
  const before = obj.hp;
  obj.hp -= amount;
  if (!obj.isGate || !(amount > 0)) return;
  let attacker = match.players[attackerId];
  if (attacker && attacker.isCompanion) attacker = match.players[attacker.ownerId]; // 당황의 AI 짝꿍은 주인 몫
  recordDamage(match, attacker, obj, Math.min(amount, Math.max(0, before)), false);
}
function statOf(match, p) {
  const all = match.stats || (match.stats = {});
  return all[p.id] || (all[p.id] = { id: p.id, name: p.name, team: p.team, dealt: 0, taken: 0, kills: 0, gate: 0, zoneMs: 0 });
}
function recordDamage(match, shooter, target, amount, killed) {
  if (!(amount > 0)) return;
  if (target && !target.isCompanion && !target.isGate && !target.minion) statOf(match, target).taken += amount;
  if (shooter && !shooter.isCompanion && !shooter.minion && (!target || shooter.team !== target.team)) {
    const s = statOf(match, shooter);
    s.dealt += amount;
    if (target && target.isGate) s.gate += amount; // 문지기: 문에 준 피해 (준 피해에도 포함)
    if (killed && target && !target.isCompanion && !target.isGate) s.kills += 1;
  }
}
function matchStats(match) {
  for (const p of Object.values(match.players || {})) if (!p.isCompanion && !p.isGate && !p.minion) statOf(match, p); // 피해가 0인 참가자도 표시
  const gateMode = match.gameMode === 'gatekeeper';
  return Object.values(match.stats || {}).map((s) => ({ ...s, dealt: Math.round(s.dealt), taken: Math.round(s.taken), gate: gateMode ? Math.round(s.gate) : null, zoneSec: match.gameMode === 'zonekeeper' ? Math.round(s.zoneMs / 100) / 10 : null }));
}

function applyDamage(match, target, damage, shooterId, { chargeShooter, chain, noLifesteal, chargeScale, exact, maskBurn } = {}) {
  if (!target.alive || match.over) return;
  if (target.leaping) return; // 점프 중(모카 궁극기)에는 모든 피해 무시
  if (target.airborneTimeLeft > 0) return; // 하늘에 떠 있는 동안(시스템 궁극기)에도 모든 피해 무시 (착지 피해는 airborneTimeLeft를 0으로 만든 뒤 적용)
  if (!maskBurn && target.invincibleUntil && Date.now() < target.invincibleUntil) return; // 무적 상태(슈의 가젯)면 피해/궁극기 충전 모두 무시

  { const sh0 = match.players[shooterId]; if (sh0 && sh0.isCompanion && sh0.ownerId && match.players[sh0.ownerId]) shooterId = sh0.ownerId; } // 당황의 AI 짝꿍이 낸 피해/킬은 주인(사람)의 것
  const shooter = match.players[shooterId];
  damage = exact ? Math.round(damage) : Math.round(damage * getDamageMultiplier(shooter) * gearChainMult(shooter, chain) * getDamageTakenMultiplier(target)); // 공격력 증가(보배 가젯/하이퍼 차지) + 받는 피해 감소(하이퍼 차지) 효과 적용

  if (damage > 0) target.lastHitAt = Date.now(); // 재생 보호막 기어: 보호막이 막은 피해도 '피해를 입은 것'으로 침

  const rawDamage = damage; // 통계용 (보호막이 막은 양 포함)
  // 보호막(슈의 가젯): 남은 보호막 수치만큼 피해를 대신 흡수하고, 넘치는 피해만 체력에 적용
  if (target.shieldHp > 0) {
    const absorbed = Math.min(target.shieldHp, damage);
    target.shieldHp -= absorbed;
    damage -= absorbed;
  }
  recordDamage(match, shooter, target, rawDamage - damage + Math.min(damage, Math.max(0, target.hp)), damage >= target.hp);

  if (damage > 0) {
    // 기어 '희생 정신': 실제로 잃은 체력(보호막이 막은 만큼 제외)에 비례해 궁극기 게이지가 참
    if (target.gearSacrificeCharge > 0 && target.maxHp > 0 && !target.isGate && !target.isCompanion) {
      const lost = Math.min(damage, Math.max(0, target.hp));
      target.ultimateCharge = Math.min(target.ultMaxCharge || 100, (target.ultimateCharge || 0) + (lost / target.maxHp) * 100 * target.gearSacrificeCharge);
    }
    const hpBeforeHit = target.hp;
    target.hp -= damage;
    // 기어 '흡수': 적에게 실제로 들어간 피해(보호막이 막은 만큼, 남은 체력을 넘는 만큼은 제외)의 일부를 회복. 지속 피해(noLifesteal)는 제외
    if (!noLifesteal && shooter && lifestealFracOf(shooter) > 0 && shooter.alive && shooter.id !== target.id && shooter.team !== target.team && !target.isGate) {
      const dealt = Math.min(damage, Math.max(0, hpBeforeHit));
      shooter.hp = Math.min(shooter.maxHp, shooter.hp + Math.round(dealt * lifestealFracOf(shooter) * (shooter.gearHealMult || 1)));
    }
    // 하이퍼 차지(보들보들 민물고기): 발동 중 적에게 피해를 줄 때마다 탄창을 즉시 조금씩 재장전
    if (shooter && shooter.alive && shooter.id !== target.id && shooter.team !== target.team && !target.isGate && hyperActiveOf(shooter) && shooter.hyper.hitReloadAmmo > 0) addReloadProgress(shooter, shooter.hyper.hitReloadAmmo);
    // 스타파워(꽈리 '죽기 살기'): 살아남은 채로 체력이 10% 이하가 되면 즉시 잠깐 이동속도 증가 (체력이 그 비율을 넘게 회복한 뒤 다시 내려가면 또 발동)
    if (target.starPanicSpeedBonus > 0 && !target.starPanicUsed && target.hp > 0 && target.hp <= target.maxHp * target.starPanicRatio) {
      target.starPanicUsed = true;
      target.starPanicUntil = Date.now() + target.starPanicSec * 1000;
    }
    // 기어 '붕대': 살아남은 채로 체력이 20% 이하가 되면 즉시 회복 (목숨당 1번)
    if (target.gearBandageHeal > 0 && !target.bandageUsed && target.hp > 0 && target.hp <= target.maxHp * GEAR_BANDAGE_RATIO) {
      target.bandageUsed = true;
      target.hp = Math.min(target.maxHp, target.hp + target.gearBandageHeal * (target.gearHealMult || 1));
    }
    target.lastDamageAt = Date.now(); // 무피격 회복 타이머 초기화 (보호막이 전부 막은 피해는 체력 회복을 끊지 않음)
  }

  // 공격이 적중했으면(보호막이 막았더라도) 궁극기 게이지는 충전됨
  if (shooter && chargeShooter) {
    chargeGauges(shooter, chargeScale == null ? 1 : chargeScale);
  }

  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    // 버피(하이퍼차지, 꽈리): 하이퍼 차지 발동 중 적을 처치하면 즉시 탄창을 모두 재장전 (재장전 진행도도 초기화)
    if (shooter && shooter.alive && shooter.id !== target.id && shooter.team !== target.team && shooter.buffyHyperKillReload && shooter.hasHyper && shooter.hyper && shooter.hyperUntil && Date.now() < shooter.hyperUntil) {
      shooter.ammo = shooter.maxAmmo;
      shooter.ammoRegenElapsed = 0;
    }
    // 스타파워(모카): 적(플레이어)을 처치하면 즉시 체력 회복 (최대 체력 초과 불가, 회복 기어 적용). 당황의 짝꿍/보신이 소환한 AI 는 처치로 치지 않음
    if (shooter && shooter.alive && shooter.killHealAmount > 0 && shooter.id !== target.id && shooter.team !== target.team && !target.isCompanion && !target.minion) {
      const hpBeforeKill = shooter.hp;
      shooter.hp = Math.min(shooter.maxHp, shooter.hp + shooter.killHealAmount * (shooter.gearHealMult || 1));
      const gainedKillHp = Math.round(shooter.hp - hpBeforeKill);
      if (gainedKillHp > 0) {
        effectIdCounter += 1;
        match.effects.push({ id: effectIdCounter, type: 'healPlus', x: shooter.x, y: shooter.y, amount: gainedKillHp, ownerId: shooter.id, life: 0.8, maxLife: 0.8 });
      }
    }
    if (match.training && target.isDummy) { // 훈련장 허수아비: 점수/승패/목숨 없이, 3초 뒤 서 있던 자리에서 풀 체력으로 부활 (그동안 체력 회복 없음)
      const dummyId = target.id;
      setTimeout(() => {
        const m = matches[match.id];
        if (!m || m.over) return; // 연습을 끝내고 나간 경우
        const dummy = m.players[dummyId];
        if (!dummy) return;
        respawnPlayer(m, dummy, 0); // 풀 체력 + 상태 초기화 (무적 시간 없음)
        dummy.x = dummy.dummyHomeX; // 팀 리스폰 위치가 아니라 원래 서 있던 자리로 되돌림
        dummy.y = dummy.dummyHomeY;
      }, RESPAWN_DELAY);
      return;
    }
    if (target.isCompanion) { killBossMinion(match, target); return; } // 당황의 짝꿍: 쓰러져도 사망 판정/점수 없음
    if (target.characterId === 'danghwang') removeCompanions(match, target.id); // 당황 본인이 죽으면 짝꿍도 함께 사라짐
    if (target.minion) { killBossMinion(match, target); return; } // 보신이 소환한 AI: 목숨/리스폰/점수 없이 쓰러지면 사라짐
    creditPassKill(match, shooter, target); // 🎫 짭브롤 패스: 사람 vs 사람 킬만 누적
    if (shooter && shooter.id !== target.id) { // 처치 알림: 같은 경기의 모든 화면에 보냄
      const info = (pl) => ({ id: pl.id, team: pl.team, name: pl.name, character: (CHARACTERS[pl.characterId] || {}).name || '' });
      io.to(match.id).emit('killFeed', { killer: info(shooter), victim: info(target) });
    }
    if (match.duelMode) { onDuelDeath(match, target, shooter); return; } // 듀얼: 다음 캐릭터가 이어서 싸우거나, 3개를 모두 잃으면 패배
    if (match.gameMode === 'showdown') { onShowdownDeath(match, target, shooter); return; } // 쏘우다운: 부활 없음. 순위 확정 + 드링크 절반 떨굼
    if (match.boss) { // 보스전: 죽을 때마다 목숨이 하나 줄고, 다 쓰면 패배 (남아 있으면 아래 일반 부활 처리로 3초 뒤 부활)
      target.lives = (target.lives || 0) - 1;
      match.bossLives = Math.max(0, target.lives);
      if (target.lives <= 0) { finishBossMatch(match, false); return; }
    }
    if (match.gameMode === 'gemgrab') dropGems(match, target); // 쨍그랩: 가지고 있던 보석을 모두 떨구고 죽음

    if (shooter) {
      shooter.score += 1;
      match.teamScore[shooter.team] += 1;
    }

    // 먼저 팀 누적 킬 수가 승리 점수에 도달하면 즉시 매치 종료 (1:1은 곧 개인 킬 수와 동일)
    if (shooter && match.gameMode === 'knockout' && !match.roundsActive && match.teamScore[shooter.team] >= match.winScore) {
      match.over = true;
      io.to(match.id).emit('matchOver', { stats: matchStats(match),
        reason: 'scoreLimit',
        winnerTeam: shooter.team,
        teamScore: match.teamScore,
        coinReward: match.ai ? (shooter.isBot ? 0 : aiDifficultyOf(match.aiDifficulty).coinReward) : (MODES[match.mode].coinReward || 0),
        ai: !!match.ai,
        aiDifficultyName: match.ai ? aiDifficultyOf(match.aiDifficulty).name : undefined,
        aiTrophyReward: match.ai && !shooter.isBot ? aiDifficultyOf(match.aiDifficulty).trophyReward : 0, // AI 대결 승리로 받는 고정 트로피 (진 경우 0)
      });
      settleMatch(match, shooter.team, 'scoreLimit');
      setTimeout(() => endMatch(match.id), MATCH_CLEANUP_DELAY_MS);
      return;
    }

    if (match.roundsActive) { // 녹아우 라운드제: 이번 라운드가 끝날 때까지 부활하지 못함. 한 팀이 전멸했으면 라운드 종료
      checkRoundEnd(match, shooter ? shooter.team : null);
      return;
    }

    const deadId = target.id;
    setTimeout(() => {
      const m = matches[match.id];
      if (!m || m.over) return; // 이미 매치가 끝났거나 정리된 경우
      const respawned = m.players[deadId];
      if (!respawned) return; // 이미 접속 해제한 경우
      respawnPlayer(m, respawned, RESPAWN_INVINCIBLE_MS);
      respawned.ammo = Math.min(1, respawned.maxAmmo); // 쓰러졌다가 부활하면 탄창 1개로 시작 (나머지는 평소처럼 재장전)
    }, RESPAWN_DELAY);
  }
}

// ===== 🔁 듀얼 (릴레이) =====
// 클라이언트가 보낸 캐릭터 순서를 서버가 검증: 정확히 3개, 서로 다름, 존재하는 캐릭터, 내가 잠금해제한 캐릭터. 통과하면 id 배열, 아니면 null
function validDuelLineupIds(socket, raw) {
  const size = MODES.duel.lineupSize;
  const ids = Array.isArray(raw) ? raw.slice(0, size + 1) : [];
  if (ids.length !== size || new Set(ids).size !== size || ids.some((id) => typeof id !== 'string' || !CHARACTERS[id] || !socket.data.unlocked.has(id))) return null;
  return ids;
}
// 서버 저장소에서 캐릭터마다 레벨/스킨/하이퍼/기어/트로피를 읽어 라인업을 만든다 (실패하면 null)
async function loadDuelLineup(userKey, ids) {
  try {
    const u = await db.findUser(userKey);
    if (!u) return null;
    return ids.map((characterId) => ({ characterId, trophies: (u.trophies && u.trophies[characterId]) || 0, level: levelOf(u, characterId), skin: equippedSkinOf(u, characterId), hyper: hasHyper(u, characterId), gear: gearBonusOf(u, characterId) }));
  } catch (e) {
    console.error('듀얼 캐릭터 정보 조회 실패', userKey, e);
    return null;
  }
}
const DUEL_SWAP_DELAY_MS = 2000;       // 캐릭터가 쓰러진 뒤 다음 캐릭터가 나오기까지 (그동안 쓰러진 자리에서 사라짐)
const DUEL_SWAP_INVINCIBLE_MS = 2000;  // 다음 캐릭터가 나온 직후 무적 시간
// 듀얼에서 캐릭터가 쓰러졌을 때: 다음 캐릭터가 있으면 잠시 뒤 교체, 없으면 그 사람이 패배
function onDuelDeath(match, target, shooter) {
  const d = match.duel && match.duel[target.id];
  if (!d || match.over) return;
  d.index += 1;
  const left = d.lineup.length - d.index;
  io.to(match.id).emit('duelDown', { playerId: target.id, name: target.name, characterName: target.characterName, left, total: d.lineup.length });
  if (left <= 0) { // 마지막 캐릭터까지 쓰러짐 -> 상대 승리
    match.over = true;
    const winnerTeam = target.team === 'A' ? 'B' : 'A';
    io.to(match.id).emit('matchOver', { stats: matchStats(match),
      reason: 'duelEnd',
      winnerTeam,
      teamScore: match.teamScore,
      coinReward: match.ai ? (target.isBot ? aiDifficultyOf(match.aiDifficulty).coinReward : 0) : (MODES.duel.coinReward || 0), // AI 듀얼: 내가 이기면 AI전 코인
      ai: !!match.ai,
      aiDifficultyName: match.ai ? aiDifficultyOf(match.aiDifficulty).name : undefined,
      aiTrophyReward: 0,
    });
    settleMatch(match, winnerTeam, 'duelEnd');
    setTimeout(() => endMatch(match.id), MATCH_CLEANUP_DELAY_MS);
    return;
  }
  const deadId = target.id;
  setTimeout(() => swapDuelCharacter(match.id, deadId), DUEL_SWAP_DELAY_MS);
}

// 다음 캐릭터로 교체: 같은 플레이어(소켓/이름/팀/점수)는 그대로 두고, 캐릭터와 관련된 모든 상태를 새 캐릭터 기준으로 새로 만든다. 상대의 체력은 그대로 이어짐
function swapDuelCharacter(matchId, playerId) {
  const m = matches[matchId];
  if (!m || m.over) return;
  const p = m.players[playerId];
  const d = m.duel && m.duel[playerId];
  if (!p || !d) return;
  const c = d.lineup[d.index];
  if (!c) return;
  const prevUltCharge = p.ultimateCharge || 0; // 쓰러진 캐릭터의 게이지 (아래에서 새 캐릭터에게 이어줌)
  const prevHyperCharge = p.hyperCharge || 0;
  const keep = { score: p.score, spawnSlot: p.spawnSlot };
  if (p.isBot) keep.isBot = true; // AI 듀얼: AI 표시도 새 캐릭터에 그대로 이어짐 (클라이언트 표시/AI 보상 판정에 쓰임)
  m.stations = (m.stations || []).filter((s) => s.ownerId !== p.id);
  const fresh = buildPlayer(p.id, p.name, c.characterId, p.team, teamSpawnPoint(m.walls, p.team, p.spawnSlot || 0, MODES[m.mode].teamSize), c.level, c.skin, c.hyper, c.gear);
  for (const k of Object.keys(p)) delete p[k]; // 이전 캐릭터의 상태가 하나도 남지 않도록 비우고 새로 채움 (같은 객체라서 다른 곳의 참조는 유지됨)
  // 듀얼: 쓰러진 캐릭터의 궁극기/하이퍼차지 게이지는 다음 캐릭터가 그대로 이어받음 (다음 캐릭터가 모을 수 있는 최대치를 넘으면 최대치로, 하이퍼차지가 없는 캐릭터면 이어받지 않음)
  keep.ultimateCharge = Math.min(prevUltCharge, fresh.ultMaxCharge || 100);
  if (fresh.hasHyper) keep.hyperCharge = Math.min(prevHyperCharge, 100);
  Object.assign(p, fresh, keep);
  respawnPlayer(m, p, DUEL_SWAP_INVINCIBLE_MS);
  io.to(m.id).emit('duelSwap', { playerId: p.id, name: p.name, team: p.team, index: d.index, left: d.lineup.length - d.index, total: d.lineup.length, characterId: p.characterId, characterName: p.characterName });
}

// 쓰러졌던(또는 라운드가 바뀌는) 플레이어를 자기 팀 시작 위치에 풀 체력/초기 상태로 되돌린다. 리스폰과 라운드 시작이 함께 쓴다.
function respawnPlayer(m, respawned, invincibleMs) {
  const spawn = teamSpawnPoint(m.walls, respawned.team, respawned.spawnSlot || 0, MODES[m.mode].teamSize); // 자기 팀 쪽(A=위, B=아래) 고정 위치에서 리스폰
  respawned.x = spawn.x;
  respawned.y = spawn.y;
  respawned.hp = respawned.maxHp;
  respawned.lastHitAt = Date.now(); // 재생 보호막 기어: 리스폰 후 5초 동안 피해를 입지 않으면 보호막이 다시 생김
  respawned.fullHpSince = Date.now();
  respawned.starPanicUsed = false; respawned.starPanicUntil = 0; // 스타파워(꽈리 '죽기 살기'): 부활하면 다시 사용 가능
  respawned.bandageUsed = false; // 기어 '붕대': 부활하면 다시 사용 가능
  respawned.alive = true;
  respawned.invisible = false;
  respawned.stealthId = (respawned.stealthId || 0) + 1; // 진행 중이던 은신 타이머를 무효화
  respawned.stealthStrikeReady = false;
  respawned.dashing = false;
  respawned.pushDash = null;
  respawned.stationRide = null;
  respawned.ropeSmash = null;
  respawned.carriedBy = null;
  respawned.dashTimeLeft = 0;
  respawned.dashHitIds = [];
  respawned.stunnedUntil = 0;
  respawned.maskedUntil = 0;
  respawned.airborneTimeLeft = 0; // 하늘에 떠 있던 상태도 초기화
  respawned.airborneLandStun = 0;
  respawned.comboDashId = (respawned.comboDashId || 0) + 1; // 예약돼 있던 시스템의 돌진도 취소
  respawned.windupUntil = 0; // 진행 중이던 공격 선딜도 취소
  respawned.windupId = (respawned.windupId || 0) + 1;
  respawned.invincibleUntil = Date.now() + invincibleMs; // 리스폰 직후 3초 동안 무적
  respawned.reflectUntil = 0;    // 반사 방어막도 초기화
  respawned.shieldHp = 0;        // 리스폰 시 보호막도 초기화
  respawned.shieldMax = 0;
  respawned.reloadBoostUntil = 0;
  respawned.rageUntil = 0;
  respawned.rollRatio = 0; respawned.rollDirX = 0; respawned.rollDirY = 0; respawned.rollHitAt = {}; respawned.ventUntil = 0; respawned.overdriveUntil = 0; respawned.overdriveTakenMult = 1; // 지방이
  respawned.slowUntil = 0; // 버피 감속도 초기화
  respawned.toxic = null; respawned.toxicUntil = 0; // 고민의 중독
  respawned.starUltGuardUntil = 0; // 스타파워(해물파전 '바삭한 방어')
  respawned.buffySpeedUntil = 0; // 버피 이동속도 증가/임시 보호막도 초기화
  respawned.buffyShieldUntil = 0;
  respawned.buffyHitSpeedUntil = 0;
  respawned.buffyUltSpeedUntil = 0;
  respawned.buffyDashGuardUntil = 0; // 꽈리 버피(돌진 직후 피해 감소 / 쌈장 직후 이동속도)도 초기화
  respawned.buffyGadgetSpeedUntil = 0;
  respawned.buffyPushSpeedUntil = 0; // 엑헤 가젯 버피 이동속도 증가도 초기화
  respawned.buffyDelayGuardUntil = 0; // 중간 기본공격 버피 피해 감소도 초기화
  respawned.buffyAllHitUntil = 0;
  respawned.buffyAuraSlowUntil = 0;
  respawned.buffyShotHits = {};
  if (respawned.orbit && respawned.orbit.need > 0) { respawned.orbit.active = false; respawned.orbit.hits = 0; respawned.orbit.until = 0; } // 짭새: 죽으면 원이 사라지고 기본공격을 다시 맞혀야 생김
  respawned.speedBoostUntil = 0; // 리스폰 시 가젯 효과(이동속도 증가/충전/공격력 증가)도 초기화
  respawned.gadgetGuardUntil = 0;
  respawned.teamRegenUntil = 0; // 진정의 가젯 버피 회복도 초기화
  respawned.teamRegenNext = 0;
  respawned.chargingUntil = 0;
  respawned.damageBoostFrom = 0;
  respawned.damageBoostUntil = 0;
  respawned.hyperUntil = 0; // 하이퍼 차지 발동 중이었다면 해제 (게이지는 궁극기처럼 유지)
  respawned.hyperLeft = 0;
  respawned.wallPassUntil = 0;
  respawned.phaseSpeedUntil = 0;
  respawned.grab = null;
  respawned.grabbedBy = null;
  respawned.wallPass = false;
  respawned.ejecting = false;
  respawned.knockbackTimeLeft = 0;
  respawned.hop = null; respawned.hopLeft = 0;
  respawned.healCharges = 0; // 배추의 가젯 효과도 사망하면 사라짐
  respawned.chargeStartAt = 0; // 충전 중이던 공격도 초기화
  respawned.chargeRatio = 0;
  // 궁극기 게이지는 사망/리스폰 시에도 초기화하지 않고 그대로 유지함
  respawned.ammo = respawned.maxAmmo; // 기어 '큰 탄창'이면 4개로 리스폰
  respawned.ammoRegenElapsed = 0;
  respawned.lastDamageAt = Date.now();
}

// ===== 녹아우 라운드제 =====
function checkRoundEnd(match, killerTeam) { // 누가 죽을 때마다 호출: 한 팀이 전멸했으면 그 라운드를 끝낸다
  if (match.over || !match.roundsActive || match.roundEnding) return;
  const alive = { A: 0, B: 0 };
  for (const pid in match.players) { const pl = match.players[pid]; if (pl.alive && !pl.isCompanion) alive[pl.team] += 1; }
  if (alive.A > 0 && alive.B > 0) return;
  // 양 팀이 동시에 전멸했으면(드문 경우) 마지막으로 킬을 올린 쪽이 라운드 승리
  const winnerTeam = alive.A > 0 ? 'A' : alive.B > 0 ? 'B' : (killerTeam || (Math.random() < 0.5 ? 'A' : 'B'));
  endRound(match, winnerTeam);
}
// 독구름이 지금 맵 가장자리에서 안쪽으로 밀려온 거리(px). 0 이면 아직 없음. 라운드가 시작되는 시각(startsAt)만 기준이라 새 라운드마다 자동으로 처음부터 다시 시작됨
function poisonInset(match, now) {
  if (!match.poisonOn || match.over || match.roundEnding) return 0;
  const t = (now - (match.startsAt + (match.poisonStartMs != null ? match.poisonStartMs : POISON_START_MS))) / 1000;
  return t <= 0 ? 0 : Math.min(match.poisonMaxInset || POISON_MAX_INSET, t * (match.poisonSpeed || POISON_SPEED));
}
function updatePoison(match, dt, now) { // 독구름에 몸이 닿아 있는 플레이어에게 피해 (공격력/피해감소 배율은 무시하는 고정 피해, 보호막은 평소처럼 먼저 소모)
  const inset = poisonInset(match, now);
  if (inset <= 0) return;
  for (const pid in match.players) {
    if (match.over || match.roundEnding) return;
    const p = match.players[pid];
    if (!p.alive) continue;
    const touching = p.x - PLAYER_RADIUS < inset || p.x + PLAYER_RADIUS > ARENA_WIDTH - inset || p.y - PLAYER_RADIUS < inset || p.y + PLAYER_RADIUS > ARENA_HEIGHT - inset;
    if (!touching) continue;
    p.poisonAcc = (p.poisonAcc || 0) + dt;
    while (p.poisonAcc >= POISON_TICK_S && p.alive && !match.over && !match.roundEnding) {
      p.poisonAcc -= POISON_TICK_S;
      applyDamage(match, p, p.maxHp * POISON_DAMAGE_PER_SEC * POISON_TICK_S, null, { exact: true, noLifesteal: true });
    }
  }
}
function clearRoundField(m) { // 새 라운드에 이전 라운드의 총알/장판/터렛 등이 남지 않게 치움
  m.bullets = []; m.effects = []; m.waterPools = []; m.turrets = []; m.bombs = []; m.chickens = [];
  m.stations = [];
  m.railFires = []; m.railFireHits = {};
}
function endRound(match, winnerTeam) {
  match.roundEnding = true;
  match.roundWins[winnerTeam] += 1;
  if (match.roundWins[winnerTeam] >= KNOCKOUT_ROUNDS_TO_WIN) { // 2라운드를 먼저 이기면 매치 종료
    match.over = true;
    io.to(match.id).emit('matchOver', { stats: matchStats(match),
      reason: 'roundsWon',
      winnerTeam,
      teamScore: match.teamScore,
      roundWins: { ...match.roundWins },
      rounds: match.round,
      ...aiOverExtras(match, winnerTeam),
    });
    settleMatch(match, winnerTeam, 'roundsWon');
    setTimeout(() => endMatch(match.id), MATCH_CLEANUP_DELAY_MS);
    return;
  }
  // 다음 라운드 준비: 결과를 보여주는 동안(ROUND_END_DELAY_MS) + 카운트다운 동안 모두 입력이 막히고 무적
  clearRoundField(match);
  match.startsAt = Date.now() + ROUND_END_DELAY_MS + ROUND_COUNTDOWN_MS;
  for (const pid in match.players) match.players[pid].invincibleUntil = match.startsAt + 800;
  io.to(match.id).emit('roundOver', {
    round: match.round,
    winnerTeam,
    roundWins: { ...match.roundWins },
    startsInMs: ROUND_END_DELAY_MS + ROUND_COUNTDOWN_MS,
  });
  const matchId = match.id;
  setTimeout(() => startNextRound(matchId), ROUND_END_DELAY_MS);
}
function startNextRound(matchId) { // 모두(죽은 사람 포함) 시작 위치에서 풀 체력으로 다시 시작
  const m = matches[matchId];
  if (!m || m.over || !m.roundsActive) return;
  m.round += 1;
  m.roundEnding = false;
  clearRoundField(m);
  const invMs = Math.max(0, m.startsAt - Date.now()) + 800;
  for (const pid in m.players) {
    const pl = m.players[pid];
    respawnPlayer(m, pl, invMs);
    pl.lastServerControlAt = Date.now(); // 옛 위치를 담은 늦게 도착한 입력이 순간이동을 되돌리지 않게 함
  }
  io.to(m.id).emit('roundStart', { round: m.round, roundWins: { ...m.roundWins }, startsInMs: Math.max(0, m.startsAt - Date.now()) });
}

// 변태의 가스: 직선 범위 안의 모든 적에게 즉시 피해 (벽 뒤는 안 맞음). 한 번의 분사에 같은 대상은 한 번만 맞음
function fireGasLine(match, p, spec, baseAngle) {
  const range = spec.speed * spec.lifetime;
  const width = spec.lineWidth * (p.buffyBasicRadiusMult || 1); // 버피(기본공격): 범위(폭) 10% 증가
  const triple = p.buffyHyperBasicPellets > 1 && hyperActiveOf(p); // 버피(하이퍼차지): 3갈래
  const angles = triple ? [-1, 0, 1].map((k) => baseAngle + k * 25 * Math.PI / 180) : [baseAngle];
  // 벽에 막히는 길이: 옆으로 off 만큼 떨어진 줄기가 벽 없이 나아갈 수 있는 거리 (화면 표시와 피해 판정에 같이 사용)
  const clearLength = (a, off, max) => {
    const ox = p.x - Math.sin(a) * off, oy = p.y + Math.cos(a) * off;
    for (let s = 0; s <= max; s += 6) if (collidesWithSolidWalls(match.walls, ox + Math.cos(a) * s, oy + Math.sin(a) * s, 3)) return s;
    return max;
  };
  const inLine = (o, radius) => {
    const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy);
    return angles.some((a) => {
      const along = dx * Math.cos(a) + dy * Math.sin(a), side = dy * Math.cos(a) - dx * Math.sin(a);
      if (along < 0 || along > range + radius || Math.abs(side) > width / 2 + radius) return false; // 대상의 몸이 걸치기만 해도 맞음
      const off = Math.max(-width / 2, Math.min(width / 2, side)), need = Math.max(0, along - radius);
      return d <= radius || clearLength(a, off, need) >= need; // 벽 뒤는 안 맞음
    });
  };
  for (const tid in match.players) {
    const t = match.players[tid];
    if (tid === p.id || !t.alive || t.team === p.team || t.leaping || t.airborneTimeLeft > 0) continue;
    if (inLine(t, PLAYER_RADIUS)) applyDamage(match, t, spec.damage, p.id, { chargeShooter: true });
  }
  for (const o of match.turrets) {
    if (o.team !== p.team && inLine(o, o.radius)) { hurtObject(match, o, spec.damage * getDamageMultiplier(p), p.id); chargeGauges(p); }
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);
  for (const c of match.chickens) {
    if (c.team !== p.team && c.hp > 0 && inLine(c, c.radius)) hitChicken(match, c, spec.damage * getDamageMultiplier(p), p.id, { charge: true });
  }
  for (const a of angles) {
    effectIdCounter += 1;
    match.effects.push({ id: effectIdCounter, type: 'gasLine', visual: skinVisual(p, spec.visual), x: p.x, y: p.y, angle: a, width, lanes: Array.from({ length: 9 }, (_, i) => clearLength(a, (i / 8 - 0.5) * width, range)), range, life: 0.55, maxLife: 0.55 });
  }
}

// 총알(들)을 생성한다. spec.pelletCount가 있으면 spec.spreadDegrees 각도 안에 고르게 퍼뜨려서 여러 발을 동시에 발사한다.
// (예: 슈의 샷건 - 탄창/쿨다운은 소비 1회로 취급되고, 여기서는 실제 총알 개체만 만든다)
const SLIPPER_EXPLOSION_LIFE = 0.7;   // 실내화 폭발 이펙트가 화면에 남는 시간(초)
const POOP_BOMB_EXPLOSION_LIFE = 0.75; // 폭탄 똥 폭발 이펙트가 화면에 남는 시간(초) - 피해 판정은 폭발 즉시 끝나고, 이 시간은 연출용
// ===== 반사 방어막 (나이의 가젯) =====
const REFLECT_PAD = 20; // 반사 방어막이 몸 바깥으로 얼마나(px) 나와 있는지 (클라이언트가 그리는 방어막 크기와 같음)
const isReflecting = (p) => !!p && !!p.reflectUntil && Date.now() < p.reflectUntil;

// 적의 투사체를 튕겨냄: 방향을 반대로 바꾸고, 투사체의 주인/팀을 방어막 주인으로 바꿔서
// 원래 쏜 사람(과 그 팀)에게 피해를 주게 만든다. (피해량/속도/모양은 그대로)
function reflectBullet(match, b, reflector) {
  const origOwner = match.players[b.ownerId];
  if (b.boomerang) {
    // 부메랑은 일반 투사체로 바꿔서 원래 던진 사람 쪽으로 돌려보냄
    const sp = Math.hypot(b.vx, b.vy) || b.baseSpeed || 500;
    const dx = origOwner ? origOwner.x - b.x : -b.vx;
    const dy = origOwner ? origOwner.y - b.y : -b.vy;
    const d = Math.hypot(dx, dy) || 1;
    b.vx = (dx / d) * sp;
    b.vy = (dy / d) * sp;
    b.boomerang = false;
    b.phase = null;
  } else {
    b.vx = -b.vx;
    b.vy = -b.vy;
  }
  b.ownerId = reflector.id;
  b.team = reflector.team;
  if (Array.isArray(b.hitIds)) b.hitIds = []; // 관통 발사체: 원래 쏜 사람도 다시 맞힐 수 있게 초기화
  if (b.sweep) { b.prevX = b.x; b.prevY = b.y; }
  b.wallStop = false;
  // 날아온 만큼은 다시 날아갈 수 있게 수명 보충
  const elapsed = Math.max(0, (b.maxLife || 0) - b.life);
  b.life = Math.max(b.life, elapsed, 0.4);
  b.reflected = true;
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'reflect', x: b.x, y: b.y, angle: Math.atan2(b.vy, b.vx), ownerId: reflector.id, life: 0.3, maxLife: 0.3 });
}

// 폭발하는 똥(똥파리의 가젯 '폭탄 똥'): 총알 위치에서 폭발해 범위 안의 적(플레이어/터렛/닭)에게 explodeDamage 피해를 준다.
// 아군에게는 피해가 없고, 폭발 이펙트는 클라이언트가 그리도록 effects 에 넣는다.
// 버피(기본공격, 나이): 자기 폭발에 날아갈 때 벽을 넘어 점프. 착지 지점이 벽/물 안이면 가장 가까운 빈 자리에 내려앉는다.
const BUFFY_HOP_SEC = 0.4;
function startBuffyHop(match, p, dirX, dirY, distance) {
  const tx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, p.x + dirX * distance));
  const ty = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, p.y + dirY * distance));
  const to = findFreeSpot(wallsFor(match, p), tx, ty, PLAYER_RADIUS);
  p.hop = { fromX: p.x, fromY: p.y, toX: to.x, toY: to.y };
  p.knockbackDistance = 0; // 0 = 점프 중 (다른 넉백이 걸리면 0보다 커지므로 점프가 끊긴 것을 알 수 있음)
  p.knockbackTimeLeft = BUFFY_HOP_SEC;
  p.knockbackTotalTime = BUFFY_HOP_SEC;
  p.hopLeft = BUFFY_HOP_SEC;
  p.hopTotal = BUFFY_HOP_SEC;
}
// 점프 중인 플레이어를 한 틱 이동. 점프를 처리했으면 true
function updateBuffyHop(match, p, dt) {
  if (!p.hop) return false;
  const interrupted = !p.alive || !(p.knockbackTimeLeft > 0) || p.knockbackDistance > 0;
  if (interrupted) { // 죽음/붙잡힘/다른 넉백으로 점프가 끊김: 벽 안이면 빈 자리로 옮김
    p.hop = null; p.hopLeft = 0;
    if (p.alive) {
      const walls = wallsFor(match, p);
      if (collidesWithWalls(walls, p.x, p.y, PLAYER_RADIUS)) { const s = findFreeSpot(walls, p.x, p.y, PLAYER_RADIUS); p.x = s.x; p.y = s.y; }
    }
    return false;
  }
  p.knockbackTimeLeft = Math.max(0, p.knockbackTimeLeft - dt);
  const prog = 1 - p.knockbackTimeLeft / p.knockbackTotalTime;
  p.x = p.hop.fromX + (p.hop.toX - p.hop.fromX) * prog;
  p.y = p.hop.fromY + (p.hop.toY - p.hop.fromY) * prog;
  p.hopLeft = p.knockbackTimeLeft;
  p.lastServerControlAt = Date.now();
  if (p.knockbackTimeLeft <= 0) { p.hop = null; p.hopLeft = 0; }
  return true;
}

function explodePoopBomb(match, b) {
  const exVisual = b.explodeVisual || (b.visual === 'sunBomb' ? 'sunExplosion' : 'poopBomb'); // 폭발 모양: 폭탄 똥(기본) / 나이의 실내화('slipper')
  const exLife = exVisual === 'slipper' || exVisual === 'trayExplosion' ? SLIPPER_EXPLOSION_LIFE : POOP_BOMB_EXPLOSION_LIFE;
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'explosion', visual: exVisual, x: b.x, y: b.y, radius: b.explodeRadius, life: exLife, maxLife: exLife });

  for (const pid in match.players) {
    if (match.over) return;
    const target = match.players[pid];
    if (!target.alive) continue;
    if (!FRIENDLY_FIRE && target.team === b.team) continue;
    const dx = target.x - b.x;
    const dy = target.y - b.y;
    if (Math.sqrt(dx * dx + dy * dy) >= PLAYER_RADIUS + b.explodeRadius) continue;
    applyDamage(match, target, b.explodeDamage, b.ownerId, { chargeShooter: !!b.explodeChargesUlt, chain: b.chain }); // 가젯(폭탄 똥)은 궁극기 게이지를 충전하지 않고, 기본공격(실내화)은 충전함
  }
  if (match.over) return;

  // 자기 폭발에 날아가기 (나이의 실내화): 던진 본인이 폭발 범위 안에 있으면 폭발 중심 바깥쪽으로 밀려남. 피해는 없음.
  // 점프 중/하늘에 떠 있는 상태이거나 무적이면 밀리지 않는다.
  const thrower = match.players[b.ownerId];
  if (b.selfKnockback > 0 && thrower && thrower.alive && !thrower.leaping && !(thrower.airborneTimeLeft > 0) && !(thrower.invincibleUntil && Date.now() < thrower.invincibleUntil)) {
    let kx = thrower.x - b.x;
    let ky = thrower.y - b.y;
    const kd = Math.hypot(kx, ky);
    if (kd < PLAYER_RADIUS + b.explodeRadius) {
      if (kd > 0.001) { kx /= kd; ky /= kd; } else { kx = -Math.cos(thrower.angle); ky = -Math.sin(thrower.angle); } // 정확히 중심에 있으면 바라보는 반대 방향
      if (thrower.buffySelfBlastWallJump) {
        startBuffyHop(match, thrower, kx, ky, b.selfKnockback);
      } else {
        thrower.knockbackDirX = kx;
        thrower.knockbackDirY = ky;
        thrower.knockbackDistance = b.selfKnockback;
        thrower.knockbackTimeLeft = KNOCKBACK_DURATION;
        thrower.knockbackTotalTime = KNOCKBACK_DURATION;
      }
    }
  }

  const mult = getDamageMultiplier(match.players[b.ownerId]);
  for (const turret of match.turrets) {
    if (!FRIENDLY_FIRE && turret.team === b.team) continue;
    const dx = turret.x - b.x;
    const dy = turret.y - b.y;
    if (Math.sqrt(dx * dx + dy * dy) < turret.radius + b.explodeRadius) hurtObject(match, turret, b.explodeDamage * mult, b.ownerId);
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);
  for (const chicken of match.chickens) {
    if (chicken.hp <= 0) continue;
    if (!FRIENDLY_FIRE && chicken.team === b.team) continue;
    const dx = chicken.x - b.x;
    const dy = chicken.y - b.y;
    if (Math.sqrt(dx * dx + dy * dy) < chicken.radius + b.explodeRadius) hitChicken(match, chicken, b.explodeDamage * mult, b.ownerId, { charge: !!b.explodeChargesUlt });
  }
  match.chickens = match.chickens.filter((c) => c.hp > 0);
}

// 엑헤의 계란: 착지 지점(b.x, b.y)에서 깨진다. 바로 그 자리(directRadius)에 있던 적에게는 직접 피해(directDamage)를 주고,
// 이어서 흰자 웅덩이가 퍼져 지속 피해를 준다 (웅덩이 피해는 updateMatch 의 웅덩이 루프가 처리).
function eggSplat(match, b) {
  if (!(b.directDamage > 0)) { spawnWaterPool(match, b); return; } // 직접 피해가 없으면 흰자 웅덩이만 만든다
  const mult = getDamageMultiplier(match.players[b.ownerId]);
  for (const pid in match.players) {
    if (match.over) return;
    const target = match.players[pid];
    if (!target.alive) continue;
    if (!FRIENDLY_FIRE && target.team === b.team) continue;
    if (Math.hypot(target.x - b.x, target.y - b.y) >= PLAYER_RADIUS + b.directRadius) continue;
    applyDamage(match, target, b.directDamage, b.ownerId, { chargeShooter: true }); // 기본공격 직접 적중: 궁극기 게이지 충전
  }
  if (match.over) return;
  for (const turret of match.turrets) {
    if (!FRIENDLY_FIRE && turret.team === b.team) continue;
    if (Math.hypot(turret.x - b.x, turret.y - b.y) < turret.radius + b.directRadius) hurtObject(match, turret, b.directDamage * mult, b.ownerId);
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);
  for (const chicken of match.chickens) {
    if (chicken.hp <= 0) continue;
    if (!FRIENDLY_FIRE && chicken.team === b.team) continue;
    if (Math.hypot(chicken.x - b.x, chicken.y - b.y) < chicken.radius + b.directRadius) hitChicken(match, chicken, b.directDamage * mult, b.ownerId, { charge: true });
  }
  match.chickens = match.chickens.filter((c) => c.hp > 0);
  spawnWaterPool(match, b);
}

// 나이의 실내화: 조준한 방향/거리의 한 지점으로 포물선을 그리며 날아가 착지하면 폭발한다.
// 날아가는 동안에는 벽/적/터렛/닭에 전혀 막히지 않고(벽을 넘음), 착지 지점은 던지는 순간 정해진다. 착지까지 걸리는 시간은 거리와 무관하게 spec.flightTime 으로 고정.
// 거리는 클라이언트가 보낸 값(PC: 마우스까지의 거리 / 모바일: 스틱을 당긴 정도)을 minDistance ~ distance 로 제한해서 사용한다.
// 고민: 아군 한 명 회복 (최대 체력 초과 불가, 회복받는 쪽의 회복 기어 적용) + 회복 연출
function healAlly(match, target, amount, ownerId) {
  if (!target.alive || !(amount > 0)) return;
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + amount * (target.gearHealMult || 1));
  const gained = Math.round(target.hp - before);
  if (gained <= 0) return;
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'healPlus', x: target.x, y: target.y, amount: gained, ownerId, life: 0.8, maxLife: 0.8 });
}

// 고민의 중독: 정해진 간격으로 정해진 횟수만큼 피해. 다시 맞으면 겹치지 않고 횟수가 새로 채워짐
// 고민의 중독을 캐릭터가 아닌 대상에게 걸기 (다시 맞으면 새로 갱신, 캐릭터와 같은 방식)
function infectObject(obj, b) {
  obj.toxic = { damage: b.toxic.damage, left: b.toxic.left, interval: b.toxic.interval, next: Date.now() + b.toxic.interval, ownerId: b.ownerId };
}
function updateObjectToxic(match, now) {
  const tick = (obj, hit) => {
    while (obj.toxic && obj.hp > 0 && !match.over && !match.roundEnding && now >= obj.toxic.next) {
      const t = obj.toxic;
      t.left -= 1;
      t.next += t.interval;
      if (t.left <= 0) obj.toxic = null;
      hit(t.damage * getDamageMultiplier(match.players[t.ownerId]), t.ownerId);
    }
  };
  for (const o of match.turrets) tick(o, (dmg, owner) => hurtObject(match, o, dmg, owner));
  for (const c of match.chickens) tick(c, (dmg, owner) => hitChicken(match, c, dmg, owner));
  match.turrets = match.turrets.filter((t) => t.hp > 0);
  match.chickens = match.chickens.filter((c) => c.hp > 0);
}
function updateToxic(match, now) {
  updateObjectToxic(match, now);
  for (const id in match.players) {
    const p = match.players[id];
    if (!p.toxic) continue;
    while (p.toxic && p.alive && !match.over && !match.roundEnding && now >= p.toxic.next) {
      const t = p.toxic;
      t.left -= 1;
      t.next += t.interval;
      if (t.left <= 0) { p.toxic = null; p.toxicUntil = 0; }
      applyDamage(match, p, t.damage, t.ownerId, { chargeShooter: false });
    }
    if (!p.alive) { p.toxic = null; p.toxicUntil = 0; }
  }
}

// 고민의 궁극기: 착지 범위 안의 아군은 회복, 적은 피해 + 감속 (벽과 상관없음)
function explodeHealBomb(match, b) {
  const cfg = b.healBomb;
  const x = b.targetX, y = b.targetY;
  const inRange = (o, r) => Math.hypot(o.x - x, o.y - y) < b.explodeRadius + r;
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'explosion', visual: b.visual === 'neonPod' ? 'neonField' : 'healBomb', x, y, radius: b.explodeRadius, ownerId: b.ownerId, life: 0.6, maxLife: 0.6 });
  for (const id in match.players) {
    const t = match.players[id];
    if (match.over) return;
    if (!t.alive || t.leaping || t.airborneTimeLeft > 0 || !inRange(t, PLAYER_RADIUS)) continue;
    if (t.team === b.team) { healAlly(match, t, cfg.heal, b.ownerId); continue; }
    if (t.invincibleUntil && Date.now() < t.invincibleUntil) continue;
    applyDamage(match, t, cfg.damage, b.ownerId, { chargeShooter: false });
    if (t.alive) {
      const active = t.slowUntil && Date.now() < t.slowUntil;
      t.slowMult = active ? Math.min(cfg.slowMult, t.slowMult || 1) : cfg.slowMult;
      t.slowUntil = Math.max(active ? t.slowUntil : 0, Date.now() + cfg.slowSec * 1000);
    }
  }
  const owner = match.players[b.ownerId];
  const nonCharDamage = cfg.damage * getDamageMultiplier(owner) * ((owner && owner.nonCharDamageMult) || 1);
  for (const turret of match.turrets) {
    if (turret.hp > 0 && turret.team !== b.team && inRange(turret, turret.radius)) hurtObject(match, turret, nonCharDamage, b.ownerId);
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);
  for (const chicken of match.chickens) {
    if (chicken.hp > 0 && chicken.team !== b.team && inRange(chicken, chicken.radius)) hitChicken(match, chicken, nonCharDamage, b.ownerId, { charge: false });
  }
  match.chickens = match.chickens.filter((c) => c.hp > 0);
}

function spawnLob(match, p, spec, sentDistance) {
  // 하이퍼 차지 발동 중 엑헤의 기본공격: 계란이 깨져서 퍼지는 흰자 범위 증가
  const hyperPoolOn = p.basic === spec && p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil;
  const hyperPoolRadius = hyperPoolOn && p.hyper.poolRadiusMultiplier ? p.hyper.poolRadiusMultiplier : 1;
  const maxD = spec.distance;
  const minD = Math.min(maxD, spec.minDistance || 0);
  const sent = typeof sentDistance === 'number' && Number.isFinite(sentDistance) ? sentDistance : maxD;
  const dist = Math.max(minD, Math.min(maxD, sent));
  const tx = Math.max(0, Math.min(ARENA_WIDTH, p.x + Math.cos(p.angle) * dist));
  const ty = Math.max(0, Math.min(ARENA_HEIGHT, p.y + Math.sin(p.angle) * dist));
  // 하이퍼 차지 발동 중 배추의 궁극기: 배추가 더 빠르게 날아감 (속도 x배 = 착지까지 걸리는 시간 1/x)
  const hyperLobSpeed = spec.teleportLob && p.hasHyper && p.hyper && p.hyper.ultimateProjectileSpeedMultiplier && p.hyperUntil && Date.now() < p.hyperUntil ? p.hyper.ultimateProjectileSpeedMultiplier : 1;
  const hyperFlightOn = p.basic === spec && hyperActiveOf(p) && p.hyper.basicFlightTime > 0; // 하이퍼 차지 발동 중 나이의 기본공격: 더 빨리 터짐
  const travel = (hyperFlightOn ? p.hyper.basicFlightTime : (spec.flightTime || 1.25) / hyperLobSpeed); // 거리와 상관없이 고정된 비행 시간
  // 버피(하이퍼차지, 배추): 하이퍼 차지 중에 던진 순간이동 배추는 착지(순간이동) 지점에서 폭발함 (던진 시점 기준이라 날아가는 도중 하이퍼가 끝나도 폭발함)
  const teleportBlast = spec.teleportLob && p.buffyHyperTeleportBlastDamage > 0 && hyperActiveOf(p) ? { damage: p.buffyHyperTeleportBlastDamage, radius: p.buffyHyperTeleportBlastRadius || 200 } : null;
  const buffyBlast = p.basic === spec && hyperActiveOf(p) ? (p.buffyHyperBasicBlastMult || 1) : 1; // 버피(하이퍼차지, 나이): 폭발 범위 증가
  bulletIdCounter += 1;
  match.bullets.push({
    id: bulletIdCounter,
    x: p.x, y: p.y,
    vx: 0, vy: 0, // 위치는 updateMatch 가 시작점~착지점 사이를 직접 보간한다
    startX: p.x, startY: p.y, targetX: tx, targetY: ty,
    ownerId: p.id,
    team: p.team,
    life: travel,
    maxLife: travel,
    damage: 0,
    radius: spec.radius,
    isUltimate: false,
    visual: skinVisual(p, spec.visual), // 스킨이 있으면 투척물 모양이 바뀜 (나이 주방장의 쟁반)
    lob: true,                       // 포물선 투척: 비행 중 충돌 판정 없음, 수명이 끝나면(착지) 폭발
    arcHeight: spec.arcHeight || 100, // 화면 연출용 최고 높이
    explodeDamage: spec.explodeDamage,
    explodeRadius: teleportBlast ? teleportBlast.radius : (spec.explodeRadius != null ? spec.explodeRadius * buffyBlast : (spec.poolRadius || 0) * hyperPoolRadius), // 순간이동 폭발이 붙으면 착지 표시/회피 판정도 폭발 범위로 // 엑헤의 계란은 흰자 범위 (반사 방어막/AI 회피 판정에 쓰임)
    explodeVisual: skinVisual(p, 'slipperExplosion') === 'trayExplosion' ? 'trayExplosion' : 'slipper',
    explodeChargesUlt: !spec.blackHole && !spec.teleportLob, // 기본공격이므로 적중 시 궁극기 게이지 충전 (블랙홀 구체/배추는 폭발 피해 없음)
    teleportBlast, // 버피(하이퍼차지, 배추): 순간이동 지점 폭발 { damage, radius } (없으면 null)
    teleportOwner: !!spec.teleportLob, // 배추의 궁극기: 착지하면 폭발 대신 던진 사람이 그 자리로 순간이동
    blackHole: spec.blackHole ? { breakWalls: !!spec.bhBreakWalls, radius: spec.explodeRadius, duration: spec.duration, pullSpeed: spec.bulletPullSpeed, slowMultiplier: spec.bhSlowMultiplier || 0, slowRadiusMultiplier: spec.bhSlowRadiusMultiplier || 0 } : null, // 근수니의 중력 덩어리: 착지하면 폭발 대신 블랙홀 생성
    selfKnockback: spec.selfKnockback || 0, // 폭발 범위 안의 던진 본인을 밀쳐내는 거리(px)
    // 엑헤의 계란: 착지하면 폭발 대신 깨져서 직접 피해 + 흰자 웅덩이 (eggSplat)
    eggSplat: !!spec.eggSplat,
    healBomb: spec.healBomb || null, // 고민의 특효약 { damage, heal, slowMult, slowSec }
    directDamage: spec.directDamage || 0,
    directRadius: spec.directRadius || 0,
    poolRadius: (spec.poolRadius || 0) * hyperPoolRadius,
    poolLifetime: spec.poolLifetime || 0,
    poolTickInterval: spec.poolTickInterval || 0.2,
    poolDamage: spec.poolDamage || 0,
    poolHeal: spec.poolHeal || 0,
    poolVisual: spec.poolVisual ? skinVisual(p, spec.poolVisual) : null, // 엑헤 독 마법사 스킨: 흰자 대신 독 장판
    poolChargesUlt: !!spec.poolChargesUlt,       // 웅덩이 지속 피해로 궁극기 충전 여부 (엑헤)
    poolFirstDamage: spec.poolFirstDamage || 0,  // 웅덩이 피해를 처음 받을 때의 피해 (0이면 사용 안 함)
    poolChargeScale: spec.poolChargeScale != null ? spec.poolChargeScale : 1,
    slowMultiplier: spec.slowMultiplier != null ? spec.slowMultiplier : 1, // 웅덩이 안에 있는 적의 이동속도 배율 (차차의 불덩이)
    mine: spec.mine ? (p.basic === spec && hyperActiveOf(p) && p.hyper.mineCount ? { ...spec.mine, count: p.hyper.mineCount, triRadius: p.hyper.mineRingRadius || spec.mine.triRadius } : spec.mine) : null, // 맥심: 착지하면 폭발 대신 지뢰 폭탄들을 깔음 (하이퍼 차지 중에는 6개가 정육각형으로)
  });
}

// 배추의 궁극기: 배추가 착지한 자리로 던진 사람을 순간이동시킨다.
// 착지 지점이 벽/물 안이면 가장 가까운 빈 자리로 옮기고(주변 200px까지 탐색), 빈 자리가 없으면 순간이동하지 않는다.
// 던진 사람이 이미 죽었거나 점프/돌진/하늘에 떠 있는 중이면 순간이동하지 않음.
function teleportOwnerToLob(match, b) {
  const p = match.players[b.ownerId];
  if (!p || !p.alive || p.leaping || p.dashing || p.airborneTimeLeft > 0) return;
  const clampX = (x) => Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, x));
  const clampY = (y) => Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, y));
  let destX = clampX(b.targetX);
  let destY = clampY(b.targetY);
  if (collidesWithWalls(match.walls, destX, destY, PLAYER_RADIUS)) {
    let found = false;
    for (let r = 10; r <= 200 && !found; r += 10) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const cx = clampX(b.targetX + Math.cos(a) * r);
        const cy = clampY(b.targetY + Math.sin(a) * r);
        if (!collidesWithWalls(match.walls, cx, cy, PLAYER_RADIUS)) { destX = cx; destY = cy; found = true; break; }
      }
    }
    if (!found) return;
  }
  const fromX = p.x, fromY = p.y;
  p.x = destX;
  p.y = destY;
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'teleport', x: fromX, y: fromY, toX: destX, toY: destY, life: 0.4, maxLife: 0.4 });
  // 이동은 클라이언트가 자기 위치를 직접 보내는 방식이라, 서버가 위치만 바꾸면 옛 위치로 되돌아간다 -> 근수니의 순간이동 가젯과 같은 방법으로 잠깐 서버가 위치를 제어하고 새 위치를 알려줌
  const tpNow = Date.now();
  p.pullLockUntil = Math.max(p.pullLockUntil || 0, tpNow + 150);
  p.lastServerControlAt = tpNow;
  const sock = io.sockets.sockets.get(p.id); // AI 봇은 가짜 소켓이라 undefined (봇 위치는 서버가 직접 다룸)
  if (sock) sock.emit('forcePosition', { x: p.x, y: p.y });
  // 버피(하이퍼차지, 배추): 순간이동한 지점(실제 도착 위치)에서 넓은 범위 폭발. 피해는 1레벨 기준 수치에 공격력 배율이 곱해짐 (applyDamage). 궁극기 게이지는 충전하지 않음
  if (b.teleportBlast && b.teleportBlast.damage > 0 && !match.over) {
    explodePoopBomb(match, { x: p.x, y: p.y, ownerId: p.id, team: p.team, explodeDamage: b.teleportBlast.damage, explodeRadius: b.teleportBlast.radius, explodeVisual: 'rocketExplosion', explodeChargesUlt: false, chain: false, selfKnockback: 0 });
  }
}

// 발사체와 한 점(px, py) 사이의 거리. sweep 발사체는 이번 틱에 지나온 선분(이전 위치~현재 위치)까지의 최단 거리를 돌려줘서,
// 한 틱에 플레이어 지름보다 멀리 날아가는 아주 빠른 탄이 대상을 건너뛰지 않게 한다. 그 외 발사체는 현재 위치까지의 거리.
function bulletDistTo(b, px, py) {
  if (!b.sweep || b.prevX === undefined) return Math.hypot(px - b.x, py - b.y);
  const dx = b.x - b.prevX, dy = b.y - b.prevY;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((px - b.prevX) * dx + (py - b.prevY) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (b.prevX + dx * t), py - (b.prevY + dy * t));
}
// sweep 발사체가 이번 틱에 지나온 경로 중간에 벽이 있었는지 (20px 간격으로 확인해서 얇은 벽을 뚫고 지나가지 않게 함)
// 버피(가젯, 수): 총알이 이번 틱에 지나간 길(이전 위치~현재 위치)에 닿은 벽을 모두 부숨. 물 지형은 벽이 아니므로 부서지지 않음.
// 부서진 벽은 이 경기에서만 사라지고(map 원본 데이터는 그대로), 같은 방 모두에게 새 벽 목록을 보내 화면/이동 예측도 같이 바뀐다.
function breakWallsAlong(match, b) {
  const px = b.prevX != null ? b.prevX : b.x, py = b.prevY != null ? b.prevY : b.y;
  const dx = b.x - px, dy = b.y - py;
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 10));
  const broken = new Set();
  for (let i = 0; i <= n; i++) {
    const x = px + dx * (i / n), y = py + dy * (i / n);
    for (const w of match.walls) {
      if (!w.isWater && !broken.has(w) && circleIntersectsRect(x, y, b.radius, w)) broken.add(w);
    }
  }
  if (!broken.size) return;
  match.walls = match.walls.filter((w) => !broken.has(w));
  io.to(match.id).emit('wallsUpdate', { walls: match.walls });
}

function sweptWallHit(walls, b) {
  const dx = b.x - b.prevX, dy = b.y - b.prevY;
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 10));
  let lastX = b.prevX, lastY = b.prevY;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const x = b.prevX + dx * t, y = b.prevY + dy * t;
    if (collidesWithSolidWalls(walls, x, y, b.radius)) { b.x = lastX; b.y = lastY; return true; } // 벽에 닿기 직전 위치로 되돌림
    lastX = x; lastY = y;
  }
  return false;
}

// 부메랑 발사체: 나가는 중에는 직진하다가 시간이 다 되거나 벽/맵 끝에 닿으면 방향을 바꾸고,
// 돌아오는 중에는 시전자의 현재 위치를 향해 날아와서(벽은 통과) 닿으면 사라진다. 방향을 바꿀 때 맞힌 대상 목록을 비워서 돌아올 때 다시 맞힐 수 있게 한다.
function turnBoomerang(b) {
  b.phase = 'back';
  b.hitIds = [];
  b.pierceWalls = true;
  b.life = Math.max(b.life, 3); // 돌아오는 동안 사라지지 않도록 충분히 연장 (시전자가 죽으면 아래에서 바로 사라짐)
}
function updateBoomerang(match, b, dt) {
  if (b.phase === 'out') {
    b.outLeft -= dt;
    const outOfMap = b.x < 0 || b.x > ARENA_WIDTH || b.y < 0 || b.y > ARENA_HEIGHT;
    if (outOfMap) { b.x = Math.max(0, Math.min(ARENA_WIDTH, b.x)); b.y = Math.max(0, Math.min(ARENA_HEIGHT, b.y)); }
    if (!(b.outLeft <= 0 || outOfMap || collidesWithSolidWalls(match.walls, b.x, b.y, b.radius) || (b.sweep && sweptWallHit(match.walls, b)))) return;
    turnBoomerang(b); // 방향을 바꾼 이 틱부터 바로 시전자 쪽으로 날아가야 함 (속도를 바꾸지 않으면 다음 틱에 맵 밖으로 나가 사라짐) -> 아래 돌아오는 처리로 이어짐
  }
  const owner = match.players[b.ownerId];
  if (!owner || !owner.alive) { b.life = 0; return; }
  const dx = owner.x - b.x, dy = owner.y - b.y;
  const dist = Math.hypot(dx, dy);
  if (dist < PLAYER_RADIUS + b.radius) { b.life = 0; return; } // 시전자에게 돌아옴
  const sp = b.baseSpeed || 500;
  b.vx = (dx / dist) * sp;
  b.vy = (dy / dist) * sp;
}

// 튕기는 발사체(하이퍼 차지 꽈리의 고추)의 이동: 적/터렛/닭은 관통하고 벽/맵 끝에만 튕김. 작은 걸음으로 나눠 이동하면서 벽/맵 끝에 닿으면 그 축의 속도를 뒤집는다.
// 이미 벽 안에 있거나 맵 끝 바깥쪽을 향해 있지 않은 경우에는 뒤집지 않아서(끼임 방지) 빠져나올 수 있다.
function moveBouncingBullet(match, b, dt) {
  const r = b.radius;
  const subSteps = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 4));
  for (let i = 0; i < subSteps; i++) {
    let nx = b.x + (b.vx * dt) / subSteps;
    let ny = b.y + (b.vy * dt) / subSteps;
    let flipX = (nx < r && b.vx < 0) || (nx > ARENA_WIDTH - r && b.vx > 0);
    let flipY = (ny < r && b.vy < 0) || (ny > ARENA_HEIGHT - r && b.vy > 0);
    if (!collidesWithSolidWalls(match.walls, b.x, b.y, r)) {
      if (!flipX && collidesWithSolidWalls(match.walls, nx, b.y, r)) flipX = true;
      if (!flipY && collidesWithSolidWalls(match.walls, b.x, ny, r)) flipY = true;
      if (!flipX && !flipY && collidesWithSolidWalls(match.walls, nx, ny, r)) { flipX = true; flipY = true; } // 벽 모서리
    }
    if (flipX || flipY) b.bounced = true; // 한 번이라도 튕긴 투사체 (버피: 튕긴 뒤 적중 시 추가 피해)
    if ((flipX || flipY) && b.bounceBonus > 0) { b.life += b.bounceBonus; b.bounceBonus = 0; } // 처음 튕기는 순간 사거리 추가 증가 (한 번만)
    if (flipX) { b.vx = -b.vx; nx = b.x; }
    if (flipY) { b.vy = -b.vy; ny = b.y; }
    if ((flipX || flipY) && b.hitIds && b.hitIds.length) {
      // 튕긴 뒤에는 이미 맞힌 대상도 다시 맞힐 수 있음. 단, 튕기는 순간 아직 겹쳐 있는 플레이어는 연속으로 두 번 맞지 않게 그대로 둠
      b.hitIds = b.hitIds.filter((id) => {
        const t = match.players[id];
        return t && Math.hypot(t.x - b.x, t.y - b.y) < PLAYER_RADIUS + r + 15;
      });
    }
    b.x = nx;
    b.y = ny;
  }
}

// 미지의 돌: 돌(b)이 사거리 끝에 닿으면 그 자리에서 count개의 조각으로 갈라져 부채꼴로 퍼진다.
// 새 투사체는 out 배열에 모아서 돌려준다 (총알 목록을 걸러내는 도중에 직접 넣으면 사라지기 때문)
function spawnStoneShards(match, b, out) {
  const sp = b.splitInto;
  if (!sp) return;
  let sx = b.x;
  let sy = b.y;
  if (collidesWithSolidWalls(match.walls, sx, sy, 2) && b.prevX != null) { sx = b.prevX; sy = b.prevY; } // 벽 안에서 끝났으면 직전 위치에서 갈라짐
  sx = Math.max(0, Math.min(ARENA_WIDTH, sx));
  sy = Math.max(0, Math.min(ARENA_HEIGHT, sy));
  const baseAngle = Math.atan2(b.vy || 0, b.vx || 1);
  const count = Math.max(1, sp.count || 1);
  const spreadRad = ((sp.spreadDegrees || 0) * Math.PI) / 180;
  const gear = sp.gearSpeed || 1;
  for (let i = 0; i < count; i++) {
    const offset = count > 1 ? -spreadRad / 2 + (spreadRad * i) / (count - 1) : 0;
    const ang = baseAngle + offset;
    bulletIdCounter += 1;
    out.push({
      id: bulletIdCounter,
      x: sx, y: sy,
      knockback: 0,
      sweep: true,
      prevX: sx, prevY: sy, originX: sx, originY: sy,
      fresh: true,
      vx: Math.cos(ang) * sp.speed * gear,
      vy: Math.sin(ang) * sp.speed * gear,
      ownerId: b.ownerId,
      team: b.team,
      life: sp.lifetime / gear,
      maxLife: sp.lifetime / gear,
      damage: sp.damage,
      executeBelowHp: 0,
      currentHpRatio: 0,
      radius: sp.radius,
      isUltimate: false,
      chain: b.chain,
      visual: sp.visual,
      launchDuration: 0, landDamage: 0, landStun: 0,
      pierceTargets: false,
      hitIds: null,
      boomerang: false, phase: null, outLeft: 0,
      baseSpeed: sp.speed * gear,
      bounce: false,
      pierceWalls: false,
      poolOnImpact: false, poolOnExpire: false, directDamage: 0,
      explodeDamage: 0, explodeRadius: 0,
      chargeScale: sp.chargeScale != null ? sp.chargeScale : 1, // 조각이 적중할 때 차는 궁극기 게이지 비율
      isShard: true,
    });
  }
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'stoneBurst', x: sx, y: sy, angle: baseAngle, spread: sp.spreadDegrees || 0, life: 0.35, maxLife: 0.35 });
}

function spawnProjectiles(match, p, spec, isUltimate, baseAngle = p.angle, handSide = 0) { // handSide: -1 왼손 / 1 오른손 / 0 가운데
  if (isMasked(p)) return; // 마스크에 갇힌 동안에는 예약돼 있던 연사도 나가지 않음
  if (spec.lineWidth && !isUltimate) { fireGasLine(match, p, spec, baseAngle); return; } // 변태: 즉시 터지는 직선 광역 공격
  if (spec.spray && spec.spray.puffs) { // 스프레이: 가까운 곳은 작게, 먼 곳은 크게 퍼지는 구름들이 이어져 부채꼴 안개가 됨 (타격 기록은 모두 공유)
    const sharedHits = {};
    const k = (!isUltimate && hyperActiveOf(p) && p.hyper.sprayAreaMultiplier) || 1; // 하이퍼(어준 마스크): 구름이 더 멀리, 더 크게
    if (k !== 1) spec = { ...spec, speed: spec.speed * k, range: spec.range * k, radius: spec.radius * k, spray: { ...spec.spray, puffs: spec.spray.puffs.map((f) => ({ ...f, radius: f.radius * k })) } };
    for (const puff of spec.spray.puffs) {
      spawnProjectiles(match, p, { ...spec, speed: spec.speed * puff.dist, lifetime: puff.life || spec.lifetime, sharedHits, spray: { ...spec.spray, puffs: null, endRadius: puff.radius } }, isUltimate, baseAngle + ((puff.angle || 0) * Math.PI) / 180, handSide);
    }
    return;
  }
  // 해골물(원효대사) 스킨: 터진 뒤 남는 웅덩이 모양도 스킨에 따라 바뀜 (스킨이 없으면 spec 그대로)
  // 여똥이 스킨(기가차네): 똥가루 구름도 냉기 구름으로 바뀜
  const poolSkinKey = spec.type === 'skullwater' ? 'skullWater' : spec.type === 'poopgas' ? 'poopGas' : null;
  const skinPoolVisual = poolSkinKey ? skinVisual(p, poolSkinKey) : null;
  let poolVisual = skinPoolVisual && skinPoolVisual !== poolSkinKey ? skinPoolVisual : spec.poolVisual;
  if (poolVisual && !poolSkinKey) poolVisual = skinVisual(p, poolVisual); // 엑헤 독 마법사 스킨: 흰자(eggWhite) 대신 독 장판
  const hyperUltPelletsOn = isUltimate && p.buffyHyperUltPellets > 0 && p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil; // 버피(하이퍼차지, 시스템): 하이퍼 중 궁극기가 여러 개 퍼져서 발사
  const starTripleOn = !isUltimate && p.gadget !== spec && p.starHyperShots > 1 && hyperActiveOf(p); // 스타파워(보배): 하이퍼 중 기본공격 3발
  const gasTripleOn = !isUltimate && p.gadget !== spec && p.buffyHyperBasicPellets > 1 && hyperActiveOf(p); // 버피(하이퍼차지, 변태): 가스 3갈래
  const pelletCount = gasTripleOn ? p.buffyHyperBasicPellets : hyperUltPelletsOn ? p.buffyHyperUltPellets : starTripleOn ? p.starHyperShots : (spec.pelletCount || 1);
  const buffySpreadOn = !isUltimate && p.gadget !== spec && p.buffyHyperSpreadDegrees > 0 && p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil; // 버피(하이퍼차지): 발동 중 기본공격 탄퍼짐 각도 변경
  const starSpreadOn = !isUltimate && p.gadget !== spec && p.starLowHpSpreadDegrees > 0 && p.hp <= p.maxHp * p.starSpreadLowHpRatio; // 스타파워(슈 '위기의 조준'): 체력이 낮으면 기본공격 탄퍼짐 각도를 정해진 값으로 (버피의 하이퍼 탄퍼짐보다 우선)
  const sprayHits = spec.sharedHits || {};
  const spreadRad = (((gasTripleOn ? 40 : hyperUltPelletsOn ? p.buffyHyperUltSpreadDegrees : starTripleOn ? p.starHyperShotSpread : starSpreadOn ? p.starLowHpSpreadDegrees : buffySpreadOn ? p.buffyHyperSpreadDegrees : spec.spreadDegrees) || 0) * Math.PI) / 180;
  const halfSpread = spreadRad / 2;
  // 버피(기본공격): 이번에 나간 총알을 모두 맞혔는지 세기 위해 발사마다 번호를 붙임 (총알이 2개 이상인 기본공격만)
  let buffyShotId = 0, buffyShotTotal = pelletCount;
  if (!isUltimate && p.gadget !== spec && (p.buffyAllHitSpeedMult > 1 || p.buffyAllHitHeal > 0)) {
    if (spec.type === 'burstShot' && p.buffyBurstCur) { // 연사(수): 한 번의 연사로 나간 모든 총알이 같은 번호를 씀
      buffyShotId = p.buffyBurstCur.id;
      buffyShotTotal = p.buffyBurstCur.total;
    } else if (pelletCount > 1) {
      p.buffyShotSeq = (p.buffyShotSeq || 0) + 1;
      buffyShotId = p.buffyShotSeq;
      p.buffyShotHits[buffyShotId] = 0;
      delete p.buffyShotHits[buffyShotId - 6]; // 오래된 기록은 지움
    }
  }
  // 하이퍼 차지 발동 중 사거리 증가 (슈): 속도는 그대로 두고 수명을 늘려서 더 멀리 날아가게 함 (기본공격/궁극기 모두 적용)
  const hyperRange = p.hasHyper && p.hyper && p.hyper.rangeMultiplier && p.hyperUntil && Date.now() < p.hyperUntil ? p.hyper.rangeMultiplier : 1;
  // 기어: 투사체 속도 증가. 사거리는 그대로 두려고 수명은 같은 비율만큼 줄임
  const buffyProjSpeed = !isUltimate && p.gadget !== spec && p.buffyBasicProjSpeedMult ? p.buffyBasicProjSpeedMult : 1; // 버피(기본공격): 기본공격 탄속 증가 (가젯/궁극기 투사체는 제외)
  const hyperShotOn = p.gadget !== spec && hyperActiveOf(p); // 하이퍼 차지(수): 발동 중 기본공격/궁극기 총알만 커지고 빨라짐 (가젯 총알 제외)
  const hyperProjSpeed = hyperShotOn && p.hyper.projectileSpeedMultiplier ? p.hyper.projectileSpeedMultiplier : 1;
  const hyperShotRadius = hyperShotOn && p.hyper.projectileRadiusMultiplier ? p.hyper.projectileRadiusMultiplier : 1;
  const gearProjSpeed = (p.gearProjectileSpeedMult || 1) * buffyProjSpeed * hyperProjSpeed * (starTripleOn ? p.starHyperShotSpeed : 1) * (!isUltimate && p.gadget !== spec && p.form === 'hwang' && hyperActiveOf(p) ? p.hyper.hwangProjectileSpeedMultiplier || 1 : 1); // 속도가 빨라진 만큼 수명을 줄여서 사거리는 그대로 유지됨
  const bulletLife = (spec.lifetime * hyperRange) / gearProjSpeed;
  // 하이퍼 차지 발동 중 시스템의 궁극기: 공격 범위(소용돌이 크기) 증가 + 띄운 적이 떨어질 때 기절
  const hyperUltOn = isUltimate && p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil;
  const hyperUltRadius = (hyperUltOn && p.hyper.ultimateRadiusMultiplier ? p.hyper.ultimateRadiusMultiplier : 1) * (hyperUltOn && p.buffyHyperUltRadiusMult ? p.buffyHyperUltRadiusMult : 1); // 버피(하이퍼차지): 발동 중 궁극기 범위 증가
  const isGadgetShot = !isUltimate && p.gadget === spec;
  const buffyBasicRadius = !isUltimate && !isGadgetShot && p.buffyBasicRadiusMult ? p.buffyBasicRadiusMult : 1; // 버피(기본공격): 기본공격 투사체 크기 증가
  const hyperUltLandStun = hyperUltOn && p.hyper.ultimateLandStun ? p.hyper.ultimateLandStun : 0;
  const hyperProjRadius = p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil && p.buffyHyperProjRadiusMult ? p.buffyHyperProjRadiusMult : 1; // 버피(하이퍼차지): 발동 중 투사체 크기 증가
  const gadgetPierce = isGadgetShot && !!p.buffyGadgetPierce; // 버피(가젯): 가젯 투사체가 적을 관통
  // 하이퍼 차지 발동 중 꽈리의 궁극기: 고추가 벽/맵 끝에 튕기며 bounceTime초 동안 날아다니다 사라짐 (수명 = bounceTime)
  const bounceTime = hyperUltOn && p.hyper.ultimateBounceTime ? p.hyper.ultimateBounceTime : 0;
  // 하이퍼 차지 발동 중 원효대사의 기본공격: 물웅덩이 반경/지속시간 증가
  const hyperPoolOn = !isUltimate && p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil;
  const hyperPoolRadius = hyperPoolOn && p.hyper.poolRadiusMultiplier ? p.hyper.poolRadiusMultiplier : 1;
  const hyperPoolLife = hyperPoolOn && p.hyper.poolLifetimeMultiplier ? p.hyper.poolLifetimeMultiplier : 1;
  // 하이퍼 차지 발동 중 여똥이의 기본공격: 구름 안의 아군/자신을 회복 (1레벨 기준 수치에 캐릭터 레벨의 공격력 배율을 곱함, 5 단위 반올림)
  const hyperPoolHeal = hyperPoolOn && p.hyper.poolHeal ? roundTo(p.hyper.poolHeal * LEVEL_TABLE[clampLevel(p.level)].atk, 5) : 0;

  for (let i = 0; i < pelletCount; i++) {
    const angleOffset = pelletCount > 1 ? -halfSpread + (spreadRad * i) / (pelletCount - 1) : 0;
    const angle = baseAngle + angleOffset;
    // 근수니의 가시: 가운데 가시(centerStraight)는 직선으로, 양옆 가시는 구불구불하게 날아가며 피해가 따로 정해져 있음
    const isCenterPellet = !!spec.centerStraight && pelletCount % 2 === 1 && i === (pelletCount - 1) / 2;
    const pelletDamage = !isCenterPellet && spec.sideDamage != null ? spec.sideDamage : spec.damage;

    bulletIdCounter += 1;
    const sideOffset = handSide * (spec.handOffset || 0); // 조준 방향의 수직으로 손만큼 이동
    // 양손 총알이 모여서 나가게: 손이 있는 쪽의 반대(조준선 쪽)로 살짝 꺾어서 발사 (수). convergeDist 가 없으면 평행하게 나감
    const convergeAngle = handSide && spec.handOffset && spec.convergeDist ? -handSide * Math.atan2(spec.handOffset, spec.convergeDist) : 0;
    const spawnDist = spec.spawnOffset != null ? spec.spawnOffset : PLAYER_RADIUS + 5; // spawnOffset: 몸 중심에서 발사 시작 위치까지의 거리 (해물파전의 신발은 발차기 사거리 끝)
    let spawnX = p.x + Math.cos(angle) * spawnDist - Math.sin(angle) * sideOffset;
    let spawnY = p.y + Math.sin(angle) * spawnDist + Math.cos(angle) * sideOffset;
    if (spec.spawnOffset != null) { // 맵 밖에서 시작하지 않게
      spawnX = Math.max(0, Math.min(ARENA_WIDTH, spawnX));
      spawnY = Math.max(0, Math.min(ARENA_HEIGHT, spawnY));
    }
    match.bullets.push({
      id: bulletIdCounter,
      x: spawnX,
      y: spawnY,
      knockback: spec.knockback || (isUltimate && p.starUltKnockback > 0 ? p.starUltKnockback : 0), // (스타파워 슈 '충격파 샷건': 궁극기 총알도 밀쳐냄) 0보다 크면 맞은 적을 날아온 방향으로 이 거리(px)만큼 밀쳐냄 (여똥이의 가젯 '프링글스')
      allyHeal: !isUltimate && !isGadgetShot && spec.toxicTicks > 0 ? spec.allyHeal : 0, // 고민: 아군은 통과하며 회복
      healedIds: spec.toxicTicks > 0 ? [] : null,
      toxic: spec.toxicTicks > 0 ? { damage: spec.tickDamage, left: spec.toxicTicks, interval: spec.toxicInterval * 1000 } : null,
      sweep: true, // 모든 발사체: 이전 위치~현재 위치 선분 전체로 적중/벽 충돌을 판정 (빠른 탄이 대상/얇은 벽을 건너뛰지 않게)
      prevX: p.x,
      prevY: p.y,
      originX: p.x,
      originY: p.y,
      fresh: true,
      vx: Math.cos(angle + convergeAngle) * spec.speed * gearProjSpeed,
      vy: Math.sin(angle + convergeAngle) * spec.speed * gearProjSpeed,
      ownerId: p.id,
      team: p.team,
      life: bounceTime > 0 ? bounceTime : bulletLife,
      maxLife: bounceTime > 0 ? bounceTime : bulletLife, // 처음 수명 (폭탄 똥이 터지기 직전에 더 빠르게 깜빡이는 연출용)
      damage: pelletDamage,
      closeRange: spec.closeRange || null, // 가까운 거리에서 맞으면 피해 감소 (근수니의 가시)
      distScale: spec.distanceScaling ? { min: spec.minDamage, max: spec.maxDamage, range: Math.max(1, spec.speed * bulletLife * gearProjSpeed) } : null, // 거리 비례 피해 (구지): range = 이 총알의 실제 사거리
      minHitDamage: spec.currentHpRatio > 0 ? (spec.minDamage || 0) : 0, // 비율 피해(진우Park의 하트)의 최소 피해
      executeBelowHp: spec.executeBelowHp || 0, // 0보다 크면 맞은 대상의 현재 체력이 이 값 이하일 때 즉사 (진우Park의 하트)
      currentHpRatio: spec.currentHpRatio > 0 && !isUltimate && !isGadgetShot && p.hasHyper && p.hyper && p.hyper.basicCurrentHpRatio && p.hyperUntil && Date.now() < p.hyperUntil ? p.hyper.basicCurrentHpRatio : (spec.currentHpRatio || 0), // 0보다 크면 고정 피해 대신 대상 현재 체력(+보호막)의 비율만큼 피해 (진우Park의 하트). 하이퍼 차지 발동 중에는 하이퍼의 비율(40%)을 씀
      radius: spec.radius * ((!isUltimate && p.gadget !== spec && hyperActiveOf(p) && p.hyper.basicRadiusMultiplier) || 1) * hyperUltRadius * buffyBasicRadius * hyperProjRadius * hyperShotRadius, // 하이퍼 차지 발동 중 궁극기(시스템)는 크기가 커짐 / 버피(기본공격)는 기본공격 투사체가 커짐
      homing: !isUltimate && p.gadget !== spec && p.form === 'dang' && hyperActiveOf(p) ? p.hyper.dangHomingTurnRate || 0 : 0, // 당황 하이퍼: 당 유도탄
      edgeFlat: !isUltimate && !isGadgetShot && p.buffyEdgeFlat > 0 ? { add: p.buffyEdgeFlat, from: p.buffyEdgeFrom } : null, // 버피(기본공격, 짭새)
      edgeBonus: !isGadgetShot && p.starEdgeDamageMult > 1 ? { mult: p.starEdgeDamageMult, from: p.starEdgeRatio || 0.8 } : null, // 스타파워(수): 사거리 끝에서 맞으면 추가 피해
      hitReload: !isUltimate && !isGadgetShot && p.starHitReload > 0 ? p.starHitReload : 0, // 스타파워(구지): 적중 시 즉시 재장전되는 탄창 수
      breakWalls: isGadgetShot && !!p.buffyGadgetBreakWalls, // 버피(가젯, 수): 지나가는 벽을 부숨
      buffyShot: buffyShotId ? { id: buffyShotId, total: buffyShotTotal } : null, // 버피(기본공격): 이 발사의 총알 번호/전체 개수
      slowOnHit: spec === p.basic.shoe && p.buffyShoeSlowMult < 1 ? { mult: p.buffyShoeSlowMult, sec: p.buffyShoeSlowSec || 1, keepStronger: true } : isGadgetShot && p.buffyGadgetSlowMult < 1 ? { mult: p.buffyGadgetSlowMult, sec: p.buffyGadgetSlowSec || 1 } : (!isGadgetShot && !isUltimate && p.buffyBasicSlowMult < 1 ? { mult: p.buffyBasicSlowMult, sec: p.buffyBasicSlowSec || 0.5 } : (isUltimate && p.starUltSlowMult < 1 ? { mult: p.starUltSlowMult, sec: p.starUltSlowSec || 2 } : null)), // 스타파워(슈): 궁극기에 맞은 적을 느리게 함 / 버피(가젯): 맞은 적을 잠깐 느리게 함 / 버피(기본공격, 진우Park): 기본공격에 맞은 적을 잠깐 느리게 함
      isUltimate,
      chain: !isUltimate && p.gadget !== spec && !!p.gearChainOn, // 파죽지세: 이 발사체가 '0.5초 안에 이어진 기본공격'에서 나왔는지 (궁극기/가젯 제외)
      visual: skinVisual(p, spec.visual), // 스킨이 있으면 발사체 모양만 바뀜 (피해/속도/사거리는 spec 그대로)
      launchDuration: spec.launchDuration || 0, // 0보다 크면 맞은 적을 이 시간(초) 동안 하늘로 띄움 (시스템의 궁극기)
      landDamage: spec.landDamage || 0,         // 띄워진 적이 땅에 떨어질 때 받는 피해
      landStun: hyperUltLandStun,               // 띄워진 적이 땅에 떨어진 뒤 추가로 기절하는 시간(초) (하이퍼 차지 발동 중 시스템의 궁극기)
      pierceTargets: !!spec.pierceTargets || gadgetPierce,      // true면 적을 맞혀도 사라지지 않고 계속 날아가 여러 명을 맞힘
      hitIds: spec.pierceTargets || spec.boomerang || bounceTime > 0 || gadgetPierce ? [] : null,   // 관통 발사체가 이미 맞힌 대상 (같은 대상을 두 번 띄우지 않기 위함. 배열이어야 클라이언트로 전송 가능)
      wallRadius: spec.wallRadius || 0, // 구름은 커도 벽 판정은 작게 (변태 가스)
      // 부메랑(하이퍼 차지 발동 중 미남의 궁극기): outLeft초 동안 앞으로 날아간 뒤 방향을 바꿔 시전자에게 돌아옴 (updateMatch 의 총알 이동에서 처리)
      boomerang: !!spec.boomerang,
      phase: spec.boomerang ? 'out' : null, // 'out'(나가는 중) / 'back'(돌아오는 중)
      outLeft: spec.boomerang ? (spec.boomerangOutTime || 1.2) / gearProjSpeed : 0,
      baseSpeed: spec.speed * gearProjSpeed,
      rampMax: !isUltimate && !isGadgetShot && p.basicSpeedRampMax > 1 ? p.basicSpeedRampMax : 0, // 스타파워(지기): 멀어질수록 빨라지는 기본공격 (사거리 끝에서 이 배율). 0 이면 일반 속도
      rampRange: spec.speed * spec.lifetime * hyperRange, // 위 가속이 있을 때 이 총알의 실제 사거리(px): 이 거리를 날아가면 사라짐 (사거리는 그대로 유지)
      bounce: bounceTime > 0, // true면 벽/맵 끝에 닿아도 사라지지 않고 튕김 (moveBouncingBullet)
      pierceWalls: !!spec.pierceWalls || !!spec.bounceWalls || (isCenterPellet && !isUltimate && !isGadgetShot && !!p.buffyCenterThornPierce), // 벽(장애물)을 무시하고 통과하는 발사체. 벽에 튕기는 발사체(bounceWalls)는 직접 튕김 처리를 하므로 '벽에 닿아 멈춤' 판정만 건너뜀
      wallBounce: !!spec.bounceWalls, // true면 벽/맵 끝에 튕김 (성스럽다의 칼). 적 관통은 하지 않음
      bounceDamageMult: spec.bounceWalls && !isUltimate && !isGadgetShot ? (p.buffyBounceDamageMult || 1) : 1, // 버피(기본공격): 한 번이라도 튕긴 뒤에 맞으면 피해 배율
      bounced: false,
      bounceBonus: spec.bounceWalls && spec.bounceRangeBonus ? bulletLife * spec.bounceRangeBonus : 0, // 처음 튕길 때 늘어나는 수명(초)
      spray: spec.spray || null,               // 스프레이 구름 (어준 마스크)
      sprayHits: spec.spray ? sprayHits : null, // 한 번에 나간 구름들은 같은 기록을 공유
      startRadius: spec.spray ? spec.radius : 0,
      maskBurn: spec.maskSeconds > 0 && hyperActiveOf(p) && p.hyper.maskBurnRatio ? { by: p.id, ratio: p.hyper.maskBurnRatio, every: p.hyper.maskBurnInterval * 1000 } : null, // 하이퍼 중 발사한 마스크
      maskSeconds: spec.maskSeconds || 0,      // 0보다 크면 맞은 적을 마스크에 가둠 (어준 마스크 궁극기)
      breakShield: !!spec.breakShield, // true면 피해 없이 맞은 적의 보호막만 즉시 파괴 (시스템의 가젯 '파괴 바람')
      // 원효대사의 해골물 뿌리기처럼 벽/적에 닿으면 물웅덩이를 생성하는 발사체를 위한 부가 정보
      poolOnImpact: !!spec.poolOnImpact,
      poolRadius: spec.poolRadius ? spec.poolRadius * hyperPoolRadius : spec.poolRadius,
      poolLifetime: spec.poolLifetime ? spec.poolLifetime * hyperPoolLife + (!isUltimate && !isGadgetShot ? (p.buffyBasicPoolLifeBonus || 0) : 0) : spec.poolLifetime, // 버피(기본공격): 웅덩이 지속시간 증가
      poolTickInterval: spec.poolTickInterval,
      poolDamage: spec.poolDamage,
      poolHeal: hyperPoolHeal && spec.poolOnImpact ? (spec.poolHeal || 0) + hyperPoolHeal : spec.poolHeal,
      poolHitSlowMult: spec.type === 'poopgas' && !isUltimate && !isGadgetShot && p.starPoolSlowMult < 1 ? p.starPoolSlowMult : 1, // 스타파워(여똥이): 똥가루 구름에 닿은 적 감속
      poolGas: spec.type === 'poopgas', // 똥가루 구름 여부 (회복이 붙어도 클라이언트가 물이 아니라 똥가루로 그리게 함)
      poolVisual,                         // 웅덩이 모양(예: 계란 흰자, 불 스킨의 불꽃)
      poolOnExpire: !!spec.poolOnExpire, // 사거리 끝에서도 깨져서 웅덩이를 남기는 발사체(계란)
      directDamage: spec.directDamage || 0, // 물웅덩이 생성 전 적에게 직접 적중 시 주는 대미지
      explodeDamage: spec.explodeDamage || 0, // 0보다 크면 적/벽에 닿거나 사거리 끝에서 폭발 (똥파리의 가젯 '폭탄 똥')
      explodeRadius: (spec.explodeRadius || 0) * (isGadgetShot && p.buffyGadgetRadiusMult ? p.buffyGadgetRadiusMult : 1), // 폭발 범위(px) / 버피(가젯, 똥파리): 가젯 폭발 범위 증가
      explodeVisual: spec.explodeVisual || null, // 폭발 이펙트 모양 (차차의 거대 로켓: rocketExplosion). 없으면 기본 폭발
      // 미지의 돌의 돌: 사거리 끝(수명 종료)에서 여러 조각으로 갈라짐 (updateMatch 의 총알 정리에서 spawnStoneShards 로 처리). 기어 투사체 속도 배율도 조각에 같이 적용
      splitInto: spec.split && !isUltimate ? { ...spec.split, count: (hyperActiveOf(p) && p.hyper && p.hyper.basicSplitCount) || spec.split.count, gearSpeed: gearProjSpeed, visual: skinVisual(p, spec.split.visual) } : null, // 스킨이 있으면 갈라진 조각 모양도 바뀜 (바나나 차차)
      // 근수니의 가시: 직선이 아니라 진행 방향 좌우로 사인 곡선을 그리며 날아감 (moveWavyBullet). 이 값들은 파동 투사체에만 붙음
      ...(spec.wave && !isCenterPellet ? {
        waveAmp: spec.wave.amplitude,
        waveFreq: (2 * Math.PI * spec.speed * gearProjSpeed) / spec.wave.length, // 속도가 빨라져도 구불거리는 모양(길이)은 그대로
        wavePhase: i < (pelletCount - 1) / 2 ? 0 : Math.PI, // 왼쪽 절반/오른쪽 절반이 반대 위상 -> 가운데 기준 좌우 대칭 (가운데 가시는 직선)
        waveT: 0,
        waveBaseX: spawnX,
        waveBaseY: spawnY,
        waveDirX: Math.cos(angle),
        waveDirY: Math.sin(angle),
        waveSpeed: spec.speed * gearProjSpeed,
      } : {}),
    });
  }
}

// 파동 투사체(근수니의 가시) 이동: 기준 직선 경로를 따라 나아가면서 좌우로 사인 곡선만큼 흔들린다.
// 처음 0.2초 동안은 흔들림 폭이 점점 커져서 몸에서 자연스럽게 갈라져 나가고, 속도(vx,vy)는 실제 이동 방향으로 갱신해 클라이언트가 가시 방향을 맞게 그린다.
function moveWavyBullet(b, dt) {
  b.waveT += dt;
  b.waveBaseX += b.waveDirX * b.waveSpeed * dt;
  b.waveBaseY += b.waveDirY * b.waveSpeed * dt;
  const ramp = Math.min(1, b.waveT / 0.2);
  const off = b.waveAmp * ramp * Math.sin(b.waveFreq * b.waveT + b.wavePhase);
  const nx = b.waveBaseX - b.waveDirY * off;
  const ny = b.waveBaseY + b.waveDirX * off;
  if (dt > 0) {
    b.vx = (nx - b.x) / dt;
    b.vy = (ny - b.y) / dt;
  }
  b.x = nx;
  b.y = ny;
}

// ===== 블랙홀 (근수니의 궁극기 '중력 덩어리') =====
// 던진 구체가 착지하면 그 자리에 블랙홀이 생긴다. 블랙홀 범위 안에서는
//  - 적(던진 사람의 상대 팀)이 범위에 들어오는 순간 즉시 가운데로 빨려 들어간다 (이미 안에 있다가 가운데로 간 적은 밖으로 나갔다가 다시 들어오면 또 빨려 들어감)
//  - 모든 투사체(아군/적 모두)가 방향과 상관없이 중앙으로 모여든다 (모인 투사체는 중앙에 머무르다 수명이 끝나면 사라짐. 포물선 투척물은 제외)
function findFreeSpotNear(walls, x, y, maxR) {
  if (!collidesWithWalls(walls, x, y, PLAYER_RADIUS)) return { x, y };
  for (let r = 10; r <= maxR; r += 10) {
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      const px = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, x + Math.cos(a) * r));
      const py = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, y + Math.sin(a) * r));
      if (!collidesWithWalls(walls, px, py, PLAYER_RADIUS)) return { x: px, y: py };
    }
  }
  return { x, y };
}
// 버피(하이퍼차지, 근수니): 원에 닿는 벽(물 제외)을 이 경기에서 삭제하고, 빨려 들어가는 연출을 보냄
function suckWalls(match, x, y, radius) {
  const gone = match.walls.filter((w) => !w.isWater && circleIntersectsRect(x, y, radius, w));
  if (!gone.length) return;
  match.walls = match.walls.filter((w) => !gone.includes(w));
  for (const w of gone) {
    effectIdCounter += 1;
    match.effects.push({ id: effectIdCounter, type: 'wallSuck', x, y, rx: w.x, ry: w.y, rw: w.width, rh: w.height, life: 0.6, maxLife: 0.6 });
  }
  io.to(match.id).emit('wallsUpdate', { walls: match.walls });
}

function createBlackHole(match, b) {
  const cfg = b.blackHole;
  const x = Math.max(0, Math.min(ARENA_WIDTH, b.targetX));
  const y = Math.max(0, Math.min(ARENA_HEIGHT, b.targetY));
  if (cfg.breakWalls) suckWalls(match, x, y, cfg.radius); // 버피(하이퍼차지, 근수니): 범위에 닿는 벽을 삭제 (빈 자리 계산보다 먼저)
  const spot = findFreeSpotNear(match.walls, x, y, cfg.radius); // 중심이 벽 안이면 빨려 들어간 적이 벽에 끼지 않게 가까운 빈 자리로
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'blackHole', visual: b.visual === 'astroPlanet' ? 'astroGalaxy' : undefined, x, y, radius: cfg.radius, slowRadius: cfg.slowMultiplier > 0 && cfg.slowMultiplier < 1 ? cfg.radius * (cfg.slowRadiusMultiplier || 1.5) : 0, ownerId: b.ownerId, life: cfg.duration, maxLife: cfg.duration });
  match.blackHoles.push({
    x, y, pullX: spot.x, pullY: spot.y,
    radius: cfg.radius,
    team: b.team,
    ownerId: b.ownerId,
    life: cfg.duration,
    pullSpeed: cfg.pullSpeed,
    slowMult: cfg.slowMultiplier > 0 && cfg.slowMultiplier < 1 ? cfg.slowMultiplier : 1, // 하이퍼 차지로 만든 블랙홀: 주변 적의 이동속도 배율
    slowRadius: cfg.radius * (cfg.slowRadiusMultiplier || 1.5),
    inside: new Set(), // 지금 범위 안에 있는 적 id (범위를 벗어나면 풀려나고, 다시 들어오면 또 끌려감)
  });
}
function updateBlackHoles(match, dt) {
  if (!match.blackHoles || match.blackHoles.length === 0) return;
  const nowMs = Date.now();
  for (const h of match.blackHoles) {
    h.life -= dt;
    if (h.life <= 0) continue;
    // 1) 범위 안의 모든 투사체는 중앙으로 모임
    for (const b of match.bullets) {
      if (b.lob) continue;
      const dx = h.x - b.x;
      const dy = h.y - b.y;
      const d = Math.hypot(dx, dy);
      if (d > h.radius) continue;
      b.waveAmp = 0;       // 구불거리던 가시도 직선으로 끌려감
      b.vx = 0;            // 이동은 아래에서만 처리 (원래 속도가 남아 있으면 중앙을 지나쳐 떨림)
      b.vy = 0;
      b.captured = true;   // 중앙에 모인 투사체: 적을 맞히면 관통형이어도 바로 사라짐 (충돌 판정에서 처리)
      if (d <= 1) { b.x = h.x; b.y = h.y; continue; }
      const step = Math.min(d, h.pullSpeed * dt);
      b.x += (dx / d) * step;
      b.y += (dy / d) * step;
    }
    // 2) 적이 범위에 들어오면 즉시 가운데로 빨려 들어가고, 블랙홀이 사라질 때까지 범위 안에 있는 동안 계속 가운데로 끌려감(이동 불가)
    for (const pid in match.players) {
      const t = match.players[pid];
      if (!t.alive || t.team === h.team) continue;
      if (isMasked(t, nowMs)) continue; // 마스크에 갇힌 적은 끌려오지 않음
      if (t.leaping || t.airborneTimeLeft > 0) continue; // 공중에 있는 동안은 영향 없음 (착지 후 범위 안이면 다시 끌려옴)
      const inside = Math.hypot(t.x - h.x, t.y - h.y) < h.radius;
      const was = h.inside.has(pid);
      if (!inside) { if (was) h.inside.delete(pid); continue; } // 순간이동 등으로 범위를 벗어나면 풀려남
      if (!was) h.inside.add(pid);
      const moved = Math.hypot(t.x - h.pullX, t.y - h.pullY);
      if (moved > 0.5) {
        if (moved > 30) { // 눈에 띄게 끌려올 때만 연출/알림 (매 틱 보내지 않음)
          effectIdCounter += 1;
          match.effects.push({ id: effectIdCounter, type: 'blackHolePull', x: t.x, y: t.y, toX: h.pullX, toY: h.pullY, life: 0.3, maxLife: 0.3 });
          const pulledSocket = io.sockets.sockets.get(pid); // 연습 대결의 AI 봇은 가짜 소켓이라 여기서 undefined (봇 위치는 서버가 직접 다룸)
          if (pulledSocket) pulledSocket.emit('forcePosition', { x: h.pullX, y: h.pullY });
        }
        t.x = h.pullX;
        t.y = h.pullY;
      }
      t.dashing = false;       // 돌진/넉백 중이었다면 끊김
      t.knockbackTimeLeft = 0;
      // 이동은 클라이언트가 자기 위치를 직접 보내는 방식이라, 서버가 위치만 바꾸면 곧바로 옛 위치로 되돌아간다.
      // 그래서 끌려가는 동안은 pullLockUntil 로 서버가 위치를 제어한다 (playerUpdate 가 위치 입력을 무시하고, 클라이언트는 서버 위치를 따라감). 매 틱 갱신하므로 블랙홀이 사라지면 곧 풀림
      t.pullLockUntil = nowMs + 250;
      t.lastServerControlAt = nowMs;
    }
  }
  match.blackHoles = match.blackHoles.filter((h) => h.life > 0);
}

// 근접 공격(변기통의 뚫어뻥 휘두르기 등): 발사체 없이 즉시 판정되는 부채꼴 범위 공격
// spec.angleDegrees: 바라보는 방향을 중심으로 한 부채꼴의 전체 각도, spec.range: 부채꼴 반경
// spec.knockback이 있으면 맞은 대상을 공격자 반대 방향(바깥쪽)으로 밀어낸다
// 모카의 밧줄(가젯): p 에서 angle 방향으로 range 만큼 밧줄을 뻗어 가장 먼저 닿는 것을 찾는다.
// 적(보이는 적 플레이어)에 닿으면 몸이 맞닿는 거리까지, 벽/맵 끝에 닿으면 그 벽 바로 앞(몸이 들어갈 수 있는 마지막 자리)까지의 돌진 거리를 돌려준다.
function grappleCast(match, p, angle, range) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const STEP = 5;
  const fits = (x, y) => x >= PLAYER_RADIUS && x <= ARENA_WIDTH - PLAYER_RADIUS && y >= PLAYER_RADIUS && y <= ARENA_HEIGHT - PLAYER_RADIUS && !collidesWithWalls(match.walls, x, y, PLAYER_RADIUS);
  for (let d = STEP; d <= range; d += STEP) {
    const x = p.x + dx * d;
    const y = p.y + dy * d;
    for (const pid in match.players) { // 적이 먼저 닿는지 (은신/공중에 있는 적은 밧줄이 닿지 않음)
      const e = match.players[pid];
      if (pid === p.id || !e.alive || e.team === p.team || e.invisible || e.leaping || e.airborneTimeLeft > 0) continue;
      if (Math.hypot(e.x - x, e.y - y) < PLAYER_RADIUS + 4) {
        const ed = Math.hypot(e.x - p.x, e.y - p.y);
        return { kind: 'enemy', dashDist: Math.max(0, ed - PLAYER_RADIUS * 2), tipX: e.x, tipY: e.y, targetId: pid };
      }
    }
    if (x < 0 || x > ARENA_WIDTH || y < 0 || y > ARENA_HEIGHT || collidesWithWalls(match.walls, x, y, 2)) { // 얇은 밧줄 끝이 벽에 닿음
      let dd = d - STEP;
      while (dd > 0 && !fits(p.x + dx * dd, p.y + dy * dd)) dd -= STEP; // 벽 바로 앞 = 몸이 들어갈 수 있는 마지막 자리
      return { kind: 'wall', dashDist: Math.max(0, dd), tipX: Math.max(0, Math.min(ARENA_WIDTH, x)), tipY: Math.max(0, Math.min(ARENA_HEIGHT, y)) };
    }
  }
  return { kind: 'miss', dashDist: 0, tipX: p.x + dx * range, tipY: p.y + dy * range };
}

function performMeleeAttack(match, p, spec, isUltimate, angle = p.angle, stabIndex = 0) {
  if (spec.sweepOffsets) angle += (spec.sweepOffsets[stabIndex] || 0) * Math.PI / 180; // 퍼맨: 왼쪽부터 오른쪽으로 차례대로 찌름
  // 하이퍼 차지 발동 중 기본공격 사거리/범위 증가 (모카): 판정과 화면 이펙트(부채꼴 크기)가 같은 값을 쓰도록 여기서 한 번에 계산
  const hyperBasicOn = !isUltimate && p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil;
  const hyperBasicRange = hyperBasicOn && p.hyper.basicRangeMultiplier ? p.hyper.basicRangeMultiplier : 1;
  const hyperBasicAngle = hyperBasicOn && p.hyper.basicAngleMultiplier ? p.hyper.basicAngleMultiplier : 1;
  const hyperCenterAngle = hyperBasicOn && p.hyper.basicCenterAngleMultiplier ? p.hyper.basicCenterAngleMultiplier : 1; // 하이퍼 차지(중간): 크리티컬(양팔이 모이는 정면) 범위 증가
  const centerAngleDeg = (spec.centerAngleDegrees || 30) * hyperCenterAngle;
  // 하이퍼 차지 발동 중 궁극기 전방위 공격 (업할): 부채꼴 각도를 360도로 만들어 조준 방향과 상관없이 사거리 안의 모든 적/터렛/닭이 맞음 (판정과 화면 이펙트가 같은 값을 씀)
  const hyperUltOmni = isUltimate && p.hasHyper && p.hyper && p.hyper.ultimateOmni && p.hyperUntil && Date.now() < p.hyperUntil;
  const arcDegrees = hyperUltOmni ? 360 : (spec.angleDegrees || 90) * hyperBasicAngle;
  const halfAngle = (arcDegrees * Math.PI) / 180 / 2;
  // 스타파워(변기통 '강타'): 체력이 starLowHpRatio 이하이면 기본공격 사거리/밀치는 거리 증가. 스타파워(변기통 '헛스윙'): 탄창이 가득 찼을 때의 기본공격이면 맞은 적을 공중에 띄움
  const starLowHpOn = !isUltimate && p.starLowHpRatio > 0 && p.hp <= p.maxHp * p.starLowHpRatio;
  const starKnockback = (spec.knockback || 0) * (starLowHpOn ? p.starLowHpKnockbackMult : 1);
  const starLaunchOn = !isUltimate && !!p.starFullAmmoShot && p.starFullLaunchLandDamage > 0;
  p.starFullAmmoShot = false; // 한 번의 공격에만 적용
  const starLaunchLandDamage = starLaunchOn ? roundTo(p.starFullLaunchLandDamage * LEVEL_TABLE[clampLevel(p.level)].atk, 5) : 0; // 1레벨 기준 수치에 캐릭터 레벨의 공격력 배율을 곱함
  const range = (spec.range || 120) * hyperBasicRange * (!isUltimate && p.buffyBasicRangeMult > 1 ? p.buffyBasicRangeMult : 1) * (starLowHpOn ? p.starLowHpRangeMult : 1); // 버피(기본공격, 중간): 사거리 증가 / 스타파워(변기통): 체력이 낮을 때 사거리 증가
  // 판정 보정(모카): 상대 몸통 크기만큼 각도를 너그럽게 보고, 위치 오차를 감안해 판정 거리를 조금 더 준다
  const reachPad = spec.hitAssist ? (spec.hitPadding || 0) : 0;
  const angleSlack = (distance, bodyRadius) => {
    if (!spec.hitAssist) return 0;
    if (distance <= bodyRadius) return Math.PI; // 몸이 겹칠 만큼 가까우면 방향과 상관없이 적중
    return Math.asin(Math.min(1, bodyRadius / distance));
  };

  // 클라이언트가 부채꼴 스윙을 그릴 수 있도록 시각 이펙트로 전달
  effectIdCounter += 1;
  match.effects.push({
    id: effectIdCounter,
    type: 'melee',
    ownerId: p.id,
    x: p.x,
    y: p.y,
    angle,
    arcDegrees,
    centerArcDegrees: spec.centerDamage > 0 ? centerAngleDeg : 0, // 중간: 양팔이 모이는 정면 범위(연출용)
    radius: range,
    visual: skinVisual(p, spec.visual) || null, // 스킨이 있으면 근접 공격 연출 모양이 바뀜 (예: 변기통 용사의 검)
    side: stabIndex % 2 === 0 ? -1 : 1, // 양손 찌르기: 왼손/오른손 번갈아 표시
    life: spec.effectLife || EFFECT_LIFETIME,
    maxLife: spec.effectLife || EFFECT_LIFETIME, // 클라이언트가 동작 진행도(0~1)를 계산하는 기준
  });

  for (const pid in match.players) {
    if (match.over) break;
    if (pid === p.id) continue;
    const target = match.players[pid];
    if (!target.alive) continue;
    if (!FRIENDLY_FIRE && target.team === p.team) continue;

    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > range + PLAYER_RADIUS + reachPad) continue;

    // 목표가 공격자가 바라보는 방향 기준 부채꼴 각도 안에 있는지 확인
    let diff = Math.atan2(dy, dx) - angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > halfAngle + angleSlack(dist, PLAYER_RADIUS)) continue;

    // 양팔이 모이는 지점(조준 방향 정면)에서 맞으면 광역 피해 대신 중앙 피해 (중간). 몸 크기만큼 각도를 너그럽게 봄
    let hitDamage = spec.damage;
    if (spec.centerDamage > 0) {
      const centerHalf = ((centerAngleDeg * Math.PI) / 180) / 2;
      const centerSlack = dist <= PLAYER_RADIUS ? Math.PI : Math.asin(Math.min(1, PLAYER_RADIUS / dist));
      if (Math.abs(diff) <= centerHalf + centerSlack) hitDamage = spec.centerDamage;
    }
    applyDamage(match, target, hitDamage, p.id, { chargeShooter: !isUltimate, chain: !isUltimate && p.gearChainOn });
    if (spec.comboBonus > 0 && p.comboHits) { // 퍼맨: 한 번의 공격에서 모두 맞히면 추가 피해
      p.comboHits[pid] = (p.comboHits[pid] || 0) + 1;
      if (p.comboHits[pid] === spec.stabCount && target.alive && !match.over) applyDamage(match, target, spec.comboBonus, p.id, { chargeShooter: false });
    }
    if (!isUltimate && p.buffyHitSpeedMult > 1) p.buffyHitSpeedUntil = Date.now() + (p.buffyHitSpeedSec || 0.2) * 1000; // 버피(기본공격): 적을 맞히면 잠깐 이동속도 증가
    if (!isUltimate && p.buffyBasicSlowMult < 1 && target.alive && !(target.invincibleUntil && Date.now() < target.invincibleUntil)) { // 스타파워(중간): 기본공격에 맞은 적의 이동속도를 잠깐 낮춤 (매 틱 계산에서 적용)
      target.slowMult = p.buffyBasicSlowMult;
      target.slowUntil = Date.now() + (p.buffyBasicSlowSec || 1) * 1000;
    }
    if (match.over) break;

    // 스타파워(변기통 '헛스윙'): 탄창이 가득 찬 상태의 기본공격에 맞은 적을 공중에 띄움 (착지할 때 추가 피해)
    if (starLaunchOn && target.alive) launchTarget(match, target, { launchDuration: p.starFullLaunchSec, landDamage: starLaunchLandDamage, landStun: 0, ownerId: p.id });

    // 기절(업할의 지진): 점프 중이거나 무적인 대상은 피해와 마찬가지로 기절도 받지 않는다. 죽은 대상은 리스폰 시 기절이 초기화됨
    if (spec.stunDuration > 0 && target.alive && !target.leaping && !(target.invincibleUntil && Date.now() < target.invincibleUntil)) {
      target.stunnedUntil = Math.max(target.stunnedUntil || 0, Date.now() + spec.stunDuration * 1000);
    }

    // 넉백: 즉시 순간이동시키지 않고, 방향/거리만 기록해서 이후 updateMatch 틱마다
    // 점점 감속하며 자연스럽게 날아가도록 처리한다 (실제 이동은 아래 넉백 처리 루프에서 수행)
    if (starKnockback && dist > 0.001 && !(target.invincibleUntil && Date.now() < target.invincibleUntil)) {
      target.knockbackDirX = dx / dist;
      target.knockbackDirY = dy / dist;
      target.knockbackDistance = starKnockback; // 스타파워(변기통 '강타')가 켜져 있으면 늘어난 밀치는 거리
      target.knockbackTimeLeft = KNOCKBACK_DURATION;
      target.knockbackTotalTime = KNOCKBACK_DURATION;
    }
  }

  // 진정의 기본공격: 같은 부채꼴 안에 있는 아군(자신 제외)의 체력을 allyHeal만큼 회복 (최대 체력 초과 불가)
  if (spec.allyHeal > 0 && !match.over) {
    const healAmt = Math.round(spec.allyHeal * getDamageMultiplier(p));
    for (const pid in match.players) {
      if (pid === p.id) continue;
      const ally = match.players[pid];
      if (!ally.alive || ally.team !== p.team) continue;
      const adx = ally.x - p.x;
      const ady = ally.y - p.y;
      const adist = Math.sqrt(adx * adx + ady * ady);
      if (adist > range + PLAYER_RADIUS) continue;
      let adiff = Math.atan2(ady, adx) - angle;
      while (adiff > Math.PI) adiff -= Math.PI * 2;
      while (adiff < -Math.PI) adiff += Math.PI * 2;
      if (Math.abs(adiff) > halfAngle + (adist <= PLAYER_RADIUS ? Math.PI : Math.asin(Math.min(1, PLAYER_RADIUS / adist)))) continue;
      const before = ally.hp;
      ally.hp = Math.min(ally.maxHp, ally.hp + healAmt * (ally.gearHealMult || 1)); // 회복 기어: 회복받는 쪽의 회복량 증가
      const gained = Math.round(ally.hp - before);
      if (gained > 0) {
        effectIdCounter += 1;
        match.effects.push({ id: effectIdCounter, type: 'healPlus', x: ally.x, y: ally.y, amount: gained, ownerId: p.id, life: 0.8, maxLife: 0.8 });
      }
    }
  }

  // 버피(기본공격, 진정): 기본공격을 할 때마다 자신도 회복 (최대 체력 초과 불가, 회복 기어 적용)
  if (spec.allyHeal > 0 && p.buffyBasicSelfHeal > 0 && p.alive && !match.over) {
    const beforeSelf = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + p.buffyBasicSelfHeal * (p.gearHealMult || 1));
    const gainedSelf = Math.round(p.hp - beforeSelf);
    if (gainedSelf > 0) {
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'healPlus', x: p.x, y: p.y, amount: gainedSelf, ownerId: p.id, life: 0.8, maxLife: 0.8 });
    }
  }

  // 적 터렛(성스럽다의 저격 터렛)도 근접 공격 범위/각도 판정에 함께 포함시켜 파괴할 수 있게 함
  for (const turret of match.turrets) {
    if (match.over) break;
    if (!FRIENDLY_FIRE && turret.team === p.team) continue;

    const tdx = turret.x - p.x;
    const tdy = turret.y - p.y;
    const tdist = Math.sqrt(tdx * tdx + tdy * tdy);
    if (tdist > range + turret.radius + reachPad) continue;

    let tdiff = Math.atan2(tdy, tdx) - angle;
    while (tdiff > Math.PI) tdiff -= Math.PI * 2;
    while (tdiff < -Math.PI) tdiff += Math.PI * 2;
    if (Math.abs(tdiff) > halfAngle + angleSlack(tdist, turret.radius)) continue;

    let turretDamage = spec.damage;
    if ((turret.isGate || turret.isBox) && spec.centerDamage > 0) { // 문지기 모드의 문 / 쏘우다운 상자: 양팔이 모이는 정면에 맞으면 캐릭터에게 주는 것과 똑같이 광역 피해 대신 크리티컬(중앙) 피해 (겹쳐서 더하지 않음)
      const centerHalfT = ((centerAngleDeg * Math.PI) / 180) / 2;
      const centerSlackT = tdist <= turret.radius ? Math.PI : Math.asin(Math.min(1, turret.radius / tdist));
      if (Math.abs(tdiff) <= centerHalfT + centerSlackT) turretDamage = spec.centerDamage;
    }
    hurtObject(match, turret, turretDamage * getDamageMultiplier(p) * (p.nonCharDamageMult || 1), p.id); // 쏘우다운 상자: 에너지 드링크 개수만큼 공격력 증가 적용 / 스타파워: 캐릭터가 아닌 대상 피해 증가
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);

  // 적 닭도 근접 공격 범위/각도 판정에 포함
  for (const chicken of match.chickens) {
    if (match.over) break;
    if (!FRIENDLY_FIRE && chicken.team === p.team) continue;
    const cdx = chicken.x - p.x;
    const cdy = chicken.y - p.y;
    const cdist = Math.sqrt(cdx * cdx + cdy * cdy);
    if (cdist > range + chicken.radius + reachPad) continue;
    let cdiff = Math.atan2(cdy, cdx) - angle;
    while (cdiff > Math.PI) cdiff -= Math.PI * 2;
    while (cdiff < -Math.PI) cdiff += Math.PI * 2;
    if (Math.abs(cdiff) > halfAngle + angleSlack(cdist, chicken.radius)) continue;
    hitChicken(match, chicken, spec.damage * getDamageMultiplier(p) * (p.nonCharDamageMult || 1), p.id, { charge: !isUltimate }); // 스타파워: 캐릭터가 아닌 대상 피해 증가
  }
  match.chickens = match.chickens.filter((c) => c.hp > 0);

  // 배추의 가젯(배춧잎 치유): 효과가 남아 있으면, 기본공격 한 번마다 범위 안의 아군(자신 제외)을 회복시키고 횟수를 1 줄인다 (아군이 없어도 횟수는 줄어듦)
  if (!isUltimate && p.healCharges > 0 && !match.over) {
    p.healCharges -= 1;
    const healAmt = Math.round((p.healChargeAmount || 0) * getDamageMultiplier(p));
    const healed = [];
    for (const pid in match.players) {
      if (pid === p.id) continue;
      const ally = match.players[pid];
      if (!ally.alive || ally.team !== p.team) continue;
      if (Math.hypot(ally.x - p.x, ally.y - p.y) > range + PLAYER_RADIUS) continue;
      ally.hp = Math.min(ally.maxHp, ally.hp + healAmt * (ally.gearHealMult || 1)); // 회복 기어: 회복받는 쪽의 회복량 증가
      healed.push(ally.id);
    }
    // 회복이 적용된 공격은 원 연출을 초록색으로 바꾸고, 회복 받은 아군 위에 초록 + 표시를 띄운다
    for (let i = match.effects.length - 1; i >= 0 && i >= match.effects.length - 40; i--) {
      const e = match.effects[i];
      if (e.type === 'melee' && e.ownerId === p.id) { e.heal = true; break; } // 방금 이 공격으로 만든 원 연출
    }
    for (const aid of healed) {
      const ally = match.players[aid];
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'healPlus', x: ally.x, y: ally.y, amount: healAmt, ownerId: p.id, life: 0.8, maxLife: 0.8 });
    }
  }
}

// ===== 지방이: 구르기 / 충돌 피해 / 열 배출 =====
const ROLL_MOVE_GRACE_MS = 150; // 마지막으로 움직인 지 이 시간 안이면 '달리는 중'으로 봄

// 기본공격 '열 배출': 자기 주변(blastRadius)의 적/터렛/닭에게 광역 피해를 주고, 잠깐 동안 빨라짐
function startVent(match, p, now) {
  const b = p.basic;
  p.ventUntil = now + (b.ventSeconds || 1.5) * 1000;
  p.rollRatio = Math.min(1, (p.rollRatio || 0) + (b.ventRollBoost || 0));
  const radius = b.blastRadius || 140;
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'ventBurst', ownerId: p.id, x: p.x, y: p.y, radius, big: false, life: 0.6, maxLife: 0.6 });
  for (const tid in match.players) {
    if (match.over) break;
    if (tid === p.id) continue;
    const t = match.players[tid];
    if (!t.alive || (!FRIENDLY_FIRE && t.team === p.team)) continue;
    if (Math.hypot(t.x - p.x, t.y - p.y) > radius + PLAYER_RADIUS) continue;
    applyDamage(match, t, b.damage, p.id, { chargeShooter: true });
  }
  for (const turret of match.turrets) {
    if (!FRIENDLY_FIRE && turret.team === p.team) continue;
    if (Math.hypot(turret.x - p.x, turret.y - p.y) > radius + turret.radius) continue;
    hurtObject(match, turret, b.damage * getDamageMultiplier(p) * (p.nonCharDamageMult || 1), p.id);
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);
  for (const chicken of match.chickens) {
    if (!FRIENDLY_FIRE && chicken.team === p.team) continue;
    if (Math.hypot(chicken.x - p.x, chicken.y - p.y) > radius + chicken.radius) continue;
    hitChicken(match, chicken, b.damage * getDamageMultiplier(p) * (p.nonCharDamageMult || 1), p.id, { charge: true });
  }
  match.chickens = match.chickens.filter((c) => c.hp > 0);
}

// 매 틱: 구르기 속도(rollRatio)를 갱신하고 부딪힌 적에게 피해를 줌
function updateRollers(match, dt, now) {
  for (const pid in match.players) {
    const p = match.players[pid];
    if (!p.roll) continue;
    const r = p.roll;
    if (!p.alive || p.dashing || p.leaping || p.airborneTimeLeft > 0 || p.knockbackTimeLeft > 0 || (p.stunnedUntil && now < p.stunnedUntil) || p.carriedBy) {
      p.rollRatio = 0; p.rollDirX = 0; p.rollDirY = 0; // 조작할 수 없으면 속도 초기화
      continue;
    }
    const overdrive = !!(p.overdriveUntil && now < p.overdriveUntil);
    const moving = !!(p.lastMoveAt && now - p.lastMoveAt < ROLL_MOVE_GRACE_MS);
    if (moving) {
      const mdx = p.moveDirX || 0, mdy = p.moveDirY || 0;
      const hasDir = p.rollDirX !== 0 || p.rollDirY !== 0;
      const dot = p.rollDirX * mdx + p.rollDirY * mdy;
      if (!hasDir || dot >= Math.cos((r.turnDegrees * Math.PI) / 180)) {
        p.rollRatio = Math.min(1, p.rollRatio + dt / (r.rampSeconds / (overdrive ? r.overdriveRampMult : 1)));
      } else {
        p.rollRatio = 0; // 방향을 크게 꺾거나 벽에 부딪혀 미끄러지면 속도 초기화
      }
      p.rollDirX = mdx; p.rollDirY = mdy;
      if (overdrive) p.rollRatio = Math.max(p.rollRatio, r.overdriveMinRatio);
    } else {
      p.rollRatio = Math.max(0, p.rollRatio - dt / r.stopDecaySeconds);
      p.rollDirX = 0; p.rollDirY = 0;
    }

    // ===== 충돌 피해: 달리는 동안 몸이 닿은 적/터렛/닭에게 현재 속도에 따라 minDamage ~ maxDamage 피해 (1레벨 기준, 공격력 배율은 applyDamage 가 곱함) =====
    if (!moving || match.over) continue;
    const ratio = p.rollRatio;
    const dmg = Math.round(r.minDamage + (r.maxDamage - r.minDamage) * ratio);
    const cdMs = r.hitCooldownSec * 1000;
    let hitAny = false;
    for (const tid in match.players) {
      if (tid === pid) continue;
      const t = match.players[tid];
      if (!t.alive || (!FRIENDLY_FIRE && t.team === p.team)) continue;
      if (t.leaping || t.airborneTimeLeft > 0 || (t.invincibleUntil && now < t.invincibleUntil)) continue;
      const dx = t.x - p.x, dy = t.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > PLAYER_RADIUS * 2) continue;
      if (now - (p.rollHitAt[tid] || 0) < cdMs) continue;
      p.rollHitAt[tid] = now;
      applyDamage(match, t, dmg, p.id, { chargeShooter: true });
      hitAny = true;
      if (t.alive && dist > 0.001) { // 속도에 비례해 밀려남
        t.knockbackDirX = dx / dist;
        t.knockbackDirY = dy / dist;
        t.knockbackDistance = r.knockbackMin + (r.knockbackMax - r.knockbackMin) * ratio;
        t.knockbackTimeLeft = KNOCKBACK_DURATION;
        t.knockbackTotalTime = KNOCKBACK_DURATION;
      }
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'rollBump', ownerId: p.id, x: (p.x + t.x) / 2, y: (p.y + t.y) / 2, ratio, life: 0.4, maxLife: 0.4 });
      if (match.over) break;
    }
    if (match.over) break;
    for (const turret of match.turrets) {
      if (!FRIENDLY_FIRE && turret.team === p.team) continue;
      if (Math.hypot(turret.x - p.x, turret.y - p.y) > PLAYER_RADIUS + turret.radius) continue;
      const key = `t${turret.id}`;
      if (now - (p.rollHitAt[key] || 0) < cdMs) continue;
      p.rollHitAt[key] = now;
      hurtObject(match, turret, dmg * getDamageMultiplier(p) * (p.nonCharDamageMult || 1), p.id);
      hitAny = true;
    }
    match.turrets = match.turrets.filter((t) => t.hp > 0);
    for (const chicken of match.chickens) {
      if (!FRIENDLY_FIRE && chicken.team === p.team) continue;
      if (Math.hypot(chicken.x - p.x, chicken.y - p.y) > PLAYER_RADIUS + chicken.radius) continue;
      const key = `c${chicken.id}`;
      if (now - (p.rollHitAt[key] || 0) < cdMs) continue;
      p.rollHitAt[key] = now;
      hitChicken(match, chicken, dmg * getDamageMultiplier(p) * (p.nonCharDamageMult || 1), p.id, { charge: false });
      hitAny = true;
    }
    match.chickens = match.chickens.filter((c) => c.hp > 0);
    if (hitAny) p.rollRatio = Math.max(0, p.rollRatio * (1 - r.hitSpeedLoss)); // 부딪히면 속도를 잃음
  }
}

// 저격 터렛(성스럽다 궁극기): 자신의 위치에 설치되어, 사거리 안의 적 중 가장 가까운 대상을
// 자동으로 조준해 일정 주기마다 총알을 발사한다 (실제 조준/발사는 updateMatch의 터렛 AI 루프에서 처리)
function spawnTurret(match, p, spec) {
  // 같은 사람이 이미 설치한 터렛이 한도(기본 1개)만큼 남아있으면 가장 오래된 터렛부터 제거하고 새로 설치 (터렛이 무한히 쌓이지 않도록)
  // 스타파워(성스럽다 '터렛 증설'): 한도가 2개로 늘어남
  const maxTurrets = Math.max(1, p.starMaxTurrets || 1);
  const myTurrets = match.turrets.filter((t) => t.ownerId === p.id && !t.isGate && !t.isBox && !t.isTotem); // match.turrets 는 설치 순서대로 쌓이므로 앞쪽이 가장 오래된 터렛
  const removeCount = Math.max(0, myTurrets.length - (maxTurrets - 1));
  if (removeCount > 0) {
    const removeIds = new Set(myTurrets.slice(0, removeCount).map((t) => t.id));
    match.turrets = match.turrets.filter((t) => !removeIds.has(t.id));
  }
  const turretHp = spec.hp + (p.starTurretHpBonus || 0); // 스타파워(성스럽다 '강화 장갑'): 터렛 체력 +3000

  turretIdCounter += 1;
  match.turrets.push({
    id: turretIdCounter,
    ownerId: p.id,
    team: p.team,
    x: p.x,
    y: p.y,
    hp: turretHp,
    maxHp: turretHp,
    radius: spec.radius || 22,
    range: spec.range || 400,
    fireInterval: spec.fireInterval || 2,
    fireCooldown: 0,
    damage: spec.damage,
    bulletSpeed: spec.bulletSpeed || 800,
    bulletRadius: spec.bulletRadius || 6,
    bulletLifetime: spec.bulletLifetime || 1.2,
    visual: skinVisual(p, spec.visual || 'turret'), // 스킨이 있으면 터렛 겉모습만 바뀜 (예: 성스럽다 똥 스킨의 변기통)
  });
}

// 토템(달걀귀신 궁극기): 자신의 위치에 체력이 있는 토템을 설치. 사격은 하지 않고 반경 안의 아군 공격력을 올린다 (오라는 updateMatch 에서 계산)
function spawnTotem(match, p, spec) {
  match.turrets = match.turrets.filter((t) => !(t.ownerId === p.id && t.isTotem)); // 내 토템은 1개만
  turretIdCounter += 1;
  match.turrets.push({
    id: turretIdCounter, ownerId: p.id, team: p.team, x: p.x, y: p.y,
    hp: spec.hp, maxHp: spec.hp, radius: spec.radius || 24,
    range: 0, fireInterval: 9999, fireCooldown: 9999, damage: 0, bulletSpeed: 0, bulletRadius: 0, bulletLifetime: 0,
    isTotem: true, auraRadius: spec.auraRadius || 300, damageBonus: spec.damageBonus || 0.25,
    visual: 'totem',
  });
}

// 닭 소환(엑헤 궁극기): 자신의 위치 옆에 닭을 소환한다. 실제 추격/공격은 updateMatch의 닭 AI 루프에서 처리
function spawnChicken(match, p, spec) {
  // 같은 사람의 닭이 한도(기본 1마리)만큼 남아있으면 가장 오래된 닭부터 제거하고 새로 소환 (닭이 무한히 쌓이지 않도록)
  // 버피(하이퍼차지, 엑헤): 하이퍼 차지 발동 중에는 한도가 늘어남 (하이퍼가 끝난 뒤 소환하면 다시 1마리로 정리됨)
  const hyperOnC = p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil;
  const maxChickens = hyperOnC && p.buffyHyperMaxChickens > 1 ? p.buffyHyperMaxChickens : 1;
  const myChickens = match.chickens.filter((c) => c.ownerId === p.id);
  const removeCount = Math.max(0, myChickens.length - (maxChickens - 1));
  if (removeCount > 0) {
    const removeIds = new Set(myChickens.slice(0, removeCount).map((c) => c.id)); // match.chickens 는 소환 순서대로 쌓이므로 앞쪽이 가장 오래된 닭
    match.chickens = match.chickens.filter((c) => !removeIds.has(c.id));
  }

  chickenIdCounter += 1;
  match.chickens.push({
    id: chickenIdCounter,
    visual: skinVisual(p, 'chicken'), // 스킨이 있으면 닭 대신 다른 모습(검은 고양이)이 나옴 (체력/피해/속도는 그대로)
    ownerId: p.id,
    team: p.team,
    x: p.x + Math.cos(p.angle) * (PLAYER_RADIUS + spec.radius + 6),
    y: p.y + Math.sin(p.angle) * (PLAYER_RADIUS + spec.radius + 6),
    hp: spec.hp,
    maxHp: spec.hp,
    radius: spec.radius || 16,
    damage: spec.damage,
    attackInterval: spec.attackInterval || 0.8,
    attackRange: spec.attackRange || 14,
    attackCooldown: 0.3,
    moveSpeed: spec.moveSpeed || 220,
    chaseRange: spec.chaseRange || 700,
    chargeRange: spec.chargeRange || 300,
    chargeSpeed: spec.chargeSpeed || 950,
    chargeMaxTime: spec.chargeMaxTime || 0.6,
    retreatTime: spec.retreatTime != null ? spec.retreatTime : 0.4,
    retreatSpeed: spec.retreatSpeed || 450,
    retreatTimeLeft: 0,       // 돌격 후 물러나는 동작이 끝날 때까지 남은 시간(초)
    charging: false,          // 적에게 돌격 중이면 true
    chargeTimeLeft: 0,        // 현재 돌격이 끝날 때까지 남은 시간(초)
    life: spec.duration || 8, // 남은 지속 시간(초)
    peckTimer: 0,             // 부딪히는 순간 연출용 (클라이언트에서 사용)
  });

  // 소환 위치가 벽 안이면 소환자 위치로 대체
  const c = match.chickens[match.chickens.length - 1];
  if (collidesWithWalls(match.walls, c.x, c.y, c.radius)) { c.x = p.x; c.y = p.y; }
}

// 닭 이동: 벽에 닿아도 옆으로 미끄러지도록 축별로 검사
function moveChicken(match, c, dirX, dirY, step) {
  const nx = Math.max(c.radius, Math.min(ARENA_WIDTH - c.radius, c.x + dirX * step));
  const ny = Math.max(c.radius, Math.min(ARENA_HEIGHT - c.radius, c.y + dirY * step));
  if (!collidesWithWalls(match.walls, nx, c.y, c.radius)) c.x = nx;
  if (!collidesWithWalls(match.walls, c.x, ny, c.radius)) c.y = ny;
}

// 웅덩이 틱 피해량: firstDamage 가 있는 웅덩이(엑헤의 흰자)는 대상마다 첫 피해에만 firstDamage, 이후는 damage
function poolDamageFor(pool, key) {
  if (!(pool.firstDamage > 0)) return pool.damage;
  if (pool.firstHitIds.includes(key)) return pool.damage;
  pool.firstHitIds.push(key);
  return pool.firstDamage;
}

// 물웅덩이(원효대사): 벽 또는 적과 충돌한 poolOnImpact 발사체가 남기는 물웅덩이를 생성한다
function spawnWaterPool(match, b) {
  waterPoolIdCounter += 1;
  match.waterPools.push({
    id: waterPoolIdCounter,
    x: b.x,
    y: b.y,
    radius: b.poolRadius,
    ownerId: b.ownerId,
    team: b.team,
    life: b.poolLifetime,       // 남은 지속 시간(초)
    maxLife: b.poolLifetime,    // 처음 지속 시간(초) - 터지는 순간 연출용
    tickTimer: 0,                 // 다음 대미지/회복 틱까지 누적된 시간
    tickInterval: b.poolTickInterval,
    damage: b.poolDamage,
    heal: b.poolHeal,
    gas: !!b.poolGas,
    hitSlowMult: b.poolHitSlowMult < 1 ? b.poolHitSlowMult : 1, // 1보다 작으면 이 구름에 닿은 적은 틱마다 이 배율로 잠깐 느려짐 (여똥이 스타파워)
    visual: b.poolVisual || null,
    firstDamage: b.poolFirstDamage || 0,   // 0보다 크면: 이 웅덩이 피해를 처음 받는 대상(플레이어/터렛/닭)은 damage 대신 이 값을 받음
    firstHitIds: [],                       // 이미 첫 피해를 받은 대상('p:아이디', 't:아이디', 'c:아이디')
    chargesUlt: !!b.poolChargesUlt,                                  // true 면 틱 피해가 궁극기 게이지를 충전함
    chargeScale: b.poolChargeScale != null ? b.poolChargeScale : 1, // 틱당 충전 비율
    slowMultiplier: b.slowMultiplier != null ? b.slowMultiplier : 1, // 1보다 작으면 웅덩이 안에 있는 적의 이동속도가 이 배율로 느려짐
  });
}

// 보배 폭발(보배 궁극기): 자신의 위치에 설치되어, 설치 즉시 '보배의 잔소리'로 주변 적에게
// 주기적인 지속 피해를 주다가(updateMatch의 폭발물 루프에서 처리) 일정 시간 뒤 크게 폭발한다
// 유도탄: 가까운 적 쪽으로 진행 방향을 조금씩만 틂 (속력은 그대로, 빗나갈 수 있음)
const HOMING_RANGE = 300; // 이 거리(px) 안의 적만 쫓음
function steerHomingBullet(match, b, dt) {
  const cur = Math.atan2(b.vy, b.vx);
  let best = null, bestDist = HOMING_RANGE;
  for (const id in match.players) {
    const t = match.players[id];
    if (!t.alive || t.team === b.team || t.invisible || t.leaping || t.airborneTimeLeft > 0) continue;
    const d = Math.hypot(t.x - b.x, t.y - b.y);
    if (d >= bestDist) continue;
    let diff = Math.atan2(t.y - b.y, t.x - b.x) - cur;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    if (Math.abs(diff) > Math.PI / 2) continue; // 이미 지나친 적에게는 되돌아가지 않음
    best = diff; bestDist = d;
  }
  if (best === null) return;
  const turn = Math.max(-b.homing * dt, Math.min(b.homing * dt, best));
  const speed = Math.hypot(b.vx, b.vy);
  b.vx = Math.cos(cur + turn) * speed;
  b.vy = Math.sin(cur + turn) * speed;
}

function spawnBomb(match, p, spec) {
  bombIdCounter += 1;
  const hyperOn = p.hasHyper && p.hyper && p.hyper.ultimateRadiusMultiplier && p.hyperUntil && Date.now() < p.hyperUntil;
  const bombRadius = spec.radius * (hyperOn ? p.hyper.ultimateRadiusMultiplier : 1); // 하이퍼 차지(보조배터리 폭발) 발동 중에는 폭탄 범위 증가
  match.bombs.push({
    id: bombIdCounter,
    ownerId: p.id,
    team: p.team,
    x: p.x,
    y: p.y,
    radius: bombRadius,
    fuseLeft: spec.fuseTime,      // 폭발까지 남은 시간(초)
    tickInterval: spec.tickInterval,
    tickTimer: 0,
    tickDamage: spec.tickDamage,
    explodeDamage: spec.explodeDamage * ((hyperActiveOf(p) && p.hyper.ultimateBombDamageMultiplier) || 1), // 구지 하이퍼: 폭발 피해 증가
    slowMultiplier: spec.slowMultiplier != null ? spec.slowMultiplier : 1,
    exploded: false,
    breakWalls: !!p.starUltBreakWalls, // 스타파워(보배): 터질 때 벽 파괴
    visual: skinVisual(p, spec.visual || 'bobaeBomb'), // 스킨이 있으면 설치물 모양만 바뀜 (진순: 끓는 냄비)
  });
}

// ===== 맥심 =====
// 공용 폭발: 반경 안의 적(플레이어/터렛/닭)에게 피해를 주고, knockback 이 있으면 폭발 중심에서 멀어지는 방향으로 밀쳐냄
// chargeScale > 0 이면 플레이어를 맞힐 때 그 비율만큼 궁극기 게이지가 참
function explodeAt(match, o) {
  const life = o.effectLife || 0.6;
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'explosion', visual: o.visual, x: o.x, y: o.y, radius: o.radius, life, maxLife: life });
  const now = Date.now();
  let ultHitGiven = false;
  for (const pid in match.players) {
    if (match.over) return;
    const target = match.players[pid];
    if (!target.alive || pid === o.excludeId) continue;
    if (!FRIENDLY_FIRE && target.team === o.team) continue;
    const dx = target.x - o.x, dy = target.y - o.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= PLAYER_RADIUS + o.radius) continue;
    applyDamage(match, target, o.damage, o.ownerId, { chargeShooter: o.chargeScale > 0, chargeScale: o.chargeScale });
    if (match.over) return;
    if (o.ultHitCharge > 0 && !ultHitGiven) { // 맥심: 궁극기를 맞히면 곧바로 궁극기 게이지 충전 (한 번의 폭발에 한 번만)
      const owner = match.players[o.ownerId];
      if (owner && owner.alive) owner.ultimateCharge = Math.min(owner.ultMaxCharge || 100, (owner.ultimateCharge || 0) + o.ultHitCharge);
      ultHitGiven = true;
    }
    if (o.knockback > 0 && target.alive && !target.leaping && !(target.airborneTimeLeft > 0) && !(target.invincibleUntil && now < target.invincibleUntil)) {
      let nx = dx, ny = dy;
      if (dist > 0.001) { nx /= dist; ny /= dist; } else { const a = Math.random() * Math.PI * 2; nx = Math.cos(a); ny = Math.sin(a); }
      target.knockbackDirX = nx;
      target.knockbackDirY = ny;
      target.knockbackDistance = o.knockback;
      target.knockbackTimeLeft = KNOCKBACK_DURATION;
      target.knockbackTotalTime = KNOCKBACK_DURATION;
    }
  }
  const mult = getDamageMultiplier(match.players[o.ownerId]);
  for (const turret of match.turrets) {
    if (!FRIENDLY_FIRE && turret.team === o.team) continue;
    if (Math.hypot(turret.x - o.x, turret.y - o.y) < turret.radius + o.radius) hurtObject(match, turret, o.damage * mult, o.ownerId);
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);
  for (const chicken of match.chickens) {
    if (chicken.hp <= 0 || chicken.id === o.excludeChickenId) continue;
    if (!FRIENDLY_FIRE && chicken.team === o.team) continue;
    if (Math.hypot(chicken.x - o.x, chicken.y - o.y) < chicken.radius + o.radius) hitChicken(match, chicken, o.damage * mult, o.ownerId);
  }
  match.chickens = match.chickens.filter((c) => c.hp > 0);
}

// 맥심의 기본공격: 착지 지점을 중심으로 정삼각형 꼭짓점 위치에 폭탄(match.bombs 의 kind:'mine')을 깐다. 꼭짓점 하나가 던진 방향을 향함
function spawnMines(match, b) {
  const m = b.mine;
  const cx = b.targetX, cy = b.targetY;
  const base = Math.atan2(b.targetY - b.startY, b.targetX - b.startX);
  for (let k = 0; k < m.count; k++) {
    const a = base + (k * Math.PI * 2) / m.count;
    bombIdCounter += 1;
    match.bombs.push({
      id: bombIdCounter,
      kind: 'mine',
      ownerId: b.ownerId,
      team: b.team,
      x: Math.max(0, Math.min(ARENA_WIDTH, cx + Math.cos(a) * m.triRadius)),
      y: Math.max(0, Math.min(ARENA_HEIGHT, cy + Math.sin(a) * m.triRadius)),
      radius: m.radius,
      triggerRadius: m.triggerRadius,
      fuseLeft: m.fuse,
      fuseMax: m.fuse,
      explodeDamage: m.damage,
      chargeScale: 1.02 / m.count, // 폭탄을 전부 맞히면 기본공격 1번만큼 궁극기 충전 (3개면 0.34씩, 6개면 0.17씩)
      exploded: false,
      visual: 'maximMine',
      tickInterval: 1, tickTimer: 0, tickDamage: 0, slowMultiplier: 1, // (보배 폭탄과 같은 필드 형태를 맞춤. 맥심 폭탄은 쓰지 않음)
    });
  }
}

// 맥심 폭탄 한 개의 틱: 퍼즈가 다 되었거나 적(플레이어/닭)이 닿으면 폭발
function updateMine(match, bomb, dt) {
  bomb.fuseLeft -= dt;
  let trigger = bomb.fuseLeft <= 0;
  if (!trigger) {
    for (const pid in match.players) {
      const t = match.players[pid];
      if (!t.alive || t.leaping || t.airborneTimeLeft > 0) continue;
      if (!FRIENDLY_FIRE && t.team === bomb.team) continue;
      if (Math.hypot(t.x - bomb.x, t.y - bomb.y) < PLAYER_RADIUS + bomb.triggerRadius) { trigger = true; break; }
    }
  }
  if (!trigger) {
    for (const c of match.chickens) {
      if (c.hp <= 0 || c.life <= 0) continue;
      if (!FRIENDLY_FIRE && c.team === bomb.team) continue;
      if (Math.hypot(c.x - bomb.x, c.y - bomb.y) < c.radius + bomb.triggerRadius) { trigger = true; break; }
    }
  }
  if (!trigger) return;
  bomb.exploded = true;
  explodeAt(match, { x: bomb.x, y: bomb.y, radius: bomb.radius, damage: bomb.explodeDamage, ownerId: bomb.ownerId, team: bomb.team, chargeScale: bomb.chargeScale != null ? bomb.chargeScale : 0.34, visual: 'maximMine', effectLife: 0.55 }); // 3개를 다 맞혀야 기본공격 1번만큼 궁극기 충전
}

// 맥심의 궁극기: 적을 추격하는 폭탄. match.chickens 에 kamikaze:true 로 들어가서, 닭과 똑같이 적의 공격에 맞아 부서질 수 있다
function spawnKamikazeBomb(match, p, spec) {
  match.chickens = match.chickens.filter((c) => !(c.kamikaze && c.ownerId === p.id)); // 한 번에 한 세트만 (새로 설치하면 이전 것은 사라짐)
  const count = hyperActiveOf(p) && p.hyper.ultimateBombCount ? p.hyper.ultimateBombCount : 1; // 하이퍼 차지 중에는 3개
  for (let k = 0; k < count; k++) {
  const off = count > 1 ? (k - (count - 1) / 2) * (Math.PI / 3.4) : 0; // 정면을 중심으로 부채꼴로 나란히
  chickenIdCounter += 1;
  const c = {
    id: chickenIdCounter,
    visual: 'maximChaser',
    kamikaze: true,
    ownerId: p.id,
    team: p.team,
    x: p.x + Math.cos(p.angle + off) * (PLAYER_RADIUS + spec.radius + 6),
    y: p.y + Math.sin(p.angle + off) * (PLAYER_RADIUS + spec.radius + 6),
    hp: spec.hp,
    maxHp: spec.hp,
    radius: spec.radius,
    damage: spec.damage,
    explodeRadius: spec.explodeRadius,
    hitUltCharge: spec.hitUltCharge || 0,
    moveSpeed: spec.moveSpeed,
    chaseRange: spec.chaseRange,
    life: spec.duration,
    maxLife: spec.duration,
    peckTimer: 0,
  };
  if (collidesWithWalls(match.walls, c.x, c.y, c.radius)) { c.x = p.x; c.y = p.y; }
  match.chickens.push(c);
  }
}

// ===== 추격 폭탄 길찾기: 벽/물에 막히면 돌아서 간다 =====
const KAMI_CELL = 14; // 길찾기 격자 한 칸의 크기(px)
// (x0,y0) -> (x1,y1) 직선 위에 반지름 r 짜리 몸이 부딪히는 벽이 없는지
function kamiLineClear(walls, x0, y0, x1, y1, r) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(1, Math.ceil(d / 7));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (collidesWithWalls(walls, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r)) return false;
  }
  return true;
}
// 격자 A* 길찾기: 폭탄이 (tx,ty) 의 stopDist 안까지 갈 수 있는 경로를 칸 중심 좌표 배열로 돌려준다 (못 찾으면 null)
function kamiFindPath(match, c, tx, ty, stopDist) {
  const cs = KAMI_CELL, r = c.radius;
  const cols = Math.ceil(ARENA_WIDTH / cs), rows = Math.ceil(ARENA_HEIGHT / cs);
  const clampI = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const px = (cx) => Math.min(ARENA_WIDTH - r, Math.max(r, (cx + 0.5) * cs));
  const py = (cy) => Math.min(ARENA_HEIGHT - r, Math.max(r, (cy + 0.5) * cs));
  const memo = new Map();
  const blocked = (cx, cy) => {
    const k = cy * cols + cx;
    let v = memo.get(k);
    if (v === undefined) { v = collidesWithWalls(match.walls, px(cx), py(cy), r); memo.set(k, v); }
    return v;
  };
  const sx = clampI(Math.floor(c.x / cs), 0, cols - 1), sy = clampI(Math.floor(c.y / cs), 0, rows - 1);
  const goalDist = Math.max(0, stopDist) + cs;
  const N = cols * rows;
  const g = new Float32Array(N).fill(Infinity);
  const parent = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const heap = []; // [f, index] 최소 힙
  const push = (f, i) => {
    heap.push([f, i]);
    let k = heap.length - 1;
    while (k > 0) { const up = (k - 1) >> 1; if (heap[up][0] <= heap[k][0]) break; [heap[up], heap[k]] = [heap[k], heap[up]]; k = up; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = k * 2 + 1, rr = l + 1; let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (rr < heap.length && heap[rr][0] < heap[m][0]) m = rr;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]]; k = m;
      }
    }
    return top;
  };
  const h = (cx, cy) => Math.hypot(px(cx) - tx, py(cy) - ty);
  const start = sy * cols + sx;
  g[start] = 0;
  push(h(sx, sy), start);
  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  let goal = -1, expanded = 0;
  while (heap.length && expanded < 6000) {
    const [, idx] = pop();
    if (closed[idx]) continue;
    closed[idx] = 1; expanded++;
    const cx = idx % cols, cy = (idx / cols) | 0;
    if (idx !== start && Math.hypot(px(cx) - tx, py(cy) - ty) <= goalDist) { goal = idx; break; }
    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (blocked(nx, ny)) continue;
      if (dx !== 0 && dy !== 0 && (blocked(cx + dx, cy) || blocked(cx, cy + dy))) continue; // 모서리를 깎아서 지나가지 않음
      const ni = ny * cols + nx;
      if (closed[ni]) continue;
      const ng = g[idx] + cost * cs;
      if (ng < g[ni]) { g[ni] = ng; parent[ni] = idx; push(ng + h(nx, ny), ni); }
    }
  }
  if (goal < 0) return null;
  const path = [];
  for (let i = goal; i !== -1 && i !== start; i = parent[i]) path.push({ x: px(i % cols), y: py((i / cols) | 0) });
  return path.reverse();
}
// 추격 폭탄이 (tx,ty) 쪽으로 이동: 직선이 뚫려 있으면 곧장, 벽에 막혀 있으면 길을 찾아 돌아서 감
function kamiMoveToward(match, c, tx, ty, dt, stopDist) {
  const dist = Math.hypot(tx - c.x, ty - c.y);
  if (dist <= stopDist) return;
  let gx = tx, gy = ty, direct = true;
  if (!kamiLineClear(match.walls, c.x, c.y, tx, ty, c.radius)) {
    direct = false;
    const now = Date.now();
    if (!c.path || !c.pathAt || now >= c.pathAt) { // 0.3초마다 다시 길을 찾음 (적/벽이 바뀌어도 따라감)
      c.path = kamiFindPath(match, c, tx, ty, stopDist);
      c.pathIdx = 0;
      c.pathAt = now + 300;
    }
    if (c.path && c.path.length) {
      while (c.pathIdx < c.path.length - 1 && Math.hypot(c.path[c.pathIdx].x - c.x, c.path[c.pathIdx].y - c.y) < KAMI_CELL * 0.6) c.pathIdx++;
      for (let j = Math.min(c.path.length - 1, c.pathIdx + 8); j > c.pathIdx; j--) { // 앞쪽 길목이 직선으로 뚫려 있으면 지름길로
        if (kamiLineClear(match.walls, c.x, c.y, c.path[j].x, c.path[j].y, c.radius)) { c.pathIdx = j; break; }
      }
      gx = c.path[c.pathIdx].x; gy = c.path[c.pathIdx].y;
    } else direct = true; // 길을 못 찾으면 기존처럼 곧장 (벽을 따라 미끄러짐)
  } else c.path = null;
  const gd = Math.hypot(gx - c.x, gy - c.y) || 1;
  const step = Math.min(c.moveSpeed * dt, direct ? Math.max(0, dist - stopDist + 1) : gd);
  moveChicken(match, c, (gx - c.x) / gd, (gy - c.y) / gd, step);
}

function updateKamikazeBomb(match, c, dt) {
  const owner = match.players[c.ownerId];
  let target = null, targetRadius = 0, nearest = Infinity;
  for (const pid in match.players) {
    const t = match.players[pid];
    if (!t.alive || t.team === c.team) continue;
    if (isHiddenFromEnemy(match.bushes, t, c)) continue; // 덤불/은신으로 숨은 적은 찾지 못함
    const d = Math.hypot(t.x - c.x, t.y - c.y);
    if (d <= c.chaseRange && d < nearest) { nearest = d; target = t; targetRadius = PLAYER_RADIUS; }
  }
  for (const t of match.turrets) {
    if (t.team === c.team || t.hp <= 0) continue;
    const d = Math.hypot(t.x - c.x, t.y - c.y);
    if (d <= c.chaseRange && d < nearest) { nearest = d; target = t; targetRadius = t.radius; }
  }
  for (const t of match.chickens) {
    if (t.team === c.team || t.hp <= 0 || t.life <= 0 || t.kamikaze) continue;
    const d = Math.hypot(t.x - c.x, t.y - c.y);
    if (d <= c.chaseRange && d < nearest) { nearest = d; target = t; targetRadius = t.radius; }
  }
  if (target) {
    const dx = target.x - c.x, dy = target.y - c.y;
    const dist = Math.hypot(dx, dy) || 1;
    const reach = c.radius + targetRadius + 2;
    if (dist > reach) kamiMoveToward(match, c, target.x, target.y, dt, reach); // 벽에 막히면 돌아서 감
    if (Math.hypot(target.x - c.x, target.y - c.y) <= reach) {
      c.hp = 0; // 닿았으니 폭발하고 사라짐
      explodeAt(match, { x: c.x, y: c.y, radius: c.explodeRadius, damage: c.damage, ownerId: c.ownerId, team: c.team, chargeScale: 0, ultHitCharge: c.hitUltCharge, visual: 'maximBlast', effectLife: 0.8, excludeChickenId: c.id });
    }
  } else if (owner && owner.alive) {
    const dx = owner.x - c.x, dy = owner.y - c.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > 90) kamiMoveToward(match, c, owner.x, owner.y, dt, 90); // 주인에게 돌아올 때도 벽을 돌아서
  }
}

// 맥심의 가젯 '자폭 신호': 즉시 delay초 동안 받는 피해 감소 (gadgetGuard 재사용), 그 뒤 processMaximBlasts 가 폭발시킴
function castMaximBlast(match, p, g) {
  const now = Date.now();
  p.gadgetGuardUntil = now + g.delay * 1000;
  p.gadgetGuardMult = g.damageTakenMultiplier;
  p.maximBlastAt = now + g.delay * 1000;
  p.maximBlastSpec = g;
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'maximCharge', ownerId: p.id, x: p.x, y: p.y, radius: g.pushRadius, life: g.delay, maxLife: g.delay });
}

function processMaximBlasts(match) {
  const now = Date.now();
  for (const pid in match.players) {
    const p = match.players[pid];
    if (!p.maximBlastAt) continue;
    if (!p.alive) { p.maximBlastAt = 0; continue; } // 폭발 전에 쓰러지면 취소
    if (now < p.maximBlastAt) continue;
    p.maximBlastAt = 0;
    const g = p.maximBlastSpec;
    if (!g) continue;
    explodeAt(match, { x: p.x, y: p.y, radius: g.pushRadius, damage: g.damage, ownerId: p.id, team: p.team, chargeScale: 0, knockback: g.pushDistance, visual: 'maximBlast', effectLife: 0.8, excludeId: p.id });
    if (match.over) return;
  }
}

// ===== 매칭 로직 =====
// 특정 모드의 대기열에 필요한 인원이 모이면 앞에서부터 묶어 매치를 시작한다
function tryMatchmaking(mode) {
  const cfg = MODES[mode];
  const beforeLength = queues[mode].length;
  queues[mode] = queues[mode].filter((q) => q.socket.connected);

  let matched = false;
  if (mode === 'duel') { // 듀얼: 가장 오래 기다린 사람과 '다른 계정'의 사람을 짝지음 (같은 계정끼리는 매칭하지 않음)
    while (queues.duel.length >= 2) {
      const first = queues.duel[0];
      const idx = queues.duel.findIndex((q, i) => i > 0 && q.userKey !== first.userKey);
      if (idx < 0) break;
      const second = queues.duel.splice(idx, 1)[0];
      queues.duel.shift();
      startMatch('duel', [first, second]);
      matched = true;
    }
  }
  while (mode !== 'duel' && queues[mode].length >= cfg.size) {
    const entries = queues[mode].splice(0, cfg.size);
    if (mode === '2v2') startDuoDraft(entries); // 사람과 하는 2:2는 매칭된 뒤 벤/픽으로 캐릭터를 정한다
    else startMatch(mode, entries);
    matched = true;
  }

  // 연결이 끊긴 사람이 필터링되었거나 매치가 성사되어 대기열 인원이 줄어든 경우,
  // 남아서 계속 기다리고 있는 사람들에게도 줄어든 인원수를 알려준다.
  if (matched || queues[mode].length !== beforeLength) {
    broadcastQueueStatus(mode);
  }
}


// ===== 🥤 쏘우다운 (5인 개인전) =====
// 5명이 모두 서로 다른 팀(A~E)인 개인전. 맵은 기존 맵의 가로/세로 4배. 맵 곳곳의 상자(체력 6000)를 부수면 에너지 드링크가 나오고,
// 드링크 1개를 마실 때마다 체력/공격력이 10%씩 늘어난다. 쓰러지면 부활하지 못하고, 가지고 있던 드링크의 절반을 떨군다.
// 마지막까지 살아남은 사람이 1등. 순위별 트로피: 1등 +40 / 2등 +15 / 3등 +5 / 4등 -10 / 5등 -25
const SHOWDOWN_COLS = 3; // 가로로 이어 붙이는 맵 구역 수
const SHOWDOWN_ROWS = 4; // 세로로 이어 붙이는 맵 구역 수
const SHOWDOWN_ARENA_W = DEFAULT_ARENA_W * SHOWDOWN_COLS; // 2310
const SHOWDOWN_ARENA_H = DEFAULT_ARENA_H * SHOWDOWN_ROWS; // 2800 (세로로 긴 맵)
const SHOWDOWN_BOX_HP = 6000;          // 상자 체력
const SHOWDOWN_BOX_RADIUS = 30;        // 상자 크기(피격 반경)
const SHOWDOWN_BOXES_PER_TILE = 2;     // 기존 맵 1장 크기 구역마다 놓는 상자 수 (3x4 구역 = 상자 24개)
const SHOWDOWN_DRINK_BONUS = 0.1;      // 드링크 1개당 체력/공격력 증가율 (0.1 = 10%)
const SHOWDOWN_DRINK_RADIUS = 14;      // 드링크 크기
const SHOWDOWN_DRINK_PICKUP_EXTRA = 8; // 줍는 범위 여유(px)
const SHOWDOWN_TROPHIES = [40, 15, 5, -10, -25]; // 1~5등 트로피
const SHOWDOWN_TEAMS = ['A', 'B', 'C', 'D', 'E']; // 개인전이라 한 명당 팀 하나
const SHOWDOWN_TILE_LAYOUTS = ['temple', 'crossroads', 'pillars', 'bunkers', 'lanes', 'ring']; // 큰 맵을 이어 붙일 때 쓰는 기존 맵 (물 지형 맵은 길이 막힐 수 있어 제외)
let drinkIdCounter = 0;

// 기존 맵을 가로 3 x 세로 4로 이어 붙여 큰 맵을 만든다 (구역마다 맵을 무작위로 골라 좌우/상하로 뒤집기도 해서 매번 다른 모양)
function buildShowdownMap() {
  const W = DEFAULT_ARENA_W, H = DEFAULT_ARENA_H;
  const pool = MAP_LAYOUTS.filter((m) => SHOWDOWN_TILE_LAYOUTS.includes(m.id));
  const walls = [];
  const bushes = [];
  for (let ty = 0; ty < SHOWDOWN_ROWS; ty++) {
    for (let tx = 0; tx < SHOWDOWN_COLS; tx++) {
      const lay = pool[Math.floor(Math.random() * pool.length)];
      const fx = Math.random() < 0.5;
      const fy = Math.random() < 0.5;
      const place = (r) => ({ ...r, x: tx * W + (fx ? W - r.x - r.width : r.x), y: ty * H + (fy ? H - r.y - r.height : r.y) });
      for (const w of lay.walls) walls.push(place(w));
      for (const b of lay.bushes) bushes.push(place(b));
    }
  }
  return { id: 'showdown', name: '쏘우다운 맵', walls, bushes };
}

// 시작 위치 5곳: 네 모서리 + 한가운데 (무작위로 섞어서 배정)
function showdownSpawnPoints(walls) {
  const W = SHOWDOWN_ARENA_W, H = SHOWDOWN_ARENA_H;
  const pts = [{ x: W * 0.1, y: H * 0.1 }, { x: W * 0.9, y: H * 0.1 }, { x: W * 0.1, y: H * 0.9 }, { x: W * 0.9, y: H * 0.9 }, { x: W * 0.5, y: H * 0.5 }].map((q) => findFreeSpot(walls, q.x, q.y, PLAYER_RADIUS + 10));
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  return pts;
}

// 상자: 문(isGate)처럼 터렛 목록에 들어가는 '맞기만 하는 물체'라서 모든 공격이 그대로 통한다
function placeShowdownBoxes(match, spawns) {
  const W = DEFAULT_ARENA_W, H = DEFAULT_ARENA_H;
  const R = SHOWDOWN_BOX_RADIUS;
  for (let ty = 0; ty < SHOWDOWN_ROWS; ty++) {
    for (let tx = 0; tx < SHOWDOWN_COLS; tx++) {
      for (let i = 0; i < SHOWDOWN_BOXES_PER_TILE; i++) {
        for (let tries = 0; tries < 60; tries++) {
          const x = tx * W + 90 + Math.random() * (W - 180);
          const y = ty * H + 90 + Math.random() * (H - 180);
          if (collidesWithWalls(match.walls, x, y, R + PLAYER_RADIUS + 8)) continue;
          if (spawns.some((sp) => Math.hypot(sp.x - x, sp.y - y) < 260)) continue;
          if (match.boxes.some((b) => Math.hypot(b.x - x, b.y - y) < 170)) continue;
          turretIdCounter += 1;
          const box = {
            id: turretIdCounter, ownerId: null, team: 'BOX', x, y, hp: SHOWDOWN_BOX_HP, maxHp: SHOWDOWN_BOX_HP, radius: R,
            isBox: true, range: 0, fireInterval: 9999, fireCooldown: 9999, damage: 0, bulletSpeed: 0, bulletRadius: 0, bulletLifetime: 0, visual: 'box',
          };
          match.turrets.push(box);
          match.boxes.push(box);
          break;
        }
      }
    }
  }
}

function addDrink(match, x, y, fx, fy, delayMs) {
  drinkIdCounter += 1;
  match.drinks.push({ id: drinkIdCounter, x, y, fx, fy, pickableAt: Date.now() + delayMs });
  match.drinksDirty = true;
}

// 쓰러진 플레이어 주변에 드링크 n개를 흩뿌린다
function dropDrinks(match, p, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = 25 + Math.random() * 55;
    let x = Math.max(20, Math.min(match.arenaW - 20, p.x + Math.cos(a) * d));
    let y = Math.max(20, Math.min(match.arenaH - 20, p.y + Math.sin(a) * d));
    if (collidesWithWalls(match.walls, x, y, SHOWDOWN_DRINK_RADIUS)) { x = p.x; y = p.y; }
    addDrink(match, x, y, p.x, p.y, 600);
  }
}

// 드링크를 마심: 기본 최대 체력(baseMaxHp) 기준으로 10%씩 늘어나고, 늘어난 만큼 체력도 바로 채워진다 (공격력은 getDamageMultiplier 가 계산)
function applyDrink(match, p) {
  p.drinks = (p.drinks || 0) + 1;
  const base = p.baseMaxHp || p.maxHp;
  const newMax = Math.round(base * (1 + SHOWDOWN_DRINK_BONUS * p.drinks));
  const gain = Math.max(0, newMax - p.maxHp);
  p.maxHp = newMax;
  p.hp = Math.min(p.maxHp, p.hp + gain);
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'drinkGet', x: p.x, y: p.y, radius: PLAYER_RADIUS * 2, life: 0.5, maxLife: 0.5 });
}

// 매 틱: 부서진 상자에서 드링크 생성 + 드링크 줍기
function updateShowdown(match, now) {
  if (match.over || match.gameMode !== 'showdown') return;
  if (now < match.startsAt) return;
  for (const b of match.boxes) {
    if (b.broken || b.hp > 0) continue;
    b.broken = true;
    addDrink(match, b.x, b.y, b.x, b.y, 250);
    effectIdCounter += 1;
    match.effects.push({ id: effectIdCounter, type: 'boxBreak', x: b.x, y: b.y, radius: b.radius * 1.8, life: 0.5, maxLife: 0.5 });
  }
  for (const pid in match.players) {
    const p = match.players[pid];
    if (!p.alive || p.isCompanion || p.minion || p.leaping || p.airborneTimeLeft > 0) continue;
    for (let i = match.drinks.length - 1; i >= 0; i--) {
      const g = match.drinks[i];
      if (now < g.pickableAt) continue;
      if (Math.hypot(g.x - p.x, g.y - p.y) > PLAYER_RADIUS + SHOWDOWN_DRINK_RADIUS + SHOWDOWN_DRINK_PICKUP_EXTRA) continue;
      match.drinks.splice(i, 1);
      match.drinksDirty = true;
      applyDrink(match, p);
    }
  }
}

// 드링크 목록이 바뀐 틱에만 방 전체에 보낸다
function flushDrinks(match) {
  if (match.gameMode !== 'showdown' || !match.drinksDirty) return;
  match.drinksDirty = false;
  io.to(match.id).emit('drinks', { list: match.drinks.map((g) => [g.id, g.x, g.y, g.fx, g.fy]) });
}

function showdownHumansActive(match) {
  return Object.values(match.players).filter((pl) => !pl.isBot && !pl.showdownDone).length;
}

// 🎟️ AI 쏘우다운 2등/3등: 눈꽃 뽑기권 지급 (1등은 settleAiMatch 에서 지급). 이벤트 기간 중에만, 서버가 계정 기준으로 지급
async function grantShowdownPlaceTickets(match, p, rank) {
  const n = SHOWDOWN_SNOW_TICKETS[rank - 1] || 0;
  if (n <= 0 || rank === 1 || !xmasActive()) return;
  const key = match.accounts && match.accounts[p.id];
  if (!key) return;
  try {
    const user = await db.addSnowTicket(key, n);
    const s = io.sockets.sockets.get(p.id);
    if (s && user) s.emit('profileUpdate', publicProfile(user));
  } catch (e) {
    console.error('AI 쏘우다운 뽑기권 지급 실패', key, e);
  }
}

// 한 명의 순위가 정해졌을 때: 그 사람에게만 결과를 보내고(매치에서 내보냄) 트로피를 정산한다
function finalizeShowdownPlayer(match, p, rank) {
  if (p.isBot || p.showdownDone) return;
  p.showdownDone = true;
  const trophyDelta = SHOWDOWN_TROPHIES[rank - 1] || 0;
  const diff = match.ai ? aiDifficultyOf(match.aiDifficulty) : null;
  const payload = {
    reason: 'showdownEnd', showdown: true, rank, total: Object.values(match.players).filter((q) => !q.isCompanion && !q.minion).length,
    winnerTeam: rank === 1 ? p.team : null, teamScore: match.teamScore, kills: p.score || 0, trophyDelta: match.ai ? 0 : trophyDelta,
    coinReward: match.ai && rank === 1 ? diff.coinReward : 0, ai: !!match.ai, aiDifficultyName: diff ? diff.name : undefined, aiTrophyReward: match.ai && rank === 1 ? diff.trophyReward : 0,
    snowTicket: xmasActive() ? (SHOWDOWN_SNOW_TICKETS[rank - 1] || 0) : 0, // 🎟️ 눈꽃 뽑기권 획득 장수 안내 (AI전: settleAiMatch/grantShowdownPlaceTickets, 사람전: settleShowdownPlayer 가 지급)
  };
  const s = io.sockets.sockets.get(p.id);
  if (s) { s.emit('matchOver', { ...payload, stats: matchStats(match) }); s.leave(match.id); }
  delete socketToMatch[p.id];
  if (match.ai) { if (rank === 1) settleAiMatch(match, p.team, 'showdownWon'); else grantShowdownPlaceTickets(match, p, rank); } else settleShowdownPlayer(match, p, rank, trophyDelta);
}

async function settleShowdownPlayer(match, p, rank, trophyDelta) {
  const key = match.accounts[p.id];
  if (!key) return;
  try {
    let previousStreak = 0;
    if (rank === 1) {
      const before = await db.findUser(key);
      previousStreak = (before && before.streaks && before.streaks[p.characterId]) || 0;
    }
    const won = rank === 1;
    const newStreak = won ? previousStreak + 1 : (rank >= 4 ? 0 : null); // 1등: 연승 +1 / 4~5등: 연승 0 / 2~3등: 연승 유지
    await db.addMissionProgress(key, missionDay(), missionIncrements(won, match.mode, p.score || 0));
    await db.addRepeatProgress(key, repeatIncrements(won, match.mode, p.score || 0));
    let user = await db.addResult(key, 0, won, p.characterId, trophyDelta, newStreak);
    const tickets = SHOWDOWN_SNOW_TICKETS[rank - 1] || 0;
    if (tickets > 0 && xmasActive()) { // 🎟️ 사람과 하는 쏘우다운 1~3등: 눈꽃 뽑기권 (프로필 갱신보다 먼저 지급)
      const withTicket = await db.addSnowTicket(key, tickets);
      if (withTicket) user = withTicket;
    }
    const s = io.sockets.sockets.get(p.id);
    if (s && user) {
      s.data.unlocked = new Set(effectiveUnlocked(user));
      s.emit('profileUpdate', { ...publicProfile(user), lastResult: { characterId: p.characterId, won, streak: newStreak != null ? newStreak : ((user.streaks && user.streaks[p.characterId]) || 0), streakBonus: 0 } });
    }
  } catch (e) {
    console.error('쏘우다운 결과 저장 실패', key, e);
  }
}

// 누군가 쓰러졌을 때(또는 나갔을 때): 드링크 절반을 떨구고, 순위를 정하고, 한 명만 남으면 끝낸다
function onShowdownDeath(match, target, shooter) {
  if (match.over || target.showdownRanked) return;
  target.showdownRanked = true;
  if (shooter && shooter.id !== target.id) shooter.score = (shooter.score || 0) + 1;
  const n = Math.floor((target.drinks || 0) / 2); // 가지고 있던 드링크의 절반 (홀수면 내림)
  if (n > 0) dropDrinks(match, target, n);
  target.drinks = 0;
  const alive = Object.values(match.players).filter((pl) => pl.alive && !pl.isCompanion && !pl.minion);
  const rank = alive.length + 1; // 지금 쓰러진 사람을 포함해 남아 있던 인원 = 순위
  target.rank = rank;
  finalizeShowdownPlayer(match, target, rank);
  if (alive.length <= 1) {
    if (alive[0]) { alive[0].rank = 1; finalizeShowdownPlayer(match, alive[0], 1); }
    match.over = true;
    setTimeout(() => endMatch(match.id), MATCH_CLEANUP_DELAY_MS);
  } else if (showdownHumansActive(match) === 0) { // 사람이 모두 끝났으면(AI끼리 남음) 매치를 정리
    match.over = true;
    setTimeout(() => endMatch(match.id), MATCH_CLEANUP_DELAY_MS);
  }
}

function startShowdownMatch(entries, opts = {}) {
  matchIdCounter += 1;
  const matchId = `match_${matchIdCounter}`;
  entries.forEach((e) => { e.socket.join(matchId); socketToMatch[e.socket.id] = matchId; });
  const map = buildShowdownMap();
  const teamScore = {};
  SHOWDOWN_TEAMS.forEach((t) => { teamScore[t] = 0; });
  const match = {
    id: matchId, mode: 'showdown', mapId: map.id, walls: map.walls, bushes: map.bushes,
    arenaW: SHOWDOWN_ARENA_W, arenaH: SHOWDOWN_ARENA_H,
    players: {}, bullets: [], effects: [], waterPools: [], blackHoles: [], turrets: [], bombs: [], chickens: [],
    teamScore, winScore: 0, over: false, gameMode: 'showdown',
    gates: null, gems: null, gemNextAt: 0, gemsDirty: false, gemHoldStart: null,
    votes: {}, mapVotes: {}, voteOpen: false, voteTimer: null,
    startsAt: Date.now() + MATCH_COUNTDOWN_MS,
    accounts: {}, settled: true, // 일반 정산은 쓰지 않음 (순위별 정산은 finalizeShowdownPlayer)
    boxes: [], drinks: [], drinksDirty: true,
    // 독구름: 시작 30초 뒤(SHOWDOWN_POISON_START_MS) 맵 가장자리에서 중앙으로, 녹아우 2:2 의 3배 속도. 큰 맵 기준으로 마지막 안전 구역 크기를 계산
    poisonOn: true,
    poisonStartMs: SHOWDOWN_POISON_START_MS,
    poisonSpeed: POISON_SPEED * SHOWDOWN_POISON_SPEED_MULT,
    poisonMaxInset: Math.min((SHOWDOWN_ARENA_W - POISON_MIN_SAFE_W) / 2, (SHOWDOWN_ARENA_H - POISON_MIN_SAFE_H) / 2),
  };
  if (opts.ai) {
    match.aiDifficulty = aiDifficultyOf(opts.aiDifficulty).id;
    match.aiTrophies = Math.max(0, Number(opts.aiTrophies) || 0); // AI 난이도 기준: 플레이어가 고른 캐릭터의 트로피
    match.ai = true;
    match.aiBots = {};
  } else if (entries.some((e) => e.isBot)) {
    // 사람과 하는 쏘우다운인데 개발자가 '나머지는 AI로 채우기'를 눌러 AI가 섞인 경우.
    // match.ai 는 켜지 않는다 → 사람들은 평소처럼 순위별 트로피 정산을 받고, AI는 정산에서 빠진다 (finalizeShowdownPlayer 가 봇을 건너뜀)
    match.aiFilled = true;
    match.aiTrophies = Math.max(0, Number(opts.aiTrophies) || 0); // AI 실력 기준: 참가한 사람들의 평균 트로피
    match.aiBots = {};
  }
  matches[matchId] = match;

  useArena(match); // 큰 맵 기준으로 스폰/상자 위치를 계산
  try {
    const spawns = showdownSpawnPoints(match.walls);
    entries.forEach((e, idx) => {
      const pl = buildPlayer(e.socket.id, e.name, e.characterId, SHOWDOWN_TEAMS[idx], spawns[idx], e.level, e.skin, e.hyper, e.gear);
      pl.spawnSlot = idx;
      pl.drinks = 0;
      pl.baseMaxHp = pl.maxHp;
      match.players[e.socket.id] = pl;
      match.accounts[e.socket.id] = e.userKey;
      if (e.isBot) {
        pl.isBot = true;
        registerGameplayHandlers(e.socket);
        match.aiBots[e.socket.id] = createAiState(e.socket, match.aiDifficulty, match.aiTrophies);
      }
    });
    placeShowdownBoxes(match, spawns);
  } finally {
    useArena(null);
  }

  const roster = entries.map((e) => {
    const pl = match.players[e.socket.id];
    return { id: pl.id, name: pl.name, team: pl.team, characterId: pl.characterId, characterName: pl.characterName, trophies: e.trophies || 0, level: pl.level, device: e.socket.data.device || 'desktop', ai: !!e.isBot, title: e.isBot ? null : titleNameOfSocket(e.socket, pl.characterId) };
  });
  entries.forEach((e) => {
    const self = match.players[e.socket.id];
    e.socket.emit('matchFound', {
      id: e.socket.id, mode: 'showdown', team: self.team,
      arena: { width: match.arenaW, height: match.arenaH },
      playerRadius: PLAYER_RADIUS, mapId: map.id, mapName: map.name, walls: match.walls, bushes: map.bushes, winScore: 0,
      teammateNames: [], opponentNames: roster.filter((r) => r.id !== self.id).map((r) => r.name), roster,
      boss: null, lives: 0, ai: !!opts.ai, training: false, ranked: false,
      aiDifficulty: opts.ai ? aiDifficultyOf(opts.aiDifficulty) : null,
      gameMode: 'showdown', vote: null, startsInMs: MATCH_COUNTDOWN_MS, showdown: true,
    });
  });
  sendMasterSums(entries); // 대결 화면의 '마스터 합'
  io.to(matchId).emit('modeVoteResult', { gameMode: 'showdown', gameModeName: '쏘우다운', mapId: map.id, mapName: map.name, walls: match.walls, bushes: map.bushes, startsInMs: MATCH_COUNTDOWN_MS, winScore: 0, rounds: null, preset: true, counts: {}, tie: false, mapCounts: {}, mapTie: false });
}

// 랜덤 모드의 플레이어별 배율 (체력은 처음 한 번만 줄이고, 나머지는 계산할 때 곱함)
function applyModifierToPlayer(match, p) {
  const m = match.modifier;
  if (!m) return;
  if (m.hp) { p.maxHp = Math.round(p.maxHp * m.hp); p.hp = p.maxHp; }
  p.modUltCharge = m.ultCharge || 1;
  p.modMoveSpeed = m.moveSpeed || 1;
  p.modReload = m.reload || 1;
}

function startMatch(mode, entries, opts = {}) {
  const pw = ARENA_WIDTH, ph = ARENA_HEIGHT; // 세로 맵 매치를 만드는 동안만 그 매치의 맵 크기를 쓰고, 끝나면 원래 값으로 되돌림
  try { return startMatchInner(mode, entries, opts); } finally { ARENA_WIDTH = pw; ARENA_HEIGHT = ph; }
}
function startMatchInner(mode, entries, opts = {}) {
  if (mode === 'showdown') return startShowdownMatch(entries, opts);
  const cfg = MODES[mode];
  matchIdCounter += 1;
  const matchId = `match_${matchIdCounter}`;

  entries.forEach((e) => {
    e.socket.join(matchId);
    socketToMatch[e.socket.id] = matchId;
  });

  // 보스전은 항상 벽이 없는 오픈맵 (바닥 무늬/덤불은 무작위 맵 그대로, 벽만 없앰. 원본 MAP_LAYOUTS 는 건드리지 않고 복사본 사용)
  const presetMap = opts.presetMapId ? MAP_LAYOUTS.find((m) => m.id === opts.presetMapId) : null; // 2:2 벤/픽 전에 미리 정해진 맵
  const tallArena = mode === '1v1' || mode === '2v2' || mode === '5v5' || mode === 'duel'; // 1:1/2:2 (보스전/훈련장 포함)는 세로로 긴 맵
  const baseMap = presetMap || pickRandomMapLayout();
  const sizedMap = tallArena ? duelMapOf(baseMap) : baseMap;
  const map = opts.boss ? { ...sizedMap, walls: [] } : sizedMap; // 늘린 뒤에 벽을 비워야 함 (duelMapOf 는 맵 id 로 결과를 저장해 둠)

  const match = {
    id: matchId,
    mode,
    mapId: map.id,
    walls: map.walls,
    bushes: map.bushes,
    arenaW: tallArena ? DEFAULT_ARENA_W : undefined, // 세로 맵 매치는 매치마다 맵 크기가 다름 (useArena)
    arenaH: tallArena ? DUEL_ARENA_H : undefined,
    players: {},
    bullets: [],
    effects: [],
    waterPools: [],
    blackHoles: [], // 근수니의 블랙홀 (서버 처리용. 화면 표시는 effects 의 'blackHole')
    turrets: [],
    bombs: [],
    chickens: [],
    teamScore: { A: 0, B: 0 },
    winScore: cfg.winScore,
    over: false,
    gameMode: 'knockout',     // 게임 종류: 'knockout'(녹아우) 또는 'gatekeeper'(문지기). 매칭 직후 투표로 바뀔 수 있음 (AI 연습 대결도 투표로 정함)
    gates: null,              // 문지기 모드의 문 { A: gate, B: gate }
    zone: null,               // 자리지기 모드: { owner, A, B, lastAt, inside } (게이지 %, 점령 팀)
    gems: null,               // 쨍그랩 모드: 바닥에 있는 보석들
    gemNextAt: 0,             // 쨍그랩 모드: 다음 보석이 나올 시각
    gemsDirty: false,         // 쨍그랩 모드: 보석 목록이 바뀌어서 클라이언트에 다시 보내야 하면 true
    gemHoldStart: null,       // 쨍그랩 모드: 팀별로 보석 15개 이상을 채운 시각 { A, B } (null 이면 조건 미충족)
    votes: {},                // socketId -> 투표한 게임 종류
    mapVotes: {},             // socketId -> 투표한 맵 id (게임 종류 투표와 같은 시간에 진행. 투표 전의 맵은 임시로 무작위 맵을 보여줌)
    voteOpen: !opts.presetMode, // 게임 종류/맵 투표 진행 중 여부 (AI 연습 대결도 사람 1명이 투표해서 정함. 봇은 투표하지 않음). 2:2 벤/픽처럼 모드/맵이 미리 정해졌으면 투표 없음
    voteTimer: null,
    startsAt: Date.now() + MODE_VOTE_MS + MATCH_COUNTDOWN_MS, // 이 시각 전까지는 대결/투표 화면 (이동/공격/스킬 불가). 투표가 끝나면 다시 정해짐
    accounts: {},   // socketId -> 계정 키 (코인 정산용, 클라이언트에는 전송하지 않음)
    settled: false,
  };
  if (opts.ai) {
    match.aiDifficulty = aiDifficultyOf(opts.aiDifficulty).id; // 'easy' | 'hard'
    match.aiTrophies = Math.max(0, Number(opts.aiTrophies) || 0); // AI 난이도 기준: 플레이어가 고른 캐릭터의 트로피
    match.ai = true;       // AI 연습 대결: 트로피/전적/연승/미션은 기록하지 않음 (이기면 코인만 지급)
    match.settled = true;  // 일반 정산(트로피/전적)은 건너뜀. AI 보상은 settleAiMatch 가 따로 처리
    match.aiBots = {};     // botSocketId -> AI 상태
  }
  if (opts.boss) setupBossMatch(match, opts.boss); // 보스전: 혼자 보스와 싸움 (투표/문/보석 없음)
  if (opts.training) { // 훈련장: 혼자 허수아비와 연습. 투표/승패/정산 없음 (직접 나가기 전에는 끝나지 않음)
    match.training = true;
    match.settled = true;       // 트로피/코인/전적/미션 기록 안 함
    match.voteOpen = false;
    match.winScore = 1e9;       // 킬 수로 매치가 끝나지 않게 함
    match.startsAt = Date.now() + MATCH_COUNTDOWN_MS;
  }
  if (mode === 'duel') { // 듀얼: 게임 종류 투표 없이 바로 시작 (카운트다운만). 킬 수로는 끝나지 않고, 캐릭터 3개를 모두 잃은 쪽이 패배
    match.duelMode = true;
    match.duel = {};            // 플레이어 id -> { lineup: [{ characterId, level, skin, hyper, gear }], index }
    match.voteOpen = false;
    match.winScore = 1e9;
    match.startsAt = Date.now() + MATCH_COUNTDOWN_MS;
  }
  if (opts.ranked) match.ranked = true; // 경쟁전: 일반 1:1 정산에 더해 경쟁전 점수도 정산 (settleRankedMatch)
  if (opts.modifier) {
    match.modifier = opts.modifier;
    match.modBulletSpeed = opts.modifier.bulletSpeed || 1;
  }
  matches[matchId] = match;
  if (match.arenaH) useArena(match); // 스폰 위치/타이머 등을 세로 맵 기준으로 계산 (startMatch 가 끝나면 원래 크기로 복원)

  // 대기열에 들어온 순서대로 앞쪽 teamSize명은 A팀(맵 위쪽), 나머지는 B팀(맵 아래쪽)으로 배정
  const slotCount = { A: 0, B: 0 };
  entries.forEach((e, idx) => {
    const team = idx < cfg.teamSize ? 'A' : 'B';
    const slot = slotCount[team];
    slotCount[team] += 1;
    match.players[e.socket.id] = buildPlayer(e.socket.id, e.name, e.characterId, team, teamSpawnPoint(match.walls, team, slot, cfg.teamSize), e.level, e.skin, e.hyper, e.gear);
    match.players[e.socket.id].spawnSlot = slot; // 리스폰할 때 같은 자리를 쓰기 위해 기억
    applyModifierToPlayer(match, match.players[e.socket.id]);
    match.accounts[e.socket.id] = e.userKey;
    if (match.duelMode) match.duel[e.socket.id] = { lineup: e.lineup, index: 0 }; // 듀얼: 이 사람이 고른 캐릭터 순서 (맨 앞 캐릭터는 위 buildPlayer 로 이미 만들어짐)
    if (e.isBot) {
      match.players[e.socket.id].isBot = true; // 클라이언트가 AI 상대의 탄창을 머리 위에 표시하는 데 사용
      if (opts.training) {
        match.players[e.socket.id].isDummy = true; // 훈련장 허수아비: 움직이지도 공격하지도 않음 (AI 상태/입력 핸들러를 만들지 않음)
      } else {
        registerGameplayHandlers(e.socket); // 봇의 가짜 소켓에도 사람과 같은 입력 핸들러를 등록
        match.aiBots[e.socket.id] = createAiState(e.socket, match.aiDifficulty, match.aiTrophies);
      }
    }
  });

  if (opts.training) { // 허수아비: 체력을 크게 키우고 맵 가운데 근처에 세움
    const dummy = Object.values(match.players).find((p) => p.isDummy);
    if (dummy) {
      dummy.maxHp = TRAINING_DUMMY_HP;
      dummy.hp = TRAINING_DUMMY_HP;
      const sp = findFreeSpot(match.walls, ARENA_WIDTH / 2, ARENA_HEIGHT / 2, PLAYER_RADIUS + 10);
      dummy.x = sp.x;
      dummy.y = sp.y;
      dummy.dummyHomeX = sp.x; // 쓰러졌다가 부활할 때 돌아올 자리
      dummy.dummyHomeY = sp.y;
    }
  }

  if (opts.boss) { for (const pid in match.players) match.players[pid].lives = BOSS_LIVES; match.bossLives = BOSS_LIVES; } // 목숨 3개

  // 모드/맵이 미리 정해진 매치(2:2 벤/픽): 투표 없이 바로 모드 설정을 적용 (플레이어가 만들어진 뒤)
  if (opts.presetMode && GAME_MODES[opts.presetMode]) setupGameModeForMatch(match, opts.presetMode);
  else if (opts.presetMode) match.voteOpen = true; // 알 수 없는 모드면 안전하게 기존 투표 방식으로

  // 대결 화면용 참가자 목록: 닉네임, 팀, 캐릭터, 그 캐릭터의 트로피
  const roster = entries.map((e) => {
    const pl = match.players[e.socket.id];
    return { id: pl.id, name: pl.name, team: pl.team, characterId: pl.characterId, characterName: pl.characterName, trophies: e.trophies || 0, level: pl.level, device: e.socket.data.device || 'desktop', ai: !!e.isBot, title: e.isBot ? null : titleNameOfSocket(e.socket, pl.characterId) };
  });

  if (opts.boss) roster.push({ id: 'boss', name: opts.boss.name, team: 'B', characterId: 'boss', characterName: opts.boss.name, trophies: 0, level: 1, device: 'desktop', ai: true, boss: true });

  entries.forEach((e) => {
    const self = match.players[e.socket.id];
    const teammateNames = Object.values(match.players)
      .filter((p) => p.team === self.team && p.id !== self.id)
      .map((p) => p.name);
    const opponentNames = Object.values(match.players)
      .filter((p) => p.team !== self.team)
      .map((p) => p.name);

    e.socket.emit('matchFound', {
      id: e.socket.id,
      mode,
      team: self.team,
      arena: { width: ARENA_WIDTH, height: ARENA_HEIGHT },
      playerRadius: PLAYER_RADIUS,
      mapId: map.id,
      mapName: map.name,
      walls: match.walls, // 모드 설정(쨍그랩 구멍/리스폰 앞 벽)이 이미 적용된 목록 (투표가 남은 매치는 아직 원래 맵 그대로)
      bushes: match.bushes,
      winScore: cfg.winScore,
      teammateNames,
      opponentNames: opts.boss ? [opts.boss.name] : opponentNames,
      roster,
      boss: opts.boss ? bossPublicInfo(opts.boss) : null, // 보스전 정보 (이름/체력/점프 범위 등)
      lives: opts.boss ? BOSS_LIVES : 0,
      ai: !!opts.ai, // AI 연습 대결 여부
      training: !!opts.training, // 훈련장 여부
      modifier: match.modifier ? { name: match.modifier.name, desc: match.modifier.desc } : null, // AI 5:5 랜덤 모드
      ranked: !!opts.ranked, // 경쟁전 여부
      aiDifficulty: opts.ai ? aiDifficultyOf(opts.aiDifficulty) : null, // { id, name, coinReward, trophyReward }
      duel: match.duelMode ? { total: e.lineup.length, lineup: e.lineup.map((l) => ({ id: l.characterId, name: CHARACTERS[l.characterId].name })) } : null, // 듀얼: 내가 고른 캐릭터 순서 (상대 순서는 알려주지 않고, 나올 때마다 duelSwap 으로 공개)
      gameMode: match.gameMode,
      vote: match.voteOpen ? { options: gameModeIdsFor(match).map((id) => ({ id, name: GAME_MODES[id].name, desc: GAME_MODES[id].desc })), maps: MAP_LAYOUTS.map((mm) => { const m = match.arenaH ? duelMapOf(mm) : mm; return { id: m.id, name: m.name, walls: m.walls, bushes: m.bushes }; }), endsInMs: MODE_VOTE_MS } : null,
      startsInMs: match.voteOpen ? MODE_VOTE_MS : MATCH_COUNTDOWN_MS,
    });
  });
  sendMasterSums(entries); // 대결 화면의 '마스터 합'

  if (match.voteOpen) match.voteTimer = setTimeout(() => resolveModeVote(matchId), MODE_VOTE_MS);
  else if (opts.presetMode && GAME_MODES[opts.presetMode]) { // 모드/맵이 미리 정해졌으면 결정 정보를 바로 보냄 (라운드제/문/보석 구멍 정보 등)
    io.to(matchId).emit('modeVoteResult', modeResultPayload(match, opts.presetMode, map, { preset: true, counts: {}, tie: false, mapCounts: {}, mapTie: false }));
  }
}

// 특정 모드의 대기열에 있는 '모든' 사람에게 현재 대기 인원을 알림
// (기존에는 새로 들어온 사람에게만 보내서, 먼저 기다리던 사람 화면에는 인원수가 갱신되지 않는 버그가 있었음)
function broadcastQueueStatus(mode) {
  const list = queues[mode];
  const needed = mode === 'ranked' ? 2 : MODES[mode].size;
  list.forEach((q) => {
    if (q.socket.connected) {
      // canFillAi: 쏘우다운 대기열에 사람이 2명 이상이고, 이 사람이 개발자 계정이면 '나머지는 AI로 채우기' 버튼을 보여준다 (실제 권한 검사는 showdownFillAi 에서 다시 함)
      const canFillAi = mode === 'showdown' && list.length >= SHOWDOWN_FILL_AI_MIN_HUMANS && q.socket.data.userKey === ADMIN_KEY;
      q.socket.emit('queueUpdate', { mode, waiting: list.length, needed, canFillAi });
    }
  });
}

// ===== 🤖 쏘우다운: 나머지는 AI로 채우기 (개발자 전용) =====
// 사람과 하는 쏘우다운 대기열에 사람이 2명 이상 모였을 때, 개발자(ADMIN_USERNAME, 기본 IQ1972)가 버튼을 누르면
// 모여 있는 사람들(최대 5명) + 모자란 자리는 AI로 채워서 바로 시작한다. 사람들의 트로피 정산은 평소 쏘우다운과 똑같이 순위로 한다.
const SHOWDOWN_FILL_AI_MIN_HUMANS = 2;
function startShowdownWithAiFill() {
  const size = MODES.showdown.size;
  queues.showdown = queues.showdown.filter((q) => q.socket.connected);
  if (queues.showdown.length < SHOWDOWN_FILL_AI_MIN_HUMANS) return { ok: false, message: `사람이 ${SHOWDOWN_FILL_AI_MIN_HUMANS}명 이상 모여야 AI로 채울 수 있어요.` };
  const humans = queues.showdown.splice(0, size);
  const usedChars = new Set(humans.map((h) => h.characterId));
  const ids = Object.keys(CHARACTERS);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const pool = ids.filter((id) => !usedChars.has(id)).concat(ids.filter((id) => usedChars.has(id))); // 사람과 캐릭터가 겹치지 않게 먼저 뽑음
  const avgLevel = Math.max(1, Math.round(humans.reduce((s, h) => s + (h.level || 1), 0) / humans.length));
  const avgTrophies = Math.round(humans.reduce((s, h) => s + (h.trophies || 0), 0) / humans.length);
  const entries = humans.slice();
  const fillUsedNames = new Set(humans.map((h) => h.name)); // 사람 이름과 AI 이름이 겹치지 않게
  for (let i = 0; entries.length < size; i++) {
    const botCharId = pool[i % pool.length];
    aiBotCounter += 1;
    const botSocket = createBotSocket(`ai_${aiBotCounter}`);
    entries.push({ socket: botSocket, name: randomAiName(fillUsedNames), characterId: botCharId, userKey: null, trophies: 0, level: avgLevel, isBot: true, skin: randomAiSkin(botCharId), hyper: !!CHARACTERS[botCharId].hyper, gear: randomAiGear(botCharId) });
  }
  startShowdownMatch(entries, { aiTrophies: avgTrophies });
  broadcastQueueStatus('showdown'); // 대기열에 남은 사람(6명 이상이었던 경우)에게 인원 갱신
  return { ok: true, humans: humans.length, bots: size - humans.length };
}

// 현재 서버에 접속 중인 전체 인원 수를 모든 클라이언트에게 알림 (매칭 대기와 무관하게 항상 표시됨)
function broadcastOnlineCount() {
  io.emit('onlineCount', { count: io.engine.clientsCount });
}

// 모든 모드의 대기열에서 해당 소켓을 제거
function leaveQueue(socketId) {
  for (const mode in queues) {
    queues[mode] = queues[mode].filter((q) => q.socket.id !== socketId);
  }
}

function isQueued(socketId) {
  if (socketToDuoDraft[socketId]) return true; // 2:2 벤/픽 중에도 다른 매칭/AI전을 시작하지 못하게 대기 중으로 취급
  if (socketToDraft[socketId]) return true; // 경쟁전 캐릭터 선택 중에도 다른 매칭/AI전을 시작하지 못하게 대기 중으로 취급
  return Object.keys(queues).some((mode) => queues[mode].some((q) => q.socket.id === socketId));
}

// 매치를 정리한다 (승리로 종료되었을 때 / 누군가 나갔을 때 공용으로 사용)
function endMatch(matchId) {
  const match = matches[matchId];
  if (!match) return;
  for (const pid in match.players) {
    delete socketToMatch[pid];
    const s = io.sockets.sockets.get(pid);
    if (s) s.leave(matchId);
  }
  delete matches[matchId];
}

// ===== 서버 일시정지(점검) =====
// 켜면: 새 매칭을 막고, 대기 중인 사람을 모두 내보내고, 모든 접속자에게 안내 배너를 띄운다. (원하면 진행 중인 매치도 즉시 취소)
// 서버 프로세스를 끄는 게 아니라서(Render가 자동으로 다시 켜버림) 개발자 모드에서 언제든 다시 켤 수 있고, 서버가 재시작되면 자동으로 해제된다.
const serverPause = { on: false, message: '', since: 0, resumeAt: 0, timer: null };
function pauseInfo() {
  return serverPause.on ? { on: true, message: serverPause.message, since: serverPause.since, resumeAt: serverPause.resumeAt } : { on: false };
}
function setServerPause(on, { message, minutes, endMatches } = {}) {
  if (serverPause.timer) { clearTimeout(serverPause.timer); serverPause.timer = null; }
  if (!on) {
    serverPause.on = false;
    io.emit('serverPause', { on: false });
    console.log('[관리자] 서버 일시정지 해제');
    return;
  }
  serverPause.on = true;
  serverPause.message = message || '서버 점검 중입니다. 잠시 후 다시 시도해주세요.';
  serverPause.since = Date.now();
  serverPause.resumeAt = minutes > 0 ? Date.now() + minutes * 60000 : 0;
  if (minutes > 0) serverPause.timer = setTimeout(() => setServerPause(false), minutes * 60000);

  // 대기열 비우기: 기다리던 사람들에게는 매칭 취소 안내가 간다
  for (const mode in queues) {
    queues[mode].forEach((q) => { if (q.socket.connected) q.socket.emit('findMatchError', { message: serverPause.message }); });
    queues[mode] = [];
  }
  // 진행 중인 매치 취소 (코인/트로피/전적은 기록하지 않음)
  let cancelled = 0;
  if (endMatches) {
    for (const matchId of Object.keys(matches)) {
      const m = matches[matchId];
      if (!m || m.over) continue;
      m.over = true;
      m.settled = true; // 정산 없이 종료
      io.to(matchId).emit('matchOver', { stats: matchStats(m), reason: 'serverPaused', winnerTeam: null, teamScore: m.teamScore, coinReward: 0 });
      setTimeout(() => endMatch(matchId), MATCH_CLEANUP_DELAY_MS);
      cancelled += 1;
    }
  }
  io.emit('serverPause', pauseInfo());
  console.log(`[관리자] 서버 일시정지: "${serverPause.message}" ${minutes > 0 ? `${minutes}분 뒤 자동 해제` : '수동 해제'}${endMatches ? `, 진행 중 매치 ${cancelled}개 취소` : ''}`);
}

// ===== 개발자 모드 (관리자 전용 이벤트) =====
async function buildAdminStatus() {
  let activeMatches = 0;
  for (const id in matches) if (matches[id] && !matches[id].over) activeMatches += 1;
  let queued = 0;
  for (const mode in queues) queued += queues[mode].length;
  const banned = await db.getBannedUsers();
  return {
    pause: pauseInfo(),
    connected: io.engine.clientsCount,
    loggedIn: onlineUsers.size,
    activeMatches,
    queued,
    banned: banned.map((b) => ({ name: b.name, permanent: b.bannedUntil >= BAN_PERMANENT, bannedUntil: b.bannedUntil, reason: b.reason })),
  };
}

function registerAdminHandlers(socket) {
  let lastAt = 0;
  // 관리자가 아니면 어떤 정보도 알려주지 않고 거절. 너무 빠른 연타도 막는다.
  function guard(ack) {
    if (typeof ack !== 'function') return false;
    if (!socket.data.userKey || socket.data.userKey !== ADMIN_KEY) { ack({ ok: false, message: '권한이 없습니다.' }); return false; }
    const now = Date.now();
    if (now - lastAt < 300) { ack({ ok: false, message: '잠시 후 다시 시도해주세요.' }); return false; }
    lastAt = now;
    return true;
  }
  async function reply(ack, message) {
    ack({ ok: true, message, status: await buildAdminStatus(), announcements: allAnnouncements() });
  }

  socket.on('adminStatus', async (data, ack) => {
    if (!guard(ack)) return;
    try { await reply(ack); } catch (e) { console.error('adminStatus 오류', e); ack({ ok: false, message: '서버 오류가 발생했습니다.' }); }
  });

  socket.on('adminBan', async (data, ack) => {
    if (!guard(ack)) return;
    try {
      const username = data && typeof data.username === 'string' ? data.username.trim() : '';
      if (!username || username.length > 12) return ack({ ok: false, message: '정지할 아이디를 입력하세요.' });
      const key = username.toLowerCase();
      if (key === ADMIN_KEY) return ack({ ok: false, message: '개발자 계정은 정지할 수 없습니다.' });

      let until;
      if (data.minutes === 'permanent') until = BAN_PERMANENT;
      else {
        const minutes = Math.floor(Number(data.minutes));
        if (!Number.isFinite(minutes) || minutes < 1 || minutes > BAN_MAX_MINUTES) return ack({ ok: false, message: '정지 기간이 올바르지 않습니다.' });
        until = Date.now() + minutes * 60000;
      }
      const reason = (typeof data.reason === 'string' ? data.reason : '').replace(/\s+/g, ' ').trim().slice(0, 60);

      const user = await db.findUser(key);
      if (!user) return ack({ ok: false, message: '존재하지 않는 아이디입니다.' });
      const updated = await db.setBan(key, until, reason);
      if (!updated) return ack({ ok: false, message: '정지에 실패했습니다.' });

      // 지금 접속 중이면 바로 내보낸다 (매치 중이었다면 상대방이 이긴 것으로 처리됨)
      const sid = onlineUsers.get(key);
      const target = sid && io.sockets.sockets.get(sid);
      if (target) {
        target.emit('banned', { message: banMessage(updated) });
        setTimeout(() => target.disconnect(true), 300);
      }
      presenceCache = { at: 0, rows: null, total: 0 };
      console.log(`[관리자] 정지: ${updated.name} (${until >= BAN_PERMANENT ? '영구' : new Date(until).toISOString()}) 사유: ${reason || '없음'}`);
      await reply(ack, `${updated.name} 님을 정지했습니다.${target ? ' (접속 중이어서 바로 내보냈어요)' : ''}`);
    } catch (e) {
      console.error('adminBan 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  socket.on('adminUnban', async (data, ack) => {
    if (!guard(ack)) return;
    try {
      const username = data && typeof data.username === 'string' ? data.username.trim() : '';
      if (!username || username.length > 12) return ack({ ok: false, message: '아이디가 올바르지 않습니다.' });
      const updated = await db.clearBan(username.toLowerCase());
      if (!updated) return ack({ ok: false, message: '존재하지 않는 아이디입니다.' });
      console.log(`[관리자] 정지 해제: ${updated.name}`);
      await reply(ack, `${updated.name} 님의 정지를 해제했습니다.`);
    } catch (e) {
      console.error('adminUnban 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 코인 보내기: 개발자가 원하는 유저(자기 자신 포함)에게 코인을 지급한다. 서버가 아이디/금액을 다시 검증하고, 접속 중이면 바로 코인 표시를 갱신하고 알려준다
  socket.on('adminGiveCoins', async (data, ack) => {
    if (!guard(ack)) return;
    try {
      const username = data && typeof data.username === 'string' ? data.username.trim() : '';
      if (!username || username.length > 12) return ack({ ok: false, message: '코인을 보낼 아이디를 입력하세요.' });
      const amount = Number(data && data.amount);
      if (!Number.isInteger(amount) || amount < 1 || amount > MAX_ADMIN_GIFT_COINS) return ack({ ok: false, message: `보낼 코인은 1 ~ ${MAX_ADMIN_GIFT_COINS.toLocaleString()} 사이의 정수여야 합니다.` });
      const key = username.toLowerCase();
      const user = await db.findUser(key);
      if (!user) return ack({ ok: false, message: '존재하지 않는 아이디입니다.' });
      const updated = await db.addCoins(key, amount);
      if (!updated) return ack({ ok: false, message: '코인을 보내지 못했습니다.' });
      const sid = onlineUsers.get(key);
      const target = sid && io.sockets.sockets.get(sid);
      if (target) { // 접속 중이면 코인 표시를 바로 갱신하고 받았다고 알려줌
        target.emit('profileUpdate', publicProfile(updated));
        target.emit('coinGift', { coins: amount });
      }
      presenceCache = { at: 0, rows: null, total: 0 };
      console.log(`[관리자] 코인 지급: ${updated.name} +${amount} (현재 ${updated.coins})`);
      await reply(ack, `🪙 ${updated.name} 님에게 ${amount.toLocaleString()} 코인을 보냈습니다.${target ? ' (접속 중이어서 바로 반영됐어요)' : ' (다음에 접속하면 반영돼요)'}`);
    } catch (e) {
      console.error('adminGiveCoins 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 🔑 버피 열쇠 보내기: 개발자가 원하는 유저(자기 자신 포함)에게 버피 열쇠를 지급한다. 서버가 아이디/개수를 다시 검증하고, 접속 중이면 바로 반영하고 알려준다
  socket.on('adminGiveBuffyKeys', async (data, ack) => {
    if (!guard(ack)) return;
    try {
      const username = data && typeof data.username === 'string' ? data.username.trim() : '';
      if (!username || username.length > 12) return ack({ ok: false, message: '버피 열쇠를 보낼 아이디를 입력하세요.' });
      const amount = Number(data && data.amount);
      if (!Number.isInteger(amount) || amount < 1 || amount > MAX_ADMIN_GIFT_BUFFY_KEYS) return ack({ ok: false, message: `보낼 버피 열쇠는 1 ~ ${MAX_ADMIN_GIFT_BUFFY_KEYS}개 사이의 정수여야 합니다.` });
      const key = username.toLowerCase();
      const user = await db.findUser(key);
      if (!user) return ack({ ok: false, message: '존재하지 않는 아이디입니다.' });
      const updated = await db.addBuffyKeys(key, amount);
      if (!updated) return ack({ ok: false, message: '버피 열쇠를 보내지 못했습니다.' });
      const sid = onlineUsers.get(key);
      const target = sid && io.sockets.sockets.get(sid);
      if (target) { // 접속 중이면 바로 반영하고 받았다고 알려줌
        target.emit('profileUpdate', publicProfile(updated));
        target.emit('buffyKeyGift', { keys: amount });
      }
      console.log(`[관리자] 버피 열쇠 지급: ${updated.name} +${amount} (현재 ${updated.buffyKeys || 0})`);
      await reply(ack, `🔑 ${updated.name} 님에게 버피 열쇠 ${amount.toLocaleString()}개를 보냈습니다.${target ? ' (접속 중이어서 바로 반영됐어요)' : ' (다음에 접속하면 반영돼요)'}`);
    } catch (e) {
      console.error('adminGiveBuffyKeys 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 공지사항 올리기: 서버가 모든 값을 다시 검증하고, 저장한 뒤 접속 중인 모두에게 바로 알린다
  socket.on('adminPostNotice', async (data, ack) => {
    if (!guard(ack)) return;
    try {
      const d = data || {};
      const tag = NOTICE_TAGS.includes(d.tag) ? d.tag : 'etc';
      const title = (typeof d.title === 'string' ? d.title : '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!title) return ack({ ok: false, message: '제목을 입력하세요.' });
      const items = (typeof d.text === 'string' ? d.text : '').split(/\r?\n/)
        .map((l) => l.replace(/\s+/g, ' ').trim().slice(0, 200)).filter(Boolean).slice(0, 10);
      if (!items.length) return ack({ ok: false, message: '내용을 입력하세요. (한 줄이 항목 하나가 됩니다)' });
      if (customAnnouncements.length >= MAX_CUSTOM_ANNOUNCEMENTS) return ack({ ok: false, message: '공지가 너무 많습니다. 오래된 공지를 삭제해주세요.' });

      const notice = { id: `custom-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`, date: missionDay(), tag, title, items, createdAt: Date.now() };
      await db.addAnnouncement(notice);
      customAnnouncements.unshift(notice);
      io.emit('announcementsUpdate', { announcements: allAnnouncements() });
      console.log(`[관리자] 공지 등록: ${title}`);
      await reply(ack, '📢 공지사항을 올렸습니다.');
    } catch (e) {
      console.error('adminPostNotice 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  // 개발자 모드로 올린 공지 삭제 (코드에 적힌 기본 공지는 삭제할 수 없음)
  socket.on('adminDeleteNotice', async (data, ack) => {
    if (!guard(ack)) return;
    try {
      const id = data && typeof data.id === 'string' ? data.id : '';
      if (!id.startsWith('custom-') || !customAnnouncements.some((a) => a.id === id)) return ack({ ok: false, message: '삭제할 수 없는 공지입니다.' });
      await db.deleteAnnouncement(id);
      customAnnouncements = customAnnouncements.filter((a) => a.id !== id);
      io.emit('announcementsUpdate', { announcements: allAnnouncements() });
      console.log(`[관리자] 공지 삭제: ${id}`);
      await reply(ack, '공지사항을 삭제했습니다.');
    } catch (e) {
      console.error('adminDeleteNotice 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });

  socket.on('adminSetPause', async (data, ack) => {
    if (!guard(ack)) return;
    try {
      const on = !!(data && data.on);
      if (!on) {
        setServerPause(false);
        return await reply(ack, '서버를 다시 시작했습니다. 이제 매칭할 수 있어요.');
      }
      const minutes = Math.floor(Number(data.minutes) || 0);
      if (minutes < 0 || minutes > 1440) return ack({ ok: false, message: '자동 해제 시간은 0~1440분이어야 합니다.' });
      const message = (typeof data.message === 'string' ? data.message : '').replace(/\s+/g, ' ').trim().slice(0, 60);
      setServerPause(true, { message, minutes, endMatches: !!data.endMatches });
      await reply(ack, '서버를 일시정지했습니다.');
    } catch (e) {
      console.error('adminSetPause 오류', e);
      ack({ ok: false, message: '서버 오류가 발생했습니다.' });
    }
  });
}

io.on('connection', (socket) => {
  console.log(`플레이어 접속: ${socket.id}`);
  socket.data.device = normalizeDevice(socket.handshake.auth && socket.handshake.auth.device, socket.handshake.headers['user-agent']);
  socket.data.netDelta = !!(socket.handshake.auth && socket.handshake.auth.delta === 1); // 변경분 전송('st')을 이해하는 클라이언트인지
  // 변경분 전송에서 클라이언트가 순서가 어긋났다고 판단하면 전체 상태를 다시 요청한다 (1초에 한 번까지만 허용)
  socket.on('stateResync', () => {
    const nowT = Date.now();
    if (socket.data.lastResyncAt && nowT - socket.data.lastResyncAt < 1000) return;
    socket.data.lastResyncAt = nowT;
    const m = matches[socketToMatch[socket.id]];
    if (m && m.netCache) delete m.netCache[socket.id];
  });
  broadcastOnlineCount();
  registerAdminHandlers(socket); // 개발자 모드 (정지 / 서버 일시정지) - 개발자 계정만 사용 가능
  if (serverPause.on) socket.emit('serverPause', pauseInfo()); // 점검 중에 들어온 사람에게도 안내 배너를 보여줌
  registerAuthHandlers(socket); // 회원가입 / 로그인 / 로그아웃 / 캐릭터 잠금해제

  // 클라이언트가 닉네임 + 모드 + 캐릭터를 정한 뒤 'findMatch' 이벤트를 보내면 대기열에 등록하고 매칭을 시도
  socket.on('findMatch', async (data) => {
    if (socketToMatch[socket.id]) return; // 이미 매치 중이면 무시
    if (isQueued(socket.id)) return; // 이미 어딘가 대기 중이면 무시
    if (!socket.data.userKey) { socket.emit('findMatchError', { message: '로그인이 필요합니다.' }); return; }
    if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; } // 서버 일시정지 중에는 새 매칭 불가

    if (data && data.mode === '3v3') { socket.emit('findMatchError', { message: '3:3 모드는 더 이상 지원하지 않아요. 1:1 또는 2:2를 이용해 주세요.' }); return; } // 폐지된 모드 (예전 화면이 열려 있어도 1:1 대기열로 잘못 들어가지 않게 막음)
    const mode = data && MODES[data.mode] && data.mode !== '5v5' ? data.mode : '1v1';
    const name = socket.data.displayName; // 닉네임은 로그인한 아이디로 고정

    // 사람과 하는 2:2: 캐릭터는 고르지 않고 대기열에 들어간다. 4명이 모이면 벤/픽 단계에서 캐릭터를 정함 (총 트로피는 서버 저장소 기준)
    if (mode === '2v2') {
      const duoUserKey = socket.data.userKey;
      let totalTrophies = 0;
      let eligibility = null;
      try {
        const u = await db.findUser(duoUserKey);
        totalTrophies = totalTrophiesOf(u);
        eligibility = duoEligibility(u);
      } catch (e) {
        console.error('총 트로피 조회 실패', duoUserKey, e);
      }
      if (!socket.connected || socket.data.userKey !== duoUserKey) return;
      if (!eligibility) { socket.emit('findMatchError', { message: '계정 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' }); return; }
      if (!eligibility.ok) { socket.emit('findMatchError', { message: `2:2는 캐릭터를 ${eligibility.need}개 이상 보유해야 참가할 수 있어요. (현재 ${eligibility.have}개)` }); return; } // 서버에서도 확인 (클라이언트 우회 방지)
      if (socketToMatch[socket.id] || isQueued(socket.id)) return;
      if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; }
      queues[mode].push({ socket, name, userKey: duoUserKey, totalTrophies });
      broadcastQueueStatus(mode);
      tryMatchmaking(mode);
      return;
    }

    // 듀얼: 캐릭터 3개를 순서대로 골라서 대기열에 들어간다. 서버가 개수/중복/잠금해제 여부를 모두 다시 확인하고, 레벨/스킨/하이퍼/기어는 서버 저장소 기준으로 읽음
    if (mode === 'duel') {
      const ids = validDuelLineupIds(socket, data && data.lineup);
      if (!ids) {
        socket.emit('findMatchError', { message: `듀얼은 잠금해제한 서로 다른 캐릭터 ${MODES.duel.lineupSize}개를 순서대로 골라야 해요.` });
        return;
      }
      const duelUserKey = socket.data.userKey;
      const lineup = await loadDuelLineup(duelUserKey, ids);
      if (!lineup) { socket.emit('findMatchError', { message: '계정 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' }); return; }
      if (!socket.connected || socket.data.userKey !== duelUserKey) return;
      if (socketToMatch[socket.id] || isQueued(socket.id)) return;
      if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; }
      const first = lineup[0];
      queues.duel.push({ socket, name, userKey: duelUserKey, characterId: first.characterId, trophies: first.trophies, level: first.level, skin: first.skin, hyper: first.hyper, gear: first.gear, lineup });
      broadcastQueueStatus('duel');
      tryMatchmaking('duel');
      return;
    }

    const requestedId = data && data.characterId;
    // 서버가 직접 캐릭터 ID를 검증 (클라이언트가 보낸 능력치는 절대 신뢰하지 않음)
    if (!CHARACTERS[requestedId] || !socket.data.unlocked.has(requestedId)) {
      socket.emit('findMatchError', { message: '잠금해제되지 않은 캐릭터입니다.' });
      return;
    }
    const characterId = requestedId;
    const userKey = socket.data.userKey;

    // 대결 화면에 보여줄 트로피는 클라이언트가 보낸 값이 아니라 서버 저장소의 값을 사용
    // 캐릭터 레벨(체력/공격력 강화)도 서버 저장소의 값만 사용한다
    let trophies = 0;
    let level = 1;
    let skin = null; // 장착 중인 스킨 (서버 저장소 기준, 외형만 바뀜)
    let hyper = false; // 하이퍼 차지 보유 여부 (서버 저장소 기준)
    let gear = null; // 장착한 기어들의 효과 합계 { reloadSpeed, fullHpTakenMult } (서버 저장소 기준)
    try {
      const u = await db.findUser(userKey);
      trophies = (u && u.trophies && u.trophies[characterId]) || 0;
      level = levelOf(u, characterId);
      skin = equippedSkinOf(u, characterId);
      hyper = hasHyper(u, characterId);
      gear = gearBonusOf(u, characterId);
    } catch (e) {
      console.error('트로피 조회 실패', userKey, e);
    }

    // 조회하는 동안 연결이 끊기거나 로그아웃/중복 요청이 있었는지 다시 확인
    if (!socket.connected || socket.data.userKey !== userKey) return;
    if (socketToMatch[socket.id] || isQueued(socket.id)) return;
    if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; } // 조회하는 사이에 일시정지가 켜진 경우

    queues[mode].push({ socket, name, characterId, userKey, trophies, level, skin, hyper, gear });
    // 이 모드에서 이미 기다리고 있던 사람들에게도 갱신된 인원수를 함께 알림
    broadcastQueueStatus(mode);

    tryMatchmaking(mode);
  });

  // 개발자 전용: 쏘우다운 대기열의 사람들 + 나머지 AI로 바로 시작
  socket.on('showdownFillAi', (data, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    if (!socket.data.userKey || socket.data.userKey !== ADMIN_KEY) return reply({ ok: false, message: '권한이 없습니다.' });
    if (serverPause.on) return reply({ ok: false, message: serverPause.message });
    if (!queues.showdown.some((q) => q.socket.id === socket.id)) return reply({ ok: false, message: '쏘우다운 대기열에 있을 때만 사용할 수 있어요.' });
    const r = startShowdownWithAiFill();
    console.log('[관리자] 쏘우다운 AI 채우기', r);
    reply(r);
  });

  socket.on('cancelFindMatch', () => {
    const mode = Object.keys(queues).find((m) => queues[m].some((q) => q.socket.id === socket.id));
    leaveQueue(socket.id);
    if (mode) broadcastQueueStatus(mode); // 남아있는 대기자들에게 줄어든 인원수를 알림
  });

  // 경쟁전 대기열 참가: 캐릭터는 매칭된 뒤 선택 단계에서 고른다 (티어가 높은 사람이 먼저)
  socket.on('findRankedMatch', async () => {
    if (socketToMatch[socket.id]) return;
    if (isQueued(socket.id)) return;
    if (!socket.data.userKey) { socket.emit('findMatchError', { message: '로그인이 필요합니다.' }); return; }
    if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; }
    const userKey = socket.data.userKey;
    let rankedScore = 0; // 점수는 클라이언트가 보낸 값이 아니라 서버 저장소의 값을 사용
    try {
      const u = await db.findUser(userKey);
      if (!u) { socket.emit('findMatchError', { message: '계정을 찾을 수 없습니다.' }); return; }
      const el = rankedEligibility(u); // 참가 조건은 항상 서버가 저장소 기준으로 확인
      if (!el.ok) { socket.emit('findMatchError', { message: `경쟁전은 Lv.${el.level} 이상 캐릭터를 ${el.need}개 이상 보유해야 참가할 수 있어요. (현재 ${el.have}개)` }); return; }
      rankedScore = (u && u.rankedScore) || 0;
    } catch (e) {
      console.error('경쟁전 점수 조회 실패', userKey, e);
    }
    if (!socket.connected || socket.data.userKey !== userKey) return;
    if (socketToMatch[socket.id] || isQueued(socket.id)) return;
    if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; }
    queues.ranked.push({ socket, name: socket.data.displayName, userKey, rankedScore });
    broadcastQueueStatus('ranked');
    tryRankedMatchmaking();
  });

  // 경쟁전 캐릭터 선택: 내 차례일 때만, 내가 고를 수 있는 캐릭터만 인정
  socket.on('rankedPick', (data) => {
    const draft = rankedDrafts[socketToDraft[socket.id]];
    if (!draft || draft.finishing) return;
    const entry = draft.entries[draft.turn];
    if (!entry || entry.socket.id !== socket.id) return;
    const characterId = data && data.characterId;
    if (typeof characterId !== 'string' || !rankedOptionsFor(draft, socket).includes(characterId)) return;
    rankedApplyPick(draft, entry, characterId);
  });

  // 2:2 벤 단계: 벤은 한 번만, 아무 캐릭터(내가 안 가진 캐릭터도)나 가능. characterId 가 비어 있으면 벤하지 않고 넘어감
  socket.on('duoBan', (data) => {
    const draft = duoDrafts[socketToDuoDraft[socket.id]];
    if (!draft || draft.finishing || draft.phase !== 'ban') return;
    const entry = draft.entries.find((e) => e.socket.id === socket.id);
    if (!entry) return;
    const characterId = data && data.characterId;
    if (characterId && (typeof characterId !== 'string' || !CHARACTERS[characterId])) return;
    if (!duoApplyBan(draft, entry, characterId || '')) { // 거의 동시에 같은 캐릭터를 벤한 경우: 늦은 사람은 거절되고 최신 목록을 다시 받아 다른 캐릭터를 고름
      emitDuoDraft(draft);
      socket.emit('duoBanRejected', { characterId, message: '방금 다른 사람이 먼저 벤한 캐릭터예요. 다른 캐릭터를 골라 주세요.' });
    }
  });

  // 2:2 픽 단계: 내 차례일 때만, 내가 고를 수 있는 캐릭터(잠금해제 + 벤/중복 제외)만 인정
  socket.on('duoPick', (data) => {
    const draft = duoDrafts[socketToDuoDraft[socket.id]];
    if (!draft || draft.finishing || draft.phase !== 'pick') return;
    const entry = draft.pickOrder[draft.turn];
    if (!entry || entry.socket.id !== socket.id) return;
    const characterId = data && data.characterId;
    if (typeof characterId !== 'string' || !duoOptionsFor(draft, socket).includes(characterId)) return;
    duoApplyPick(draft, entry, characterId);
  });

  // AI 연습 대결: 대기열 없이 바로 AI 봇 1명과 1:1 매치를 시작한다.
  // 전적/연승/미션은 기록되지 않고(match.settled 를 처음부터 true 로 둠), 이기면 난이도별 코인 + 고정 트로피만 받는다 (settleAiMatch).
  socket.on('findAiMatch', async (data) => {
    if (socketToMatch[socket.id]) return; // 이미 매치 중이면 무시
    if (isQueued(socket.id)) return;
    if (!socket.data.userKey) { socket.emit('findMatchError', { message: '로그인이 필요합니다.' }); return; }
    if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; }
    if (data && data.mode === 'duel') { // AI 듀얼: 캐릭터 3개를 순서대로 골라서 AI와 릴레이 대결 (AI도 무작위 캐릭터 3개)
      const ids = validDuelLineupIds(socket, data.lineup);
      if (!ids) { socket.emit('findMatchError', { message: `듀얼은 잠금해제한 서로 다른 캐릭터 ${MODES.duel.lineupSize}개를 순서대로 골라야 해요.` }); return; }
      const duelUserKey = socket.data.userKey;
      const lineup = await loadDuelLineup(duelUserKey, ids);
      if (!lineup) { socket.emit('findMatchError', { message: '계정 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' }); return; }
      if (!socket.connected || socket.data.userKey !== duelUserKey) return;
      if (socketToMatch[socket.id] || isQueued(socket.id)) return;
      if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; }
      startAiDuelMatch(socket, duelUserKey, lineup);
      return;
    }
    const requestedId = data && data.characterId;
    if (!CHARACTERS[requestedId] || !socket.data.unlocked.has(requestedId)) {
      socket.emit('findMatchError', { message: '잠금해제되지 않은 캐릭터입니다.' });
      return;
    }
    const userKey = socket.data.userKey;
    const aiMode = data && data.mode === '5v5' ? '5v5' : data && data.mode === '2v2' ? '2v2' : data && data.mode === 'showdown' ? 'showdown' : '1v1'; // AI 쏘우다운: 나 + AI 4명 개인전 / AI 2:2: 내 편 AI 1명 + 상대 AI 2명 (그 밖의 값은 모두 1:1)
    const difficulty = aiDifficultyOf().id; // 난이도 구분 없음: 항상 AI전(강한 AI). 옛 클라이언트가 어떤 값을 보내도 무시
    let level = 1;
    let trophies = 0; // 대결 화면에 보여주기만 함 (AI 대결에서 이기면 난이도별 고정 트로피를 받지만, 이 값은 시작 시점의 트로피)
    let skin = null;
    let hyper = false;
    let gear = null;
    try {
      const u = await db.findUser(userKey);
      trophies = (u && u.trophies && u.trophies[requestedId]) || 0;
      level = levelOf(u, requestedId);
      skin = equippedSkinOf(u, requestedId);
      hyper = hasHyper(u, requestedId);
      gear = gearBonusOf(u, requestedId);
    } catch (e) {
      console.error('캐릭터 레벨 조회 실패', userKey, e);
    }
    if (!socket.connected || socket.data.userKey !== userKey) return;
    if (socketToMatch[socket.id] || isQueued(socket.id)) return;
    if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; }
    startAiMatch(socket, requestedId, userKey, level, trophies, skin, hyper, difficulty, gear, aiMode);
  });

  // 보스전: 혼자서 오늘의 보스와 대결. 하루(한국 시간 기준) 1번만 도전할 수 있고, 목숨은 3개.
  socket.on('findBossMatch', async (data) => {
    if (socketToMatch[socket.id]) return;
    if (isQueued(socket.id)) return;
    if (!socket.data.userKey) { socket.emit('findMatchError', { message: '로그인이 필요합니다.' }); return; }
    if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; }
    const requestedId = data && data.characterId;
    if (!CHARACTERS[requestedId] || !socket.data.unlocked.has(requestedId)) {
      socket.emit('findMatchError', { message: '잠금해제되지 않은 캐릭터입니다.' });
      return;
    }
    const userKey = socket.data.userKey;
    let level = 1; let trophies = 0; let skin = null; let hyper = false; let gear = null;
    try {
      const u = await db.findUser(userKey);
      trophies = (u && u.trophies && u.trophies[requestedId]) || 0;
      level = levelOf(u, requestedId);
      skin = equippedSkinOf(u, requestedId);
      hyper = hasHyper(u, requestedId);
      gear = gearBonusOf(u, requestedId);
    } catch (e) {
      console.error('보스전 캐릭터 조회 실패', userKey, e);
    }
    if (!socket.connected || socket.data.userKey !== userKey) return;
    if (socketToMatch[socket.id] || isQueued(socket.id)) return;
    if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; }

    const day = missionDay();
    let claim;
    try {
      claim = await db.claimBossAttempt(userKey, day); // 하루 1번 도전: 도전 기록은 원자적으로 한 번만 성공
    } catch (e) {
      console.error('보스전 도전 기록 실패', userKey, e);
      socket.emit('findMatchError', { message: '서버 오류가 발생했습니다.' });
      return;
    }
    if (!claim.ok) {
      if (claim.user) socket.emit('profileUpdate', publicProfile(claim.user));
      socket.emit('findMatchError', { message: claim.reason === 'used' ? '오늘의 보스전은 이미 도전했어요!\n내일 다시 도전할 수 있어요.' : '보스전을 시작할 수 없습니다.' });
      return;
    }
    if (!socket.connected || socket.data.userKey !== userKey || socketToMatch[socket.id] || isQueued(socket.id) || serverPause.on) {
      db.releaseBossAttempt(userKey, day).catch(() => {}); // 시작하지 못했으니 도전 기회를 돌려줌
      return;
    }
    socket.emit('profileUpdate', publicProfile(claim.user)); // 메인 화면에 '오늘 도전 완료' 반영
    console.log(`[보스전] ${socket.data.displayName} 도전 시작 (${bossOfDay(day).name})`);
    startBossMatch(socket, requestedId, userKey, level, trophies, skin, hyper, gear);
  });

  // 훈련장: 혼자 허수아비와 연습 (대기열 없이 바로 시작, 보상/기록 없음)
  socket.on('findTrainingMatch', async (data) => {
    if (socketToMatch[socket.id]) return;
    if (isQueued(socket.id)) return;
    if (!socket.data.userKey) { socket.emit('findMatchError', { message: '로그인이 필요합니다.' }); return; }
    if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; }
    const requestedId = data && data.characterId;
    if (!CHARACTERS[requestedId] || !socket.data.unlocked.has(requestedId)) {
      socket.emit('findMatchError', { message: '잠금해제되지 않은 캐릭터입니다.' });
      return;
    }
    const userKey = socket.data.userKey;
    let level = 1; let trophies = 0; let skin = null; let hyper = false; let gear = null;
    try {
      const u = await db.findUser(userKey);
      trophies = (u && u.trophies && u.trophies[requestedId]) || 0;
      level = levelOf(u, requestedId);
      skin = equippedSkinOf(u, requestedId);
      hyper = hasHyper(u, requestedId);
      gear = gearBonusOf(u, requestedId);
    } catch (e) {
      console.error('훈련장 캐릭터 조회 실패', userKey, e);
    }
    if (!socket.connected || socket.data.userKey !== userKey) return;
    if (socketToMatch[socket.id] || isQueued(socket.id)) return;
    if (serverPause.on) { socket.emit('findMatchError', { message: serverPause.message }); return; }
    startTrainingMatch(socket, requestedId, userKey, level, trophies, skin, hyper, gear);
  });

  // 훈련장: 체력/탄창/궁극기/하이퍼 차지/가젯 쿨다운을 한 번에 채움
  let lastRefillAt = 0;
  socket.on('trainingRefill', () => {
    const match = matches[socketToMatch[socket.id]];
    if (!match || !match.training || match.over) return;
    const p = match.players[socket.id];
    if (!p || p.isDummy) return;
    const now = Date.now();
    if (now - lastRefillAt < 300) return;
    lastRefillAt = now;
    p.alive = true;
    p.hp = p.maxHp;
    p.ammo = p.maxAmmo;
    p.ammoRegenElapsed = 0;
    p.ultimateCharge = p.ultMaxCharge || 100;
    if (p.hasHyper) p.hyperCharge = 100;
    p.gadgetCooldownLeft = 0;
  });

  // 훈련장: 직접 나가기 (일반 매치와 달리 끝나는 조건이 없으므로 필요)
  socket.on('leaveTraining', () => {
    const matchId = socketToMatch[socket.id];
    const match = matchId && matches[matchId];
    if (!match || !match.training || match.over) return;
    match.over = true;
    io.to(matchId).emit('matchOver', { stats: matchStats(match), reason: 'trainingEnd', winnerTeam: null, teamScore: match.teamScore, coinReward: 0, training: true });
    setTimeout(() => endMatch(matchId), MATCH_CLEANUP_DELAY_MS);
  });

  registerGameplayHandlers(socket); // 이동/공격/충전/가젯/궁극기 입력 처리 (AI 봇도 같은 함수를 써서 사람과 똑같은 규칙으로 행동함)

  // 채팅 메시지 수신 -> 검증 후 같은 매치(같은 방)에만 브로드캐스트
  socket.on('chatMessage', (data) => {
    const matchId = socketToMatch[socket.id];
    const match = matches[matchId];
    if (!match) return; // 매치 중이 아니면 무시
    const p = match.players[socket.id];
    if (!p) return;

    const now = Date.now();
    if (p.lastChatAt && now - p.lastChatAt < CHAT_COOLDOWN_MS) return; // 도배 방지

    let text = data && data.text ? String(data.text) : '';
    text = text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, CHAT_MAX_LENGTH);
    if (!text) return;

    p.lastChatAt = now;

    io.to(matchId).emit('chatMessage', {
      id: socket.id,
      name: p.name,
      color: p.color,
      text,
      ts: now,
    });
  });

  socket.on('disconnect', () => {
    console.log(`플레이어 접속 해제: ${socket.id}`);
    releaseAccount(socket);
    rankedCancelDraftFor(socket.id); // 경쟁전 캐릭터 선택 중이었다면 점수 변화 없이 취소
    duoCancelDraftFor(socket.id); // 2:2 벤/픽 중이었다면 취소하고 나머지에게 알림
    const queuedMode = Object.keys(queues).find((m) => queues[m].some((q) => q.socket.id === socket.id));
    leaveQueue(socket.id);
    if (queuedMode) broadcastQueueStatus(queuedMode); // 남아있는 대기자들에게 줄어든 인원수를 알림
    broadcastOnlineCount();

    const matchId = socketToMatch[socket.id];
    if (!matchId) return;
    const match = matches[matchId];
    if (!match) {
      delete socketToMatch[socket.id];
      return;
    }

    if (match.gameMode === 'showdown') { // 쏘우다운: 나간 사람은 쓰러진 것으로 처리하고 나머지는 계속 진행 (매치를 끝내지 않음)
      delete socketToMatch[socket.id];
      const lv = match.players[socket.id];
      if (!match.over && lv && lv.alive && !lv.showdownDone) {
        lv.left = true; lv.hp = 0; lv.alive = false;
        useArena(match);
        try { onShowdownDeath(match, lv, null); } finally { useArena(null); }
      }
      return;
    }
    if (!match.over) {
      const leaver = match.players[socket.id];
      const winnerTeam = leaver && leaver.team === 'A' ? 'B' : 'A';
      match.over = true;
      io.to(matchId).emit('matchOver', { stats: matchStats(match), reason: 'opponentLeft', winnerTeam, teamScore: match.teamScore, coinReward: match.ai ? 0 : Math.floor((MODES[match.mode].coinReward || 0) / 2), ai: !!match.ai });
      settleMatch(match, winnerTeam, 'opponentLeft', socket.id);
    }
    endMatch(matchId);
  });
});

// 이동/공격/충전/가젯/궁극기 입력 핸들러 등록. 사람의 소켓뿐 아니라 AI 봇의 가짜 소켓에도 똑같이 등록되므로,
// 봇은 사람과 완전히 같은 검증(쿨다운/탄약/기절/카운트다운 등)을 거친다. 이 함수 안에서는 socket.on / socket.id 만 사용한다.
function registerGameplayHandlers(socket) {
  // 이 소켓이 보내는 입력을 처리하는 동안은 그 매치의 맵 크기를 쓰도록 감싼다 (큰 맵 쏘우다운 때문). 이전 값을 저장했다가 복원하므로 봇 처리(게임 루프 안)에서도 안전함
  const sockOn = (ev, fn) => socket.on(ev, (...args) => {
    const m = matches[socketToMatch[socket.id]];
    if (!m || !m.arenaW) return fn(...args);
    const pw = ARENA_WIDTH, ph = ARENA_HEIGHT;
    useArena(m);
    try { return fn(...args); } finally { ARENA_WIDTH = pw; ARENA_HEIGHT = ph; }
  });
  // 게임 종류 투표: 매칭 직후 투표 시간 동안만 유효. 한 사람당 한 표 (다시 누르면 변경)
  sockOn('voteMode', (data) => {
    const match = matches[socketToMatch[socket.id]];
    if (!match || match.over || !match.voteOpen || !match.players[socket.id]) return;
    const mode = data && data.mode;
    if (!GAME_MODES[mode] || !gameModeIdsFor(match).includes(mode)) return;
    match.votes[socket.id] = mode;
    broadcastVoteUpdate(match);
    resolveVoteIfAllVoted(match); // 모두 (모드 + 맵) 투표했으면 바로 결정
  });
  // 맵 투표: 게임 종류 투표와 같은 시간 동안만 유효. 한 사람당 한 표 (다시 누르면 변경)
  sockOn('voteMap', (data) => {
    const match = matches[socketToMatch[socket.id]];
    if (!match || match.over || !match.voteOpen || !match.players[socket.id]) return;
    const mapId = data && data.mapId;
    if (!MAP_LAYOUTS.some((m) => m.id === mapId)) return;
    match.mapVotes[socket.id] = mapId;
    broadcastVoteUpdate(match);
    resolveVoteIfAllVoted(match);
  });
  // 클라이언트가 매 프레임 자신의 위치/각도를 전송
  sockOn('playerUpdate', (data) => {
    const match = matches[socketToMatch[socket.id]];
    if (!match || match.over || Date.now() < match.startsAt) return; // 대결 화면(카운트다운) 중에는 입력 무시
    const p = match.players[socket.id];
    if (!p || !p.alive) return;
    // 마우스가 가리키는 월드 좌표 (마우스 조준일 때만 옴. 조이스틱 조준이면 null). 시스템의 '돌진 후 공격'이 돌진이 끝난 위치에서 마우스 쪽으로 정확히 겨냥하는 데 사용
    p.aimX = Number.isFinite(data.aimX) ? data.aimX : null;
    p.aimY = Number.isFinite(data.aimY) ? data.aimY : null;
    if (p.dashing || p.ejecting || p.knockbackTimeLeft > 0 || (p.stunnedUntil && Date.now() < p.stunnedUntil) || (p.pullLockUntil && Date.now() < p.pullLockUntil)) {
      if (p.dashing && p.comboAimLive && typeof data.angle === 'number') p.angle = data.angle; // 시스템의 공격 돌진 중에도 조준 방향은 따라감 (돌진 직후 그 방향으로 발사)
      p.lastServerControlAt = Date.now(); // 서버가 위치를 제어한 마지막 시각 (아래 '낡은 위치' 거르기에 사용)
      return; // 돌진/기절 중에는 서버가 위치를 제어하므로 클라이언트 입력을 무시
    }
    if (typeof data.x !== 'number' || typeof data.y !== 'number') return;

    // 공격 선딜 중(업할)에는 위치도, 조준 방향도 바꿀 수 없다 (공격 버튼을 누른 순간의 방향으로 고정)
    if (p.windupUntil && Date.now() < p.windupUntil && !p.windupMovable) {
      if (typeof p.windupAngle === 'number') p.angle = p.windupAngle;
      return;
    }

    const newX = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, data.x));
    const newY = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, data.y));
    const prevX = p.x;
    const prevY = p.y;

    // 돌진/넉백/기절이 막 끝난 직후에는, 서버가 위치를 제어하던 동안 클라이언트가 보내 둔 '낡은(뒤쪽) 위치'가
    // 네트워크 지연 때문에 뒤늦게 도착한다. 이걸 그대로 받으면 벽 앞에서 멈춘 캐릭터가 뒤로 튕겨나가 보이므로,
    // 끝난 직후 0.5초 동안은 서버 위치에서 크게 벗어난 좌표는 무시한다 (클라이언트가 최신 위치로 맞추면 곧바로 정상 처리)
    if (p.lastServerControlAt && Date.now() - p.lastServerControlAt < 500 && Math.hypot(newX - prevX, newY - prevY) > 40) {
      if (typeof data.angle === 'number') p.angle = data.angle;
      return;
    }

    // 벽 충돌: 축별로 따로 검사해서 벽에 닿아도 옆으로는 미끄러지듯 이동 가능
    const wallPassing = !!(p.wallPassUntil && Date.now() < p.wallPassUntil); // 하이퍼 은신 중: 벽 통과
    const moveWalls = wallsFor(match, p); // 물을 건널 수 있는 캐릭터는 물이 막지 않음 (클라이언트도 같은 규칙으로 움직임)
    if (wallPassing || !collidesWithWalls(moveWalls, newX, p.y, PLAYER_RADIUS)) {
      p.x = newX;
    }
    if (wallPassing || !collidesWithWalls(moveWalls, p.x, newY, PLAYER_RADIUS)) {
      p.y = newY;
    }

    // 실제로 움직인 방향 기록 (시스템의 공격 돌진이 '현재 이동 중인 방향'을 알기 위해 사용)
    const mvx = p.x - prevX;
    const mvy = p.y - prevY;
    const mvLen = Math.hypot(mvx, mvy);
    if (mvLen > 0.3) {
      p.moveDirX = mvx / mvLen;
      p.moveDirY = mvy / mvLen;
      p.lastMoveAt = Date.now();
    }

    if (typeof data.angle === 'number') p.angle = data.angle;
  });

  // 기본 공격 발사 요청
  sockOn('shoot', (data) => {
    const match = matches[socketToMatch[socket.id]];
    if (!match || match.over || Date.now() < match.startsAt) return; // 대결 화면(카운트다운) 중에는 입력 무시
    const p = match.players[socket.id];
    if (p && p.stationRide) return; // 변태: 역 이동 중에는 조작 불가
    if (!p || !p.alive) return;
    if (p.dashing || p.knockbackTimeLeft > 0 || (p.stunnedUntil && Date.now() < p.stunnedUntil)) return; // 돌진/기절 중에는 공격 불가

    if (holdsBall(match, p)) { kickBall(match, p); return; } // 슈퍼축구: 공을 가지고 있으면 공격 대신 공을 참

    const now = Date.now();
    if (p.basic.type === 'charge') return; // 똥파리는 shoot이 아니라 chargeStart/chargeRelease로 공격함
    if (p.windupUntil && now < p.windupUntil) return; // 공격 선딜 중에는 다시 공격할 수 없음
    if (p.basic.type === 'kickShoe' && p.stabUntil && now < p.stabUntil) return; // 해물파전: 앞 공격의 발차기가 나가기 전
    if (sprayCloudsActive(match, p)) return; // 어준 마스크: 뿌린 스프레이가 사라질 때까지 다시 공격할 수 없음
    // 연사 방지 (최소 발사 간격): 캐릭터에 shotInterval(초)이 있으면 그 값(배추 0.2초), 없으면 공통 FIRE_COOLDOWN_MS.
    // 아주 짧은 간격은 네트워크 지터로 요청이 몰려 들어와도 씹히지 않도록 10ms 여유를 둔다.
    const minShotGapMs = p.basic.shotInterval > 0 ? Math.max(0, p.basic.shotInterval * 1000 - 10) : FIRE_COOLDOWN_MS;
    if (now - p.lastShotAt < minShotGapMs) return;
    if (p.ammo <= 0) return; // 탄창이 비어있으면 발사 불가
    if (p.basic.noOverlap && p.stabUntil && now < p.stabUntil) return; // 수: 연사 중에는 다음 연사 불가

    const ammoBeforeShot = p.ammo;
    p.starFullDashShot = p.starFullDashMult > 1 && ammoBeforeShot >= p.maxAmmo; // 스타파워(꽈리 '풀파워 돌진'): 탄창이 가득 찬 상태에서 쏜 공격인지
    p.starFullAmmoShot = p.starFullLaunchLandDamage > 0 && ammoBeforeShot >= p.maxAmmo; // 스타파워(변기통 '헛스윙'): 탄창이 가득 찬 상태에서 쏜 공격인지
    p.ammo -= 1;
    p.lastShotAt = now;
    markBasicAttack(p, now); // 기어 '파죽지세': 직전 기본공격 후 0.5초 안인지 기록
    if (p.buffyBasicHeal > 0) { // 버피(기본공격, 엑헤): 기본공격을 쓰는 즉시 체력 회복 (최대 체력 초과 불가, 회복 기어 적용)
      const hpBefore = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + p.buffyBasicHeal * (p.gearHealMult || 1));
      const gainedHp = Math.round(p.hp - hpBefore);
      if (gainedHp > 0) {
        effectIdCounter += 1;
        match.effects.push({ id: effectIdCounter, type: 'healPlus', x: p.x, y: p.y, amount: gainedHp, ownerId: p.id, life: 0.8, maxLife: 0.8 });
      }
    }
    if (p.basic.type === 'vent') { startVent(match, p, now); return; } // 지방이: 투사체 없이 열을 내뿜음
    // 기어: 쏘기 직전 탄창이 3개 이상이었으면 발사체 기본공격의 사거리 증가 (속도는 그대로 두고 수명을 늘려서 더 멀리 날아가게 함. 근접/돌진/던지기/충전 공격에는 적용 안 됨)
    const gearRangeMult = p.gearRangeBonus > 0 && ammoBeforeShot >= GEAR_FULL_AMMO ? 1 + p.gearRangeBonus : 1;
    const withGearRange = (spec) => (gearRangeMult > 1 && spec.lifetime ? { ...spec, lifetime: spec.lifetime * gearRangeMult } : spec);

    if (p.basic.type === 'combo') {
      // 시스템: 남은 탄창에 따라 1번(원거리 구슬) -> 2번(던지는 구슬) -> 3번(소용돌이 3개) 순서로 공격.
      // 가젯으로 탄창을 다시 채우면 다시 1번부터 시작한다.
      const phase = Math.max(0, Math.min(p.basic.combo.length - 1, p.maxAmmo - ammoBeforeShot));
      const comboSpec = withGearRange(p.basic.combo[phase]);
      // 공격할 때마다 먼저 '지금 조준한 방향'으로 투사체를 발사하고, 발사한 직후 '이동 중이던 방향'으로 짧게 돌진한다.
      // (최근 0.15초 안에 실제로 움직였을 때만 돌진. 서 있으면 돌진 없이 제자리에서 공격만 함)
      const comboBlocked = p.leaping || p.dashing || p.airborneTimeLeft > 0 || p.knockbackTimeLeft > 0 || (p.stunnedUntil && now < p.stunnedUntil);
      const moveDirX = p.moveDirX;
      const moveDirY = p.moveDirY;
      const shouldDash = !!(p.basic.dash && p.lastMoveAt && now - p.lastMoveAt <= 150 && !comboBlocked && (moveDirX || moveDirY));
      spawnProjectiles(match, p, comboSpec, false); // 1) 투사체 발사 (돌진 전 위치에서)
      if (shouldDash) { // 2) 발사 직후 이동 방향으로 돌진 (피해/기절 없이 이동만 하는 돌진)
        const dashSpec = p.basic.dash;
        p.comboDashId = (p.comboDashId || 0) + 1;
        p.comboAimLive = false;
        p.dashing = true;
        p.dashHarmless = true;
        p.dashSpeed = dashSpec.speed;
        p.dashDirX = moveDirX;
        p.dashDirY = moveDirY;
        p.dashTimeLeft = dashSpec.duration;
        p.dashTotal = dashSpec.duration;
      }
    } else if (p.basic.type === 'melee' && p.basic.delay > 0) {
      // 중간의 양팔 모으기: 버튼을 누르고 delay초 뒤에 발동. 기다리는 동안 이동은 자유롭고, 공격 방향만 누른 순간으로 고정된다.
      // 발동 시점의 내 위치에서 판정하므로, 움직이면 그 자리에서 공격이 나간다. (기절/사망/리스폰 시에는 취소)
      const delayMs = p.basic.delay * 1000;
      p.windupId = (p.windupId || 0) + 1;
      const myWindupId = p.windupId;
      p.windupMovable = true;
      p.windupUntil = now + delayMs;
      if (p.buffyDelayGuardMult < 1) p.buffyDelayGuardUntil = now + delayMs; // 버피(기본공격, 중간): 발동을 기다리는 동안 받는 피해 감소
      p.windupTotal = delayMs;
      p.windupAngle = p.angle; // 클라이언트가 경고 범위를 이 방향으로 그림
      const lockedAngle = p.angle;
      const attackerId = p.id;
      const atkSpec = p.basic;
      const matchId = match.id;
      setTimeout(() => {
        const m = matches[matchId];
        if (!m || m.over) return;
        const s = m.players[attackerId];
        if (!s || !s.alive || s.windupId !== myWindupId) return; // 죽었거나 리스폰/취소된 경우
        s.windupUntil = 0;
        s.windupMovable = false;
        if (s.leaping || (s.stunnedUntil && Date.now() < s.stunnedUntil)) return; // 기다리는 중 기절당하면 공격이 취소됨
        performMeleeAttack(m, s, atkSpec, false, lockedAngle);
      }, delayMs);
    } else if ((p.basic.type === 'melee' || p.basic.type === 'quake') && p.basic.windup > 0) {
      // 업할의 망치 지진: 버튼을 누르면 windup초 동안 이동 불가 상태로 망치를 치켜들고, 시간이 지나면 그때의 조준 방향으로 지진 발동
      // 체력에 비례해서 선딜 단축: 체력 가득 = windup초, 체력이 줄어들수록 짧아짐 (공격 버튼을 누른 순간의 체력 기준, 최소 windupMin초)
      const hpRatio = p.maxHp > 0 ? Math.max(0, Math.min(1, p.hp / p.maxHp)) : 1;
      const fullWindup = p.buffyBasicWindupSec > 0 ? Math.min(p.basic.windup, p.buffyBasicWindupSec) : p.basic.windup; // 버피(기본공격, 업할): 체력 가득일 때 선딜이 짧아짐 (원래보다 길어지지는 않음)
      const windupMs = Math.max((p.basic.windupMin || 0) * 1000, fullWindup * 1000 * hpRatio);
      p.windupId = (p.windupId || 0) + 1;
      const myWindupId = p.windupId;
      p.windupMovable = false;
      p.windupUntil = now + windupMs;
      p.windupTotal = windupMs;
      p.windupAngle = p.angle; // 선딜이 시작된 순간의 조준 방향 - 선딜이 끝날 때까지 고정
      const lockedAngle = p.angle;
      const attackerId = p.id;
      const atkSpec = p.basic;
      const matchId = match.id;
      setTimeout(() => {
        const m = matches[matchId];
        if (!m || m.over) return;
        const s = m.players[attackerId];
        if (!s || !s.alive || s.windupId !== myWindupId) return; // 죽었거나 리스폰/취소된 경우
        s.windupUntil = 0;
        if (s.leaping || (s.stunnedUntil && Date.now() < s.stunnedUntil)) return; // 선딜 중 기절당하면 공격이 취소됨
        s.angle = lockedAngle; // 선딜 중 방향이 바뀌지 않았으므로 같은 값이지만, 만약을 위해 고정된 방향으로 발동
        performMeleeAttack(m, s, atkSpec, false, lockedAngle);
      }, windupMs);
    } else if (p.basic.type === 'melee' || p.basic.type === 'quake') {
      performMeleeAttack(match, p, p.basic, false);
    } else if (p.basic.type === 'burstShot') {
      // 황의 3연사: 발사 순간의 조준 방향으로 bulletCount발을 짧은 간격으로 연달아 발사 (첫 발은 즉시)
      const fireAngle = p.angle;
      const shooterId = p.id;
      const burstSpec = p.basic;
      p.stabUntil = now + (burstSpec.bulletCount - 1) * burstSpec.interval * 1000 + 60; // 연사 중에는 재장전 정지 (모카 찌르기와 같은 처리)
      p.firingUntil = Math.max(p.firingUntil || 0, p.stabUntil); // 스타파워(수): 연사 중 이동속도 증가
      if (p.buffyAllHitHeal > 0 || p.buffyAllHitSpeedMult > 1) { // 버피: 이번 연사의 총알을 모두 맞혔는지 세기 위한 번호
        p.buffyShotSeq = (p.buffyShotSeq || 0) + 1;
        p.buffyShotHits[p.buffyShotSeq] = 0;
        delete p.buffyShotHits[p.buffyShotSeq - 6];
        p.buffyBurstCur = { id: p.buffyShotSeq, total: burstSpec.bulletCount };
      }
      for (let i = 0; i < burstSpec.bulletCount; i++) {
        const fire = () => {
          const m = matches[match.id];
          if (!m || m.over) return;
          const shooter = m.players[shooterId];
          if (!shooter || !shooter.alive || (shooter.stunnedUntil && Date.now() < shooter.stunnedUntil)) return;
          const sweepOff = burstSpec.randomSpreadDegrees ? (Math.random() - 0.5) * burstSpec.randomSpreadDegrees * Math.PI / 180 : 0; // 달걀귀신: 총알마다 조금씩 무작위로 퍼짐
          spawnProjectiles(m, shooter, burstSpec, false, fireAngle + sweepOff, i % 2 === 0 ? -1 : 1);
        };
        if (i === 0) fire();
        else setTimeout(fire, i * burstSpec.interval * 1000);
      }
    } else if (p.basic.type === 'multiStab') {
      // 모카의 양손 찌르기: 발사 순간의 조준 방향으로 짧은 간격으로 stabCount번 연달아 찌른다 (첫 번째는 즉시)
      const stabAngle = p.angle;
      const stabberId = p.id;
      const stabSpec = p.basic;
      p.stabUntil = now + (stabSpec.stabCount - 1) * stabSpec.stabInterval * 1000 + 60; // 마지막 찌르기가 나갈 때까지 (재장전 정지 판정용)
      const comboHits = {}; // 이번 공격에서 대상별로 맞은 횟수
      for (let i = 0; i < stabSpec.stabCount; i++) {
        const stab = () => {
          const m = matches[match.id];
          if (!m || m.over) return;
          const s = m.players[stabberId];
          if (!s || !s.alive || s.leaping) return;
          if (s.stunnedUntil && Date.now() < s.stunnedUntil) return; // 기절당하면 남은 찌르기는 끊김
          // 기어 '파죽지세': 찌르기 한 번 한 번을 각각 별개의 기본공격으로 계산한다.
          // 첫 번째 찌르기는 위 shoot 처리에서 이미 기록됐으므로, 2~4번째 찌르기는 직전 찌르기 후 1초 안에 이어진 공격으로 기록해 25% 추가 피해가 붙게 한다
          if (i > 0) markBasicAttack(s, Date.now());
          s.comboHits = comboHits;
          performMeleeAttack(m, s, stabSpec, false, stabAngle, i);
        };
        if (i === 0) stab();
        else setTimeout(stab, i * stabSpec.stabInterval * 1000);
      }
    } else if (p.basic.type === 'kickShoe') {
      // 해물파전: 0.1초 뒤 신발 발사 -> 그로부터 0.3초 뒤 발차기. 방향은 공격을 누른 순간의 조준 방향
      const kickAngle = p.angle;
      const kickerId = p.id;
      p.stabUntil = now + 400; // 발차기가 나갈 때까지 재장전/재공격 정지
      const later = (ms, act) => setTimeout(() => {
        const m = matches[match.id];
        if (!m || m.over) return;
        const s = m.players[kickerId];
        if (s !== p || !s.alive || s.leaping || s.airborneTimeLeft > 0 || (s.stunnedUntil && Date.now() < s.stunnedUntil)) return; // 쓰러지거나 기절/띄우기를 당하면 취소
        act(m, s);
      }, ms);
      if (p.basic.shoe) later(100, (m, s) => spawnProjectiles(m, s, s.basic.shoe, false, kickAngle));
      later(400, (m, s) => performMeleeAttack(m, s, s.basic, false, kickAngle));
    } else if (p.basic.type === 'dash') {
      // 꽈리의 돌진 박치기: 실제 이동/충돌 판정은 updateMatch의 돌진 처리가 수행
      p.dashing = true;
      p.dashHarmless = false;
      p.dashSpeed = p.basic.speed;
      p.dashDamage = p.basic.damage;
      p.dashStun = 0;
      p.dashCharge = true;
      p.dashDirX = Math.cos(p.angle);
      p.dashDirY = Math.sin(p.angle);
      // 하이퍼 차지 발동 중 돌진 거리 증가 (꽈리): 돌진 시간을 늘리면 속도 곡선 그대로 거리가 같은 비율로 늘어남
      const hyperDashMult = (p.hasHyper && p.hyper && p.hyper.dashDistanceMultiplier && p.hyperUntil && Date.now() < p.hyperUntil ? p.hyper.dashDistanceMultiplier : 1) * (p.starFullDashShot ? p.starFullDashMult : 1); // 하이퍼 차지 + 스타파워(꽈리 '풀파워 돌진'): 돌진 거리 증가 (둘이 겹치면 곱해짐)
      p.dashTimeLeft = p.basic.duration * hyperDashMult;
      p.dashTotal = p.dashTimeLeft; // 돌진 속도 곡선(처음 빠르고 점점 느려짐)을 계산하기 위한 전체 시간
      p.dashHitIds = []; // 이번 돌진에서 이미 맞힌 대상 (관통 돌진이 같은 적을 두 번 때리지 않도록)
      const dashSkinVisual = skinVisual(p, 'dash');
      if (dashSkinVisual === 'sleighDash' || dashSkinVisual === 'sleighDashHyper') {
        // 루돌프 스킨: 돌진하는 동안 산타의 썰매가 뒤에서 따라붙는 연출 (연출만, 성능은 그대로). 하이퍼 차지 발동 중이면 황금 썰매
        effectIdCounter += 1;
        match.effects.push({ id: effectIdCounter, type: 'sleighDash', ownerId: p.id, x: p.x, y: p.y, angle: p.angle, dist: Math.round(p.basic.speed * p.basic.duration * hyperDashMult), hyper: dashSkinVisual === 'sleighDashHyper', life: 1.1, maxLife: 1.1 });
      }
      if (dashSkinVisual === 'carDash') {
        // 자동차 스킨: 타이어 자국/불꽃/먼지를 그리는 돌진 연출 (연출만, 성능은 그대로)
        effectIdCounter += 1;
        match.effects.push({ id: effectIdCounter, type: 'carDash', ownerId: p.id, x: p.x, y: p.y, angle: p.angle, dist: Math.round(p.basic.speed * p.basic.duration * hyperDashMult), life: 0.8, maxLife: 0.8 });
      }
    } else if (p.basic.type === 'terrainDash') {
      // 보들보들 민물고기: 서 있는 곳에 따라 달라지는 공격. 물이나 덤불 속이면 점프, 일반 땅이면 돌진 (둘 다 같은 피해)
      // [밸런스] 은신 후 첫 기본공격이면 이번 공격에 '현재 체력 비례 추가피해'를 실음 (한 번 쓰면 소모)
      const strikePct = p.stealthStrikeReady && p.invisible ? p.stealthStrikePct : 0;
      p.stealthStrikeReady = false;
      p.dashStealthPct = 0;
      p.leapStealthPct = 0;
      const standingInWater = match.walls.some((w) => w.isWater && pointInRect(p.x, p.y, w));
      const standingInBush = isInBush(match.bushes, p.x, p.y);
      if (standingInWater || standingInBush) {
        const maxDist = p.basic.jumpDistance; // 최대 = 돌진 거리
        const minDist = Math.min(maxDist, p.basic.jumpMinDistance || 0);
        const sentDist = data && typeof data.distance === 'number' && Number.isFinite(data.distance) ? data.distance : maxDist; // 클라이언트가 조준한 거리 (서버가 범위를 다시 제한)
        const jumpDist = Math.max(minDist, Math.min(maxDist, sentDist));
        const jumpWalls = wallsFor(match, p); // 착지 지점도 물은 괜찮고 진짜 벽만 피함
        let tx = p.x;
        let ty = p.y;
        for (let d = jumpDist; d >= 0; d -= 10) {
          const cx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, p.x + Math.cos(p.angle) * d));
          const cy = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, p.y + Math.sin(p.angle) * d));
          if (!collidesWithWalls(jumpWalls, cx, cy, PLAYER_RADIUS + 4)) { tx = cx; ty = cy; break; }
        }
        const jumpSec = p.basic.jumpDuration;
        p.leaping = true;
        p.leapTotal = jumpSec;
        p.leapTimeLeft = jumpSec;
        p.leapStartX = p.x;
        p.leapStartY = p.y;
        p.leapTargetX = tx;
        p.leapTargetY = ty;
        p.leapDamage = p.basic.damage;
        p.leapIsUlt = false;
        p.leapChargesUlt = true; // 기본공격이므로 적을 맞히면 궁극기 게이지가 참
        p.leapDirectDamage = 0;
        p.leapDirectRadius = 0;
        p.leapRadius = p.basic.jumpLandRadius * (hyperActiveOf(p) && p.buffyHyperJumpRadiusMult > 1 ? p.buffyHyperJumpRadiusMult : 1); // 버피(하이퍼차지): 발동 중 점프 범위 증가
        p.leapKnockback = 0;
        p.leapStun = 0;
        p.leapEndsAt = Date.now() + jumpSec * 1000 + 50;
        p.stunnedUntil = p.leapEndsAt; // 점프하는 동안 입력 차단 (착지하면 풀림)
        p.leapStealthPct = strikePct;
        if (skinVisual(p, 'leapLand') === 'devilBlast') {
          // 악마 스킨: 점프하는 경로를 따라 악마의 기운이 퍼짐 (연출만)
          effectIdCounter += 1;
          match.effects.push({ id: effectIdCounter, type: 'devilDash', ownerId: p.id, x: p.x, y: p.y, angle: p.angle, dist: Math.round(Math.hypot(tx - p.x, ty - p.y)), life: 0.8, maxLife: 0.8 });
        }
      } else {
        p.dashing = true;
        p.dashHarmless = false;
        p.dashSpeed = p.basic.speed;
        p.dashDamage = p.basic.damage;
        p.dashStun = 0;
        p.dashCharge = true;
        p.dashDirX = Math.cos(p.angle);
        p.dashDirY = Math.sin(p.angle);
        p.dashTimeLeft = p.basic.duration;
        p.dashTotal = p.dashTimeLeft;
        p.dashHitIds = [];
        p.dashStealthPct = strikePct;
        if (skinVisual(p, 'dash') === 'devilDash') {
          // 악마 스킨: 돌진한 길을 따라 악마의 기운이 퍼짐 (연출만)
          effectIdCounter += 1;
          match.effects.push({ id: effectIdCounter, type: 'devilDash', ownerId: p.id, x: p.x, y: p.y, angle: p.angle, dist: Math.round(p.basic.speed * p.basic.duration), life: 0.8, maxLife: 0.8 });
        }
      }
    } else if (p.basic.type === 'lob') {
      // 나이의 실내화 던지기: 조준한 거리(클라이언트가 보낸 distance, 서버가 범위 제한)만큼 포물선으로 던짐
      spawnLob(match, p, p.basic, data && data.distance);
    } else {
      spawnProjectiles(match, p, withGearRange(p.basic), false);
    }
  });

  // 똥파리의 충전 공격: 공격 버튼을 누르는 동안(chargeStart ~ chargeRelease) 충전하고, 떼는 순간 충전 시간에 비례한 피해/크기의 똥을 발사한다.
  // 충전 시간은 클라이언트가 보낸 값이 아니라 서버가 직접 잰다 (연사 방지 쿨다운은 다른 캐릭터와 동일하게 적용).
  function isChargeBlocked(p, now) {
    return !p.alive || p.dashing || p.leaping || p.airborneTimeLeft > 0 || p.knockbackTimeLeft > 0 || (p.stunnedUntil && now < p.stunnedUntil);
  }

  sockOn('chargeStart', () => {
    const match = matches[socketToMatch[socket.id]];
    if (!match || match.over || Date.now() < match.startsAt) return; // 대결 화면(카운트다운) 중에는 입력 무시
    const p = match.players[socket.id];
    if (p && p.alive && holdsBall(match, p)) { kickBall(match, p); return; }
    if (!p || p.basic.type !== 'charge') return;
    if (p.chargeStartAt) return; // 이미 충전 중
    const now = Date.now();
    if (isChargeBlocked(p, now)) return;
    // 발사 후 fireCooldown초 동안은 다음 발사 불가: 쿨다운 중에 눌러도 충전은 쿨다운이 끝난 시점부터 시작됨
    const cdEnd = p.lastShotAt + (p.basic.fireCooldown || 0) * 1000;
    p.chargeStartAt = Math.max(now, cdEnd);
    p.chargeRatio = 0;
  });

  sockOn('chargeRelease', (data) => {
    const match = matches[socketToMatch[socket.id]];
    if (!match || match.over) return;
    const p = match.players[socket.id];
    if (!p || !p.chargeStartAt) return;
    const now = Date.now();
    const spec = p.basic;
    const heldSec = (now - p.chargeStartAt) / 1000;
    p.chargeStartAt = 0;
    p.chargeRatio = 0;
    if (isChargeBlocked(p, now)) return; // 충전 중 기절 등으로 조작 불가가 되면 발사되지 않음
    if (now - p.lastShotAt < (spec.fireCooldown || 0) * 1000) return; // 발사 후 쿨다운 중에는 발사 불가
    if (data && typeof data.angle === 'number' && Number.isFinite(data.angle)) p.angle = data.angle;

    const ratio = Math.max(0, Math.min(1, heldSec / effectiveChargeTime(p, spec.chargeTime || 3, now)));
    const damage = roundTo(spec.minDamage + (spec.maxDamage - spec.minDamage) * ratio, 5);
    p.lastShotAt = now;
    markBasicAttack(p, now); // 기어 '파죽지세'
    spawnProjectiles(match, p, { ...spec, damage }, false);
  });

  // 충전 취소(창 포커스를 잃었을 때 등): 발사하지 않고 충전만 끝냄
  sockOn('chargeCancel', () => {
    const match = matches[socketToMatch[socket.id]];
    if (!match) return;
    const p = match.players[socket.id];
    if (!p) return;
    p.chargeStartAt = 0;
    p.chargeRatio = 0;
  });

  // 가젯 사용 요청 (재사용 대기시간이 끝났을 때만 발동, 탄약/궁극기 게이지는 소모하지 않음)
  sockOn('gadget', (data) => {
    const match = matches[socketToMatch[socket.id]];
    if (!match || match.over || Date.now() < match.startsAt) return; // 대결 화면(카운트다운) 중에는 입력 무시
    const p = match.players[socket.id];
    if (p && p.stationRide) return; // 변태: 역 이동 중에는 조작 불가
    if (holdsBall(match, p)) return; // 슈퍼축구: 공을 가진 동안에는 가젯 사용 불가
    if (!p || !p.alive || p.isCompanion) return; // 당황의 AI 짝꿍은 가젯을 쓸 수 없음 (플레이어만 사용)
    if (p.dashing || p.knockbackTimeLeft > 0 || (p.stunnedUntil && Date.now() < p.stunnedUntil)) return;
    if (!p.gadget || p.gadgetCooldownLeft > 0) return;
    if (p.gadget.ammoCost > 0 && p.ammo < p.gadget.ammoCost) return; // 탄창이 모자라면 가젯 사용 불가 (성스럽다의 저격 사격)

    const gadget = p.gadget;

    if (gadget.type === 'stationRecycle') {
      if (p.ultimateCharge >= 100) return; // 이미 가득 차 있으면 낭비 방지
      const near = nearestOwnStation(match, p, gadget.range);
      if (!near) return;
      match.stations = match.stations.filter((s) => s !== near);
      p.ultimateCharge = Math.min(100, p.ultimateCharge + gadget.chargeAmount);
    } else
    if (gadget.type === 'bodySwap') {
      const mate = p.isCompanion ? null : findCompanion(match, p.id);
      if (!mate) return; // 당과 황이 둘 다 있을 때만 사용 가능
      swapBodies(match, p, mate, (gadget.healAmount || 0) * (p.gearHealMult || 1));
    } else if (gadget.type === 'burst') {
      // 발사 순간의 조준 방향으로 총알을 짧은 간격으로 연달아 발사 (첫 발은 즉시)
      const fireAngle = p.angle;
      const shooterId = p.id;
      for (let i = 0; i < gadget.bulletCount; i++) {
        const fire = () => {
          const m = matches[match.id];
          if (!m || m.over) return;
          const shooter = m.players[shooterId];
          if (!shooter || !shooter.alive) return;
          spawnProjectiles(m, shooter, gadget, false, fireAngle);
        };
        if (i === 0) fire();
        else setTimeout(fire, i * gadget.interval * 1000);
      }
    } else if (gadget.type === 'poopBomb') {
      // 똥파리의 가젯: 조준한 방향으로 폭발하는 똥을 발사 (폭발은 updateMatch 의 총알 처리에서 일어남)
      spawnProjectiles(match, p, gadget, false);
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'poopLaunch', visual: skinVisual(p, 'poopBomb'), x: p.x + Math.cos(p.angle) * (PLAYER_RADIUS + 5), y: p.y + Math.sin(p.angle) * (PLAYER_RADIUS + 5), angle: p.angle, life: 0.3, maxLife: 0.3 }); // 발사 연기 연출
    } else if (gadget.type === 'rocketBlast') {
      // 차차의 가젯: 조준한 방향으로 폭발하는 로켓을 발사 (폭발은 updateMatch 의 총알 처리에서 일어남 - 폭탄 똥과 같은 방식)
      spawnProjectiles(match, p, gadget, false);
    } else if (gadget.type === 'samjang') {
      // 꽈리의 가젯: 조준한 방향으로 쌈장(스킨 장착 시 먹구름)이 되어 duration초 동안 직진. 모카의 점프(leaping)와 같은 '공중' 상태를 써서
      // 모든 피해/총알/범위 효과를 받지 않고 조작은 막힌다. 실제 이동은 updateMatch 의 samjang 처리가 수행 (벽은 통과, 맵 끝은 막힘)
      const dur = gadget.duration || 2;
      p.leaping = true;
      p.samjang = true;
      p.samjangForm = p.skin === 'gwari_rudolph' ? 'sleigh' : p.skin ? 'cloud' : 'sauce'; // 루돌프 스킨은 산타 썰매 / 그 밖의 스킨은 먹구름 / 스킨이 없으면 쌈장 (모양만 바뀌고 성능은 같음)
      p.samjangDirX = Math.cos(p.angle);
      p.samjangDirY = Math.sin(p.angle);
      p.samjangSpeed = gadget.speed || 260;
      p.samjangTimeLeft = dur;
      p.samjangEndsAt = Date.now() + dur * 1000 + 400; // 서버 틱 오차를 감안한 여유
      p.stunnedUntil = p.samjangEndsAt; // 변신하는 동안 입력(이동/공격/스킬)을 막음
    } else if (gadget.type === 'windShot') {
      // 보호막 파괴 바람(현재 사용하는 캐릭터 없음): 조준한 방향으로 발사 (적중 처리는 updateMatch 의 총알-플레이어 판정에서 breakShield 로 처리)
      spawnProjectiles(match, p, gadget, false);
    } else if (gadget.type === 'leap') {
      // 시스템의 점프 강타: 궁극기 점프(모카)와 같은 '공중' 상태로 조준한 거리만큼 점프. 착지 처리는 updateMatch 의 도약 처리가 수행
      const maxDist = gadget.distance;
      const minDist = Math.min(maxDist, gadget.minDistance || 0);
      const sent = data && typeof data.distance === 'number' && Number.isFinite(data.distance) ? data.distance : maxDist;
      const leapDist = Math.max(minDist, Math.min(maxDist, sent));
      let tx = p.x;
      let ty = p.y;
      for (let d = leapDist; d >= 0; d -= 10) {
        const cx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, p.x + Math.cos(p.angle) * d));
        const cy = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, p.y + Math.sin(p.angle) * d));
        if (!collidesWithWalls(match.walls, cx, cy, PLAYER_RADIUS + 4)) { tx = cx; ty = cy; break; }
      }
      const leapDuration = Math.max(0.3, (gadget.duration || 0.4) * (leapDist / maxDist));
      p.leaping = true;
      p.leapTotal = leapDuration;
      p.leapTimeLeft = p.leapTotal;
      p.leapStartX = p.x;
      p.leapStartY = p.y;
      p.leapTargetX = tx;
      p.leapTargetY = ty;
      p.leapDamage = gadget.damage;
      p.leapIsUlt = false;
      p.leapDirectDamage = gadget.directDamage || 0;
      p.leapDirectRadius = gadget.directRadius || 0;
      p.leapRadius = gadget.landRadius || 90;
      p.leapKnockback = gadget.knockback || 0;
      p.leapStun = 0;
      p.leapEndsAt = Date.now() + leapDuration * 1000 + 400;
      p.stunnedUntil = p.leapEndsAt;
    } else if (gadget.type === 'heal') {
      // 진우Park의 소다 마시기: 체력을 즉시 healAmount만큼 회복 (최대 체력 초과 불가)
      p.hp = Math.min(p.maxHp, p.hp + (gadget.healAmount || 0) * (p.gearHealMult || 1)); // 회복 기어: 회복량 증가
    } else if (gadget.type === 'reloadAmmo') {
      p.ammo = p.maxAmmo;
      p.ammoRegenElapsed = 0;
    } else if (gadget.type === 'shield') {
      // 슈의 가젯: shieldHp만큼 피해를 막는 보호막 (재사용 시 남은 양이 아니라 새로 shieldHp로 채워짐)
      p.shieldHp = gadget.shieldHp || 1000;
      p.shieldMax = p.shieldHp;
    } else if (gadget.type === 'shieldPush' || gadget.type === 'shockwave') {
      // 엑헤의 가젯(shieldPush): 보호막을 두르고(재사용 시 새로 shieldHp로 채워짐), 주변의 적을 시전자에게서 멀어지는 방향으로 밀쳐냄. 피해/기절은 없음
      // 미지의 돌의 가젯(shockwave): 보호막 없이 밀쳐내기만 함
      if (gadget.type === 'shieldPush') {
        p.shieldHp = gadget.shieldHp || 2000;
        p.shieldMax = p.shieldHp;
      }
      const now = Date.now();
      let pushedCount = 0; // 실제로 밀려난 적의 수 (엑헤 가젯 버피 조건)
      for (const pid in match.players) {
        if (pid === p.id) continue;
        const target = match.players[pid];
        if (!target.alive || target.leaping || target.airborneTimeLeft > 0) continue; // 점프/공중 상태인 대상은 영향 없음
        if (!FRIENDLY_FIRE && target.team === p.team) continue; // 아군은 밀치지 않음
        if (target.invincibleUntil && now < target.invincibleUntil) continue; // 무적이면 밀리지 않음
        const dx = target.x - p.x, dy = target.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist >= PLAYER_RADIUS + gadget.pushRadius) continue;
        const nx = dist > 0.001 ? dx / dist : Math.cos(p.angle);
        const ny = dist > 0.001 ? dy / dist : Math.sin(p.angle);
        target.knockbackDirX = nx;
        target.knockbackDirY = ny;
        target.knockbackDistance = gadget.pushDistance;
        target.knockbackTimeLeft = KNOCKBACK_DURATION;
        target.knockbackTotalTime = KNOCKBACK_DURATION;
        pushedCount += 1;
        if (p.buffyPushSlowMult > 0) { // 버피(가젯, 미지의 돌): 밀친 적 감속 (더 강한 감속은 유지)
          target.slowMult = Math.min(p.buffyPushSlowMult, (target.slowUntil && now < target.slowUntil && target.slowMult) || 1);
          target.slowUntil = Math.max(target.slowUntil || 0, now + p.buffyPushSlowSec * 1000);
        }
        if (gadget.type === 'shockwave' && gadget.damage > 0) { // 구지의 가젯: 밀쳐내면서 피해도 줌 (궁극기 게이지는 충전하지 않음)
          applyDamage(match, target, gadget.damage, p.id, { chargeShooter: false });
          if (match.over) return;
        }
      }
      if (pushedCount > 0 && p.buffyPushSpeedMult > 1) p.buffyPushSpeedUntil = now + (p.buffyPushSpeedSec || 0.5) * 1000; // 버피(가젯, 엑헤): 적을 1명 이상 밀쳐냈으면 잠깐 이동속도 증가
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: gadget.type === 'shockwave' ? 'shockwave' : 'shieldPush', visual: skinVisual(p, 'shockwave'), ownerId: p.id, x: p.x, y: p.y, radius: gadget.pushRadius, life: 0.5, maxLife: 0.5 }); // 퍼져나가는 파동 연출
    } else if (gadget.type === 'spinStun') {
      // 해물파전의 가젯 '회전 발차기': 주변 사방으로 발을 휘둘러 범위 안의 적을 stunDuration초 동안 기절시킴 (피해 없음)
      const spinNow = Date.now();
      const spinRadius = gadget.stunRadius || 110;
      for (const pid in match.players) {
        if (pid === p.id) continue;
        const target = match.players[pid];
        if (!target.alive || target.leaping || target.airborneTimeLeft > 0) continue; // 점프/공중 상태인 대상은 영향 없음
        if (!FRIENDLY_FIRE && target.team === p.team) continue; // 아군은 기절시키지 않음
        if (target.invincibleUntil && spinNow < target.invincibleUntil) continue; // 무적이면 기절하지 않음
        if (Math.hypot(target.x - p.x, target.y - p.y) >= PLAYER_RADIUS + spinRadius) continue;
        target.stunnedUntil = Math.max(target.stunnedUntil || 0, spinNow + (gadget.stunDuration || 0.5) * 1000);
      }
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'spinKick', visual: skinVisual(p, 'spinKick'), ownerId: p.id, x: p.x, y: p.y, radius: spinRadius, life: 0.5, maxLife: 0.5 }); // 사방으로 휘두르는 발 연출
    } else if (gadget.type === 'allHeal') {
      // 고민의 응급 처방: 자신을 포함한 살아있는 모든 아군 회복 (탄창 소모는 아래 공통 처리)
      for (const pid in match.players) {
        const ally = match.players[pid];
        if (!ally.alive || ally.team !== p.team) continue;
        healAlly(match, ally, gadget.allyHeal, p.id);
        effectIdCounter += 1;
        match.effects.push({ id: effectIdCounter, type: 'healAura', visual: skinVisual(p, 'healAura'), x: ally.x, y: ally.y, ownerId: p.id, life: 0.6, maxLife: 0.6 });
      }
    } else if (gadget.type === 'maximBlast') {
      castMaximBlast(match, p, gadget);
    } else if (gadget.type === 'reflect') {
      // 나이의 가젯: duration초 동안 반사 방어막 (재사용 시 새로 duration초로 갱신). 실제 반사는 updateMatch 의 총알-플레이어 충돌 판정에서 일어남
      p.reflectUntil = Date.now() + (gadget.duration || 2) * 1000;
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'reflectOn', x: p.x, y: p.y, ownerId: p.id, life: 0.4, maxLife: 0.4 });
    } else if (gadget.type === 'invincible') {
      // 슈의 가젯: duration초 동안 무적 (재사용 시 남은 시간이 아니라 새로 duration초로 갱신)
      p.invincibleUntil = Date.now() + (gadget.duration || 1.5) * 1000;
    } else if (gadget.type === 'speedBoost') {
      // 원효대사의 가젯: duration초 동안 이동속도 증가 (재사용 시 새로 duration초로 갱신)
      p.speedBoostUntil = Date.now() + (gadget.duration || 2) * 1000;
      p.speedBoostMultiplier = gadget.speedMultiplier || 1.3;
    } else if (gadget.type === 'guardBoost') {
      // 중간의 가젯: duration초 동안 이동속도 증가 + 받는 피해 감소 (재사용 시 새로 duration초로 갱신)
      const guardMs = (gadget.duration || 5) * 1000;
      p.speedBoostUntil = Date.now() + guardMs;
      p.speedBoostMultiplier = gadget.speedMultiplier || 1.05;
      p.gadgetGuardUntil = Date.now() + guardMs;
      p.gadgetGuardMult = gadget.damageTakenMultiplier || 0.9;
    } else if (gadget.type === 'teamSpeedBoost') {
      // 진정의 뿔피리 불기: 자신을 포함한 살아있는 모든 아군이 duration초 동안 이동속도 증가 (이미 더 큰 속도 증가가 걸려 있으면 그 배율은 유지하고 시간만 늘림)
      const nowMs = Date.now();
      const boostMult = gadget.speedMultiplier || 1.25;
      const boostUntil = nowMs + (gadget.duration || 4) * 1000;
      for (const pid in match.players) {
        const ally = match.players[pid];
        if (!ally.alive || ally.team !== p.team) continue;
        const active = ally.speedBoostUntil && nowMs < ally.speedBoostUntil;
        ally.speedBoostMultiplier = Math.max(boostMult, active ? (ally.speedBoostMultiplier || 1) : 1);
        ally.speedBoostUntil = Math.max(boostUntil, active ? ally.speedBoostUntil : 0);
        if (p.buffyGadgetTeamRegenAmount > 0) { // 버피(가젯, 진정): 자신을 포함한 모든 아군이 일정 시간 동안 주기마다 체력 회복 (다시 쓰면 새로 시작)
          const regenStepMs = Math.max(100, (p.buffyGadgetTeamRegenInterval || 0.5) * 1000);
          ally.teamRegenAmount = p.buffyGadgetTeamRegenAmount;
          ally.teamRegenInterval = p.buffyGadgetTeamRegenInterval || 0.5;
          ally.teamRegenUntil = nowMs + (p.buffyGadgetTeamRegenSec || 5) * 1000;
          ally.teamRegenNext = nowMs + regenStepMs;
        }
      }
    } else if (gadget.type === 'rageBoost') {
      // 보들보들 민물고기의 가젯: duration초 동안 이동속도 + 재장전 속도 증가, 몸 주변에 붉은 기운 (재사용 시 새로 duration초로 갱신)
      const rageMs = (gadget.duration || 4) * 1000;
      const rageNow = Date.now();
      p.speedBoostUntil = rageNow + rageMs;
      p.speedBoostMultiplier = gadget.speedMultiplier || 1.2;
      p.reloadBoostUntil = rageNow + rageMs;
      p.reloadBoostMultiplier = gadget.reloadMultiplier || 1.25;
      p.rageUntil = rageNow + rageMs;
      if (p.buffyGadgetTeamSpeed) { // 버피(가젯): 살아있는 모든 아군도 같은 시간 동안 이동속도 증가 (이미 더 큰 증가가 걸려 있으면 그 배율은 유지하고 시간만 늘림)
        for (const pid in match.players) {
          const ally = match.players[pid];
          if (ally === p || !ally.alive || ally.team !== p.team) continue;
          const active = ally.speedBoostUntil && rageNow < ally.speedBoostUntil;
          ally.speedBoostMultiplier = Math.max(gadget.speedMultiplier || 1.2, active ? (ally.speedBoostMultiplier || 1) : 1);
          ally.speedBoostUntil = Math.max(rageNow + rageMs, active ? ally.speedBoostUntil : 0);
        }
      }
    } else if (gadget.type === 'reloadBoost') {
      // 꽈리의 가젯: duration초 동안 재장전 속도 증가 (재사용 시 새로 duration초로 갱신)
      p.reloadBoostUntil = Date.now() + (gadget.duration || 3) * 1000;
      p.reloadBoostMultiplier = gadget.speedMultiplier || 1.25;
    } else if (gadget.type === 'launchDash') {
      // 마정원의 가젯: 바라보는(조준) 방향으로 기본공격 사거리만큼 돌진. 실제 이동/벽 충돌/적 충돌 판정은 변기통의 돌진 궁극기와 같은
      // updateMatch 의 돌진 처리가 수행하고, dashLaunch 가 있으면 부딪힌 적에게 충돌 피해를 준 뒤 하늘로 띄운다 (착지 피해는 airborne 처리가 줌)
      p.dashing = true;
      p.dashHarmless = false;
      p.dashCharge = false;
      p.dashSpeed = gadget.speed || MAJEONGWON_DASH_SPEED;
      p.dashDamage = gadget.damage || 0;
      p.dashStun = 0;
      p.dashLaunch = { launchDuration: gadget.launchDuration || 1, landDamage: gadget.landDamage || 0, hitUltCharge: gadget.hitUltCharge || 0, charged: false };
      p.dashDirX = Math.cos(p.angle);
      p.dashDirY = Math.sin(p.angle);
      p.dashTimeLeft = gadget.duration || 0.125;
      p.dashTotal = p.dashTimeLeft;
      p.dashHitIds = [];
      p.dashReturn = null;
      p.dashReturning = false;
      p.dashReturnTarget = null;
    } else if (gadget.type === 'sprint') {
      // 변기통의 가젯: 바라보는(조준) 방향으로 짧게 돌진. 실제 이동/벽 충돌은 updateMatch의 돌진 처리가 수행하고,
      // dashHarmless라서 적에게 피해/기절을 주지 않고 적을 그대로 통과한다
      p.dashing = true;
      p.dashHarmless = true;
      p.dashSpeed = gadget.speed || 1000;
      p.dashDirX = Math.cos(p.angle);
      p.dashDirY = Math.sin(p.angle);
      p.dashTimeLeft = gadget.duration || 0.16;
      p.dashTotal = p.dashTimeLeft; // 돌진 속도 곡선(처음 빠르고 점점 느려짐)을 계산하기 위한 전체 시간
      p.dashHitIds = []; // 이번 돌진에서 이미 맞힌 대상 (관통 돌진이 같은 적을 두 번 때리지 않도록)
    } else if (gadget.type === 'stealth') {
      // 짭새의 가젯: duration초 동안 은신 (적에게 보이지 않음. 다시 쓰면 새로 duration초)
      startStealth(match, p, gadget.duration || 2);
    } else if (gadget.type === 'totemTeleport') {
      // 달걀귀신의 가젯: 내 토템의 위치로 즉시 순간이동. 토템이 없으면 사용되지 않음 (쿨타임도 돌지 않음)
      const myTotem = match.turrets.find((t) => t.isTotem && t.ownerId === p.id && t.hp > 0);
      if (!myTotem) return;
      const fromX = p.x, fromY = p.y;
      p.x = myTotem.x;
      p.y = myTotem.y;
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'teleport', x: fromX, y: fromY, toX: p.x, toY: p.y, life: 0.4, maxLife: 0.4 });
      const ttNow = Date.now();
      p.pullLockUntil = Math.max(p.pullLockUntil || 0, ttNow + 150);
      p.lastServerControlAt = ttNow;
      socket.emit('forcePosition', { x: p.x, y: p.y });
    } else if (gadget.type === 'teleport') {
      // 근수니의 가젯: 조준한 방향으로 즉시 순간이동. 벽은 넘어가지만 벽 안에는 도착하지 않음 (도착 지점이 벽이면 경로를 따라 되돌아와 가장 먼 빈 자리에 도착)
      const dirX = Math.cos(p.angle);
      const dirY = Math.sin(p.angle);
      const fromX = p.x, fromY = p.y;
      let destX = p.x, destY = p.y;
      for (let d = gadget.distance; d >= 0; d -= 10) {
        const tx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, fromX + dirX * d));
        const ty = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, fromY + dirY * d));
        if (!collidesWithWalls(match.walls, tx, ty, PLAYER_RADIUS)) { destX = tx; destY = ty; break; }
      }
      p.x = destX;
      p.y = destY;
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'teleport', visual: skinVisual(p, 'teleport'), x: fromX, y: fromY, toX: destX, toY: destY, life: 0.4, maxLife: 0.4 });
      // 이동은 클라이언트가 자기 위치를 직접 보내는 방식이라, 서버가 위치만 바꾸면 옛 위치로 되돌아간다 -> 블랙홀과 같은 방법으로 잠깐 서버가 위치를 제어하고 새 위치를 알려줌
      const tpNow = Date.now();
      p.pullLockUntil = Math.max(p.pullLockUntil || 0, tpNow + 150);
      p.lastServerControlAt = tpNow;
      socket.emit('forcePosition', { x: p.x, y: p.y }); // AI 봇의 가짜 소켓에서는 아무 일도 안 일어남 (봇 위치는 서버가 직접 다룸)
      if (p.buffyTeleportStealthSec > 0) startStealth(match, p, p.buffyTeleportStealthSec); // 버피(가젯, 근수니): 순간이동 후 은신
    } else if (gadget.type === 'healCharge') {
      // 배추의 가젯: 이후 기본공격 charges번 동안, 공격할 때마다 원 안의 아군(자신 제외)을 healAmount씩 회복 (재사용 시 횟수가 charges 로 다시 채워짐). 실제 회복은 performMeleeAttack 가 처리
      p.healCharges = gadget.charges || 10;
      p.healChargeAmount = gadget.healAmount || 200;
      if (p.buffyGadgetSelfHeal > 0) buffyHealSelf(match, p, p.buffyGadgetSelfHeal); // 버피(가젯, 배추): 가젯을 쓰는 즉시 자신의 체력 회복 (최대 체력 초과 불가, 회복 기어 적용)
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'healAura', x: p.x, y: p.y, ownerId: p.id, life: 0.6, maxLife: 0.6 });
    } else if (gadget.type === 'grapple') {
      // 모카의 밧줄 돌진: 조준한 방향으로 밧줄을 쏴서, 벽에 맞으면 그 벽 앞까지 / 적에게 맞으면 그 적 앞까지 즉시 돌진.
      // 실제 이동/벽 충돌은 변기통의 질주와 같은 돌진 처리(updateMatch)가 맡고, 피해/기절 없이 적을 통과하는 이동용(dashHarmless)이다.
      // 빗나가도 쿨다운은 소모된다. 적/벽에 이미 맞닿아 있어서 갈 곳이 없을 때만 쿨다운 없이 취소한다.
      const ropeRange = (gadget.speed || 1500) * (gadget.lifetime || 0.3);
      const cast = grappleCast(match, p, p.angle, ropeRange);
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'rope', visual: skinVisual(p, gadget.ropeVisual || 'grapple'), ownerId: p.id, fromX: p.x, fromY: p.y, toX: cast.tipX, toY: cast.tipY, hit: cast.kind !== 'miss', life: 0.3, maxLife: 0.3 });
      if (cast.kind !== 'miss' && cast.dashDist < 10) return; // 빗나간 경우는 아래로 내려가 쿨다운을 쓰고, 이미 맞닿아 있는 경우만 취소
      if (cast.kind !== 'miss') {
        p.dashing = true;
        p.dashHarmless = true;
        p.dashSpeed = gadget.dashSpeed || 1500;
        p.dashDirX = Math.cos(p.angle);
        p.dashDirY = Math.sin(p.angle);
        p.dashTimeLeft = cast.dashDist / p.dashSpeed;
        p.dashTotal = p.dashTimeLeft;
        p.dashHitIds = [];
      }
    } else if (gadget.type === 'ultCharge') {
      // 모카의 가젯: duration초에 걸쳐 궁극기 게이지를 amount%만큼 천천히 채움 (재사용 시 새로 갱신, 실제 충전은 updateMatch가 수행)
      p.ultGadgetLeft = gadget.duration || 4;
      p.ultGadgetRate = (gadget.amount || 50) / (gadget.duration || 4);
    } else if (gadget.type === 'powerCharge') {
      // 보배의 가젯: chargeTime초 동안 이동/공격 불가(기절과 같은 방식으로 막음) -> 이후 boostDuration초 동안 공격력 증가
      const now = Date.now();
      const baseChargeSec = gadget.chargeTime || 2;
      const chargeMs = (p.buffyGadgetChargeSec > 0 ? Math.min(baseChargeSec, p.buffyGadgetChargeSec) : baseChargeSec) * 1000; // 버피(가젯, 보배): 무방비 시간이 짧아짐 (원래보다 길어지지는 않음)
      p.stunnedUntil = Math.max(p.stunnedUntil || 0, now + chargeMs);
      p.chargingUntil = now + chargeMs;
      p.damageBoostFrom = now + chargeMs;
      p.damageBoostUntil = now + chargeMs + (gadget.boostDuration || 5) * 1000;
      p.damageBoostMultiplier = gadget.damageMultiplier || 1.5;
    }

    if (gadget.ammoCost > 0) p.ammo = Math.max(0, p.ammo - gadget.ammoCost); // 가젯 사용 비용: 탄창 소모 (재장전은 기존 규칙대로 진행)
    const baseGadgetCd = gadget.cooldownSec > 0 ? gadget.cooldownSec : GADGET_COOLDOWN_SEC; // 캐릭터별 가젯 쿨타임(마정원 7초). 없으면 기본값
    const gadgetCd = p.gearGadgetCooldown > 0 ? Math.min(baseGadgetCd, p.gearGadgetCooldown) : baseGadgetCd; // 기어 '빠른 가젯'
    p.gadgetCooldownLeft = gadgetCd;
    p.gadgetCooldownTotal = gadgetCd;
    if (p.buffyGadgetSpeedMult > 1 && gadget.type !== 'samjang') p.buffyGadgetSpeedUntil = Date.now() + (p.buffyGadgetSpeedSec || 3) * 1000; // 버피(가젯, 진우Park): 가젯을 쓰면 바로 이동속도 증가 (쌈장 변신은 끝난 뒤 적용되므로 제외)
    if (p.buffyGadgetReloadSec > 0) { // 버피(가젯): 잠깐 재장전 속도 증가 (이미 더 강한 가속이 진행 중이면 그대로 둠)
      const nowG = Date.now();
      const active = p.reloadBoostUntil && nowG < p.reloadBoostUntil;
      p.reloadBoostMultiplier = active ? Math.max(p.reloadBoostMultiplier || 1, p.buffyGadgetReloadMult) : p.buffyGadgetReloadMult;
      p.reloadBoostUntil = Math.max(active ? p.reloadBoostUntil : 0, nowG + p.buffyGadgetReloadSec * 1000);
    }
    if (p.buffyGadgetShieldSec > 0 && !p.buffyShieldOnKnock) p.buffyShieldUntil = Date.now() + p.buffyGadgetShieldSec * 1000; // 버피(가젯): 임시 보호막 (받는 피해 감소). 밀친 뒤 방식(여똥이)은 적을 밀쳤을 때 생김
  });

  // 하이퍼 차지 발동 요청 (하이퍼 차지를 획득했고 게이지가 100%일 때만 발동. 이미 발동 중이면 무시)
  sockOn('hyper', () => {
    const match = matches[socketToMatch[socket.id]];
    if (!match || match.over || Date.now() < match.startsAt) return; // 대결 화면(카운트다운) 중에는 입력 무시
    const p = match.players[socket.id];
    if (p && p.stationRide) return; // 변태: 역 이동 중에는 조작 불가
    if (!p || !p.alive || !p.hasHyper || !p.hyper || isMasked(p)) return;
    if (p.hyperCharge < 100) return;
    const now = Date.now();
    if (p.hyperUntil && now < p.hyperUntil) return;
    const hyperTotalSec = p.hyper.duration + (p.gearHyperDurationBonus || 0); // 기어 '하이퍼 연장': 지속시간 증가
    p.hyperUntil = now + hyperTotalSec * 1000;
    p.hyperLeft = hyperTotalSec;
    p.hyperDurationTotal = hyperTotalSec;
    p.hyperCharge = 0;
    if (p.buffyHyperWallPass) p.wallPassUntil = Math.max(p.wallPassUntil || 0, p.hyperUntil); // 버피(하이퍼차지, 중간): 발동 중 벽 통과 (끝날 때 벽 안이면 서버가 밖으로 옮겨줌)
    effectIdCounter += 1;
    // 발동 순간 보랏빛 폭발 연출. 꽈리 루돌프 스킨은 황금 빛기둥/썰매/선물 폭죽/"메리 크리스마스!" 글자가 나오는 전용 연출(더 길게 1.6초)
    const hyperFxSkin = (p.skin === 'gwari_rudolph' || p.skin === 'mocha_santa' || p.skin === 'jungan_snowman' || p.skin === 'geunsuni_astronomer' || p.skin === 'danghwang_brothers') ? p.skin : null;
    match.effects.push({ id: effectIdCounter, type: 'hyperActivate', ownerId: p.id, x: p.x, y: p.y, radius: PLAYER_RADIUS * 3.2, skin: hyperFxSkin, life: hyperFxSkin ? 1.6 : 0.7, maxLife: hyperFxSkin ? 1.6 : 0.7 });
  });

  // 궁극기 발사 요청 (게이지가 100%일 때만 발동)
  sockOn('ultimate', (data) => {
    const match = matches[socketToMatch[socket.id]];
    if (!match || match.over || Date.now() < match.startsAt) return; // 대결 화면(카운트다운) 중에는 입력 무시
    const p = match.players[socket.id];
    if (p && p.stationRide) return; // 변태: 역 이동 중에는 조작 불가
    if (holdsBall(match, p)) return; // 슈퍼축구: 공을 가진 동안에는 궁극기 사용 불가
    if (!p || !p.alive || p.isCompanion) return; // 당황의 AI 짝꿍은 궁극기를 쓸 수 없음 (플레이어만 사용)
    if (p.dashing || p.knockbackTimeLeft > 0 || (p.stunnedUntil && Date.now() < p.stunnedUntil)) return; // 이미 돌진 중이거나 기절 상태면 재발동 불가
    if (p.ultimateCharge < 100) return;

    const ult = p.ultimate;

    const allOptions = hyperActiveOf(p) && p.hyper.ultimateAllOptions ? getLeveledCharacter(p.characterId, p.level).ultimate.options : null;
    if (allOptions) {
      fireAllUltimates(match, p, allOptions); // 차차 하이퍼: 궁극기 4종 동시 발사
    } else if (ult.type === 'summonPartner') {
      if (p.isCompanion || findCompanion(match, p.id)) return; // 이미 짝꿍이 있으면 사용 불가 (게이지 유지)
      spawnCompanion(match, p);
      p.ultimateCharge = 0;
      return;
    }

    if (ult.type === 'ropeSmash') {
      if (!startRopeSmash(match, p, ult)) return; // 돌진 중이라 못 쓰는 경우만 횟수 유지 (빗나가면 소모)
      p.ultUses -= 1;
      if (p.ultUses > 0) return;
      p.ultUses = ult.uses;
    } else if (ult.type === 'station') {
      if (data && data.ride) {
        if (!startStationRide(match, p, ult)) return; // 100px 안에 역이 없으면 사용 안 됨 (횟수 유지)
      } else {
        placeStation(match, p, ult, data && data.distance);
      }
      p.ultUses -= 1;
      if (p.ultUses > 0) return; // 남은 횟수가 있으면 게이지 유지
      p.ultUses = ult.uses;
    } else if (ult.type === 'lightning') {
      // 자신 주변에 고정된 간격으로 원형 배치된 위치에 번개를 여러 발 떨어뜨림 (조준 불필요)
      const angleOffset = Math.random() * Math.PI * 2; // 매번 같은 모양이 반복되지 않도록 전체 패턴만 회전
      // 하이퍼 차지 발동 중이면 번개가 더 많이 떨어짐 (지기). 번개가 촘촘해져서 겹치므로, 한 대상은 이번 궁극기에서 한 번만 맞음
      const hyperStrikes = p.hasHyper && p.hyper && p.hyper.ultimateStrikeCount && p.hyperUntil && Date.now() < p.hyperUntil ? p.hyper.ultimateStrikeCount : 0;
      const strikeCount = hyperStrikes || ult.strikeCount;
      const hyperOnNow = p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil;
      const strikeRadius = ult.strikeRadius * (hyperOnNow && p.buffyHyperUltRadiusMult ? p.buffyHyperUltRadiusMult : 1); // 버피(하이퍼차지): 발동 중 번개 범위 증가
      const struckIds = new Set();
      for (let i = 0; i < strikeCount; i++) {
        const angle = angleOffset + (Math.PI * 2 * i) / strikeCount;
        const dist = ult.areaRadius;
        const sx = Math.max(0, Math.min(ARENA_WIDTH, p.x + Math.cos(angle) * dist));
        const sy = Math.max(0, Math.min(ARENA_HEIGHT, p.y + Math.sin(angle) * dist));

        effectIdCounter += 1;
        const strikeVisual = skinVisual(p, 'lightning'); // 스킨이 있으면 번개 대신 다른 모양(치킨)이 떨어짐 (판정/피해는 그대로)
        const strikeLife = strikeVisual === 'lightning' ? EFFECT_LIFETIME : 0.55; // 떨어지는 모습이 보이도록 스킨 이펙트는 조금 더 오래 남김 (피해는 즉시 적용)
        match.effects.push({ id: effectIdCounter, type: 'lightning', visual: strikeVisual, x: sx, y: sy, radius: strikeRadius, life: strikeLife, maxLife: strikeLife });

        for (const pid in match.players) {
          if (pid === socket.id) continue; // 자기 자신은 맞지 않음
          const target = match.players[pid];
          if (!target.alive) continue;
          if (!FRIENDLY_FIRE && target.team === p.team) continue; // 아군은 맞지 않음
          if (struckIds.has(pid)) continue; // 이미 이번 궁극기의 번개에 맞은 대상

          const ddx = target.x - sx;
          const ddy = target.y - sy;
          if (Math.sqrt(ddx * ddx + ddy * ddy) < PLAYER_RADIUS + strikeRadius) {
            struckIds.add(pid);
            applyDamage(match, target, ult.damage, socket.id, { chargeShooter: false });
            if (match.over) break;
          }
        }
        if (match.over) break;
      }
    } else if (ult.type === 'stealth') {
      // 조준 불필요: 즉시 일정 시간 동안 적에게 보이지 않는 은신 상태가 됨
      const stealthSec = (ult.duration || 5) + (hyperActiveOf(p) && p.hyper.ultimateStealthBonusSec ? p.hyper.ultimateStealthBonusSec : 0); // 하이퍼 차지(보들보들 민물고기): 발동 중 궁극기 은신 지속시간 증가
      startStealth(match, p, stealthSec);
      if (ult.stealthStrikeHpPercent > 0) { p.stealthStrikePct = ult.stealthStrikeHpPercent; p.stealthStrikeReady = true; } // 보들보들 민물고기: 은신 후 첫 기본공격에 현재 체력 비례 추가피해
      // 버피(하이퍼차지): 하이퍼 차지 발동 중에 은신하면, 은신하는 동안 이동속도 추가 증가
      if (p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil && p.buffyHyperUltSpeedMult > 1) p.buffyUltSpeedUntil = Date.now() + stealthSec * 1000;
      // 하이퍼 차지 발동 중이면 은신하는 동안 벽 통과 (원효대사)
      if (p.hasHyper && p.hyper && p.hyper.ultimateWallPass && p.hyperUntil && Date.now() < p.hyperUntil) {
        p.wallPassUntil = Date.now() + stealthSec * 1000;
      }
    } else if (ult.type === 'overdrive') {
      // 지방이: 조준 불필요, 즉시 일정 시간 동안 받는 피해가 줄고 가속이 빨라지며 달리는 동안 속도가 높게 유지됨
      p.overdriveUntil = Date.now() + (ult.duration || 5) * 1000;
      p.overdriveTakenMult = ult.damageTakenMultiplier || 1;
      p.rollRatio = Math.max(p.rollRatio, ult.startRollRatio || 0);
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'ventBurst', ownerId: p.id, x: p.x, y: p.y, big: true, life: 0.7, maxLife: 0.7 });
    } else if (ult.type === 'dash') {
      // 변기통의 돌진: 바라보는 방향으로 매우 빠르게 이동하며, 이후 updateMatch 틱에서
      // 실제 이동/벽 충돌/적 관통(대미지+기절) 판정을 수행한다
      p.dashing = true;
      p.dashHarmless = false;
      p.dashSpeed = ult.speed || 0;
      p.dashDamage = ult.damage;
      p.dashStun = ult.stunDuration || 0;
      p.dashCharge = false;
      p.dashDirX = Math.cos(p.angle);
      p.dashDirY = Math.sin(p.angle);
      p.dashTimeLeft = ult.duration || 0.4;
      p.dashTotal = p.dashTimeLeft; // 돌진 속도 곡선(처음 빠르고 점점 느려짐)을 계산하기 위한 전체 시간
      if (ult.invincibleDuringDash) p.invincibleUntil = Math.max(p.invincibleUntil || 0, Date.now() + p.dashTimeLeft * 1000 + TICK_MS); // 짭새: 돌진하는 동안 무적 (끝난 뒤 한 틱 안에 풀림)
      p.dashHitIds = []; // 이번 돌진에서 이미 맞힌 대상 (관통 돌진이 같은 적을 두 번 때리지 않도록)
      // 하이퍼 차지 발동 중이면: 돌진이 끝난 뒤 출발했던 자리로 다시 돌진해서 돌아오며, 돌아오는 길에도 피해를 줌 (변기통)
      const hyperDashReturn = p.hasHyper && p.hyper && p.hyper.ultimateDashReturn && p.hyperUntil && Date.now() < p.hyperUntil;
      p.dashReturn = hyperDashReturn ? { x: p.x, y: p.y } : null;
      p.dashReturning = false;
      p.dashReturnTarget = null;
      if (skinVisual(p, 'ultDash') === 'policeDash') {
        // 경찰 스킨: 돌진 길을 따라 경광등 불빛/폴리스 라인이 펼쳐짐 (연출만, 성능은 그대로)
        effectIdCounter += 1;
        match.effects.push({ id: effectIdCounter, type: 'policeDash', ownerId: p.id, x: p.x, y: p.y, angle: p.angle, dist: Math.round(dashDistance(ult.speed, ult.duration)), life: 1.0, maxLife: 1.0 });
      }
    } else if (ult.type === 'chainDash') {
      // 해물파전의 연쇄 돌진: 실제 이동/충돌/연쇄 판정은 updateMatch 의 돌진 처리(updateChainDash)가 한다
      p.dashing = true;
      p.dashHarmless = false;
      p.dashCharge = false;
      p.dashSpeed = ult.speed || 0;
      p.dashDirX = Math.cos(p.angle);
      p.dashDirY = Math.sin(p.angle);
      p.dashTimeLeft = (ult.range || 300) / (ult.speed || 1500);
      p.dashTotal = p.dashTimeLeft;
      p.dashHitIds = [];
      p.dashReturn = null;
      p.dashReturning = false;
      p.dashReturnTarget = null;
      // 주의: 이 객체는 클라이언트로 전송되므로 다른 플레이어/설치물 객체를 넣지 않고 id(문자열/숫자)만 보관한다 (순환 참조 방지)
      p.chainDash = {
        mode: 'free',                  // 'free'(조준 방향 직선) / 'homing'(다음 대상에게 돌진)
        dirX: p.dashDirX, dirY: p.dashDirY,
        speed: ult.speed || 1500,
        chainSpeed: ult.chainSpeed || ult.speed || 1500,
        travelLeft: ult.range || 300,  // 첫 돌진에서 더 갈 수 있는 거리(px)
        chainRange: ult.chainRange || 100,
        left: ult.maxDashes || 4,      // 앞으로 더 맞힐 수 있는 횟수
        maxDashes: ult.maxDashes || 4, // 재돌진할 때 다시 채워지는 횟수
        redashRange: ult.redashRange || 0, // 끝난 직후 이 거리(px) 안에 적이 있으면 한 번 더 돌진 (0이면 안 함)
        redashed: false,               // 이미 재돌진을 했는지 (재돌진은 궁극기 1번에 1번만)
        stunSec: hyperActiveOf(p) && p.hyper.ultimateStunSec ? p.hyper.ultimateStunSec : 0, // 하이퍼 차지: 맞힌 적을 기절시키는 시간(초)
        breakWalls: !!(hyperActiveOf(p) && p.hyper.ultimateBreakWalls), // 하이퍼 차지: 돌진하다 부딪힌 벽을 부수고 계속 돌진
        damage: ult.damage,
        hitKeys: [],                   // 이번 궁극기에서 이미 맞힌 대상 (같은 대상은 한 번만)
        chargedKeys: [],               // 스타파워 '연쇄 충전': 이번 궁극기에서 게이지를 이미 준 적 (재돌진해도 유지)
        targetKind: null, targetId: null,
        segX: p.x, segY: p.y,          // 이번 돌진 구간의 시작 위치 (궤적 연출용)
        elapsed: 0,
      };
    } else if (ult.type === 'bounceDash') {
      // 배추 돌진: 이동은 updateMatch 의 updateBounceDash 가 처리
      const hyperMult = (hyperActiveOf(p) && p.hyper && p.hyper.ultimateProjectileSpeedMultiplier) || 1;
      p.dashing = true;
      p.dashHarmless = true;
      p.dashCharge = false;
      p.dashReturn = null;
      p.dashReturning = false;
      p.dashReturnTarget = null;
      p.dashSpeed = ult.speed * hyperMult;
      p.dashDirX = Math.cos(p.angle);
      p.dashDirY = Math.sin(p.angle);
      p.dashTimeLeft = ult.distance / p.dashSpeed;
      p.dashTotal = p.dashTimeLeft;
      p.bounceDash = {
        left: ult.distance,
        damage: ult.damage,
        hitIds: [],
        fire: hyperActiveOf(p) ? { damage: ult.poolDamage, key: `${p.id}:${Date.now()}`, sinceDrop: Infinity } : null,
        blast: p.buffyHyperTeleportBlastDamage > 0 && hyperActiveOf(p) ? { damage: p.buffyHyperTeleportBlastDamage, radius: p.buffyHyperTeleportBlastRadius || 200 } : null,
      };
    } else if (ult.type === 'pushDash') {
      // 미지의 돌의 바위 돌진: 바라보는 방향으로 돌진. 실제 이동/충돌/밀기는 updateMatch 의 돌진 처리(updatePushDash)가 한다
      p.dashing = true;
      p.dashHarmless = false;
      p.dashCharge = false;
      const dashMult = (hyperActiveOf(p) && p.hyper && p.hyper.ultimateDashSpeedMultiplier) || 1; // 하이퍼(미지의 돌): 돌진 속도 증가
      p.dashSpeed = (ult.speed || 0) * dashMult;
      p.dashDirX = Math.cos(p.angle);
      p.dashDirY = Math.sin(p.angle);
      // 빨라진 만큼 시간을 줄여 최대 거리 안에서 부드럽게 멈춤
      p.dashTimeLeft = Math.min(ult.duration || 1, (ult.maxDistance || 700) / (p.dashSpeed * PUSH_DASH_DIST_FACTOR));
      p.dashTotal = p.dashTimeLeft;
      p.dashHitIds = [];
      p.dashReturn = null;
      p.dashReturning = false;
      p.dashReturnTarget = null;
      p.pushDash = { traveled: 0, maxDistance: ult.maxDistance || 700, carried: [], hitIds: [], damage: ult.damage, tickDamage: ult.tickDamage || 0, tickInterval: ult.tickInterval || 0.5, turretHitIds: [] };
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'stoneRush', visual: skinVisual(p, 'stoneRush'), ownerId: p.id, x: p.x, y: p.y, angle: p.angle, dist: ult.range || 600, life: 0.5, maxLife: 0.5 });
    } else if (ult.type === 'burst') {
      // 꽈리의 고추 발사: 발사 순간의 조준 방향으로 고추를 짧은 간격으로 연달아 발사 (첫 발은 즉시)
      const fireAngle = p.angle;
      const shooterId = p.id;
      p.firingUntil = Math.max(p.firingUntil || 0, Date.now() + Math.max(0, ult.bulletCount - 1) * (ult.interval || 0) * 1000 + 60); // 스타파워(수): 연사 중 이동속도 증가
      for (let i = 0; i < ult.bulletCount; i++) {
        const fire = () => {
          const m = matches[match.id];
          if (!m || m.over) return;
          const shooter = m.players[shooterId];
          if (!shooter || !shooter.alive) return;
          spawnProjectiles(m, shooter, ult, true, fireAngle, i % 2 === 0 ? -1 : 1);
        };
        if (i === 0) fire();
        else setTimeout(fire, i * ult.interval * 1000);
      }
    } else if (ult.type === 'totem') {
      spawnTotem(match, p, ult); // 달걀귀신의 토템: 조준 불필요, 즉시 자신의 위치에 설치
    } else if (ult.type === 'turret') {
      // 성스럽다의 저격 터렛: 조준 불필요, 즉시 자신의 위치에 자동 사격 터렛을 설치
      spawnTurret(match, p, ult);
    } else if (ult.type === 'heal') {
      // 여똥이의 간식 처먹기: 조준 불필요, 즉시 체력을 가득 채움
      p.hp = p.maxHp;
      if (p.starUltGadgetCdReduce > 0 && p.gadgetCooldownLeft > 0) p.gadgetCooldownLeft = Math.max(0, p.gadgetCooldownLeft - p.starUltGadgetCdReduce); // 스타파워(여똥이 '간식 재충전'): 궁극기를 쓰면 즉시 가젯 쿨타임 감소
    } else if (ult.type === 'grab') {
      // 중간의 잡아 찢기: 조준 방향으로 손을 뻗는다. 이후 손의 이동/잡기/끌어오기/찢기는 updateGrabs(매 틱)가 진행하고, 그동안 중간은 기절과 같은 방식으로 움직이지 못한다
      p.grab = { phase: 'reach', angle: p.angle, dist: 0, maxDist: ult.range || 750, handSpeed: ult.handSpeed || 1800, pullSpeed: ult.pullSpeed || 1500, tearDuration: ult.tearDuration || 0.9, tipX: p.x, tipY: p.y, targetId: null, tearT: 0, destX: 0, destY: 0 };
      p.stunnedUntil = Math.max(p.stunnedUntil || 0, Date.now() + 150);
    } else if (ult.type === 'phase') {
      // 중간의 유령 질주: 조준 불필요, duration초 동안 벽을 통과(wallPass)하고 이동속도 증가. 이미 벽 통과 중이면 시간만 늘림
      const nowMs = Date.now();
      p.wallPassUntil = Math.max(p.wallPassUntil || 0, nowMs + (ult.duration || 5) * 1000);
      p.phaseSpeedUntil = nowMs + (ult.duration || 5) * 1000;
      p.phaseSpeedMult = ult.speedMultiplier || 1.05;
    } else if (ult.type === 'teamHeal') {
      // 진정의 단체 회복: 조준 불필요, 자신을 포함한 살아있는 모든 아군의 체력을 healAmount씩 즉시 회복 (최대 체력 초과 불가)
      // 하이퍼 차지 발동 중이면 자신을 포함한 모든 아군이 ultimateAllyInvincibleSec초 동안 무적
      const nowHeal = Date.now();
      const healHyperOn = p.hasHyper && p.hyper && p.hyperUntil && nowHeal < p.hyperUntil;
      const allyInvSec = healHyperOn ? (p.hyper.ultimateAllyInvincibleSec || 0) : 0;
      for (const pid in match.players) {
        const ally = match.players[pid];
        if (!ally.alive || ally.team !== p.team) continue;
        if (allyInvSec > 0) ally.invincibleUntil = Math.max(ally.invincibleUntil || 0, nowHeal + allyInvSec * 1000);
        const before = ally.hp;
        ally.hp = Math.min(ally.maxHp, ally.hp + (ult.healAmount || 2000) * (ally.gearHealMult || 1)); // 회복 기어: 회복받는 쪽의 회복량 증가
        const gained = Math.round(ally.hp - before);
        effectIdCounter += 1;
        match.effects.push({ id: effectIdCounter, type: 'healAura', x: ally.x, y: ally.y, ownerId: p.id, life: 0.6, maxLife: 0.6 });
        if (gained > 0) {
          effectIdCounter += 1;
          match.effects.push({ id: effectIdCounter, type: 'healPlus', x: ally.x, y: ally.y, amount: gained, ownerId: p.id, life: 0.8, maxLife: 0.8 });
        }
      }
    } else if (ult.type === 'timedBomb') {
      // 보배 폭발: 조준 불필요, 자신의 위치에 설치
      spawnBomb(match, p, ult);
    } else if (ult.type === 'blackhole') {
      // 근수니의 중력 덩어리: 조준한 거리(클라이언트가 보낸 distance, 서버가 범위 제한)로 거대한 구체를 벽을 무시하고 던짐. 착지하면 블랙홀 생성
      const bhHyper = p.hasHyper && p.hyper && p.hyperUntil && Date.now() < p.hyperUntil ? p.hyper : null; // 하이퍼 차지 발동 중이면 블랙홀이 커지고 주변 적이 느려짐
      spawnLob(match, p, { ...ult, bhBreakWalls: !!(bhHyper && p.buffyHyperBlackholeBreakWalls), explodeRadius: ult.landRadius * ((bhHyper && bhHyper.blackholeRadiusMultiplier) || 1), blackHole: true, bhSlowMultiplier: bhHyper ? bhHyper.blackholeSlowMultiplier : 0, bhSlowRadiusMultiplier: bhHyper ? bhHyper.blackholeSlowRadiusMultiplier : 0 }, data && data.distance);
    } else if (ult.type === 'teleportLob') {
      // 배추의 순간이동: 조준한 거리(서버가 범위 제한)로 배추를 느리게 던짐. 착지하면 던진 사람이 그 위치로 순간이동 (updateMatch 의 lob 착지 처리)
      spawnLob(match, p, { ...ult, explodeRadius: PLAYER_RADIUS + 6, teleportLob: true }, data && data.distance); // explodeRadius 는 폭발이 아니라 화면의 착지 지점 표시 크기
    } else if (ult.type === 'leap') {
      // 모카의 도약 강습: 바라보는 방향으로 벽을 무시하고 점프. 착지 지점은 즉시 정하고(벽 안이면 가까운 빈 곳으로 되돌림),
      // 실제 이동/착지 피해는 updateMatch가 처리한다. 점프 시간 동안은 stunnedUntil로 입력을 막는다.
      // 점프 거리는 클라이언트가 조준한 값(PC: 마우스까지의 거리 / 모바일: 스틱을 당긴 정도)을 보내오지만,
      // 서버가 항상 minDistance ~ distance 범위로 제한한다 (이상한 값이 와도 최대 거리를 넘지 못함). 값이 없으면 최대 거리.
      const hyperDistMult = p.hasHyper && p.hyper && p.hyper.ultimateDistanceMultiplier && p.hyperUntil && Date.now() < p.hyperUntil ? p.hyper.ultimateDistanceMultiplier : 1; // 하이퍼 차지 발동 중 점프 거리 증가 (모카)
      const maxDist = ult.distance * hyperDistMult;
      const minDist = Math.min(maxDist, ult.minDistance || 0);
      const sent = data && typeof data.distance === 'number' && Number.isFinite(data.distance) ? data.distance : maxDist;
      const leapDist = Math.max(minDist, Math.min(maxDist, sent));
      let tx = p.x;
      let ty = p.y;
      for (let d = leapDist; d >= 0; d -= 10) {
        const cx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, p.x + Math.cos(p.angle) * d));
        const cy = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, p.y + Math.sin(p.angle) * d));
        if (!collidesWithWalls(match.walls, cx, cy, PLAYER_RADIUS + 4)) { tx = cx; ty = cy; break; }
      }
      // 공중 시간은 거리에 비례시켜 짧게 뛰어도 점프 속도가 같게 하되, 너무 순식간이 되지 않도록 최소 0.3초
      const leapDuration = Math.max(ult.minDuration || 0.3, (ult.duration || 0.4) * (leapDist / maxDist)); // 거리에 비례 (가까울수록 빨리 착지). minDuration 은 최소 공중 시간
      const leapSpeedMult = (hyperActiveOf(p) && p.hyper && p.hyper.ultimateLeapSpeedMultiplier) || 1; // 하이퍼(마정원): 점프 속도 증가
      const leapMs = leapDuration / leapSpeedMult * 1000;
      if (ult.dropBomb) { // 구지: 점프하기 전의 자리에 폭탄을 남김 (착지 피해는 없음)
        spawnBomb(match, p, ult.dropBomb);
        p.leapNoLand = true;
      }
      p.leaping = true;
      p.leapTotal = leapDuration / leapSpeedMult;
      p.leapTimeLeft = p.leapTotal;
      p.leapStartX = p.x;
      p.leapStartY = p.y;
      p.leapTargetX = tx;
      p.leapTargetY = ty;
      p.leapDamage = ult.damage * (p.ultDamageMult || 1); // 스타파워(모카): 궁극기 피해 증가
      p.leapIsUlt = true; // 궁극기 점프 (착지로 적을 맞히면 버피 효과)
      if (ult.instantReload) p.ammo = Math.min(p.maxAmmo, p.ammo + ult.instantReload); // 모카: 궁극기 사용 즉시 탄창 재장전
      p.leapDirectDamage = 0;
      p.leapDirectRadius = 0;
      const hyperLandMult = p.hasHyper && p.hyper && p.hyper.ultimateLandRadiusMultiplier && p.hyperUntil && Date.now() < p.hyperUntil ? p.hyper.ultimateLandRadiusMultiplier : 1; // 하이퍼 차지 발동 중 착지 피해 범위 증가 (진우Park)
      p.leapRadius = (ult.landRadius || 90) * hyperLandMult;
      p.leapUltSlow = hyperActiveOf(p) && p.hyper.ultimateSlowMultiplier < 1 ? { radius: p.hyper.ultimateSlowRadius || 200, mult: p.hyper.ultimateSlowMultiplier, sec: p.hyper.ultimateSlowSec || 3 } : null; // 하이퍼 차지 발동 중 궁극기(나이): 착지 지점 주변 적 감속
      p.leapKnockback = ult.knockback || 0;
      p.leapStun = ult.stunDuration || 0;
      p.leapEndsAt = Date.now() + leapMs + 400; // 서버 틱 오차를 감안한 여유
      p.stunnedUntil = p.leapEndsAt;
    } else if (ult.type === 'summonBomb') {
      spawnKamikazeBomb(match, p, ult); // 맥심의 추격 폭탄: 조준 불필요
    } else if (ult.type === 'summonChicken') {
      // 엑헤의 닭 소환: 조준 불필요, 즉시 닭을 소환
      spawnChicken(match, p, ult);
    } else if (ult.type === 'quake') {
      // 업할의 대지 강타: 조준한 방향으로 넓고 먼 부채꼴 지진 (피해 + 기절). 궁극기 게이지는 충전하지 않음
      performMeleeAttack(match, p, ult, true);
    } else if (ult.type === 'healLob') {
      // 고민의 특효약: 조준한 거리로 던져 벽을 넘김. 착지 처리는 explodeHealBomb
      const hr = (hyperActiveOf(p) && p.hyper.healLobRadiusMultiplier) || 1, hh = (hyperActiveOf(p) && p.hyper.healLobHealMultiplier) || 1; // 고민 하이퍼: 범위/회복 증가
      spawnLob(match, p, { ...ult, explodeRadius: ult.landRadius * hr, healBomb: { damage: ult.damage, heal: ult.allyHeal * hh, slowMult: ult.slowMult, slowSec: ult.slowSec } }, data && data.distance);
    } else if (ult.type === 'fireLob') {
      // 차차의 '문': 조준한 거리(서버가 minDistance ~ distance 로 제한)로 불덩이를 던져 착지 지점에 불길을 만듦 (벽을 넘어감)
      spawnLob(match, p, { ...ult, eggSplat: true }, data && data.distance);
    } else {
      // 조준한 방향으로 날아가는 궁극기 (예: 피에로 발사, 메가 샷건)
      // 하이퍼 차지 발동 중이면 더 강해짐: 앞으로 날아갔다가 다시 돌아오는 부메랑 궁극기 (미남)
      const hyperOn = p.hasHyper && p.hyper && p.hyper.ultimateBoomerang && p.hyperUntil && Date.now() < p.hyperUntil;
      if (hyperOn && ult.type === 'projectile') {
        spawnProjectiles(match, p, { ...ult, boomerang: true, boomerangOutTime: p.hyper.ultimateBoomerang.outTime }, true);
      } else {
        spawnProjectiles(match, p, ult, true);
      }
    }

    // 궁극기 사용 시 즉시 탄창 재장전 (모카): 탄창을 가득 채우고(버피로 4개가 됐다면 4개) 재장전 진행도도 초기화
    if (ult.reloadAmmo && p.alive && !match.over) {
      p.ammo = p.maxAmmo;
      p.ammoRegenElapsed = 0;
    }

    // 해물파전 스타파워 '바삭한 방어' / 가젯 버피: 궁극기를 쓰는 즉시 적용
    if (p.alive && !match.over) {
      if (p.starUltGuardSec > 0) p.starUltGuardUntil = Date.now() + p.starUltGuardSec * 1000;
      if (p.buffyUltGadgetCdReduce > 0 && p.gadgetCooldownLeft > 0) p.gadgetCooldownLeft = Math.max(0, p.gadgetCooldownLeft - p.buffyUltGadgetCdReduce);
    }

    // 기어 '암살자': 궁극기를 쓰면 잠깐 은신 (은신이 궁극기인 캐릭터는 이미 은신하므로 제외)
    if (p.gearUltStealthSec > 0 && ult.type !== 'stealth' && p.alive && !match.over) startStealth(match, p, p.gearUltStealthSec);
    if (!match.over) { p.ultimateCharge = p.ultMaxCharge > 100 ? Math.max(0, p.ultimateCharge - 100) : 0; rerollRandomUltimate(p); } // 여러 개 모으는 캐릭터(짭새)는 궁극기 1개(100)만 소모 // 랜덤 궁극기(차차): 다음 궁극기를 다시 뽑음
  });
}

// ===== 퍼맨: 충격 밧줄 돌진 =====
function startRopeSmash(match, p, ult) {
  if (p.dashing || p.ropeSmash) return false;
  const cast = grappleCast(match, p, p.angle, ult.speed * ult.lifetime);
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'rope', visual: skinVisual(p, 'heavyRope'), ownerId: p.id, fromX: p.x, fromY: p.y, toX: cast.tipX, toY: cast.tipY, hit: cast.kind !== 'miss', life: 0.35, maxLife: 0.35 });
  if (cast.kind === 'miss') return true; // 빗나가도 사용 횟수는 소모됨 (돌진/충격은 없음)
  p.ropeSmash = { damage: ult.damage, radius: ult.blastRadius, stun: ult.stunDuration, skinned: skinVisual(p, 'ropeShock') !== 'ropeShock' }; // 스킨 착지 연출은 조금 더 오래 보여줌
  if (cast.dashDist >= 10) { // 이미 맞닿아 있으면 이동 없이 바로 충격
    p.dashing = true;
    p.dashHarmless = true;
    p.dashSpeed = ult.speed;
    p.dashDirX = Math.cos(p.angle);
    p.dashDirY = Math.sin(p.angle);
    p.dashTimeLeft = cast.dashDist / ult.speed;
    p.dashTotal = p.dashTimeLeft;
    p.dashHitIds = [];
  }
  return true;
}
function updateRopeSmashes(match) {
  for (const pid in match.players) {
    const p = match.players[pid];
    const r = p.ropeSmash;
    if (!r || (p.dashing && p.alive)) continue;
    p.ropeSmash = null;
    if (!p.alive || match.over) continue;
    effectIdCounter += 1;
    match.effects.push({ id: effectIdCounter, type: 'shockwave', visual: skinVisual(p, 'ropeShock'), ownerId: pid, x: p.x, y: p.y, radius: r.radius, life: r.skinned ? 0.8 : 0.5, maxLife: r.skinned ? 0.8 : 0.5 });
    const now = Date.now();
    for (const tid in match.players) {
      const t = match.players[tid];
      if (tid === pid || !t.alive || t.team === p.team || t.leaping || t.airborneTimeLeft > 0) continue;
      if (Math.hypot(t.x - p.x, t.y - p.y) > r.radius + PLAYER_RADIUS) continue;
      if (t.invincibleUntil && now < t.invincibleUntil) continue;
      applyDamage(match, t, r.damage, pid, {});
      if (t.alive) t.stunnedUntil = Math.max(t.stunnedUntil || 0, now + r.stun * 1000);
    }
    for (const o of match.turrets) if (o.team !== p.team && Math.hypot(o.x - p.x, o.y - p.y) <= r.radius + o.radius) hurtObject(match, o, r.damage * getDamageMultiplier(p), pid);
    for (const c of match.chickens) if (c.team !== p.team && c.hp > 0 && Math.hypot(c.x - p.x, c.y - p.y) <= r.radius + c.radius) hitChicken(match, c, r.damage * getDamageMultiplier(p), pid);
    match.turrets = match.turrets.filter((t) => t.hp > 0);
  }
}

// ===== 변태: 역 =====
let stationIdCounter = 0;
function nearestOwnStation(match, p, range) {
  let best = null, bestD = range;
  for (const s of match.stations || []) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (s.ownerId === p.id && !(s.landAt > Date.now()) && d <= bestD) { best = s; bestD = d; }
  }
  return best;
}
function placeStation(match, p, ult, distance) {
  let d = Number.isFinite(distance) ? Math.max(0, Math.min(ult.distance, distance)) : ult.distance;
  let x = p.x, y = p.y;
  for (; d >= 0; d -= 10) { // 벽 안이면 가까운 빈 자리에 설치
    const tx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, p.x + Math.cos(p.angle) * d));
    const ty = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, p.y + Math.sin(p.angle) * d));
    if (!collidesWithWalls(match.walls, tx, ty, PLAYER_RADIUS)) { x = tx; y = ty; break; }
  }
  const all = match.stations || [];
  const mine = all.filter((s) => s.ownerId === p.id);
  const drop = mine.length >= ult.maxStations ? mine[0] : null; // 5번째는 가장 오래된 역을 대체
  stationIdCounter += 1;
  match.stations = [...all.filter((s) => s !== drop), { id: stationIdCounter, ownerId: p.id, team: p.team, skin: p.skin, fx: Math.round(p.x), fy: Math.round(p.y), flyMs: Math.round(250 + Math.hypot(x - p.x, y - p.y)), landAt: Date.now() + Math.round(250 + Math.hypot(x - p.x, y - p.y)), x: Math.round(x), y: Math.round(y), link: ult.linkRange }];
}
// 가장 가까운 역에서 출발해, 연결된(간격 linkRange 이하) 모든 선로를 지나는 가장 짧은 경로
function startStationRide(match, p, ult) {
  const first = nearestOwnStation(match, p, ult.startRange);
  if (!first) return false;
  const all = match.stations.filter((s) => s.ownerId === p.id && !(s.landAt > Date.now()));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const reach = [first];
  for (let i = 0; i < reach.length; i++) {
    for (const s of all) if (!reach.includes(s) && dist(reach[i], s) <= ult.linkRange) reach.push(s);
  }
  const edges = [];
  reach.forEach((a, i) => reach.forEach((b, j) => { if (i < j && dist(a, b) <= ult.linkRange) edges.push([i, j]); }));
  const full = (1 << edges.length) - 1;
  // (현재 역, 지나간 선로) 상태를 짧은 거리부터 탐색. 역이 최대 4개라 상태 수가 적음
  const queue = [{ at: 0, mask: 0, len: 0, path: [first] }];
  const seen = new Set();
  let route = [first];
  while (queue.length) {
    queue.sort((a, b) => a.len - b.len);
    const cur = queue.shift();
    if (cur.mask === full) { route = cur.path; break; }
    const key = `${cur.at}:${cur.mask}`;
    if (seen.has(key)) continue;
    seen.add(key);
    edges.forEach(([a, b], k) => {
      if (a !== cur.at && b !== cur.at) return;
      const next = a === cur.at ? b : a;
      queue.push({ at: next, mask: cur.mask | (1 << k), len: cur.len + dist(reach[cur.at], reach[next]), path: [...cur.path, reach[next]] });
    });
  }
  p.stationRide = { path: route.map((s) => ({ x: s.x, y: s.y })), i: 0, speed: ult.rideSpeed * (p.starRideSpeedMult || 1), damage: ult.rideDamage * (p.starRideDamageMult || 1), fireDamage: ult.railFireDamage, hit: [], fire: null, fireSeg: -1 };
  return true;
}
// 불타는 선로: 선로가 여러 겹이어도 한 대상은 주인별로 interval 마다 한 번만 피해
function updateRailFires(match, now) {
  if (!match.railFires || !match.railFires.length) return;
  match.railFires = match.railFires.filter((f) => now < f.until);
  const last = match.railFireHits || (match.railFireHits = {});
  const touch = (f, o, radius, key) => {
    const dx = f.x2 - f.x1, dy = f.y2 - f.y1;
    const k = Math.max(0, Math.min(1, ((o.x - f.x1) * dx + (o.y - f.y1) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(o.x - f.x1 - dx * k, o.y - f.y1 - dy * k) > radius + 10) return false;
    const id = `${f.ownerId}:${key}`;
    if (now - (last[id] || 0) < f.interval) return false;
    last[id] = now;
    return true;
  };
  for (const f of match.railFires) {
    const owner = match.players[f.ownerId];
    // 불 피해는 정해진 수치 그대로: 하이퍼의 공격력 증가는 겹쳐 적용하지 않음
    const dmg = () => f.damage / (hyperActiveOf(owner) ? owner.hyper.damageMultiplier : 1);
    for (const tid in match.players) {
      const t = match.players[tid];
      if (tid === f.ownerId || !t.alive || t.team === f.team || t.leaping || t.airborneTimeLeft > 0) continue;
      if (touch(f, t, PLAYER_RADIUS, tid)) applyDamage(match, t, dmg(), f.ownerId, {});
    }
    for (const o of match.turrets) if (o.team !== f.team && touch(f, o, o.radius, `t${o.id}`)) hurtObject(match, o, dmg() * getDamageMultiplier(owner), f.ownerId);
    for (const c of match.chickens) if (c.team !== f.team && c.hp > 0 && touch(f, c, c.radius, `c${c.id}`)) hitChicken(match, c, dmg() * getDamageMultiplier(owner), f.ownerId);
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);
}
function updateStationRides(match, dt, now) {
  for (const pid in match.players) {
    const p = match.players[pid];
    const r = p.stationRide;
    if (!r) continue;
    if (!p.alive || match.over) { p.stationRide = null; continue; }
    p.pullLockUntil = now + 150; // 서버가 위치를 제어 (클라이언트가 따라감)
    p.lastServerControlAt = now;
    p.knockbackTimeLeft = 0;
    const rideMult = (hyperActiveOf(p) && p.buffyHyperRideMult) || 1;
    let left = r.speed * dt;
    while (left > 0 && r.i < r.path.length && !match.over) {
      const g = r.path[r.i];
      if (r.i > 0 && r.fireSeg !== r.i) { // 하이퍼 발동 중 새 선로 구간에 들어서면 불을 붙임
        r.fireSeg = r.i;
        r.fire = null;
        if (hyperActiveOf(p) && p.hyper.railFireSeconds) {
          const a = r.path[r.i - 1];
          r.fire = { skin: p.skin, ownerId: pid, team: p.team, x1: Math.round(a.x), y1: Math.round(a.y), x2: Math.round(a.x), y2: Math.round(a.y), damage: r.fireDamage, interval: p.hyper.railFireInterval * 1000, seconds: p.hyper.railFireSeconds, until: now + p.hyper.railFireSeconds * 1000 };
          (match.railFires || (match.railFires = [])).push(r.fire);
        }
      }
      const dist = Math.hypot(g.x - p.x, g.y - p.y);
      const step = Math.min(10, dist, left); // 조금씩 이동하며 충돌 판정
      if (dist > 0) { p.x += ((g.x - p.x) / dist) * step; p.y += ((g.y - p.y) / dist) * step; }
      left -= step;
      if (r.fire) { r.fire.x2 = Math.round(p.x); r.fire.y2 = Math.round(p.y); r.fire.until = now + r.fire.seconds * 1000; }
      if (dist - step < 0.5) r.i += 1;
      for (const tid in match.players) {
        const t = match.players[tid];
        if (tid === pid || !t.alive || t.team === p.team || t.leaping || t.airborneTimeLeft > 0 || r.hit.includes(tid)) continue;
        if (Math.hypot(t.x - p.x, t.y - p.y) < PLAYER_RADIUS * 2) { r.hit.push(tid); applyDamage(match, t, r.damage * rideMult, pid, {});
          if (p.starUltAmmoLoss && t.alive && !(t.invincibleUntil && now < t.invincibleUntil)) t.ammo = Math.max(0, t.ammo - p.starUltAmmoLoss); // 스타파워 '탄창 털이'
        }
      }
      for (const o of match.turrets) {
        const key = `t${o.id}`;
        if (o.team === p.team || r.hit.includes(key)) continue;
        if (Math.hypot(o.x - p.x, o.y - p.y) < o.radius + PLAYER_RADIUS) { r.hit.push(key); hurtObject(match, o, r.damage * rideMult * getDamageMultiplier(p), pid); }
      }
      for (const c of match.chickens) {
        const key = `c${c.id}`;
        if (c.team === p.team || c.hp <= 0 || r.hit.includes(key)) continue;
        if (Math.hypot(c.x - p.x, c.y - p.y) < c.radius + PLAYER_RADIUS) { r.hit.push(key); hitChicken(match, c, r.damage * rideMult * getDamageMultiplier(p), pid); }
      }
    }
    match.turrets = match.turrets.filter((t) => t.hp > 0);
    if (r.i >= r.path.length) p.stationRide = null;
  }
}

// 차차 하이퍼 차지: 모든 궁극기를 한 번에 발사. 로켓류는 조준 방향으로, '문' 불덩이는 제자리(거리 0)에 떨어짐
function fireAllUltimates(match, p, options) {
  const fireAngle = p.angle;
  const shooterId = p.id;
  for (const opt of options) {
    if (opt.type === 'fireLob') {
      spawnLob(match, p, { ...opt, minDistance: 0, eggSplat: true }, 0);
    } else if (opt.type === 'burst') {
      p.firingUntil = Math.max(p.firingUntil || 0, Date.now() + Math.max(0, opt.bulletCount - 1) * (opt.interval || 0) * 1000 + 60);
      for (let i = 0; i < opt.bulletCount; i++) {
        const fire = () => {
          const m = matches[match.id];
          const shooter = m && !m.over ? m.players[shooterId] : null;
          if (shooter && shooter.alive) spawnProjectiles(m, shooter, opt, true, fireAngle, i % 2 === 0 ? -1 : 1);
        };
        if (i === 0) fire();
        else setTimeout(fire, i * opt.interval * 1000);
      }
    } else {
      spawnProjectiles(match, p, opt, true);
    }
  }
}

// ===== 미지의 돌의 궁극기 '바위 돌진' =====
// 돌이 앞으로 돌진하다가 닿은 적은 1500 피해를 받고, 돌진이 끝날 때까지 돌 앞에서 같이 밀려가며 0.5초마다 500 피해를 받는다.
// 밀려가는 적은 돌진/공격/스킬/이동 등 모든 행동이 막히고(기절), 하던 돌진(꽈리·변기통 등)도 끊긴 채 그대로 밀려난다.
// 돌이나 밀려가는 적 중 누구든 벽/맵 끝에 닿으면 돌진이 거기서 멈추고 모두 풀려난다.
function releasePushedTargets(match, p) {
  if (!p.pushDash) return;
  for (const c of p.pushDash.carried) {
    const t = match.players[c.id];
    if (t && t.carriedBy === p.id) t.carriedBy = null;
  }
  p.pushDash.carried = [];
}

function endPushDash(match, p) {
  releasePushedTargets(match, p);
  p.pushDash = null;
  p.dashing = false;
  p.dashTimeLeft = 0;
}

// 밀려갈 수 없는 상태인 적인지 (공중/무적/죽음). 이런 적은 닿아도 그냥 통과하고, 이미 밀려가던 적이 이렇게 되면 풀려난다
function cannotBePushed(t) {
  return !t.alive || t.leaping || t.airborneTimeLeft > 0 || (t.invincibleUntil && Date.now() < t.invincibleUntil);
}

// ===== 해물파전의 궁극기 '연쇄 돌진' =====
// 1) 조준한 방향으로 직선 돌진(최대 range px). 처음 닿은 대상(적 / 터렛·문·상자 같은 설치물 / 닭·폭탄 소환물)에게 피해를 주고 멈춘다.
// 2) 방금 맞힌 대상에서 chainRange(100px) 안에 아직 맞히지 않은 대상이 있으면 가장 가까운 대상에게 곧바로 돌진해서 또 피해를 준다.
// 3) 이를 최대 maxDashes번 반복한다. 같은 대상은 한 번만 맞는다. 아무것도 안 닿거나 벽에 막히면 그 자리에서 끝난다.
function chainDashTargets(match, p, hitKeys) {
  const list = [];
  for (const tid in match.players) {
    const t = match.players[tid];
    if (tid === p.id || !t.alive) continue;
    if (!FRIENDLY_FIRE && t.team === p.team) continue;
    if (t.leaping || t.airborneTimeLeft > 0) continue; // 공중에 있는 대상은 지나쳐도 맞지 않음
    const key = `p${tid}`;
    if (hitKeys.includes(key)) continue;
    list.push({ key, kind: 'player', id: tid, obj: t, radius: PLAYER_RADIUS });
  }
  for (const turret of match.turrets) { // 터렛, 문지기 모드의 문, 쏘우다운 상자
    if (turret.hp <= 0) continue;
    if (!FRIENDLY_FIRE && turret.team === p.team) continue;
    const key = `t${turret.id}`;
    if (hitKeys.includes(key)) continue;
    list.push({ key, kind: 'turret', id: turret.id, obj: turret, radius: turret.radius });
  }
  for (const chicken of match.chickens) { // 닭, 추격 폭탄 같은 소환물
    if (chicken.hp <= 0 || chicken.team === p.team) continue;
    const key = `c${chicken.id}`;
    if (hitKeys.includes(key)) continue;
    list.push({ key, kind: 'chicken', id: chicken.id, obj: chicken, radius: chicken.radius });
  }
  return list;
}

function findChainTarget(match, kind, id) {
  if (kind === 'player') { const t = match.players[id]; return t && t.alive ? t : null; }
  if (kind === 'turret') return match.turrets.find((t) => t.id === id && t.hp > 0) || null;
  if (kind === 'chicken') return match.chickens.find((c) => c.id === id && c.hp > 0) || null;
  return null;
}

function chainDashStrike(match, p, hit) {
  const dmg = p.chainDash.damage;
  if (hit.kind === 'player') {
    const immune = !!(hit.obj.invincibleUntil && Date.now() < hit.obj.invincibleUntil);
    applyDamage(match, hit.obj, dmg, p.id, { chargeShooter: false });
    // 스타파워 '연쇄 충전': 적을 맞히면 즉시 궁극기 게이지 충전 (설치물/소환물, 무적인 적은 제외)
    if (p.starUltHitChargePct > 0 && !immune && p.alive && !p.chainDash.chargedKeys.includes(hit.key)) {
      p.chainDash.chargedKeys.push(hit.key);
      p.ultimateCharge = Math.min(p.ultMaxCharge || 100, (p.ultimateCharge || 0) + p.starUltHitChargePct);
    }
    const st = hit.obj;
    if (p.chainDash.stunSec > 0 && st.alive && !st.leaping && !(st.invincibleUntil && Date.now() < st.invincibleUntil)) st.stunnedUntil = Math.max(st.stunnedUntil || 0, Date.now() + p.chainDash.stunSec * 1000); // 하이퍼 차지: 맞은 적 기절
  } else if (hit.kind === 'turret') {
    hurtObject(match, hit.obj, dmg * getDamageMultiplier(p) * (p.nonCharDamageMult || 1), p.id);
    match.turrets = match.turrets.filter((t) => t.hp > 0);
  } else {
    hitChicken(match, hit.obj, dmg * getDamageMultiplier(p) * (p.nonCharDamageMult || 1), p.id, { charge: false });
    match.chickens = match.chickens.filter((c) => c.hp > 0);
  }
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'chainHit', visual: skinVisual(p, 'chainHit'), ownerId: p.id, x: hit.obj.x, y: hit.obj.y, radius: Math.max(30, hit.radius * 1.6), life: 0.4, maxLife: 0.4 }); // 맞은 자리 충격 연출
}

function updateChainDash(match, p, dt, now) {
  const cd = p.chainDash;
  cd.elapsed += dt;
  const pushTrail = () => { // 이번 구간의 돌진 궤적 연출
    if (Math.hypot(p.x - cd.segX, p.y - cd.segY) < 6) return;
    effectIdCounter += 1;
    match.effects.push({ id: effectIdCounter, type: 'chainDash', visual: skinVisual(p, 'chainDash'), ownerId: p.id, x: p.x, y: p.y, x1: cd.segX, y1: cd.segY, x2: p.x, y2: p.y, homing: cd.mode === 'homing', life: 0.4, maxLife: 0.4 });
  };
  const finish = () => { pushTrail(); p.dashing = false; p.chainDash = null; p.dashHitIds = []; };
  // 연쇄 돌진이 (정상적으로) 끝난 직후: 끝난 자리에서 redashRange(250px) 안에 적/설치물이 있으면 가장 가까운 대상에게 곧바로 한 번 더 돌진 (한 번만. 이미 재돌진 중이면 그대로 끝남)
  // 돌진을 이어가면 true, 그냥 끝내야 하면 false
  const tryRedash = () => {
    if (cd.redashed || !(cd.redashRange > 0) || match.over || !p.alive) return false;
    let best = null, bestDist = Infinity;
    for (const c of chainDashTargets(match, p, [])) { // 이미 맞힌 적도 다시 대상이 될 수 있음
      if (c.kind === 'player' && (c.obj.invisible || (c.obj.invincibleUntil && now < c.obj.invincibleUntil))) continue;
      const d = Math.hypot(c.obj.x - p.x, c.obj.y - p.y);
      if (d > cd.redashRange || d >= bestDist) continue;
      if (!aiLineClear(match, p.x, p.y, c.obj.x, c.obj.y)) continue; // 벽에 가려진 대상은 제외
      best = c; bestDist = d;
    }
    if (!best) return false;
    pushTrail();
    cd.redashed = true;
    cd.segX = p.x; cd.segY = p.y;
    cd.mode = 'homing';
    cd.targetKind = best.kind; cd.targetId = best.id;
    cd.hitKeys = [];
    cd.left = cd.maxDashes;
    return true;
  };
  if (cd.elapsed > 3) { finish(); return; } // 안전장치: 무한 돌진 방지

  let timeLeft = dt;
  let guard = 0;
  while (timeLeft > 0 && p.dashing && guard++ < 300) {
    if (match.over || !p.alive) { finish(); return; }
    const homing = cd.mode === 'homing';
    const speed = homing ? cd.chainSpeed : cd.speed;
    let dirX = cd.dirX, dirY = cd.dirY;
    if (homing) { // 다음 대상의 현재 위치를 향해 돌진
      const tg = findChainTarget(match, cd.targetKind, cd.targetId);
      if (!tg) { finish(); return; }
      const dx = tg.x - p.x, dy = tg.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      dirX = dx / d; dirY = dy / d;
    }
    // 한 틱 이동량이 크므로 5px 이하의 작은 걸음으로 나눠 이동하며 매번 충돌을 판정 (대상을 건너뛰거나 벽을 통과하지 않게)
    const step = Math.min(5, speed * timeLeft);
    timeLeft -= step / speed;
    const nx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, p.x + dirX * step));
    const ny = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, p.y + dirY * step));
    if (cd.breakWalls) breakWallsAlong(match, { prevX: p.x, prevY: p.y, x: nx, y: ny, radius: PLAYER_RADIUS }); // 하이퍼 차지: 가는 길에 닿는 벽(물 제외)을 부숨
    const dashWalls = wallsFor(match, p);
    let blocked = false;
    if (!collidesWithWalls(dashWalls, nx, p.y, PLAYER_RADIUS)) p.x = nx; else blocked = true;
    if (!collidesWithWalls(dashWalls, p.x, ny, PLAYER_RADIUS)) p.y = ny; else blocked = true;
    if (!homing) cd.travelLeft -= step;

    const hit = chainDashTargets(match, p, cd.hitKeys).find((t) => Math.hypot(t.obj.x - p.x, t.obj.y - p.y) < t.radius + PLAYER_RADIUS);
    if (hit) {
      cd.hitKeys.push(hit.key);
      cd.left -= 1;
      chainDashStrike(match, p, hit);
      if (match.over || !p.alive) { finish(); return; }
      if (cd.left <= 0) { if (tryRedash()) continue; finish(); return; } // 최대 횟수까지 다 맞혔으면 재돌진 가능한지 확인
      // 방금 맞힌 대상에서 chainRange 안에 아직 안 맞힌 대상이 있으면 가장 가까운 대상으로 연쇄 (벽에 가려진 대상, 은신/무적 상태인 적은 제외)
      let next = null, nextDist = Infinity;
      for (const c of chainDashTargets(match, p, cd.hitKeys)) {
        if (c.kind === 'player' && (c.obj.invisible || (c.obj.invincibleUntil && now < c.obj.invincibleUntil))) continue;
        const d = Math.hypot(c.obj.x - hit.obj.x, c.obj.y - hit.obj.y); // 방금 맞힌 대상의 중심에서 다음 대상의 중심까지의 거리
        if (d > cd.chainRange || d >= nextDist) continue;
        if (!aiLineClear(match, p.x, p.y, c.obj.x, c.obj.y)) continue;
        next = c; nextDist = d;
      }
      if (!next) { if (tryRedash()) continue; finish(); return; } // 연쇄할 대상이 더 없으면 재돌진 가능한지 확인
      pushTrail();
      cd.segX = p.x; cd.segY = p.y;
      cd.mode = 'homing';
      cd.targetKind = next.kind;
      cd.targetId = next.id;
      continue;
    }
    if (blocked || (!homing && cd.travelLeft <= 0)) { if (tryRedash()) continue; finish(); return; } // 벽에 닿았거나, 첫 돌진 거리를 다 갔는데 아무것도 못 맞힘
  }
}

// 배추 돌진에 부딪힌 적/설치물은 돌진 한 번에 한 번만 피해를 받음
function hitByCabbageDash(match, p, bd) {
  for (const tid in match.players) {
    if (match.over) return;
    const t = match.players[tid];
    if (tid === p.id || !t.alive || (!FRIENDLY_FIRE && t.team === p.team) || bd.hitIds.includes(tid)) continue;
    if (t.leaping || t.airborneTimeLeft > 0 || Math.hypot(t.x - p.x, t.y - p.y) >= PLAYER_RADIUS * 2) continue;
    bd.hitIds.push(tid);
    applyDamage(match, t, bd.damage, p.id, { chargeShooter: false });
  }
  for (const [list, prefix, hit] of [[match.turrets, 't', hurtObject], [match.chickens, 'c', hitChicken]]) {
    for (const o of list) {
      const key = `${prefix}${o.id}`;
      if ((!FRIENDLY_FIRE && o.team === p.team) || o.hp <= 0 || bd.hitIds.includes(key)) continue;
      if (Math.hypot(o.x - p.x, o.y - p.y) >= o.radius + PLAYER_RADIUS) continue;
      bd.hitIds.push(key);
      hit(match, o, bd.damage * getDamageMultiplier(p), p.id);
    }
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);
  match.chickens = match.chickens.filter((c) => c.hp > 0);
}

// 배추 하이퍼 돌진의 화염 한 조각 (같은 돌진의 조각들은 trailKey 를 공유해서 겹쳐도 피해가 중복되지 않음)
function dropCabbageFire(match, p, fire) {
  spawnWaterPool(match, { x: p.x, y: p.y, ownerId: p.id, team: p.team, poolRadius: 30, poolLifetime: 2.5, poolTickInterval: 0.05, poolDamage: fire.damage, poolHeal: 0, poolVisual: 'cabbageFire' });
  match.waterPools[match.waterPools.length - 1].trailKey = fire.key;
}

// 화염 길 피해: 대상 하나가 0.2초에 한 번만 받음
function trailCanHit(match, pool, targetKey) {
  if (!pool.trailKey) return true;
  const hits = match.trailHits || (match.trailHits = {});
  const key = `${pool.trailKey}|${targetKey}`;
  const now = Date.now();
  if (hits[key] && now - hits[key] < 180) return false;
  hits[key] = now;
  return true;
}

// 배추 돌진: 가로/세로를 따로 판정해서, 막힌 축의 방향만 뒤집어 튕긴다
function updateBounceDash(match, p, dt) {
  const R = PLAYER_RADIUS;
  const bd = p.bounceDash;
  const free = (x, y) => x >= R && x <= ARENA_WIDTH - R && y >= R && y <= ARENA_HEIGHT - R && !collidesWithWalls(match.walls, x, y, R);
  let move = Math.min(bd.left, p.dashSpeed * dt);
  bd.left -= move;
  while (move > 0) {
    const step = Math.min(5, move);
    move -= step;
    if (free(p.x + p.dashDirX * step, p.y)) p.x += p.dashDirX * step; else p.dashDirX = -p.dashDirX;
    if (free(p.x, p.y + p.dashDirY * step)) p.y += p.dashDirY * step; else p.dashDirY = -p.dashDirY;
    if (bd.fire) {
      bd.fire.sinceDrop += step;
      if (bd.fire.sinceDrop >= 35) { bd.fire.sinceDrop = 0; dropCabbageFire(match, p, bd.fire); }
    }
    hitByCabbageDash(match, p, bd);
    if (match.over) return;
  }
  p.angle = Math.atan2(p.dashDirY, p.dashDirX);
  p.dashTimeLeft = bd.left / p.dashSpeed;
  if (bd.left > 0) return;
  p.dashing = false;
  p.bounceDash = null;
  if (bd.blast && !match.over) explodePoopBomb(match, { x: p.x, y: p.y, ownerId: p.id, team: p.team, explodeDamage: bd.blast.damage, explodeRadius: bd.blast.radius, explodeVisual: 'rocketExplosion', explodeChargesUlt: false });
}

function updatePushDash(match, p, dt, now) {
  const pd = p.pushDash;
  if (!p.alive) { endPushDash(match, p); return; }
  const R = PLAYER_RADIUS;
  const dirX = p.dashDirX;
  const dirY = p.dashDirY;
  const perpX = -dirY;
  const perpY = dirX;

  const total = p.dashTotal > 0 ? p.dashTotal : Math.max(0.001, p.dashTimeLeft);
  const frac = Math.max(0, Math.min(1, p.dashTimeLeft / total));
  const stepDt = Math.min(dt, Math.max(0, p.dashTimeLeft));
  const step = Math.max(0, Math.min((p.dashSpeed || 0) * pushDashEase(frac) * stepDt, pd.maxDistance - pd.traveled)); // 최대 거리 제한
  pd.traveled += step;
  const subSteps = Math.max(1, Math.ceil(step / 5));
  const subStep = step / subSteps;
  const inBounds = (x, y) => x >= R && x <= ARENA_WIDTH - R && y >= R && y <= ARENA_HEIGHT - R;
  let blocked = false;

  for (let i = 0; i < subSteps; i++) {
    // 1) 돌이 한 걸음 나아갈 수 있는지 (벽/맵 끝) + 밀고 있는 적들이 그 걸음만큼 같이 갈 수 있는지
    const nx = p.x + dirX * subStep;
    const ny = p.y + dirY * subStep;
    let ok = inBounds(nx, ny) && !collidesWithWalls(match.walls, nx, ny, R);
    const moves = [];
    if (ok) {
      for (const c of pd.carried) {
        const t = match.players[c.id];
        if (!t || cannotBePushed(t)) continue;
        const tx = nx + dirX * c.fwd + perpX * c.lat;
        const ty = ny + dirY * c.fwd + perpY * c.lat;
        if (!inBounds(tx, ty) || collidesWithWalls(match.walls, tx, ty, R)) { ok = false; break; }
        moves.push([t, tx, ty]);
      }
    }
    if (!ok) { blocked = true; break; }
    p.x = nx;
    p.y = ny;
    for (const [t, tx, ty] of moves) { t.x = tx; t.y = ty; }

    // 2) 새로 닿은 적: 피해를 주고 (살아있으면) 앞에서 같이 밀려가도록 붙잡음
    for (const tid in match.players) {
      if (match.over) break;
      const t = match.players[tid];
      if (tid === p.id || !t.alive) continue;
      if (!FRIENDLY_FIRE && t.team === p.team) continue;
      if (pd.hitIds.includes(tid)) continue;
      if (cannotBePushed(t)) continue; // 공중/무적 상태는 그대로 통과
      const ddx = t.x - p.x;
      const ddy = t.y - p.y;
      if (Math.hypot(ddx, ddy) >= R * 2) continue;
      pd.hitIds.push(tid);
      applyDamage(match, t, pd.damage, p.id, { chargeShooter: false });
      if (match.over) break;
      if (!t.alive) continue; // 첫 피해로 쓰러지면 밀 대상이 없음
      // 하던 행동을 모두 끊음: 돌진(꽈리/변기통/시스템/다른 미지의 돌), 넉백, 공격 선딜, 충전
      if (t.pushDash) { releasePushedTargets(match, t); t.pushDash = null; }
      t.dashing = false;
      t.dashReturn = null;
      t.dashReturning = false;
      t.dashTimeLeft = 0;
      t.knockbackTimeLeft = 0;
      t.windupUntil = 0;
      t.windupId = (t.windupId || 0) + 1;
      t.comboDashId = (t.comboDashId || 0) + 1;
      t.chargeStartAt = 0;
      t.chargeRatio = 0;
      // 돌 앞쪽(닿은 거리 이상)에 같이 붙어서 밀려감. 옆으로 벗어난 정도는 유지해서 여러 명이 나란히 밀리면 나란히 감
      const fwd = Math.max(R * 1.6, ddx * dirX + ddy * dirY);
      const lat = Math.max(-R * 1.4, Math.min(R * 1.4, ddx * perpX + ddy * perpY));
      pd.carried.push({ id: tid, fwd, lat, tickTimer: 0 });
      t.carriedBy = p.id;
      t.stunnedUntil = Math.max(t.stunnedUntil || 0, now + PUSH_DASH_CARRY_STUN_MS);
    }

    // 3) 적 터렛(성스럽다의 터렛, 문지기 모드의 문)/닭은 한 번씩 피해만 받음 (밀리지 않음)
    for (const turret of match.turrets) {
      if (!FRIENDLY_FIRE && turret.team === p.team) continue;
      const key = `t${turret.id}`;
      if (pd.turretHitIds.includes(key)) continue;
      if (Math.hypot(turret.x - p.x, turret.y - p.y) < turret.radius + R) {
        pd.turretHitIds.push(key);
        hurtObject(match, turret, pd.damage * getDamageMultiplier(p), p.id);
      }
    }
    for (const chicken of match.chickens) {
      if (chicken.hp <= 0 || (!FRIENDLY_FIRE && chicken.team === p.team)) continue;
      const key = `c${chicken.id}`;
      if (pd.turretHitIds.includes(key)) continue;
      if (Math.hypot(chicken.x - p.x, chicken.y - p.y) < chicken.radius + R) {
        pd.turretHitIds.push(key);
        hitChicken(match, chicken, pd.damage * getDamageMultiplier(p), p.id);
      }
    }
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);
  match.chickens = match.chickens.filter((c) => c.hp > 0);

  // 4) 밀려가는 적: 계속 기절 상태로 묶고, 0.5초마다 지속 피해. 죽거나 공중/무적이 되면 풀려남
  const stillCarried = [];
  for (const c of pd.carried) {
    const t = match.players[c.id];
    if (!t || !t.alive || t.leaping || t.airborneTimeLeft > 0) { if (t && t.carriedBy === p.id) t.carriedBy = null; continue; }
    t.stunnedUntil = Math.max(t.stunnedUntil || 0, now + PUSH_DASH_CARRY_STUN_MS);
    t.dashing = false;
    t.knockbackTimeLeft = 0;
    c.tickTimer += dt;
    while (c.tickTimer >= pd.tickInterval && !match.over) {
      c.tickTimer -= pd.tickInterval;
      applyDamage(match, t, pd.tickDamage, p.id, { chargeShooter: false, noLifesteal: true }); // 지속 피해는 기어 '흡수' 제외
      if (!t.alive) break;
    }
    if (t.alive) stillCarried.push(c);
    else if (t.carriedBy === p.id) t.carriedBy = null;
  }
  pd.carried = stillCarried;

  p.dashTimeLeft -= dt;
  if (blocked || p.dashTimeLeft <= 0) endPushDash(match, p); // 벽에 닿거나 돌진 시간이 끝나면 멈추고 모두 풀어줌
}

// 벽과 겹치지 않는 가장 가까운 자리를 찾는다 (쌈장 변신이 끝났을 때 벽 안이면 가까운 빈 곳으로 옮기는 데 사용)
function nearestFreePoint(walls, x, y) {
  for (let r = 0; r <= 480; r += 12) {
    const steps = r === 0 ? 1 : Math.max(8, Math.round((2 * Math.PI * r) / 24));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const cx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, x + Math.cos(a) * r));
      const cy = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, y + Math.sin(a) * r));
      if (!collidesWithWalls(walls, cx, cy, PLAYER_RADIUS + 2)) return { x: cx, y: cy };
    }
  }
  return randomSpawnPoint(walls);
}

// 꽈리의 쌈장 변신 종료: 상태를 풀고, 벽 안에서 끝났으면 가까운 빈 곳으로 옮긴다
function endSamjang(match, p) {
  p.samjang = false;
  p.leaping = false;
  if (p.alive && p.buffyGadgetSpeedMult > 1) p.buffyGadgetSpeedUntil = Date.now() + (p.buffyGadgetSpeedSec || 1.5) * 1000; // 버피(가젯, 꽈리): 변신이 끝나면 잠깐 이동속도 증가 (변신 중에는 이동속도가 고정이라 끝난 뒤부터 적용)
  if (p.stunnedUntil === p.samjangEndsAt) p.stunnedUntil = 0; // 변신 때문에 걸어둔 입력 차단만 해제 (다른 기절은 유지)
  if (p.alive && collidesWithWalls(match.walls, p.x, p.y, PLAYER_RADIUS)) {
    const f = nearestFreePoint(match.walls, p.x, p.y);
    p.x = f.x;
    p.y = f.y;
  }
}

// ===== 매치별 물리 처리 (한 틱 분량) =====
// ===== 짭새의 패시브: 몸 주위를 도는 원 =====
// 원 위치는 (서버시각 - t0) 로 계산하므로 클라이언트도 같은 식으로 그린다. 원이 대상에 닿는 순간 쿨타임 없이 즉시 피해 (원마다 따로, 닿은 채로 겹쳐 있는 동안은 중복 피해 없음).
function updateOrbits(match, now) {
  if (!match.orbitLast) match.orbitLast = {}; // 짭새별로 '지난번에 판정한 시각' (orbit 객체에 넣으면 매 틱 클라이언트로 전송되므로 따로 보관)
  for (const pid in match.players) {
    if (match.over) return;
    const p = match.players[pid];
    const o = p.orbit;
    if (!o || !p.alive || !p.basic || !p.basic.orbit) continue;
    const prevT = match.orbitLast[pid] !== undefined ? match.orbitLast[pid] : now - TICK_MS;
    match.orbitLast[pid] = now;
    if (o.active && o.until > 0 && now >= o.until) { o.active = false; o.hits = 0; o.until = 0; continue; } // 생긴 지 duration초가 지나면 원이 사라짐 (다시 기본공격을 need번 맞혀야 생김)
    if (!o.active) continue; // 기본공격을 충분히 적중시키기 전에는 원이 아직 없음
    if (p.leaping || p.airborneTimeLeft > 0) continue;
    const spec = p.basic.orbit; // 레벨에 따라 damage 가 커진 값
    const orbMul = hyperActiveOf(p) && p.hyper.orbitCountMultiplier ? p.hyper.orbitCountMultiplier : 1; // 하이퍼 차지 발동 중 원 개수 배율
    if (!match.orbitContact) match.orbitContact = {};
    const contact = match.orbitContact;
    // 원 하나가 대상에 '닿는 순간' 쿨타임 없이 즉시 피해 (닿은 채로 계속 겹쳐 있는 동안 매 틱 중복으로 때리지는 않고, 떨어졌다가 다시 닿으면 또 즉시 피해)
    const freshContact = (key) => { const fresh = now - (contact[key] || 0) > TICK_MS * 1.5; contact[key] = now; return fresh; };
    // 원은 1틱(50ms)에 약 14px 움직이고 적도 움직이므로, 틱 시각에서만 검사하면 스쳐 지나가는 적을 놓친다.
    // 지난 틱부터 지금까지를 ORBIT_SUBSTEPS 칸으로 나눠서 각 시각의 원 위치를 모두 검사한다 (지금 위치 기준으로 이어서 검사).
    const orbCount = Math.round(o.count * orbMul); // 하이퍼 차지 발동 중에는 원이 2배
    const fromT = Math.max(prevT, o.t0);
    const steps = now > fromT ? ORBIT_SUBSTEPS : 1;
    for (let s = 1; s <= steps; s++) {
      const tAt = steps === 1 ? now : fromT + ((now - fromT) * s) / steps;
      const baseAngle = (o.speed * (tAt - o.t0)) / 1000;
      for (let i = 0; i < orbCount; i++) {
        const ang = baseAngle + (Math.PI * 2 * i) / orbCount;
        const ox = p.x + Math.cos(ang) * o.radius;
        const oy = p.y + Math.sin(ang) * o.radius;
        for (const tid in match.players) {
          if (match.over) return;
          const t = match.players[tid];
          if (tid === pid || !t.alive) continue;
          if (!FRIENDLY_FIRE && t.team === p.team) continue;
          if (t.leaping || t.airborneTimeLeft > 0) continue;
          if (Math.hypot(t.x - ox, t.y - oy) >= PLAYER_RADIUS + o.orbRadius) continue;
          if (!freshContact(`${pid}:${tid}:${i}`)) continue;
          applyDamage(match, t, spec.damage, pid, { chargeShooter: true }); // 원에 맞아도 궁극기 충전
        }
        // 적 터렛(성스럽다 등)
        for (const turret of match.turrets) {
          if (!FRIENDLY_FIRE && turret.team === p.team) continue;
          if (Math.hypot(turret.x - ox, turret.y - oy) >= turret.radius + o.orbRadius) continue;
          if (!freshContact(`${pid}:t${turret.id}:${i}`)) continue;
          hurtObject(match, turret, spec.damage * getDamageMultiplier(p), p.id);
          chargeGauges(p);
        }
        match.turrets = match.turrets.filter((t) => t.hp > 0);
        // 보스
        for (const chicken of match.chickens) {
          if (!chicken.boss || chicken.hp <= 0 || chicken.team === p.team) continue;
          if (Math.hypot(chicken.x - ox, chicken.y - oy) >= chicken.radius + o.orbRadius) continue;
          if (!freshContact(`${pid}:c${chicken.id}:${i}`)) continue;
          hitChicken(match, chicken, spec.damage * getDamageMultiplier(p), p.id, { charge: true });
        }
        match.chickens = match.chickens.filter((c) => c.hp > 0);
      }
    }
  }
}

// 중간의 궁극기 '잡아 찢기' 진행: 손 뻗기(reach) -> 적 끌어오기(pull) -> 양손으로 찢기(tear)
// 손은 벽을 무시한다. 끌려오는 적도 벽을 뚫고 오며, 벽 안으로 들어가는 순간마다 한 번씩 wallSlamDamage 를 받는다.
// 중간과 붙잡힌 적은 매 틱 짧은 기절을 갱신해서(끝나면 0.15초 안에 풀림) 행동/이동이 서버 위치로 고정된다.
function releaseGrabbed(match, p, target) {
  if (!target) return;
  if (target.grabbedBy === p.id) target.grabbedBy = null;
  target.grabInWall = false;
  if (target.alive && collidesWithWalls(match.walls, target.x, target.y, PLAYER_RADIUS)) { // 벽 안에서 풀려나면 가까운 빈 자리로
    const spot = findFreeSpotNear(match.walls, target.x, target.y, 400);
    target.x = spot.x; target.y = spot.y;
  }
}
function updateGrabs(match, dt, now) {
  for (const pid in match.players) {
    const p = match.players[pid];
    const g = p.grab;
    if (!g) continue;
    const spec = p.ultimate || {};
    const target = g.targetId ? match.players[g.targetId] : null;
    if (!p.alive || match.over) { releaseGrabbed(match, p, target); p.grab = null; continue; }
    p.stunnedUntil = Math.max(p.stunnedUntil || 0, now + 150); // 사용하는 동안 중간은 움직이거나 다른 행동을 할 수 없음
    if (g.phase === 'reach') {
      const prevD = g.dist;
      g.dist = Math.min(g.maxDist, g.dist + g.handSpeed * dt);
      const cx = Math.cos(g.angle), cy = Math.sin(g.angle);
      const ax = p.x + cx * prevD, ay = p.y + cy * prevD;
      g.tipX = p.x + cx * g.dist; g.tipY = p.y + cy * g.dist;
      let best = null, bestT = Infinity;
      for (const eid in match.players) { // 손은 벽을 무시하고 직진: 이번 틱에 손이 지나간 선분에 닿는 첫 적을 잡는다
        const e = match.players[eid];
        if (eid === pid || !e.alive || e.team === p.team || e.invisible || e.leaping || e.airborneTimeLeft > 0 || e.grabbedBy || (e.invincibleUntil && now < e.invincibleUntil)) continue;
        const sx = g.tipX - ax, sy = g.tipY - ay;
        const len2 = sx * sx + sy * sy || 1;
        const tt = Math.max(0, Math.min(1, ((e.x - ax) * sx + (e.y - ay) * sy) / len2));
        if (Math.hypot(e.x - (ax + sx * tt), e.y - (ay + sy * tt)) <= PLAYER_RADIUS + 10 && tt < bestT) { best = e; bestT = tt; }
      }
      if (best) {
        g.phase = 'pull'; g.targetId = best.id; best.grabbedBy = p.id; best.grabInWall = false;
        best.dashing = false; best.knockbackTimeLeft = 0; best.windupUntil = 0; // 붙잡히면 하던 돌진/넉백/공격 준비는 끊김
        const dxp = best.x - p.x, dyp = best.y - p.y, dp = Math.hypot(dxp, dyp) || 1;
        const hold = PLAYER_RADIUS * 2 + 8; // 끌려와서 멈추는 자리: 중간 바로 앞 (벽 안이면 가까운 빈 자리로)
        const spot = findFreeSpotNear(match.walls, p.x + (dxp / dp) * hold, p.y + (dyp / dp) * hold, 160);
        g.destX = spot.x; g.destY = spot.y;
      } else if (g.dist >= g.maxDist) {
        p.grab = null; // 아무도 못 잡고 손이 끝까지 뻗었으면 끝 (궁극기는 이미 사용됨)
      }
      continue;
    }
    if (!target || !target.alive) { releaseGrabbed(match, p, target); p.grab = null; continue; }
    target.stunnedUntil = Math.max(target.stunnedUntil || 0, now + 150);
    target.lastServerControlAt = now;
    if (g.phase === 'pull') {
      const dx = g.destX - target.x, dy = g.destY - target.y;
      const d = Math.hypot(dx, dy);
      const step = g.pullSpeed * dt;
      if (d <= step) { target.x = g.destX; target.y = g.destY; g.phase = 'tear'; g.tearT = 0; }
      else { target.x += (dx / d) * step; target.y += (dy / d) * step; }
      g.tipX = target.x; g.tipY = target.y;
      const inWall = collidesWithWalls(match.walls, target.x, target.y, PLAYER_RADIUS);
      if (inWall && !target.grabInWall) { // 벽 안으로 들어가는 순간 한 번 박음 (벽 하나를 지나갈 때마다 1번)
        applyDamage(match, target, spec.wallSlamDamage || 1000, p.id, { chargeShooter: false });
        effectIdCounter += 1;
        match.effects.push({ id: effectIdCounter, type: 'wallSlam', x: target.x, y: target.y, angle: g.angle, ownerId: p.id, life: 0.5, maxLife: 0.5 });
      }
      target.grabInWall = inWall;
    } else if (g.phase === 'tear') {
      target.x = g.destX; target.y = g.destY;
      g.tearT += dt;
      if (g.tearT >= g.tearDuration) { // 찢는 모션이 끝나는 순간 피해
        applyDamage(match, target, spec.tearDamage || 2500, p.id, { chargeShooter: false });
        effectIdCounter += 1;
        match.effects.push({ id: effectIdCounter, type: 'tearBurst', x: target.x, y: target.y, angle: g.angle, ownerId: p.id, skin: p.skin === 'jungan_snowman' ? p.skin : null, hyper: !!(p.hasHyper && p.hyperUntil && Date.now() < p.hyperUntil), life: 0.9, maxLife: 0.9 });
        releaseGrabbed(match, p, target);
        p.grab = null;
      }
    }
  }
}

function updateMatch(match, dt, now) {
  updateStationRides(match, dt, now);
  updateRailFires(match, now);
  updateRopeSmashes(match);
  // 꽈리의 쌈장 변신: 정한 방향으로 직진 (벽은 통과하지만 맵 끝은 넘지 못함). 시간이 다 되면 변신이 풀림
  for (const pid in match.players) {
    const p = match.players[pid];
    if (!p.samjang) continue;
    if (!p.alive) { endSamjang(match, p); continue; }
    p.samjangTimeLeft -= dt;
    const step = (p.samjangSpeed || 260) * dt;
    p.x = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, p.x + p.samjangDirX * step));
    p.y = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, p.y + p.samjangDirY * step));
    if (p.samjangTimeLeft <= 0) endSamjang(match, p);
  }

  // 모카의 도약 강습: 벽을 무시하고 시작점 -> 착지점으로 직선 이동하다가, 시간이 다 되면 착지하면서 주변 적에게 피해
  for (const pid in match.players) {
    if (match.over) break;
    const p = match.players[pid];
    if (!p.leaping || p.samjang) continue; // 쌈장 변신(samjang)은 위에서 따로 처리
    if (!p.alive) { p.leaping = false; p.leapNoLand = false; p.leapChargesUlt = false; continue; }

    p.leapTimeLeft -= dt;
    const t = Math.min(1, 1 - Math.max(0, p.leapTimeLeft) / (p.leapTotal || 0.4));
    p.x = p.leapStartX + (p.leapTargetX - p.leapStartX) * t;
    p.y = p.leapStartY + (p.leapTargetY - p.leapStartY) * t;
    if (p.leapTimeLeft > 0) continue;

    // 착지
    p.x = p.leapTargetX;
    p.y = p.leapTargetY;
    p.leaping = false;
    const leapCharge = !!p.leapChargesUlt; // 기본공격 점프(민물고기)의 착지 피해는 궁극기 게이지를 채움 (가젯/궁극기 점프는 채우지 않음)
    p.leapChargesUlt = false;
    if (p.leapIsUlt && p.starUltSpeedMult > 1) p.starUltSpeedUntil = Date.now() + p.starUltSpeedSec * 1000; // 스타파워(마정원 '착지 질주'): 착지한 순간부터 이동속도 증가
    if (p.stunnedUntil === p.leapEndsAt) p.stunnedUntil = 0; // 점프 때문에 걸어둔 입력 차단만 해제 (다른 기절은 유지)
    if (p.leapNoLand) { p.leapNoLand = false; continue; } // 구지: 착지 피해/연출 없음 (폭탄은 이미 출발 지점에 남겨둠)

    effectIdCounter += 1;
    const landSkinVisual = skinVisual(p, 'leapLand'); // 스킨이 있으면 착지 연출이 바뀜 (모카 섀도우). 스킨이 없으면 'leapLand' 그대로라서 기본 연출
    const landVisual = landSkinVisual !== 'leapLand' ? landSkinVisual : (p.leapStun > 0 ? 'shoot' : undefined);
    const landLife = landVisual === 'giftBlastHyper' ? 1.6 : landVisual === 'giftBlast' ? 1.0 : landVisual === 'devilBlast' ? 0.85 : landVisual === 'chefLand' ? 0.95 : (landVisual === 'goldenBlast' ? 0.9 : (landVisual === 'shoot' ? 0.6 : (landVisual ? 0.7 : EFFECT_LIFETIME)));
    match.effects.push({ id: effectIdCounter, type: 'leapLand', visual: landVisual, x: p.x, y: p.y, radius: p.leapRadius, life: landLife, maxLife: landVisual ? landLife : undefined });

    const ultSlow = p.leapIsUlt ? p.leapUltSlow : null; // 하이퍼 차지 궁극기: 착지 지점에서 radius(px) 안의 적 이동속도 감소
    p.leapUltSlow = null;
    if (ultSlow) {
      for (const tid in match.players) {
        if (tid === pid) continue;
        const target = match.players[tid];
        if (!target.alive || (!FRIENDLY_FIRE && target.team === p.team)) continue;
        if (target.invincibleUntil && Date.now() < target.invincibleUntil) continue;
        if (Math.hypot(target.x - p.x, target.y - p.y) > ultSlow.radius) continue;
        target.slowMult = Math.min(ultSlow.mult, (target.slowUntil && Date.now() < target.slowUntil && target.slowMult) || 1);
        target.slowUntil = Math.max(target.slowUntil || 0, Date.now() + ultSlow.sec * 1000);
      }
    }
    let landedHit = false; // 이번 착지로 적을 한 명이라도 맞혔는지
    for (const tid in match.players) {
      if (tid === pid) continue;
      const target = match.players[tid];
      if (!target.alive) continue;
      if (!FRIENDLY_FIRE && target.team === p.team) continue;
      const landDist = Math.hypot(target.x - p.x, target.y - p.y);
      if (landDist < PLAYER_RADIUS + p.leapRadius) {
        landedHit = true;
        const directHit = p.leapDirectDamage > 0 && landDist <= p.leapDirectRadius; // 착지 지점에 정확히 있던 적
        const strikeExtra = stealthStrikeExtra(target, p.leapStealthPct); // 기본 피해를 주기 전의 현재 체력 기준
        applyDamage(match, target, directHit ? p.leapDirectDamage : p.leapDamage, pid, { chargeShooter: leapCharge });
        applyStealthStrike(match, p, target, strikeExtra);
        if (match.over) break;
        // 스타파워(마정원 '탄약 파괴'): 궁극기에 맞은 적은 탄창을 잃음 (살아 있고 무적이 아닐 때, 탄창이 있는 캐릭터만)
        if (p.leapIsUlt && p.starUltAmmoLoss > 0 && target.alive && target.maxAmmo > 0 && !(target.invincibleUntil && Date.now() < target.invincibleUntil)) target.ammo = Math.max(0, (target.ammo || 0) - p.starUltAmmoLoss);
        // 기절 (나이의 슛): 무적/공중에 있는 대상은 제외. 기절 시간은 기존 기절과 겹치면 더 긴 쪽을 유지
        if (p.leapStun > 0 && target.alive && !target.leaping && !(target.invincibleUntil && Date.now() < target.invincibleUntil)) {
          target.stunnedUntil = Math.max(target.stunnedUntil || 0, Date.now() + p.leapStun * 1000);
        }
        // 밀쳐내기(진우Park): 착지 지점 바깥쪽으로 날려보냄 (무적이면 밀리지 않음). 실제 이동은 넉백 처리 루프가 수행
        if (p.leapKnockback > 0 && !directHit && target.alive && !(target.invincibleUntil && Date.now() < target.invincibleUntil)) {
          let kx = target.x - p.x;
          let ky = target.y - p.y;
          const kd = Math.hypot(kx, ky);
          if (kd > 0.001) { kx /= kd; ky /= kd; } else { kx = Math.cos(p.angle); ky = Math.sin(p.angle); }
          target.knockbackDirX = kx;
          target.knockbackDirY = ky;
          target.knockbackDistance = p.leapKnockback;
          target.knockbackTimeLeft = KNOCKBACK_DURATION;
          target.knockbackTotalTime = KNOCKBACK_DURATION;
        }
      }
    }
    // 버피(하이퍼차지, 진우Park): 궁극기가 적에게 맞으면 즉시 궁극기 게이지 충전 (최대치를 넘지 않음)
    if (landedHit && leapCharge) buffyBasicHitHeal(match, p); // 버피(기본공격, 보들보들 민물고기): 점프 착지가 적을 맞히면 회복
    if (landedHit && p.leapIsUlt && p.ultimate && p.ultimate.hitUltCharge > 0 && p.alive) p.ultimateCharge = Math.min(p.ultMaxCharge || 100, (p.ultimateCharge || 0) + p.ultimate.hitUltCharge); // 마정원: 궁극기가 적에게 맞으면 궁극기 게이지 즉시 충전
    if (landedHit && p.leapIsUlt && p.buffyUltHitCharge > 0 && p.alive) p.ultimateCharge = Math.min(p.ultMaxCharge || 100, (p.ultimateCharge || 0) + p.buffyUltHitCharge);
    // 버피(가젯, 시스템): 가젯(점프 강타)으로 적을 맞히면 즉시 궁극기 게이지 충전
    if (landedHit && !p.leapIsUlt && p.buffyGadgetUltCharge > 0 && p.alive) p.ultimateCharge = Math.min(p.ultMaxCharge || 100, (p.ultimateCharge || 0) + p.buffyGadgetUltCharge);
    if (match.over) break;

    // 적 터렛/닭도 착지 범위 안에 있으면 피해를 입는다
    const mult = getDamageMultiplier(p);
    for (const turret of match.turrets) {
      if (turret.team === p.team) continue;
      if (Math.hypot(turret.x - p.x, turret.y - p.y) < turret.radius + p.leapRadius) hurtObject(match, turret, p.leapDamage * mult, p.id);
    }
    match.turrets = match.turrets.filter((t2) => t2.hp > 0);
    for (const chicken of match.chickens) {
      if (chicken.team === p.team) continue;
      if (Math.hypot(chicken.x - p.x, chicken.y - p.y) < chicken.radius + p.leapRadius) hitChicken(match, chicken, p.leapDamage * mult, p.id);
    }
    match.chickens = match.chickens.filter((c2) => c2.hp > 0);
  }

  updateOrbits(match, now); // 짭새의 도는 원

  // 변기통의 돌진 궁극기 처리: 서버가 매 틱마다 위치를 직접 이동시키고, 벽/적과의 충돌을 판정한다
  for (const pid in match.players) {
    if (match.over) break;
    const p = match.players[pid];
    if (!p.dashing) { if (p.pushDash) p.pushDash = null; if (p.dashLaunch) p.dashLaunch = null; if (p.chainDash) p.chainDash = null; p.bounceDash = null; continue; } // 다른 효과로 돌진이 끊긴 미지의 돌: 밀기 상태 정리 (밀려가던 적은 기절이 곧 풀림)
    if (p.pushDash) { updatePushDash(match, p, dt, now); continue; } // 미지의 돌의 바위 돌진은 별도 처리
    if (!p.alive) { p.dashing = false; p.dashReturn = null; p.dashReturning = false; p.chainDash = null; continue; }
    if (p.bounceDash) { updateBounceDash(match, p, dt); continue; }
    if (p.chainDash) { updateChainDash(match, p, dt, now); continue; } // 해물파전의 연쇄 돌진은 별도 처리

    const ult = p.ultimate;
    // 자연스러운 돌진: 일정한 속도로 갑자기 멈추지 않고, 처음엔 빠르다가 점점 느려지며 멈춘다(ease-out).
    // 속도 곡선 v(t)=v0*(1.636*남은비율+0.182)의 평균이 v0라서 총 이동 거리(속도x시간)는 기존과 같다.
    // 또 마지막 틱이 한 틱 분량 전체를 가버려 목표보다 더 가는 일이 없도록, 마지막 틱은 남은 시간만큼만 이동한다.
    const dashTotalTime = p.dashTotal > 0 ? p.dashTotal : Math.max(0.001, p.dashTimeLeft);
    const dashFrac = Math.max(0, Math.min(1, p.dashTimeLeft / dashTotalTime));
    const dashEase = 1.636 * dashFrac + 0.182;
    const stepDt = Math.min(dt, Math.max(0, p.dashTimeLeft));
    const step = (p.dashSpeed || ult.speed || 0) * dashEase * stepDt;
    // 한 틱 이동량이 크므로(빠른 돌진) 5px 이하의 작은 걸음으로 나눠서 이동한다.
    // 그래야 벽 앞에서 한 걸음 분량이 막혀도 벽에 닿기 직전까지는 가고, 벽을 통과하지도 않는다.
    const subSteps = Math.max(1, Math.ceil(step / 5));
    const subX = (p.dashDirX * step) / subSteps;
    const subY = (p.dashDirY * step) / subSteps;
    let blockedByWall = false;
    let moved = false;
    for (let i = 0; i < subSteps; i++) {
      const nx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, p.x + subX));
      const ny = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, p.y + subY));
      const dashWalls = wallsFor(match, p);
      if (!collidesWithWalls(dashWalls, nx, p.y, PLAYER_RADIUS)) { if (nx !== p.x) moved = true; p.x = nx; } else blockedByWall = true;
      if (!collidesWithWalls(dashWalls, p.x, ny, PLAYER_RADIUS)) { if (ny !== p.y) moved = true; p.y = ny; } else blockedByWall = true;

      // 관통 돌진: 적과 닿아도 멈추지 않고 그대로 지나가며, 지나가는 길에 닿은 적마다 한 번씩 피해(+기절)를 준다.
      // 한 틱 동안 꽤 멀리 가기 때문에 틱 끝 위치만 보면 적을 건너뛸 수 있어서, 조금씩 이동할 때마다 판정한다.
      if (!p.dashHarmless) {
        if (!p.dashHitIds) p.dashHitIds = [];
        for (const tid in match.players) {
          if (match.over) break;
          const target = match.players[tid];
          if (tid === pid || !target.alive) continue;
          if (!FRIENDLY_FIRE && target.team === p.team) continue;
          if (target.leaping || target.airborneTimeLeft > 0) continue; // 공중에 있는 대상은 지나쳐도 맞지 않음
          if (p.dashHitIds.includes(tid)) continue; // 이번 돌진에서 이미 맞힌 대상
          const ddx = target.x - p.x;
          const ddy = target.y - p.y;
          if (Math.sqrt(ddx * ddx + ddy * ddy) < PLAYER_RADIUS * 2) {
            p.dashHitIds.push(tid);
            const strikeExtra = stealthStrikeExtra(target, p.dashStealthPct); // 기본 피해를 주기 전의 현재 체력 기준
            applyDamage(match, target, p.dashDamage, pid, { chargeShooter: !!p.dashCharge, chain: !!p.dashCharge && p.gearChainOn });
            if (p.dashCharge && p.dashHitIds.length === 1) buffyBasicHitHeal(match, p); // 버피(기본공격, 보들보들 민물고기): 돌진이 처음 적을 맞힌 순간 회복
            applyStealthStrike(match, p, target, strikeExtra);
            if (!match.over && p.dashStun > 0 && !(target.invincibleUntil && now < target.invincibleUntil)) target.stunnedUntil = now + p.dashStun * 1000;
            // 마정원의 가젯: 충돌 피해를 준 뒤 살아 있으면 하늘로 띄움 (착지할 때 landDamage 피해. 무적이면 띄워지지 않음)
            if (p.dashLaunch && !p.dashLaunch.charged && p.dashLaunch.hitUltCharge > 0 && p.alive) { p.dashLaunch.charged = true; p.ultimateCharge = Math.min(p.ultMaxCharge || 100, (p.ultimateCharge || 0) + p.dashLaunch.hitUltCharge); } // 마정원: 가젯이 적에게 적중하면 궁극기 게이지 충전 (한 번 사용에 1번)
            if (p.dashLaunch && !match.over && target.alive) launchTarget(match, target, { launchDuration: p.dashLaunch.launchDuration, landDamage: p.dashLaunch.landDamage, landStun: 0, ownerId: pid });
          }
        }
      }

      // 기본공격 돌진(꽈리): 지나가는 길에 있는 적 터렛(성스럽다의 저격 터렛, 문지기 모드의 문 포함)도 한 번씩 때린다
      if (!p.dashHarmless && p.dashCharge && !match.over) {
        if (!p.dashHitIds) p.dashHitIds = [];
        for (const turret of match.turrets) {
          if (!FRIENDLY_FIRE && turret.team === p.team) continue;
          const tKey = `t${turret.id}`;
          if (p.dashHitIds.includes(tKey)) continue;
          if (Math.hypot(turret.x - p.x, turret.y - p.y) < turret.radius + PLAYER_RADIUS) {
            p.dashHitIds.push(tKey);
            hurtObject(match, turret, p.dashDamage * getDamageMultiplier(p), p.id);
          }
        }
        match.turrets = match.turrets.filter((t) => t.hp > 0);
        // 보스도 돌진으로 한 번씩 때린다 (흡수 기어/하이퍼 충전도 일반 돌진 적중처럼 적용). 일반 닭은 예전처럼 영향 없음
        for (const chicken of match.chickens) {
          if (!chicken.boss || chicken.hp <= 0 || chicken.team === p.team) continue;
          const cKey = `c${chicken.id}`;
          if (p.dashHitIds.includes(cKey)) continue;
          if (Math.hypot(chicken.x - p.x, chicken.y - p.y) < chicken.radius + PLAYER_RADIUS) {
            p.dashHitIds.push(cKey);
            hitChicken(match, chicken, p.dashDamage * getDamageMultiplier(p), p.id, { charge: !!p.dashCharge });
          }
        }
        match.chickens = match.chickens.filter((c) => c.hp > 0);
      }

      // 벽에 닿으면 벽을 따라 미끄러지거나 튕겨나가지 않고, 닿은 그 자리에서 그대로 멈춘다
      if (blockedByWall) break;
    }

    p.dashTimeLeft -= dt;

    // 가젯 돌진(질주) / 시스템 돌진: 피해/기절 없이 이동만 한다. 적과 부딪혀도 통과하고,
    // 벽에 막히거나 시간이 끝나면 종료
    if (p.dashHarmless) {
      if (blockedByWall || !moved || p.dashTimeLeft <= 0) p.dashing = false; // 벽에 닿으면 즉시 멈춤 (미끄러지지 않음)
      continue;
    }

    // 관통 돌진은 적에게 닿아도 멈추지 않는다. 벽에 막히거나 돌진 시간이 끝나면 종료
    if (blockedByWall || p.dashTimeLeft <= 0) {
      p.dashing = false;
      if (!p.dashReturning && !p.dashReturn && p.buffyDashGuardSec > 0 && p.alive) p.buffyDashGuardUntil = Date.now() + p.buffyDashGuardSec * 1000; // 버피(기본공격, 꽈리): 돌진이 끝나면 잠깐 받는 피해 감소
      if (p.dashReturning) {
        // 돌아오는 돌진이 끝남: 출발했던 자리에 정확히 서도록 맞춤
        p.dashReturning = false;
        const rt = p.dashReturnTarget;
        p.dashReturnTarget = null;
        if (rt && Math.hypot(rt.x - p.x, rt.y - p.y) < 40 && !collidesWithWalls(match.walls, rt.x, rt.y, PLAYER_RADIUS)) { p.x = rt.x; p.y = rt.y; }
      } else if (p.dashReturn) {
        // 하이퍼 차지 궁극기: 나아가는 돌진이 끝났으니, 출발했던 자리를 향해 다시 돌진 (맞힌 적 목록을 비워서 돌아오는 길에 한 번 더 맞힐 수 있음)
        const rt = p.dashReturn;
        p.dashReturn = null;
        const rdx = rt.x - p.x;
        const rdy = rt.y - p.y;
        const rdist = Math.hypot(rdx, rdy);
        if (rdist > 8) {
          const sp = (p.dashSpeed || ult.speed || 1400) * ((p.hyper && p.hyper.dashReturnSpeedMultiplier) || 1); // 돌아올 때는 더 빠르게
          p.dashSpeed = sp; // 돌아오는 동안의 이동 속도 (속도 곡선 계산에 쓰임)
          p.dashing = true;
          p.dashReturning = true;
          p.dashReturnTarget = rt;
          p.dashDirX = rdx / rdist;
          p.dashDirY = rdy / rdist;
          p.dashTimeLeft = Math.max(0.05, rdist / sp); // 속도 곡선의 평균이 sp 이므로 시간 = 거리 / 속도
          p.dashTotal = p.dashTimeLeft;
          p.dashHitIds = [];
        }
      }
    }
  }

  // 넉백(밀쳐냄) 처리: 등감속 운동으로 처음엔 빠르게 날아가다가 점점 느려지며 목표 거리만큼 이동 후 멈춘다
  // (한 틱에 순간이동시키면 부자연스러워 보이므로, KNOCKBACK_DURATION 동안 여러 틱에 걸쳐 나눠서 이동시킴)
  for (const pid in match.players) {
    const p = match.players[pid];
    if (updateBuffyHop(match, p, dt)) continue;
    if (!p.knockbackTimeLeft || p.knockbackTimeLeft <= 0) continue;
    if (!p.alive) { p.knockbackTimeLeft = 0; continue; }

    // 등감속 공식: 평균 속도 = 거리/시간 이므로, 초기 속도(v0)는 그 2배. 남은 시간 비율만큼 현재 속도를 계산
    const v0 = (2 * p.knockbackDistance) / p.knockbackTotalTime;
    const speed = v0 * (p.knockbackTimeLeft / p.knockbackTotalTime);
    const step = speed * dt;

    const nx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, p.x + p.knockbackDirX * step));
    const ny = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, p.y + p.knockbackDirY * step));

    let blockedByWall2 = false;
    const knockWalls = wallsFor(match, p);
    if (!collidesWithWalls(knockWalls, nx, p.y, PLAYER_RADIUS)) p.x = nx; else blockedByWall2 = true;
    if (!collidesWithWalls(knockWalls, p.x, ny, PLAYER_RADIUS)) p.y = ny; else blockedByWall2 = true;

    p.knockbackTimeLeft -= dt;
    if (blockedByWall2) p.knockbackTimeLeft = 0; // 벽에 부딪히면 그 자리에서 멈춤
  }

  // 하이퍼 벽 통과(원효대사) 종료 처리: 끝났을 때 벽 안에 끼어 있으면 가장 가까운 빈 자리로 밀어냄
  for (const pid in match.players) {
    const p = match.players[pid];
    const passing = !!(p.wallPassUntil && now < p.wallPassUntil && p.alive);
    if (p.wallPass && !passing && p.alive && collidesWithWalls(match.walls, p.x, p.y, PLAYER_RADIUS)) {
      let best = null;
      for (let r = 6; r <= 400 && !best; r += 6) {
        const steps = Math.max(8, Math.round(r / 4));
        for (let k = 0; k < steps; k++) {
          const a = (k / steps) * Math.PI * 2;
          const cx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, p.x + Math.cos(a) * r));
          const cy = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, p.y + Math.sin(a) * r));
          if (!collidesWithWalls(match.walls, cx, cy, PLAYER_RADIUS)) { best = { x: cx, y: cy }; break; }
        }
      }
      if (best) { p.ejecting = true; p.ejectX = best.x; p.ejectY = best.y; }
    }
    if (!passing && p.wallPassUntil && now >= p.wallPassUntil) p.wallPassUntil = 0;
    p.wallPass = passing;
    if (p.ejecting) {
      if (!p.alive) { p.ejecting = false; continue; }
      const dx = p.ejectX - p.x, dy = p.ejectY - p.y;
      const d = Math.hypot(dx, dy);
      const step = 360 * dt; // 벽을 무시하고 초당 360px 로 밀려 나옴
      if (d <= step) { p.x = p.ejectX; p.y = p.ejectY; p.ejecting = false; }
      else { p.x += (dx / d) * step; p.y += (dy / d) * step; }
      p.lastServerControlAt = Date.now();
    }
  }

  // 토템(달걀귀신 궁극기) 오라: 살아있는 아군 토템 반경 안의 플레이어는 공격력 증가 (가장 큰 값 하나만 적용)
  {
    const totems = match.turrets.filter((t) => t.isTotem && t.hp > 0);
    for (const q of Object.values(match.players)) {
      let bonus = 0;
      if (totems.length && q.alive) {
        for (const t of totems) {
          if (t.team !== q.team) continue;
          if (Math.hypot(t.x - q.x, t.y - q.y) <= t.auraRadius && t.damageBonus > bonus) bonus = t.damageBonus;
        }
      }
      q.totemDamageMult = 1 + bonus;
    }
  }

  // 터렛(성스럽다 궁극기) AI: 사거리 안에서 가장 가까운 적을 자동으로 조준해 주기적으로 총알을 발사
  for (const turret of match.turrets) {
    if (match.over) break;
    if (turret.isGate || turret.isBox || turret.isTotem) continue; // 문지기 모드의 문/쏘우다운 상자는 공격하지 않음 (맞기만 함)
    // 주인이 하이퍼 차지 발동 중이면 (성스럽다) 이 터렛의 사거리가 늘어나고 연사속도가 빨라짐 - 발동 전에 설치한 터렛도 발동 중에는 똑같이 적용
    const turretOwner = match.players[turret.ownerId];
    const turretHyper = turretOwner && turretOwner.hasHyper && turretOwner.hyper && turretOwner.hyperUntil && Date.now() < turretOwner.hyperUntil ? turretOwner.hyper : null;
    const turretFireInterval = turretHyper && turretHyper.turretFireInterval ? turretHyper.turretFireInterval : turret.fireInterval;
    turret.fireCooldown -= dt;
    if (turret.fireCooldown > turretFireInterval) turret.fireCooldown = turretFireInterval; // 발동 직전에 쏜 터렛도 남은 대기시간이 새 연사속도를 넘지 않게 (발동 즉시 빨라짐)
    if (turret.fireCooldown > 0) continue;
    const turretRangeMult = turretHyper && turretHyper.rangeMultiplier ? turretHyper.rangeMultiplier : 1;
    const turretBounce = !!(turretHyper && turretHyper.turretBulletBounce);
    const turretSpeedMult = turretHyper && turretHyper.turretBulletSpeedMultiplier ? turretHyper.turretBulletSpeedMultiplier : 1; // 하이퍼 차지(성스럽다): 터렛 탄속 증가
    const turretRange = turret.range * turretRangeMult;

    let nearest = null;
    let nearestDist = Infinity;
    for (const pid in match.players) {
      const target = match.players[pid];
      if (!target.alive) continue;
      if (!FRIENDLY_FIRE && target.team === turret.team) continue;
      if (isHiddenFromEnemy(match.bushes, target, turret)) continue; // 덤불/은신으로 숨은 적은 터렛도 조준하지 못함

      const ddx = target.x - turret.x;
      const ddy = target.y - turret.y;
      const ddist = Math.sqrt(ddx * ddx + ddy * ddy);
      if (ddist <= turretRange && ddist < nearestDist) {
        nearestDist = ddist;
        nearest = target;
      }
    }
    // 문지기 모드: 사거리 안에 적 플레이어가 없으면 사거리 안의 상대 팀 문을 대신 공격한다 (문도 터렛처럼 총알에 맞는 구조물)
    if (!nearest && match.gates) {
      for (const g of Object.values(match.gates)) {
        if (!g || g.hp <= 0 || g.team === turret.team) continue;
        const gd = Math.hypot(g.x - turret.x, g.y - turret.y);
        if (gd <= turretRange + g.radius && gd < nearestDist) { nearestDist = gd; nearest = g; }
      }
    }
    if (!nearest) continue;

    const ndx = nearest.x - turret.x;
    const ndy = nearest.y - turret.y;
    const ndist = Math.sqrt(ndx * ndx + ndy * ndy) || 1;

    bulletIdCounter += 1;
    match.bullets.push({
      id: bulletIdCounter,
      x: turret.x + (ndx / ndist) * (turret.radius + 5),
      y: turret.y + (ndy / ndist) * (turret.radius + 5),
      sweep: true,
      prevX: turret.x,
      prevY: turret.y,
      vx: (ndx / ndist) * turret.bulletSpeed * turretSpeedMult,
      vy: (ndy / ndist) * turret.bulletSpeed * turretSpeedMult,
      ownerId: turret.ownerId,
      team: turret.team,
      life: (turret.bulletLifetime * turretRangeMult) / turretSpeedMult, // 사거리 배율만큼 더 오래 날아감 (탄속이 빨라진 만큼 시간을 줄여서 날아가는 거리는 그대로)
      damage: turret.damage,
      radius: turret.bulletRadius * (turretHyper && turretOwner.buffyHyperProjRadiusMult ? turretOwner.buffyHyperProjRadiusMult : 1), // 버피(하이퍼차지): 발동 중 투사체 크기 증가
      isUltimate: true,
      visual: 'sniperBullet',
      pierceWalls: turretBounce, // 튕기는 총알은 '벽에 닿아 멈춤' 판정을 건너뛰고 대신 직접 튕김 처리 (성스럽다의 칼과 같은 방식)
      wallBounce: turretBounce,  // true면 벽/맵 끝에 튕김 (적에게 맞으면 사라짐)
    });
    turret.fireCooldown = turretFireInterval;
  }

  // 닭(엑헤 궁극기) AI: 가장 가까운 적(플레이어/터렛/적 닭)을 자동으로 추격하고, 닿으면 주기적으로 공격한다
  // 추격할 적이 없으면 주인 곁을 따라다닌다
  for (const chicken of match.chickens) {
    if (match.over) break;
    if (chicken.boss) continue; // 보스는 updateBoss 가 따로 움직임
    chicken.life -= dt;
    if (chicken.attackCooldown > 0) chicken.attackCooldown -= dt;
    if (chicken.peckTimer > 0) chicken.peckTimer -= dt;
    if (chicken.life <= 0 || chicken.hp <= 0) continue;
    if (chicken.kamikaze) { updateKamikazeBomb(match, chicken, dt); continue; } // 맥심의 추격 폭탄

    const owner = match.players[chicken.ownerId];
    let target = null;
    let targetKind = null;
    let targetRadius = 0;
    let nearestDist = Infinity;

    for (const pid in match.players) {
      const t = match.players[pid];
      if (!t.alive) continue;
      if (t.team === chicken.team) continue;
      if (isHiddenFromEnemy(match.bushes, t, chicken)) continue; // 덤불/은신으로 숨은 적은 닭도 찾지 못함
      const d = Math.hypot(t.x - chicken.x, t.y - chicken.y);
      if (d <= chicken.chaseRange && d < nearestDist) { nearestDist = d; target = t; targetKind = 'player'; targetRadius = PLAYER_RADIUS; }
    }
    for (const t of match.turrets) {
      if (t.team === chicken.team) continue;
      const d = Math.hypot(t.x - chicken.x, t.y - chicken.y);
      if (d <= chicken.chaseRange && d < nearestDist) { nearestDist = d; target = t; targetKind = 'turret'; targetRadius = t.radius; }
    }
    for (const t of match.chickens) {
      if (t.team === chicken.team || t.hp <= 0 || t.life <= 0) continue;
      const d = Math.hypot(t.x - chicken.x, t.y - chicken.y);
      if (d <= chicken.chaseRange && d < nearestDist) { nearestDist = d; target = t; targetKind = 'chicken'; targetRadius = t.radius; }
    }

    if (target) {
      const reach = chicken.attackRange + chicken.radius + targetRadius;
      const dx = target.x - chicken.x;
      const dy = target.y - chicken.y;
      const dist = Math.hypot(dx, dy) || 1;

      if (chicken.retreatTimeLeft > 0) {
        // 돌격 직후: 적에게서 잠깐 물러나 거리를 벌린다 (그래야 다음 돌격이 매번 진짜 '돌진'이 됨)
        chicken.retreatTimeLeft -= dt;
        moveChicken(match, chicken, -dx / dist, -dy / dist, chicken.retreatSpeed * dt);
        continue;
      }

      // 돌격 준비가 되었고(쿨타임 종료) 적이 돌격 사거리 안에 있으면 돌격 시작
      if (!chicken.charging && chicken.attackCooldown <= 0 && dist <= chicken.chargeRange) {
        chicken.charging = true;
        chicken.chargeTimeLeft = chicken.chargeMaxTime;
      }

      if (chicken.charging) {
        // 돌격 중: 매우 빠른 속도로 목표를 향해 직진 (목표를 지나치지 않도록 남은 거리까지만 이동)
        chicken.chargeTimeLeft -= dt;
        let hit = dist <= reach;
        let blocked = false;
        if (!hit) {
          const step = Math.min(chicken.chargeSpeed * dt, dist - reach + 1);
          const bx = chicken.x, by = chicken.y;
          moveChicken(match, chicken, dx / dist, dy / dist, step);
          blocked = Math.hypot(chicken.x - bx, chicken.y - by) < step * 0.3; // 벽에 막힘
          hit = Math.hypot(target.x - chicken.x, target.y - chicken.y) <= reach;
        }

        if (hit) {
          // 적과 부딪히면 돌격 대미지를 주고 돌격 종료 (대미지는 공격력 증가 효과도 적용)
          chicken.charging = false;
          const chickenOwner = match.players[chicken.ownerId];
          const chickenAtkSpeed = chickenOwner && chickenOwner.hasHyper && chickenOwner.hyper && chickenOwner.hyper.ultimateSummonAttackSpeedMultiplier && chickenOwner.hyperUntil && Date.now() < chickenOwner.hyperUntil ? chickenOwner.hyper.ultimateSummonAttackSpeedMultiplier : 1; // 엑헤 하이퍼 차지 발동 중에는 닭의 공격 속도 증가
          chicken.attackCooldown = chicken.attackInterval / chickenAtkSpeed; // 이 시간이 지나야 다음 돌격 가능 (돌격 간격)
          chicken.retreatTimeLeft = chicken.retreatTime;   // 부딪힌 뒤 잠깐 뒤로 물러남
          chicken.peckTimer = 0.15;
          const dmg = chicken.damage;
          if (targetKind === 'player') {
            applyDamage(match, target, dmg, chicken.ownerId, { chargeShooter: false });
          } else {
            hitChicken(match, target, dmg * getDamageMultiplier(owner), chicken.ownerId);
          }
        } else if (blocked || chicken.chargeTimeLeft <= 0) {
          // 돌격이 벽에 막히거나 시간 내에 못 맞췄으면 짧게 쉬었다가 다시 시도
          chicken.charging = false;
          chicken.attackCooldown = Math.max(chicken.attackCooldown, 0.4);
        }
      } else {
        // 돌격 대기 중에는 평상시 속도로 추격하되, 돌격 쿨타임 중에는 적에게 딱 붙지 않고
        // 돌진 거리를 확보할 수 있는 간격(chargeRange의 60%)에서 멈춰 기다린다
        const stopDist = chicken.attackCooldown > 0 ? Math.max(reach, chicken.chargeRange * 0.6) : reach;
        if (dist > stopDist) {
          const step = Math.min(chicken.moveSpeed * dt, dist - stopDist + 1);
          moveChicken(match, chicken, dx / dist, dy / dist, step);
        }
      }
    } else if (chicken.charging) {
      chicken.charging = false; // 돌격 중 목표가 사라짐(죽음/은신/덤불)
      chicken.attackCooldown = Math.max(chicken.attackCooldown, 0.4);
    } else if (owner && owner.alive) {
      const dx = owner.x - chicken.x;
      const dy = owner.y - chicken.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 90) moveChicken(match, chicken, dx / dist, dy / dist, Math.min(chicken.moveSpeed * dt, dist - 90));
    }
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);
  match.chickens = match.chickens.filter((c) => c.hp > 0 && c.life > 0);

  // 총알 이동
  const bulletDt = dt * (match.modBulletSpeed || 1); // 랜덤 모드(가속): 탄이 빨리 움직이고 수명도 같은 비율로 줄어 사거리는 그대로
  for (const b of match.bullets) {
    if (b.sweep) {
      if (b.fresh) { b.prevX = b.originX; b.prevY = b.originY; b.fresh = false; } // 첫 틱: 발사한 사람 위치부터 판정 (근접 적/얇은 벽 통과 방지)
      else { b.prevX = b.x; b.prevY = b.y; }
    }
    if (b.bounce || b.wallBounce) {
      moveBouncingBullet(match, b, bulletDt); // 하이퍼 차지 꽈리의 고추: 벽에 튕김
    } else if (b.waveAmp) {
      moveWavyBullet(b, bulletDt); // 근수니의 가시: 구불구불한 궤도
    } else if (b.rampMax > 1) {
      // 스타파워(지기 '가속 구슬'): 날아간 거리에 비례해서 속도가 1배 -> rampMax 배로 점점 빨라짐. 사거리(rampRange)를 다 날아가면 사라짐
      const flown = Math.hypot(b.x - b.originX, b.y - b.originY);
      const f = 1 + (b.rampMax - 1) * Math.min(1, flown / Math.max(1, b.rampRange));
      b.x += b.vx * f * bulletDt;
      b.y += b.vy * f * bulletDt;
      if (Math.hypot(b.x - b.originX, b.y - b.originY) >= b.rampRange) b.life = 0;
    } else {
      if (b.homing) steerHomingBullet(match, b, bulletDt);
      b.x += b.vx * bulletDt;
      b.y += b.vy * bulletDt;
    }
    b.life -= bulletDt;
    if (b.boomerang) updateBoomerang(match, b, bulletDt);
    if (b.lob) {
      // 포물선 투척(나이의 실내화): 지면 위치를 시작점에서 착지점까지 직선 보간 (높이는 클라이언트가 그림)
      const t = 1 - Math.max(0, b.life) / b.maxLife;
      b.x = b.startX + (b.targetX - b.startX) * t;
      b.y = b.startY + (b.targetY - b.startY) * t;
    }
  }

  updateBlackHoles(match, dt); // 근수니의 블랙홀: 범위 안 적을 중앙으로 끌어당기고 모든 투사체를 중앙으로 모음

  // 화면 밖, 수명 종료, 벽 충돌한 총알 제거 (poolOnImpact 발사체는 벽/맵 경계에 닿으면 물웅덩이를 남김)
  const newShards = []; // 사거리 끝에서 갈라진 돌의 조각 (걸러내기가 끝난 뒤 총알 목록에 추가)
  match.bullets = match.bullets.filter((b) => {
    if (b.lob) {
      // 포물선 투척은 벽/맵 경계/적에 막히지 않고 날다가, 착지(수명 종료)하는 순간 그 자리에서 폭발
      if (b.life <= 0) {
        if (b.teleportOwner) { teleportOwnerToLob(match, b); return false; } // 배추의 궁극기: 던진 사람이 배추가 떨어진 자리로 순간이동 (반사 방어막으로 되던지지 않음)
        // 반사 방어막(나이의 가젯): 착지 폭발이 방어막을 켠 적에게 닿으면 폭발하지 않고 던진 곳으로 되던져짐 (한 번만)
        if (!b.lobReflected) {
          for (const pid in match.players) {
            const t = match.players[pid];
            if (!t.alive || t.team === b.team || !isReflecting(t)) continue;
            if (Math.hypot(t.x - b.targetX, t.y - b.targetY) >= PLAYER_RADIUS + REFLECT_PAD + b.explodeRadius) continue;
            const backX = Math.max(0, Math.min(ARENA_WIDTH, b.startX));
            const backY = Math.max(0, Math.min(ARENA_HEIGHT, b.startY));
            b.startX = b.targetX; b.startY = b.targetY;
            b.targetX = backX; b.targetY = backY;
            b.x = b.startX; b.y = b.startY;
            b.ownerId = t.id; b.team = t.team;
            b.life = b.maxLife;
            b.lobReflected = true;
            effectIdCounter += 1;
            match.effects.push({ id: effectIdCounter, type: 'reflect', x: b.startX, y: b.startY, angle: Math.atan2(backY - b.startY, backX - b.startX), ownerId: t.id, life: 0.3, maxLife: 0.3 });
            return true;
          }
        }
        if (b.healBomb) { explodeHealBomb(match, b); return false; } // 고민: 광역 회복 + 피해
        if (b.mine) { spawnMines(match, b); return false; } // 맥심: 폭발 대신 폭탄 3개 설치
        if (b.blackHole) { createBlackHole(match, b); return false; } // 근수니의 중력 덩어리: 폭발 대신 블랙홀 생성
        if (b.eggSplat) { eggSplat(match, { ...b, x: b.targetX, y: b.targetY }); return false; } // 엑헤의 계란: 폭발 대신 깨짐
        explodePoopBomb(match, { ...b, x: b.targetX, y: b.targetY });
        return false;
      }
      return true;
    }
    if (b.life <= 0) {
      if (b.splitInto) spawnStoneShards(match, b, newShards); // 미지의 돌: 사거리 끝에서 조각으로 갈라짐
      if (b.poolOnImpact && b.poolOnExpire) spawnWaterPool(match, b); // 계란: 사거리 끝에서 깨짐
      if (b.explodeDamage > 0) explodePoopBomb(match, b); // 폭탄 똥: 사거리 끝에서도 폭발
      return false;
    }
    if (b.x < 0 || b.x > ARENA_WIDTH || b.y < 0 || b.y > ARENA_HEIGHT) {
      if (b.explodeDamage > 0) {
        // 폭탄 똥: 맵 끝 벽에 닿은 지점(경계선 위)에서 폭발
        explodePoopBomb(match, { ...b, x: Math.max(0, Math.min(ARENA_WIDTH, b.x)), y: Math.max(0, Math.min(ARENA_HEIGHT, b.y)) });
      }
      if (b.poolOnImpact) {
        // 맵 끝 벽에 닿은 지점(경계선 위)으로 좌표를 고정해서 물웅덩이를 생성
        const clampedX = Math.max(0, Math.min(ARENA_WIDTH, b.x));
        const clampedY = Math.max(0, Math.min(ARENA_HEIGHT, b.y));
        spawnWaterPool(match, { ...b, x: clampedX, y: clampedY });
      }
      return false;
    }
    if (b.breakWalls) breakWallsAlong(match, b); // 버피(가젯, 수): 지나간 벽을 부숨
    if (b.spray) { // 스프레이 구름: travel초 동안 커지면서 감속하다가 멈추고, 수명이 끝날 때까지 그 자리에 머묾
      const age = b.maxLife - b.life;
      const left = Math.max(0, 1 - age / b.spray.travel);
      b.radius = b.startRadius + (b.spray.endRadius - b.startRadius) * (1 - left);
      if (!b.sprayStopped) {
        const v = Math.hypot(b.vx, b.vy) || 1;
        const nextSpeed = b.baseSpeed * 2 * left; // 평균이 baseSpeed 라서 이동 거리 = baseSpeed x travel
        b.vx = (b.vx / v) * nextSpeed;
        b.vy = (b.vy / v) * nextSpeed;
        const nx = b.x + b.vx * 0.05, ny = b.y + b.vy * 0.05; // 다음 틱에 벽/맵 끝에 닿으면 그 앞에서 멈춤
        if (left <= 0 || nx < 0 || nx > ARENA_WIDTH || ny < 0 || ny > ARENA_HEIGHT || collidesWithSolidWalls(match.walls, nx, ny, b.spray.wallRadius)) {
          b.sprayStopped = true;
          b.vx = 0;
          b.vy = 0;
        }
      }
    }
    if (!b.pierceWalls && (b.sweep ? sweptWallHit(match.walls, b) : collidesWithSolidWalls(match.walls, b.x, b.y, b.spray ? b.spray.wallRadius : b.wallRadius || b.radius))) {
      if (b.spray) return true; // 스프레이는 벽에 닿아도 남아 있음
      b.wallStop = true; // 벽 앞까지는 적을 맞힐 수 있으므로 바로 지우지 않고, 아래 충돌 판정 후 폭발/웅덩이 처리하며 제거
      return true;
    }
    return true;
  });

  if (newShards.length) match.bullets.push(...newShards);

  // 총알-플레이어 충돌 판정
  const hitBulletIds = new Set();
  for (const b of match.bullets) {
    if (match.over) break;
    if (hitBulletIds.has(b.id)) continue;
    if (b.lob) continue; // 포물선 투척은 날아가는 중에는 아무것도 맞히지 않음 (착지할 때 폭발)

    const owner = match.players[b.ownerId];

    for (const pid in match.players) {
      const target = match.players[pid];
      if (!target.alive) continue;
      if (pid === b.ownerId) continue; // 자기 자신 총알은 무시
      if (target.leaping) continue; // 점프 중(모카 궁극기)인 대상은 총알이 통과함
      if (target.airborneTimeLeft > 0) continue; // 하늘에 떠 있는 대상(시스템 궁극기)도 총알이 통과함
      // 고민의 독: 아군에게 닿으면 한 번만 회복시키고 그대로 통과
      if (b.allyHeal > 0 && target.team === b.team && !b.healedIds.includes(pid) && bulletDistTo(b, target.x, target.y) < PLAYER_RADIUS + b.radius) {
        b.healedIds.push(pid);
        healAlly(match, target, b.allyHeal, b.ownerId);
      }
      if (!FRIENDLY_FIRE && owner && target.team === owner.team) continue; // 아군 총알은 그대로 통과
      if (b.hitIds && b.hitIds.includes(pid)) continue; // 관통 발사체가 이미 맞힌 대상은 다시 맞히지 않음

      const dist = bulletDistTo(b, target.x, target.y); // sweep 발사체는 이동 경로(선분)까지의 거리, 아니면 현재 위치까지의 거리

      // 반사 방어막(나이의 가젯): 방어막에 닿은 적의 투사체는 피해 없이 튕겨나가 원래 쏜 사람 쪽으로 돌아감
      if (isReflecting(target) && dist < PLAYER_RADIUS + REFLECT_PAD + b.radius) {
        reflectBullet(match, b, target);
        break;
      }

      if (dist < PLAYER_RADIUS + b.radius) {
        if (b.spray) { // 스프레이: 사라지지 않고 여러 번 맞힘
          if (!(target.invincibleUntil && Date.now() < target.invincibleUntil) && !sprayTooClose(b, target) && sprayTryHit(b, pid)) {
            applyDamage(match, target, b.damage, b.ownerId, { chargeShooter: true, chargeScale: b.spray.chargePerHit, chain: b.chain });
          }
          continue;
        }
        if (b.maskSeconds > 0) { // 마스크: 피해 없이 가두고 사라짐
          hitBulletIds.add(b.id);
          const maskedBefore = target.maskedUntil;
          maskTarget(match, target, b.maskSeconds);
          if (b.maskBurn && target.maskedUntil !== maskedBefore) target.maskBurn = { ...b.maskBurn, until: target.maskedUntil, next: Date.now() + b.maskBurn.every };
          break;
        }
        if (isPiercingDamageBullet(b)) {
          // 부메랑/튕기는 고추(하이퍼 꽈리)/관통형 광역 총알(시스템 소용돌이): 적을 맞혀도 사라지지 않고 계속 날아감. 한 방향(나가는 중/벽에 튕기기 전까지)에서는 한 대상을 한 번만 맞힘
          // 시스템의 소용돌이는 기본 공격이라 맞힐 때마다 궁극기 게이지가 참 (부메랑/고추는 기존대로 충전 안 함)
          applyDamage(match, target, bulletDamageFor(b, target), b.ownerId, { chargeShooter: !b.boomerang && !b.bounce && !b.isUltimate, chain: b.chain });
          b.hitIds.push(pid);
          if (b.captured) { hitBulletIds.add(b.id); break; } // 블랙홀 중앙에 모인 투사체는 적을 맞히면(관통형이어도) 바로 사라짐
          continue;
        }
        if (b.launchDuration > 0) {
          // 시스템의 거대 소용돌이: 적중 즉시 피해는 없고 하늘로 띄움. 관통형이면 사라지지 않고 계속 날아감
          launchTarget(match, target, b);
          if (b.pierceTargets && b.hitIds && !b.captured) { b.hitIds.push(pid); continue; } // 중앙에 모인 투사체는 관통하지 않고 사라짐
          hitBulletIds.add(b.id);
          break;
        }
        hitBulletIds.add(b.id);
        if (b.breakShield) {
          // 파괴 바람(시스템의 가젯): 피해/궁극기 충전 없이 맞은 적의 보호막만 즉시 파괴 (무적 중이어도 보호막은 파괴됨)
          if (target.shieldHp > 0) {
            target.shieldHp = 0;
            target.lastHitAt = Date.now(); // 재생 보호막 기어: 보호막이 깨진 것도 '피해를 입은 것'으로 쳐서 재생 대기시간이 새로 시작됨
            effectIdCounter += 1;
            match.effects.push({ id: effectIdCounter, type: 'shieldBreak', x: target.x, y: target.y, life: 0.4, maxLife: 0.4 });
          }
          break;
        }
        if (b.explodeDamage > 0) {
          // 폭탄 똥: 적에게 닿으면 그 자리에서 폭발 (직접 적중 피해는 따로 없고 폭발 피해만 줌)
          explodePoopBomb(match, b);
          break;
        }
        if (b.poolOnImpact) {
          // 해골물 뿌리기: 적중 시 직접 대미지 대신 물웅덩이를 생성 (궁극기 게이지는 적중으로 충전됨)
          spawnWaterPool(match, b);
          // 물이 퍼지기 전에 해골이 적에게 직접 적중하면 추가로 직접 대미지를 준다
          if (b.directDamage > 0) {
            applyDamage(match, target, b.directDamage, b.ownerId, { chargeShooter: false, chain: b.chain });
          }
          if (!b.isUltimate) {
            const shooter = match.players[b.ownerId];
            if (shooter) chargeGauges(shooter);
          }
        } else {
          // 기본 공격만 궁극기 게이지를 충전시킴
          { // 짭새: 기본공격 적중을 세어서 일정 횟수가 되면 몸 주위를 도는 원이 생김
            const orbOwner = match.players[b.ownerId];
            if (orbOwner && orbOwner.alive && orbOwner.orbit && !orbOwner.orbit.active && !b.isUltimate && orbOwner.gadget !== undefined) {
              orbOwner.orbit.hits += 1;
              if (orbOwner.orbit.hits >= orbOwner.orbit.need) { orbOwner.orbit.active = true; orbOwner.orbit.t0 = Date.now(); const orbLife = (orbOwner.basic && orbOwner.basic.orbit && orbOwner.basic.orbit.duration) || 0; orbOwner.orbit.until = orbLife > 0 ? orbOwner.orbit.t0 + orbLife * 1000 : 0; } // 생긴 뒤 duration초가 지나면 사라짐
            }
          }
          if (b.hitReload > 0) { const hrShooter = match.players[b.ownerId]; if (hrShooter && hrShooter.alive && hrShooter.id !== target.id && hrShooter.team !== target.team) addReloadProgress(hrShooter, b.hitReload); } // 스타파워(구지 '속사 포격'): 적중하면 즉시 탄창 재장전
          applyDamage(match, target, bulletDamageFor(b, target), b.ownerId, { chargeShooter: !b.isUltimate, chain: b.chain, chargeScale: b.chargeScale }); // 미지의 돌의 조각은 chargeScale 만큼만 게이지 충전
          if (b.toxic && target.alive && !(target.invincibleUntil && Date.now() < target.invincibleUntil)) { // 고민: 중독
            const nowT = Date.now();
            target.toxic = { damage: b.toxic.damage, left: b.toxic.left, interval: b.toxic.interval, next: nowT + b.toxic.interval, ownerId: b.ownerId };
            target.toxicUntil = nowT + b.toxic.left * b.toxic.interval;
          }
          if (b.buffyShot) { // 버피(기본공격): 한 번에 나간 총알을 모두 맞히면 잠깐 이동속도 증가
            const shooter = match.players[b.ownerId];
            if (shooter && shooter.buffyShotHits && shooter.buffyShotHits[b.buffyShot.id] != null) {
              shooter.buffyShotHits[b.buffyShot.id] += 1;
              if (shooter.buffyShotHits[b.buffyShot.id] >= b.buffyShot.total) {
                delete shooter.buffyShotHits[b.buffyShot.id];
                shooter.buffyAllHitUntil = Date.now() + (shooter.buffyAllHitSpeedSec || 2) * 1000;
                if (shooter.buffyAllHitHeal > 0) buffyHealSelf(match, shooter, shooter.buffyAllHitHeal); // 버피(기본공격, 수): 총알을 모두 맞히면 즉시 회복
              }
            }
          }
          if (b.slowOnHit && target.alive && !(target.invincibleUntil && Date.now() < target.invincibleUntil)) { // 버피(가젯): 맞은 적의 이동속도를 잠깐 낮춤 (매 틱 계산에서 적용)
            // keepStronger(해물파전 신발의 약한 감속): 더 강한 감속이 걸려 있으면 덮어쓰지 않음
            if (!(b.slowOnHit.keepStronger && target.slowUntil && Date.now() < target.slowUntil && target.slowMult < b.slowOnHit.mult)) {
              target.slowMult = b.slowOnHit.mult;
              target.slowUntil = Date.now() + b.slowOnHit.sec * 1000;
            }
          }
          // 넉백(여똥이의 프링글스): 총알이 날아온 방향으로 밀쳐냄 (무적이거나 이미 죽었으면 밀리지 않음). 실제 이동은 넉백 처리 루프가 수행
          if (b.knockback > 0 && target.alive && !(target.invincibleUntil && Date.now() < target.invincibleUntil)) {
            const bs = Math.hypot(b.vx, b.vy) || 1;
            target.knockbackDirX = b.vx / bs;
            target.knockbackDirY = b.vy / bs;
            target.knockbackDistance = b.knockback;
            target.knockbackTimeLeft = KNOCKBACK_DURATION;
            target.knockbackTotalTime = KNOCKBACK_DURATION;
            const knocker = match.players[b.ownerId];
            if (knocker && knocker.alive && knocker.buffyShieldOnKnock && knocker.buffyGadgetShieldSec > 0) knocker.buffyShieldUntil = Date.now() + knocker.buffyGadgetShieldSec * 1000; // 버피(가젯, 여똥이): 적을 밀치고 나면 잠깐 받는 피해 감소 보호막
          }
        }
        break; // 이 총알은 이미 소모됨
      }
    }
  }

  // 총알-터렛 충돌 판정: 적의 총알에 맞으면 터렛 체력이 줄고, 0이 되면 파괴됨
  for (const b of match.bullets) {
    if (match.over) break;
    if (hitBulletIds.has(b.id)) continue;
    if (b.launchDuration > 0 || b.breakShield) continue; // 띄우기 소용돌이/파괴 바람은 터렛/닭에 영향 없이 통과
    if (b.lob) continue;

    for (const turret of match.turrets) {
      if (!FRIENDLY_FIRE && turret.team === b.team) continue; // 아군 총알은 자신의 터렛을 통과함
      if (isPiercingDamageBullet(b) && b.hitIds.includes(`t${turret.id}`)) continue;

      if (bulletDistTo(b, turret.x, turret.y) < turret.radius + b.radius) {
        if (b.toxic) infectObject(turret, b); // 고민의 중독: 문·상자·터렛·토템
        if (b.spray) {
          if (!sprayTooClose(b, turret) && sprayTryHit(b, `t${turret.id}`)) hurtObject(match, turret, b.damage * getDamageMultiplier(match.players[b.ownerId]) * gearChainMult(match.players[b.ownerId], b.chain), b.ownerId);
          continue;
        }
        if (isPiercingDamageBullet(b)) {
          // 부메랑/튕기는 고추/광역 소용돌이는 터렛도 관통: 방향마다 한 번씩 피해
          hurtObject(match, turret, bulletDamageFor(b, turret) * getDamageMultiplier(match.players[b.ownerId]) * gearChainMult(match.players[b.ownerId], b.chain), b.ownerId);
          b.hitIds.push(`t${turret.id}`);
          continue;
        }
        hitBulletIds.add(b.id);
        if (b.explodeDamage > 0) {
          explodePoopBomb(match, b); // 폭탄 똥: 터렛에 닿으면 폭발
          break;
        }
        if (b.poolOnImpact) {
          // 해골물/똥가루 뿌리기: 터렛에 적중하면 직접 대미지 대신 물웅덩이/똥가루 구름을 남겨
          // 이후 지속 대미지 판정(아래 물웅덩이 루프)으로 터렛에 피해를 준다
          spawnWaterPool(match, b);
          if (b.directDamage > 0) hurtObject(match, turret, b.directDamage * getDamageMultiplier(match.players[b.ownerId]), b.ownerId); // 직접 적중 대미지 (에너지 드링크 등 공격력 배율 적용)
        } else {
          hurtObject(match, turret, bulletDamageFor(b, turret) * getDamageMultiplier(match.players[b.ownerId]) * gearChainMult(match.players[b.ownerId], b.chain), b.ownerId);
        }
        break;
      }
    }
  }
  match.turrets = match.turrets.filter((t) => t.hp > 0);

  // 총알-닭 충돌 판정: 적의 닭도 총알에 맞아 죽을 수 있음
  for (const b of match.bullets) {
    if (match.over) break;
    if (hitBulletIds.has(b.id)) continue;
    if (b.launchDuration > 0 || b.breakShield) continue;
    if (b.lob) continue;
    for (const chicken of match.chickens) {
      if (chicken.hp <= 0) continue;
      if (!FRIENDLY_FIRE && chicken.team === b.team) continue;
      if (isPiercingDamageBullet(b) && b.hitIds.includes(`c${chicken.id}`)) continue;
      if (bulletDistTo(b, chicken.x, chicken.y) < chicken.radius + b.radius) {
        if (b.toxic) infectObject(chicken, b); // 고민의 중독: 닭
        if (b.spray) {
          if (!sprayTooClose(b, chicken) && sprayTryHit(b, `c${chicken.id}`)) hitChicken(match, chicken, b.damage * getDamageMultiplier(match.players[b.ownerId]) * gearChainMult(match.players[b.ownerId], b.chain), b.ownerId, { charge: true, chargeScale: b.spray.chargePerHit });
          continue;
        }
        if (isPiercingDamageBullet(b)) {
          hitChicken(match, chicken, bulletDamageFor(b, chicken) * getDamageMultiplier(match.players[b.ownerId]) * gearChainMult(match.players[b.ownerId], b.chain), b.ownerId, { charge: !b.boomerang && !b.bounce && !b.isUltimate });
          b.hitIds.push(`c${chicken.id}`);
          continue;
        }
        hitBulletIds.add(b.id);
        if (b.explodeDamage > 0) {
          explodePoopBomb(match, b); // 폭탄 똥: 닭에 닿으면 폭발
          break;
        }
        const mult = getDamageMultiplier(match.players[b.ownerId]);
        if (b.poolOnImpact) {
          spawnWaterPool(match, b);
          if (b.directDamage > 0) hitChicken(match, chicken, b.directDamage * mult, b.ownerId);
        } else {
          hitChicken(match, chicken, bulletDamageFor(b, chicken) * mult, b.ownerId, { charge: !b.isUltimate, chargeScale: b.chargeScale == null ? 1 : b.chargeScale });
        }
        break;
      }
    }
  }
  match.chickens = match.chickens.filter((c) => c.hp > 0);

  match.bullets = match.bullets.filter((b) => {
    if (hitBulletIds.has(b.id)) return false;
    if (b.wallStop) {
      if (b.poolOnImpact) spawnWaterPool(match, b);
      if (b.explodeDamage > 0) explodePoopBomb(match, b); // 폭탄 똥: 벽에 닿으면 폭발
      return false;
    }
    return true;
  });

  // 시각 이펙트(번개 등) 수명 관리
  for (const e of match.effects) e.life -= dt;
  match.effects = match.effects.filter((e) => e.life > 0);

  // 물웅덩이(원효대사) / 똥가루 구름(여똥이): 일정 주기마다 적(플레이어+적 터렛)에게는 대미지, 자신/아군에게는 회복을 적용
  for (const pool of match.waterPools) {
    if (match.over) break;
    pool.life -= dt;
    if (pool.life <= 0) continue;
    pool.tickTimer += dt;

    while (pool.tickTimer >= pool.tickInterval) {
      pool.tickTimer -= pool.tickInterval;

      for (const pid in match.players) {
        const target = match.players[pid];
        if (!target.alive) continue;

        const dx = target.x - pool.x;
        const dy = target.y - pool.y;
        if (Math.sqrt(dx * dx + dy * dy) >= PLAYER_RADIUS + pool.radius) continue;

        if (target.team === pool.team) {
          // 물을 만든 사람의 아군(자신 포함) -> 체력 회복
          const poolOwner = match.players[pool.ownerId];
          const allyHealMult = pid !== pool.ownerId && poolOwner && poolOwner.starAllyHealMult > 1 ? poolOwner.starAllyHealMult : 1; // 스타파워(원효대사 '자비로운 물'): 자신을 제외한 아군에게 주는 회복량 증가
          target.hp = Math.min(target.maxHp, target.hp + pool.heal * allyHealMult * (target.gearHealMult || 1)); // 회복 기어: 회복받는 쪽의 회복량 증가
        } else {
          // 적 -> 대미지 (궁극기 게이지는 충전하지 않음)
          if (!trailCanHit(match, pool, 'p:' + pid)) continue;
          applyDamage(match, target, poolDamageFor(pool, 'p:' + pid), pool.ownerId, { chargeShooter: !!pool.chargesUlt, chargeScale: pool.chargeScale, noLifesteal: true }); // 지속 피해는 기어 '흡수' 제외. 엑헤의 흰자는 궁극기도 충전
          if (pool.hitSlowMult < 1 && target.alive && !(target.invincibleUntil && Date.now() < target.invincibleUntil)) { // 여똥이 '끈적한 똥가루': 닿은 적의 이동속도 10% 감소 (구름을 벗어나도 0.5초 유지)
            target.slowMult = Math.min(pool.hitSlowMult, (target.slowUntil && Date.now() < target.slowUntil && target.slowMult) || 1);
            target.slowUntil = Math.max(target.slowUntil || 0, Date.now() + 500);
          }
          if (match.over) break;
        }
      }
      if (match.over) break;

      // 적 터렛(성스럽다의 저격 터렛)도 물웅덩이/똥가루 구름 범위 안에 있으면 함께 대미지를 입어 파괴될 수 있음
      for (const turret of match.turrets) {
        if (turret.team === pool.team) continue; // 아군 터렛은 영향 없음
        const tdx = turret.x - pool.x;
        const tdy = turret.y - pool.y;
        if (Math.sqrt(tdx * tdx + tdy * tdy) >= turret.radius + pool.radius) continue;
        if (!trailCanHit(match, pool, 't:' + turret.id)) continue;
        hurtObject(match, turret, poolDamageFor(pool, 't:' + turret.id) * getDamageMultiplier(match.players[pool.ownerId]), pool.ownerId); // 에너지 드링크 등 공격력 배율 적용
      }
      match.turrets = match.turrets.filter((t) => t.hp > 0);

      // 적 닭도 웅덩이 범위 안에 있으면 함께 대미지를 입음
      for (const chicken of match.chickens) {
        if (chicken.team === pool.team) continue;
        const cdx = chicken.x - pool.x;
        const cdy = chicken.y - pool.y;
        if (Math.sqrt(cdx * cdx + cdy * cdy) >= chicken.radius + pool.radius) continue;
        if (!trailCanHit(match, pool, 'c:' + chicken.id)) continue;
        hitChicken(match, chicken, poolDamageFor(pool, 'c:' + chicken.id) * getDamageMultiplier(match.players[pool.ownerId]), pool.ownerId, { noLifesteal: true }); // 지속 피해는 기어 '흡수' 제외
      }
      match.chickens = match.chickens.filter((c) => c.hp > 0);
    }
  }
  match.waterPools = match.waterPools.filter((pool) => pool.life > 0);

  // 매 틱마다 이동속도 배율을 먼저 1로 초기화한 뒤, 아래에서 보배 폭탄 범위 안에 있으면 다시 낮춘다
  for (const pid in match.players) {
    match.players[pid].speedMultiplier = 1;
  }

  // 이동속도를 늦추는 웅덩이(차차 '문' 궁극기의 불길): 범위 안의 적은 이동속도가 slowMultiplier 배율로 느려짐 (아군은 영향 없음)
  for (const pool of match.waterPools) {
    if (!(pool.slowMultiplier < 1) || !(pool.life > 0)) continue;
    for (const pid in match.players) {
      const target = match.players[pid];
      if (!target.alive || target.team === pool.team) continue;
      if (Math.hypot(target.x - pool.x, target.y - pool.y) < PLAYER_RADIUS + pool.radius) {
        target.speedMultiplier = Math.min(target.speedMultiplier, pool.slowMultiplier);
      }
    }
  }

  // 근수니 하이퍼 차지: 블랙홀 주변(블랙홀 반경의 slowRadius 배수 안)에 있는 적은 이동속도가 느려짐 (아군은 영향 없음)
  for (const h of match.blackHoles || []) {
    if (!(h.slowMult < 1) || !(h.life > 0)) continue;
    for (const pid in match.players) {
      const target = match.players[pid];
      if (!target.alive || target.team === h.team) continue;
      if (Math.hypot(target.x - h.x, target.y - h.y) < h.slowRadius) target.speedMultiplier = Math.min(target.speedMultiplier, h.slowMult);
    }
  }

  processMaximBlasts(match); // 맥심 가젯: 지연 폭발

  // 보배 폭발(보배 궁극기): 설치 직후에는 '보배의 잔소리'로 주기적인 지속 피해를 주다가,
  // 퓨즈(fuseLeft)가 다 되면 한 번 크게 폭발하고 사라진다
  for (const bomb of match.bombs) {
    if (match.over) break;
    if (bomb.exploded) continue;
    if (bomb.kind === 'mine') { updateMine(match, bomb, dt); continue; } // 맥심의 폭탄

    // 폭발 전까지, 범위 안에 있는 적은 매 프레임(피해 주기와 무관하게) 이동속도가 감소한다
    for (const pid in match.players) {
      const target = match.players[pid];
      if (!target.alive) continue;
      if (!FRIENDLY_FIRE && target.team === bomb.team) continue;
      const sdx = target.x - bomb.x;
      const sdy = target.y - bomb.y;
      if (Math.sqrt(sdx * sdx + sdy * sdy) >= PLAYER_RADIUS + bomb.radius) continue;
      target.speedMultiplier = Math.min(target.speedMultiplier, bomb.slowMultiplier != null ? bomb.slowMultiplier : 1);
    }

    bomb.fuseLeft -= dt;
    bomb.tickTimer += dt;

    while (bomb.tickTimer >= bomb.tickInterval && bomb.fuseLeft > 0) {
      bomb.tickTimer -= bomb.tickInterval;
      for (const pid in match.players) {
        const target = match.players[pid];
        if (!target.alive) continue;
        if (!FRIENDLY_FIRE && target.team === bomb.team) continue;
        const dx = target.x - bomb.x;
        const dy = target.y - bomb.y;
        if (Math.sqrt(dx * dx + dy * dy) >= PLAYER_RADIUS + bomb.radius) continue;
        applyDamage(match, target, bomb.tickDamage, bomb.ownerId, { chargeShooter: false });
        if (match.over) break;
      }
      if (match.over) break;
    }
    if (match.over) break;

    if (bomb.fuseLeft <= 0) {
      bomb.exploded = true;
      if (bomb.breakWalls) { // 보배 스타파워: 폭발 범위에 닿는 벽(물 제외)을 파괴
        const rest = match.walls.filter((w) => w.isWater || !circleIntersectsRect(bomb.x, bomb.y, bomb.radius, w));
        if (rest.length !== match.walls.length) { match.walls = rest; io.to(match.id).emit('wallsUpdate', { walls: match.walls }); }
      }
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'explosion', x: bomb.x, y: bomb.y, radius: bomb.radius, life: EFFECT_LIFETIME, visual: bomb.visual === 'ramenPot' ? 'ramenSplash' : bomb.visual === 'holySword' ? 'holyNova' : undefined });

      for (const pid in match.players) {
        const target = match.players[pid];
        if (!target.alive) continue;
        if (!FRIENDLY_FIRE && target.team === bomb.team) continue;
        const dx = target.x - bomb.x;
        const dy = target.y - bomb.y;
        if (Math.sqrt(dx * dx + dy * dy) >= PLAYER_RADIUS + bomb.radius) continue;
        applyDamage(match, target, bomb.explodeDamage, bomb.ownerId, { chargeShooter: false });
        if (match.over) break;
      }
    }
  }
  match.bombs = match.bombs.filter((b) => !b.exploded);

  // 버피(슈 가젯): 보호막이 남아 있는 동안 주변(buffyAuraRadius px) 적의 이동속도를 낮춤. 매 틱 새로 계산해서 0.15초만 유지되므로 범위를 벗어나거나 보호막이 사라지면 바로 풀림
  for (const pid in match.players) {
    const owner = match.players[pid];
    const auraOn = owner.shieldHp > 0 || (owner.buffyAuraDuringGuard && owner.gadgetGuardUntil && now < owner.gadgetGuardUntil); // 슈: 보호막이 있는 동안 / 중간: 질주 보호막이 유지되는 동안
    if (!owner.alive || !(owner.buffyAuraRadius > 0) || !auraOn) continue;
    for (const tid in match.players) {
      const t = match.players[tid];
      if (!t.alive || t.team === owner.team) continue;
      if (Math.hypot(t.x - owner.x, t.y - owner.y) > owner.buffyAuraRadius) continue;
      if (t.buffyAuraStamp === now) { t.buffyAuraSlowCur = Math.min(t.buffyAuraSlowCur, owner.buffyAuraSlowMult); t.buffyAuraReloadCur = Math.min(t.buffyAuraReloadCur, owner.buffyAuraReloadMult || 1); } // 같은 틱에 여러 명이면 가장 강한 감속만
      else { t.buffyAuraStamp = now; t.buffyAuraSlowCur = owner.buffyAuraSlowMult; t.buffyAuraReloadCur = owner.buffyAuraReloadMult || 1; }
      t.buffyAuraSlowUntil = now + 150;
    }
  }

  updateRollers(match, dt, now); // 지방이: 구르기 가속 + 충돌 피해

  // 원효대사 가젯 '초인적인 힘': 감속 계산이 끝난 뒤 곱해서 적용
  for (const pid in match.players) {
    const p = match.players[pid];
    if (p.isCompanion && p.characterId === 'danghwang') { // 당황: 본인의 하이퍼 차지를 AI 짝꿍도 같이 받음
      const owner = match.players[p.ownerId];
      if (hyperActiveOf(owner)) { p.hasHyper = true; p.hyper = owner.hyper; p.hyperUntil = owner.hyperUntil; }
      p.hyperCharge = 0;
    }
    if (p.maskBurn) { // 어준 마스크 하이퍼: 갇힌 동안 최대 체력 비례 고정 피해 (마스크의 무적을 뚫음)
      const mb = p.maskBurn;
      if (!p.alive || p.maskedUntil !== mb.until) p.maskBurn = null;
      else {
        if (now >= mb.next && mb.next <= mb.until) { mb.next += mb.every; applyDamage(match, p, p.maxHp * mb.ratio, mb.by, { exact: true, maskBurn: true }); }
        if (mb.next > mb.until) p.maskBurn = null;
      }
    }
    if (p.speedBoostUntil && now < p.speedBoostUntil) p.speedMultiplier *= p.speedBoostMultiplier || 1;
    if (p.phaseSpeedUntil && now < p.phaseSpeedUntil) p.speedMultiplier *= p.phaseSpeedMult || 1; // 중간의 유령 질주
    if (p.slowUntil && now < p.slowUntil) p.speedMultiplier *= p.slowMult || 1; // 버피(가젯) 감속
    if (p.invisible && p.buffyStealthSpeedMult > 1) p.speedMultiplier *= p.buffyStealthSpeedMult; // 버피(가젯, 짭새): 은신 중 빨라짐
    if (p.buffySpeedUntil && now < p.buffySpeedUntil) p.speedMultiplier *= p.buffyBasicSpeedMult || 1; // 버피(기본공격): 공격 후 잠깐 빨라짐
    if (p.buffyHitSpeedUntil && now < p.buffyHitSpeedUntil) p.speedMultiplier *= p.buffyHitSpeedMult || 1; // 버피(기본공격): 적을 맞힌 뒤 잠깐 빨라짐 (변기통)
    if (p.buffyPushSpeedUntil && now < p.buffyPushSpeedUntil) p.speedMultiplier *= p.buffyPushSpeedMult || 1; // 버피(가젯, 엑헤): 적을 밀쳐낸 뒤 잠깐 빨라짐
    if (p.buffyGadgetSpeedUntil && now < p.buffyGadgetSpeedUntil) p.speedMultiplier *= p.buffyGadgetSpeedMult || 1; // 버피(가젯, 꽈리): 쌈장 변신이 끝난 뒤 잠깐 빨라짐
    if (p.buffyReflectSpeedMult > 1 && isReflecting(p)) p.speedMultiplier *= p.buffyReflectSpeedMult; // 버피(가젯, 나이): 반사 방어막 중 빨라짐
    if (p.buffyUltSpeedUntil && now < p.buffyUltSpeedUntil) p.speedMultiplier *= p.buffyHyperUltSpeedMult || 1; // 버피(하이퍼차지): 은신하는 동안 더 빨라짐
    if (p.buffyAllHitUntil && now < p.buffyAllHitUntil) p.speedMultiplier *= p.buffyAllHitSpeedMult || 1; // 버피(기본공격): 총알을 모두 맞힌 뒤 잠깐 빨라짐
    if (p.buffyAuraSlowUntil && now < p.buffyAuraSlowUntil) p.speedMultiplier *= p.buffyAuraSlowCur || 1; // 버피(가젯): 슈의 보호막 근처에서 느려짐
    if (p.starUltSpeedUntil && now < p.starUltSpeedUntil) p.speedMultiplier *= p.starUltSpeedMult || 1; // 스타파워(마정원 '착지 질주'): 궁극기 착지 후 잠깐 빨라짐
    if (p.starFiringSpeedExtra > 1 && p.firingUntil && now < p.firingUntil) p.speedMultiplier *= p.starFiringSpeedExtra; // 스타파워(수 '달리는 총잡이'): 총알을 발사하는 중에는 더 빨라짐
    if (p.gearMoveSpeedMult && p.gearMoveSpeedMult !== 1) p.speedMultiplier *= p.gearMoveSpeedMult; // 기어 '속도기어'/스타파워: 이동속도 증가
    if (p.roll && p.alive) p.speedMultiplier *= 1 + (p.rollRatio || 0) * (p.roll.maxSpeedMult - 1); // 지방이: 구르기 속도
    if (p.basic && p.basic.type === 'vent' && p.ventUntil && now < p.ventUntil) p.speedMultiplier *= p.basic.ventSpeedMult || 1; // 지방이: 열 배출 중 빨라짐
    if (p.moveSpeedTierMult && p.moveSpeedTierMult !== 1) p.speedMultiplier *= p.moveSpeedTierMult; // 캐릭터 이동속도 단계 (느림/보통/빠름)
    // 스타파워(꽈리 '죽기 살기'): 체력이 비율을 넘게 회복하면 다시 발동할 수 있게 하고, 발동 중에는 이동속도 증가
    if (p.starPanicSpeedBonus > 0) {
      if (p.starPanicUsed && p.alive && p.hp > p.maxHp * p.starPanicRatio) p.starPanicUsed = false;
      if (p.alive && p.starPanicUntil && now < p.starPanicUntil) p.speedMultiplier *= 1 + p.starPanicSpeedBonus;
    }
    // 기어: 체력이 30% 이하이면 이동속도 증가
    if (p.gearLowHpSpeedBonus > 0 && p.alive && p.hp <= p.maxHp * GEAR_LOW_HP_SPEED_RATIO) p.speedMultiplier *= 1 + p.gearLowHpSpeedBonus;
    // 하이퍼 차지: 발동 중에는 이동속도 증가. 남은 시간(초)은 클라이언트 표시용으로 매 틱 갱신
    if (p.hasHyper) {
      if (p.hyperUntil && now < p.hyperUntil && p.alive) {
        p.speedMultiplier *= (p.hyper && p.hyper.speedMultiplier) || 1;
        if (p.buffyHyperSpeedMult > 1) p.speedMultiplier *= p.buffyHyperSpeedMult; // 버피(하이퍼차지, 수): 이동속도 추가 증가
        p.hyperLeft = (p.hyperUntil - now) / 1000;
      } else {
        p.hyperUntil = 0;
        p.hyperLeft = 0;
      }
    }

    if (p.modMoveSpeed > 1) p.speedMultiplier *= p.modMoveSpeed; // 랜덤 모드(가속)

    if (holdsBall(match, p)) p.speedMultiplier *= SOCCER_HOLDER_SPEED; // 슈퍼축구: 공을 가지면 느려짐

    // 똥파리 충전: 사망/기절/돌진 등으로 조작 불가가 되면 충전 취소. 충전 중에는 이동속도 감소 + 충전 진행도(0~1)를 갱신
    if (p.chargeStartAt) {
      const blocked = !p.alive || p.dashing || p.leaping || p.airborneTimeLeft > 0 || p.knockbackTimeLeft > 0 || (p.stunnedUntil && now < p.stunnedUntil);
      if (blocked) {
        p.chargeStartAt = 0;
        p.chargeRatio = 0;
      } else {
        p.chargeRatio = Math.max(0, Math.min(1, (now - p.chargeStartAt) / 1000 / effectiveChargeTime(p, p.basic.chargeTime || 3, now)));
        if (!p.buffyBasicNoChargeSlow) p.speedMultiplier *= p.basic.chargeSpeedMultiplier || 1; // 버피(기본공격, 똥파리): 감속 없음
      }
    }
  }


  // 덤불 진입 여부 갱신 (죽은 플레이어는 어차피 화면에 그려지지 않으므로 false로 둠)
  for (const pid in match.players) {
    const p = match.players[pid];
    p.inBush = p.alive && isInBush(match.bushes, p.x, p.y);
  }

  updateGrabs(match, dt, now); // 중간의 궁극기 '잡아 찢기' 진행

  // 버피(가젯, 진정): 가젯을 맞은 아군(자신 포함)이 정해진 시간 동안 주기마다 체력을 회복 (최대 체력 초과 불가, 회복 기어 적용)
  {
    const nowT = Date.now();
    for (const pid in match.players) {
      const p = match.players[pid];
      if (!p.teamRegenUntil) continue;
      if (!p.alive) { p.teamRegenUntil = 0; p.teamRegenNext = 0; continue; } // 죽으면 회복 중단
      const stepT = Math.max(100, (p.teamRegenInterval || 0.5) * 1000);
      while (p.teamRegenNext && nowT >= p.teamRegenNext && p.teamRegenNext <= p.teamRegenUntil) {
        const beforeT = p.hp;
        p.hp = Math.min(p.maxHp, p.hp + p.teamRegenAmount * (p.gearHealMult || 1));
        const gainedT = Math.round(p.hp - beforeT);
        if (gainedT > 0) {
          effectIdCounter += 1;
          match.effects.push({ id: effectIdCounter, type: 'healPlus', x: p.x, y: p.y, amount: gainedT, ownerId: p.id, life: 0.8, maxLife: 0.8 });
        }
        p.teamRegenNext += stepT;
      }
      if (nowT >= p.teamRegenUntil) { p.teamRegenUntil = 0; p.teamRegenNext = 0; } // 마지막 회복까지 마친 뒤 종료
    }
  }

  // 버피(하이퍼차지, 여똥이): 하이퍼 차지가 발동 중인 동안 주기마다 체력을 회복 (최대 체력 초과 불가, 회복 기어 적용)
  {
    const nowR = Date.now();
    for (const pid in match.players) {
      const p = match.players[pid];
      if (!(p.buffyHyperRegenAmount > 0)) continue;
      if (!p.alive || !p.hyperUntil || nowR >= p.hyperUntil) { p.buffyHyperRegenNext = 0; continue; }
      const stepMs = Math.max(100, (p.buffyHyperRegenInterval || 0.5) * 1000);
      if (!p.buffyHyperRegenNext) p.buffyHyperRegenNext = nowR + stepMs; // 발동하고 나서 첫 회복은 주기만큼 지난 뒤
      while (nowR >= p.buffyHyperRegenNext && p.buffyHyperRegenNext < p.hyperUntil + 1) {
        const before = p.hp;
        p.hp = Math.min(p.maxHp, p.hp + p.buffyHyperRegenAmount * (p.gearHealMult || 1));
        const gained = Math.round(p.hp - before);
        if (gained > 0) {
          effectIdCounter += 1;
          match.effects.push({ id: effectIdCounter, type: 'healPlus', x: p.x, y: p.y, amount: gained, ownerId: p.id, life: 0.8, maxLife: 0.8 });
        }
        p.buffyHyperRegenNext += stepMs;
      }
    }
  }

  // 궁극기 자동 충전(모카): 궁극기 스펙의 passiveCharge(%/초)만큼 살아있는 동안 매 틱 궁극기 게이지가 저절로 참 (대결 시작 전에는 충전 안 됨)
  if (Date.now() >= match.startsAt) {
    for (const pid in match.players) {
      const p = match.players[pid];
      if (!p.alive || !p.ultimate || !(p.ultimate.passiveCharge > 0)) continue;
      p.ultimateCharge = Math.min(p.ultMaxCharge || 100, p.ultimateCharge + p.ultimate.passiveCharge * dt * (p.gearUltChargeMult || 1));
    }
  }

  // 모카의 가젯 '기합 충전': 남은 시간 동안 매 틱 궁극기 게이지를 조금씩 채움
  for (const pid in match.players) {
    const p = match.players[pid];
    if (!p.alive || !(p.ultGadgetLeft > 0)) continue;
    const used = Math.min(dt, p.ultGadgetLeft);
    p.ultGadgetLeft -= used;
    p.ultimateCharge = Math.min(p.ultMaxCharge || 100, p.ultimateCharge + p.ultGadgetRate * used * (p.gearUltChargeMult || 1));
  }

  // 가젯 재사용 대기시간 감소
  for (const pid in match.players) {
    const p = match.players[pid];
    if (p.gadgetCooldownLeft > 0) p.gadgetCooldownLeft = Math.max(0, p.gadgetCooldownLeft - dt);
  }

  // 탄약 재충전 + 무피격 체력 회복
  for (const pid in match.players) {
    const p = match.players[pid];
    if (!p.alive) continue;

    // 하늘에 떠 있던 대상(시스템 궁극기)이 땅에 떨어지는 순간: 기절을 풀고 착지 피해를 준다
    if (p.airborneTimeLeft > 0) {
      p.airborneTimeLeft -= dt;
      if (p.airborneTimeLeft <= 0) {
        p.airborneTimeLeft = 0; // 먼저 0으로 만들어야 아래 applyDamage가 피해를 무시하지 않음
        if (p.stunnedUntil === p.airborneStunUntil) p.stunnedUntil = 0;
        effectIdCounter += 1;
        match.effects.push({ id: effectIdCounter, type: 'airLanding', x: p.x, y: p.y, radius: PLAYER_RADIUS * 2.2, life: 0.4, maxLife: 0.4 });
        applyDamage(match, p, p.airborneLandDamage, p.airborneBy, { chargeShooter: false });
        if (match.over) break;
        if (!p.alive) continue;
        if (p.airborneLandStun > 0) {
          // 하이퍼 차지 궁극기: 땅에 떨어진 뒤에도 일정 시간 기절
          p.stunnedUntil = Date.now() + p.airborneLandStun * 1000;
          p.airborneLandStun = 0;
        }
      }
    }

    // 공격 중(모카: 찌르기 진행 중 / 업할: 공격 대기 중)에는 재장전 시간이 흐르지 않음 (진행도는 유지되고 공격이 끝나면 이어서 재장전)
    p.sprayLock = sprayCloudsActive(match, p); // 어준 마스크: 스프레이가 남아 있는 동안 true (클라이언트 입력/표시용)
    const firing = !!(p.basic && p.basic.noReloadWhileFiring && p.lastShotAt && now - p.lastShotAt < p.basic.shotInterval * 1000 + 100); // 배추: 마지막 공격 후 0.3초까지는 공격 중
    // 모카: 궁극기(도약 강습)로 공중에 떠 있는 동안 재장전 속도 증가. 점프하면 남은 찌르기는 취소되므로 '공격 중 재장전 정지'도 적용하지 않음
    const airReloadMult = p.leaping && p.leapIsUlt && p.ultimate && p.ultimate.airReloadMultiplier || 1;
    const reloadPaused = firing || isMasked(p, now) || p.sprayLock || !!(airReloadMult === 1 && p.basic && p.basic.noReloadWhileAttacking && ((p.windupUntil && now < p.windupUntil) || (p.stabUntil && now < p.stabUntil)));
    const regenDt = reloadPaused ? 0 : dt * airReloadMult;
    if (p.reloadAllAtOnce) {
      // 시스템: 탄창을 전부 쓴 뒤에야 재장전이 시작되고, 시간이 다 차면 한꺼번에 가득 참 (중간에는 한 발씩 차지 않음)
      const partMode = p.buffyPartialReloadSec > 0 && p.ammo > 0 && p.ammo < p.maxAmmo ? 'part' : 'all'; // 버피(기본공격, 시스템): 탄창이 남아 있는 동안은 한 발씩 재장전
      if (p.reloadMode !== partMode) { p.reloadMode = partMode; p.ammoRegenElapsed = 0; }
      if (partMode === 'part') {
        p.ammoRegenElapsed += regenDt * (1 + (p.gearReloadBonus || 0)) * (p.reloadBoostUntil && now < p.reloadBoostUntil ? p.reloadBoostMultiplier || 1 : 1) * teamHyperReloadMult(match, p, now) * selfHyperReloadMult(p, now) * auraReloadMult(p, now) * terrainReloadMult(match, p) * (p.modReload || 1);
        if (p.ammoRegenElapsed >= p.buffyPartialReloadSec) { p.ammo = Math.min(p.maxAmmo, p.ammo + 1); p.ammoRegenElapsed = 0; }
      } else if (p.ammo <= 0) {
        p.ammoRegenElapsed += regenDt * (1 + (p.gearReloadBonus || 0)) * (p.reloadBoostUntil && now < p.reloadBoostUntil ? p.reloadBoostMultiplier || 1 : 1) * teamHyperReloadMult(match, p, now) * selfHyperReloadMult(p, now) * auraReloadMult(p, now) * terrainReloadMult(match, p) * (p.modReload || 1);
        if (p.ammoRegenElapsed >= (p.ammoRegenSeconds || AMMO_REGEN_SECONDS)) {
          p.ammo = p.maxAmmo;
          p.ammoRegenElapsed = 0;
        }
      } else {
        p.ammoRegenElapsed = 0;
      }
    } else if (p.ammo < p.maxAmmo) {
      // 탄창이 가득 차지 않았으면 시간이 지날 때마다 한 발씩 채워짐
      p.ammoRegenElapsed += regenDt * (1 + (p.gearReloadBonus || 0)) * (p.reloadBoostUntil && now < p.reloadBoostUntil ? p.reloadBoostMultiplier || 1 : 1) * teamHyperReloadMult(match, p, now) * selfHyperReloadMult(p, now) * auraReloadMult(p, now) * terrainReloadMult(match, p) * (p.modReload || 1);
      const regenSec = p.ammoRegenSeconds || AMMO_REGEN_SECONDS;
      if (p.ammoRegenElapsed >= regenSec) {
        p.ammo = Math.min(p.maxAmmo, p.ammo + 1);
        // 1초 미만의 아주 빠른 재장전(배추 0.5초)은 서버 틱(0.05초) 단위로 남는 시간이 커서 이월한다. 그 외 캐릭터는 기존과 동일하게 0으로 초기화
        p.ammoRegenElapsed = regenSec < 1 ? Math.max(0, p.ammoRegenElapsed - regenSec) : 0;
      }
    } else {
      p.ammoRegenElapsed = 0;
    }

    // 탄창 게이지용(모든 캐릭터): 채워지는 중인 탄창의 진행도 (소수 둘째 자리까지만 보내 불필요한 갱신을 줄임)
    p.ammoRegenProgress = p.ammo < p.maxAmmo ? Math.round(Math.min(1, p.ammoRegenElapsed / ((p.reloadAllAtOnce && p.reloadMode === 'part' ? p.buffyPartialReloadSec : 0) || p.ammoRegenSeconds || AMMO_REGEN_SECONDS)) * 100) / 100 : 0;

    // 일정 시간 피격당하지 않으면 체력이 서서히 회복
    if (p.hp < p.maxHp && now - p.lastDamageAt >= HP_REGEN_DELAY_MS) {
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * HP_REGEN_PERCENT_PER_SEC * dt * (p.gearHealMult || 1)); // 회복 기어: 회복량 증가
    }

    // 재생 보호막 기어: 보호막이 없고 체력이 가득 찬 채로 GEAR_SHIELD_REGEN_MS 동안 피해를 입지 않으면 보호막이 다시 생김
    if (p.gearShieldMax > 0) {
      if (p.hp >= p.maxHp) {
        if (!p.fullHpSince) p.fullHpSince = now;
      } else {
        p.fullHpSince = 0;
      }
      if (p.shieldHp <= 0 && p.fullHpSince && now - Math.max(p.fullHpSince, p.lastHitAt) >= GEAR_SHIELD_REGEN_MS) {
        p.shieldHp = p.gearShieldMax;
        p.shieldMax = p.gearShieldMax;
      }
    }
  }
}

// 특정 시청자(viewerId) 기준으로 실제로 보여줘도 되는 플레이어 정보만 추려서 반환한다.
// 자신과 아군은 항상 그대로 보내고, 적이 덤불/은신으로 숨어있는 상태면 좌표(x, y)를 빼고 보내서
// 클라이언트가 화면에는 그리지 못하지만 스코어보드(이름/점수)는 계속 정상적으로 보이게 한다.
function buildVisiblePlayers(match, viewerId) {
  const viewer = match.players[viewerId];
  const result = {};
  // 죽은 시청자(팀전 관전)는 자기 위치가 아니라 '살아있는 아군'의 시야를 그대로 본다.
  // 아군 중 한 명이라도 볼 수 있는 적이면 보이고, 모든 아군에게 숨은 적만 좌표를 빼고 보낸다.
  let spectateMates = null;
  if (viewer && !viewer.alive && !viewer.isDummy) {
    const mates = [];
    for (const mid in match.players) {
      const m = match.players[mid];
      if (mid !== viewerId && m.team === viewer.team && m.alive && !m.isDummy) mates.push(m);
    }
    if (mates.length > 0) spectateMates = mates;
  }
  for (const pid in match.players) {
    const p = match.players[pid];
    if (!viewer || pid === viewerId || p.team === viewer.team || p.isDummy) { // 훈련장 허수아비는 덤불 안에 있어도 항상 보임
      result[pid] = p;
      continue;
    }
    const hiddenFromViewer = spectateMates
      ? spectateMates.every((m) => isHiddenFromEnemy(match.bushes, p, m))
      : isHiddenFromEnemy(match.bushes, p, viewer);
    if (hiddenFromViewer) {
      const { x, y, ...rest } = p; // 위치 정보만 제거
      result[pid] = rest;
    } else {
      result[pid] = p;
    }
  }
  return result;
}

// 특정 시청자(viewerId) 기준으로 보내도 되는 총알 목록을 반환한다.
// 나이의 포물선 투척(lob)은 착지 지점(targetX/targetY)을 적에게 알려주지 않기 위해, 적 시청자에게는 그 좌표를 빼고 보낸다.
// (아군/본인에게는 그대로 보내서 착지 경고 원이 보이고, 적에게는 날아가는 실내화만 보인다. 클라이언트 코드에 의존하지 않도록 서버에서 제거한다)
function buildVisibleBullets(match, viewerId) {
  const bullets = match.bullets;
  if (!bullets.some((b) => b.lob)) return bullets;
  const viewer = match.players[viewerId];
  return bullets.map((b) => {
    if (!b.lob || !viewer || b.team === viewer.team) return b;
    const { targetX, targetY, ...rest } = b;
    return rest;
  });
}

// ===== AI 봇 (연습 대결) =====
// 봇은 '가짜 소켓'으로 사람과 똑같은 입력 핸들러(playerUpdate/shoot/ultimate/gadget/chargeStart...)를 호출한다.
// 그래서 쿨다운, 탄약, 기절, 카운트다운, 덤불 은닉 같은 규칙이 사람과 똑같이 적용된다. (봇은 '보이는' 적만 노린다)
const AI_MOVE_SPEED = 106.4; // 클라이언트의 MOVE_SPEED 와 같은 값 (px/초, 기존 152에서 30% 감소)
let aiBotCounter = 0;

// ===== AI 난이도: 플레이어가 고른 캐릭터의 트로피에 따라 자동 조정 =====
// AI_PROFILE_EASY(트로피 0) 와 AI_PROFILE_HARD(트로피 많음) 사이를 트로피 구간(AI_SKILL_CURVE)에 따라 섞어서 쓴다.
// 숫자 값만 섞으므로, 밸런스를 바꾸고 싶으면 두 표의 값만 고치면 된다.
const AI_PROFILE_EASY = {
  aimErrRange: 0.5,       // 조준 오차 폭(라디안, 약 ±14도)
  leadScale: 0.3,         // 움직이는 적을 예측해서 조준하는 정도 (1 = 완전 예측)
  reactionBaseMs: 450,    // 처음 적을 발견한 뒤 쏘기까지 반응 시간 (기본 + 무작위)
  reactionVarMs: 300,
  moveScale: 0.85,        // 이동 속도 배율
  shotDelayScale: 1.3,    // 발사 간격 배율 (작을수록 빨리 쏨)
  abilityChance: 1,
  braveryBase: 0.8,       // 용기 기본값 (높을수록 일찍 도망침)
  braveryVar: 0.3,
  fleeReturnHp: 0.6,
  chaseEnemyHp: 0.3,
  fightNear: 0.4,
  fightFar: 0.75,
  feintChance: 0,
  huntRememberMs: 3000,
  abilityIntervalMs: 450, // 궁극기/가젯 사용 판단 주기
  ultChance: 0.5,
  gadgetChance: 0.4,
  // ----- 무빙(회피/좌우 이동) -----
  dodgeReactMs: 600,      // 날아오는 투사체를 알아채고 피하기 시작하는 데 걸리는 시간
  dodgeMissChance: 0.75,  // 투사체를 못 보고 놓칠 확률
  dodgeWeight: 0.35,      // 피할 때 원래 움직임 대신 회피 방향을 얼마나 따르는지 (1 = 완전히 회피에 집중)
  strafeAmp: 0.4,         // 싸울 때 좌우로 움직이는 정도
  strafeMinMs: 1400,      // 좌우 방향을 바꾸는 간격 (최소 + 무작위). 길수록 움직임이 읽기 쉬움
  strafeVarMs: 1800,
  strafeFlipChance: 0.35, // 간격이 지났을 때 실제로 방향을 바꿀 확률
  hitFlipChance: 0.1,     // 맞았을 때 바로 방향을 바꿀 확률
};
const AI_PROFILE_HARD = { // 최고 난이도. 예전 AI는 무빙이 너무 좋아서 회피/좌우 이동을 낮춤 (예전 값은 주석)
  aimErrRange: 0.12, leadScale: 0.95, reactionBaseMs: 110, reactionVarMs: 110,
  moveScale: 1, shotDelayScale: 0.6, abilityChance: 1,
  braveryBase: 0.45, braveryVar: 0.25, fleeReturnHp: 0.4, chaseEnemyHp: 0.5,
  fightNear: 0.3, fightFar: 0.6, feintChance: 0.2, huntRememberMs: 6000,
  abilityIntervalMs: 150, ultChance: 1, gadgetChance: 0.95,
  dodgeReactMs: 230,      // 예전 100
  dodgeMissChance: 0.28,  // 예전 0.1
  dodgeWeight: 0.7,       // 예전 0.85(급할 때) / 0.55
  strafeAmp: 0.75,        // 예전 1
  strafeMinMs: 700,       // 예전 450 + 무작위 1100
  strafeVarMs: 1200,
  strafeFlipChance: 0.55, // 예전 0.7
  hitFlipChance: 0.25,    // 예전 0.45
};
// 캐릭터 트로피 → 난이도(0~1). 브론즈 0 / 실버 100 / 골드 300 / 다이아 600 / 마스터 1000 / 2000 이상은 최고 난이도
const AI_SKILL_CURVE = [[0, 0], [100, 0.2], [300, 0.45], [600, 0.7], [1000, 0.85], [2000, 1]];
function aiSkillFromTrophies(trophies) {
  const t = Math.max(0, Number(trophies) || 0);
  for (let i = 1; i < AI_SKILL_CURVE.length; i++) {
    const [t1, s1] = AI_SKILL_CURVE[i], [t0, s0] = AI_SKILL_CURVE[i - 1];
    if (t <= t1) return s0 + (s1 - s0) * ((t - t0) / (t1 - t0));
  }
  return 1;
}
function aiProfileForSkill(skill) {
  const k = Math.max(0, Math.min(1, skill));
  const out = {};
  for (const key in AI_PROFILE_HARD) out[key] = AI_PROFILE_EASY[key] + (AI_PROFILE_HARD[key] - AI_PROFILE_EASY[key]) * k;
  return out;
}
const AI_PROFILES = { hard: aiProfileForSkill(1) }; // 트로피를 모르는 AI(보스전 소환 AI, 당황 짝꿍 등)는 최고 난이도

function createBotSocket(id) {
  const handlers = {};
  return {
    id,
    connected: true,
    data: { device: 'desktop', isBot: true },
    handlers,
    on(event, fn) { handlers[event] = fn; },
    emit() {}, join() {}, leave() {},
  };
}

function createAiState(socket, difficulty, trophies) {
  const profile = typeof trophies === 'number' ? aiProfileForSkill(aiSkillFromTrophies(trophies)) : AI_PROFILES.hard; // 플레이어 캐릭터의 트로피에 맞춘 난이도
  return {
    socket,
    difficulty: 'hard',
    profile, // 조준 오차/반응/이동속도/발사 간격/스킬 사용 확률/회피 성능
    seenBullets: new Map(),  // 이미 알아챈 적 투사체 id -> { at, ignore } (회피 반응 시간/놓침 판정용)
    strafeDir: Math.random() < 0.5 ? 1 : -1,
    strafeUntil: 0,
    nextShotAt: 0,
    nextAbilityAt: 0,
    aimErr: 0,
    aimErrUntil: 0,
    hadTarget: false,
    lastSeen: null,
    seenAt: 0,
    prevTarget: null,
    vx: 0, vy: 0,          // 추정한 적의 이동 속도 (조준 리드용)
    lastX: null, lastY: null, intended: false, stuckTicks: 0,
    unstickUntil: 0, unstickX: 0, unstickY: 0,
    wanderX: ARENA_WIDTH / 2, wanderY: ARENA_HEIGHT / 2, wanderUntil: 0,
    chargeReleaseAt: 0,
    // ----- 심리전 상태 -----
    mode: 'fight',          // fight(맞서 싸움) / chase(약한 적 추격) / flee(도망) / hide(숨어서 회복) / desperate(몰려서 반격)
    modeUntil: 0, hideSince: 0,
    hideBush: null,         // 도망/은신할 덤불의 중심 좌표 {x, y}
    bravery: profile.braveryBase + Math.random() * profile.braveryVar, // 용기: 클수록 체력이 더 낮아져야 도망침 (봇마다 성향이 조금씩 다름)
    corneredMs: 0,
    feintUntil: 0, nextFeintAt: 0, // 페인트(물러나는 척)
    lastHp: null,
    lastMyGateHp: null, gateHitAt: 0, // 문지기: 우리 문이 마지막으로 맞은 시각 (맞고 있으면 지키러 돌아옴)
  };
}

// 이 공격이 닿는 거리(px)를 추정
function aiBasicRange(spec) {
  if (spec.range) return spec.range;
  if (spec.distance) return spec.distance;
  if (spec.speed && spec.lifetime) return spec.speed * spec.lifetime;
  if (spec.combo && spec.combo[0] && spec.combo[0].speed && spec.combo[0].lifetime) return spec.combo[0].speed * spec.combo[0].lifetime;
  return 300;
}
function aiUltRange(u) {
  if (u.distance) return u.distance;
  if (u.range) return u.range;
  if (u.speed && u.lifetime) return u.speed * u.lifetime;
  if (u.speed && u.duration) return u.speed * u.duration;
  return 350;
}

function updateAiBots(match, dt, now) {
  for (const botId in match.aiBots) {
    const cp = match.players[botId];
    if (cp && cp.isCompanion && cp.alive) { // 주인이 나갔거나 죽었으면 짝꿍도 사라짐
      const ow = match.players[cp.ownerId];
      if (!ow || !ow.alive) { removeCompanions(match, cp.ownerId); continue; }
    }
    try {
      runAiBot(match, botId, match.aiBots[botId], dt, now);
    } catch (e) {
      console.error('AI 봇 처리 오류', e); // 봇 하나가 오류를 내도 게임 루프는 계속 돌아야 한다
    }
  }
}

// 도망/은신할 덤불 고르기: 내가 적보다 먼저 도착할 수 있고(적이 더 가까운 덤불은 제외), 적에게서 먼 덤불을 선호
function pickHideBush(match, p, fromX, fromY) {
  let best = null;
  let bestScore = Infinity;
  for (const bu of match.bushes || []) {
    const cx = bu.x + bu.width / 2;
    const cy = bu.y + bu.height / 2;
    const dMe = Math.hypot(cx - p.x, cy - p.y);
    const dEn = Math.hypot(cx - fromX, cy - fromY);
    if (dEn < dMe * 0.8) continue;
    const score = dMe - dEn * 0.5;
    if (score < bestScore) { bestScore = score; best = { x: cx, y: cy }; }
  }
  return best;
}

function setAiMode(match, p, ai, mode, now, fromX, fromY) {
  if (ai.mode === mode) return;
  ai.mode = mode;
  ai.hideBush = null; // AI는 덤불에 숨지 않고 계속 움직이며 도망친다 (덤불 은신 없음)
  if (mode === 'hide') ai.hideSince = now;
  if (mode === 'desperate') ai.modeUntil = now + 2800;
}

// AI 봇이 주울 보석을 고른다 (쨍그랩). 가까운 보석이 좋지만, 적이 먼저 가져갈 보석/적 바로 옆의 보석은 피하고, 여러 개가 모여 있는 곳은 선호한다
// ===== AI 독구름 회피 =====
// lookaheadS 초 뒤의 독구름 경계를 기준으로, 몸 전체가 독구름에 닿지 않는 '안전 구역' 사각형 (margin 만큼 더 안쪽). 독구름이 없으면 null
function aiPoisonSafeRect(match, now, lookaheadS, margin) {
  if (!match.poisonOn) return null;
  const inset = poisonInset(match, now + lookaheadS * 1000);
  if (inset <= 0) return null;
  const cx = ARENA_WIDTH / 2, cy = ARENA_HEIGHT / 2;
  const m = inset + PLAYER_RADIUS + margin;
  return { x1: Math.min(cx, m), y1: Math.min(cy, m), x2: Math.max(cx, ARENA_WIDTH - m), y2: Math.max(cy, ARENA_HEIGHT - m) };
}
function aiInRect(r, x, y) { return !r || (x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2); }
// 지금 독구름에 몸이 닿아 있는지 (updatePoison 과 같은 기준)
function aiTouchingPoison(match, p, now) {
  const inset = poisonInset(match, now);
  if (inset <= 0) return false;
  return p.x - PLAYER_RADIUS < inset || p.x + PLAYER_RADIUS > ARENA_WIDTH - inset || p.y - PLAYER_RADIUS < inset || p.y + PLAYER_RADIUS > ARENA_HEIGHT - inset;
}
// 목표 지점까지 가는 동안 독구름이 덮치지 않을지 (도착 예상 시간 + 여유 2초 뒤 기준)
function aiGoalSafeFromPoison(match, p, x, y, now) {
  if (!match.poisonOn) return true;
  const eta = Math.hypot(x - p.x, y - p.y) / Math.max(60, AI_MOVE_SPEED * (p.speedMultiplier || 1));
  return aiInRect(aiPoisonSafeRect(match, now, eta + 2, 10), x, y);
}

// 쏘우다운 AI 목표: 900px 안의 에너지 드링크를 먼저, 없으면 가장 가까운 상자 (독구름 속이거나 곧 독구름에 덮일 것은 무시)
function aiPickShowdownGoal(match, p) {
  const now = Date.now();
  let best = null, bestD = Infinity;
  for (const g of match.drinks) {
    if (now < g.pickableAt) continue;
    if (!aiGoalSafeFromPoison(match, p, g.x, g.y, now)) continue;
    const d = Math.hypot(g.x - p.x, g.y - p.y);
    if (d < bestD) { bestD = d; best = { x: g.x, y: g.y, kind: 'drink' }; }
  }
  if (best && bestD < 900) return best;
  let bb = null, bd = Infinity;
  for (const b of match.boxes) {
    if (b.broken || b.hp <= 0) continue;
    if (!aiGoalSafeFromPoison(match, p, b.x, b.y, now)) continue;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < bd) { bd = d; bb = b; }
  }
  if (bb) return { x: bb.x, y: bb.y, kind: 'box' };
  return best;
}
function aiPickGem(match, p, target) {
  const now = Date.now();
  let best = null;
  let bestScore = Infinity;
  for (const g of match.gems || []) {
    if (now < g.pickableAt - 150) continue; // 아직 날아오는 중
    const d = Math.hypot(g.x - p.x, g.y - p.y);
    let score = d;
    if (target && typeof target.x === 'number') {
      const de = Math.hypot(g.x - target.x, g.y - target.y);
      if (de < d * 0.7 && de < 260) continue; // 적이 먼저 도착하는 보석은 포기 (괜히 가다가 맞음)
      score += Math.max(0, 200 - de) * 0.6;   // 적 가까이에 있는 보석은 덜 선호
    }
    let cluster = 0;
    for (const o of match.gems) if (o !== g && Math.hypot(o.x - g.x, o.y - g.y) < 70) cluster += 1;
    score -= cluster * 25; // 한 번에 여러 개 주울 수 있는 곳 선호
    if (score < bestScore) { bestScore = score; best = g; }
  }
  return best;
}

// 보석이 없을 때 기다릴 자리: 구멍과 가장 가까운 덤불(매복) → 없으면 구멍 가장자리
function aiGemCampSpot(match) {
  const h = gemHole();
  let best = null;
  let bd = Infinity;
  for (const bu of match.bushes || []) {
    const cx = bu.x + bu.width / 2;
    const cy = bu.y + bu.height / 2;
    const d = Math.hypot(cx - h.x, cy - h.y);
    if (d < bd) { bd = d; best = { x: cx, y: cy }; }
  }
  if (best && bd < 230) return best;
  return { x: h.x, y: h.y + h.r + 30 };
}

// ===== AI 보조 함수 (조준/시야/회피/길찾기) =====
// 두 점 사이에 벽이 없는지 (20px 간격으로 확인)
// 슈퍼축구 AI: 앞서간 팀원에게 패스하는 편이 유리하면 그 팀원을 돌려주고, 직접 몰고 가는 게 나으면 null
function soccerPassTarget(match, p, goalX, goalY) {
  const all = Object.values(match.players).filter((o) => o.alive && !o.isCompanion && !o.isDummy && !o.minion && o.id !== p.id);
  const enemies = all.filter((o) => o.team !== p.team && !isHiddenFromEnemy(match.bushes, o, p)); // 안 보이는 적은 모름
  const openness = (o) => enemies.reduce((m, e) => Math.min(m, Math.hypot(e.x - o.x, e.y - o.y)), 999);
  const laneBlocked = (m) => enemies.some((e) => { // 패스 길목에 적이 있는지 (선분과 적의 거리)
    const dx = m.x - p.x, dy = m.y - p.y;
    const t = Math.max(0, Math.min(1, ((e.x - p.x) * dx + (e.y - p.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(p.x + dx * t - e.x, p.y + dy * t - e.y) < PLAYER_RADIUS + SOCCER_BALL_R + 16;
  });
  const myDist = Math.hypot(goalX - p.x, goalY - p.y), myOpen = openness(p);
  let best = null, bestScore = -Infinity;
  for (const m of all) {
    if (m.team !== p.team || m.airborneTimeLeft > 0 || m.leaping || m.dashing) continue;
    const passDist = Math.hypot(m.x - p.x, m.y - p.y);
    const gain = myDist - Math.hypot(goalX - m.x, goalY - m.y); // 팀원이 골대에 얼마나 더 가까운지
    const open = openness(m);
    if (gain < 70 || passDist < 80 || passDist > 270 || open < 90) continue;
    if (!(myOpen < 160 || open > myOpen + 60 || gain > 180)) continue; // 압박도 없고 이득도 작으면 계속 몰기
    if (!aiLineClear(match, p.x, p.y, m.x, m.y) || laneBlocked(m)) continue;
    const score = gain + Math.min(open, 300);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

function aiLineClear(match, x1, y1, x2, y2) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.ceil(d / 20);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (collidesWithSolidWalls(match.walls, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 6)) return false; // 물은 시야/사격을 막지 않음
  }
  return true;
}

// 이 기본공격이 벽에 막히는지 (포물선 투척과 벽 통과 공격은 막히지 않음)
function aiBasicNeedsLos(basic) {
  if (basic.type === 'lob' || basic.pierceWalls) return false;
  if (basic.combo && basic.combo.length && basic.combo.every((c) => c.pierceWalls)) return false;
  return true;
}

// 투사체 속도(px/초): 일반 공격은 speed, 콤보 공격은 첫 타의 speed
function aiProjectileSpeed(basic) {
  return basic.speed || (basic.combo && basic.combo[0] && basic.combo[0].speed) || 0;
}

// 움직이는 적을 맞히려면 어디를 겨눠야 하는지 (탄속과 적의 속도로 만나는 지점을 계산)
function aiInterceptPoint(p, target, vx, vy, speed) {
  const dx = target.x - p.x, dy = target.y - p.y;
  const a = vx * vx + vy * vy - speed * speed;
  const b = 2 * (dx * vx + dy * vy);
  const c = dx * dx + dy * dy;
  let t = 0;
  if (Math.abs(a) < 1e-6) {
    t = b !== 0 ? -c / b : 0;
  } else {
    const disc = b * b - 4 * a * c;
    if (disc < 0) return { x: target.x, y: target.y };
    const sq = Math.sqrt(disc);
    const t1 = (-b - sq) / (2 * a), t2 = (-b + sq) / (2 * a);
    const lo = Math.min(t1, t2), hi = Math.max(t1, t2);
    t = lo > 0 ? lo : hi;
  }
  if (!(t > 0)) t = 0;
  t = Math.min(t, 1.0);
  return { x: target.x + vx * t, y: target.y + vy * t };
}

// 적의 기본공격 사거리 (정보가 없으면 null)
function aiEnemyRange(match, target) {
  const ep = target && match.players[target.id];
  const spec = ep && ep.basic;
  return spec ? aiBasicRange(spec) : null;
}

// 맵 가장자리에서 중앙 쪽으로 밀어내는 벡터 (몰리지 않게)
function aiEdgePush(p) {
  const M = 90;
  let ex = 0, ey = 0;
  if (p.x < M) ex += (M - p.x) / M; else if (p.x > ARENA_WIDTH - M) ex -= (p.x - (ARENA_WIDTH - M)) / M;
  if (p.y < M) ey += (M - p.y) / M; else if (p.y > ARENA_HEIGHT - M) ey -= (p.y - (ARENA_HEIGHT - M)) / M;
  return { ex, ey };
}

// 날아오는 적 투사체/투척물 착지 지점을 피하는 방향을 계산한다. 위험이 없으면 null.
// urgent: 0~1 (1에 가까울수록 곧 맞는다)
function aiDodgeVector(match, p, ai, now) {
  let dx = 0, dy = 0, urgent = 0;
  for (const b of match.bullets) {
    if (b.team === p.team) continue;
    if (b.lob) {
      // 포물선 투척: 착지 지점의 폭발 범위 안에 있으면 바깥으로 벗어남
      if (typeof b.targetX !== 'number' || !(b.explodeRadius > 0) || !(b.life > 0) || b.life > 1.4) continue;
      const ddx = p.x - b.targetX, ddy = p.y - b.targetY;
      const dd = Math.hypot(ddx, ddy);
      const safe = b.explodeRadius + PLAYER_RADIUS + 25;
      if (dd >= safe) continue;
      const w = 1 + Math.max(0, 0.6 - b.life);
      const nx = dd > 1 ? ddx / dd : ai.strafeDir, ny = dd > 1 ? ddy / dd : 0;
      dx += nx * w; dy += ny * w;
      if (b.life < 0.7) urgent = Math.max(urgent, 0.7);
      continue;
    }
    const sp2 = b.vx * b.vx + b.vy * b.vy;
    if (!(sp2 > 100)) continue;
    const rx = p.x - b.x, ry = p.y - b.y;
    if (rx * rx + ry * ry > 520 * 520) continue;
    const tHit = (rx * b.vx + ry * b.vy) / sp2; // 이 탄이 내 위치 근처까지 오는 데 걸리는 시간(초)
    if (tHit < -0.05 || tHit > 0.9) continue;
    if (typeof b.life === 'number' && tHit > b.life + 0.1) continue; // 도착하기 전에 사라지는 탄
    const sp = Math.sqrt(sp2);
    const ux = b.vx / sp, uy = b.vy / sp;
    const off = rx * -uy + ry * ux; // 탄 진행선에서 내가 옆으로 얼마나 떨어져 있는지 (+는 탄의 왼쪽)
    const margin = PLAYER_RADIUS + (b.radius || 8) + 18;
    if (Math.abs(off) > margin) continue;
    if (!b.pierceWalls && !aiLineClear(match, b.x, b.y, p.x, p.y)) continue; // 벽에 막히는 탄은 피할 필요 없음
    // 사람처럼: 알아채는 데 시간이 걸리고, 가끔은 놓친다
    let seen = ai.seenBullets.get(b.id);
    if (!seen) {
      seen = { at: now, ignore: Math.random() < ai.profile.dodgeMissChance };
      ai.seenBullets.set(b.id, seen);
    }
    if (seen.ignore || now - seen.at < ai.profile.dodgeReactMs) continue;
    const side = Math.abs(off) < 4 ? ai.strafeDir : (off >= 0 ? 1 : -1);
    const w = 1 + Math.max(0, 0.9 - tHit) * 1.5;
    dx += -uy * side * w; dy += ux * side * w;
    if (tHit < 0.45) urgent = Math.max(urgent, 1);
    else urgent = Math.max(urgent, 0.5);
  }
  if (ai.seenBullets.size > 300) {
    for (const [id, s] of ai.seenBullets) if (now - s.at > 3000) ai.seenBullets.delete(id);
  }
  const len = Math.hypot(dx, dy);
  if (len < 0.01) return null;
  return { x: dx / len, y: dy / len, urgent };
}

// 가려는 방향 앞에 벽이 있으면 벽을 따라 미끄러지듯 돌아서 간다 (벽에 박혀서 떠는 것 방지)
function aiSteer(match, p, ai, mx, my, step) {
  const L = Math.max(40, step * 8);
  const base = Math.atan2(my, mx);
  const free = (ang) => {
    const cx = p.x + Math.cos(ang) * L, cy = p.y + Math.sin(ang) * L;
    if (cx < PLAYER_RADIUS || cx > ARENA_WIDTH - PLAYER_RADIUS || cy < PLAYER_RADIUS || cy > ARENA_HEIGHT - PLAYER_RADIUS) return false;
    if (collidesWithWalls(match.walls, cx, cy, PLAYER_RADIUS)) return false;
    return !collidesWithWalls(match.walls, p.x + Math.cos(ang) * L * 0.5, p.y + Math.sin(ang) * L * 0.5, PLAYER_RADIUS);
  };
  if (free(base)) return { x: mx, y: my };
  for (const off of [0.5, 0.9, 1.3, 1.8]) {
    for (const sign of [ai.strafeDir, -ai.strafeDir]) {
      const ang = base + sign * off;
      if (free(ang)) return { x: Math.cos(ang), y: Math.sin(ang) };
    }
  }
  return { x: mx, y: my };
}

// AI 시야: 플레이어 화면(index.html 의 updateCameraFollow)과 같은 범위. 화면 값을 바꾸면 여기도 같이 바꿔야 함
const AI_VIEW_W = 900;                          // 화면 가로에 보이는 월드 길이
const AI_CAM_TILT = 0.92, AI_CAM_WALL_H = 18;   // 클라이언트의 TILT, WALL_H
const AI_VIEW_H = 620 * AI_CAM_TILT + AI_CAM_WALL_H + 12;
function aiInSight(match, p, x, y) {
  if (ARENA_WIDTH <= 1600 && ARENA_HEIGHT <= 1000) return true; // 작은 맵은 플레이어도 맵 전체가 보임
  const mult = p.starViewMult > 1 ? p.starViewMult : 1;         // 스타파워 '매의 눈'
  const vw = AI_VIEW_W * mult, vh = AI_VIEW_H * mult, m = 40;
  // 플레이어 카메라처럼 맵 가장자리에서는 화면이 안쪽으로 밀림
  let left = p.x - vw / 2, top = p.y * AI_CAM_TILT - 10 - vh / 2;
  left = vw >= ARENA_WIDTH + 2 * m ? (ARENA_WIDTH - vw) / 2 : Math.max(-m, Math.min(ARENA_WIDTH + m - vw, left));
  top = vh >= ARENA_HEIGHT * AI_CAM_TILT + 2 * m + AI_CAM_WALL_H ? (ARENA_HEIGHT * AI_CAM_TILT - AI_CAM_WALL_H - vh) / 2 : Math.max(-m - AI_CAM_WALL_H, Math.min(ARENA_HEIGHT * AI_CAM_TILT + m - vh, top));
  const sy = y * AI_CAM_TILT;
  return x >= left && x <= left + vw && sy >= top && sy <= top + vh;
}

function runAiBot(match, botId, ai, dt, now) {
  if (match.over || now < match.startsAt) return;
  const p = match.players[botId];
  const h = ai.socket.handlers;
  if (!p || !p.alive) {
    // 죽으면 심리 상태 초기화 (리스폰 후에는 다시 맞서 싸움)
    ai.hadTarget = false; ai.mode = 'fight'; ai.hideBush = null; ai.corneredMs = 0; ai.lastHp = null;
    if (p) p.aiMode = 'fight';
    return;
  }

  // 맞으면 좌우 방향을 바꿔서 쉽게 읽히지 않게 함
  if (ai.lastHp !== null && p.hp < ai.lastHp - 1 && Math.random() < ai.profile.hitFlipChance) {
    ai.strafeDir *= -1;
    ai.strafeUntil = now + 500 + Math.random() * 700;
  }
  ai.lastHp = p.hp;

  // 1) 보이는 가장 가까운 적 찾기 (덤불/은신으로 숨은 적은 위치가 없어서 자동으로 제외됨)
  const view = buildVisiblePlayers(match, botId);
  let target = null;
  let dist = Infinity;
  for (const pid in view) {
    const e = view[pid];
    if (e.team === p.team || !e.alive || typeof e.x !== 'number') continue;
    if (!aiInSight(match, p, e.x, e.y)) continue; // 화면 밖의 적은 못 본 것으로 처리 (공격·궁극기·가젯 대상에서 제외)
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < dist) { dist = d; target = e; }
  }

  // 적의 이동 속도 추정 (부드럽게 섞어서 조준 리드에 사용)
  if (target) {
    if (ai.prevTarget && ai.prevTarget.id === target.id) {
      const rvx = (target.x - ai.prevTarget.x) / dt, rvy = (target.y - ai.prevTarget.y) / dt;
      if (Math.hypot(rvx, rvy) < 700) { // 순간이동/돌진 같은 튀는 값은 속도 추정에서 제외
        ai.vx = ai.vx * 0.5 + rvx * 0.5;
        ai.vy = ai.vy * 0.5 + rvy * 0.5;
        const vl = Math.hypot(ai.vx, ai.vy);
        if (vl > 260) { ai.vx *= 260 / vl; ai.vy *= 260 / vl; }
      }
    } else { ai.vx = 0; ai.vy = 0; }
    ai.prevTarget = { id: target.id, x: target.x, y: target.y };
    ai.lastSeen = { x: target.x, y: target.y };
    ai.seenAt = now;
    if (!ai.hadTarget) ai.nextShotAt = Math.max(ai.nextShotAt, now + ai.profile.reactionBaseMs + Math.random() * ai.profile.reactionVarMs); // 처음 발견하면 짧은 반응 시간
  } else {
    ai.prevTarget = null;
  }
  ai.hadTarget = !!target;

  if (now >= ai.aimErrUntil) { ai.aimErr = (Math.random() - 0.5) * ai.profile.aimErrRange; ai.aimErrUntil = now + 250; } // 조준 오차 (약 ±3.5도)

  const basic = p.basic;
  const range = aiBasicRange(basic);
  const projSpeed = aiProjectileSpeed(basic);
  const eRange = aiEnemyRange(match, target); // 상대의 기본공격 사거리 (사거리 비교로 거리 조절)
  const needsLos = aiBasicNeedsLos(basic);
  const losClear = !target || !needsLos || aiLineClear(match, p.x, p.y, target.x, target.y); // 벽에 막혀서 못 맞히는 위치인지
  const outranges = eRange !== null && range > eRange * 1.2;  // 내 사거리가 훨씬 김 → 거리를 유지하며 싸움 (카이팅)
  const outranged = eRange !== null && range < eRange * 0.8;  // 상대 사거리가 훨씬 김 → 빠르게 붙어서 싸움

  // ===== 2) 심리전: 체력 상황에 따라 행동 모드 결정 =====
  const myR = p.hp / (p.maxHp || 1);
  const enR = target ? target.hp / (target.maxHp || 1) : null;
  let fleeAt = 0.3 * ai.bravery;                      // 이 비율보다 체력이 낮아지면 도망 (봇마다 약간 다름)
  if (match.gameMode === 'gemgrab') {
    // 쨍그랩: 보석을 많이 들고 있을수록 죽으면 손해가 크니 더 일찍 도망. 반대로 상대 팀이 이기기 직전이면 끝까지 물고 늘어짐
    const heldGems = p.gems || 0;
    fleeAt += Math.min(0.28, heldGems * 0.03);
    if (gemTeamTotals(match)[p.team === 'A' ? 'B' : 'A'] >= GEM_AI_NEAR_WIN && heldGems < GEM_AI_RICH) fleeAt = Math.min(fleeAt, 0.15);
  }
  const losing = enR === null || enR >= myR * 0.85;   // 적이 나보다 크게 약하지 않음 (적이 훨씬 약하면 끝장을 보려고 계속 싸움)
  const fromX = target ? target.x : (ai.lastSeen ? ai.lastSeen.x : ARENA_WIDTH / 2);
  const fromY = target ? target.y : (ai.lastSeen ? ai.lastSeen.y : ARENA_HEIGHT / 2);
  const nearEdge = p.x < 70 || p.x > ARENA_WIDTH - 70 || p.y < 70 || p.y > ARENA_HEIGHT - 70;
  if (target && dist < 140 && (nearEdge || ai.stuckTicks >= 3)) ai.corneredMs += dt * 1000;
  else ai.corneredMs = Math.max(0, ai.corneredMs - dt * 2000);
  const cornered = ai.corneredMs > 900; // 도망갈 곳이 없이 몰림

  switch (ai.mode) {
    case 'fight':
    case 'chase':
      if (myR < fleeAt && losing) setAiMode(match, p, ai, 'flee', now, fromX, fromY);
      else if ((target && enR < ai.profile.chaseEnemyHp && myR > 0.25) || (ai.mode === 'chase' && !target && now - ai.seenAt < 3500 && myR > 0.25)) ai.mode = 'chase'; // 적이 거의 죽었으면 놓치지 않고 추격 (잠깐 시야에서 사라져도 계속 쫓음)
      else ai.mode = 'fight';
      break;
    case 'flee':
      if (myR >= ai.profile.fleeReturnHp) setAiMode(match, p, ai, 'fight', now);
      else if (cornered) setAiMode(match, p, ai, 'desperate', now);
      // (덤불에 숨는 'hide' 모드로는 넘어가지 않음: 체력이 회복될 때까지 계속 이동하며 공격을 피함)
      break;
    case 'hide': // 더 이상 진입하지 않는 모드 (혹시 남아 있으면 바로 도망 모드로 전환)
      setAiMode(match, p, ai, 'flee', now, fromX, fromY);
      break;
    case 'desperate':
      if (myR >= ai.profile.fleeReturnHp) setAiMode(match, p, ai, 'fight', now);
      else if (now >= ai.modeUntil) setAiMode(match, p, ai, myR < fleeAt && losing ? 'flee' : 'fight', now, fromX, fromY);
      break;
    default:
      ai.mode = 'fight';
  }
  if (match.gameMode === 'gemgrab' && target && ai.mode === 'fight' && gemTeamTotals(match)[p.team === 'A' ? 'B' : 'A'] >= GEM_AI_NEAR_WIN && (p.gems || 0) < GEM_AI_RICH) ai.mode = 'chase'; // 상대 팀 보석이 많으면(= 곧 승리) 적극적으로 쫓아가서 쓰러뜨려 보석을 떨구게 함
  const mode = ai.mode;
  p.aiMode = mode; // 클라이언트가 AI의 상태(도망/추격 등)를 머리 위 이모지로 보여주는 데 사용

  // ===== 3) 이동 / 조준 =====
  let moveX = 0, moveY = 0;
  let aimAngle = p.angle;
  let aimDist = dist;
  let ux = 0, uy = 0;

  if (target) {
    const dx = target.x - p.x, dy = target.y - p.y;
    const d = Math.max(1, dist);
    ux = dx / d; uy = dy / d;

    // 조준: 투사체는 탄속과 적의 속도로 '만나는 지점'을 계산하고, 포물선 투척은 착지 시간만큼 적의 이동을 예측
    let tx = target.x, ty = target.y;
    if (basic.type === 'lob') {
      const lt = (basic.flightTime || 1.25) * 0.8 * ai.profile.leadScale;
      tx = target.x + ai.vx * lt; ty = target.y + ai.vy * lt;
    } else if (projSpeed > 0) {
      const ip = aiInterceptPoint(p, target, ai.vx, ai.vy, projSpeed);
      tx = target.x + (ip.x - target.x) * ai.profile.leadScale;
      ty = target.y + (ip.y - target.y) * ai.profile.leadScale;
    }
    tx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, tx));
    ty = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, ty));
    if ((tx !== target.x || ty !== target.y) && collidesWithSolidWalls(match.walls, tx, ty, PLAYER_RADIUS * 0.6)) { // 예측 지점이 벽 안이면 적을 덜 앞서서 겨눔
      tx = target.x + (tx - target.x) * 0.4; ty = target.y + (ty - target.y) * 0.4;
    }
    aimAngle = Math.atan2(ty - p.y, tx - p.x) + ai.aimErr;
    aimDist = Math.hypot(tx - p.x, ty - p.y);

    if (now >= ai.strafeUntil) {
      if (Math.random() < ai.profile.strafeFlipChance) ai.strafeDir *= -1;
      ai.strafeUntil = now + ai.profile.strafeMinMs + Math.random() * ai.profile.strafeVarMs;
    }
    const sx = -uy * ai.strafeDir * ai.profile.strafeAmp, sy = ux * ai.strafeDir * ai.profile.strafeAmp; // 좌우 이동 폭 (난이도가 낮을수록 작음)

    if (mode === 'flee') {
      // 적의 반대 방향으로 도망 + (있으면) 덤불로 향함 + 가장자리에 몰리지 않게 중앙 쪽으로 보정
      let ex = 0, ey = 0;
      const M = 90;
      if (p.x < M) ex += (M - p.x) / M; else if (p.x > ARENA_WIDTH - M) ex -= (p.x - (ARENA_WIDTH - M)) / M;
      if (p.y < M) ey += (M - p.y) / M; else if (p.y > ARENA_HEIGHT - M) ey -= (p.y - (ARENA_HEIGHT - M)) / M;
      moveX = -ux + ex * 1.5 + sx * 0.7; // 좌우로 지그재그 움직이며 공격을 피함
      moveY = -uy + ey * 1.5 + sy * 0.7;
    } else if (mode === 'hide') {
      // 숨은 곳에서는 움직이지 않고 기다림 (아직 덤불에 도착하지 못했으면 덤불로 이동)
      if (ai.hideBush && !p.inBush) {
        const bx = ai.hideBush.x - p.x, by = ai.hideBush.y - p.y;
        const bd = Math.hypot(bx, by) || 1;
        moveX = bx / bd; moveY = by / bd;
      } else if (!ai.hideBush && dist < range * 1.2) {
        moveX = -ux; moveY = -uy; // 덤불이 없는 맵: 시야에서 벗어날 때까지 물러남
      }
    } else if (mode === 'chase') {
      // 거의 죽은 적은 바짝 쫓아가서 마무리
      const closeIn = Math.max(60, range * 0.55);
      if (dist > closeIn) { moveX = ux + sx * 0.15; moveY = uy + sy * 0.15; } else { moveX = sx; moveY = sy; }
    } else if (mode === 'desperate') {
      // 몰려서 어쩔 수 없이 반격: 물러나지 않고 중간 거리에서 맞섬
      const far = Math.max(90, range * 0.75);
      if (dist > far) { moveX = ux + sx * 0.25; moveY = uy + sy * 0.25; } else { moveX = sx; moveY = sy; }
    } else {
      // fight: 사거리의 중간 거리를 유지하며 좌우로 움직임. 체력이 앞서면 더 바짝, 뒤지면 더 멀리서 싸움
      const edge = Math.max(-1, Math.min(1, myR - (enR === null ? myR : enR)));
      const bandScale = (1 - 0.1 * edge) * ((match.gameMode === 'gemgrab' && (p.gems || 0) >= GEM_AI_RICH) ? 1.35 : 1); // 보석을 많이 들고 있으면 적과 더 멀리서 싸움
      const near = Math.max(50, range * ai.profile.fightNear * bandScale);
      const far = Math.max(80, range * ai.profile.fightFar * bandScale);

      // 페인트: 가끔 물러나는 척해서 상대를 끌어들인 뒤 다시 공격
      if (now >= ai.nextFeintAt) {
        if (dist < range * 1.1 && myR > 0.5 && Math.random() < ai.profile.feintChance) ai.feintUntil = now + 400 + Math.random() * 400;
        ai.nextFeintAt = now + 8000 + Math.random() * 6000;
      }
      const ep = aiEdgePush(p);
      if (!losClear && dist > 90) {
        // 벽 때문에 공격이 막히는 위치면 가만히 있지 않고 각이 열릴 때까지 파고듦
        moveX = ux * 0.9 + sx * 0.7; moveY = uy * 0.9 + sy * 0.7;
      } else if (now < ai.feintUntil) {
        moveX = -ux * 0.9 + sx * 0.3; moveY = -uy * 0.9 + sy * 0.3;
      } else if (p.ammo <= 0 && dist < range * 0.7 && myR < 0.5) { // [공격적] 탄창이 비어도 체력이 넉넉하면 물러나지 않고 계속 압박
        // 탄창이 비었으면 재장전될 때까지 거리를 벌리며 피함 (사람처럼 탄창을 관리)
        moveX = -ux * 0.7 + sx * 0.6 + ep.ex * 1.2; moveY = -uy * 0.7 + sy * 0.6 + ep.ey * 1.2;
      } else if (outranged && myR >= 0.3) {
        // 상대 사거리가 더 긺: 멀리서 맞고만 있지 않고 지그재그로 빠르게 붙어서 싸움
        const closeTo = Math.max(55, range * 0.5);
        if (dist > closeTo) { moveX = ux + sx * 0.55; moveY = uy + sy * 0.55; } else { moveX = sx; moveY = sy; }
      } else if (outranges) {
        // 내 사거리가 더 긺: 상대 사거리 바로 바깥을 유지하며 때리고 빠짐 (카이팅)
        const keepMin = Math.max(near, eRange * 1.1), keepMax = range * 0.95;
        if (dist < keepMin) { moveX = -ux * 0.9 + sx * 0.5 + ep.ex * 1.2; moveY = -uy * 0.9 + sy * 0.5 + ep.ey * 1.2; }
        else if (dist > keepMax) { moveX = ux + sx * 0.25; moveY = uy + sy * 0.25; }
        else { moveX = sx + ep.ex * 0.8; moveY = sy + ep.ey * 0.8; }
      } else if (dist > far) {
        moveX = ux + sx * 0.25; moveY = uy + sy * 0.25;
      } else if (dist < near) {
        moveX = -ux * 0.8 + sx * 0.6; moveY = -uy * 0.8 + sy * 0.6;
      } else {
        moveX = sx; moveY = sy;
      }
    }
  } else if ((mode === 'flee' || mode === 'hide') && ai.lastSeen && now - ai.seenAt < 2500) {
    // 적이 안 보여도 가만히 있지 않고, 마지막으로 본 적의 반대쪽으로 계속 이동 (가장자리에 몰리지 않게 중앙 쪽으로 보정)
    const M = 90;
    let ex = 0, ey = 0;
    if (p.x < M) ex += (M - p.x) / M; else if (p.x > ARENA_WIDTH - M) ex -= (p.x - (ARENA_WIDTH - M)) / M;
    if (p.y < M) ey += (M - p.y) / M; else if (p.y > ARENA_HEIGHT - M) ey -= (p.y - (ARENA_HEIGHT - M)) / M;
    const ax = p.x - ai.lastSeen.x, ay = p.y - ai.lastSeen.y;
    const ad = Math.hypot(ax, ay) || 1;
    moveX = ax / ad + ex * 1.5; moveY = ay / ad + ey * 1.5;
    aimAngle = Math.atan2(ai.lastSeen.y - p.y, ai.lastSeen.x - p.x); // 적이 있던 쪽을 바라봄
  } else if (mode !== 'flee' && mode !== 'hide' && ai.lastSeen && now - ai.seenAt < ai.profile.huntRememberMs) {
    // 놓친 적의 마지막 위치로 이동
    const dx = ai.lastSeen.x - p.x, dy = ai.lastSeen.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 40) { moveX = dx / d; moveY = dy / d; aimAngle = Math.atan2(dy, dx); }
  } else {
    // 아무도 안 보이면 맵을 돌아다님
    if (now >= ai.wanderUntil || Math.hypot(ai.wanderX - p.x, ai.wanderY - p.y) < 40) {
      ai.wanderX = PLAYER_RADIUS + Math.random() * (ARENA_WIDTH - PLAYER_RADIUS * 2);
      ai.wanderY = PLAYER_RADIUS + Math.random() * (ARENA_HEIGHT - PLAYER_RADIUS * 2);
      if (match.gameMode === 'showdown') { // 쏘우다운은 맵이 커서 무작정 돌아다니면 서로 못 만나므로, 살아 있는 다른 참가자 쪽으로 이동
        const foes = Object.values(match.players).filter((q) => q.alive && q.id !== p.id && q.team !== p.team && !q.isCompanion && !q.minion);
        if (foes.length && Math.random() < 0.85) { const f = foes[Math.floor(Math.random() * foes.length)]; ai.wanderX = f.x; ai.wanderY = f.y; }
      }
      if (match.gameMode !== 'showdown' && Math.random() < 0.7) { // [공격적] 적이 안 보여도 가만히 돌아다니지 않고, 대체로 맵 중앙~적 진영(A팀=아래쪽, B팀=위쪽) 쪽으로 전진해서 적을 찾음
        const lo = p.team === 'A' ? 0.4 : 0.1, hi = p.team === 'A' ? 0.9 : 0.6;
        ai.wanderY = ARENA_HEIGHT * (lo + Math.random() * (hi - lo));
      }
      ai.wanderUntil = now + 1800;
    }
    const dx = ai.wanderX - p.x, dy = ai.wanderY - p.y;
    const d = Math.hypot(dx, dy) || 1;
    moveX = dx / d; moveY = dy / d; aimAngle = Math.atan2(dy, dx);
  }

  // ===== 모드별 목표 (싸우면서 동시에 수행) =====
  // 한 가지 역할만 하지 않는다. 이동은 '전투 이동'과 '목표 이동(보석 줍기 / 상대 문 공격 / 우리 문 방어)'을 섞어서 정하고,
  // 공격은 사거리 안에 있는 것을 쏜다 (적이 사거리 안이면 적, 아니면 상대 문). 그래서 적과 싸우는 도중에도 보석 쪽/문 쪽으로 나아간다.
  let gateAtk = null;   // 문지기: 지금 사거리 안에 있는 상대 문
  let gateDist = 0;
  let objX = 0, objY = 0, wObj = 0; // 목표 방향(objX, objY)과 그쪽으로 얼마나 가는지(0~1). 나머지는 전투 이동
  const objectiveOK = mode !== 'flee' && mode !== 'desperate'; // 도망 중이거나 몰렸을 땐 생존이 우선
  // 적과의 거리에 따라 목표 비중 조절: 적이 코앞이면 전투 이동을 더 따르고, 사거리 안이면 쏘면서 목표로 이동, 멀거나 안 보이면 목표로 곧장 감
  const objWeight = (base) => {
    if (!target) return 1;
    if (dist <= range * 0.5) return base * 0.4;
    if (dist <= range * 1.1) return base * 0.7;
    return base;
  };
  if (match.gameMode === 'gatekeeper' && match.gates) {
    const myGate = match.gates[p.team];
    const enGate = match.gates[p.team === 'A' ? 'B' : 'A'];
    if (myGate) { // 우리 문이 맞고 있는지 추적
      if (ai.lastMyGateHp != null && myGate.hp < ai.lastMyGateHp - 1) ai.gateHitAt = now;
      ai.lastMyGateHp = myGate.hp;
    }
    if (objectiveOK) {
      const underAttack = now - ai.gateHitAt < 3000;
      const myGateR = myGate ? myGate.hp / myGate.maxHp : 1;
      const enGateR = enGate ? enGate.hp / enGate.maxHp : 1;
      const racing = enGateR <= 0.25 && enGateR < myGateR; // 상대 문이 거의 부서졌고 우리 문이 더 튼튼하면 방어보다 끝장내기
      const enemyAtGate = !!(target && myGate && Math.hypot(target.x - myGate.x, target.y - myGate.y) < 240); // 적이 우리 문 코앞까지 왔을 때만 방어 (그 전에는 싸우면서 상대 문을 공격)
      if (myGate && !racing && (underAttack || enemyAtGate)) {
        // 방어: 적이 보이면 전투 이동(적에게 다가가 싸움)이 곧 방어. 안 보이는데 문이 맞고 있으면(덤불에 숨은 적) 문 쪽으로 돌아와 경계
        if (!target) {
          const gd = Math.hypot(myGate.x - p.x, myGate.y - p.y) || 1;
          if (gd > 110) { objX = (myGate.x - p.x) / gd; objY = (myGate.y - p.y) / gd; }
          else { objX = -((myGate.y - p.y) / gd) * ai.strafeDir * 0.6; objY = ((myGate.x - p.x) / gd) * ai.strafeDir * 0.6; }
          wObj = 1;
          aimAngle = ai.lastSeen ? Math.atan2(ai.lastSeen.y - p.y, ai.lastSeen.x - p.x) : Math.atan2(ARENA_HEIGHT / 2 - p.y, ARENA_WIDTH / 2 - p.x);
        }
      } else if (enGate && enGate.hp > 0) {
        // 공격: 적과 싸우는 중이어도 상대 문 쪽으로 나아가고, 사거리 안에 들어오면 (적이 사거리 밖일 때) 문을 때림
        gateDist = Math.hypot(enGate.x - p.x, enGate.y - p.y);
        const toX = (enGate.x - p.x) / (gateDist || 1), toY = (enGate.y - p.y) / (gateDist || 1);
        if (gateDist > range * 0.8) { objX = toX; objY = toY; }
        else { objX = -toY * ai.strafeDir * 0.5; objY = toX * ai.strafeDir * 0.5; } // 사거리 안이면 살짝 좌우로 움직이며 때림
        wObj = objWeight(0.9);
        if (mode === 'chase') wObj *= 0.4; // 거의 죽은 적을 쫓는 중에는 마무리 우선
        if (gateDist <= range * 0.95) gateAtk = enGate;
        const enemyInRange = !!(target && dist <= range * 1.02 + 10);
        if (!enemyInRange) { aimAngle = Math.atan2(enGate.y - p.y, enGate.x - p.x); aimDist = gateDist; }
      }
    }
  } else if (match.gameMode === 'gemgrab' && match.gems && objectiveOK) {
    const hunting = gemTeamTotals(match)[p.team === 'A' ? 'B' : 'A'] >= GEM_AI_NEAR_WIN && (p.gems || 0) < GEM_AI_RICH;
    const huntFresh = hunting && (target || (ai.lastSeen && now - ai.seenAt < 4000)); // 상대가 이기기 직전이면 보석보다 적을 쫓음
    const gem = aiPickGem(match, p, target);
    if (gem) {
      const gemD = Math.hypot(gem.x - p.x, gem.y - p.y) || 1;
      objX = (gem.x - p.x) / gemD; objY = (gem.y - p.y) / gemD;
      if (gemD < 90) {
        wObj = target && dist < 60 ? 0.8 : 1; // 바로 앞의 보석은 싸우는 중이어도 챙김
      } else {
        wObj = objWeight(0.9);
        if (huntFresh) wObj = Math.min(wObj, 0.15);
        else if (target && (target.gems || 0) >= 6) wObj *= 0.6; // 보석을 많이 든 적은 쓰러뜨리면 보석이 쏟아지니 싸움을 우선
        if (mode === 'chase') wObj *= 0.4;
      }
      if (!target) aimAngle = Math.atan2(gem.y - p.y, gem.x - p.x);
    } else if (!target && !huntFresh) {
      // 보석이 없으면 구멍 근처(덤불이 있으면 덤불에 숨어서)에서 다음 보석을 기다림
      const spot = aiGemCampSpot(match);
      const sd = Math.hypot(spot.x - p.x, spot.y - p.y) || 1;
      if (sd > 28) { objX = (spot.x - p.x) / sd; objY = (spot.y - p.y) / sd; aimAngle = Math.atan2(spot.y - p.y, spot.x - p.x); }
      wObj = 1;
    }
  } else if (match.gameMode === 'zonekeeper' && match.zone && objectiveOK) {
    // 자리지기: 중앙 원으로 가서 원 안에 머무름 (원 안에서는 살짝 좌우로 움직이며 싸움). 점령 팀이 되려면 원 안에 있어야 하므로 항상 중앙이 목표
    const zc = zoneCircle();
    const zd = Math.hypot(zc.x - p.x, zc.y - p.y) || 1;
    if (zd > zc.r * 0.6) { objX = (zc.x - p.x) / zd; objY = (zc.y - p.y) / zd; }
    else { objX = -((zc.y - p.y) / zd) * ai.strafeDir * 0.5; objY = ((zc.x - p.x) / zd) * ai.strafeDir * 0.5; }
    wObj = objWeight(0.9);
    if (mode === 'chase') wObj *= 0.4; // 거의 죽은 적을 쫓는 중에는 마무리 우선
    if (!target) aimAngle = Math.atan2(zc.y - p.y, zc.x - p.x);
  } else if (match.gameMode === 'showdown' && objectiveOK) {
    // 쏘우다운: 가까운 에너지 드링크를 줍고, 없으면 가장 가까운 상자를 부순다 (적과 싸우는 중에도 목표 쪽으로 나아감)
    const goal = aiPickShowdownGoal(match, p);
    if (goal) {
      const gd = Math.hypot(goal.x - p.x, goal.y - p.y) || 1;
      const toX = (goal.x - p.x) / gd, toY = (goal.y - p.y) / gd;
      if (goal.kind === 'drink') {
        objX = toX; objY = toY;
        wObj = gd < 90 ? (target && dist < 60 ? 0.8 : 1) : objWeight(0.9);
        if (mode === 'chase') wObj *= 0.4;
        if (!target) aimAngle = Math.atan2(goal.y - p.y, goal.x - p.x);
      } else {
        gateDist = gd;
        if (gd > range * 0.8) { objX = toX; objY = toY; }
        else { objX = -toY * ai.strafeDir * 0.5; objY = toX * ai.strafeDir * 0.5; } // 사거리 안이면 살짝 좌우로 움직이며 때림
        wObj = objWeight(0.9);
        if (mode === 'chase') wObj *= 0.4;
        if (gd <= range * 0.95) gateAtk = goal;
        const enemyInRange = !!(target && dist <= range * 1.02 + 10);
        if (!enemyInRange) { aimAngle = Math.atan2(goal.y - p.y, goal.x - p.x); aimDist = gd; }
      }
    }
  }
  if (wObj > 0) {
    const cl = Math.hypot(moveX, moveY);
    const cvx = cl > 0.01 ? moveX / cl : 0, cvy = cl > 0.01 ? moveY / cl : 0;
    let bx = cvx * (1 - wObj) + objX * wObj;
    let by = cvy * (1 - wObj) + objY * wObj;
    if (Math.hypot(bx, by) < 0.35 && Math.hypot(objX, objY) > 0.01) { bx = objX; by = objY; } // 전투 이동과 목표 방향이 정반대라 상쇄되면 목표 우선
    moveX = bx; moveY = by;
  }

  const step = AI_MOVE_SPEED * ai.profile.moveScale * (p.speedMultiplier || 1) * dt;

  // 날아오는 투사체/착지 지점 회피: 위험하면 원래 움직임에 회피 방향을 섞는다 (곧 맞을수록 회피를 우선)
  const dodge = aiDodgeVector(match, p, ai, now);
  if (dodge) {
    const cl2 = Math.hypot(moveX, moveY);
    const cx2 = cl2 > 0.01 ? moveX / cl2 : 0, cy2 = cl2 > 0.01 ? moveY / cl2 : 0;
    const k = ai.profile.dodgeWeight * (dodge.urgent > 0.9 ? 1 : 0.65); // 난이도가 낮을수록 회피보다 원래 움직임을 따름
    moveX = cx2 * (1 - k) + dodge.x * k;
    moveY = cy2 * (1 - k) + dodge.y * k;
  }

  // 독구름 회피: 1.5초 뒤 독구름이 닿을 자리에 있으면 안전 구역(가장 가까운 안쪽 지점 + 맵 중앙 쪽)으로 빠져나옴.
  // 이미 독구름에 닿아 있으면 싸움/회피보다 탈출을 최우선
  const poisonSafe = aiPoisonSafeRect(match, now, 1.5, 25);
  if (poisonSafe && !aiInRect(poisonSafe, p.x, p.y)) {
    const sx = Math.max(poisonSafe.x1, Math.min(poisonSafe.x2, p.x)), sy = Math.max(poisonSafe.y1, Math.min(poisonSafe.y2, p.y));
    const sd = Math.hypot(sx - p.x, sy - p.y) || 1;
    const cd = Math.hypot(ARENA_WIDTH / 2 - p.x, ARENA_HEIGHT / 2 - p.y) || 1;
    let ox = (sx - p.x) / sd * 0.7 + (ARENA_WIDTH / 2 - p.x) / cd * 0.3;
    let oy = (sy - p.y) / sd * 0.7 + (ARENA_HEIGHT / 2 - p.y) / cd * 0.3;
    const ol = Math.hypot(ox, oy) || 1; ox /= ol; oy /= ol;
    const k = aiTouchingPoison(match, p, now) ? 0.95 : 0.75;
    const cl3 = Math.hypot(moveX, moveY);
    const cx3 = cl3 > 0.01 ? moveX / cl3 : 0, cy3 = cl3 > 0.01 ? moveY / cl3 : 0;
    moveX = cx3 * (1 - k) + ox * k;
    moveY = cy3 * (1 - k) + oy * k;
  }

  // 슈퍼축구: 공을 가지면 상대 골대로 몰고 가서 차고, 공이 비었거나 적이 가지면 공을 쫓아감
  let soccerKick = false;
  const sb = match.soccer && match.soccer.ball;
  if (sb) {
    const goalX = ARENA_WIDTH / 2, goalY = p.team === 'A' ? ARENA_HEIGHT - 8 : 8;
    const owner = sb.holder ? match.players[sb.holder] : null;
    let gx = null, gy = null;
    if (sb.holder === botId) {
      gx = goalX; gy = goalY;
      aimAngle = Math.atan2(goalY - p.y, goalX - p.x);
      soccerKick = Math.hypot(goalX - p.x, goalY - p.y) < 280 && aiLineClear(match, p.x, p.y, goalX, goalY);
      const mate = soccerKick ? null : soccerPassTarget(match, p, goalX, goalY); // 바로 슛할 수 있으면 슛 우선
      if (mate) {
        aimAngle = Math.atan2(mate.y + (goalY > p.y ? 25 : -25) - p.y, mate.x - p.x); // 달려가는 방향으로 살짝 앞에 줌
        soccerKick = true;
      }
    } else if (!owner) { gx = sb.x; gy = sb.y; }
    else if (owner.team !== p.team) { if (!target) aimAngle = Math.atan2(sb.y - p.y, sb.x - p.x); gx = sb.x; gy = sb.y; }
    else { gx = owner.x + (p.x < owner.x ? -90 : 90); gy = owner.y + (p.team === 'A' ? 80 : -80); } // 같은 편이 가지면 옆에서 앞서감
    if (gx !== null) {
      const l = Math.hypot(gx - p.x, gy - p.y);
      moveX = l > 6 ? (gx - p.x) / l : 0;
      moveY = l > 6 ? (gy - p.y) / l : 0;
    }
  }

  // 벽에 끼면 잠시 옆으로 빠져나옴
  if (ai.lastX !== null && ai.intended) {
    const moved = Math.hypot(p.x - ai.lastX, p.y - ai.lastY);
    ai.stuckTicks = moved < step * 0.3 ? ai.stuckTicks + 1 : 0;
    if (ai.stuckTicks >= 4) {
      const rot = (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - 0.5) * 0.8);
      const base = Math.atan2(moveY || 0.001, moveX || 0.001) + rot;
      ai.unstickX = Math.cos(base); ai.unstickY = Math.sin(base);
      ai.unstickUntil = now + 600 + Math.random() * 600;
      ai.stuckTicks = 0;
    }
  } else if (!ai.intended) {
    ai.stuckTicks = 0;
  }
  if (now < ai.unstickUntil) { moveX = ai.unstickX; moveY = ai.unstickY; }
  else if (Math.hypot(moveX, moveY) > 0.01 && !p.wallPass) { // 앞에 벽이 있으면 벽을 따라 돌아서 감
    const sv = aiSteer(match, p, ai, moveX, moveY, step);
    moveX = sv.x; moveY = sv.y;
  }
  const ml = Math.hypot(moveX, moveY);
  ai.intended = ml > 0.01;
  ai.lastX = p.x; ai.lastY = p.y;
  if (ml > 0.01) { moveX /= ml; moveY /= ml; } else { moveX = 0; moveY = 0; }
  // 마지막 안전장치: 안전 구역 안에 있는데 이번 걸음이 독구름 쪽으로 나가게 되면 그 방향 성분을 지워서 경계를 따라 미끄러지게 함 (적을 쫓거나 도망칠 때도 독구름에 들어가지 않음)
  const poisonGuard = aiPoisonSafeRect(match, now, 0.6, 8);
  if (poisonGuard && aiInRect(poisonGuard, p.x, p.y) && (moveX || moveY)) {
    const nx = p.x + moveX * step, ny = p.y + moveY * step;
    if ((nx < poisonGuard.x1 && moveX < 0) || (nx > poisonGuard.x2 && moveX > 0)) moveX = 0;
    if ((ny < poisonGuard.y1 && moveY < 0) || (ny > poisonGuard.y2 && moveY > 0)) moveY = 0;
    const gl = Math.hypot(moveX, moveY);
    if (gl > 0.01) { moveX /= gl; moveY /= gl; } else { moveX = 0; moveY = 0; }
  }

  // 이동 + 조준 (사람의 playerUpdate 와 같은 핸들러)
  h.playerUpdate({ x: p.x + moveX * step, y: p.y + moveY * step, angle: aimAngle });

  // ===== 4) 기본 공격 =====
  if (holdsBall(match, p)) { if (soccerKick) h.shoot(); return; } // 공을 가진 봇은 차는 것만 함
  // 모드별 공격 성향: 도망 중에는 가끔 뒤돌아 반격, 숨어 있을 땐 가까이 온 적만 기습, 추격 중에는 더 자주 발사
  let canAttack = ((target && dist <= range * 1.02 + 10 && now >= ai.feintUntil && losClear) || (gateAtk && gateDist <= range * 0.95)); // 문지기 모드: 보이는 적이 없으면 사거리 안의 상대 문을 공격
  if (mode === 'flee') canAttack = canAttack && basic.type !== 'charge' && Math.random() < 0.5;
  if (mode === 'hide') canAttack = canAttack && dist < 230;
  if (basic.spray && basic.spray.minDistance) canAttack = canAttack && ((target && dist >= basic.spray.minDistance) || (gateAtk && gateDist >= basic.spray.minDistance)); // 근거리 사각지대 안에서는 AI가 탄창을 낭비하지 않음
  const rateScale = mode === 'chase' ? 0.7 : mode === 'flee' ? 1.4 : 1;

  if (canAttack) {
    if (basic.type === 'charge') {
      // 충전 공격(똥파리)은 원래 탄창이 없지만, AI 대결에서는 다른 캐릭터처럼 탄창(maxAmmo발)을 쓰고 시간이 지나면 한 발씩 재장전됨
      if (!p.chargeStartAt) {
        if (now >= ai.nextShotAt && p.ammo > 0) { h.chargeStart(); ai.chargeReleaseAt = now + 600 + Math.random() * 900; }
      } else if (now >= ai.chargeReleaseAt) {
        const lastShotBefore = p.lastShotAt;
        h.chargeRelease({ angle: aimAngle });
        if (p.lastShotAt !== lastShotBefore) p.ammo = Math.max(0, p.ammo - 1); // 실제로 발사됐을 때만 탄창 1발 소모
        ai.nextShotAt = now + (500 + Math.random() * 500) * rateScale * ai.profile.shotDelayScale;
      }
    } else if (now >= ai.nextShotAt && p.ammo > 0) {
      if (basic.type === 'lob') {
        const maxD = basic.distance;
        const minD = Math.min(maxD, basic.minDistance || 0);
        h.shoot({ distance: Math.max(minD, Math.min(maxD, aimDist + (Math.random() - 0.5) * 20)) });
      } else {
        h.shoot();
      }
      ai.nextShotAt = now + (p.ammo <= 1 ? 600 + Math.random() * 450 : 280 + Math.random() * 380) * rateScale * ai.profile.shotDelayScale; // 탄창이 1발 이하로 남으면 조금 아껴서 쏨 ([공격적] 기존 900~1600 / 350~900)
    }
  } else if (p.chargeStartAt && (!target || mode === 'flee')) {
    h.chargeCancel();
  }

  // ===== 5) 궁극기 / 가젯 (0.25초마다 판단) =====
  if (now < ai.nextAbilityAt) return;
  ai.nextAbilityAt = now + ai.profile.abilityIntervalMs;

  const offensiveOK = mode === 'fight' || mode === 'chase' || mode === 'desperate' || (mode === 'hide' && target && dist < 230);

  // 하이퍼 차지: 게이지가 가득 찼고 적과 싸울 만한 거리에 있으면 발동 (궁극기보다 먼저 켜서 강화된 궁극기를 씀)
  if (p.hasHyper && p.hyper && p.hyperCharge >= 100 && !(p.hyperUntil && now < p.hyperUntil)) {
    if (offensiveOK && target && dist < range * 1.8 && Math.random() < 0.95) h.hyper();
  }

  if (p.ultimateCharge >= 100) {
    const ult = p.ultimate;
    const ur = aiUltRange(ult);
    let use = false;
    let arg;
    if (ult.type === 'ropeSmash') use = !!target && dist < ult.speed * ult.lifetime * 0.9;
    else if (ult.type === 'station') { // 역 근처에서 싸우면 순환, 아니면 적 쪽에 설치
      const mine = (match.stations || []).filter((s) => s.ownerId === p.id).length;
      if (target && mine >= 2 && nearestOwnStation(match, p, ult.startRange)) { use = true; arg = { ride: true }; }
      else { use = !!target && dist < 600; arg = { distance: Math.min(dist, ult.distance) }; }
    } else
    if (ult.type === 'heal') use = myR < 0.55;
    else if (ult.type === 'grab') use = offensiveOK && !!target && dist > 130 && dist < (ult.range || 750) * 0.85; // 중간: 손은 벽을 무시하므로 시야와 상관없이 사거리 안의 적에게 사용
    else if (ult.type === 'phase') use = !!target && (mode === 'flee' || mode === 'desperate' || (dist > 260 && dist < 800)); // 중간: 도망칠 때나 적에게 달려들 때 벽을 뚫고 이동
    else if (ult.type === 'teamHeal') { // 아군 전체(자신 포함)의 부족한 체력 합이 충분히 크거나 누군가 위험할 때 사용
      let missing = 0; let danger = false;
      for (const q of Object.values(match.players)) {
        if (q.team !== p.team || !q.alive) continue;
        missing += q.maxHp - q.hp;
        if (q.hp / (q.maxHp || 1) < 0.4) danger = true;
      }
      use = missing >= (ult.healAmount || 2000) * 1.2 || (danger && missing >= (ult.healAmount || 2000) * 0.6);
    }
    else if (ult.type === 'totem') use = !!target && dist < 600 && !match.turrets.some((t) => t.isTotem && t.ownerId === p.id && t.hp > 0); // 달걀귀신: 싸우는 곳에 토템이 없을 때 설치
    else if (ult.type === 'stealth') use = !!target && dist < (mode === 'flee' ? 650 : 500) && mode !== 'hide'; // 도망칠 때 적극적으로 사용
    else if (!offensiveOK) use = false; // 도망/은신 중에는 공격 궁극기를 아낌
    else if (ult.type === 'overdrive') use = !!target && dist < 700; // 지방이: 적이 가까이 있으면 사용
      else if (ult.type === 'summonBomb') use = !!target && dist < 650; // 맥심: 추격 폭탄은 적이 가까이 있으면 사용
    else if (ult.type === 'leap' || ult.type === 'blackhole' || ult.type === 'fireLob' || ult.type === 'teleportLob' || ult.type === 'healLob') {
      use = !!target && dist <= ult.distance * 0.95 && dist >= Math.min(ult.distance, ult.minDistance || 0);
      arg = { distance: dist };
    } else if (ult.type === 'dash' || ult.type === 'burst' || ult.type === 'pushDash' || ult.type === 'chainDash' || ult.type === 'bounceDash') use = !!target && dist < ur * (mode === 'chase' ? 1.0 : 0.9) && (losClear || !!ult.pierceWalls);
    else use = !!target && dist < Math.min(ur, 350) && (losClear || !!ult.pierceWalls);
    const finisher = !!target && enR !== null && enR < 0.4; // 적이 거의 죽었으면 마무리로 바로 사용
    if (use && Math.random() < (finisher ? 1 : ai.profile.ultChance) * ai.profile.abilityChance) h.ultimate(arg);
  }

  const g = p.gadget;
  if (g && !(p.gadgetCooldownLeft > 0)) {
    let use = false;
    const escaping = mode === 'flee' || mode === 'desperate';
    if (g.type === 'stationRecycle') use = p.ultimateCharge < 100 && !!nearestOwnStation(match, p, g.range) && (match.stations || []).filter((s) => s.ownerId === p.id).length >= 3;
    else
    if (g.type === 'bodySwap') use = !p.isCompanion && myR < 0.55 && !!findCompanion(match, p.id); // 당황: 체력이 깎였을 때 짝꿍과 몸을 바꿔 회복
    else if (g.type === 'heal') use = myR < 0.6;
    else if (g.type === 'allHeal') use = p.ammo >= g.ammoCost && Object.values(match.players).some((q) => q.alive && q.team === p.team && q.hp < q.maxHp * 0.65);
    else if (g.type === 'reloadAmmo') use = p.ammo === 0;
    else if (g.type === 'reloadBoost') use = !!target && p.ammo <= 1;
    else if (g.type === 'ultCharge') use = !!target && p.ultimateCharge < 60;
    else if (g.type === 'grapple') { // 밧줄 돌진: 벽에 막히지 않고 밧줄이 닿는 거리의 적에게 붙고 싶을 때 사용 (도망칠 때는 아낌)
      const ropeR = (g.speed || 1500) * (g.lifetime || 0.3);
      use = offensiveOK && !!target && dist > 190 && dist < ropeR * 0.9 && aiLineClear(match, p.x, p.y, target.x, target.y);
    }
    else if (g.type === 'stealth') use = escaping && !!target && dist < 420; // 짭새: 위험할 때 은신
    else if (g.type === 'samjang') {
      use = escaping && !!target && dist < 380; // 위험할 때 탈출용: 적의 반대쪽(맵 안쪽 쪽으로 보정)으로 이동
      if (use) {
        let ex = p.x - target.x, ey = p.y - target.y;
        const el = Math.hypot(ex, ey) || 1;
        ex /= el; ey /= el;
        const edge = aiEdgePush(p);
        p.angle = Math.atan2(ey + edge.ey * 1.5, ex + edge.ex * 1.5);
      }
    } else if (g.type === 'leap') {
      use = offensiveOK && !!target && dist < g.distance * 0.9 && dist > (g.minDistance || 0) * 0.8; // 적이 점프 거리 안에 있을 때 착지 공격 (AI는 적 방향으로 점프)
    } else if (g.type === 'launchDash') {
      use = offensiveOK && !!target && dist < g.speed * g.duration + PLAYER_RADIUS * 2 && dist > PLAYER_RADIUS; // 마정원: 적이 돌진 거리 안에 있을 때 돌진해서 띄움
    } else if (g.type === 'windShot') {
      const gr = g.speed * g.lifetime;
      const enemyP = target && match.players[target.id];
      use = !!enemyP && enemyP.shieldHp > 0 && dist < gr * 0.9 && losClear && offensiveOK; // 적의 보호막이 있을 때만 파괴 바람 사용
    } else if (g.type === 'burst' || g.type === 'poopBomb' || g.type === 'rocketBlast') {
      const gr = g.speed && g.lifetime ? g.speed * g.lifetime : 350;
      use = offensiveOK && !!target && dist < gr * 0.9;
    } else if (g.type === 'powerCharge') use = (mode === 'fight' || mode === 'chase') && !!target && dist < 400;
    else if (g.type === 'totemTeleport') use = escaping && !!target && dist < 350 && match.turrets.some((t) => t.isTotem && t.ownerId === p.id && t.hp > 0 && Math.hypot(t.x - p.x, t.y - p.y) > 250); // 달걀귀신: 위험할 때 토템으로 도망
    else if (g.type === 'teleport') use = escaping && !!target && dist < 350; // 위험할 때 탈출용
    else if (g.type === 'maximBlast') use = !!target && dist < g.pushRadius * 0.9 && mode !== 'hide'; // 맥심: 적이 폭발 범위 안일 때
    else if (g.type === 'shieldPush' || g.type === 'shockwave' || g.type === 'spinStun') use = !!target && dist < gadgetRangeFor(g) && mode !== 'hide'; // 적이 파동 범위 안에 있을 때만 사용
    else if (g.type === 'reflect') {
      // 적의 투사체가 자신 쪽으로 날아오고 있으면 사용
      use = match.bullets.some((b) => !b.lob && b.team !== p.team && Math.hypot(b.x - p.x, b.y - p.y) < 400 && (b.vx * (p.x - b.x) + b.vy * (p.y - b.y)) > 0);
    } else if (g.type === 'speedBoost' || g.type === 'guardBoost' || g.type === 'teamSpeedBoost' || g.type === 'sprint' || g.type === 'invincible' || g.type === 'shield') {
      use = !!target && dist < (escaping ? 600 : 400) && mode !== 'hide'; // 도망칠 때 탈출용으로 사용
      if (use && g.type === 'sprint' && mode === 'flee' && (moveX || moveY)) {
        h.playerUpdate({ x: p.x, y: p.y, angle: Math.atan2(moveY, moveX) }); // 돌진은 바라보는 방향으로 나가므로, 도망 방향을 보고 사용
      }
    } else use = !!target && dist < 400;
    if (use && Math.random() < ai.profile.gadgetChance * ai.profile.abilityChance) h.gadget(g.type === 'leap' ? { distance: dist } : undefined); // 점프 가젯은 적에게 정확히 착지하도록 적까지의 거리를 보냄
  }
}

// AI 봇에게 줄 스킨: 그 캐릭터의 스킨 중 하나를 무작위로 장착 (스킨이 없는 캐릭터는 null). 스킨은 외형만 바꾸므로 성능에는 영향이 없다
function randomAiSkin(charId) {
  const pool = Object.values(SKINS).filter((sk) => sk.characterId === charId).map((sk) => sk.id);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}

// AI전 시작: 사람 1명 + 무작위 캐릭터를 쓰는 AI 봇 1명의 1:1 매치. 대기열을 거치지 않고 바로 시작한다.
// AI 봇에게 줄 기어: 카탈로그에서 서로 다른 3개를 무작위로 골라 장착한 것으로 계산한다 (사람과 같은 gearBonusOf 를 사용)
function randomAiGear(charId) {
  const hasHyperSpec = !!(CHARACTERS[charId] && CHARACTERS[charId].hyper);
  const pool = GEAR_CATALOG.filter((g) => (hasHyperSpec || g.id !== 'hyper_extend') && gearAllowedOn(g.id, charId)).map((g) => g.id); // 하이퍼가 없는 캐릭터에게 '하이퍼 연장'은 의미 없음
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const picks = pool.slice(0, GEAR_MAX_PER_CHARACTER);
  return gearBonusOf({ gears: picks.map((gearId, i) => ({ uid: `ai_gear_${i}`, gearId, charId })) }, charId);
}

// ===== AI 이름: 진짜 플레이어 닉네임처럼 보이게 만든다 (아이디 규칙 2~12자 한글/영문/숫자/밑줄을 지킴). 한 매치 안에서 겹치지 않게 usedNames 에 기록 =====
const AI_NAME_ADJ = ['용감한', '졸린', '배고픈', '빠른', '느긋한', '엉뚱한', '수줍은', '씩씩한', '귀여운', '화난', '행복한', '쿨한', '까칠한', '든든한', '심심한', '반짝이는'];
const AI_NAME_NOUN = ['토끼', '고양이', '호랑이', '다람쥐', '곰돌이', '펭귄', '여우', '판다', '감자', '두부', '라떼', '햄찌', '거북이', '독수리', '붕어빵', '마카롱'];
const AI_NAME_KO = ['민준', '서연', '지호', '하은', '도윤', '수아', '예준', '지우', '시우', '서윤', '준서', '채원', '건우', '나연', '현우', '유나'];
const AI_NAME_EN = ['kimchi', 'shadow', 'nova', 'pixel', 'storm', 'mango', 'tiger', 'panda', 'rocket', 'cookie', 'ninja', 'blue', 'frost', 'luna', 'zero', 'mocha'];
function randomAiName(usedNames) {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const digits = (n) => String(Math.floor(Math.random() * Math.pow(10, n))).padStart(n, '0');
  const makers = [
    () => pick(AI_NAME_ADJ) + pick(AI_NAME_NOUN),            // 용감한토끼
    () => pick(AI_NAME_KO) + digits(2),                      // 민준37
    () => pick(AI_NAME_KO) + '_' + digits(2),                // 서연_07
    () => pick(AI_NAME_EN) + '_' + digits(2),                // nova_77
    () => pick(AI_NAME_EN) + digits(Math.random() < 0.5 ? 2 : 3), // shadow412
    () => pick(AI_NAME_EN).replace(/^./, (c) => c.toUpperCase()) + digits(2), // Mango21
    () => pick(AI_NAME_EN) + pick(AI_NAME_NOUN),             // mango토끼
  ];
  for (let tries = 0; tries < 30; tries++) {
    const name = pick(makers)();
    const key = name.toLowerCase();
    if (!USERNAME_RE.test(name)) continue;
    if (usedNames && [...usedNames].some((u) => String(u).toLowerCase() === key)) continue;
    if (usedNames) usedNames.add(name);
    return name;
  }
  const fallback = 'player' + digits(4);
  if (usedNames) usedNames.add(fallback);
  return fallback;
}

// AI 5:5 랜덤 모드: 매 판 하나를 무작위로 골라 10명 모두에게 똑같이 적용
const RANDOM_MODIFIERS = [
  { id: 'ult', name: '⚡ 궁극기 충전', desc: '궁극기 충전량 50% 증가', ultCharge: 1.5 },
  { id: 'speed', name: '💨 가속', desc: '이동속도와 모든 탄속 20% 증가', moveSpeed: 1.2, bulletSpeed: 1.2 },
  { id: 'reload', name: '🔫 속사', desc: '재장전 속도 30% 증가', reload: 1.3 },
  { id: 'hp', name: '💔 유리몸', desc: '모두의 체력 30% 감소', hp: 0.7 },
];
function randomModifier() { return RANDOM_MODIFIERS[Math.floor(Math.random() * RANDOM_MODIFIERS.length)]; }

function startAiMatch(socket, characterId, userKey, level, trophies, skin, hyper, difficulty, gear, aiMode) {
  const usedNames = new Set([socket.data.displayName]); // 이 매치에서 이미 쓰인 이름 (내 이름과 AI 이름끼리 겹치지 않게)
  const diff = aiDifficultyOf(difficulty);
  const mode = aiMode === '5v5' ? '5v5' : aiMode === '2v2' ? '2v2' : aiMode === 'showdown' ? 'showdown' : '1v1';
  const ids = Object.keys(CHARACTERS);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } // 섞어서 AI끼리 캐릭터가 겹치지 않게 뽑음
  const makeBot = (botCharId) => {
    aiBotCounter += 1;
    const botSocket = createBotSocket(`ai_${aiBotCounter}`);
    return { socket: botSocket, name: randomAiName(usedNames), characterId: botCharId, userKey: null, trophies: 0, level, isBot: true, skin: randomAiSkin(botCharId), hyper: !!CHARACTERS[botCharId].hyper, gear: randomAiGear(botCharId) }; // AI도 무작위 기어 3개를 장착하고, 하이퍼 차지가 있는 캐릭터는 하이퍼 차지를 사용
  };
  const me = { socket, name: socket.data.displayName, characterId, userKey, trophies: trophies || 0, level, skin: skin || null, hyper: !!hyper, gear: gear || null };
  // startMatch 는 앞쪽 teamSize 명을 A팀(나와 같은 편), 나머지를 B팀으로 배정한다
  // 1:1 → [나, 적AI] / 2:2 → [나, 내 편 AI, 적AI, 적AI]
  const entries = mode === 'showdown'
    ? [me, makeBot(ids[0]), makeBot(ids[1]), makeBot(ids[2]), makeBot(ids[3])]
    : mode === '5v5'
    ? [me, ...ids.slice(0, 9).map(makeBot)] // 나 + 아군 AI 4명, 적 AI 5명
    : mode === '2v2'
    ? [me, makeBot(ids[0]), makeBot(ids[1]), makeBot(ids[2])]
    : [me, makeBot(ids[0])];
  startMatch(mode, entries, { ai: true, aiDifficulty: diff.id, aiTrophies: trophies || 0, modifier: mode === '5v5' ? randomModifier() : null }); // AI 난이도는 내 캐릭터 트로피에 맞춰짐
}

// AI 듀얼: 나는 고른 캐릭터 3개, AI는 무작위로 서로 다른 캐릭터 3개 (레벨은 내 캐릭터 평균, 무작위 기어). AI 난이도는 내 첫 캐릭터의 트로피에 맞춰짐
function startAiDuelMatch(socket, userKey, lineup) {
  const diff = aiDifficultyOf();
  const ids = Object.keys(CHARACTERS);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const avgLevel = Math.max(1, Math.round(lineup.reduce((s, l) => s + (l.level || 1), 0) / lineup.length));
  const botLineup = ids.slice(0, MODES.duel.lineupSize).map((characterId) => ({ characterId, trophies: 0, level: avgLevel, skin: randomAiSkin(characterId), hyper: !!CHARACTERS[characterId].hyper, gear: randomAiGear(characterId) }));
  aiBotCounter += 1;
  const botSocket = createBotSocket(`ai_${aiBotCounter}`);
  const bf = botLineup[0];
  const first = lineup[0];
  const me = { socket, name: socket.data.displayName, characterId: first.characterId, userKey, trophies: first.trophies, level: first.level, skin: first.skin, hyper: first.hyper, gear: first.gear, lineup };
  const bot = { socket: botSocket, name: randomAiName(new Set([socket.data.displayName])), characterId: bf.characterId, userKey: null, trophies: 0, level: bf.level, isBot: true, skin: bf.skin, hyper: bf.hyper, gear: bf.gear, lineup: botLineup };
  startMatch('duel', [me, bot], { ai: true, aiDifficulty: diff.id, aiTrophies: first.trophies || 0 });
}

// ===== 훈련장 =====
// 혼자 허수아비(안 움직이고 안 때리는 상대)를 치면서 연습하는 모드. 트로피/코인/전적/미션은 기록하지 않고, 나가기 전에는 끝나지 않는다.
function startTrainingMatch(socket, characterId, userKey, level, trophies, skin, hyper, gear) {
  aiBotCounter += 1;
  const botSocket = createBotSocket(`train_${aiBotCounter}`);
  const entries = [
    { socket, name: socket.data.displayName, characterId, userKey, trophies: trophies || 0, level, skin: skin || null, hyper: !!hyper, gear: gear || null },
    { socket: botSocket, name: '🎯 허수아비', characterId, userKey: null, trophies: 0, level: 1, isBot: true, hyper: false, gear: null },
  ];
  startMatch('1v1', entries, { training: true });
}

// ===== 보스전 =====
// 보스는 '닭'과 같은 구조물(match.chickens 에 boss:true 로 들어감)이라서, 기존의 모든 공격(총알/근접/폭발/웅덩이 등)이 그대로 보스에게 통한다.
function findFreeSpot(walls, x, y, r) { // 벽에 겹치지 않는 가장 가까운 자리 (큰 보스가 벽에 끼지 않게)
  const ok = (px, py) => px >= r && px <= ARENA_WIDTH - r && py >= r && py <= ARENA_HEIGHT - r && !collidesWithWalls(walls, px, py, r);
  if (ok(x, y)) return { x, y };
  for (let d = 16; d <= 400; d += 16) {
    for (let a = 0; a < 12; a += 1) {
      const px = x + Math.cos((a * Math.PI) / 6) * d;
      const py = y + Math.sin((a * Math.PI) / 6) * d;
      if (ok(px, py)) return { x: px, y: py };
    }
  }
  return { x: Math.max(r, Math.min(ARENA_WIDTH - r, x)), y: Math.max(r, Math.min(ARENA_HEIGHT - r, y)) };
}

function setupBossMatch(match, spec) {
  match.gameMode = 'boss';
  match.voteOpen = false;                       // 혼자 하므로 투표 없음
  match.startsAt = Date.now() + MATCH_COUNTDOWN_MS;
  match.settled = true;                         // 일반 정산(트로피/전적) 안 함. 보상은 finishBossMatch 가 처리
  match.bossSpec = spec;
  const spawnB = teamSpawnPoint(match.walls, 'B', 0, 1);
  const sp = findFreeSpot(match.walls, spawnB.x, spawnB.y, spec.radius);
  chickenIdCounter += 1;
  const boss = {
    id: chickenIdCounter, boss: true, bossId: spec.id, name: spec.name, visual: 'boss',
    ownerId: 'boss', team: 'B', x: sp.x, y: sp.y, hp: spec.hp, maxHp: spec.hp, radius: spec.radius,
    damage: 0, attackRange: 0, attackCooldown: 0, moveSpeed: BOSS_PLAYER_SPEED * spec.speedRatio,
    life: 1e9, peckTimer: 0, charging: false,
    jump: null,                                  // 점프 중이면 { fromX, fromY, tx, ty, t, total } (클라이언트가 높이/그림자를 그림)
    emoji: spec.emoji, burstLeft: 0,             // emoji: 클라이언트가 보스 얼굴로 그림 / burstLeft: 뼈다귀 연사 중 남은 개수 (보신)
    phase: 'shoot', shotsDone: 0, nextActionAt: match.startsAt + spec.firstDelay * 1000,
  };
  match.boss = boss;
  match.chickens.push(boss);
}

function bossFireThorns(match, boss, spec, angle) { // 가시 N개를 부채꼴(탄퍼짐)로 발사
  const t = spec.thorn;
  for (let i = 0; i < t.count; i += 1) {
    const off = t.count > 1 ? (i / (t.count - 1) - 0.5) * ((t.spreadDeg * Math.PI) / 180) : 0;
    const dx = Math.cos(angle + off);
    const dy = Math.sin(angle + off);
    bulletIdCounter += 1;
    match.bullets.push({
      id: bulletIdCounter,
      x: boss.x + dx * (boss.radius + 5),
      y: boss.y + dy * (boss.radius + 5),
      sweep: true, prevX: boss.x, prevY: boss.y,
      vx: dx * t.speed, vy: dy * t.speed,
      ownerId: 'boss', team: 'B',
      life: t.lifetime, damage: t.damage, radius: t.radius,
      isUltimate: true, visual: 'thorn', pierceWalls: false,
    });
  }
}

function updateBoss(match, dt, now) {
  const boss = match.boss;
  const spec = match.bossSpec;
  if (!boss || match.over) return;
  if (boss.hp <= 0) { finishBossMatch(match, true); return; }
  if (now < match.startsAt) return; // 대결 화면(카운트다운) 중에는 가만히
  const pl = Object.values(match.players).find((p) => !p.isBot); // 사람 플레이어 (보신이 소환한 AI는 제외)
  if (!pl) return;

  if (boss.phase === 'jump') { // 느리게 점프: 시작할 때 정한 목표 지점으로 날아가 착지하면 광역 피해
    const j = boss.jump;
    j.t += dt;
    const p = Math.min(1, j.t / j.total);
    boss.x = j.fromX + (j.tx - j.fromX) * p;
    boss.y = j.fromY + (j.ty - j.fromY) * p;
    if (p >= 1) {
      const land = findFreeSpot(match.walls, j.tx, j.ty, boss.radius);
      boss.x = land.x; boss.y = land.y;
      for (const pid in match.players) {
        const t = match.players[pid];
        if (!t.alive) continue;
        if (Math.hypot(t.x - j.tx, t.y - j.ty) <= spec.jump.radius + PLAYER_RADIUS) applyDamage(match, t, spec.jump.damage, 'boss', { chargeShooter: false, noLifesteal: true });
        if (match.over) return;
      }
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'bossSlam', x: j.tx, y: j.ty, radius: spec.jump.radius, life: 0.5, maxLife: 0.5 });
      boss.jump = null;
      boss.phase = 'shoot';
      boss.shotsDone = 0;
      boss.nextActionAt = now + spec.jumpRecover * 1000;
    }
    return;
  }

  if (!pl.alive) { // 플레이어가 부활을 기다리는 동안은 멈춰서 기다림
    if (boss.nextActionAt < now + 400) boss.nextActionAt = now + 400;
    return;
  }

  const dx = pl.x - boss.x;
  const dy = pl.y - boss.y;
  const dist = Math.hypot(dx, dy) || 1;
  const stopDist = boss.radius + PLAYER_RADIUS + 6;
  if (dist > stopDist) moveChicken(match, boss, dx / dist, dy / dist, Math.min(boss.moveSpeed * dt, dist - stopDist)); // 플레이어 속도의 50%로 따라감

  if (spec.kind === 'summoner') { updateSummonerBoss(match, boss, spec, pl, now); return; } // 보신: 뼈다귀 연사 + AI 소환 패턴

  if (now >= boss.nextActionAt) {
    if (boss.shotsDone < spec.attackRepeats) { // 2초에 한 번 가시 발사, 총 3번
      bossFireThorns(match, boss, spec, Math.atan2(dy, dx));
      boss.shotsDone += 1;
      boss.nextActionAt = now + spec.attackInterval * 1000;
    } else { // 3번 쏜 뒤: 지금 플레이어 위치로 점프 시작 (착지 지점은 바닥에 경고 표시)
      boss.phase = 'jump';
      boss.jump = { fromX: boss.x, fromY: boss.y, tx: pl.x, ty: pl.y, t: 0, total: spec.jump.time };
      effectIdCounter += 1;
      match.effects.push({ id: effectIdCounter, type: 'bossWarn', x: pl.x, y: pl.y, radius: spec.jump.radius, life: spec.jump.time, maxLife: spec.jump.time });
    }
  }
}

// ===== 보신 (악마 강아지): 뼈다귀 연사 x 3세트 -> 플레이어와 같은 캐릭터의 AI 소환 -> 반복 =====
function bossFireBone(match, boss, spec, angle) { // 커다란 뼈다귀 1개 발사
  const b = spec.bone;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  bulletIdCounter += 1;
  match.bullets.push({
    id: bulletIdCounter,
    x: boss.x + dx * (boss.radius + 5),
    y: boss.y + dy * (boss.radius + 5),
    sweep: true, prevX: boss.x, prevY: boss.y,
    vx: dx * b.speed, vy: dy * b.speed,
    ownerId: 'boss', team: 'B',
    life: b.lifetime, damage: b.damage, radius: b.radius,
    isUltimate: true, visual: 'bone', pierceWalls: false,
  });
}

// ===== 당황: 짝꿍(AI) 소환/제거/육체 교환 =====
function findCompanion(match, ownerId) {
  for (const id in match.players) { const c = match.players[id]; if (c.isCompanion && c.ownerId === ownerId && c.alive) return c; }
  return null;
}
function removeCompanions(match, ownerId) {
  for (const id in match.players) {
    const c = match.players[id];
    if (c.isCompanion && c.ownerId === ownerId && c.alive) { c.alive = false; c.hp = 0; killBossMinion(match, c); }
  }
}
function setDanghwangForm(pl, form) {
  pl.form = form;
  pl.basic = form === 'hwang' ? pl.hwangSpec : pl.dangSpec;
}
function spawnCompanion(match, owner) {
  const form = owner.form === 'hwang' ? 'dang' : 'hwang'; // 내가 당이면 황을, 황이면 당을 소환
  aiBotCounter += 1;
  const botId = `ai_${aiBotCounter}`;
  const botSocket = createBotSocket(botId);
  const ang = (owner.angle || 0) + Math.PI / 2;
  const dist = PLAYER_RADIUS * 2 + 24;
  const sp = findFreeSpot(match.walls, owner.x + Math.cos(ang) * dist, owner.y + Math.sin(ang) * dist, PLAYER_RADIUS);
  const bro = owner.skin === 'danghwang_brothers'; // 스킨은 짝꿍에게도 적용
  const pl = buildPlayer(botId, `${owner.name}의 ${form === 'hwang' ? (bro ? '아우' : '황') : (bro ? '형님' : '당')}`, 'danghwang', owner.team, sp, owner.level, owner.skin, false, null);
  pl.isBot = true;
  pl.isCompanion = true;
  pl.ownerId = owner.id;
  pl.spawnSlot = 0;
  pl.ultimateCharge = 0;
  setDanghwangForm(pl, form);
  match.players[botId] = pl;
  socketToMatch[botId] = match.id;
  registerGameplayHandlers(botSocket);
  match.aiBots = match.aiBots || {};
  match.aiBots[botId] = createAiState(botSocket, 'hard');
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'bossSlam', visual: skinVisual(owner, 'bossSlam'), called: form, x: sp.x, y: sp.y, radius: 70, life: bro ? 1.1 : 0.5, maxLife: bro ? 1.1 : 0.5 });
  return pl;
}
function swapBodies(match, a, b, healAmount) { // 위치/몸(형태·체력·탄창)을 서로 맞바꾸고, 둘 다 회복
  for (const k of ['x', 'y', 'angle', 'hp', 'form', 'basic', 'ammo', 'ammoRegenElapsed']) { const t = a[k]; a[k] = b[k]; b[k] = t; }
  for (const q of [a, b]) {
    q.hp = Math.min(q.maxHp, q.hp + healAmount);
    q.knockbackTimeLeft = 0;
    effectIdCounter += 1;
    const life = q.skin === 'danghwang_brothers' ? 0.9 : 0.5;
    match.effects.push({ id: effectIdCounter, type: 'bodySwap', visual: skinVisual(q, 'bodySwap'), x: q.x, y: q.y, radius: PLAYER_RADIUS * 2.4, life, maxLife: life });
  }
}

function spawnBossMinion(match, boss, spec, human) { // 사람 플레이어와 같은 캐릭터의 AI를 보스 옆에 소환 (체력/공격력 statScale 배)
  if (spec.summon.maxAlive) { // maxAlive 가 설정된 경우에만 동시에 살아 있는 수를 제한 (기본은 제한 없음)
    const alive = Object.values(match.players).filter((p) => p.minion && p.alive).length;
    if (alive >= spec.summon.maxAlive) return false;
  }
  aiBotCounter += 1;
  const botId = `ai_${aiBotCounter}`;
  const botSocket = createBotSocket(botId);
  const ang = Math.random() * Math.PI * 2;
  const dist = boss.radius + PLAYER_RADIUS + 24;
  const sp = findFreeSpot(match.walls, boss.x + Math.cos(ang) * dist, boss.y + Math.sin(ang) * dist, PLAYER_RADIUS);
  const pl = buildPlayer(botId, `AI ${CHARACTERS[human.characterId].name}`, human.characterId, 'B', sp, human.level, null, false, null); // 기어/하이퍼 없이 캐릭터 기본 능력만
  pl.isBot = true;
  pl.minion = true;
  pl.spawnSlot = 0;
  pl.powerScale = spec.summon.statScale;                              // 공격력 배율 (getDamageMultiplier 가 적용)
  pl.maxHp = Math.max(1, Math.round(pl.maxHp * spec.summon.statScale)); // 체력도 같은 비율
  pl.hp = pl.maxHp;
  match.players[botId] = pl;
  socketToMatch[botId] = match.id;
  registerGameplayHandlers(botSocket); // 사람과 똑같은 입력 규칙으로 행동
  match.aiBots = match.aiBots || {};
  match.aiBots[botId] = createAiState(botSocket, 'hard');
  effectIdCounter += 1;
  match.effects.push({ id: effectIdCounter, type: 'bossSlam', x: sp.x, y: sp.y, radius: 70, life: 0.5, maxLife: 0.5 }); // 소환 연출 (착지 충격파 이펙트 재사용)
  return true;
}

function killBossMinion(match, minion) { // 소환된 AI가 쓰러짐: 부활 없음. 날아가던 투사체가 소유자를 찾을 수 있게 잠깐 뒤에 목록에서 지움
  const id = minion.id;
  setTimeout(() => {
    const m = matches[match.id];
    if (!m || !m.players[id]) return;
    delete m.players[id];
    if (m.aiBots) delete m.aiBots[id];
    delete socketToMatch[id];
  }, 3000);
}

function updateSummonerBoss(match, boss, spec, pl, now) {
  if (now < boss.nextActionAt) return;
  const ang = Math.atan2(pl.y - boss.y, pl.x - boss.x);
  if (boss.burstLeft <= 0 && boss.shotsDone < spec.attackRepeats) boss.burstLeft = spec.bone.count; // 새 연사 세트 시작
  if (boss.burstLeft > 0) { // 뼈다귀 연사: 쏘는 순간의 플레이어 방향으로 1개씩
    bossFireBone(match, boss, spec, ang);
    boss.burstLeft -= 1;
    if (boss.burstLeft > 0) boss.nextActionAt = now + spec.bone.gap * 1000;
    else { boss.shotsDone += 1; boss.nextActionAt = now + spec.attackInterval * 1000; }
    return;
  }
  spawnBossMinion(match, boss, spec, pl); // 3세트가 끝나면 AI 소환 후 패턴 처음부터 반복
  boss.shotsDone = 0;
  boss.nextActionAt = now + spec.summonRecover * 1000;
}

function finishBossMatch(match, won) { // 보스를 쓰러뜨리면 승리, 목숨을 다 쓰면 패배
  if (match.over) return;
  match.over = true;
  const bling = won ? BOSS_REWARD_BLING : 0;
  io.to(match.id).emit('matchOver', { stats: matchStats(match), reason: won ? 'bossDefeated' : 'bossFailed', winnerTeam: won ? 'A' : 'B', teamScore: match.teamScore, coinReward: 0, blingReward: bling, boss: true, bossName: match.bossSpec.name });
  if (won) {
    for (const pid in match.players) {
      const key = match.accounts[pid]; // 사람 플레이어만 계정이 있음 (소환된 AI는 없음)
      if (!key) continue;
      db.addBling(key, bling).then((user) => {
        const s = io.sockets.sockets.get(pid);
        if (s && user) s.emit('profileUpdate', publicProfile(user));
      }).catch((e) => console.error('보스전 보상 지급 실패', key, e));
    }
  }
  setTimeout(() => endMatch(match.id), MATCH_CLEANUP_DELAY_MS);
}

function startBossMatch(socket, characterId, userKey, level, trophies, skin, hyper, gear) {
  const spec = bossOfDay(missionDay());
  const entries = [{ socket, name: socket.data.displayName, characterId, userKey, trophies: trophies || 0, level, skin: skin || null, hyper: !!hyper, gear: gear || null }];
  startMatch('1v1', entries, { boss: spec });
}

// ===== 네트워크 전송량 절약 (상태 전송) =====
// 예전에는 매 틱(초당 20번)마다 모든 플레이어의 '전체' 필드(약 190개, 캐릭터 스펙 포함)와 모든 총알/이펙트를 통째로 JSON 으로 보냈다.
// 지금은 클라이언트마다 '마지막으로 보낸 값'을 기억해 두고, 바뀐 값만 보낸다 ('st' 이벤트). 추가로
//  - 클라이언트(index.html)가 전혀 쓰지 않는 서버 전용 필드는 아예 보내지 않고 (NET_DROP),
//  - 소수점은 3자리로 반올림하고 (17자리 -> 7자리),
//  - 이펙트/장판의 남은 수명(life)은 클라이언트가 서버 시계로 직접 줄여 가므로, 어긋날 때만 보낸다.
// 구버전 클라이언트(접속할 때 delta 표시가 없는 경우)에게는 예전 'state' 를 그대로 보내서 호환된다.
const STATE_SEND_EVERY = 1;        // N틱마다 한 번 전송. 1 = 초당 20번(기본), 2 = 초당 10번 (전송량 절반, 대신 화면이 덜 부드러움)
const NET_LIFE_TOLERANCE = 0.12;   // 서버 예상 수명과 이만큼(초) 이상 어긋나면 수명을 다시 보냄
const NET_STATIC_KEYS = new Set(['basic', 'ultimate', 'gadget', 'hyper']); // 캐릭터 스펙(제자리에서 바뀌지 않고 통째로 교체만 됨) - 참조 비교
const NET_DROP = {
  players: new Set(["maskBurn", "buffyEdgeFlat", "buffyEdgeFrom", "buffyStealthSpeedMult", "starUltBreakWalls", "starHyperShots", "starHyperShotSpread", "starHyperShotSpeed", "toxic", "totemDamageMult", "dashLaunch", "leapUltSlow", "starFullDashMult", "starFullDashShot", "starPanicSpeedBonus", "starPanicRatio", "starPanicSec", "starPanicUsed", "starPanicUntil", "starUltGadgetCdReduce", "starUltGuardMult", "starUltGuardSec", "starUltHitChargePct", "buffyShoeSlowMult", "buffyShoeSlowSec", "buffyUltGadgetCdReduce", "starPoolSlowMult", "starMaxTurrets", "starTurretHpBonus", "starUltSpeedMult", "starUltSpeedSec", "starUltSpeedUntil", "starUltAmmoLoss", "starAllyHealMult", "starStealthDamageMult", "starUltKnockback", "starUltSlowMult", "starUltSlowSec", "starLowHpSpreadDegrees", "starSpreadLowHpRatio", "starFullLaunchLandDamage", "starFullLaunchSec", "starFullAmmoShot", "starLowHpKnockbackMult", "maximBlastAt", "maximBlastSpec", "killHealAmount", "ultDamageMult", "gateGuardMult", "gateGuardRadius", "basicSpeedRampMax", "ammoRegenSecondsInTerrain", "stealthStrikePct", "dashStealthPct", "leapStealthPct", "inBush", "stealthId", "dashTimeLeft", "dashSpeed", "dashDamage", "dashStun", "dashHitIds", "dashCharge", "gearReloadBonus", "gearLowHpDamageBonus", "gearFullHpTakenMult", "gearUltChargeMult", "gearMoveSpeedMult", "moveSpeedTierMult", "gearLowHpSpeedBonus", "gearChainBonus", "lastBasicAttackAt", "gearChainOn", "gearSacrificeCharge", "gearGadgetCooldown", "gearLifesteal", "buffyBasicRadiusMult", "buffyGadgetSlowMult", "buffyGadgetSlowSec", "buffyBasicSpeedMult", "buffyBasicSpeedSec", "buffySpeedUntil", "buffyGadgetShieldMult", "buffyGadgetShieldSec", "buffyShieldOnKnock", "buffyBasicProjSpeedMult", "buffyHyperRegenAmount", "buffyHyperRegenInterval", "buffyHyperRegenNext", "buffyBasicSelfHeal", "buffyGadgetTeamRegenAmount", "buffyGadgetTeamRegenInterval", "buffyGadgetTeamRegenSec", "buffyHyperTeamReloadMult", "teamRegenUntil", "teamRegenAmount", "teamRegenInterval", "teamRegenNext", "buffyBasicPoolLifeBonus", "buffyGadgetReloadMult", "buffyGadgetReloadSec", "buffyHyperUltSpeedMult", "buffyAllHitSpeedMult", "buffyAllHitSpeedSec", "buffyAllHitUntil", "buffyShotHits", "buffyAuraSlowMult", "buffyAuraSlowUntil", "buffyAuraSlowCur", "buffyHyperSpreadDegrees", "buffyUltSpeedUntil", "buffyHitSpeedMult", "buffyHitSpeedSec", "buffyBounceDamageMult", "buffyGadgetPierce", "buffyHyperProjRadiusMult", "buffyHitSpeedUntil", "buffyHyperTakenMult", "buffyHyperReloadMult", "buffyBasicWindupSec", "buffyGadgetChargeSec", "buffyDashGuardMult", "buffyDashGuardSec", "buffyGadgetSpeedMult", "buffyGadgetSpeedSec", "buffyGadgetSpeedUntil", "buffyHyperKillReload", "buffyGadgetSelfHeal", "roll", "rollDirX", "rollDirY", "rollHitAt", "overdriveTakenMult", "buffyHyperTeleportBlastDamage", "buffyHyperTeleportBlastRadius", "buffySelfBlastWallJump", "buffyReflectSpeedMult", "buffyCenterThornPierce", "buffyTeleportStealthSec", "buffyHyperBlackholeBreakWalls", "buffyHyperUltChargeMult", "hop", "leapChargesUlt", "dummyHomeX", "dummyHomeY", "buffyBasicHeal", "buffyAllHitHeal", "buffyGadgetBreakWalls", "buffyHyperSpeedMult", "starFiringSpeedExtra", "starEdgeDamageMult", "starHitReload", "starEdgeRatio", "firingUntil", "buffyBurstCur", "buffyBasicHitHeal", "buffyGadgetTeamSpeed", "buffyBasicNoChargeSlow", "buffyGadgetRadiusMult", "buffyPushSpeedMult", "buffyPushSpeedSec", "buffyPushSpeedUntil", "buffyHyperMaxChickens", "buffyBasicSlowMult", "nonCharDamageMult", "buffyBasicSlowSec", "buffyUltHitCharge", "leapIsUlt", "buffyDelayGuardMult", "buffyDelayGuardUntil", "buffyAuraReloadMult", "buffyAuraReloadCur", "buffyHyperWallPass", "gearHyperDurationBonus", "gearBandageHeal", "bandageUsed", "gearUltStealthSec", "gearHealMult", "gearShieldMax", "lastHitAt", "fullHpSince", "reloadBoostUntil", "reloadBoostMultiplier", "windupId", "stabUntil", "poisonAcc", "knockbackDirX", "knockbackDirY", "knockbackDistance", "knockbackTotalTime", "ultimateChargePerHit", "hyperUntil", "wallPassUntil", "grabbedBy", "phaseSpeedUntil", "phaseSpeedMult", "healChargeAmount", "leapEndsAt", "leapDamage", "leapDirectDamage", "leapKnockback", "leapStun", "ultGadgetLeft", "ultGadgetRate", "speedBoostMultiplier", "gadgetGuardMult", "damageBoostMultiplier", "reloadAllAtOnce", "moveDirX", "moveDirY", "lastMoveAt", "airborneLandDamage", "airborneBy", "airborneStunUntil", "chargeStartAt", "ammoRegenSeconds", "ammoRegenElapsed", "lastShotAt", "lastDamageAt", "hitIds", "leapTargetX", "leapTargetY", "leapRadius", "leapDirectRadius"]),
  bullets: new Set(["maskBurn", "allyHeal", "healedIds", "toxic", "healBomb", "spray", "sprayHits", "sprayStopped", "startRadius", "maskSeconds", "hitReload", "breakWalls", "edgeBonus", "mine", "rampMax", "rampRange", "isUltimate", "explodeDamage", "explodeVisual", "explodeChargesUlt", "teleportOwner", "teleportBlast", "selfKnockback", "eggSplat", "directDamage", "poolLifetime", "poolTickInterval", "poolDamage", "poolHeal", "poolVisual", "poolChargesUlt", "poolFirstDamage", "poolChargeScale", "slowMultiplier", "knockback", "prevX", "prevY", "originX", "originY", "fresh", "bounceTime", "closeRange", "distScale", "executeBelowHp", "currentHpRatio", "buffyShot", "slowOnHit", "chain", "launchDuration", "landDamage", "landStun", "pierceTargets", "hitIds", "outLeft", "gearProjSpeed", "baseSpeed", "bounce", "pierceWalls", "wallBounce", "bounceDamageMult", "bounced", "bounceBonus", "bounceRangeBonus", "breakShield", "poolOnImpact", "hyperPoolRadius", "hyperPoolHeal", "poolGas", "poolOnExpire", "splitInto"]),
  effects: new Set(["landLife"]),
  waterPools: new Set(["tickTimer", "tickInterval", "firstDamage", "firstHitIds", "chargesUlt", "chargeScale", "poolChargeScale", "slowMultiplier"]),
  turrets: new Set(["fireInterval", "fireCooldown", "bulletSpeed", "bulletRadius", "bulletLifetime"]),
  bombs: new Set(["triggerRadius", "fuseMax", "tickInterval", "tickTimer", "tickDamage", "explodeDamage", "slowMultiplier", "exploded"]),
  chickens: new Set(["damage", "explodeRadius", "attackInterval", "attackRange", "attackCooldown", "moveSpeed", "chaseRange", "chargeRange", "chargeSpeed", "chargeMaxTime", "retreatTime", "retreatSpeed", "retreatTimeLeft", "chargeTimeLeft"]),
};
const NET_AGED = { effects: true, waterPools: true }; // life 가 시간에 따라 줄어드는 종류 (클라이언트가 직접 줄임)
const NET_CODE = { players: 'p', bullets: 'b', effects: 'e', waterPools: 'w', turrets: 't', bombs: 'o', chickens: 'c' };
let netTick = 0;

function netRound(v) {
  if (typeof v !== 'number') return v;
  if (!Number.isFinite(v)) return null;
  return Number.isInteger(v) ? v : Math.round(v * 1000) / 1000;
}
function netSlimNested(v, depth) {
  if (v === null || typeof v !== 'object') return netRound(v);
  if (depth > 6) return v;
  if (Array.isArray(v)) return v.map((x) => netSlimNested(x, depth + 1));
  const out = {};
  for (const k in v) {
    const x = v[k];
    if (x === undefined || typeof x === 'function') continue;
    out[k] = netSlimNested(x, depth + 1);
  }
  return out;
}
const netStaticSlim = new WeakMap(); // 캐릭터 스펙 객체 -> 반올림한 복사본 (같은 객체면 같은 복사본을 돌려줘서 참조 비교가 가능)
function netSlimStatic(v) {
  if (v === null || typeof v !== 'object') return v;
  let c = netStaticSlim.get(v);
  if (!c) { c = netSlimNested(v, 0); netStaticSlim.set(v, c); }
  return c;
}
function netSlim(kind, src) {
  const drop = NET_DROP[kind];
  const out = {};
  for (const k in src) {
    if (drop.has(k)) continue;
    const v = src[k];
    if (v === undefined || typeof v === 'function') continue;
    if (v !== null && typeof v === 'object') out[k] = (kind === 'players' && NET_STATIC_KEYS.has(k)) ? netSlimStatic(v) : netSlimNested(v, 0);
    else out[k] = netRound(v);
  }
  return out;
}
function netSig(kind, k, v) {
  if (v !== null && typeof v === 'object') return (kind === 'players' && NET_STATIC_KEYS.has(k)) ? v : JSON.stringify(v);
  return v;
}
// 한 개체의 이번 틱 변경분을 구하고, 기억해 둔 값(entry)을 갱신한다. 반환: { delta, removed }
function netDiff(kind, entry, slim, nowMs) {
  let delta = null, removed = null;
  const sigs = entry.sigs;
  const aged = NET_AGED[kind] === true;
  for (const k in slim) {
    const v = slim[k];
    if (aged && k === 'life' && typeof v === 'number') {
      const predicted = entry.life === undefined ? NaN : entry.life - (nowMs - entry.lifeAt) / 1000;
      if (!(Math.abs(v - predicted) <= NET_LIFE_TOLERANCE)) {
        (delta || (delta = {})).life = v;
        entry.life = v;
        entry.lifeAt = nowMs;
      }
      continue;
    }
    const sig = netSig(kind, k, v);
    if (sigs[k] !== sig) {
      sigs[k] = sig;
      (delta || (delta = {}))[k] = v;
    }
  }
  for (const k in sigs) {
    if (!(k in slim)) { delete sigs[k]; (removed || (removed = [])).push(k); }
  }
  return { delta, removed };
}
// items: [[key, slimObj], ...] -> 이 종류의 변경분 { u: [[key, delta]...], x: [사라진 key...], k: { key: [없어진 필드...] } } (변경이 없으면 null)
function netEncodeSet(cache, kind, items, nowMs) {
  let map = cache.sets[kind];
  if (!map) map = cache.sets[kind] = new Map();
  const seen = new Set();
  let u = null, x = null, kk = null;
  for (let i = 0; i < items.length; i++) {
    let key = items[i][0];
    if (seen.has(key)) { let n = 1; while (seen.has(key + '~' + n)) n += 1; key = key + '~' + n; } // 혹시 id 가 겹쳐도 서로 다른 개체로 취급
    seen.add(key);
    let entry = map.get(key);
    const isNew = !entry;
    if (isNew) { entry = { sigs: {} }; map.set(key, entry); }
    const { delta, removed } = netDiff(kind, entry, items[i][1], nowMs);
    if (isNew || delta) (u || (u = [])).push([key, delta || {}]);
    if (removed) (kk || (kk = {}))[key] = removed;
  }
  for (const key of map.keys()) if (!seen.has(key)) { map.delete(key); (x || (x = [])).push(key); }
  if (!u && !x && !kk) return null;
  const out = {};
  if (u) out.u = u;
  if (x) out.x = x;
  if (kk) out.k = kk;
  return out;
}
function soccerView(match) {
  if (!match.soccer) return undefined;
  const { ball, goals } = match.soccer;
  return { x: Math.round(ball.x), y: Math.round(ball.y), h: ball.holder, A: goals.A, B: goals.B, w: SOCCER_GOAL_W, d: SOCCER_GOAL_DEPTH };
}
function netTopValue(match, now, key) {
  switch (key) {
    case 'railFires': return match.railFires && match.railFires.length ? match.railFires.map((f) => ({ x1: f.x1, y1: f.y1, x2: f.x2, y2: f.y2, skin: f.skin })) : undefined;
    case 'stations': return match.stations && match.stations.length ? match.stations : undefined;
    case 'gameMode': return match.gameMode;
    case 'lockMs': return Math.max(0, match.startsAt - now);
    case 'round': return match.roundsActive ? { n: match.round, max: KNOCKOUT_ROUNDS_MAX, toWin: KNOCKOUT_ROUNDS_TO_WIN, A: match.roundWins.A, B: match.roundWins.B } : undefined;
    case 'bossLives': return match.boss ? match.bossLives : undefined;
    case 'gemHold': return gemHoldView(match, now);
    case 'zone': return zoneView(match);
    case 'soccer': return soccerView(match);
    case 'poison': return match.poisonOn && !match.over && !match.roundEnding ? { at: match.startsAt + (match.poisonStartMs != null ? match.poisonStartMs : POISON_START_MS), speed: match.poisonSpeed || POISON_SPEED, max: match.poisonMaxInset || POISON_MAX_INSET } : undefined; // 독구름이 나타나는 서버 시각 + 속도 (클라이언트가 서버 시계로 위치를 직접 계산)
    default: return undefined;
  }
}
const NET_TOP_KEYS = ['gameMode', 'lockMs', 'round', 'bossLives', 'gemHold', 'zone', 'poison', 'soccer', 'stations', 'railFires'];

// 한 명의 플레이어에게 이번 틱의 변경분을 보낸다.
function sendDeltaState(match, pid, socket, now, slimCache) {
  if (!match.netCache) match.netCache = {};
  let cache = match.netCache[pid];
  if (!cache) cache = match.netCache[pid] = { seq: 0, fresh: true, sets: {}, top: {} };
  const msg = { q: cache.seq, n: now };
  cache.seq += 1;
  if (cache.fresh) { msg.f = 1; cache.fresh = false; }

  // 맨 위 단계 값들 (게임 종류, 라운드 현황 등) - 바뀐 것만
  let t = null, tx = null;
  for (const key of NET_TOP_KEYS) {
    const v = netTopValue(match, now, key);
    const sig = v === undefined ? '' : JSON.stringify(v);
    if (cache.top[key] !== sig) {
      cache.top[key] = sig;
      if (v === undefined) (tx || (tx = [])).push(key);
      else (t || (t = {}))[key] = v;
    }
  }
  if (t) msg.g = t; // 맨 위 값은 'g' / 'gx' 로 보낸다. ('t' 는 터렛(상자) 목록 코드와 같아서, 쏘우다운처럼 첫 메시지에 터렛이 있으면 독구름 등이 덮어써져 사라졌음)
  if (tx) msg.gx = tx;

  const slimOf = (kind, obj) => {
    let c = slimCache.get(obj);
    if (!c) { c = netSlim(kind, obj); slimCache.set(obj, c); }
    return c;
  };
  const sets = {
    players: (() => { const vis = buildVisiblePlayers(match, pid); const items = []; for (const id in vis) items.push([id, slimOf('players', vis[id])]); return items; })(),
    bullets: buildVisibleBullets(match, pid).map((b) => [b.id, slimOf('bullets', b)]),
    effects: match.effects.map((e) => [e.id, slimOf('effects', e)]),
    waterPools: match.waterPools.map((w) => [w.id, slimOf('waterPools', w)]),
    turrets: match.turrets.map((o) => [o.id, slimOf('turrets', o)]),
    bombs: match.bombs.map((o) => [o.id, slimOf('bombs', o)]),
    chickens: match.chickens.map((o) => [o.id, slimOf('chickens', o)]),
  };
  for (const kind in sets) {
    const d = netEncodeSet(cache, kind, sets[kind], now);
    if (d) msg[NET_CODE[kind]] = d;
  }
  socket.emit('st', msg);
}

// ===== 서버 게임 루프 =====
// 진행 중인 모든 매치를 독립적으로 갱신하고, 각 매치의 상태는 그 매치에 속한 플레이어들에게만 전송한다
// (덤불/은신 은닉을 위해 방 전체 브로드캐스트 대신 플레이어별로 필터링해서 개별 전송한다.
// Socket.io는 각 소켓을 자신의 id와 같은 이름의 방에 기본으로 넣어주므로 io.to(pid)로 특정 플레이어에게만 보낼 수 있다.)
function gameLoop() {
  try { gameLoopInner(); } finally { useArena(null); } // 큰 맵 매치를 처리하느라 바뀐 맵 크기를 항상 기본값으로 되돌림
}
function gameLoopInner() {
  const dt = TICK_MS / 1000;
  const now = Date.now();
  netTick += 1;
  const sendNow = netTick % STATE_SEND_EVERY === 0;

  for (const matchId in matches) {
    const match = matches[matchId];
    if (match.over) continue;
    useArena(match);

    if (match.aiBots) updateAiBots(match, dt, now); // AI 연습 대결의 봇 행동
    updateMatch(match, dt, now);
    applyGateGuard(match); // 문지기 모드: 스타파워(지기 '문 수호자') 문 피해 감소 (checkGates 보다 먼저)
    updateToxic(match, now); // 고민의 중독
    if (match.poisonOn && !match.over) updatePoison(match, dt, now); // 녹아우 2:2: 라운드 시작 3분 뒤부터 독구름
    if (match.boss) updateBoss(match, dt, now); // 보스전: 보스 행동 패턴
    checkGates(match); // 문지기 모드: 문이 부서졌는지 확인
    updateGemGrab(match, now); // 쨍그랩 모드: 보석 생성/획득/승리 판정
    updateZoneKeeper(match, now); // 자리지기 모드: 중앙 원 점령/게이지/승리 판정
    updateSoccer(match, now, dt); // 슈퍼축구: 공 이동/줍기/골 판정
    if (!match.over) flushGems(match);
    if (match.gameMode === 'showdown') { updateShowdown(match, now); flushDrinks(match); } // 쏘우다운: 상자 파괴/드링크 줍기

    if (!sendNow) continue; // STATE_SEND_EVERY 가 2 이상이면 일부 틱은 계산만 하고 전송은 건너뜀

    const slimCache = new Map(); // 이번 틱에 같은 개체를 여러 명에게 보낼 때 한 번만 가공하기 위한 캐시
    for (const pid in match.players) {
      const sock = io.sockets.sockets.get(pid);
      if (!sock || match.players[pid].showdownDone) continue; // (순위가 정해져 나간 사람 포함) AI 봇 / 훈련장 허수아비 / 보스가 소환한 AI 는 받을 사람이 없으므로 계산도 하지 않음
      if (sock.data && sock.data.netDelta) { sendDeltaState(match, pid, sock, now, slimCache); continue; }
      sock.emit('state', { // 구버전 클라이언트용 (예전 방식 그대로)
        serverNow: now, // 클라이언트가 서버 시계와의 차이를 보정할 수 있게
        lockMs: Math.max(0, match.startsAt - now), // 서버가 아직 입력을 막고 있는 남은 시간(진단용)
        gameMode: match.gameMode,
        round: match.roundsActive ? { n: match.round, max: KNOCKOUT_ROUNDS_MAX, toWin: KNOCKOUT_ROUNDS_TO_WIN, A: match.roundWins.A, B: match.roundWins.B } : undefined, // 녹아우 2:2·3:3 라운드제 현황
        players: buildVisiblePlayers(match, pid),
        bullets: buildVisibleBullets(match, pid),
        effects: match.effects,
        waterPools: match.waterPools,
        turrets: match.turrets,
        bombs: match.bombs,
        chickens: match.chickens,
        bossLives: match.boss ? match.bossLives : undefined,
        gemHold: gemHoldView(match, now), // 쨍그랩: 팀별 승리까지 남은 유지 시간(ms)
        zone: zoneView(match), // 자리지기: 점령 팀 + 팀별 게이지
        soccer: soccerView(match),
        stations: match.stations,
        railFires: match.railFires,
        poison: netTopValue(match, now, 'poison'), // 녹아우 2:2 독구름
      });
    }
  }
}

setInterval(gameLoop, TICK_MS);

// 저장소(DB) 연결이 끝난 뒤에 서버를 시작한다
db.init()
  .then(async () => {
    try {
      customAnnouncements = (await db.loadAnnouncements()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } catch (e) {
      console.error('공지 불러오기 실패', e);
    }
    server.listen(PORT, () => {
      console.log(`서버가 포트 ${PORT}에서 실행 중입니다.`);
    });
  })
  .catch((e) => {
    console.error('저장소 초기화 실패 - 서버를 시작하지 않습니다:', e);
    process.exit(1);
  });
