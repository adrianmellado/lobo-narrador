let gameState = {
  players: [
    { id: 1, name: "Aldeano", role: "villager", alive: true, lostPower: false },
    { id: 2, name: "Niño Salvaje", role: "wild_child", alive: true, lostPower: false },
    { id: 3, name: "Hombre Lobo", role: "werewolf", alive: true, lostPower: false },
    { id: 4, name: "Cupido", role: "cupid", alive: true, lostPower: false },
    { id: 5, name: "Bruja", role: "witch", alive: true, lostPower: false },
    { id: 6, name: "Cazador", role: "hunter", alive: true, lostPower: false },
    { id: 7, name: "Anciano", role: "elder", alive: true, lostPower: false, lives: 2 },
    { id: 8, name: "Vidente", role: "seer", alive: true, lostPower: false }
  ],
  lovers: [],
  alguacil: 1,
  night: 0,
  phase: "setup",
  turnQueue: [],
  currentTurnIndex: 0,
  pendingEffects: [],
  nightVictims: [], 
  winner: null,
  newWolfAlert: false, 
  hunterMustKill: false,
  powersRevoked: false 
};

let tempSelection = [];
let showRolesInDay = false;
let witchHealTarget = null;
let witchPoisonTarget = null;
let setupMode = 'narrator'; 
let dayTarget = null;
let dayActionType = null; 
let playerToRemoveId = null;

function getPlayer(id) { return gameState.players.find(p => p.id === Number(id)); }

function getNeighbors(id) {
  const alive = gameState.players.filter(p => p.alive || p.id === id);
  const idx = alive.findIndex(p => p.id === id);
  const prev = alive[(idx - 1 + alive.length) % alive.length];
  const next = alive[(idx + 1) % alive.length];
  return [prev, next];
}

window.onload = () => { renderPlayers(); };

// --- GESTIÓN DE MODOS ---
function toggleSetupMode(mode) {
  // Si estamos en secreto y alguien pulsa para ir a narrador, lanzamos el aviso
  if (setupMode === 'secret' && mode === 'narrator') {
    const overlay = document.getElementById("overlay");
    overlay.innerHTML = `
      <div class="overlay-content">
        ⚠️ <strong>¡CUIDADO!</strong> ⚠️<br><br>
        Estás a punto de entrar al Modo Narrador, donde se ven los roles de <strong>todos</strong> los jugadores.<br><br>
        ¿Eres el Narrador?
        <hr class="overlay-divider">
        <div style="display: flex; gap: 10px; justify-content: center; margin-top: 15px;">
          <button onclick="closeOverlay()" class="btn-overlay">No, me he equivocado</button>
          <button onclick="confirmNarratorMode()" class="btn-danger">Sí, soy el Narrador</button>
        </div>
      </div>
    `;
    overlay.classList.add("show");
    return; // Detenemos la ejecución aquí para que no cambie el modo aún
  }

  // Si no hay peligro (ej. de narrador a secreto), cambiamos directamente
  executeSetupModeChange(mode);
}

function confirmNarratorMode() {
  closeOverlay();
  executeSetupModeChange('narrator');
}

function executeSetupModeChange(mode) {
  setupMode = mode;
  const addPlayerDiv = document.getElementById("addPlayerDiv");
  const btnNarrator = document.getElementById("btnNarrator");
  const btnSecret = document.getElementById("btnSecret");
  const btnStartGame = document.getElementById("btnStartGame"); 

  if (btnNarrator && btnSecret) {
    btnNarrator.classList.add('mode-btn');
    btnSecret.classList.add('mode-btn');

    if (mode === 'narrator') {
      btnNarrator.classList.replace('mode-btn-inactive', 'mode-btn-active') || btnNarrator.classList.add('mode-btn-active');
      btnSecret.classList.replace('mode-btn-active', 'mode-btn-inactive') || btnSecret.classList.add('mode-btn-inactive');
    } else {
      btnSecret.classList.replace('mode-btn-inactive', 'mode-btn-active') || btnSecret.classList.add('mode-btn-active');
      btnNarrator.classList.replace('mode-btn-active', 'mode-btn-inactive') || btnNarrator.classList.add('mode-btn-inactive');
    }
  }

  if (mode === 'narrator') {
    if (addPlayerDiv) addPlayerDiv.style.display = "block";
    if (btnStartGame) btnStartGame.style.display = "block"; 
    
    if (gameState.players.length === 0) {
      gameState.players = [
        { id: 1, name: "Aldeano", role: "villager", alive: true, lostPower: false },
        { id: 2, name: "Niño Salvaje", role: "wild_child", alive: true, lostPower: false },
        { id: 3, name: "Hombre Lobo", role: "werewolf", alive: true, lostPower: false },
        { id: 4, name: "Cupido", role: "cupid", alive: true, lostPower: false },
        { id: 5, name: "Bruja", role: "witch", alive: true, lostPower: false },
        { id: 6, name: "Cazador", role: "hunter", alive: true, lostPower: false },
        { id: 7, name: "Anciano", role: "elder", alive: true, lostPower: false, lives: 2 },
        { id: 8, name: "Vidente", role: "seer", alive: true, lostPower: false }
      ];
      gameState.alguacil = 1; 
    }
    renderPlayers(); 
  } else {
    if (addPlayerDiv) addPlayerDiv.style.display = "none";
    if (btnStartGame) btnStartGame.style.display = "none"; 
    gameState.players = []; 
    renderSecretSetup();
  }
}

function showRoleInfo(roleId) {
  if (typeof ROLES === 'undefined' || !ROLES[roleId]) return;
  
  const role = ROLES[roleId];
  const imgSrc = role.image ? role.image : 'https://via.placeholder.com/80?text=?'; // Foto por defecto si falla
  const desc = role.description ? role.description : 'Sin descripción disponible para este rol.';

  showOverlay(`
    <h3 style="margin-bottom: 10px;">${role.name}</h3>
    <img src="${imgSrc}" style="width: 230px; height: 230px; border-radius: 50%; object-fit: cover; border: 2px solid #555; margin-bottom: 15px;">
    <p style="text-align: left; font-size: 0.95em; line-height: 1.4;">${desc}</p>
  `);
}

function renderSecretSetup() {
  const list = document.getElementById("playerList");
  const groups = [
    { title: "🐺 Los Hombres Lobo", roles: ["werewolf", "infect_father", "big_bad_wolf"] },
    { title: "🛡️ Los Aldeanos", roles: ["villager", "cupid", "seer", "sisters", "little_girl", "fox", "rusty_knight", "elder", "witch", "bear_tamer", "hunter"] },
    { title: "🎭 Los ambiguos", roles: ["wild_child", "dog_wolf"] },
    { title: "👁️ Los solitarios", roles: ["white_wolf", "piper", "angel", "sisters", "bear_tamer"] }
  ];

  let optionsHtml = "";
  groups.forEach(group => {
    optionsHtml += `<optgroup label="${group.title}">`;
    group.roles.forEach(roleId => {
      if (typeof ROLES !== 'undefined' && ROLES[roleId]) {
        // Aldeano seleccionado por defecto
        const selected = roleId === 'villager' ? 'selected' : '';
        optionsHtml += `<option value="${roleId}" ${selected}>${ROLES[roleId].name}</option>`;
      }
    });
    optionsHtml += `</optgroup>`;
  });

  // Obtenemos la imagen del aldeano por defecto
  const defaultImg = (typeof ROLES !== 'undefined' && ROLES['villager'] && ROLES['villager'].image) 
                      ? ROLES['villager'].image 
                      : 'https://via.placeholder.com/40?text=?';

  list.innerHTML = `
    <div class="secret-panel">
      <h3>🕵️ Modo Secreto</h3>
      <p class="secret-panel-desc">Nadie más debe mirar la pantalla. Introduce tus datos y ocúltala.</p>
      
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px; justify-content: center;">
        <img id="secretAvatar" src="${defaultImg}" class="role-avatar" alt="Avatar">
        <input type="text" id="secretName" placeholder="Escribe tu nombre..." class="secret-input" style="flex-grow: 1;">
      </div>

      <div style="display: flex; align-items: center; gap: 5px; margin-bottom: 15px; justify-content: center;">
        <select id="secretRole" class="player-select-role" onchange="updateSecretRoleUI(this.value)">
          ${optionsHtml}
        </select>
        <button type="button" class="btn-info" onclick="showRoleInfo(document.getElementById('secretRole').value)">🤔</button>
      </div>

      <button onclick="saveSecretPlayer()" class="mode-btn-active">Guardar y Pasar Móvil</button>
      <p class="player-instruction">⚠️ Debes pasar el móvil al jugador que tienes al lado y seguir el orden exacto de la mesa.</p>
    </div>
  `;
}

// Nueva función cortita para cambiar la foto del modo secreto al vuelo
function updateSecretRoleUI(roleId) {
  const img = document.getElementById("secretAvatar");
  if (typeof ROLES !== 'undefined' && ROLES[roleId] && ROLES[roleId].image) {
    img.src = ROLES[roleId].image;
  }
}

function saveSecretPlayer() {
  const nameInput = document.getElementById("secretName");
  const roleInput = document.getElementById("secretRole");
  const name = nameInput.value.trim();
  const role = roleInput.value;

  if (!name) return showOverlay("⚠️ Por favor, introduce tu nombre.");

  const newId = Date.now();
  gameState.players.push({
    id: newId,
    name: name,
    role: role,
    alive: true,
    lostPower: false,
    modelId: null,
    lives: (role === 'elder') ? 2 : 1
  });

  // <-- Si es el primer jugador, es el alguacil
  if (gameState.players.length === 1) gameState.alguacil = newId; 

  showPassScreen();
}

function showPassScreen() {
  const list = document.getElementById("playerList");
  list.innerHTML = `
    <div class="pass-screen">
      <h2>🙈 PANTALLA OCULTA 🙈</h2>
      <p>Pasa el móvil al siguiente jugador.<br>¡No mires!</p>
      <button onclick="renderSecretSetup()" class="btn-white">👤 Soy el siguiente jugador</button>
      <button onclick="finishSecretSetup()" class="btn-accent">👑 Devolver al Narrador</button>
    </div>
  `;
}

function finishSecretSetup() {
  executeSetupModeChange('narrator');
  showOverlay("✅ Todos los jugadores han sido registrados de forma secreta.<br><br>Narrador, comprueba que todo está bien y asigna el Alguacil. 🎖️");
}

// --- GESTIÓN DE JUGADORES (MODO NARRADOR) ---
function addPlayer() {
  const input = document.getElementById("playerName");
  const name = input.value.trim();
  if (!name) return;
  
  const newId = Date.now();
  gameState.players.push({ id: newId, name, role: "villager", alive: true, lostPower: false, modelId: null, lives: 1 });
  
  // <-- Si es el primer jugador, es el alguacil
  if (gameState.players.length === 1) gameState.alguacil = newId;
  
  input.value = ""; input.focus(); renderPlayers();
}

function editPlayerName(id, newName) {
  const player = getPlayer(id);
  if (player) player.name = newName.trim() || player.name;
}

function updatePlayerRole(id, newRole) {
  const player = getPlayer(id);
  if (player) {
    player.role = newRole;
    player.lives = (newRole === 'elder') ? 2 : 1; 
    renderPlayers(); // <-- actualiza la foto y el botón info al instante
  }
}

function setAlguacil(id) {
  gameState.alguacil = id;
  if (gameState.phase === "setup") renderPlayers();
  else {
    showOverlay(`🎖️ ${getPlayer(id).name} es el nuevo Alguacil.`);
    renderDay();
  }
}

function removePlayer(id) {
  const player = getPlayer(id);
  if (!player) return;
  
  playerToRemoveId = id;
  const overlay = document.getElementById("overlay");
  
  // Sobrescribimos temporalmente el contenido del overlay para añadir dos botones
  overlay.innerHTML = `
    <div class="overlay-content">
      ⚠️ ¿Seguro que quieres eliminar a <strong>${player.name}</strong>?<br>
      <hr class="overlay-divider">
      <div style="display: flex; gap: 10px; justify-content: center; margin-top: 15px;">
        <button onclick="closeOverlay()" class="btn-cancel">Cancelar</button>
        <button onclick="executeRemovePlayer()" class="btn-danger">Eliminar</button>
      </div>
    </div>
  `;
  overlay.classList.add("show");
}

function executeRemovePlayer() {
  if (!playerToRemoveId) return;
  
  // Borramos al jugador
  gameState.players = gameState.players.filter(p => p.id !== playerToRemoveId);
  
  // Si borramos al Alguacil, se lo pasamos al primero de la lista (si queda alguien)
  if (gameState.alguacil === playerToRemoveId) {
    gameState.alguacil = gameState.players.length > 0 ? gameState.players[0].id : null;
  }
  
  playerToRemoveId = null;
  closeOverlay();
  renderPlayers();
}

function renderPlayers() {
  const list = document.getElementById("playerList");
  list.innerHTML = `<p class="player-instruction">⚠️ Añade a los jugadores en el orden exacto de la mesa.</p>`;

  const groups = [
    { title: "🐺 La Manada", roles: ["werewolf", "infect_father", "big_bad_wolf", "white_wolf"] },
    { title: "👁️ Información", roles: ["seer", "fox", "sisters", "bear_tamer"] },
    { title: "🎭 Manipuladores", roles: ["cupid", "wild_child", "witch", "thief", "dog_wolf", "piper"] },
    { title: "🛡️ Civiles", roles: ["hunter", "elder", "rusty_knight", "villager"] }
  ];

  let baseOptionsHtml = "";
  groups.forEach(group => {
    baseOptionsHtml += `<optgroup label="${group.title}">`;
    group.roles.forEach(roleId => {
      if (typeof ROLES !== 'undefined' && ROLES[roleId]) {
         baseOptionsHtml += `<option value="${roleId}">${ROLES[roleId].name}</option>`;
      }
    });
    baseOptionsHtml += `</optgroup>`;
  });

  gameState.players.forEach(p => {
    const li = document.createElement("li");
    li.className = "player-card";
    const isAlguacil = gameState.alguacil === p.id;
    const playerOptionsHtml = baseOptionsHtml.replace(`value="${p.role}"`, `value="${p.role}" selected`);
    
    // Sacamos la imagen del rol asignado a este jugador
    const imgSrc = (typeof ROLES !== 'undefined' && ROLES[p.role] && ROLES[p.role].image) 
                    ? ROLES[p.role].image 
                    : 'https://via.placeholder.com/40?text=?';

    li.innerHTML = `
      <div class="player-card-header" style="display: flex; align-items: center; gap: 10px;">
        <img src="${imgSrc}" class="role-avatar" alt="Avatar">
        <input type="text" value="${p.name}" onchange="editPlayerName(${p.id}, this.value)" class="player-input-name" style="flex-grow: 1;">
        <div class="player-actions">
          <button onclick="setAlguacil(${p.id})" class="btn-icon btn-alguacil ${isAlguacil ? 'active' : ''}">🎖️</button>
          <button onclick="removePlayer(${p.id})" class="btn-icon btn-remove">✕</button>
        </div>
      </div>
      <div style="display: flex; align-items: center; gap: 5px;">
        <select onchange="updatePlayerRole(${p.id}, this.value)" class="player-select-role" style="flex-grow: 1;">
          ${playerOptionsHtml}
        </select>
        <button class="btn-info" onclick="showRoleInfo('${p.role}')">🤔</button>
      </div>
    `;
    list.appendChild(li);
  });
}

function finalizeAssignment() {
  if (gameState.players.length < 4) return showOverlay("⚠️ Necesitáis mínimo 4 jugadores");
  
  gameState.players.forEach(player => {
    if (player.role === "witch") {
      player.hasHeal = true;   
      player.hasPoison = true; 
    }
    const role = ROLES[player.role];
    if (role && role.setup) role.setup(player, gameState);
  });

  gameState.night = 0;
  gameState.powersRevoked = false; 

  document.getElementById("setup").classList.add("hidden");
  document.getElementById("game").classList.remove("hidden");
  
  const addPlayerDiv = document.getElementById("addPlayerDiv");
  if (addPlayerDiv) addPlayerDiv.style.display = "none";

  startNight();
}

// --- LÓGICA DE NOCHE ---
function startNight() {
  playNightMusic();
  playWolfHowl();
  gameState.phase = "night";
  gameState.night++;
  gameState.nightVictims = [];
  witchHealTarget = null;   
  witchPoisonTarget = null; 

  if (gameState.newWolfAlert) {
    // NUEVO: Comprobamos si el Niño Salvaje que se ha transformado sigue vivo.
    // Lo identificamos porque es el único Hombre Lobo que tiene un "modelId" (su mentor).
    const transformedChild = gameState.players.find(p => p.modelId !== null && p.role === "werewolf");
    
    // Solo mostramos la alerta si se transformó Y además sobrevivió hasta esta noche
    if (transformedChild && transformedChild.alive) {
      showOverlay("🐺 <strong>¡ALERTA EN LA ALDEA!</strong><br><br>Esta noche hay un NUEVO LOBO (El Niño Salvaje se ha transformado).");
    }
    
    // Apagamos la alarma para que no vuelva a sonar en noches futuras
    gameState.newWolfAlert = false;
  }
  
  buildNightQueue();
  renderNightTurn();
}

function buildNightQueue() {
  const isFirstNight = gameState.night === 1;
  const aliveRoles = [...new Set(gameState.players.filter(p => p.alive).map(p => p.role))];
  let queue = aliveRoles.filter(roleId => {
    const r = ROLES[roleId];
    if (!r.wake) return false;
    const actor = gameState.players.find(p => p.role === roleId && p.alive);
    if (actor && actor.lostPower) return false;
    return isFirstNight ? (r.wake.firstNight || r.wake.everyNight) : r.wake.everyNight;
  });
  queue.sort((a, b) => ROLES[a].wake.order - ROLES[b].wake.order);
  gameState.turnQueue = queue;
  gameState.currentTurnIndex = 0;
}

function handleNightAction(roleId, targetId) {
  if (roleId === "cupid") {
    const idx = tempSelection.indexOf(targetId);
    if (idx > -1) tempSelection.splice(idx, 1); 
    else if (tempSelection.length < 2) tempSelection.push(targetId); 
  } 
  else if (roleId === "witch") {
    const target = getPlayer(targetId);
    const isMortalVictim = gameState.nightVictims.some(v => v.id === targetId && v.cause === "Ataque de los Hombres Lobo") && !(target.role === 'elder' && target.lives > 1);
    
    if (isMortalVictim) {
      witchHealTarget = (witchHealTarget === targetId) ? null : targetId; 
    } else {
      witchPoisonTarget = (witchPoisonTarget === targetId) ? null : targetId; 
    }
  } 
  else {
    if (tempSelection.includes(targetId)) tempSelection = [];
    else tempSelection = [targetId];
  }
  
  renderNightTurn(); 
}

function renderNightTurn() {
  const title = document.getElementById("phaseTitle");
  const content = document.getElementById("mainContent");
  const roleId = gameState.turnQueue[gameState.currentTurnIndex];

  if (!roleId) return startDay();

  const role = ROLES[roleId];
  title.textContent = `🌙 Noche ${gameState.night}`;
  
  let instruction = "";
  const actor = gameState.players.find(p => p.role === roleId && p.alive);

  switch (roleId) {
    case "cupid": instruction = `Pulsa sobre 2 jugadores para unirlos en el amor eterno (💘).`; break;
    case "seer": instruction = `Elige a un jugador para descubrir su identidad.`; break;
    case "werewolf": instruction = `Poneos de acuerdo para elegir a vuestra víctima esta noche y devorarla.`; break;
    case "witch": instruction = `Pulsa sobre los jugadores para usar tus pociones (🧪 salva, ☠️ envenena).`; break;
    case "fox": instruction = `Elige a un jugador. Si en el grupo formado por él y sus dos vecinos hay al menos un Lobo, conservarás tu poder.`; break;
    case "wild_child": instruction = gameState.night === 1 ? `Elige a un mentor. Si tu mentor muere, te unirás a la manada.` : `El Niño Salvaje ya ha elegido mentor.`; break;
    case "thief": instruction = `Mira las dos cartas sobrantes y elige si quieres cambiar tu rol.`; break;
    default: instruction = `Realiza la acción correspondiente a este personaje.`;
  }

  let html = `
    <div class="night-instruction">
      <h3>Despierta: ${role.name}</h3>
      <p><strong>📜</strong> ${instruction}</p>
    </div>
  `;

  if (roleId === "witch") {
    const healStatus = actor.hasHeal ? (witchHealTarget ? '<span class="potion-active">🧪 EN USO</span>' : '🟢 DISPONIBLE') : '🔴 AGOTADA';
    const poisonStatus = actor.hasPoison ? (witchPoisonTarget ? '<span class="potion-active">☠️ EN USO</span>' : '🟢 DISPONIBLE') : '🔴 AGOTADA';

    html += `
      <div class="witch-panel">
        <span>Poción Vida<br>${healStatus}</span>
        <span>Poción Muerte<br>${poisonStatus}</span>
      </div>
      <p class="witch-note">La víctima de los lobos está marcada con 🩸</p>`;
  }

  html += `<div class="grid-players">`;
  
  // Identificamos al Niño Salvaje para saber quién es su mentor de noche
  const wildChild = gameState.players.find(p => p.role === "wild_child");

  gameState.players.filter(p => p.alive).forEach(p => {
    let isDisabled = false;
    let isSelected = tempSelection.includes(p.id);
    let emojis = gameState.lovers.includes(p.id) ? ' 💘' : '';
    
    if (wildChild && wildChild.modelId === p.id) emojis += ' 🎓'; // Marcamos al mentor en la noche

    // Comprobamos si este jugador (p) es el amado del personaje que actúa ahora (actor)
    const isLoverOfActor = actor && gameState.lovers.includes(actor.id) && gameState.lovers.includes(p.id) && actor.id !== p.id;

    if (roleId === "werewolf") {
      if (ROLES[p.role].team === "wolves") isDisabled = true;
      if (isLoverOfActor) isDisabled = true; // Un lobo no puede devorar a su amado
    }
    if (roleId === "seer" && p.id === actor?.id) isDisabled = true;
    if (roleId === "wild_child" && p.id === actor?.id) isDisabled = true;

    if (roleId === "witch") {
      const isMortalVictim = gameState.nightVictims.some(v => v.id === p.id && v.cause === "Ataque de los Hombres Lobo") && !(p.role === 'elder' && p.lives > 1);

      if (isMortalVictim && !actor.hasHeal) isDisabled = true;
      if (!isMortalVictim && !actor.hasPoison) isDisabled = true;
      
      // La Bruja NO puede envenenar a su amado bajo ninguna circunstancia
      if (!isMortalVictim && isLoverOfActor) isDisabled = true;

      if (isMortalVictim) emojis += ' 🩸';

      if (witchHealTarget === p.id) { emojis += ' 🧪'; isSelected = true; }
      if (witchPoisonTarget === p.id) { emojis += ' ☠️'; isSelected = true; }
    }
    
    if (roleId === "cupid" && tempSelection.includes(p.id)) {
      emojis += ' 💘';
    }

    html += `<button class="${isSelected ? 'selected' : ''}" ${isDisabled ? 'disabled' : ''} 
              onclick="handleNightAction('${roleId}', ${p.id})">
              ${p.name}${emojis}
            </button>`;
  });
  html += `</div>`;

  html += `<br><button class="secondary" onclick="nextNightTurn()">Confirmar Acción / Pasar Turno</button>`;
  content.innerHTML = html;
}

function nextNightTurn() { 
  const roleId = gameState.turnQueue[gameState.currentTurnIndex];
  const actor = gameState.players.find(p => p.role === roleId && p.alive);
  let msg = "";

  if (roleId === "cupid") {
    if (tempSelection.length === 1) return showOverlay("⚠️ Cupido debe seleccionar a 2 jugadores, o a ninguno si pasa su turno sin usar el poder.");
    if (tempSelection.length === 2) {
      gameState.lovers = [...tempSelection];
      msg = `💘 Los enamorados se han reconocido:<br><strong>${getPlayer(tempSelection[0]).name} y ${getPlayer(tempSelection[1]).name}</strong>`;
    }
  }
  else if (roleId === "witch") {
    if (witchHealTarget) {
      actor.hasHeal = false;
      const vIdx = gameState.nightVictims.findIndex(v => v.id === witchHealTarget && v.cause === "Ataque de los Hombres Lobo");
      if (vIdx > -1) gameState.nightVictims.splice(vIdx, 1);
      msg += `🧪 La bruja ha salvado a ${getPlayer(witchHealTarget).name}.<br>`;
    }
    if (witchPoisonTarget) {
      actor.hasPoison = false;
      gameState.nightVictims.push({ id: witchPoisonTarget, cause: "Poción de la Bruja" });
      msg += `☠️ La bruja ha envenenado a ${getPlayer(witchPoisonTarget).name}.`;
    }
    witchHealTarget = null; witchPoisonTarget = null;
  }
  else if (tempSelection.length === 1) {
    const targetId = tempSelection[0];
    const target = getPlayer(targetId);

    if (roleId === "werewolf") {
      gameState.nightVictims.push({ id: targetId, cause: "Ataque de los Hombres Lobo" });
      msg = "🐺 Objetivo de la manada confirmado.";
    } 
    else if (roleId === "seer") {
      msg = `👁️ ${target.name} es: <strong>${ROLES[target.role].name}</strong>`;
    } 
    else if (roleId === "fox") {
      const group = [target, ...getNeighbors(targetId)];
      const hasWolf = group.some(p => ROLES[p.role].team === "wolves");
      if (hasWolf) msg = "🦊 ¡El Narrador asiente! Hay al menos un lobo cerca. Conservas tu poder.";
      else { actor.lostPower = true; msg = "🦊 El Narrador niega. No hay lobos cerca. Pierdes tu poder."; }
    } 
    else if (roleId === "wild_child" && gameState.night === 1) {
      actor.modelId = targetId;
      msg = `📖 Mentor definido: ${target.name}.`;
    }
  }

  if (msg) gameState.pendingEffects.push(msg);

  tempSelection = []; 
  gameState.currentTurnIndex++; 

  flushAlerts(); 

  if (gameState.currentTurnIndex >= gameState.turnQueue.length) {
    startDay();
  } else {
    renderNightTurn(); 
  }
}

// --- DÍA Y MUERTES ---
function startDay() {
  stopNightMusic();
  playBell();
  gameState.phase = "day";
  processMorningDeaths();
  checkVictory(); 
  flushAlerts();
  renderDay();
}

function revokeVillagePowers() {
    if (gameState.powersRevoked) return; 
    
    gameState.players.forEach(p => { 
        if (typeof ROLES !== 'undefined' && ROLES[p.role] && ROLES[p.role].team === "village") p.lostPower = true; 
    });
    gameState.pendingEffects.push("💀 <strong>CASTIGO DIVINO</strong>: El Anciano ha muerto por causas no naturales. ¡La aldea pierde sus poderes!");
    gameState.powersRevoked = true;
}

function processMorningDeaths() {
  let deadThisMorning = [];

  gameState.nightVictims.forEach(v => {
    const player = getPlayer(v.id);
    if (player && player.alive) {
      if (player.role === 'elder' && player.lives > 1 && v.cause === "Ataque de los Hombres Lobo") {
        player.lives--;
        gameState.pendingEffects.push(`🛡️ El Anciano ha sido atacado por los lobos pero sobrevive. Pierde una de sus 2 vidas.`);
      } else {
        player.alive = false;
        player.deathCause = v.cause;
        deadThisMorning.push(player);
        gameState.pendingEffects.push(`🩸 Hemos encontrado el cuerpo sin vida de <strong>${player.name}</strong> (${v.cause}).`);
      }
    }
  });

  gameState.nightVictims = [];

  let index = 0;
  let alguacilDeathMsg = null; // Variable para aplazar el mensaje del Alguacil

  while (index < deadThisMorning.length) {
    let currentDead = deadThisMorning[index];
    
    if (gameState.alguacil === currentDead.id) {
        alguacilDeathMsg = `⚠️ El Alguacil (${currentDead.name}) ha muerto. Debe nombrar sucesor.`;
    }
    if (currentDead.role === "hunter") {
        gameState.hunterMustKill = true;
    }
    if (currentDead.role === "elder" && currentDead.deathCause !== "Ataque de los Hombres Lobo") {
        revokeVillagePowers();
    }

    const wildChild = gameState.players.find(p => p.role === "wild_child" && p.alive);
    if (wildChild && wildChild.modelId === currentDead.id) {
        wildChild.role = "werewolf";
        gameState.newWolfAlert = true; 
    }

    if (gameState.lovers.includes(currentDead.id)) {
      const otherLoverId = gameState.lovers.find(lId => lId !== currentDead.id);
      const otherLover = getPlayer(otherLoverId);
      
      if (otherLover && otherLover.alive) {
        otherLover.alive = false;
        otherLover.deathCause = "Pena de amor";
        gameState.pendingEffects.push(`💘 TRAGEDIA: Al ver la muerte de ${currentDead.name}, <strong>${otherLover.name}</strong> muere de pena al instante.`);
        
        if (otherLover.role === 'elder') {
            revokeVillagePowers();
        }
        
        deadThisMorning.push(otherLover); 
      }
    }
    
    triggerEvent("death", { deadPlayer: currentDead, cause: currentDead.deathCause });
    index++;
  }
  
  // Mandamos el mensaje del Alguacil al final de la cola de alertas
  if (alguacilDeathMsg) gameState.pendingEffects.push(alguacilDeathMsg);
}

function renderDay() {
  const content = document.getElementById("mainContent");
  const title = document.getElementById("phaseTitle");
  
  if (gameState.hunterMustKill) {
    title.textContent = "🎯 Venganza del Cazador";
    const hunter = gameState.players.find(p => p.role === 'hunter');
    let html = `<h3>${hunter.name} debe disparar a alguien.</h3><div class="grid-players">`;
    
    gameState.players.filter(p => p.alive).forEach(p => {
      // Regla de enamorados: el cazador no puede disparar a su propio amado
      const isLoverOfHunter = hunter && gameState.lovers.includes(hunter.id) && gameState.lovers.includes(p.id);
      const isSelected = (dayTarget === p.id && dayActionType === 'hunter');
      
      html += `<button class="${isSelected ? 'selected' : ''}" ${isLoverOfHunter ? 'disabled' : ''} onclick="selectDayTarget(${p.id}, 'hunter')">Apuntar a ${p.name}</button>`;
    });
    html += `</div><br><button class="btn-danger" onclick="confirmDayAction()">Confirmar Disparo</button>`;
    content.innerHTML = html;
    return;
  }

  title.textContent = "☀️ Amanecer";
  
  let html = `
    <div class="day-header">
      <h3>Estado de la Aldea:</h3>
      <button onclick="toggleRoles()" class="btn-small">
        ${showRolesInDay ? '👁️ Ocultar Roles' : '👁️ Mostrar Roles'}
      </button>
    </div>
    <ul class="day-list">`;

  const wildChild = gameState.players.find(p => p.role === "wild_child");

  gameState.players.forEach(p => {
    let roleTag = "";
    let emojis = "";

    if (showRolesInDay) {
      roleTag = `<br><small class="text-accent">[${ROLES[p.role].name}]</small>`;
      if (gameState.lovers.includes(p.id)) emojis += " 💘";
      if (wildChild && wildChild.modelId === p.id) emojis += " 🎓"; 
      if (p.role === "elder" && p.alive) emojis += ` <span style="color:#f87171; font-size:0.9em;">(❤️x${p.lives})</span>`; 
    }

    if (!p.alive) {
      if (gameState.alguacil === p.id) emojis += " 🎖️"; 
      
      html += `<li class="day-item-dead">
                <div><span class="dead-name">${p.name}</span>${emojis}${roleTag}</div>
                <br><small class="dead-cause">💀 ${p.deathCause}</small></li>`;
    } else {
      const isSelected = (dayTarget === p.id && dayActionType === 'lynch');
      const isAlguacil = gameState.alguacil === p.id;
      
      html += `<li class="day-item-alive ${isSelected ? 'selected' : 'normal'}">
                <div><strong>${p.name}${emojis}</strong>${roleTag}</div>
                <div style="display: flex; gap: 8px; align-items: center;">
                  <button onclick="setAlguacil(${p.id})" class="btn-icon btn-alguacil ${isAlguacil ? 'active' : ''}">🎖️</button>
                  <button onclick="selectDayTarget(${p.id}, 'lynch')" class="btn-lynch ${isSelected ? 'selected' : ''}">
                    ${isSelected ? 'Seleccionado' : 'Linchar'}
                  </button>
                </div></li>`;
    }
  });

  html += `</ul>`;
  
  if (dayTarget && dayActionType === 'lynch') {
    html += `<button class="btn-danger" onclick="confirmDayAction()">🔥 Confirmar Linchamiento de ${getPlayer(dayTarget).name}</button>`;
  }

  html += `<br><button class="secondary" onclick="startNight()">Ir a la Noche</button>`;
  content.innerHTML = html;
}

function selectDayTarget(id, type) {
  dayTarget = (dayTarget === id) ? null : id; 
  dayActionType = type;
  renderDay();
}

function confirmDayAction() {
  if (!dayTarget) return;
  const targetId = dayTarget;
  const actionType = dayActionType;
  
  dayTarget = null;
  dayActionType = null;

  if (actionType === 'hunter') {
    gameState.hunterMustKill = false;
    killPlayer(targetId, "Disparo del Cazador");
  } else if (actionType === 'lynch') {
    killPlayer(targetId, "Linchamiento de la aldea");
  }
}

function killPlayer(id, cause = "Linchamiento de la aldea") {
  const player = getPlayer(id);
  if (!player || !player.alive) return;
  
  player.alive = false;
  player.deathCause = cause;
  let alguacilDeathMsg = null; // Variable para aplazar el mensaje del Alguacil
  
  if (player.role === "elder" && (cause === "Linchamiento de la aldea" || cause === "Disparo del Cazador")) revokeVillagePowers();
  
  if (gameState.alguacil === player.id) alguacilDeathMsg = `⚠️ El Alguacil (${player.name}) ha muerto. Debe nombrar sucesor.`;
  if (player.role === "hunter") gameState.hunterMustKill = true;

  triggerEvent("death", { deadPlayer: player, cause: cause });
  
  const wildChild = gameState.players.find(p => p.role === "wild_child" && p.alive);
  if (wildChild && wildChild.modelId === player.id) {
    wildChild.role = "werewolf";
    gameState.newWolfAlert = true; 
  }
  
  if (gameState.lovers.includes(player.id)) {
    const loverId = gameState.lovers.find(lId => lId !== player.id);
    const lover = getPlayer(loverId);
    if (lover && lover.alive) {
      lover.alive = false;
      lover.deathCause = "Pena de amor";
      gameState.pendingEffects.push(`💘 TRAGEDIA: Tras presenciar la muerte de ${player.name}, <strong>${lover.name}</strong> se quita la vida por amor.`);
      if (lover.role === 'elder') revokeVillagePowers();
      
      if (gameState.alguacil === lover.id) alguacilDeathMsg = `⚠️ El Alguacil (${lover.name}) ha muerto. Debe nombrar sucesor.`;
      
      if (lover.role === "hunter") gameState.hunterMustKill = true;
      triggerEvent("death", { deadPlayer: lover, cause: "Pena de amor" });
    }
  }

  // Mandamos el mensaje del Alguacil al final de la cola
  if (alguacilDeathMsg) gameState.pendingEffects.push(alguacilDeathMsg);

  flushAlerts();
  checkVictory(); 
  renderDay();
}

function checkVictory() {
  // 1. SEGURIDAD: Si el Cazador debe disparar, no se puede terminar aún
  if (gameState.hunterMustKill) return;

  const alive = gameState.players.filter(p => p.alive);
  const wolves = alive.filter(p => ROLES[p.role].team === "wolves").length;
  const villagers = alive.length - wolves;

  // 2. Condición especial: Victoria de los ENAMORADOS
  // Si solo quedan 2 y son los amantes, ganan ellos (independientemente de sus bandos)
  if (alive.length === 2 && gameState.lovers.includes(alive[0].id) && gameState.lovers.includes(alive[1].id)) {
    gameState.winner = "Los Enamorados 💘";
  } 
  // 3. Victoria de la ALDEA
  else if (wolves === 0 && alive.length > 0) {
    gameState.winner = "La Aldea 🏘️";
  } 
  // 4. Posible victoria de los LOBOS
  else if (wolves >= villagers && wolves > 0) {
    
    // EXCEPCIÓN: Si hay empate técnico (ej: 2 vs 2) y el Alguacil es Aldeano,
    // NO ganan los lobos todavía porque el Alguacil desempata en la votación.
    if (wolves === villagers) {
      const alguacil = gameState.players.find(p => p.id === gameState.alguacil);
      // Si el Alguacil existe y NO es lobo, salimos de la función sin ganador
      if (alguacil && ROLES[alguacil.role].team !== "wolves") {
        return; 
      }
    }
    
    gameState.winner = "Los Hombres Lobo 🐺";
  } 
  // 5. EMPATE total
  else if (alive.length === 0) {
    gameState.winner = "Nadie (Empate trágico) 💀";
  }

  // Si se ha definido un ganador, mostramos el overlay
  if (gameState.winner) {
    showOverlay(`
      <h1 class="victory-emoji">🏆</h1>
      <h2 class="victory-title">¡FIN DE LA PARTIDA!</h2>
      <p class="victory-text">La victoria es para:</p>
      <h1 class="victory-team">${gameState.winner}</h1>
      <button onclick="restartGame()" class="mode-btn-active" style="margin-top: 20px;">Nueva Partida</button>
    `);
  }
}
function toggleRoles() { showRolesInDay = !showRolesInDay; renderDay(); }
function showOverlay(message) {
  const overlay = document.getElementById("overlay");
  overlay.innerHTML = `<div class="overlay-content">${message}<br><hr class="overlay-divider"><button onclick="closeOverlay()" class="btn-overlay">Aceptar</button></div>`;
  overlay.classList.add("show");
}
function closeOverlay() { document.getElementById("overlay").classList.remove("show"); }
function flushAlerts() {
  if (gameState.pendingEffects.length > 0) {
    showOverlay(gameState.pendingEffects.join("<br><hr class='overlay-divider'><br>"));
    gameState.pendingEffects = [];
  }
}
function restartGame() { location.reload(); }
function triggerEvent(eventName, payload) {
  gameState.players.filter(p => p.alive).forEach(player => {
    const role = ROLES[player.role];
    if (role?.events?.[eventName]) role.events[eventName](player, payload, gameState);
  });
}
function playWolfHowl() { new Audio("sounds/wolf.mp3").play().catch(()=>{}); }
function playBell() { new Audio("sounds/bell.mp3").play().catch(()=>{}); }
function playNightMusic() {
  const audio = document.getElementById("nightAudio");
  audio.volume = 0.3; // Volumen al 30% para que se oiga al narrador
  audio.currentTime = 0; // Empieza desde el principio
  audio.play().catch(e => console.log("El navegador bloqueó el auto-play:", e));
}

function stopNightMusic() {
  const audio = document.getElementById("nightAudio");
  let fadeAudio = setInterval(() => {
    if (audio.volume > 0.05) {
      audio.volume -= 0.05;
    } else {
      clearInterval(fadeAudio);
      audio.pause();
    }
  }, 100); // Baja el volumen cada 100ms
}