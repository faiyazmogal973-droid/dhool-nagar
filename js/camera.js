'use strict';
(function (global) {
  const T = THREE;

  // True shortest-angle wrap strictly in [-PI, PI] (avoids JS negative % remainder bug!)
  function wrapAngle(a) {
    return Math.atan2(Math.sin(a), Math.cos(a));
  }

  // Exact ray-segment vs Axis-Aligned Bounding Box slab intersection.
  // Returns t in [0, 1] for first hit along P0 -> P1, or 1.0 if unobstructed.
  function segmentVsAABB(x0, y0, z0, x1, y1, z1, b, pad = 0.35) {
    const minX = b.minX - pad, maxX = b.maxX + pad;
    const minY = -1.0,         maxY = (b.topY ?? 10) + pad;
    const minZ = b.minZ - pad, maxZ = b.maxZ + pad;

    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    let tmin = 0.0, tmax = 1.0;

    if (Math.abs(dx) < 1e-6) {
      if (x0 < minX || x0 > maxX) return 1.0;
    } else {
      const inv = 1 / dx;
      let t1 = (minX - x0) * inv, t2 = (maxX - x0) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) return 1.0;
    }

    if (Math.abs(dy) < 1e-6) {
      if (y0 < minY || y0 > maxY) return 1.0;
    } else {
      const inv = 1 / dy;
      let t1 = (minY - y0) * inv, t2 = (maxY - y0) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) return 1.0;
    }

    if (Math.abs(dz) < 1e-6) {
      if (z0 < minZ || z0 > maxZ) return 1.0;
    } else {
      const inv = 1 / dz;
      let t1 = (minZ - z0) * inv, t2 = (maxZ - z0) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) return 1.0;
    }

    return tmin >= 0 && tmin <= 1 ? tmin : 1.0;
  }

  // Exact ray-segment vs Oriented Bounding Box (other vehicles) in XZ + Y.
  function segmentVsOBB(x0, y0, z0, x1, y1, z1, car, pad = 0.32) {
    const cos = Math.cos(car.a), sin = Math.sin(car.a);
    // Transform world segment into car local frame
    const rx0 = x0 - car.x, rz0 = z0 - car.z;
    const rx1 = x1 - car.x, rz1 = z1 - car.z;
    const lx0 = rx0 * cos - rz0 * sin;
    const lz0 = rx0 * sin + rz0 * cos;
    const lx1 = rx1 * cos - rz1 * sin;
    const lz1 = rx1 * sin + rz1 * cos;

    const hw = car.spec.halfW + pad;
    const hl = car.spec.halfL + pad;
    const maxY = car.y + car.spec.roofY + pad;
    const minY = car.y - 0.2;

    const dx = lx1 - lx0, dy = y1 - y0, dz = lz1 - lz0;
    let tmin = 0.0, tmax = 1.0;

    if (Math.abs(dx) < 1e-6) { if (lx0 < -hw || lx0 > hw) return 1.0; }
    else {
      const inv = 1 / dx;
      let t1 = (-hw - lx0) * inv, t2 = (hw - lx0) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) return 1.0;
    }

    if (Math.abs(dy) < 1e-6) { if (y0 < minY || y0 > maxY) return 1.0; }
    else {
      const inv = 1 / dy;
      let t1 = (minY - y0) * inv, t2 = (maxY - y0) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) return 1.0;
    }

    if (Math.abs(dz) < 1e-6) { if (lz0 < -hl || lz0 > hl) return 1.0; }
    else {
      const inv = 1 / dz;
      let t1 = (-hl - lz0) * inv, t2 = (hl - lz0) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) return 1.0;
    }

    return tmin >= 0 && tmin <= 1 ? tmin : 1.0;
  }

  // Dedicated GTA San Andreas Style Third-Person Camera Controller
  // Coordinate convention across Dhool Nagar:
  //   - Vehicle & Player root forward = local +Z, rotated around world +Y by yaw angle (a).
  //   - Forward vector in world XZ = (sin(a), 0, cos(a)).
  //   - Camera orbit angle `yaw` points FROM target TO camera:
  //       camOffsetXZ = (sin(yaw), cos(yaw)) * horizDist
  //     Therefore "strictly behind vehicle facing a" is yaw = wrapAngle(a + Math.PI)!
  const CHASE_PRESETS = [
    { name: 'Normal Chase', back: 7.8, height: 3.05, pitch: 0.21, lookAhead: 2.8, lookY: 1.42, baseFov: 54 },
    { name: 'Far Chase',    back: 9.2, height: 3.85, pitch: 0.25, lookAhead: 3.6, lookY: 1.52, baseFov: 57 },
    { name: 'Close Action', back: 6.8, height: 2.55, pitch: 0.16, lookAhead: 2.2, lookY: 1.32, baseFov: 56 },
    { name: 'Hood / Cockpit', back: -0.45, height: 1.48, pitch: 0.04, lookAhead: 18.0, lookY: 1.35, baseFov: 64, hood: true },
    { name: 'CJ Face / Front', back: 6.2, height: 2.1, pitch: 0.12, lookAhead: 1.0, lookY: 1.38, baseFov: 52, front: true }
  ];

  function createCameraController(camera) {
    const state = {
      yaw: 0,
      pitch: 0.24,
      mode: 0,              // 0=Normal, 1=Far, 2=Close, 3=Hood/Cockpit, 4=Front
      aiming: false,        // GTA V over-the-shoulder aiming zoom!
      sensitivity: 1.0,
      manualLookT: 0,
      // Saved on-foot orientation so exiting a vehicle restores the walking camera cleanly
      walkYaw: 0,
      walkPitch: 0.24,
      inVehicle: false,
      transitionT: 1.0,     // 0 -> 1 smooth blend when entering/exiting vehicle
      // Current smoothed world position & lookAt target
      pos: new T.Vector3(0, 6, 22),
      look: new T.Vector3(0, 1.6, 17),
      desiredPos: new T.Vector3(),
      desiredLook: new T.Vector3(),
      fov: 62,
      shakeAmt: 0,
      shakeX: 0,
      shakeY: 0,
      // Reusable temporaries (zero per-frame GC allocation)
      _worldFwd: new T.Vector3(),
      _rootPos: new T.Vector3()
    };

    // Frame-rate independent exponential smoothing factor
    function damp(speed, dt) {
      return 1 - Math.exp(-Math.max(0.01, speed) * dt);
    }

    function onOrbitInput(dx, dy, isTouch) {
      const s = (isTouch ? 0.0062 : 0.0056) * state.sensitivity;
      state.yaw = wrapAngle(state.yaw - dx * s);
      const minPitch = state.inVehicle ? -0.05 : -0.18;
      const maxPitch = state.inVehicle ? 0.72 : 0.78;
      state.pitch = Math.max(minPitch, Math.min(maxPitch, state.pitch + dy * s * 0.78));
      if (state.inVehicle) state.manualLookT = 1.65;
      else state.manualLookT = 1.4;
    }

    function onEnterVehicle(car) {
      if (!state.inVehicle) {
        state.walkYaw = state.yaw;
        state.walkPitch = state.pitch;
      }
      state.inVehicle = true;
      state.manualLookT = 0;
      state.transitionT = 0;
      // Align behind the vehicle's actual world-space forward direction
      state.yaw = wrapAngle(car.a + Math.PI);
      state.pitch = CHASE_PRESETS[state.mode].pitch;
    }

    function onExitVehicle(playerFace) {
      state.inVehicle = false;
      state.manualLookT = 0;
      state.transitionT = 0;
      const safeFace = Number.isFinite(playerFace) ? playerFace : 0;
      state.yaw = wrapAngle(safeFace + Math.PI);
      state.pitch = 0.24;
      state.shakeAmt = 0;
    }

    function addShake(amount) {
      state.shakeAmt = Math.min(0.45, state.shakeAmt + amount);
    }

    function snapToTarget(x, y, z, yawAngle, pitchAngle = 0.24) {
      state.yaw = wrapAngle(yawAngle);
      state.pitch = pitchAngle;
      const d = state.inVehicle ? CHASE_PRESETS[state.mode].back : 5.4;
      const h = state.inVehicle ? CHASE_PRESETS[state.mode].height : 1.9;
      state.pos.set(
        x + Math.sin(state.yaw) * Math.cos(state.pitch) * d,
        Math.max(y + 1.0, y + h),
        z + Math.cos(state.yaw) * Math.cos(state.pitch) * d
      );
      state.look.set(x, y + 1.5, z);
      camera.position.copy(state.pos);
      camera.lookAt(state.look);
    }

    function resolveCollision(px, py, pz, cx, cy, cz, world, vehicles, ignoreCar, minDist = 1.6) {
      let bestT = 1.0;

      // Buildings / static box colliders (fast broadphase skip!)
      if (world && world.boxColliders) {
        const minSegX = Math.min(px, cx) - 1.0, maxSegX = Math.max(px, cx) + 1.0;
        const minSegZ = Math.min(pz, cz) - 1.0, maxSegZ = Math.max(pz, cz) + 1.0;
        for (let i = 0; i < world.boxColliders.length; i++) {
          const b = world.boxColliders[i];
          if (b.maxX < minSegX || b.minX > maxSegX || b.maxZ < minSegZ || b.minZ > maxSegZ) continue;
          const t = segmentVsAABB(px, py, pz, cx, cy, cz, b, 0.36);
          if (t < bestT) bestT = t;
        }
      }

      // Other vehicles (prevent clipping inside traffic/parked cars!)
      if (vehicles) {
        for (let i = 0; i < vehicles.length; i++) {
          const other = vehicles[i];
          if (other === ignoreCar || other.destroyed) continue;
          // Broadphase sphere check first (covers tall/long buses & trucks cleanly)
          const mx = (px + cx) * 0.5, mz = (pz + cz) * 0.5;
          const bRad = Math.max(12, ((other.spec && other.spec.halfL) || 2.5) * 2 + 8);
          if (Math.hypot(other.x - mx, other.z - mz) > bRad) continue;
          const t = segmentVsOBB(px, py, pz, cx, cy, cz, other, 0.28);
          if (t < bestT) bestT = t;
        }
      }

      if (bestT < 1.0) {
        const dx = cx - px, dy = cy - py, dz = cz - pz;
        const fullLen = Math.hypot(dx, dy, dz) || 1;
        // Pull slightly in front of the wall hit, but keep above minDist so cam never snaps into car center!
        const safeDist = Math.max(minDist, fullLen * bestT - 0.35);
        const s = Math.min(1.0, safeDist / fullLen);
        return [px + dx * s, py + dy * s, pz + dz * s, true];
      }
      return [cx, cy, cz, false];
    }

    // Main post-physics update — call strictly AFTER vehicle & player transforms are finalized!
    function update(dt, player, car, world, vehicles, surfaceInfoFn, now) {
      if (state.transitionT < 1.0) {
        state.transitionT = Math.min(1.0, state.transitionT + dt * 2.8);
      }

      if (state.inVehicle && car) {
        const preset = CHASE_PRESETS[state.mode] || CHASE_PRESETS[0];
        // Read vehicle ROOT world-space transform directly (never player mesh or wheels!)
        car.mesh.root.updateMatrixWorld(false);
        state._rootPos.setFromMatrixPosition(car.mesh.root.matrixWorld);
        state._worldFwd.set(0, 0, 1).applyQuaternion(car.mesh.root.quaternion);
        const rootHeading = Math.atan2(state._worldFwd.x, state._worldFwd.z);

        const rx = state._rootPos.x;
        const ry = state._rootPos.y;
        const rz = state._rootPos.z;
        const speed = car.v || 0;
        const absSpeed = Math.abs(speed);
        const isReversing = speed < -0.9;

        // Auto-align strictly behind vehicle heading when not manually orbiting
        if (state.manualLookT > 0) {
          state.manualLookT = Math.max(0, state.manualLookT - dt);
        } else {
          const targetYaw = wrapAngle(rootHeading + Math.PI);
          const yawDiff = wrapAngle(targetYaw - state.yaw);
          // Smooth responsive alignment: faster at speed, steady while stopped/reversing
          const followRate = isReversing ? 4.2 : (3.2 + Math.min(4.8, absSpeed * 0.22));
          state.yaw = wrapAngle(state.yaw + yawDiff * damp(followRate, dt));
          const targetPitch = isReversing ? Math.min(0.42, preset.pitch + 0.08) : preset.pitch;
          state.pitch += (targetPitch - state.pitch) * damp(3.5, dt);
        }

        // Pull back & lift dynamically for vehicle dimensions (compact bike vs tall bus/truck vs AIRPLANE!)
        const isPlane = !!(car.spec && car.spec.isPlane);
        const carLen = (car.spec && car.spec.halfL) ? car.spec.halfL : 2.24;
        const carRoof = (car.spec && car.spec.roofY) ? car.spec.roofY : 1.56;

        // GTA V Hood / First-Person Cockpit Driving Camera!
        if (preset.hood && !isPlane) {
          const hoodOffZ = (car.spec && car.spec.hoodZMin) ? car.spec.hoodZMin - 0.18 : 0.45;
          const camH = ry + Math.max(1.22, carRoof - 0.18);
          const hx = rx + Math.sin(rootHeading) * hoodOffZ;
          const hz = rz + Math.cos(rootHeading) * hoodOffZ;
          state.pos.set(hx, camH, hz);
          state.look.set(rx + Math.sin(rootHeading) * 24, camH - 0.18, rz + Math.cos(rootHeading) * 24);
          const targetFov = preset.baseFov + Math.min(12, absSpeed * 0.4);
          if (Math.abs(state.fov - targetFov) > 0.05) {
            state.fov += (targetFov - state.fov) * damp(6.0, dt);
            camera.fov = state.fov;
            camera.updateProjectionMatrix();
          }
          // Subtle road rumble at high speeds
          const rumble = absSpeed > 18 ? Math.sin(now * 58) * 0.012 * Math.min(1, (absSpeed - 18) / 14) : 0;
          camera.position.set(state.pos.x, state.pos.y + rumble, state.pos.z);
          camera.lookAt(state.look);
          return;
        }

        const lenExtra = isPlane ? 6.2 : Math.max(-1.6, Math.min(4.8, (carLen - 2.24) * 1.65));
        const roofExtra = isPlane ? 2.4 : Math.max(-0.35, Math.min(2.25, (carRoof - 1.56) * 0.92));

        const backDist = preset.back + lenExtra + Math.min(isPlane ? 3.8 : 1.4, absSpeed * 0.045) + (isReversing ? 0.75 : 0);
        const heightOffset = preset.height + roofExtra + (isReversing ? 0.5 : 0);

        // Anchor pivot cleanly above vehicle center-of-mass
        const pivotX = rx;
        const pivotY = ry + Math.max(preset.lookY, carRoof * 0.86);
        const pivotZ = rz;

        // Desired world position strictly behind `state.yaw`
        const cosP = Math.cos(state.pitch);
        const rawCx = pivotX + Math.sin(state.yaw) * cosP * backDist;
        const rawCz = pivotZ + Math.cos(state.yaw) * cosP * backDist;
        let rawCy = ry + heightOffset + Math.sin(state.pitch - preset.pitch) * backDist * 0.65;

        // Keep camera cleanly above road/ramps
        const groundAtCam = surfaceInfoFn ? surfaceInfoFn(rawCx, rawCz, world.ramps).y : 0;
        rawCy = Math.max(groundAtCam + 1.05, ry + 1.25, rawCy);

        // Collision check against buildings & other vehicles (never clips or snaps inside hood!)
        const minSafe = car.spec.halfL + 0.95;
        const [cx, cy, cz, hitWall] = resolveCollision(
          pivotX, pivotY, pivotZ, rawCx, rawCy, rawCz, world, vehicles, car, minSafe
        );

        // Lift camera slightly when pressed close to a wall so car roof doesn't block view
        const finalCy = hitWall ? Math.max(cy, ry + 2.2) : cy;
        state.desiredPos.set(cx, finalCy, cz);

        // Stable look-at target: slightly ahead when driving forward, centered when reversing
        const lookDist = isReversing ? -0.8 : preset.lookAhead + Math.min(2.0, absSpeed * 0.05);
        state.desiredLook.set(
          rx + Math.sin(rootHeading) * lookDist,
          pivotY,
          rz + Math.cos(rootHeading) * lookDist
        );

        // Smooth interpolation (snappier on position so high-speed driving never lags ahead/behind!)
        const posBlend = state.transitionT < 1 ? damp(7.5, dt) : damp(11.5, dt);
        const lookBlend = state.transitionT < 1 ? damp(8.5, dt) : damp(13.0, dt);
        state.pos.lerp(state.desiredPos, posBlend);
        state.look.lerp(state.desiredLook, lookBlend);

        // Clamp final interpolated camera outside walls in case vehicle moved fast sideways
        const [safeX, safeY, safeZ] = resolveCollision(
          pivotX, pivotY, pivotZ, state.pos.x, state.pos.y, state.pos.z, world, vehicles, car, minSafe
        );
        state.pos.set(safeX, Math.max(groundAtCam + 0.9, safeY), safeZ);

        // Hard safety tether: prevent drifting ahead or excessively far behind vehicle root
        const dxRoot = state.pos.x - pivotX;
        const dzRoot = state.pos.z - pivotZ;
        const horizRoot = Math.hypot(dxRoot, dzRoot);
        const maxTether = backDist + 1.8;
        if (horizRoot > maxTether) {
          const s = maxTether / horizRoot;
          state.pos.x = pivotX + dxRoot * s;
          state.pos.z = pivotZ + dzRoot * s;
        }

        // Dynamic speed FOV (natural cinema lens, no fisheye distortion)
        const targetFov = preset.baseFov + Math.min(11, absSpeed * 0.34);
        if (Math.abs(state.fov - targetFov) > 0.05) {
          state.fov += (targetFov - state.fov) * damp(5.5, dt);
          camera.fov = state.fov;
          camera.updateProjectionMatrix();
        }
      } else {
        // GTA V Over-the-Shoulder Combat Aiming Zoom + Heroic Third-Person Follow Cam!
        const frontMode = state.mode === 4;
        const aimOn = !!state.aiming && !frontMode;
        if (state.manualLookT > 0) state.manualLookT = Math.max(0, state.manualLookT - dt);
        else if (!frontMode && !aimOn && player.speed > 1.2) {
          const targetYaw = wrapAngle(player.face + Math.PI);
          const yawDiff = wrapAngle(targetYaw - state.yaw);
          if (Math.abs(yawDiff) < 1.9) {
            state.yaw = wrapAngle(state.yaw + yawDiff * damp(1.45, dt));
          }
        }
        const walkDist = aimOn ? 2.38 : (frontMode ? 2.65 : 4.25);
        const shoulderRight = aimOn ? 0.62 : 0.0;
        const rgtX = Math.cos(state.yaw) * shoulderRight;
        const rgtZ = -Math.sin(state.yaw) * shoulderRight;
        const pivotX = player.x + rgtX;
        const pivotY = player.y + (aimOn ? 1.54 : (frontMode ? 1.48 : 1.42));
        const pivotZ = player.z + rgtZ;
        const viewYaw = frontMode ? wrapAngle(player.face) : state.yaw;
        const viewPitch = frontMode ? 0.06 : state.pitch;

        const rawCx = pivotX + Math.sin(viewYaw) * Math.cos(viewPitch) * walkDist;
        const rawCz = pivotZ + Math.cos(viewYaw) * Math.cos(viewPitch) * walkDist;
        const groundAtCam = surfaceInfoFn ? surfaceInfoFn(rawCx, rawCz, world.ramps).y : 0;
        const rawCy = Math.max(groundAtCam + 0.72, pivotY + Math.sin(viewPitch) * walkDist + (aimOn ? 0.08 : (frontMode ? 0.08 : 0.24)));

        const [cx, cy, cz] = resolveCollision(
          pivotX, pivotY, pivotZ, rawCx, rawCy, rawCz, world, vehicles, null, 1.05
        );

        state.desiredPos.set(cx, cy, cz);
        if (aimOn) {
          const lookDist = 14.0;
          state.desiredLook.set(
            pivotX - Math.sin(viewYaw) * Math.cos(viewPitch) * lookDist,
            pivotY - Math.sin(viewPitch) * lookDist,
            pivotZ - Math.cos(viewYaw) * Math.cos(viewPitch) * lookDist
          );
        } else {
          state.desiredLook.set(pivotX, pivotY, pivotZ);
        }

        const blend = state.transitionT < 1 ? damp(7.5, dt) : damp(aimOn ? 18.0 : 15.0, dt);
        state.pos.lerp(state.desiredPos, blend);
        state.look.lerp(state.desiredLook, damp(18.0, dt));

        const targetWalkFov = aimOn ? 41 : 56;
        if (Math.abs(state.fov - targetWalkFov) > 0.05) {
          state.fov += (targetWalkFov - state.fov) * damp(9.0, dt);
          camera.fov = state.fov;
          camera.updateProjectionMatrix();
        }
      }

      // Subtle crash/explosion camera shake + high-speed micro road-rumble!
      let speedRumble = 0;
      if (state.inVehicle && car && Math.abs(car.v) > 20) {
        speedRumble = Math.sin(now * 52.0) * 0.015 * Math.min(1, (Math.abs(car.v) - 20) / 14);
      }
      if (state.shakeAmt > 0.001) {
        state.shakeX = Math.sin(now * 62.0) * state.shakeAmt;
        state.shakeY = Math.cos(now * 53.0) * state.shakeAmt * 0.7 + speedRumble;
        state.shakeAmt = Math.max(0, state.shakeAmt - dt * 1.6);
      } else {
        state.shakeX = 0;
        state.shakeY = speedRumble;
      }

      if (!Number.isFinite(state.pos.x) || !Number.isFinite(state.pos.y) || !Number.isFinite(state.pos.z)) {
        snapToTarget(player.x || 0, player.y || 0, player.z || 0, player.face || 0, 0.24);
      }

      camera.position.set(
        state.pos.x + state.shakeX,
        state.pos.y + state.shakeY,
        state.pos.z
      );
      camera.lookAt(state.look);
    }

    return {
      state,
      CHASE_PRESETS,
      wrapAngle,
      segmentVsAABB,
      segmentVsOBB,
      onOrbitInput,
      onEnterVehicle,
      onExitVehicle,
      addShake,
      snapToTarget,
      setAiming(on) {
        state.aiming = !!on;
      },
      cycleMode() {
        state.mode = (state.mode + 1) % CHASE_PRESETS.length;
        return CHASE_PRESETS[state.mode].name;
      },
      setSensitivity(v) {
        state.sensitivity = Math.max(0.4, Math.min(2.2, Number(v) || 1.0));
      },
      update
    };
  }

  global.GaonCamera = {
    createCameraController,
    wrapAngle,
    segmentVsAABB,
    segmentVsOBB,
    CHASE_PRESETS
  };
})(window);