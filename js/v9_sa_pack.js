'use strict';
// Dhool Nagar v9.0 — Original GTA-SA-Style Best Features Pack
// (Secret Phone Cheats, Grove Mohalla Gang Recruitment, Nitro Boost + Drift Combo, Gym/Shop, Mission Selector)
(function () {
  window.__DN_CHEATS = {
    neverWanted: false,
    superJump: false,
    turbo: false,
    slowMo: false,
  };

  let nosCharge = 100;
  let nosHeld = false;
  let driftCombo = 0;
  const homies = []; // recruited Grove Mohalla 3D squad

  const CSS = `
    #btnV9Phone {
      background: linear-gradient(180deg, #1e8f4e, #12582f);
      border-color: #6ee7b7;
      color: #fff;
    }
    #nosBtn {
      display: none;
      position: fixed;
      right: calc(114px + env(safe-area-inset-right));
      bottom: calc(96px + env(safe-area-inset-bottom));
      width: 60px; height: 60px;
      border-radius: 50%;
      background: linear-gradient(180deg, rgba(14,165,233,0.92), rgba(37,99,235,0.92));
      border: 2.5px solid #e0f2fe;
      color: #fff; font: 900 12px/1 system-ui, sans-serif;
      z-index: 15; box-shadow: 0 4px 14px rgba(14,165,233,0.55);
      flex-direction: column; align-items: center; justify-content: center;
      gap: 2px; cursor: pointer;
    }
    #nosBtn:active, #nosBtn.on { transform: scale(0.92); background: #38bdf8; }
    #nosGauge { width: 38px; height: 4px; background: rgba(0,0,0,0.45); border-radius: 99px; overflow: hidden; }
    #nosFill { width: 100%; height: 100%; background: #fef08a; }

    #gangHudBtn {
      display: none;
      position: fixed;
      left: calc(14px + env(safe-area-inset-left));
      top: calc(186px + env(safe-area-inset-top));
      background: rgba(16,84,42,0.88); color: #bbf7d0;
      border: 1.5px solid #4ade80; border-radius: 8px;
      padding: 5px 10px; font: 800 11px system-ui, sans-serif;
      z-index: 13; cursor: pointer;
    }

    #v9Perf {
      position: fixed;
      left: calc(14px + env(safe-area-inset-left));
      bottom: calc(10px + env(safe-area-inset-bottom));
      font: 800 10px/1.2 'Courier New', monospace;
      color: #86efac;
      background: rgba(10,12,18,0.72);
      border: 1px solid rgba(255,255,255,0.22);
      border-radius: 6px;
      padding: 3px 7px;
      z-index: 12;
      pointer-events: auto;
    }
    #v9Modal {
      position: fixed; inset: 0; display: none; align-items: center; justify-content: center;
      background: rgba(8,10,16,0.80); z-index: 30; padding: 12px;
    }
    .v9Card {
      width: min(460px, 94vw); max-height: 88vh;
      background: #141923; border: 2px solid #4ade80;
      border-radius: 14px; padding: 14px;
      display: flex; flex-direction: column;
      font-family: system-ui, sans-serif; color: #f8fafc;
      box-shadow: 0 18px 48px rgba(0,0,0,0.8);
    }
    .v9Hdr { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .v9Hdr h3 { font: 900 16px Impact, sans-serif; color: #4ade80; letter-spacing: 0.8px; margin: 0; }
    .v9Close { background: #b82424; color: #fff; border: none; border-radius: 7px; padding: 5px 10px; font: 800 12px system-ui; cursor: pointer; }
    .v9Tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin-bottom: 10px; }
    .v9Tab {
      padding: 7px 4px; border-radius: 8px; border: 1.5px solid rgba(255,255,255,0.18);
      background: rgba(255,255,255,0.06); color: #cbd5e1; font: 800 11px system-ui; cursor: pointer;
    }
    .v9Tab.sel { background: #4ade80; color: #09130c; border-color: #fff; }
    .v9Body { overflow-y: auto; flex: 1; padding-right: 2px; touch-action: pan-y; }
    .v9Grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .v9Btn {
      padding: 8px 8px; border-radius: 8px; border: 1.5px solid rgba(255,255,255,0.2);
      background: rgba(255,255,255,0.08); color: #f1f5f9; font: 800 11px system-ui;
      text-align: left; cursor: pointer;
    }
    .v9Btn:active { transform: scale(0.96); }
    .v9Btn.on { border-color: #4ade80; background: rgba(74,222,128,0.2); color: #bbf7d0; }
    .v9Btn.gold { border-color: #ffd43b; background: rgba(250,204,21,0.18); color: #fef08a; }
    .v9Btn small { display: block; font-size: 9.5px; color: #94a3b8; font-weight: 600; margin-top: 2px; }
    .v9CodeRow { display: flex; gap: 6px; margin-bottom: 8px; }
    #v9CodeInput {
      flex: 1; padding: 8px 10px; border-radius: 8px; border: 1.5px solid #4ade80;
      background: #0d121a; color: #fff; font: 800 12px monospace; text-transform: uppercase;
      user-select: text; -webkit-user-select: text; touch-action: auto;
    }
    .v9Mission {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
      padding: 7px 9px; border-radius: 8px; margin-bottom: 5px;
      background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12);
    }
    .v9Mission.cur { border-color: #ffd43b; background: rgba(250,204,21,0.12); }
    .v9Mission b { font-size: 11.5px; color: #fff; display: block; }
    .v9Mission span { font-size: 10px; color: #94a3b8; }
    #v9Combo {
      position: fixed; left: 50%; top: calc(44px + env(safe-area-inset-top));
      transform: translateX(-50%); display: none;
      font: 900 15px Impact, sans-serif; color: #fde047;
      background: rgba(10,14,20,0.78); padding: 4px 12px; border-radius: 99px;
      border: 1.5px solid #fde047; z-index: 15; pointer-events: none;
    }
  `;

  function injectUI() {
    const st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    // Add Phone button to top-right miniActions
    const ma = document.getElementById('miniActions');
    if (ma && !document.getElementById('btnV9Phone')) {
      const b = document.createElement('button');
      b.id = 'btnV9Phone';
      b.className = 'miniBtn';
      b.type = 'button';
      b.title = 'SA Phone: Codes, Gang, Gym, Missions';
      b.textContent = '📱 SA';
      ma.prepend(b);
    }

    // Driving Nitro button
    const nos = document.createElement('button');
    nos.id = 'nosBtn';
    nos.type = 'button';
    nos.innerHTML = '<span>NOS</span><div id="nosGauge"><div id="nosFill"></div></div>';
    document.body.appendChild(nos);

    // Gang Recruit/Recall quick chip
    const gbtn = document.createElement('button');
    gbtn.id = 'gangHudBtn';
    gbtn.type = 'button';
    gbtn.textContent = '🤝 GANG (0/3)';
    document.body.appendChild(gbtn);

    // Drift combo badge
    const cb = document.createElement('div');
    cb.id = 'v9Combo';
    document.body.appendChild(cb);

    // Real-time Performance Telemetry Pill (FPS | Draw Calls | Triangles)
    const pf = document.createElement('div');
    pf.id = 'v9Perf';
    pf.textContent = '-- FPS | -- DC | --K TRIS';
    pf.title = 'Tap to toggle FPS details';
    document.body.appendChild(pf);
    pf.addEventListener('click', (e) => {
      e.stopPropagation();
      pf.style.opacity = pf.style.opacity === '0.25' ? '1' : '0.25';
    });

    // Modal
    const modal = document.createElement('div');
    modal.id = 'v9Modal';
    modal.innerHTML = `
      <div class="v9Card">
        <div class="v9Hdr">
          <h3>DHOOL NAGAR v9 · SA PACK</h3>
          <button id="v9Close" class="v9Close" type="button">✕</button>
        </div>
        <div class="v9Tabs">
          <button class="v9Tab sel" data-t="codes" type="button">CODES</button>
          <button class="v9Tab" data-t="gang" type="button">GANG</button>
          <button class="v9Tab" data-t="gym" type="button">GYM/SHOP</button>
          <button class="v9Tab" data-t="missions" type="button">MISSIONS</button>
        </div>
        <div class="v9Body">
          <div id="v9-codes">
            <div class="v9CodeRow">
              <input id="v9CodeInput" placeholder="TYPE CODE (e.g. DHANPAISA)" maxlength="18" />
              <button id="v9CodeGo" class="v9Btn gold" style="text-align:center;flex:0 0 64px" type="button">OK</button>
            </div>
            <div class="v9Grid" id="v9CodeGrid"></div>
          </div>
          <div id="v9-gang" style="display:none">
            <p style="font-size:11px;color:#cbd5e1;margin-bottom:8px;line-height:1.4">
              <b>Grove Mohalla Squad:</b> Apne 3 green-bandana homies ko recruit karo — ye aapke saath ghoomenge aur enemy gundas &amp; chasing police par auto-fire karenge! Har kill par <b>+₹100 Turf Bonus</b> &amp; <b>+Respect</b> milega.
            </p>
            <div class="v9Grid">
              <button id="v9Recruit" class="v9Btn gold" type="button">🤝 Recruit / Call Squad<small>Max 3 armed homies</small></button>
              <button id="v9Dismiss" class="v9Btn" type="button">Dismiss Squad<small>Send homies home</small></button>
            </div>
            <div id="v9GangStat" style="margin-top:10px;font-size:11px;color:#4ade80;font-weight:800">Active Squad: 0 / 3</div>
            <div id="v9TurfStat" style="margin-top:6px;font-size:11px;color:#c084fc;font-weight:800">Gang Turfs Captured: 0 / 3 (Check Purple Zones on Radar)</div>
          </div>
          <div id="v9-gym" style="display:none">
            <div class="v9Grid" style="margin-bottom:8px">
              <button id="v9OutCJ" class="v9Btn gold" type="button">👕 CJ Classic<small>Muscle Tank &amp; Denim</small></button>
              <button id="v9OutStreet" class="v9Btn" type="button">🧥 Street 3D Rig<small>65-Bone GLTF PBR</small></button>
              <button id="v9OutRanger" class="v9Btn" type="button">🥷 Ranger 3D Rig<small>Hooded PBR Model</small></button>
              <button id="v9Shades" class="v9Btn" type="button">🕶 Toggle Shades<small>CJ Aviator Sunglasses</small></button>
            </div>
            <div class="v9Grid">
              <button id="v9GymWork" class="v9Btn gold" type="button">💪 Gym Stamina (₹150)<small>+20 Max Stamina &amp; +8% Respect</small></button>
              <button id="v9Armor" class="v9Btn" type="button">🛡 Bulletproof Vest (₹200)<small>Full 100% Armor</small></button>
              <button id="v9Ammo" class="v9Btn" type="button">🔫 Ammo Pack (₹150)<small>Pistol +48 · Shotgun +24 · AK +90</small></button>
              <button id="v9Heal" class="v9Btn" type="button">❤ Ambulance Heal (₹100)<small>Full 100% Health</small></button>
              <button id="v9Bribe" class="v9Btn" type="button">🚓 Chacha Bribe (₹250)<small>Clear All Wanted Stars</small></button>
              <button id="v9Smooth" class="v9Btn" type="button">⚡ Smooth 60 FPS<small>Max smoothness &amp; zero lag</small></button>
            </div>
          </div>
          <div id="v9-missions" style="display:none"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Build cheat chips
    const CHEATS = [
      { code: 'DHANPAISA',    label: '💰 Cash + Full Heal', sub: 'DHANPAISA · +₹10k & repair' },
      { code: 'SHANTIPOLICE', label: '🕊 Never Wanted',      sub: 'SHANTIPOLICE (toggle)', key: 'neverWanted' },
      { code: 'GOLIMORE',     label: '🔫 Max Ammo',          sub: 'GOLIMORE · +999 all guns' },
      { code: 'UADAN',        label: '🪂 Sky Parachute',     sub: 'UADAN · High sky-drop' },
      { code: 'RAFTAAR',      label: '⚡ Turbo Mode',        sub: 'RAFTAAR (toggle)', key: 'turbo' },
      { code: 'UCHAL',        label: '🦘 Super Jump',        sub: 'UCHAL (toggle)', key: 'superJump' },
      { code: 'SLOWMO',       label: '⏱ Bullet Time',       sub: 'SLOWMO (toggle)', key: 'slowMo' },
      { code: 'MAUSAM',       label: '🌧 Cycle Weather',     sub: 'MAUSAM · Clear/Fog/Rain' },
      { code: 'RAAT',         label: '🌙 Night / Day',       sub: 'RAAT · Toggle time' },
      { code: 'SPAWNGT',      label: '🏎 Spawn GT Sports',   sub: 'SPAWNGT' },
      { code: 'SPAWNBIKE',    label: '🏍 Spawn Bullet Bike', sub: 'SPAWNBIKE' },
      { code: 'SPAWNPLANE',   label: '✈ Spawn Airplane',     sub: 'SPAWNPLANE' },
      { code: 'TRAIN',        label: '🚆 Drive Express Train', sub: 'TRAIN · Hop into locomotive!' },
    ];
    const grid = document.getElementById('v9CodeGrid');
    CHEATS.forEach((ch) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'v9Btn';
      if (ch.key) b.dataset.ckey = ch.key;
      b.innerHTML = `${ch.label}<small>${ch.sub}</small>`;
      b.addEventListener('click', () => {
        runCheat(ch.code);
        syncCheatButtons();
      });
      grid.appendChild(b);
    });

    function syncCheatButtons() {
      grid.querySelectorAll('[data-ckey]').forEach((el) => {
        el.classList.toggle('on', !!window.__DN_CHEATS[el.dataset.ckey]);
      });
    }

    // Wire open/close & tabs
    const open = () => {
      modal.style.display = 'flex';
      syncCheatButtons();
      renderMissions();
      document.getElementById('v9GangStat').textContent = `Active Squad: ${homies.length} / 3`;
    };
    const close = () => { modal.style.display = 'none'; };
    document.getElementById('btnV9Phone')?.addEventListener('click', (e) => { e.stopPropagation(); open(); });
    document.getElementById('v9Close').addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

    modal.querySelectorAll('.v9Tab').forEach((t) => {
      t.addEventListener('click', () => {
        modal.querySelectorAll('.v9Tab').forEach((x) => x.classList.toggle('sel', x === t));
        ['codes', 'gang', 'gym', 'missions'].forEach((id) => {
          document.getElementById('v9-' + id).style.display = t.dataset.t === id ? 'block' : 'none';
        });
        if (t.dataset.t === 'missions') renderMissions();
      });
    });

    document.getElementById('v9CodeGo').addEventListener('click', () => {
      const inp = document.getElementById('v9CodeInput');
      runCheat(inp.value.trim().toUpperCase());
      inp.value = '';
      syncCheatButtons();
    });

    document.getElementById('v9Recruit').addEventListener('click', () => { recruitSquad(); close(); });
    document.getElementById('v9Dismiss').addEventListener('click', () => { dismissSquad(); });
    document.getElementById('gangHudBtn').addEventListener('click', (e) => { e.stopPropagation(); recruitSquad(); });

    // Quick 3D Outfit Switcher & Sunglasses Toggle inside SA Phone!
    document.getElementById('v9OutCJ')?.addEventListener('click', () => { const dn = window.__DN; if (dn && dn.applyOutfit) dn.applyOutfit('cj'); close(); });
    document.getElementById('v9OutStreet')?.addEventListener('click', () => { const dn = window.__DN; if (dn && dn.applyOutfit) dn.applyOutfit('peasant'); close(); });
    document.getElementById('v9OutRanger')?.addEventListener('click', () => { const dn = window.__DN; if (dn && dn.applyOutfit) dn.applyOutfit('ranger'); close(); });
    document.getElementById('v9Shades')?.addEventListener('click', () => {
      const dn = window.__DN; if (!dn || !dn.hero || !dn.hero.shadesObj) return;
      dn.hero.shadesObj.visible = !dn.hero.shadesObj.visible;
      dn.showMsg(`🕶 Shades ${dn.hero.shadesObj.visible ? 'ON' : 'OFF'}`, 1.4);
    });

    // Gym & Shop buttons
    document.getElementById('v9GymWork').addEventListener('click', () => {
      const dn = window.__DN; if (!dn) return;
      if (dn.S.money < 150) { dn.showMsg('Need ₹150 for Gym Workout!', 1.6); return; }
      dn.S.money -= 150;
      dn.S.maxStamina = Math.min(200, (dn.S.maxStamina || 100) + 20);
      dn.S.stamina = dn.S.maxStamina;
      dn.S.respect = Math.min(100, (dn.S.respect || 0) + 8);
      dn.Aud.mission(); dn.saveGame();
      dn.showMsg('💪 Max Stamina +20 & +8% Respect!', 2.2);
    });
    document.getElementById('v9Armor').addEventListener('click', () => {
      const dn = window.__DN; if (!dn) return;
      if (dn.S.money < 200) { dn.showMsg('Need ₹200 for Vest!', 1.6); return; }
      dn.S.money -= 200; dn.S.armor = dn.S.maxArmor; dn.Aud.pickup(); dn.saveGame();
      dn.showMsg('🛡 Bulletproof Vest Equipped!', 1.8);
    });
    document.getElementById('v9Ammo').addEventListener('click', () => {
      const dn = window.__DN; if (!dn) return;
      if (dn.S.money < 150) { dn.showMsg('Need ₹150 for Ammo!', 1.6); return; }
      dn.S.money -= 150;
      dn.S.ammo[1] += 48; dn.S.ammo[2] += 24; dn.S.ammo[3] += 90;
      dn.updateWeaponHUD(); dn.Aud.wrench(); dn.saveGame();
      dn.showMsg('🔫 Ammo Refilled!', 1.8);
    });
    document.getElementById('v9Heal').addEventListener('click', () => {
      const dn = window.__DN; if (!dn) return;
      if (dn.S.money < 100) { dn.showMsg('Need ₹100 for Heal!', 1.6); return; }
      dn.S.money -= 100; dn.S.hp = dn.S.maxHp; dn.Aud.repair(); dn.saveGame();
      dn.showMsg('❤ Full Health Restored!', 1.8);
    });
    document.getElementById('v9Bribe').addEventListener('click', () => {
      const dn = window.__DN; if (!dn) return;
      if (dn.S.wanted <= 0) { dn.showMsg('Police nahi peeche!', 1.4); return; }
      if (dn.S.money < 250) { dn.showMsg('Need ₹250 for Bribe!', 1.6); return; }
      dn.S.money -= 250; dn.S.wanted = 0; dn.S.wantedTimer = 0; dn.Aud.pickup(); dn.saveGame();
      dn.showMsg('🚓 Wanted Stars Cleared!', 1.8);
    });
    document.getElementById('v9Smooth').addEventListener('click', () => {
      const dn = window.__DN; if (!dn) return;
      dn.applyGraphics('low');
      dn.showMsg('⚡ Smooth Performance Mode Enabled!', 2.0);
      close();
    });

    // Nitro hold
    const holdOn = (e) => { e.preventDefault(); e.stopPropagation(); nosHeld = true; nos.classList.add('on'); };
    const holdOff = (e) => { e.preventDefault(); nosHeld = false; nos.classList.remove('on'); };
    nos.addEventListener('touchstart', holdOn, { passive: false });
    nos.addEventListener('touchend', holdOff, { passive: false });
    nos.addEventListener('touchcancel', holdOff, { passive: false });
    nos.addEventListener('mousedown', holdOn);
    nos.addEventListener('mouseup', holdOff);

    function renderMissions() {
      const dn = window.__DN; if (!dn) return;
      const box = document.getElementById('v9-missions');
      box.innerHTML = '';
      dn.MISSIONS.forEach((m, i) => {
        const div = document.createElement('div');
        div.className = 'v9Mission' + (dn.S.missionIdx === i ? ' cur' : '');
        div.innerHTML = `<div><b>${m.title}</b><span>Reward ₹${m.reward} · ${m.type.toUpperCase()}</span></div>`;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'v9Btn' + (dn.S.missionIdx === i ? ' gold' : '');
        b.style.cssText = 'flex:0 0 64px;text-align:center;padding:5px 6px';
        b.textContent = dn.S.missionIdx === i ? 'ACTIVE' : 'PLAY';
        b.addEventListener('click', () => {
          dn.setupMission(i);
          dn.saveGame();
          close();
          dn.showMsg(`Started: ${m.title}`, 2.4);
        });
        div.appendChild(b);
        box.appendChild(div);
      });
    }
  }

  function runCheat(code) {
    const dn = window.__DN; if (!dn) return;
    const S = dn.S, ch = window.__DN_CHEATS;
    if (code === 'DHANPAISA') {
      S.money += 10000; S.hp = S.maxHp; S.armor = S.maxArmor; S.stamina = S.maxStamina;
      if (S.drivingCar) S.drivingCar.hp = S.drivingCar.maxHp;
      dn.Aud.mission(); dn.saveGame();
      dn.showMsg('CHEAT: DHANPAISA! +₹10,000 + Full Heal', 2.4);
    } else if (code === 'SHANTIPOLICE') {
      ch.neverWanted = !ch.neverWanted;
      if (ch.neverWanted) { S.wanted = 0; S.wantedTimer = 0; }
      dn.showMsg(`CHEAT: Never Wanted ${ch.neverWanted ? 'ON' : 'OFF'}`, 2.0);
    } else if (code === 'GOLIMORE') {
      S.ammo[1] = 999; S.ammo[2] = 999; S.ammo[3] = 999;
      dn.updateWeaponHUD(); dn.Aud.wrench(); dn.saveGame();
      dn.showMsg('CHEAT: Max Ammo (999)!', 2.0);
    } else if (code === 'UADAN') {
      if (S.drivingCar) dn.exitVehicle(false);
      S.y = Math.max(S.y + 42, 46); S.vy = 2; S.parachuting = true;
      dn.Aud.jump(); dn.showMsg('CHEAT: Sky-Drop Parachute!', 2.2);
    } else if (code === 'RAFTAAR') {
      ch.turbo = !ch.turbo;
      dn.showMsg(`CHEAT: Turbo Mode ${ch.turbo ? 'ON' : 'OFF'}`, 2.0);
    } else if (code === 'UCHAL') {
      ch.superJump = !ch.superJump;
      dn.showMsg(`CHEAT: Super Jump ${ch.superJump ? 'ON' : 'OFF'}`, 2.0);
    } else if (code === 'SLOWMO') {
      ch.slowMo = !ch.slowMo;
      dn.showMsg(`CHEAT: Bullet Time ${ch.slowMo ? 'ON' : 'OFF'}`, 2.0);
    } else if (code === 'MAUSAM') {
      const order = ['clear', 'fog', 'rain', 'auto'];
      S.weatherMode = order[(order.indexOf(S.weatherMode) + 1) % order.length];
      dn.showMsg(`Weather: ${S.weatherMode.toUpperCase()}`, 1.8);
    } else if (code === 'RAAT' || code === 'DIN') {
      S.timeMode = S.timeMode === 'night' ? 'day' : 'night';
      dn.showMsg(`Time: ${S.timeMode.toUpperCase()}`, 1.8);
    } else if (code === 'SPAWNGT' || code === 'SPAWNBIKE' || code === 'SPAWNPLANE') {
      const tp = code === 'SPAWNGT' ? 'sports' : (code === 'SPAWNBIKE' ? 'bike' : 'plane');
      if (S.drivingCar) dn.exitVehicle(false);
      const car = dn.spawnVehicle(tp, S.x + Math.sin(S.face) * 5, S.z + Math.cos(S.face) * 5, S.face);
      dn.enterVehicle(car);
      dn.showMsg(`Spawned ${car.spec.name}!`, 1.8);
    } else if (code === 'TRAIN') {
      if (dn.enterTrain) dn.enterTrain();
    } else if (code === 'NOHANG') {
      dn.applyGraphics('low');
      dn.showMsg('Smooth LOW Graphics Enabled!', 2.0);
    } else if (code) {
      dn.showMsg(`Unknown code: ${code}`, 1.6);
    }
  }

  // Grove Mohalla Green-Bandana Homie Gang System!
  function recruitSquad() {
    const dn = window.__DN; if (!dn) return;
    const S = dn.S;
    if (homies.length >= 3) {
      // Recall squad right to player!
      homies.forEach((h, i) => {
        const a = (i / 3) * Math.PI * 2;
        h.x = S.x + Math.cos(a) * 2.4; h.z = S.z + Math.sin(a) * 2.4;
      });
      dn.showMsg('🤝 Squad rallied to your side!', 1.8);
      return;
    }
    while (homies.length < 3) {
      const a = (homies.length / 3) * Math.PI * 2;
      const hx = S.x + Math.cos(a) * 2.8;
      const hz = S.z + Math.sin(a) * 2.8;
      const mesh = dn.Ent.createPerson(dn.scene, {
        shirt: 0x16803c, pants: 0x1e293b, shades: true, showWeapons: true, jacket: 0x14532d, bandana: 0x22c55e
      });
      dn.Ent.setPersonWeapon(mesh, homies.length === 0 ? 'rifle' : 'pistol');
      mesh.g.position.set(hx, S.y, hz);
      homies.push({ mesh, x: hx, z: hz, y: S.y, a: S.face, fireCd: 0.6 + Math.random() * 0.6, phase: Math.random() * 6 });
    }
    S.respect = Math.min(100, (S.respect || 0) + 5);
    dn.Aud.pickup();
    dn.showMsg('🤝 Grove Mohalla Squad Recruited! (3/3)', 2.2);
    const gs = document.getElementById('v9GangStat');
    if (gs) gs.textContent = `Active Squad: ${homies.length} / 3`;
  }

  function dismissSquad() {
    const dn = window.__DN; if (!dn) return;
    while (homies.length > 0) {
      const h = homies.pop();
      dn.scene.remove(h.mesh.g);
    }
    dn.showMsg('Squad dismissed', 1.4);
    const gs = document.getElementById('v9GangStat');
    if (gs) gs.textContent = 'Active Squad: 0 / 3';
  }

  let perfFrames = 0, perfTimer = 0;
  let activeTurf = null;
  let turfEnemies = [];

  // Per-frame tick wired from game.js
  window.__DN_V9_TICK = function (dt, now) {
    const dn = window.__DN; if (!dn || !dn.isStarted()) return;
    const S = dn.S;

    // -1. GTA SA Gang Turf Wars (enter purple zone -> fight 3 Ballas rival gundas -> capture territory!)
    if (dn.W && dn.W.turfZones) {
      const zones = dn.W.turfZones;
      const capCount = zones.filter((z) => z.captured).length;
      const tsEl = document.getElementById('v9TurfStat');
      if (tsEl) tsEl.textContent = `Gang Turfs Captured: ${capCount} / ${zones.length}`;

      if (!activeTurf) {
        for (const z of zones) {
          if (z.captured) continue;
          if (Math.hypot(S.x - z.x, S.z - z.z) <= z.r * 0.82) {
            activeTurf = z;
            turfEnemies = [];
            for (let i = 0; i < 3; i++) {
              const ang = (i / 3) * Math.PI * 2;
              const ex = z.x + Math.cos(ang) * 9, ez = z.z + Math.sin(ang) * 9;
              const em = dn.Ent.createPerson(dn.scene, {
                shirt: 0x581c87, pants: 0x1e1b2e, shades: true, showWeapons: true, jacket: 0x4c1d95, bandana: 0xa855f7
              });
              dn.Ent.setPersonWeapon(em, i === 0 ? 'rifle' : 'pistol');
              const ey = dn.surfaceInfo(ex, ez, dn.W.ramps).y;
              em.g.position.set(ex, ey, ez);
              const npc = {
                mesh: em, role: 'gunda', x: ex, z: ez, y: ey, a: 0,
                hp: 105, maxHp: 105, speed: 3.1, dead: false, respawnT: 0,
                fireCd: 1.0 + i * 0.35, wanderT: 0, fleeT: 0, homeX: ex, homeZ: ez, isTurfEnemy: true
              };
              dn.npcs.push(npc);
              turfEnemies.push(npc);
            }
            dn.showMsg(`⚠ TURF WAR: ${z.name}! Wipe out 3 rivals!`, 2.6);
            break;
          }
        }
      } else {
        const alive = turfEnemies.filter((e) => !e.dead).length;
        if (alive === 0) {
          activeTurf.captured = true;
          S.money += 500;
          S.respect = Math.min(100, (S.respect || 0) + 12);
          dn.Aud.mission();
          dn.saveGame();
          if (window.__DN_GTAV && window.__DN_GTAV.onMissionPassed) {
            window.__DN_GTAV.onMissionPassed(`${activeTurf.name} CAPTURED`, 500);
          } else {
            dn.showMsg(`🏆 ${activeTurf.name} CAPTURED! +₹500`, 2.8);
          }
          // Remove defeated turf bodies cleanly after capture
          for (const e of turfEnemies) {
            const idx = dn.npcs.indexOf(e);
            if (idx >= 0) dn.npcs.splice(idx, 1);
            dn.scene.remove(e.mesh.g);
          }
          turfEnemies = [];
          activeTurf = null;
        }
      }
    }

    // 0. Real WebGL Performance Telemetry (every ~0.6s)
    perfFrames++; perfTimer += dt;
    if (perfTimer >= 0.6) {
      const fps = Math.round(perfFrames / perfTimer);
      perfFrames = 0; perfTimer = 0;
      const pf = document.getElementById('v9Perf');
      if (pf && dn.renderer && dn.renderer.info) {
        const info = dn.renderer.info.render;
        const kTris = (info.triangles / 1000).toFixed(1);
        pf.textContent = `${fps} FPS | ${info.calls} DC | ${kTris}K TRIS`;
        pf.style.color = fps >= 30 ? '#86efac' : (fps >= 20 ? '#fde047' : '#fca5a5');
      }
    }

    // 1. Show/hide NOS & Gang buttons (cached to prevent per-frame DOM thrash on vehicle exit!)
    const nosBtn = document.getElementById('nosBtn');
    const gangBtn = document.getElementById('gangHudBtn');
    const inCar = !!S.drivingCar;
    const nosDisp = inCar ? 'flex' : 'none';
    if (nosBtn && nosBtn._ld !== nosDisp) { nosBtn._ld = nosDisp; nosBtn.style.display = nosDisp; }
    if (gangBtn) {
      const gangDisp = !inCar ? 'block' : 'none';
      if (gangBtn._ld !== gangDisp) { gangBtn._ld = gangDisp; gangBtn.style.display = gangDisp; }
      const gTxt = `🤝 GANG (${homies.length}/3)`;
      if (gangBtn._lt !== gTxt) { gangBtn._lt = gTxt; gangBtn.textContent = gTxt; }
    }

    // 2. Nitro Boost & Drift Cash Combo while driving!
    const comboEl = document.getElementById('v9Combo');
    if (inCar) {
      const car = S.drivingCar;
      const isDrifting = dn.touchBtns && dn.touchBtns.drift && Math.abs(car.v) > 5.5;
      const turboOn = window.__DN_CHEATS.turbo;
      if ((nosHeld && nosCharge > 3) || (turboOn && dn.touchBtns && dn.touchBtns.gas)) {
        if (nosHeld) nosCharge = Math.max(0, nosCharge - 28 * dt);
        car.v += (turboOn ? 18 : 13) * dt;
        const maxBoost = car.spec.maxSpeed * (turboOn ? 1.55 : 1.32);
        if (car.v > maxBoost) car.v = maxBoost;
        if (Math.random() < 0.55) {
          const fx = Math.sin(car.a), fz = Math.cos(car.a);
          dn.FX.spawn(car.x - fx * 2.1, car.y + 0.35, car.z - fz * 2.1, -fx * 2.5, 0.25, -fz * 2.5, 'spark', 0.22, 0.65);
        }
      } else {
        nosCharge = Math.min(100, nosCharge + (isDrifting ? 18 : 7.5) * dt);
      }
      const nf = document.getElementById('nosFill');
      if (nf) nf.style.width = `${Math.round(nosCharge)}%`;

      if (isDrifting) {
        driftCombo += Math.abs(car.v) * dt * 2.4;
        if (comboEl) {
          comboEl.style.display = 'block';
          comboEl.textContent = `DRIFT ₹${Math.round(driftCombo * 0.7)}`;
        }
      } else if (driftCombo > 0) {
        if (driftCombo >= 28) {
          const reward = Math.min(250, Math.round(driftCombo * 0.7));
          S.money += reward;
          S.respect = Math.min(100, (S.respect || 0) + 2);
          dn.Aud.pickup();
          dn.showMsg(`🔥 DRIFT BONUS +₹${reward}!`, 1.8);
        }
        driftCombo = 0;
        if (comboEl) comboEl.style.display = 'none';
      }
    } else if (comboEl && comboEl.style.display !== 'none') {
      driftCombo = 0; comboEl.style.display = 'none';
    }

    // 3. Grove Mohalla Gang Homies AI (follow player + auto-shoot enemy gundas & police!)
    if (homies.length > 0) {
      homies.forEach((h, idx) => {
        if (inCar) {
          h.mesh.g.visible = false;
          h.x = S.x + (idx - 1) * 2.2; h.z = S.z - 2.0;
          return;
        }
        h.mesh.g.visible = true;
        const formAng = S.face + Math.PI + (idx - 1) * 0.75;
        const tx = S.x + Math.sin(formAng) * 3.1;
        const tz = S.z + Math.cos(formAng) * 3.1;
        const dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, dz);
        let spd = 0;
        if (d > 28) { h.x = tx; h.z = tz; }
        else if (d > 1.1) {
          spd = Math.min(8.5, 2.5 + d * 1.15);
          h.x += (dx / d) * spd * dt;
          h.z += (dz / d) * spd * dt;
          h.a = Math.atan2(dx, dz);
        }
        const sy = dn.surfaceInfo(h.x, h.z, dn.W.ramps).y;
        h.y = sy;
        h.mesh.g.position.set(h.x, h.y, h.z);
        h.mesh.g.rotation.y = h.a;
        dn.Ent.animatePerson(h.mesh, spd, dt, now, spd > 0.5, false, false, false, 0);

        // Auto-engage nearby enemy gundas or cops when wanted!
        h.fireCd -= dt;
        if (h.fireCd <= 0) {
          let tgt = null, bestD = 26;
          for (const npc of dn.npcs) {
            if (npc.dead) continue;
            const hostile = npc.role === 'gunda' || (npc.role === 'cop' && S.wanted > 0);
            if (!hostile) continue;
            const nd = Math.hypot(npc.x - h.x, npc.z - h.z);
            if (nd < bestD) { bestD = nd; tgt = npc; }
          }
          if (tgt) {
            h.a = Math.atan2(tgt.x - h.x, tgt.z - h.z);
            h.fireCd = 0.75 + Math.random() * 0.45;
            dn.FX.spawnTracer(h.x, h.y + 1.3, h.z, tgt.x, tgt.y + 1.2, tgt.z);
            dn.Aud.gun(idx === 0 ? 'rifle' : 'pistol');
            const wasAlive = !tgt.dead;
            dn.damageNPC(tgt, 28, false);
            if (wasAlive && tgt.dead) {
              S.money += 100;
              S.respect = Math.min(100, (S.respect || 0) + 3);
              dn.showMsg('🤝 Squad Kill! +₹100 Turf Bonus', 1.6);
            }
          }
        }
      });
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectUI);
  else injectUI();
})();
