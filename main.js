import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- Scene, Camera, Renderer ---
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070c12);
scene.fog = new THREE.FogExp2(0x070c12, 0.022);

const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.1,
  150
);
camera.position.set(0, 7.5, 16.5);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 3;
controls.maxDistance = 32;
controls.target.set(0, 0.5, 0);

// --- Lighting ---
const ambientLight = new THREE.AmbientLight(0x3a546e, 1.1);
scene.add(ambientLight);

const mainDirLight = new THREE.DirectionalLight(0xffeedd, 1.8);
mainDirLight.position.set(8, 18, 10);
mainDirLight.castShadow = true;
mainDirLight.shadow.mapSize.set(2048, 2048);
mainDirLight.shadow.camera.near = 1;
mainDirLight.shadow.camera.far = 45;
const d = 16;
mainDirLight.shadow.camera.left = -d;
mainDirLight.shadow.camera.right = d;
mainDirLight.shadow.camera.top = d;
mainDirLight.shadow.camera.bottom = -d;
scene.add(mainDirLight);

// Cool hydro-pit underglow
const waterGlow = new THREE.PointLight(0x00d4ff, 4.5, 24, 1.5);
waterGlow.position.set(0, -2.2, 0);
scene.add(waterGlow);

// Warm industrial work lights over the monochord deck
[-5.5, 0, 5.5].forEach((x) => {
  const lamp = new THREE.PointLight(0xffaa44, 2.2, 12, 1.6);
  lamp.position.set(x, 4.5, 2.5);
  scene.add(lamp);
});

// --- Materials ---
const concreteMat = new THREE.MeshStandardMaterial({
  color: 0x262d36,
  roughness: 0.9,
  metalness: 0.1
});
const darkSteelMat = new THREE.MeshStandardMaterial({
  color: 0x1c242e,
  roughness: 0.45,
  metalness: 0.8
});
const brassMat = new THREE.MeshStandardMaterial({
  color: 0xd4a243,
  roughness: 0.28,
  metalness: 0.88
});
const copperMat = new THREE.MeshStandardMaterial({
  color: 0xb85d38,
  roughness: 0.32,
  metalness: 0.85
});
const chromeMat = new THREE.MeshStandardMaterial({
  color: 0xcfd8e3,
  roughness: 0.18,
  metalness: 0.95
});

// --- 1. Hydroelectric Turbine Pit Environment ---
const pitGroup = new THREE.Group();
scene.add(pitGroup);

// Cylindrical concrete pit wall
const pitRadius = 15;
const pitWallGeo = new THREE.CylinderGeometry(pitRadius, pitRadius, 12, 48, 1, true);
const pitWallMat = new THREE.MeshStandardMaterial({
  color: 0x1e252d,
  roughness: 0.92,
  metalness: 0.08,
  side: THREE.BackSide
});
const pitWall = new THREE.Mesh(pitWallGeo, pitWallMat);
pitWall.position.y = 0.5;
pitGroup.add(pitWall);

// Pit floor
const pitFloor = new THREE.Mesh(
  new THREE.CircleGeometry(pitRadius, 48),
  concreteMat
);
pitFloor.rotation.x = -Math.PI / 2;
pitFloor.position.y = -5.2;
pitGroup.add(pitFloor);

// Vertical concrete ribs along the pit wall
for (let i = 0; i < 16; i++) {
  const angle = (i / 16) * Math.PI * 2;
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.6, 12, 0.8), concreteMat);
  rib.position.set(
    Math.cos(angle) * (pitRadius - 0.3),
    0.5,
    Math.sin(angle) * (pitRadius - 0.3)
  );
  rib.rotation.y = -angle;
  pitGroup.add(rib);
}

// --- 2. Flowing Water Surface & Intake Streams ---
const waterGeo = new THREE.PlaneGeometry(pitRadius * 1.98, pitRadius * 1.98, 64, 64);
waterGeo.rotateX(-Math.PI / 2);
const waterMat = new THREE.MeshStandardMaterial({
  color: 0x0a4f6e,
  emissive: 0x032233,
  roughness: 0.15,
  metalness: 0.35,
  transparent: true,
  opacity: 0.88
});
const waterMesh = new THREE.Mesh(waterGeo, waterMat);
waterMesh.position.y = -3.6;
pitGroup.add(waterMesh);

const waterBasePos = waterGeo.attributes.position.array.slice();

// Water intake chutes pouring into the pit
const intakeStreams = [];
[-6, 6].forEach((xPos) => {
  const chute = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 3.0), darkSteelMat);
  chute.position.set(xPos, -0.8, -12.8);
  pitGroup.add(chute);

  const streamGeo = new THREE.CylinderGeometry(0.65, 0.95, 3.4, 16, 8, true);
  const streamMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.65,
    roughness: 0.1
  });
  const stream = new THREE.Mesh(streamGeo, streamMat);
  stream.position.set(xPos, -2.3, -11.2);
  stream.rotation.x = 0.28;
  pitGroup.add(stream);
  intakeStreams.push(stream);
});

// --- 3. Large Rotating Turbines ---
const turbines = [];
const turbinePositions = [-5.5, 0, 5.5];

turbinePositions.forEach((xPos) => {
  const tGroup = new THREE.Group();
  tGroup.position.set(xPos, -3.4, -1.5);

  // Central hub
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 1.2, 24), darkSteelMat);
  tGroup.add(hub);

  // 12 curved turbine blades
  for (let b = 0; b < 12; b++) {
    const angle = (b / 12) * Math.PI * 2;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.55, 0.12),
      chromeMat
    );
    blade.position.set(Math.cos(angle) * 1.4, -0.1, Math.sin(angle) * 1.4);
    blade.rotation.y = -angle + 0.45;
    blade.rotation.x = 0.35;
    tGroup.add(blade);
  }

  // Outer governor ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.14, 12, 36), brassMat);
  ring.rotation.x = Math.PI / 2;
  tGroup.add(ring);

  // Vertical drive shaft rising to the mechanical platform
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 5.0, 16), chromeMat);
  shaft.position.y = 2.5;
  tGroup.add(shaft);

  // Foam ring on water surface
  const foam = new THREE.Mesh(
    new THREE.RingGeometry(1.9, 2.6, 32),
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide
    })
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = -0.15;
  tGroup.add(foam);

  pitGroup.add(tGroup);
  turbines.push(tGroup);
});

// --- 4. Mechanical Platforms & Catwalks ---
const platformGroup = new THREE.Group();
scene.add(platformGroup);

// Main elevated deck
const deckMesh = new THREE.Mesh(
  new THREE.BoxGeometry(17.5, 0.35, 5.4),
  darkSteelMat
);
deckMesh.position.set(0, 0.8, 0.8);
deckMesh.receiveShadow = true;
deckMesh.castShadow = true;
platformGroup.add(deckMesh);

// Support pillars
[-7.5, 0, 7.5].forEach((x) => {
  [-1.5, 3.0].forEach((z) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.2, 12), darkSteelMat);
    pillar.position.set(x, -2.3, z);
    platformGroup.add(pillar);
  });
});

// Safety railings along front and back of deck
const railMat = brassMat;
[-1.8, 3.4].forEach((z) => {
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.06, 0.06), railMat);
  topRail.position.set(0, 1.85, z);
  platformGroup.add(topRail);

  for (let x = -8.5; x <= 8.5; x += 2.125) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), darkSteelMat);
    post.position.set(x, 1.4, z);
    platformGroup.add(post);
  }
});

// --- 5. Flywheel-Coil Monochord Assemblies (3 Stations) ---
const stations = [];
const interactiveMeshes = [];
const stationConfigs = [
  { name: 'Station A: Bass Dynamo', x: -5.5, baseFreq: 110, color: 0x38bdf8 },
  { name: 'Station B: Tenor Dynamo', x: 0, baseFreq: 165, color: 0xf59e0b },
  { name: 'Station C: Treble Dynamo', x: 5.5, baseFreq: 220, color: 0x34d399 }
];

const STRING_LENGTH = 3.4;
const STRING_SEGMENTS = 64;

stationConfigs.forEach((cfg, idx) => {
  const stGroup = new THREE.Group();
  stGroup.position.set(cfg.x, 1.0, 0.8);

  // Soundboard / Monochord Bed
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.25, 4.2), darkSteelMat);
  bed.position.set(0, 0.15, 0.2);
  bed.castShadow = true;
  bed.receiveShadow = true;
  stGroup.add(bed);

  // Calibrated brass ratio rail
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, STRING_LENGTH), brassMat);
  rail.position.set(-0.35, 0.31, 0.2);
  stGroup.add(rail);

  // Position indicator ticks along the rail for key ratios
  [0.5, 2 / 3, 0.75, 0.8].forEach((r) => {
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.02, 0.03),
      new THREE.MeshBasicMaterial({ color: 0x5eb3f6 })
    );
    tick.position.set(-0.35, 0.36, 0.2 - STRING_LENGTH / 2 + STRING_LENGTH * r);
    stGroup.add(tick);
  });

  // Fixed Nut (back) and Anchor Bridge (front)
  const nutZ = 0.2 - STRING_LENGTH / 2;
  const anchorZ = 0.2 + STRING_LENGTH / 2;

  const nut = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.12), brassMat);
  nut.position.set(0.1, 0.36, nutZ);
  stGroup.add(nut);

  const anchor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.12), brassMat);
  anchor.position.set(0.1, 0.36, anchorZ);
  stGroup.add(anchor);

  // Flywheel mounted at the back, coupled to turbine shaft
  const flywheelGroup = new THREE.Group();
  flywheelGroup.position.set(0, 0.95, -2.15);

  const fwRim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.11, 14, 32), brassMat);
  flywheelGroup.add(fwRim);

  const fwHub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 16), chromeMat);
  fwHub.rotation.x = Math.PI / 2;
  flywheelGroup.add(fwHub);

  for (let s = 0; s < 6; s++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.65, 0.06), darkSteelMat);
    spoke.rotation.z = (s / 6) * Math.PI;
    flywheelGroup.add(spoke);
  }
  stGroup.add(flywheelGroup);

  const flywheelInfo = {
    stationIndex: idx,
    componentKey: 'flywheel',
    title: `${cfg.name} — Brass Flywheel`,
    description: 'Stores rotational inertia from the hydroelectric turbine shaft below, smoothing water turbulence and driving steady electromagnetic string excitation.'
  };
  fwRim.userData = flywheelInfo;
  fwHub.userData = flywheelInfo;
  interactiveMeshes.push(fwRim, fwHub);

  // Electromagnetic Pickup Coils
  const coilGroup = new THREE.Group();
  coilGroup.position.set(0.1, 0.36, nutZ + 0.65);
  const coilInfo = {
    stationIndex: idx,
    componentKey: 'coil',
    title: `${cfg.name} — Pickup Coils`,
    description: 'Copper-wound bobbins that couple the flywheel’s magnetic field to the string, sensing flux variations and sustaining harmonic oscillation.'
  };
  [-0.14, 0.14].forEach((cx) => {
    const bobbin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 16), copperMat.clone());
    bobbin.position.x = cx;
    bobbin.userData = coilInfo;
    interactiveMeshes.push(bobbin);
    coilGroup.add(bobbin);
  });
  const coilLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 12),
    new THREE.MeshBasicMaterial({ color: cfg.color })
  );
  coilLed.position.set(0, 0.16, 0);
  coilGroup.add(coilLed);
  stGroup.add(coilGroup);

  // Movable Bridge
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.26, 0.14), brassMat.clone());
  bridge.position.set(0.05, 0.38, nutZ + STRING_LENGTH * 0.5);
  bridge.castShadow = true;

  // Glowing position indicator needle on the bridge
  const indicator = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.08, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xf0b44b })
  );
  indicator.position.set(-0.38, 0.14, 0);
  bridge.add(indicator);
  bridge.userData = {
    stationIndex: idx,
    componentKey: 'bridge',
    title: `${cfg.name} — Movable Bridge`,
    description: 'Slides along the calibrated brass rail to divide the vibrating string into exact harmonic ratios (1:2, 2:3, 3:4, 4:5).'
  };
  interactiveMeshes.push(bridge);
  stGroup.add(bridge);

  // Vibrating String (Line geometry updated every frame)
  const stringPositions = new Float32Array((STRING_SEGMENTS + 1) * 3);
  const stringGeo = new THREE.BufferGeometry();
  stringGeo.setAttribute('position', new THREE.BufferAttribute(stringPositions, 3));
  const stringMat = new THREE.LineBasicMaterial({ color: cfg.color, linewidth: 2 });
  const stringLine = new THREE.Line(stringGeo, stringMat);
  stGroup.add(stringLine);

  // Invisible hit-box for easy string clicking
  const stringHitBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.3, STRING_LENGTH),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  stringHitBox.position.set(0.1, 0.48, 0.2);
  stringHitBox.userData = {
    stationIndex: idx,
    componentKey: 'string',
    title: `${cfg.name} — Vibrating String`,
    description: 'Oscillates in standing-wave harmonics between the fixed nut and movable bridge. Click to pluck or enable Flywheel Drive to sustain.'
  };
  interactiveMeshes.push(stringHitBox);
  stGroup.add(stringHitBox);

  // Glowing target indicator on the rail (fades as fog thickens)
  const targetMarkerMat = new THREE.MeshBasicMaterial({
    color: 0x56d364,
    transparent: true,
    opacity: 0.95
  });
  const targetMarker = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.06, 0.06),
    targetMarkerMat
  );
  targetMarker.position.set(-0.35, 0.39, nutZ + STRING_LENGTH * 0.5);
  stGroup.add(targetMarker);

  scene.add(stGroup);

  stations.push({
    index: idx,
    config: cfg,
    group: stGroup,
    flywheel: flywheelGroup,
    bridge,
    targetMarker,
    coilLed,
    stringGeo,
    nutZ,
    anchorZ,
    ratio: 0.5,
    vibrationAmp: 0,
    vibrationPhase: 0
  });
});

// --- 6. Web Audio API Synthesizer ---
let audioCtx = null;
let audioEnabled = true;

function pluckAudio(freq) {
  if (!audioEnabled) return;
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const now = audioCtx.currentTime;
  const masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0.001, now);
  masterGain.gain.exponentialRampToValueAtTime(0.28, now + 0.015);
  masterGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.2);

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(freq * 6, now);
  filter.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 1.5);

  filter.connect(masterGain);
  masterGain.connect(audioCtx.destination);

  // Fundamental + overtones for metallic coil-pickup timbre
  [1, 2, 3, 4].forEach((harmonic, i) => {
    const osc = audioCtx.createOscillator();
    osc.type = i % 2 === 0 ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(freq * harmonic, now);

    const hGain = audioCtx.createGain();
    hGain.gain.setValueAtTime(1 / (harmonic * 1.4), now);

    osc.connect(hGain);
    hGain.connect(filter);
    osc.start(now);
    osc.stop(now + 2.25);
  });
}

// --- 7. Interactive State & Ratio Challenges ---
let activeStationIdx = 0;
let flowSpeed = 1.0;
let flywheelDrive = false;
let backspinTorque = 0.4;
let torqueSpike = 0;
let nextSpikeTime = 8.0;
let currentFogCycle = 0;

const challenges = [
  {
    title: 'Station A — Octave Division (1 : 2)',
    desc: 'Set Station A (Bass) bridge to 1/2 (0.500). Press 1/2/3 or click any 3D assembly to switch.',
    targetRatio: 0.5,
    stationIndex: 0,
    tolerance: 0.015
  },
  {
    title: 'Station B — Perfect Fifth (2 : 3)',
    desc: 'Switch to Station B (Tenor) and set its bridge to 2/3 (0.667) while managing torque.',
    targetRatio: 2 / 3,
    stationIndex: 1,
    tolerance: 0.015
  },
  {
    title: 'Station C — Perfect Fourth (3 : 4)',
    desc: 'Switch to Station C (Treble) and position its bridge at 3/4 (0.750) to lock the chord.',
    targetRatio: 0.75,
    stationIndex: 2,
    tolerance: 0.015
  },
  {
    title: 'Station A — Major Third (4 : 5)',
    desc: 'Return to Station A and set its bridge to 4/5 (0.800) to complete harmonic synchronization.',
    targetRatio: 0.8,
    stationIndex: 0,
    tolerance: 0.015
  }
];
let currentChallengeIdx = 0;
let score = 0;
let levelComplete = false;

// UI Elements
const bridgeSlider = document.getElementById('bridge-slider');
const ratioReadout = document.getElementById('ratio-readout');
const waveReadout = document.getElementById('wave-readout');
const flowSlider = document.getElementById('flow-slider');
const audioToggle = document.getElementById('audio-toggle');
const driveToggle = document.getElementById('drive-toggle');
const torqueReadout = document.getElementById('torque-readout');
const torqueBarFill = document.getElementById('torque-bar-fill');
const stabilizeBtn = document.getElementById('stabilize-btn');
const torqueHint = document.getElementById('torque-hint');
const inspectorTitle = document.getElementById('inspector-title');
const inspectorDesc = document.getElementById('inspector-desc');
const pluckBtn = document.getElementById('pluck-btn');
const verifyBtn = document.getElementById('verify-btn');
const challengeStepEl = document.getElementById('challenge-step');
const scoreReadoutEl = document.getElementById('score-readout');
const challengeStatusEl = document.getElementById('challenge-status');
const challengeTitleEl = document.getElementById('challenge-title');
const challengeDescEl = document.getElementById('challenge-desc');

function updateReadout() {
  const st = stations[activeStationIdx];
  const r = st.ratio;
  const freq = st.config.baseFreq / r;
  const mult = 1 / r;
  ratioReadout.textContent = `Ratio: ${r.toFixed(3)} | ${freq.toFixed(1)} Hz`;
  waveReadout.textContent = `Active Length: ${(r * 100).toFixed(1)}% | Vibration Speed: ${mult.toFixed(2)}× Fundamental`;
  st.bridge.position.z = st.nutZ + STRING_LENGTH * r;

  const ch = challenges[currentChallengeIdx];
  if (ch && Math.abs(r - ch.targetRatio) <= ch.tolerance) {
    challengeStatusEl.textContent = 'IN RANGE';
    challengeStatusEl.classList.add('locked');
  } else if (challengeStatusEl.textContent === 'IN RANGE') {
    challengeStatusEl.textContent = 'ALIGNING';
    challengeStatusEl.classList.remove('locked');
  }
}

function updateChallengeUI() {
  const ch = challenges[currentChallengeIdx];
  challengeStepEl.textContent = `TARGET ${currentChallengeIdx + 1} OF ${challenges.length}`;
  challengeTitleEl.textContent = ch.title;
  challengeDescEl.textContent = ch.desc;
  challengeStatusEl.textContent = 'ALIGNING';
  challengeStatusEl.classList.remove('locked');
}

function triggerPluck(idx = activeStationIdx) {
  const st = stations[idx];
  st.vibrationAmp = 0.14;
  const freq = st.config.baseFreq / st.ratio;
  pluckAudio(freq);
}

// Event Listeners
document.querySelectorAll('.station-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.station-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeStationIdx = parseInt(btn.dataset.station, 10);
    bridgeSlider.value = stations[activeStationIdx].ratio;
    updateReadout();
  });
});

bridgeSlider.addEventListener('input', (e) => {
  stations[activeStationIdx].ratio = parseFloat(e.target.value);
  updateReadout();
});

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const r = parseFloat(btn.dataset.ratio);
    stations[activeStationIdx].ratio = r;
    bridgeSlider.value = r;
    updateReadout();
    triggerPluck();
  });
});

pluckBtn.addEventListener('click', () => triggerPluck());

verifyBtn.addEventListener('click', () => {
  if (levelComplete) {
    levelComplete = false;
    score = 0;
    currentChallengeIdx = 0;
    scoreReadoutEl.textContent = 'SCORE: 0';
    verifyBtn.textContent = 'LOCK RATIO';
    updateChallengeUI();
    return;
  }

  const ch = challenges[currentChallengeIdx];
  const st = stations[activeStationIdx];
  const diff = Math.abs(st.ratio - ch.targetRatio);
  if (diff <= ch.tolerance) {
    const accuracy = Math.max(0, Math.round((1 - diff / ch.tolerance) * 100));
    const fogBonus = currentFogCycle < 0.65 ? 50 : 0;
    const pts = 100 + accuracy + fogBonus;
    score += pts;
    scoreReadoutEl.textContent = `SCORE: ${score}`;
    challengeStatusEl.textContent = fogBonus > 0 ? `LOCKED (${accuracy}% +${fogBonus} BONUS)` : `LOCKED (${accuracy}%)`;
    challengeStatusEl.classList.add('locked');
    triggerPluck();

    setTimeout(() => {
      if (currentChallengeIdx + 1 >= challenges.length) {
        levelComplete = true;
        challengeStepEl.textContent = 'STARTER LEVEL COMPLETE';
        challengeTitleEl.textContent = `Final Score: ${score} pts`;
        challengeDescEl.textContent = 'All 4 harmonic string divisions synchronized! Click RESTART LEVEL to play again.';
        verifyBtn.textContent = 'RESTART LEVEL';
      } else {
        currentChallengeIdx += 1;
        updateChallengeUI();
      }
    }, 1200);
  } else {
    challengeStatusEl.textContent = 'OFF-RATIO';
    setTimeout(() => {
      challengeStatusEl.textContent = 'ALIGNING';
    }, 900);
  }
});

flowSlider.addEventListener('input', (e) => {
  flowSpeed = parseFloat(e.target.value);
});

audioToggle.addEventListener('click', () => {
  audioEnabled = !audioEnabled;
  audioToggle.textContent = audioEnabled ? 'Audio: ON (Click to Mute)' : 'Audio: OFF (Muted)';
});

driveToggle.addEventListener('click', () => {
  flywheelDrive = !flywheelDrive;
  driveToggle.textContent = flywheelDrive ? 'Flywheel Drive: ON' : 'Flywheel Drive: OFF';
  driveToggle.classList.toggle('active', flywheelDrive);
});

stabilizeBtn.addEventListener('click', () => {
  torqueSpike = 0;
  stabilizeBtn.classList.remove('active');
  torqueHint.textContent = 'Instrument stabilized. Bridge positioning ready.';
  torqueHint.style.color = '#56d364';
  setTimeout(() => {
    torqueHint.textContent = 'Excessive torque (>75%) resists bridge movement. Stabilize spikes before positioning.';
    torqueHint.style.color = '#8ba3bc';
  }, 1500);
});
// Nudge buttons & Keyboard Arrow controls
function setActiveRatio(newRatio) {
  if (torqueSpike > 0.2) {
    torqueHint.textContent = 'TORQUE SPIKE! Click STABILIZE INSTRUMENT first.';
    torqueHint.style.color = '#ef4444';
    return;
  }
  const current = stations[activeStationIdx].ratio;
  const resistance = backspinTorque > 0.75 ? 0.45 : 1.0;
  const adjusted = current + (newRatio - current) * resistance;
  const clamped = Math.min(0.95, Math.max(0.2, adjusted));
  stations[activeStationIdx].ratio = clamped;
  bridgeSlider.value = clamped;
  updateReadout();
}

document.getElementById('nudge-left').addEventListener('click', () => {
  setActiveRatio(stations[activeStationIdx].ratio - 0.01);
});

document.getElementById('nudge-right').addEventListener('click', () => {
  setActiveRatio(stations[activeStationIdx].ratio + 0.01);
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') {
    setActiveRatio(stations[activeStationIdx].ratio - 0.01);
  } else if (e.key === 'ArrowRight') {
    setActiveRatio(stations[activeStationIdx].ratio + 0.01);
  } else if (e.key === '1' || e.key === '2' || e.key === '3') {
    activeStationIdx = parseInt(e.key, 10) - 1;
    document.querySelectorAll('.station-tab').forEach((b, i) => {
      b.classList.toggle('active', i === activeStationIdx);
    });
    bridgeSlider.value = stations[activeStationIdx].ratio;
    updateReadout();
  }
});

// --- 3D Raycasting for Component Highlight, Dragging & Inspection ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.38);
const dragIntersect = new THREE.Vector3();
let hoveredMesh = null;
let draggingBridge = false;

function setHighlight(mesh, active) {
  if (!mesh || !mesh.material || !mesh.material.emissive) return;
  mesh.material.emissive.setHex(active ? 0x38bdf8 : 0x000000);
  mesh.material.emissiveIntensity = active ? 0.55 : 0;
}

renderer.domElement.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  if (draggingBridge) {
    if (raycaster.ray.intersectPlane(dragPlane, dragIntersect)) {
      const st = stations[activeStationIdx];
      const localZ = dragIntersect.z - st.group.position.z;
      const newRatio = (localZ - st.nutZ) / STRING_LENGTH;
      setActiveRatio(newRatio);
    }
    return;
  }

  const hits = raycaster.intersectObjects(interactiveMeshes, false);
  const hitMesh = hits.length > 0 ? hits[0].object : null;

  if (hoveredMesh !== hitMesh) {
    setHighlight(hoveredMesh, false);
    hoveredMesh = hitMesh;
    setHighlight(hoveredMesh, true);
    renderer.domElement.style.cursor = hoveredMesh ? 'pointer' : 'default';
  }
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(interactiveMeshes, false);
  if (hits.length > 0) {
    const info = hits[0].object.userData;
    if (info && info.title) {
      inspectorTitle.textContent = info.title;
      inspectorDesc.textContent = info.description;

      // Switch active station tab to match clicked assembly
      activeStationIdx = info.stationIndex;
      document.querySelectorAll('.station-tab').forEach((b, i) => {
        b.classList.toggle('active', i === activeStationIdx);
      });
      bridgeSlider.value = stations[activeStationIdx].ratio;
      updateReadout();

      if (info.componentKey === 'bridge') {
        draggingBridge = true;
        controls.enabled = false;
        renderer.domElement.style.cursor = 'grabbing';
      } else if (info.componentKey === 'string' || info.componentKey === 'flywheel') {
        triggerPluck(activeStationIdx);
      }
    }
  }
});

window.addEventListener('pointerup', () => {
  if (draggingBridge) {
    draggingBridge = false;
    controls.enabled = true;
    renderer.domElement.style.cursor = hoveredMesh ? 'pointer' : 'default';
  }
});

// Camera Presets
const camPresets = {
  overview: { pos: [0, 7.5, 16.5], target: [0, 0.5, 0] },
  deck: { pos: [0, 3.8, 7.5], target: [0, 1.3, 0.8] },
  closeup: { pos: [-3.2, 2.5, 3.6], target: [-5.5, 1.35, 0.2] }
};

document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.cam-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const p = camPresets[btn.dataset.cam];
    camera.position.set(...p.pos);
    controls.target.set(...p.target);
  });
});

// Initialize UI
updateReadout();
updateChallengeUI();

// --- 8. Animation Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // Rotate turbines & flywheels proportional to hydro flow
  turbines.forEach((t, i) => {
    t.rotation.y += dt * 1.4 * flowSpeed * (i % 2 === 0 ? 1 : -1);
  });

  // Animate water surface waves
  const posAttr = waterGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const bx = waterBasePos[i * 3];
    const bz = waterBasePos[i * 3 + 2];
    const wave =
      Math.sin(bx * 0.7 + elapsed * 2.5 * flowSpeed) * 0.12 +
      Math.cos(bz * 0.8 - elapsed * 2.1 * flowSpeed) * 0.1;
    posAttr.setY(i, wave);
  }
  posAttr.needsUpdate = true;
  waterGeo.computeVertexNormals();

  // Drifting fog that gradually covers the turbine pit
  const fogCycle = (Math.sin(elapsed * 0.12 - Math.PI / 2) + 1) * 0.5; // 0 -> 1 -> 0
  currentFogCycle = fogCycle;
  const fogDensity = 0.022 + fogCycle * 0.055;
  scene.fog.density = fogDensity;

  // Fade target indicators as fog approaches
  const targetVisibility = Math.max(0.1, 1 - fogCycle * 0.88);
  const activeCh = challenges[currentChallengeIdx];
  stations.forEach((st, idx) => {
    const isTargetStation = activeCh && activeCh.stationIndex === idx && !levelComplete;
    st.targetMarker.visible = isTargetStation;
    if (isTargetStation) {
      st.targetMarker.position.z = st.nutZ + STRING_LENGTH * activeCh.targetRatio;
      st.targetMarker.material.opacity = targetVisibility;
    }
  });

  // Periodic backspin torque spikes
  if (elapsed >= nextSpikeTime) {
    torqueSpike = 0.55;
    nextSpikeTime = elapsed + 11 + Math.random() * 6;
    stabilizeBtn.classList.add('active');
    torqueHint.textContent = 'TORQUE SPIKE! Stabilize the instrument before moving the bridge.';
    torqueHint.style.color = '#f59e0b';
  }
  if (torqueSpike > 0) {
    torqueSpike = Math.max(0, torqueSpike - dt * 0.04);
  }

  // Update backspin torque from flywheel rotation
  const baseTorque = Math.min(1, Math.max(0.05, (flowSpeed - 0.2) / 1.8));
  backspinTorque = Math.min(1, Math.max(0, baseTorque + torqueSpike + Math.sin(elapsed * 4.5 * flowSpeed) * 0.04));
  const torquePct = Math.round(backspinTorque * 100);
  torqueReadout.textContent = backspinTorque > 0.75 ? `${torquePct}% (EXCESSIVE)` : `${torquePct}%`;
  torqueReadout.style.color = backspinTorque > 0.75 ? '#ef4444' : '#5eb3f6';
  torqueBarFill.style.width = `${torquePct}%`;
  torqueBarFill.classList.toggle('excessive', backspinTorque > 0.75);

  // Excessive backspin torque causes slight bridge drift
  if (backspinTorque > 0.75 && !draggingBridge) {
    const st = stations[activeStationIdx];
    st.ratio = Math.max(0.2, st.ratio - dt * 0.018 * (backspinTorque - 0.75));
    bridgeSlider.value = st.ratio;
    updateReadout();
  }

  // Update flywheels & vibrating strings
  stations.forEach((st, idx) => {
    st.flywheel.rotation.z -= dt * 2.8 * flowSpeed;

    if (flywheelDrive) {
      const targetAmp = 0.055 * flowSpeed;
      st.vibrationAmp = Math.max(st.vibrationAmp, targetAmp);
      st.vibrationPhase += dt * (45 + idx * 12);
      st.coilLed.scale.setScalar(1 + st.vibrationAmp * 4);
    } else if (st.vibrationAmp > 0.0005) {
      st.vibrationAmp *= Math.pow(0.25, dt);
      st.vibrationPhase += dt * (45 + idx * 12);
      st.coilLed.scale.setScalar(1 + st.vibrationAmp * 4);
    } else {
      st.vibrationAmp = 0;
      st.coilLed.scale.setScalar(1);
    }

    const pos = st.stringGeo.attributes.position.array;
    const bridgeZ = st.nutZ + STRING_LENGTH * st.ratio;

    for (let s = 0; s <= STRING_SEGMENTS; s++) {
      const t = s / STRING_SEGMENTS;
      const z = st.nutZ + t * STRING_LENGTH;
      let yOffset = 0;

      // Only the active segment (between nut and movable bridge) vibrates
      if (z <= bridgeZ && st.vibrationAmp > 0) {
        const localT = (z - st.nutZ) / (bridgeZ - st.nutZ);
        const speedMult = 1 / st.ratio;
        const phase = st.vibrationPhase * speedMult;
        const standingWave =
          Math.sin(localT * Math.PI) * Math.sin(phase) +
          0.35 * Math.sin(localT * Math.PI * 2) * Math.sin(phase * 2);
        yOffset = standingWave * st.vibrationAmp;
      }

      pos[s * 3] = 0.1;
      pos[s * 3 + 1] = 0.48 + yOffset;
      pos[s * 3 + 2] = z;
    }
    st.stringGeo.attributes.position.needsUpdate = true;
  });

  controls.update();
  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
