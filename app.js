const $ = (id) => document.getElementById(id);
const W = 960;
const H = 540;
const MAX_HP = 100;
const ROUND_SECONDS = 90;
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const GY = 440;
const POKEMON = {
  volta:     { name: '볼티',     en: 'VOLTI',     type: 'ELECTRIC', speed: 4.3, damage: 9,  proj: 9,   cd: 340, hp: 100, color: '#f5d64d', special: 'SPARK BOLT' },
  ember:     { name: '엠버',     en: 'EMBER',     type: 'FIRE',     speed: 3.6, damage: 12, proj: 7.5, cd: 420, hp: 105, color: '#ff895e', special: 'FLARE SHOT' },
  marin:     { name: '마린',     en: 'MARIN',     type: 'WATER',    speed: 3.4, damage: 10, proj: 7,   cd: 400, hp: 120, color: '#65c5fa', special: 'WAVE SHOT' },
  leafy:     { name: '리피',     en: 'LEAFY',     type: 'GRASS',    speed: 3.7, damage: 11, proj: 7.2, cd: 410, hp: 115, color: '#83d28b', special: 'LEAF CUTTER' },
  fluff:     { name: '플러프',   en: 'FLUFF',     type: 'NORMAL',   speed: 4.6, damage: 8,  proj: 9.5, cd: 320, hp: 95,  color: '#d8aa72', special: 'DASH BEAM' },
  shade:     { name: '쉐이드',   en: 'SHADE',     type: 'GHOST',    speed: 3.8, damage: 13, proj: 6.8, cd: 450, hp: 95,  color: '#ae8af8', special: 'SHADOW ORB' },
  metagross: { name: '메타그로스', en: 'METAGROSS', type: 'STEEL',    speed: 3.3, damage: 13, proj: 8.0, cd: 430, hp: 130, color: '#6cb4d8', special: 'METEOR MASH' }
};

// 오리지널 몬스터를 캔버스로 직접 그립니다. 나중에 직접 만든 PNG 스프라이트로 바꿀 수 있어요.
function drawCreature(c, x, y, o) {
  const p = POKEMON[o.key] || POKEMON.volta, h = o.crouch ? 62 : 100;
  const bob = o.crouch ? 0 : Math.sin((o.t || 0) / 200) * 2;
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 2, 34, 8, 0, 0, 7); c.fill();
  c.scale(o.face || 1, 1); c.translate(0, bob);
  c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.35)'; c.fillStyle = p.color;
  const t = p.type, top = -h;
  c.beginPath();
  if (t === 'ELECTRIC') { c.moveTo(-18, top + 8); c.lineTo(-30, top - 28); c.lineTo(-4, top + 4); c.moveTo(6, top + 4); c.lineTo(26, top - 28); c.lineTo(22, top + 10); c.moveTo(-28, -h * .3); c.lineTo(-50, -h * .5); c.lineTo(-38, -h * .5); c.lineTo(-56, -h * .78); c.lineTo(-30, -h * .45); }
  else if (t === 'FIRE') { c.fillStyle = '#ffb347'; c.moveTo(-10, top + 6); c.quadraticCurveTo(-6, top - 30, 8, top - 34); c.quadraticCurveTo(6, top - 10, 14, top + 6); c.moveTo(-26, -h * .25); c.quadraticCurveTo(-52, -h * .3, -46, -h * .62); c.quadraticCurveTo(-34, -h * .4, -24, -h * .4); }
  else if (t === 'WATER') { c.moveTo(-6, top + 4); c.quadraticCurveTo(-4, top - 34, 20, top - 22); c.quadraticCurveTo(8, top - 12, 12, top + 8); c.moveTo(-26, -h * .2); c.lineTo(-52, -h * .1); c.lineTo(-44, -h * .45); }
  else if (t === 'GRASS') { c.fillStyle = '#4fae6a'; c.ellipse(-2, top - 8, 9, 24, .5, 0, 7); c.moveTo(-26, -h * .2); c.quadraticCurveTo(-54, -h * .2, -48, -h * .55); }
  else if (t === 'NORMAL') { c.arc(-18, top + 4, 11, 0, 7); c.moveTo(30, top + 4); c.arc(18, top + 4, 11, 0, 7); c.moveTo(-26, -h * .3); c.arc(-42, -h * .36, 16, 0, 7); }
  else if (t === 'STEEL') { c.fillStyle = '#8d99a6'; c.rect(-38, -h * .55, 16, 36); c.rect(22, -h * .55, 16, 36); }
  else { c.fillStyle = '#7a5ad6'; c.moveTo(-20, top + 8); c.lineTo(-14, top - 22); c.lineTo(-2, top + 4); c.moveTo(4, top + 4); c.lineTo(16, top - 22); c.lineTo(22, top + 10); }
  c.fill(); c.stroke();
  c.fillStyle = t === 'STEEL' ? '#8d99a6' : p.color; c.beginPath(); c.ellipse(0, -h / 2, 32, h / 2, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-8, -h * .72, 12, h * .14, 0, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(14, -h * .68, 7, 0, 7); c.fill();
  c.fillStyle = '#1b1f3a'; c.beginPath(); c.arc(16, -h * .68, 3.5, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,110,150,.55)'; c.beginPath(); c.arc(22, -h * .5, 5, 0, 7); c.fill();
  const fy = o.crouch ? -22 : -62;
  c.fillStyle = t === 'STEEL' ? '#d4a843' : p.color; c.beginPath();
  if (o.act === 'mid' || o.act === 'low' || o.act === 'special') c.arc(48, o.act === 'low' ? -18 : fy, 13, 0, 7); else c.arc(28, -h * .38, 9, 0, 7);
  c.fill(); c.stroke();
  if (o.guard) { c.strokeStyle = 'rgba(125,234,255,.9)'; c.lineWidth = 5; c.beginPath(); c.arc(30, -h / 2, h * .62, -1.1, 1.1); c.stroke(); }
  c.restore();
}
const PORTRAITS = {};
// ===== 스프라이트 시트 시스템 =====
// sprites/<캐릭터키>.png 가 있으면 그 시트를 쓰고, 없으면 위의 기본 몬스터를 그립니다.
// 시트 규격은 sprites/README.md 참고 (가로 = 프레임, 세로 = 동작, 오른쪽을 보는 그림).
const SPRITE = {
  w: 192, h: 192,      // 프레임 한 칸 크기(px)
  draw: 170,           // 게임 화면에 그려지는 높이(px) — 캐릭터 크기 조절
  foot: 6,             // 프레임 바닥에서 발바닥까지의 여백(px)
  pixel: false,        // 픽셀아트면 true (확대 시 뭉개지지 않음)
  anims: {
    idle: { row: 0, n: 4, fps: 6 },  walk: { row: 1, n: 6, fps: 10 },
    jump: { row: 2, n: 2 },          crouch: { row: 3, n: 1 },
    guard: { row: 4, n: 1 },         mid: { row: 5, n: 3 },
    low: { row: 6, n: 3 },           special: { row: 7, n: 3 },
    hit: { row: 8, n: 2 }
  }
};
const ACT_MS = { mid: 300, low: 300, special: 380, hit: 240 };
const SHEETS = {};
function loadSheets() {
  for (const key of Object.keys(POKEMON)) {
    const img = new Image();
    img.onload = () => {
      SHEETS[key] = img; delete PORTRAITS[key];
      document.querySelectorAll(`[data-pokemon="${key}"] img`).forEach((el) => { el.src = artUrl(key); });
    };
    img.src = `sprites/${key}.png`;
  }
}
function drawFighter(c, x, y, o) {
  const img = SHEETS[o.key];
  if (!img) return drawCreature(c, x, y, o);
  let name = 'idle';
  if (o.act && SPRITE.anims[o.act]) name = o.act;
  else if (o.air) name = 'jump'; else if (o.crouch) name = 'crouch'; else if (o.guard) name = 'guard'; else if (o.moving) name = 'walk';
  const a = SPRITE.anims[name];
  let f;
  if (name === 'jump') f = (o.vy || 0) < 0 ? 0 : Math.min(1, a.n - 1);
  else if (ACT_MS[name]) f = Math.min(a.n - 1, Math.floor((o.prog || 0) * a.n));
  else f = Math.floor((o.t || 0) / 1000 * (a.fps || 6)) % a.n;
  const k = SPRITE.draw / SPRITE.h, dw = SPRITE.w * k;
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 2, 34, 8, 0, 0, 7); c.fill();
  c.scale(o.face || 1, 1); c.imageSmoothingEnabled = !SPRITE.pixel;
  c.drawImage(img, f * SPRITE.w, a.row * SPRITE.h, SPRITE.w, SPRITE.h, -dw / 2, -SPRITE.draw + SPRITE.foot * k, dw, SPRITE.draw);
  c.restore();
}


function artUrl(key) {
  if (PORTRAITS[key]) return PORTRAITS[key];
  const cv = document.createElement('canvas'); cv.width = 150; cv.height = 150;
  if (SHEETS[key]) { const g = cv.getContext('2d'); g.imageSmoothingEnabled = !SPRITE.pixel; g.drawImage(SHEETS[key], 0, 0, SPRITE.w, SPRITE.h, 0, 0, 150, 150); }
  else drawCreature(cv.getContext('2d'), 75, 138, { key, face: 1, t: 0 });
  return (PORTRAITS[key] = cv.toDataURL());
}

const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');
const state = {
  selectedPokemon: 'volta', nickname: 'PLAYER', roomCode: '', role: null,
  supabase: null, channel: null, userId: makeId(), presenceRecords: [], remote: null,
  self: null, connected: false, phase: 'lobby', startAt: 0, roundEndAt: 0,
  sentStart: false, resultShown: false, lastStateAt: 0, lastFrameAt: 0,
  bullets: [], remoteBullets: [], particles: [], keys: {}, move: { x: 0, y: 0 },
  lastAttack: 0, lastSpecial: 0, lastDash: 0, lastDamageAt: 0, lastToast: 0,
  raf: 0, roomClosing: false
};

function makeId() {
  return (globalThis.crypto?.randomUUID?.() || `p-${Math.random().toString(36).slice(2)}-${Date.now()}`);
}
function setMessage(message, kind = '') {
  const el = $('lobbyMessage');
  el.textContent = message;
  el.className = `message ${kind}`.trim();
}
function setConnection(label, online = false) {
  $('connectionLabel').textContent = label;
  const dot = document.querySelector('.status-dot');
  dot.style.background = online ? '#70e4a8' : '#f0bd5d';
  dot.style.boxShadow = online ? '0 0 12px rgba(112,228,168,.7)' : '0 0 12px rgba(240,189,93,.7)';
}
function showToast(message) {
  const toast = $('gameToast');
  toast.textContent = message;
  toast.classList.add('show');
  state.lastToast = performance.now();
}
function currentPokemon() { return POKEMON[state.selectedPokemon] || POKEMON.volta; }
function remotePokemon() { return POKEMON[state.remote?.pokemonId] || POKEMON.volta; }

// Character selection
$('pokemonGrid').addEventListener('click', (event) => {
  const card = event.target.closest('[data-pokemon]');
  if (!card || state.phase !== 'lobby') return;
  state.selectedPokemon = card.dataset.pokemon;
  document.querySelectorAll('.pokemon-card').forEach((el) => {
    const selected = el === card;
    el.classList.toggle('selected', selected);
    el.setAttribute('aria-pressed', String(selected));
  });
  $('selectedPokemonTag').textContent = `${currentPokemon().en} SELECTED`;
});

$('createRoom').addEventListener('click', () => {
  const code = randomRoomCode();
  $('roomCode').value = code;
  connectToRoom(code);
});
$('joinRoom').addEventListener('click', () => {
  const code = $('roomCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 4 || code.length > 8) {
    setMessage('방 코드는 4~8자리 영문 또는 숫자로 입력해줘.', 'error');
    return;
  }
  connectToRoom(code);
});
$('copyRoom').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(state.roomCode);
    showToast('ROOM CODE COPIED');
  } catch {
    $('activeRoom').textContent = state.roomCode;
    showToast(`ROOM: ${state.roomCode}`);
  }
});
$('leaveRoom').addEventListener('click', leaveRoom);
$('rematchButton').addEventListener('click', () => {
  if (state.cpu) { resetMatch(Date.now() + 3200); return; }
  if (!state.channel || !state.remote) return;
  const startAt = Date.now() + 3200;
  resetMatch(startAt);
  broadcast('rematch', { startAt });
});

function randomRoomCode() {
  let code = '';
  for (let i = 0; i < 6; i++) code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  return code;
}

async function connectToRoom(code) {
  if (state.phase !== 'lobby') return;
  const config = window.GAME_CONFIG || {};
  const url = (config.SUPABASE_URL || '').trim();
  const key = (config.SUPABASE_KEY || '').trim();
  if (!url || !key) {
    setMessage('아직 실시간 서버가 연결되지 않았어. 압축 파일의 README에서 Supabase 설정을 먼저 진행해줘.', 'error');
    return;
  }
  state.nickname = ($('nickname').value.trim() || 'PLAYER').slice(0, 12);
  state.roomCode = code;
  $('createRoom').disabled = true;
  $('joinRoom').disabled = true;
  setMessage('대전 방에 연결하는 중...', '');
  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    state.supabase = createClient(url, key, {
      realtime: { params: { eventsPerSecond: 30 } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    state.channel = state.supabase.channel(`poke-duel-${code}`, {
      config: { broadcast: { self: false }, presence: { key: state.userId } }
    });
    bindChannelEvents();
    state.channel.subscribe(async (status, err) => {
      if (status === 'SUBSCRIBED') {
        state.connected = true;
        setConnection('ROOM CONNECTED', true);
        state.self = createSelf();
        const trackResult = await state.channel.track({
          userId: state.userId,
          nickname: state.nickname,
          pokemonId: state.selectedPokemon,
          joinedAt: Date.now()
        });
        if (trackResult?.error) throw trackResult.error;
        await refreshPresence();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        setConnection('CONNECTION LOST', false);
        if (err) console.error(err);
        setMessage('서버 연결이 끊겼어. Supabase 설정과 네트워크를 확인해줘.', 'error');
      }
    });
  } catch (error) {
    console.error(error);
    setMessage(`연결에 실패했어: ${error.message || '알 수 없는 오류'}`, 'error');
    $('createRoom').disabled = false;
    $('joinRoom').disabled = false;
  }
}

function bindChannelEvents() {
  const ch = state.channel;
  ch.on('presence', { event: 'sync' }, refreshPresence);
  ch.on('presence', { event: 'join' }, refreshPresence);
  ch.on('presence', { event: 'leave' }, refreshPresence);
  ch.on('broadcast', { event: 'state' }, ({ payload }) => receivePlayerState(payload));
  ch.on('broadcast', { event: 'attack' }, ({ payload }) => receiveAttack(payload));
  ch.on('broadcast', { event: 'hit' }, ({ payload }) => receiveHit(payload));
  ch.on('broadcast', { event: 'start' }, ({ payload }) => {
    if (payload?.startAt) beginCountdown(payload.startAt);
  });
  ch.on('broadcast', { event: 'rematch' }, ({ payload }) => {
    if (payload?.startAt) resetMatch(payload.startAt);
  });
}

function createSelf() {
  const p = currentPokemon();
  return {
    id: state.userId, nickname: state.nickname, pokemonId: state.selectedPokemon,
    x: 220, y: GY, tx: 220, ty: GY, hp: p.hp, maxHp: p.hp,
    dirX: 1, dirY: 0, role: 'P1', invulnerableUntil: 0, face: 1, vy: 0, onGround: true, crouch: false, guard: false, act: '', actUntil: 0, pend: null
  };
}

function refreshPresence() {
  if (!state.channel || state.roomClosing) return;
  const presenceState = state.channel.presenceState();
  const records = Object.values(presenceState).flat().filter((r) => r && r.userId);
  const unique = [...new Map(records.map((r) => [r.userId, r])).values()]
    .sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  state.presenceRecords = unique;

  const ownIndex = unique.findIndex((r) => r.userId === state.userId);
  // Keep the first two participants in the room; only reject the extra entrant.
  if (unique.length > 2 && ownIndex > 1) {
    setMessage('이 방은 이미 두 명이 대전 중이야. 다른 방을 이용해줘.', 'error');
    leaveRoom(true);
    return;
  }
  if (ownIndex < 0 || !state.self) return;
  state.role = ownIndex === 0 ? 'P1' : 'P2';
  state.self.role = state.role;
  state.self.x = state.role === 'P1' ? 220 : 740;
  state.self.tx = state.self.x;
  state.self.dirX = state.role === 'P1' ? 1 : -1;
  const other = unique.find((r) => r.userId !== state.userId);

  if (other) {
    if (!state.remote || state.remote.id !== other.userId) {
      state.remote = {
        id: other.userId, nickname: other.nickname || 'TRAINER', pokemonId: other.pokemonId || 'volta',
        x: state.role === 'P1' ? 740 : 220, y: GY, tx: state.role === 'P1' ? 740 : 220, ty: GY,
        hp: (POKEMON[other.pokemonId] || POKEMON.volta).hp, maxHp: (POKEMON[other.pokemonId] || POKEMON.volta).hp,
        dirX: state.role === 'P1' ? -1 : 1
      };
    } else {
      state.remote.nickname = other.nickname || state.remote.nickname;
      state.remote.pokemonId = other.pokemonId || state.remote.pokemonId;
    }
    enterGameScreen();
    $('opponentName').textContent = state.remote.nickname;
    $('opponentPokemonName').textContent = `${remotePokemon().en} · ${state.role === 'P1' ? 'PLAYER 2' : 'PLAYER 1'}`;
    $('opponentPokemonImage').src = artUrl(state.remote.pokemonId);
    $('connectionHint').textContent = '상대 트레이너와 연결됐어. 카운트다운을 기다려!';
    if (state.role === 'P1' && !state.sentStart) {
      state.sentStart = true;
      const startAt = Date.now() + 3500;
      beginCountdown(startAt);
      broadcast('start', { startAt });
    }
  } else {
    state.remote = null;
    if (state.phase !== 'lobby') {
      state.phase = 'waiting';
      state.sentStart = false;
    }
    enterGameScreen();
    $('opponentName').textContent = 'WAITING...';
    $('opponentPokemonName').textContent = 'OPPONENT';
    $('opponentPokemonImage').removeAttribute('src');
    $('connectionHint').textContent = '상대 트레이너가 입장하기를 기다리는 중이야.';
    $('arenaOverlay').classList.remove('hidden');
    const eyebrow = document.querySelector('.overlay-card .eyebrow');
    if (eyebrow) eyebrow.textContent = 'WAITING FOR TRAINER';
    $('overlayTitle').style.fontFamily = '';
    $('overlayTitle').style.color = '';
    $('overlayTitle').style.fontSize = '';
    $('overlayTitle').textContent = '상대 트레이너를 기다리는 중';
    $('overlayText').textContent = `친구에게 방 코드 ${state.roomCode}를 공유해줘.`;
  }
  $('selfName').textContent = state.nickname;
  $('selfPokemonName').textContent = `${currentPokemon().en} · ${state.role || 'PLAYER'}`;
  $('selfPokemonImage').src = artUrl(state.selectedPokemon);
  $('activeRoom').textContent = state.roomCode;
  broadcastState(true);
}

function enterGameScreen() {
  $('lobbyPanel').classList.add('hidden');
  $('gamePanel').classList.remove('hidden');
  $('activeRoom').textContent = state.roomCode;
  if (!state.raf) state.raf = requestAnimationFrame(gameLoop);
}

function beginCountdown(startAt) {
  if (!state.self || !state.remote) return;
  state.startAt = startAt;
  state.roundEndAt = startAt + ROUND_SECONDS * 1000;
  state.phase = 'countdown';
  state.resultShown = false;
  $('resultPanel').classList.add('hidden');
  $('arenaOverlay').classList.remove('hidden');
  $('connectionHint').textContent = '준비! 상대의 움직임을 읽고 공격해.';
}

function resetMatch(startAt) {
  if (!state.self || !state.remote) return;
  const mine = currentPokemon();
  const theirs = remotePokemon();
  state.self.hp = mine.hp;
  state.self.maxHp = mine.hp;
  state.self.x = state.role === 'P1' ? 220 : 740;
  state.self.y = GY;
  state.self.tx = state.self.x;
  state.self.ty = GY;
  state.self.dirX = state.role === 'P1' ? 1 : -1;
  state.remote.hp = theirs.hp;
  state.remote.maxHp = theirs.hp;
  state.remote.x = state.role === 'P1' ? 740 : 220;
  state.remote.y = GY;
  state.remote.tx = state.remote.x;
  state.remote.ty = GY;
  Object.assign(state.self, { vy: 0, onGround: true, act: '', actUntil: 0, pend: null, crouch: false, guard: false });
  if (state.cpu) Object.assign(state.remote, { vy: 0, onGround: true, act: '', actUntil: 0, pend: null, crouch: false, guard: false, invUntil: 0, want: { move: 0 }, nextThink: 0 });
  state.bullets = [];
  state.remoteBullets = [];
  state.lastAttack = 0;
  state.lastSpecial = 0;
  state.resultShown = false;
  beginCountdown(startAt);
  broadcastState(true);
}

async function broadcast(event, payload) {
  if (state.cpu) { if (event === 'hit') cpuTakeHit(payload); return; }
  if (!state.channel) return;
  try { await state.channel.send({ type: 'broadcast', event, payload: { ...payload, senderId: state.userId } }); }
  catch (error) { console.warn('Realtime send failed', error); }
}
function broadcastState(force = false) {
  const now = performance.now();
  if (!state.self || !state.channel || (!force && now - state.lastStateAt < 65)) return;
  state.lastStateAt = now;
  const s = state.self;
  broadcast('state', {
    userId: state.userId, nickname: s.nickname, pokemonId: s.pokemonId,
    x: s.x, y: s.y, hp: s.hp, maxHp: s.maxHp, dirX: s.face, crouch: s.crouch, guard: s.guard, act: s.act, moving: !!s.moving
  });
}
function receivePlayerState(p) {
  if (!p || p.userId === state.userId) return;
  if (!state.remote || state.remote.id !== p.userId) {
    state.remote = { id: p.userId, nickname: p.nickname || 'TRAINER', pokemonId: p.pokemonId || 'volta', x: p.x || 740, y: p.y || GY, tx: p.x || 740, ty: p.y || GY, hp: p.hp ?? 100, maxHp: p.maxHp ?? 100, dirX: p.dirX || -1, dirY: p.dirY || 0 };
  }
  const r = state.remote;
  r.nickname = p.nickname || r.nickname;
  r.pokemonId = p.pokemonId || r.pokemonId;
  r.tx = Number.isFinite(p.x) ? p.x : r.tx;
  r.ty = Number.isFinite(p.y) ? p.y : r.ty;
  r.hp = Number.isFinite(p.hp) ? p.hp : r.hp;
  r.maxHp = Number.isFinite(p.maxHp) ? p.maxHp : r.maxHp;
  r.dirX = p.dirX || r.dirX;
  r.crouch = !!p.crouch; r.guard = !!p.guard; r.act = p.act || ''; r.moving = !!p.moving;
  updateScoreboard();
}
function receiveAttack(p) {
  if (!p || p.senderId === state.userId) return;
  state.remoteBullets.push({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, radius: p.radius, color: p.color, life: p.life || 900, special: !!p.special });
}
function receiveHit(p) {
  if (!p || p.senderId === state.userId || p.targetId !== state.userId || !state.self) return;
  const s = state.self, now = Date.now();
  if (now < s.invulnerableUntil || state.resultShown) return;
  let dmg = Math.max(1, Number(p.damage) || 1);
  if (s.guard && (p.fromX - s.x) * s.face >= 0) {
    dmg = Math.max(1, Math.round(dmg * .15)); showToast(`GUARD!  -${dmg}`);
    s.x = clamp(s.x - s.face * 10, 40, W - 40); addBurst(s.x + s.face * 36, s.y - 60, '#e8576b', 8);
  } else {
    s.act = 'hit'; s.actUntil = now + 240; s.pend = null;
    s.x = clamp(s.x - s.face * 28, 40, W - 40); addBurst(s.x, s.y - 60, '#ff739f', 14);
    showToast(`${p.moveName || 'HIT'}  -${dmg} HP`);
  }
  s.hp = Math.max(0, s.hp - dmg); s.invulnerableUntil = now + 180;
  updateScoreboard(); broadcastState(true);
}

function updateScoreboard() {
  if (!state.self) return;
  const mine = currentPokemon();
  const theirs = remotePokemon();
  $('selfHealth').style.width = `${Math.max(0, state.self.hp / mine.hp * 100)}%`;
  $('opponentHealth').style.width = `${Math.max(0, (state.remote?.hp ?? theirs.hp) / (state.remote?.maxHp || theirs.hp) * 100)}%`;
  if (state.phase === 'countdown') $('timer').textContent = String(Math.max(0, Math.ceil((state.startAt - Date.now()) / 1000)));
  else if (state.phase === 'playing' || state.phase === 'finished') $('timer').textContent = String(Math.max(0, Math.ceil((state.roundEndAt - Date.now()) / 1000)));
  else $('timer').textContent = String(ROUND_SECONDS);
}

// Keyboard and touch input
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (['w','a','s','d','l','arrowup','arrowdown','arrowleft','arrowright',' '].includes(key)) e.preventDefault();
  state.keys[key] = true;
  if (e.repeat) return;
  if (key === 'j') attack(false);
  if (key === 'k') attack(true);
});
window.addEventListener('keyup', (e) => { state.keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { state.keys = {}; state.guardBtn = false; state.move = { x: 0, y: 0 }; resetStick(); });
$('attackButton').addEventListener('pointerdown', (e) => { e.preventDefault(); attack(false); });
$('specialButton').addEventListener('pointerdown', (e) => { e.preventDefault(); attack(true); });
const gb = $('dashButton');
gb.addEventListener('pointerdown', (e) => { e.preventDefault(); state.guardBtn = true; });
['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => gb.addEventListener(n, () => { state.guardBtn = false; }));

let stickPointer = null;
$('stickArea').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  stickPointer = e.pointerId;
  $('stickArea').setPointerCapture(e.pointerId);
  updateStick(e);
});
$('stickArea').addEventListener('pointermove', (e) => { if (e.pointerId === stickPointer) updateStick(e); });
$('stickArea').addEventListener('pointerup', (e) => { if (e.pointerId === stickPointer) { stickPointer = null; state.move = { x: 0, y: 0 }; resetStick(); } });
$('stickArea').addEventListener('pointercancel', () => { stickPointer = null; state.move = { x: 0, y: 0 }; resetStick(); });
function updateStick(e) {
  const rect = $('stickArea').querySelector('.stick-base').getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const max = rect.width * .34;
  const length = Math.hypot(dx, dy);
  if (length > max) { dx = dx / length * max; dy = dy / length * max; }
  state.move = { x: dx / max, y: dy / max };
  $('stickKnob').style.transform = `translate(${dx}px, ${dy}px)`;
}
function resetStick() { $('stickKnob').style.transform = 'translate(0,0)'; }

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function getInput() {
  const k = state.keys, m = state.move;
  return {
    left: k.a || k.arrowleft || m.x < -.35 ? 1 : 0, right: k.d || k.arrowright || m.x > .35 ? 1 : 0,
    up: k.w || k.arrowup || k[' '] || m.y < -.6, down: k.s || k.arrowdown || m.y > .6, guard: !!(k.l || state.guardBtn)
  };
}
function attack(special) {
  if (state.phase !== 'playing' || !state.self || !state.remote) return;
  const s = state.self, p = currentPokemon(), now = Date.now();
  if (now < s.actUntil || s.guard) return;
  if (special) {
    if (now - state.lastSpecial < 3500) return;
    state.lastSpecial = now; s.act = 'special'; s.actUntil = now + 380;
    const b = { x: s.x + s.face * 46, y: s.y - (s.crouch ? 30 : 70), vx: s.face * p.proj, vy: 0, radius: 16, damage: Math.round(p.damage * 1.8), color: p.color, life: 1400, special: true, moveName: p.special };
    state.bullets.push(b);
    broadcast('attack', { x: b.x, y: b.y, vx: b.vx, vy: 0, radius: 16, color: b.color, life: b.life, special: true });
    addBurst(b.x, b.y, b.color, 10); showToast(p.special);
  } else {
    if (now - state.lastAttack < p.cd) return;
    state.lastAttack = now;
    const kind = s.onGround && s.crouch ? 'low' : 'mid';
    s.act = kind; s.actUntil = now + 300; s.pend = { at: now + 110, kind };
  }
}
function meleeHit(kind) {
  const s = state.self, r = state.remote, p = currentPokemon();
  if (!r || state.phase !== 'playing') return;
  const dx = (r.x - s.x) * s.face;
  if (dx < -10 || dx > 108 || Math.abs(r.y - s.y) > 70) return;
  if (kind === 'low' && r.y < GY - 6) return;   // 점프 중이면 하단 공격 회피
  if (kind === 'mid' && r.crouch) return;        // 앉으면 중단 공격 회피
  const dmg = kind === 'low' ? Math.round(p.damage * .9) : p.damage;
  broadcast('hit', { targetId: r.id, damage: dmg, moveName: kind === 'low' ? 'LOW KICK' : 'PUNCH', fromX: s.x });
  addBurst(r.x, r.y - (kind === 'low' ? 20 : 62), '#ffffff', 8);
}
function stepFighters(dt) {
  const s = state.self, r = state.remote, p = currentPokemon(), k = dt / 16.67, now = Date.now(), i = getInput();
  if (now >= s.actUntil) s.act = '';
  const busy = now < s.actUntil;
  s.guard = !!i.guard && s.onGround && !busy;
  s.crouch = s.onGround && !!i.down && !busy;
  if (!busy && !s.guard && !s.crouch) {
    s.x = clamp(s.x + (i.right - i.left) * p.speed * k, 40, W - 40);
    if (s.onGround && i.up) { s.vy = -14; s.onGround = false; }
  }
  s.moving = !busy && !s.guard && !s.crouch && i.right !== i.left;
  if (!s.onGround) { s.vy += .75 * k; s.y += s.vy * k; if (s.y >= GY) { s.y = GY; s.vy = 0; s.onGround = true; } }
  if (!busy) s.face = r.x >= s.x ? 1 : -1;
  if (s.pend && now >= s.pend.at) { meleeHit(s.pend.kind); s.pend = null; }
  r.x += (r.tx - r.x) * .32; r.y += (r.ty - r.y) * .32; r.face = r.dirX > 0 ? 1 : -1;
  const gap = Math.abs(r.x - s.x);
  if (gap < 44 && Math.abs(r.y - s.y) < 60) s.x = clamp(s.x - (Math.sign(r.x - s.x) || 1) * (44 - gap) / 2, 40, W - 40);
}

function gameLoop(now) {
  state.raf = requestAnimationFrame(gameLoop);
  const dt = Math.min(32, now - (state.lastFrameAt || now));
  state.lastFrameAt = now;
  updateGame(dt, now);
  drawArena(now);
}
function updateGame(dt, now) {
  if (state.phase === 'countdown') {
    const left = state.startAt - Date.now();
    if (left <= 0) {
      state.phase = 'playing';
      $('arenaOverlay').classList.add('hidden');
      showToast('BATTLE START!');
    } else {
      const count = Math.ceil(left / 1000);
      const eyebrow = document.querySelector('.overlay-card .eyebrow');
      if (eyebrow) eyebrow.textContent = 'BATTLE STARTS IN';
      $('overlayTitle').textContent = count > 0 ? String(count) : 'START!';
      $('overlayText').textContent = '상대보다 먼저 공격 기회를 잡아봐.';
      $('overlayTitle').style.fontFamily = 'var(--display)';
      $('overlayTitle').style.color = '#e8576b';
      $('overlayTitle').style.fontSize = 'clamp(34px, 7vw, 54px)';
    }
  }
  if (state.phase === 'playing' && state.self && state.remote) {
    if (state.cpu) updateCpu(dt);
    stepFighters(dt);
    updateBullets(dt);
    updateRemoteBullets(dt);
    updateParticles(dt);
    broadcastState();
    const remaining = Math.max(0, Math.ceil((state.roundEndAt - Date.now()) / 1000));
    $('timer').textContent = String(remaining);
    if (state.self.hp <= 0) finishMatch('lose', '파트너가 쓰러졌어. 다음 대결에서 만회하자!');
    else if (state.remote.hp <= 0) finishMatch('win', '상대의 HP를 모두 소진했어. 멋진 승리!');
    else if (Date.now() >= state.roundEndAt) {
      if (state.self.hp > state.remote.hp) finishMatch('win', '시간 종료! 남은 HP에서 앞섰어.');
      else if (state.self.hp < state.remote.hp) finishMatch('lose', '시간 종료! 상대의 남은 HP가 더 많아.');
      else finishMatch('draw', '시간 종료! 무승부야.');
    }
  } else {
    updateRemoteBullets(dt);
    updateParticles(dt);
  }
  updateScoreboard();
  if (now - state.lastToast > 1600) $('gameToast').classList.remove('show');
}
function updateBullets(dt) {
  const k = dt / 16.67, r = state.remote;
  state.bullets = state.bullets.filter((b) => {
    b.x += b.vx * k; b.life -= dt;
    if (b.x < -20 || b.x > W + 20 || b.life <= 0) return false;
    if (r && Math.abs(b.x - r.x) < b.radius + 24 && b.y > r.y - (r.crouch ? 62 : 100) - b.radius && b.y < r.y + b.radius) {
      broadcast('hit', { targetId: r.id, damage: b.damage, moveName: b.moveName, fromX: b.x - Math.sign(b.vx) * 12 });
      addBurst(b.x, b.y, b.color, 10); return false;
    }
    return true;
  });
}
function updateRemoteBullets(dt) {
  const k = dt / 16.67;
  state.remoteBullets = state.remoteBullets.filter((b) => { b.x += b.vx * k; b.life -= dt; return b.life > 0 && b.x > -30 && b.x < W + 30; });
}
function addBurst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = .6 + Math.random() * 3.2;
    state.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 250 + Math.random() * 350, maxLife: 600, color, size: 2 + Math.random() * 4 });
  }
}
function updateParticles(dt) {
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.particles) { p.x += p.vx * dt / 16.67; p.y += p.vy * dt / 16.67; p.life -= dt; p.vx *= .98; p.vy *= .98; }
}

const PIXEL_SCALE = 3; // 1로 바꾸면 도트 변환이 꺼집니다 (고해상도 스프라이트를 쓸 때)
const lowCv = document.createElement('canvas');
lowCv.width = W / PIXEL_SCALE; lowCv.height = H / PIXEL_SCALE;
const lowCtx = lowCv.getContext('2d');
function drawStage(c, now) {
  const sky = c.createLinearGradient(0, 0, 0, GY);
  sky.addColorStop(0, '#6ec3ff'); sky.addColorStop(1, '#e3f6ff');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff3a8'; c.fillRect(800, 50, 72, 72); c.fillStyle = '#ffe36b'; c.fillRect(812, 62, 48, 48);
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) {
    const x = ((now / 70 + i * 250) % (W + 260)) - 130, y = 50 + (i % 2) * 56 + i * 12;
    c.fillRect(x, y, 132, 24); c.fillRect(x + 24, y - 20, 72, 24); c.fillRect(x + 56, y + 24, 60, 12);
  }
  c.fillStyle = '#9bdc7a';
  for (let x = 0; x < W; x += 24) c.fillRect(x, GY - 150 - Math.round(Math.sin(x / 120) * 5) * 8, 24, 200);
  c.fillStyle = '#6cc56a';
  for (let x = 0; x < W; x += 24) c.fillRect(x, GY - 80 - Math.round(Math.sin(x / 70 + 2) * 3) * 8, 24, 120);
  for (const tx of [70, 260, 690, 880]) {
    c.fillStyle = '#8a5a2b'; c.fillRect(tx, GY - 72, 16, 72);
    c.fillStyle = '#2f8f4a'; c.fillRect(tx - 32, GY - 128, 80, 48); c.fillRect(tx - 16, GY - 160, 48, 40);
    c.fillStyle = '#49b062'; c.fillRect(tx - 24, GY - 120, 24, 16);
  }
  c.fillStyle = '#7bd34f'; c.fillRect(0, GY, W, 24);
  c.fillStyle = '#5fb83e'; for (let x = 0; x < W; x += 24) c.fillRect(x + (x / 24 % 2) * 8, GY + 12, 8, 8);
  c.fillStyle = '#b97b44'; c.fillRect(0, GY + 24, W, H - GY - 24);
  c.fillStyle = '#a06635';
  for (let y = GY + 36; y < H; y += 24) for (let x = (y / 24 % 2) * 24; x < W; x += 48) c.fillRect(x, y, 24, 12);
  for (const fx of [150, 420, 560, 790]) { c.fillStyle = '#ff7a8a'; c.fillRect(fx, GY - 8, 8, 8); c.fillStyle = '#fff3a8'; c.fillRect(fx + 2, GY - 6, 4, 4); }
}
function drawArena(now) {
  const P = PIXEL_SCALE, c = P > 1 ? lowCtx : ctx;
  c.setTransform(1 / P, 0, 0, 1 / P, 0, 0); c.imageSmoothingEnabled = false;
  drawStage(c, now);
  const s = state.self, r = state.remote, t = Date.now();
  if (r) {
    if (r.act !== r._act) { r._act = r.act; r.actAt = now; }
    drawFighter(c, r.x, r.y, { key: r.pokemonId, face: r.face, crouch: r.crouch, guard: r.guard, act: r.act, t: now,
      air: r.y < GY - 6, vy: r.y - (r._py ?? r.y), moving: Math.abs(r.tx - r.x) > 1.5 || !!r.cpuMoving || !!r.moving, prog: Math.min(.999, (now - (r.actAt || 0)) / (ACT_MS[r.act] || 300)) });
    r._py = r.y;
  }
  if (s) {
    const on = t < s.actUntil;
    drawFighter(c, s.x, s.y, { key: s.pokemonId, face: s.face, crouch: s.crouch, guard: s.guard, act: on ? s.act : '', t: now,
      air: !s.onGround, vy: s.vy, moving: s.moving, prog: on ? Math.min(.999, 1 - (s.actUntil - t) / (ACT_MS[s.act] || 300)) : 0 });
  }
  for (const b of [...state.bullets, ...state.remoteBullets]) {
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(b.x, b.y, b.radius + 4, 0, 7); c.fill();
    c.fillStyle = b.color; c.beginPath(); c.arc(b.x, b.y, b.radius, 0, 7); c.fill();
  }
  for (const p of state.particles) { c.globalAlpha = Math.max(0, p.life / p.maxLife); c.fillStyle = p.color; c.fillRect(p.x, p.y, p.size + 2, p.size + 2); }
  c.globalAlpha = 1;
  if (P > 1) { ctx.imageSmoothingEnabled = false; ctx.drawImage(lowCv, 0, 0, W, H); }
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function finishMatch(result, text) {
  if (state.resultShown) return;
  state.resultShown = true;
  state.phase = 'finished';
  $('resultTitle').textContent = result === 'win' ? 'YOU WIN' : result === 'lose' ? 'YOU LOSE' : 'DRAW';
  $('resultTitle').style.color = result === 'win' ? '#2f9e57' : result === 'lose' ? '#e8576b' : '#3b86d6';
  $('resultText').textContent = text;
  $('resultPanel').classList.remove('hidden');
  $('arenaOverlay').classList.add('hidden');
}

async function leaveRoom(silent = false) {
  if (state.roomClosing) return;
  state.roomClosing = true;
  state.phase = 'lobby';
  if (state.raf) cancelAnimationFrame(state.raf);
  state.raf = 0;
  try {
    if (state.channel) {
      await state.channel.untrack();
      await state.supabase.removeChannel(state.channel);
    }
  } catch (error) { console.warn('Leave room error', error); }
  state.channel = null; state.remote = null; state.self = null; state.connected = false; state.cpu = false;
  state.bullets = []; state.remoteBullets = []; state.particles = []; state.role = null;
  state.sentStart = false; state.resultShown = false; state.roomClosing = false;
  state.roomCode = '';
  $('gamePanel').classList.add('hidden');
  $('lobbyPanel').classList.remove('hidden');
  $('arenaOverlay').classList.remove('hidden');
  $('resultPanel').classList.add('hidden');
  $('overlayTitle').textContent = '상대 트레이너를 기다리는 중';
  $('overlayText').textContent = '친구가 같은 방 코드로 입장하면 대전이 시작돼.';
  $('createRoom').disabled = false; $('joinRoom').disabled = false;
  setConnection('OFFLINE LOBBY', false);
  if (!silent) setMessage('대전에서 나왔어. 새 방을 만들거나 다른 방에 입장해줘.', 'good');
}

// Keep the app usable before a realtime project has been configured.
if (!(window.GAME_CONFIG?.SUPABASE_URL && window.GAME_CONFIG?.SUPABASE_KEY)) {
  setConnection('SETUP REQUIRED', false);
}


// ===== CPU 대전 모드 (서버 없이 혼자 플레이) =====
const CPU_LEVELS = {
  easy:   { label: 'EASY',   react: 520, atk: .35, guard: .25, dodge: .2, spd: .75, dmg: .8, proj: .8, sp: .15 },
  normal: { label: 'NORMAL', react: 320, atk: .55, guard: .45, dodge: .45, spd: .9, dmg: .95, proj: .95, sp: .3 },
  hard:   { label: 'HARD',   react: 170, atk: .8, guard: .7, dodge: .75, spd: 1, dmg: 1.1, proj: 1.1, sp: .45 }
};
function createCpu() {
  const keys = Object.keys(POKEMON).filter((k) => k !== state.selectedPokemon);
  const key = keys[Math.floor(Math.random() * keys.length)];
  const p = POKEMON[key];
  return {
    id: 'cpu', nickname: 'CPU', pokemonId: key, x: 740, y: GY, tx: 740, ty: GY, vy: 0, onGround: true,
    face: -1, dirX: -1, crouch: false, guard: false, act: '', actUntil: 0, pend: null,
    hp: p.hp, maxHp: p.hp, nextThink: 0, want: { move: 0 }, lastAtk: 0, lastSpecial: 0, invUntil: 0, cpuMoving: false
  };
}
function startCpuMatch(level) {
  if (state.phase !== 'lobby') return;
  const L = CPU_LEVELS[level] || CPU_LEVELS.normal;
  state.cpu = true; state.level = level; state.roomCode = 'CPU'; state.role = 'P1'; state.sentStart = true;
  state.nickname = ($('nickname').value.trim() || 'PLAYER').slice(0, 12);
  state.self = createSelf();
  state.remote = createCpu();
  state.bullets = []; state.remoteBullets = []; state.particles = [];
  $('selfName').textContent = state.nickname;
  $('selfPokemonName').textContent = `${currentPokemon().en} · PLAYER 1`;
  $('selfPokemonImage').src = artUrl(state.selectedPokemon);
  $('opponentName').textContent = `CPU · ${L.label}`;
  $('opponentPokemonName').textContent = `${remotePokemon().en} · CPU`;
  $('opponentPokemonImage').src = artUrl(state.remote.pokemonId);
  $('connectionHint').textContent = `CPU(${L.label})와 연습 대전 중이야.`;
  setConnection('CPU MODE', true);
  enterGameScreen();
  updateScoreboard();
  beginCountdown(Date.now() + 3200);
}
document.querySelectorAll('.cpu-btn').forEach((b) => b.addEventListener('click', () => startCpuMatch(b.dataset.level)));

function cpuTakeHit(p) {
  const c = state.remote, now = Date.now();
  if (!c || now < c.invUntil || state.resultShown) return;
  let dmg = Math.max(1, Number(p.damage) || 1);
  if (c.guard && (p.fromX - c.x) * c.face >= 0) {
    dmg = Math.max(1, Math.round(dmg * .15));
    c.x = clamp(c.x - c.face * 10, 40, W - 40); addBurst(c.x + c.face * 36, c.y - 60, '#e8576b', 8);
  } else {
    c.act = 'hit'; c.actUntil = now + 240; c.pend = null;
    c.x = clamp(c.x - c.face * 28, 40, W - 40); addBurst(c.x, c.y - 60, '#ff739f', 14);
  }
  c.hp = Math.max(0, c.hp - dmg); c.invUntil = now + 180; updateScoreboard();
}
function cpuMelee(kind) {
  const c = state.remote, s = state.self, p = POKEMON[c.pokemonId], L = CPU_LEVELS[state.level];
  const dx = (s.x - c.x) * c.face;
  if (dx < -10 || dx > 108 || Math.abs(s.y - c.y) > 70) return;
  if (kind === 'low' && s.y < GY - 6) return;
  if (kind === 'mid' && s.crouch) return;
  const dmg = Math.max(1, Math.round(p.damage * L.dmg * (kind === 'low' ? .9 : 1)));
  receiveHit({ senderId: 'cpu', targetId: state.userId, damage: dmg, moveName: kind === 'low' ? 'LOW KICK' : 'PUNCH', fromX: c.x });
}
function cpuThink(c, s, L, p, now) {
  c.nextThink = now + L.react * (.7 + Math.random() * .6);
  const w = { move: 0, crouch: false, guard: false, jump: false, attack: null };
  const dist = Math.abs(s.x - c.x), r = Math.random();
  const inc = state.bullets.find((b) => Math.sign(b.vx) === Math.sign(c.x - b.x) && Math.abs(c.x - b.x) < 300);
  if (inc && r < L.dodge) {
    if (r < L.guard * .5) w.guard = true; else if (inc.y < GY - 50) w.crouch = true; else w.jump = true;
  } else if (dist < 150 && (s.act === 'mid' || s.act === 'low' || s.pend) && r < L.guard) {
    w.guard = true;
  } else if (dist > 130) {
    w.move = 1;
    if (dist > 250 && now - c.lastSpecial > 3500 / Math.max(.6, L.proj) && Math.random() < L.sp) w.attack = 'special';
    else if (Math.random() < .08 * L.atk) w.jump = true;
  } else if (dist < 100 && Math.random() < L.atk) {
    w.attack = s.crouch ? 'low' : 'mid';
    if (!s.onGround) w.attack = 'mid';
  } else if (dist < 80) {
    w.move = Math.random() < .5 ? -1 : 0;
  } else w.move = 1;
  c.want = w;
}
function updateCpu(dt) {
  const c = state.remote, s = state.self, L = CPU_LEVELS[state.level] || CPU_LEVELS.normal, p = POKEMON[c.pokemonId];
  const now = Date.now(), k = dt / 16.67;
  c.face = s.x >= c.x ? 1 : -1; c.dirX = c.face;
  if (now >= c.actUntil) c.act = '';
  const busy = now < c.actUntil;
  if (now >= c.nextThink) cpuThink(c, s, L, p, now);
  const w = c.want;
  c.guard = !!w.guard && c.onGround && !busy;
  c.crouch = c.onGround && !!w.crouch && !busy;
  c.cpuMoving = false;
  if (!busy && !c.guard && !c.crouch) {
    if (w.move) { c.x = clamp(c.x + w.move * c.face * p.speed * L.spd * k, 40, W - 40); c.cpuMoving = true; }
    if (w.jump && c.onGround) { c.vy = -14; c.onGround = false; w.jump = false; }
    if (w.attack) {
      if (w.attack === 'special') {
        if (now - c.lastSpecial > 3000) {
          c.lastSpecial = now; c.act = 'special'; c.actUntil = now + 380;
          state.remoteBullets.push({ x: c.x + c.face * 46, y: c.y - 70, vx: c.face * p.proj * L.proj, vy: 0, radius: 16,
            damage: Math.max(1, Math.round(p.damage * 1.8 * L.dmg)), color: p.color, life: 1400, special: true, moveName: p.special });
        }
      } else if (now - c.lastAtk > p.cd * 1.5) {
        c.lastAtk = now; c.act = w.attack; c.actUntil = now + 300; c.pend = { at: now + 110, kind: w.attack };
      }
      w.attack = null;
    }
  }
  if (!c.onGround) { c.vy += .75 * k; c.y += c.vy * k; if (c.y >= GY) { c.y = GY; c.vy = 0; c.onGround = true; } }
  if (c.pend && now >= c.pend.at) { cpuMelee(c.pend.kind); c.pend = null; }
  for (const b of state.remoteBullets) {
    if (b.hit || b.life <= 0) continue;
    if (Math.abs(b.x - s.x) < b.radius + 24 && b.y > s.y - (s.crouch ? 62 : 100) - b.radius && b.y < s.y + b.radius) {
      b.hit = true; b.life = 0;
      receiveHit({ senderId: 'cpu', targetId: state.userId, damage: b.damage, moveName: b.moveName, fromX: b.x - Math.sign(b.vx) * 12 });
      addBurst(b.x, b.y, b.color, 10);
    }
  }
  c.tx = c.x; c.ty = c.y;
}

// 로비: 선택 카드와 히어로 이미지를 오리지널 몬스터로 구성
$('pokemonGrid').innerHTML = Object.entries(POKEMON).map(([key, p], i) =>
  `<button class="pokemon-card${i === 0 ? ' selected' : ''}" type="button" data-pokemon="${key}" aria-pressed="${i === 0}"><img src="${artUrl(key)}" alt="${p.name}"><span class="pokemon-name">${p.name}</span><span class="pokemon-type ${p.type.toLowerCase()}">${p.type}</span></button>`).join('');
$('selectedPokemonTag').textContent = `${currentPokemon().en} SELECTED`;
$('heroImg').src = artUrl('volta');

loadSheets();
