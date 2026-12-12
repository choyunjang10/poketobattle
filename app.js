const $ = (id) => document.getElementById(id);
const W = 960;
const H = 540;
const MAX_HP = 100;
const ROUND_SECONDS = 90;
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const POKEMON = {
  pikachu:   { id: 25, name: '피카츄', en: 'PIKACHU', type: 'ELECTRIC', speed: 3.75, damage: 11, projectileSpeed: 7.6, cooldown: 420, hp: 100, color: '#f5d64d', special: 'THUNDERBOLT' },
  charmander:{ id: 4, name: '파이리', en: 'CHARMANDER', type: 'FIRE', speed: 3.2, damage: 14, projectileSpeed: 6.5, cooldown: 520, hp: 105, color: '#ff895e', special: 'FLAME BURST' },
  squirtle:  { id: 7, name: '꼬부기', en: 'SQUIRTLE', type: 'WATER', speed: 2.9, damage: 12, projectileSpeed: 6.1, cooldown: 510, hp: 120, color: '#65c5fa', special: 'HYDRO PUMP' },
  bulbasaur: { id: 1, name: '이상해씨', en: 'BULBASAUR', type: 'GRASS', speed: 3.05, damage: 13, projectileSpeed: 5.8, cooldown: 550, hp: 115, color: '#83d28b', special: 'VINE WHIP' },
  eevee:     { id: 133, name: '이브이', en: 'EEVEE', type: 'NORMAL', speed: 4.05, damage: 10, projectileSpeed: 7, cooldown: 390, hp: 95, color: '#d8aa72', special: 'QUICK ATTACK' },
  gengar:    { id: 94, name: '팬텀', en: 'GENGAR', type: 'GHOST', speed: 3.35, damage: 16, projectileSpeed: 5.9, cooldown: 610, hp: 95, color: '#ae8af8', special: 'SHADOW BALL' }
};

const ART = {};
for (const [key, p] of Object.entries(POKEMON)) {
  const img = new Image();
  img.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.id}.png`;
  img.onload = () => { ART[key] = img; };
}

const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');
const state = {
  selectedPokemon: 'pikachu', nickname: 'PLAYER', roomCode: '', role: null,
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
function artUrl(key) {
  const p = POKEMON[key] || POKEMON.pikachu;
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.id}.png`;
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
function currentPokemon() { return POKEMON[state.selectedPokemon] || POKEMON.pikachu; }
function remotePokemon() { return POKEMON[state.remote?.pokemonId] || POKEMON.pikachu; }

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
    x: 220, y: 270, tx: 220, ty: 270, hp: p.hp, maxHp: p.hp,
    dirX: 1, dirY: 0, role: 'P1', invulnerableUntil: 0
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
        id: other.userId, nickname: other.nickname || 'TRAINER', pokemonId: other.pokemonId || 'pikachu',
        x: state.role === 'P1' ? 740 : 220, y: 270, tx: state.role === 'P1' ? 740 : 220, ty: 270,
        hp: (POKEMON[other.pokemonId] || POKEMON.pikachu).hp, maxHp: (POKEMON[other.pokemonId] || POKEMON.pikachu).hp,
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
  state.self.y = 270;
  state.self.tx = state.self.x;
  state.self.ty = 270;
  state.self.dirX = state.role === 'P1' ? 1 : -1;
  state.remote.hp = theirs.hp;
  state.remote.maxHp = theirs.hp;
  state.remote.x = state.role === 'P1' ? 740 : 220;
  state.remote.y = 270;
  state.remote.tx = state.remote.x;
  state.remote.ty = 270;
  state.bullets = [];
  state.remoteBullets = [];
  state.lastAttack = 0;
  state.lastSpecial = 0;
  state.resultShown = false;
  beginCountdown(startAt);
  broadcastState(true);
}

async function broadcast(event, payload) {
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
    x: s.x, y: s.y, hp: s.hp, maxHp: s.maxHp, dirX: s.dirX, dirY: s.dirY
  });
}
function receivePlayerState(p) {
  if (!p || p.userId === state.userId) return;
  if (!state.remote || state.remote.id !== p.userId) {
    state.remote = { id: p.userId, nickname: p.nickname || 'TRAINER', pokemonId: p.pokemonId || 'pikachu', x: p.x || 740, y: p.y || 270, tx: p.x || 740, ty: p.y || 270, hp: p.hp ?? 100, maxHp: p.maxHp ?? 100, dirX: p.dirX || -1, dirY: p.dirY || 0 };
  }
  const r = state.remote;
  r.nickname = p.nickname || r.nickname;
  r.pokemonId = p.pokemonId || r.pokemonId;
  r.tx = Number.isFinite(p.x) ? p.x : r.tx;
  r.ty = Number.isFinite(p.y) ? p.y : r.ty;
  r.hp = Number.isFinite(p.hp) ? p.hp : r.hp;
  r.maxHp = Number.isFinite(p.maxHp) ? p.maxHp : r.maxHp;
  r.dirX = p.dirX || r.dirX;
  r.dirY = p.dirY || r.dirY;
  updateScoreboard();
}
function receiveAttack(p) {
  if (!p || p.senderId === state.userId) return;
  state.remoteBullets.push({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, radius: p.radius, color: p.color, life: p.life || 900, special: !!p.special });
}
function receiveHit(p) {
  if (!p || p.senderId === state.userId || p.targetId !== state.userId || !state.self) return;
  const now = Date.now();
  if (now < state.self.invulnerableUntil || state.resultShown) return;
  state.self.hp = Math.max(0, state.self.hp - Math.max(1, Number(p.damage) || 1));
  state.self.invulnerableUntil = now + 180;
  addBurst(state.self.x, state.self.y, '#ff739f', 14);
  showToast(`${p.moveName || 'ATTACK'}  -${p.damage} HP`);
  updateScoreboard();
  broadcastState(true);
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
  if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift'].includes(key)) e.preventDefault();
  state.keys[key] = true;
  if (e.repeat) return;
  if (key === 'j') fireAttack(false);
  if (key === 'k') fireAttack(true);
  if (key === 'shift') dash();
});
window.addEventListener('keyup', (e) => { state.keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { state.keys = {}; state.move = { x: 0, y: 0 }; resetStick(); });
$('attackButton').addEventListener('pointerdown', (e) => { e.preventDefault(); fireAttack(false); });
$('specialButton').addEventListener('pointerdown', (e) => { e.preventDefault(); fireAttack(true); });
$('dashButton').addEventListener('pointerdown', (e) => { e.preventDefault(); dash(); });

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

function getInputVector() {
  let x = state.move.x;
  let y = state.move.y;
  if (state.keys.w || state.keys.arrowup) y -= 1;
  if (state.keys.s || state.keys.arrowdown) y += 1;
  if (state.keys.a || state.keys.arrowleft) x -= 1;
  if (state.keys.d || state.keys.arrowright) x += 1;
  const len = Math.hypot(x, y);
  return len > 1 ? { x: x / len, y: y / len } : { x, y };
}
function fireAttack(special) {
  if (state.phase !== 'playing' || !state.self || !state.remote) return;
  const now = Date.now();
  const p = currentPokemon();
  if (special && now - state.lastSpecial < 4200) return;
  if (!special && now - state.lastAttack < p.cooldown) return;
  if (special) state.lastSpecial = now; else state.lastAttack = now;
  let dx = state.remote.x - state.self.x;
  let dy = state.remote.y - state.self.y;
  let len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;
  state.self.dirX = dx; state.self.dirY = dy;
  const speed = p.projectileSpeed * (special ? .88 : 1);
  const radius = special ? 17 : 10;
  const damage = Math.round(p.damage * (special ? 2.05 : 1));
  const bullet = {
    x: state.self.x + dx * 43, y: state.self.y + dy * 43,
    vx: dx * speed, vy: dy * speed,
    radius, damage, color: special ? '#ffffff' : p.color,
    life: 1100, special, owner: true, moveName: special ? p.special : p.type
  };
  state.bullets.push(bullet);
  broadcast('attack', { x: bullet.x, y: bullet.y, vx: bullet.vx, vy: bullet.vy, radius, color: bullet.color, life: bullet.life, special, moveName: bullet.moveName });
  addBurst(bullet.x, bullet.y, bullet.color, special ? 10 : 5);
  if (special) showToast(p.special);
}
function dash() {
  if (state.phase !== 'playing' || !state.self) return;
  const now = Date.now();
  if (now - state.lastDash < 1500) return;
  state.lastDash = now;
  const input = getInputVector();
  let dx = input.x, dy = input.y;
  if (!dx && !dy) { dx = state.self.dirX || (state.role === 'P1' ? 1 : -1); dy = state.self.dirY || 0; }
  const len = Math.hypot(dx, dy) || 1;
  state.self.x = clamp(state.self.x + dx / len * 82, 48, W - 48);
  state.self.y = clamp(state.self.y + dy / len * 82, 55, H - 55);
  addBurst(state.self.x, state.self.y, currentPokemon().color, 12);
  broadcastState(true);
}
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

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
      $('overlayTitle').style.fontFamily = "'Orbitron', sans-serif";
      $('overlayTitle').style.color = '#7deaff';
      $('overlayTitle').style.fontSize = 'clamp(34px, 7vw, 54px)';
    }
  }
  if (state.phase === 'playing' && state.self && state.remote) {
    const v = getInputVector();
    const p = currentPokemon();
    const step = p.speed * dt / 16.67;
    state.self.x = clamp(state.self.x + v.x * step, 46, W - 46);
    state.self.y = clamp(state.self.y + v.y * step, 55, H - 55);
    if (v.x || v.y) { state.self.dirX = v.x; state.self.dirY = v.y; }
    state.remote.x += (state.remote.tx - state.remote.x) * .32;
    state.remote.y += (state.remote.ty - state.remote.y) * .32;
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
  const next = [];
  for (const b of state.bullets) {
    b.x += b.vx * dt / 16.67;
    b.y += b.vy * dt / 16.67;
    b.life -= dt;
    const hit = Math.hypot(b.x - state.remote.x, b.y - state.remote.y) < b.radius + 30;
    if (hit && b.life > 0) {
      if (Date.now() >= (state.self.nextHitAllowed || 0)) {
        state.self.nextHitAllowed = Date.now() + 230;
        broadcast('hit', { targetId: state.remote.id, damage: b.damage, moveName: b.moveName });
        addBurst(b.x, b.y, b.color, 16);
      }
      continue;
    }
    if (b.life > 0 && b.x > -30 && b.x < W + 30 && b.y > -30 && b.y < H + 30) next.push(b);
  }
  state.bullets = next;
}
function updateRemoteBullets(dt) {
  const next = [];
  for (const b of state.remoteBullets) {
    b.x += b.vx * dt / 16.67;
    b.y += b.vy * dt / 16.67;
    b.life -= dt;
    if (b.life > 0 && b.x > -30 && b.x < W + 30 && b.y > -30 && b.y < H + 30) next.push(b);
  }
  state.remoteBullets = next;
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

function drawArena(now) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#14233a'); bg.addColorStop(1, '#091323');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // subtle stadium grid
  ctx.save();
  ctx.strokeStyle = 'rgba(125,180,220,.075)'; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  // arena rings
  ctx.save();
  ctx.strokeStyle = 'rgba(117,194,235,.22)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(W / 2, H / 2, 355, 205, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(W / 2, H / 2, 270, 145, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([7, 11]); ctx.strokeStyle = 'rgba(125,194,235,.12)';
  ctx.beginPath(); ctx.moveTo(W / 2, 38); ctx.lineTo(W / 2, H - 38); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,.035)'; ctx.beginPath(); ctx.arc(W / 2, H / 2, 54, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  if (state.self) drawPokemon(state.self, currentPokemon(), true, now);
  if (state.remote) drawPokemon(state.remote, remotePokemon(), false, now);
  for (const b of [...state.bullets, ...state.remoteBullets]) drawBullet(b, now);
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (!state.remote) {
    ctx.fillStyle = 'rgba(200,220,255,.55)'; ctx.font = '700 15px Pretendard, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('WAITING FOR ANOTHER TRAINER', W / 2, H - 28);
  }
}
function drawPokemon(player, pokemon, isSelf, now) {
  if (!player) return;
  const x = player.x, y = player.y;
  const image = ART[player.pokemonId];
  const isFlashing = isSelf && Date.now() < (player.invulnerableUntil || 0) && Math.floor(now / 45) % 2 === 0;
  ctx.save();
  ctx.globalAlpha = isFlashing ? .45 : 1;
  ctx.fillStyle = isSelf ? 'rgba(65,190,255,.22)' : 'rgba(255,90,160,.2)';
  ctx.beginPath(); ctx.ellipse(x, y + 27, 38, 13, 0, 0, Math.PI * 2); ctx.fill();
  if (image && image.complete && image.naturalWidth) {
    ctx.shadowColor = pokemon.color; ctx.shadowBlur = 17;
    ctx.drawImage(image, x - 49, y - 61, 98, 98);
  } else {
    ctx.fillStyle = pokemon.color; ctx.shadowColor = pokemon.color; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#172034'; ctx.font = '800 12px Pretendard'; ctx.textAlign = 'center'; ctx.fillText(pokemon.en.slice(0, 3), x, y + 4);
  }
  ctx.restore();
  // nameplate
  ctx.save();
  ctx.fillStyle = 'rgba(5,11,24,.76)'; ctx.strokeStyle = isSelf ? 'rgba(92,210,255,.45)' : 'rgba(255,118,180,.45)';
  roundRect(ctx, x - 51, y - 67, 102, 20, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#eff5ff'; ctx.font = '700 10px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(player.nickname || 'TRAINER', x, y - 53, 92);
  ctx.restore();
}
function drawBullet(b, now) {
  ctx.save();
  ctx.shadowColor = b.color; ctx.shadowBlur = b.special ? 24 : 13;
  ctx.fillStyle = b.color;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
  if (b.special) {
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.radius + 5 + Math.sin(now / 55) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function finishMatch(result, text) {
  if (state.resultShown) return;
  state.resultShown = true;
  state.phase = 'finished';
  $('resultTitle').textContent = result === 'win' ? 'YOU WIN' : result === 'lose' ? 'YOU LOSE' : 'DRAW';
  $('resultTitle').style.color = result === 'win' ? '#d6ff75' : result === 'lose' ? '#ff82b3' : '#8bdcff';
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
  state.channel = null; state.remote = null; state.self = null; state.connected = false;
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
