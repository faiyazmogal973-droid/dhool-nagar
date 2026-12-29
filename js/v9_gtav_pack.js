'use strict';
// Dhool Nagar v9.6 — GTA V Signature Experience Pack
// (Over-the-Shoulder AIM, Radial Weapon Wheel, FOCUS Slow-Mo Driving Ability,
//  WASTED / MISSION PASSED Cinematic Banners, High-Speed Near-Miss Bonus)
(function () {
  window.__DN_GTAV = {
    timeScale: 1.0,
    focusActive: false,
    focusCharge: 100,
    wheelOpen: false,
    aimOn: false,
    onWasted: null,
    onMissionPassed: null,
    addFocus: null
  };

  const CSS = `
    #gtavBanner {
      position: fixed; left: 0; right: 0; top: 38%;
      transform: translateY(-50%) scale(0.92);
      background: linear-gradient(90deg, rgba(0,0,0,0), rgba(0,0,0,0.82) 18%, rgba(0,0,0,0.82) 82%, rgba(0,0,0,0));
      padding: 18px 24px; text-align: center;
      pointer-events: none; z-index: 40;
      opacity: 0; transition: opacity 0.28s ease, transform 0.35s ease;
    }
    #gtavBanner.show { opacity: 1; transform: translateY(-50%) scale(1); }
    #gtavBannerTitle {
      font: 900 clamp(44px, 11vw, 76px)/0.95 Impact, 'Arial Black', sans-serif;
      letter-spacing: 5px; text-transform: uppercase;
      text-shadow: 0 4px 18px rgba(0,0,0,0.9), -2px -2px 0 #000, 2px 2px 0 #000;
    }
    #gtavBannerSub {
      font: 800 15px/1.3 system-ui, sans-serif; color: #f8fafc;
      letter-spacing: 2px; margin-top: 6px; text-transform: uppercase;
      text-shadow: 0 2px 8px #000;
    }
    #gtavFlash {
      position: fixed; inset: 0; pointer-events: none; z-index: 38;
      opacity: 0; transition: opacity 0.35s ease;
    }

    /* GTA V Focus Special Ability Yellow Tint */
    #gtavFocusTint {
      position: fixed; inset: 0; pointer-events: none; z-index: 8;
      background: radial-gradient(circle, rgba(250,204,21,0.04) 40%, rgba(234,179,8,0.28) 100%);
      box-shadow: inset 0 0 80px rgba(250,204,21,0.35);
      opacity: 0; transition: opacity 0.22s ease;
    }
    #gtavFocusTint.on { opacity: 1; }

    /* Focus Bar inside top-right stats */
    #gtavFocusBarWrap {
      width: 116px; height: 5px; background: rgba(0,0,0,0.78);
      border: 1px solid #000; margin: 2px 0 3px auto; overflow: hidden;
    }
    #gtavFocusFill {
      height: 100%; width: 100%;
      background: linear-gradient(90deg, #eab308, #fef08a);
      transition: width 0.08s linear;
    }

    /* Floating FOCUS & AIM buttons */
    #gtavFocusBtn {
      display: none; position: fixed;
      right: calc(184px + env(safe-area-inset-right));
      bottom: calc(154px + env(safe-area-inset-bottom));
      padding: 7px 12px; border-radius: 99px;
      background: rgba(20, 20, 14, 0.84);
      border: 2px solid #facc15; color: #fef08a;
      font: 900 11px/1 system-ui, sans-serif; letter-spacing: 0.7px;
      z-index: 15; cursor: pointer;
      box-shadow: 0 4px 14px rgba(0,0,0,0.55);
    }
    #gtavFocusBtn.on {
      background: #facc15; color: #121004;
      box-shadow: 0 0 18px rgba(250,204,21,0.85);
    }

    #aimBtn {
      display: none; position: fixed;
      right: calc(108px + env(safe-area-inset-right));
      bottom: calc(176px + env(safe-area-inset-bottom));
      width: 58px; height: 58px; border-radius: 50%;
      background: rgba(14,18,24,0.72); border: 2px solid rgba(255,255,255,0.68);
      color: #fff; font: 900 11px/1 system-ui, sans-serif;
      align-items: center; justify-content: center; flex-direction: column;
      z-index: 13; cursor: pointer;
      box-shadow: 0 4px 14px rgba(0,0,0,0.5);
    }
    #aimBtn.on {
      background: rgba(239,68,68,0.86); border-color: #fef08a;
      box-shadow: 0 0 16px rgba(239,68,68,0.65);
    }

    /* GTA V Radial Weapon Wheel */
    #gtavWheel {
      position: fixed; inset: 0; display: none;
      align-items: center; justify-content: center;
      background: rgba(6, 10, 16, 0.72);
      z-index: 35;
    }
    #gtavWheel.open { display: flex; }
    .wwRing {
      position: relative; width: 256px; height: 256px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(16,20,28,0.28) 32%, rgba(10,14,22,0.86) 33%, rgba(10,14,22,0.92) 100%);
      border: 2.5px solid rgba(255,255,255,0.42);
      box-shadow: 0 18px 48px rgba(0,0,0,0.85);
    }
    .wwCenter {
      position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%);
      text-align: center; pointer-events: none;
    }
    .wwCenter b { display: block; font: 900 14px Impact, sans-serif; color: #facc15; letter-spacing: 1px; }
    .wwCenter span { font: 700 10px system-ui, sans-serif; color: #cbd5e1; }
    .wwSlot {
      position: absolute; width: 82px; height: 82px;
      margin: -41px; border-radius: 50%;
      background: rgba(255,255,255,0.08);
      border: 2px solid rgba(255,255,255,0.26);
      color: #fff; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 2px;
      cursor: pointer; transition: transform 0.12s, background 0.12s;
    }
    .wwSlot:hover, .wwSlot.sel {
      background: rgba(250,204,21,0.26); border-color: #facc15;
      transform: scale(1.08);
    }
    .wwSlot svg { width: 32px; height: 26px; fill: #fff; }
    .wwSlot span { font: 800 10px system-ui, sans-serif; color: #fde047; }
    .wwSlot small { font: 700 9.5px system-ui, sans-serif; color: #e2e8f0; }

    /* Near-miss pill */
    #gtavToast {
      position: fixed; left: 50%; top: calc(74px + env(safe-area-inset-top));
      transform: translateX(-50%);
      background: rgba(10,14,20,0.82); color: #4ade80;
      border: 1.5px solid #4ade80; border-radius: 99px;
      padding: 4px 12px; font: 900 12px Impact, sans-serif; letter-spacing: 0.8px;
      opacity: 0; pointer-events: none; z-index: 17;
      transition: opacity 0.2s ease;
    }
    #gtavToast.show { opacity: 1; }
  `;

  let bannerTimer = 0;
  let toastTimer = 0;
  let lastNearMissCar = -1;
  let nearMissCd = 0;

  function showBanner(title, sub, color = '#ef4444', flashCss = 'rgba(180,20,20,0.28)', dur = 2.8) {
    const b = document.getElementById('gtavBanner');
    const t = document.getElementById('gtavBannerTitle');
    const s = document.getElementById('gtavBannerSub');
    const f = document.getElementById('gtavFlash');
    if (!b || !t || !s) return;
    t.textContent = title;
    t.style.color = color;
    s.textContent = sub;
    b.classList.add('show');
    if (f) {
      f.style.background = flashCss;
      f.style.opacity = '1';
      setTimeout(() => { f.style.opacity = '0'; }, 420);
    }
    bannerTimer = dur;
  }

  function showToast(txt, col = '#4ade80', dur = 1.4) {
    const el = document.getElementById('gtavToast');
    if (!el) return;
    el.textContent = txt;
    el.style.color = col;
    el.style.borderColor = col;
    el.classList.add('show');
    toastTimer = dur;
  }

  function updateTimeScale() {
    const g = window.__DN_GTAV;
    if (g.wheelOpen) g.timeScale = 0.16;
    else if (g.focusActive) g.timeScale = 0.52;
    else g.timeScale = 1.0;
    const ft = document.getElementById('gtavFocusTint');
    if (ft) ft.classList.toggle('on', g.focusActive);
    const fb = document.getElementById('gtavFocusBtn');
    if (fb) fb.classList.toggle('on', g.focusActive);
  }

  function toggleFocus() {
    const g = window.__DN_GTAV;
    if (!g.focusActive && g.focusCharge < 12) return;
    g.focusActive = !g.focusActive;
    updateTimeScale();
    if (window.__DN && window.__DN.Aud) window.__DN.Aud.pickup();
  }

  function toggleAim(forceVal = null) {
    const dn = window.__DN; if (!dn || dn.S.drivingCar) return;
    const g = window.__DN_GTAV;
    g.aimOn = forceVal !== null ? !!forceVal : !g.aimOn;
    if (dn.CamCtrl && dn.CamCtrl.setAiming) dn.CamCtrl.setAiming(g.aimOn);
    const btn = document.getElementById('aimBtn');
    if (btn) btn.classList.toggle('on', g.aimOn);
    const cross = document.getElementById('cross');
    if (cross) cross.style.display = g.aimOn ? 'block' : 'none';
  }

  function setWheelOpen(open) {
    const dn = window.__DN; if (!dn || !dn.isStarted()) return;
    const g = window.__DN_GTAV;
    g.wheelOpen = !!open;
    const w = document.getElementById('gtavWheel');
    if (w) {
      w.classList.toggle('open', g.wheelOpen);
      if (g.wheelOpen) renderWheelSlots();
    }
    updateTimeScale();
  }

  function renderWheelSlots() {
    const dn = window.__DN; if (!dn || !dn.WEAPONS) return;
    const ring = document.getElementById('wwRing');
    if (!ring) return;
    ring.querySelectorAll('.wwSlot').forEach((n) => n.remove());
    const count = dn.WEAPONS.length;
    const rad = 92;
    dn.WEAPONS.forEach((wp, i) => {
      const ang = -Math.PI / 2 + (i / count) * Math.PI * 2;
      const cx = 128 + Math.cos(ang) * rad;
      const cy = 128 + Math.sin(ang) * rad;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wwSlot' + (dn.S.weaponIdx === i ? ' sel' : '');
      btn.style.left = cx.toFixed(1) + 'px';
      btn.style.top = cy.toFixed(1) + 'px';
      const ammoTxt = wp.inf ? '∞' : (dn.S.ammo[i] || 0);
      btn.innerHTML = `<svg viewBox="0 0 36 28">${wp.svg}</svg><span>${wp.name}</span><small>${ammoTxt}</small>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        dn.S.weaponIdx = i;
        dn.updateWeaponHUD();
        setWheelOpen(false);
        showToast(`EQUIPPED: ${wp.name}`, '#facc15', 1.1);
      });
      ring.appendChild(btn);
    });
  }

  function injectUI() {
    const st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    // Banner & Flash
    const flash = document.createElement('div');
    flash.id = 'gtavFlash';
    document.body.appendChild(flash);

    const banner = document.createElement('div');
    banner.id = 'gtavBanner';
    banner.innerHTML = `<div id="gtavBannerTitle">WASTED</div><div id="gtavBannerSub">CITY HOSPITAL</div>`;
    document.body.appendChild(banner);

    const tint = document.createElement('div');
    tint.id = 'gtavFocusTint';
    document.body.appendChild(tint);

    const toast = document.createElement('div');
    toast.id = 'gtavToast';
    document.body.appendChild(toast);

    // Add Focus bar inside #statsCol right below stamina
    const statsCol = document.getElementById('statsCol');
    if (statsCol) {
      const fw = document.createElement('div');
      fw.id = 'gtavFocusBarWrap';
      fw.innerHTML = `<div id="gtavFocusFill"></div>`;
      const money = document.getElementById('money');
      if (money) statsCol.insertBefore(fw, money);
      else statsCol.appendChild(fw);
    }

    // FOCUS Button
    const fBtn = document.createElement('button');
    fBtn.id = 'gtavFocusBtn';
    fBtn.type = 'button';
    fBtn.textContent = '⚡ FOCUS';
    fBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); toggleFocus(); });
    document.body.appendChild(fBtn);

    // Over-the-Shoulder AIM Toggle Button
    const aBtn = document.createElement('button');
    aBtn.id = 'aimBtn';
    aBtn.type = 'button';
    aBtn.innerHTML = `<span style="font-size:16px">◎</span><span>AIM</span>`;
    aBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); toggleAim(); });
    document.body.appendChild(aBtn);

    // Radial Weapon Wheel
    const wheel = document.createElement('div');
    wheel.id = 'gtavWheel';
    wheel.innerHTML = `<div class="wwRing" id="wwRing"><div class="wwCenter"><b>WEAPONS</b><span>TAP TO SELECT</span></div></div>`;
    wheel.addEventListener('click', () => setWheelOpen(false));
    document.body.appendChild(wheel);

    // Tap weapon HUD box -> opens Radial Weapon Wheel!
    const wBox = document.getElementById('weapon');
    if (wBox) {
      wBox.addEventListener('click', (e) => {
        e.stopPropagation();
        if (window.__DN && window.__DN.isStarted()) setWheelOpen(!window.__DN_GTAV.wheelOpen);
      }, true);
    }

    // PC Keyboard shortcuts: V = Weapon Wheel, X / Tab = Focus Slow-Mo, Right-Click = Aim!
    window.addEventListener('keydown', (e) => {
      if (!window.__DN || !window.__DN.isStarted()) return;
      if (e.code === 'KeyV') { e.preventDefault(); setWheelOpen(!window.__DN_GTAV.wheelOpen); }
      else if (e.code === 'KeyX' || e.code === 'Tab') { e.preventDefault(); toggleFocus(); }
    });
    window.addEventListener('mousedown', (e) => {
      if (e.button === 2 && window.__DN && window.__DN.isStarted() && !window.__DN.S.drivingCar) toggleAim(true);
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) toggleAim(false);
    });
    window.addEventListener('contextmenu', (e) => e.preventDefault());

    // Register banner & Focus hooks
    window.__DN_GTAV.onWasted = (penalty = 50) => {
      toggleAim(false);
      showBanner('WASTED', `CITY HOSPITAL · -₹${penalty}`, '#ef4444', 'rgba(200,20,20,0.36)', 3.0);
    };
    window.__DN_GTAV.onMissionPassed = (title, reward) => {
      showBanner('MISSION PASSED', `${title} · +₹${reward}`, '#facc15', 'rgba(250,204,21,0.22)', 3.2);
    };
    window.__DN_GTAV.addFocus = (amt) => {
      window.__DN_GTAV.focusCharge = Math.max(0, Math.min(100, window.__DN_GTAV.focusCharge + amt));
    };
  }

  window.__DN_GTAV_TICK = function (rawDt, now) {
    const dn = window.__DN; if (!dn || !dn.isStarted()) return;
    const S = dn.S, g = window.__DN_GTAV;

    if (bannerTimer > 0) {
      bannerTimer -= rawDt;
      if (bannerTimer <= 0) {
        const b = document.getElementById('gtavBanner');
        if (b) b.classList.remove('show');
      }
    }
    if (toastTimer > 0) {
      toastTimer -= rawDt;
      if (toastTimer <= 0) {
        const el = document.getElementById('gtavToast');
        if (el) el.classList.remove('show');
      }
    }

    // Show/hide AIM & FOCUS controls cleanly (cached to prevent per-frame DOM thrash!)
    const fBtn = document.getElementById('gtavFocusBtn');
    const aBtn = document.getElementById('aimBtn');
    if (fBtn && fBtn._ld !== 'block') { fBtn._ld = 'block'; fBtn.style.display = 'block'; }
    if (aBtn) {
      const aDisp = !S.drivingCar && !S.drivingTrain ? 'flex' : 'none';
      if (aBtn._ld !== aDisp) { aBtn._ld = aDisp; aBtn.style.display = aDisp; }
    }
    if (S.drivingCar && g.aimOn) toggleAim(false);

    // Focus Special Ability drain & recharge
    if (g.focusActive) {
      g.focusCharge = Math.max(0, g.focusCharge - 22 * rawDt);
      if (g.focusCharge <= 0.1) { g.focusActive = false; updateTimeScale(); }
    } else {
      const speedBonus = (S.drivingCar && Math.abs(S.drivingCar.v) > 16) ? 6.5 : 3.2;
      g.focusCharge = Math.min(100, g.focusCharge + speedBonus * rawDt);
    }
    const ff = document.getElementById('gtavFocusFill');
    if (ff) ff.style.width = `${Math.round(g.focusCharge)}%`;

    // High-Speed Near-Miss Bonus! (whipping close past AI vehicles at >65 km/h!)
    if (nearMissCd > 0) nearMissCd -= rawDt;
    if (S.drivingCar && !S.drivingCar.spec.isPlane && Math.abs(S.drivingCar.v) > 18 && nearMissCd <= 0) {
      const car = S.drivingCar;
      for (const other of dn.vehicles) {
        if (other === car || other.destroyed || other.id === lastNearMissCar) continue;
        const d = Math.hypot(other.x - car.x, other.z - car.z);
        const minSafe = car.spec.halfW + other.spec.halfW + 1.85;
        if (d > minSafe * 0.6 && d < minSafe + 1.3) {
          lastNearMissCar = other.id;
          nearMissCd = 2.0;
          S.money += 25;
          g.focusCharge = Math.min(100, g.focusCharge + 14);
          dn.Aud.pickup();
          showToast('⚡ NEAR MISS +₹25', '#38bdf8', 1.3);
          break;
        }
      }
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectUI);
  else injectUI();
})();
