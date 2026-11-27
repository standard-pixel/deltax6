import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.querySelector('#scene');
const shell = document.querySelector('.scene-shell');
const loading = document.querySelector('#stageLoading');
const errorPanel = document.querySelector('#stageError');
const hint = document.querySelector('#dragHint');
const experience = document.querySelector('#experience');
const pauseButton = document.querySelector('#pauseScene');
const soundToggle = document.querySelector('#soundToggle');
const fireSound = document.querySelector('#fireSound');
const introSound = document.querySelector('#introSound');
const gearSound = document.querySelector('#gearSound');
const muzzleFlash = document.querySelector('#muzzleFlash');
const presetButtons = [...document.querySelectorAll('[data-preset]')];
const actionButtons = [...document.querySelectorAll('[data-action]')];
const resetButton = document.querySelector('#resetView');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x28252d, 0.032);

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
camera.position.set(-0.25, 2.0, 6.25);
const defaultCamera = camera.position.clone();
const defaultTarget = new THREE.Vector3(-0.25, 1.62, 0);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  showError('This browser could not start WebGL. Try Chrome or Edge with hardware acceleration enabled.');
  throw error;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

scene.add(new THREE.HemisphereLight(0xded9df, 0x322b36, 1.15));
const keyLight = new THREE.DirectionalLight(0xfff2dc, 2.9);
keyLight.position.set(-3.8, 6.5, 4.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 14;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);
const violetRim = new THREE.DirectionalLight(0x9b4dff, 2.2);
violetRim.position.set(3.5, 4.2, -3.8);
scene.add(violetRim);
const softFill = new THREE.DirectionalLight(0xd9e5f2, 1.1);
softFill.position.set(2, 1.6, 4.6);
scene.add(softFill);
const underlightRed = new THREE.PointLight(0xff3158, 4.2, 3.4, 2);
underlightRed.position.set(-1.05, 0.28, 0.25);
scene.add(underlightRed);
const underlightCyan = new THREE.PointLight(0x24caff, 4.0, 3.4, 2);
underlightCyan.position.set(1.05, 0.28, -0.12);
scene.add(underlightCyan);

const pmrem = new THREE.PMREMGenerator(renderer);
const room = new RoomEnvironment(renderer);
scene.environment = pmrem.fromScene(room, 0.04).texture;
room.dispose();
pmrem.dispose();

const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.44, 0.08, 64), new THREE.MeshStandardMaterial({ color: 0x29272f, roughness: 0.78, metalness: 0.26 }));
floor.position.y = -0.04;
floor.receiveShadow = true;
scene.add(floor);
const halo = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.005, 4, 128), new THREE.MeshBasicMaterial({ color: 0xc4a5d8, transparent: true, opacity: 0.22 }));
halo.rotation.x = Math.PI / 2;
halo.position.y = -0.01;
scene.add(halo);

const turntable = new THREE.Group();
turntable.position.x = -0.25;
scene.add(turntable);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(defaultTarget);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = false;
controls.enableZoom = true;
controls.minDistance = 4.1;
controls.maxDistance = 8.5;
controls.minPolarAngle = 0.36;
controls.maxPolarAngle = Math.PI - 0.36;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.72;
controls.autoRotate = false;

const animationStart = performance.now();
let character = null;
let characterHeight = 3.25;
let firstInteraction = false;
let activePreset = 'chrome';
let pageVisible = true;
let scenePaused = false;
let soundEnabled = true;
let rifleRoot = null;
let muzzlePoint = null;
let poseBones = null;
let neckBone = null;
let headBone = null;
let neckTransition = null;
let weaponPose = 'holstered';
let poseTransition = null;
let introStart = null;
let fireFlashUntil = 0;
let pauseStartedAt = null;
let resumeIntroAudio = false;
let pendingTracer = null;
let tracerMesh = null;
let introDrawStarted = false;
let introHolsterStarted = false;
let introComplete = false;
let interactionDrawn = false;
const materialRecords = [];
let mixer = null;
let previousFrame = performance.now();
const transitionDuration = 480;

const presets = {
  chrome: { metal: 0xcbd1d8, highlight: 0xf0f2f6, fabric: 0x29272d, trim: 0xd4b84d, glow: 0x8f44ff },
  citrus: { metal: 0xd2a914, highlight: 0xffe451, fabric: 0x312c25, trim: 0xf1d247, glow: 0x8f44ff },
  lilac: { metal: 0x815ab3, highlight: 0xc39de9, fabric: 0x29252f, trim: 0xd0b44b, glow: 0x8f44ff },
  obsidian: { metal: 0x35343e, highlight: 0x74707f, fabric: 0x19191e, trim: 0x97814b, glow: 0x8f44ff },
  emerald: { metal: 0x176f57, highlight: 0x69bca0, fabric: 0x222a28, trim: 0xd3b64b, glow: 0x8f44ff },
};

function showError() {
  loading.classList.add('is-hidden');
  errorPanel.hidden = false;
  document.querySelector('#twoDFallback').hidden = false;
  document.querySelector('#experience').classList.add('two-d-active');
}

function nameLooksLikeFabric(name) {
  return /cloth|fabric|leather|cape|hood|coat|suit|strap|glove|skin|body|shirt|trouser|cordura|ripstop|webbing|pouch|boot|rubber|sleeve|gaiter|pack|patch|belt/i.test(name);
}
function nameLooksLikeTrim(name) {
  return /gold|trim|accent|buckle|ornament|yellow|brass|hardware|mount|rail|fastener/i.test(name);
}
function nameLooksLikeEnergy(name) {
  return /energy|visor|core|prism|glass|lens|optic|goggle/i.test(name);
}

function applyPreset(presetName, instant = false) {
  const values = presets[presetName] ?? presets.chrome;
  activePreset = presetName;
  for (const record of materialRecords) {
    const { material, category, original } = record;
    if (category === 'energy') continue;
    const target = category === 'fabric' ? values.fabric : category === 'trim' ? values.trim : values.metal;
    const targetColor = new THREE.Color(target);
    if (instant) {
      material.color.copy(targetColor);
      record.transition = null;
    } else {
      record.transition = { from: material.color.clone(), to: targetColor, startedAt: performance.now() };
    }
    material.metalness = category === 'fabric' ? 0.24 : 0.84;
    material.roughness = category === 'fabric' ? 0.72 : (presetName === 'chrome' ? 0.25 : 0.32);
    material.envMapIntensity = category === 'fabric' ? 0.55 : 1.1;
    material.needsUpdate = true;
    if (!material.name && original.name) material.name = original.name;
  }
  presetButtons.forEach(button => {
    const isSelected = button.dataset.preset === presetName;
    button.classList.toggle('is-selected', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  });
}

function colorizeCharacter(root) {
  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    if (/sword|vx.?01/i.test(object.name)) return;
    const sourceMaterials = Array.isArray(object.material) ? object.material : [object.material];
    const customized = sourceMaterials.filter(Boolean).map((source) => {
      const material = source.clone();
      const name = `${source.name ?? ''} ${object.name ?? ''}`;
      const originalColor = material.color?.clone() ?? new THREE.Color(0x808080);
      const category = nameLooksLikeEnergy(name) ? 'energy' : nameLooksLikeFabric(name) ? 'fabric' : nameLooksLikeTrim(name) ? 'trim' : 'armor';
      materialRecords.push({ material, category, original: source, originalColor });
      return material;
    });
    object.material = Array.isArray(object.material) ? customized : customized[0];
  });
  applyPreset('chrome', true);
}

function frameCharacter(root) {
  const initialBounds = new THREE.Box3().setFromObject(root);
  const size = initialBounds.getSize(new THREE.Vector3());
  const center = initialBounds.getCenter(new THREE.Vector3());
  if (!Number.isFinite(size.y) || size.y < 0.2) throw new Error('The character model has no usable geometry.');

  const scale = 3.25 / size.y;
  root.scale.setScalar(scale);
  root.position.x -= center.x * scale;
  root.position.z -= center.z * scale;
  root.position.y -= initialBounds.min.y * scale;
  characterHeight = 3.25;
  colorizeCharacter(root);

  removeOldSword(root);
  attachRifle(root);
  turntable.add(root);
  character = root;
  introStart = performance.now();
  turntable.scale.setScalar(0.025);
  playIntroSound();
  camera.position.copy(defaultCamera);
  controls.target.copy(defaultTarget);
  controls.update();
  loading.classList.add('is-hidden');
  shell.dataset.model = root.name || 'standing-rigged-character';
}

function removeOldSword(root) {
  const oldWeapon = [];
  root.traverse(object => { if (/sword|vx.?01/i.test(object.name)) oldWeapon.push(object); });
  oldWeapon.forEach(object => { if (object.parent) object.parent.remove(object); });
}

function findBone(root, fragment) {
  let found = null;
  root.traverse(object => { if (object.isBone && object.name.toLowerCase().includes(fragment.toLowerCase())) found = object; });
  return found;
}

function attachRifle(root) {
  const rightHand = findBone(root, 'Bip001 R Hand');
  const rightArm = findBone(root, 'Bip001 R UpperArm');
  const rightForearm = findBone(root, 'Bip001 R Forearm');
  const leftArm = findBone(root, 'Bip001 L UpperArm');
  const leftForearm = findBone(root, 'Bip001 L Forearm');
  neckBone = findBone(root, 'Bip001 Neck');
  headBone = findBone(root, 'Bip001 Head');
  if (rightHand && rightArm && rightForearm) {
    const joints = [];
    root.traverse(object => {
      if (!object.isBone) return;
      if (/Bip001 [RL] (UpperArm|Forearm|Hand|Finger\d+\d*)/.test(object.name) || object === neckBone || object === headBone) joints.push(object);
    });
    poseBones = { rightArm, rightForearm, leftArm, leftForearm, rightHand,
      joints, rest: joints.map(bone => ({ bone, quaternion: bone.quaternion.clone() })) };
  }
  new GLTFLoader().load('./assets/m4-rifle.glb', (gltf) => {
    const grip = rightHand ?? turntable;
    rifleRoot = new THREE.Group();
    rifleRoot.name = 'M4 rifle / removable weapon module';
    rifleRoot.scale.setScalar(1.18);
    rifleRoot.rotation.set(0, Math.PI, 0);
    rifleRoot.add(gltf.scene);
    grip.add(rifleRoot);
    muzzlePoint = new THREE.Object3D();
    muzzlePoint.position.set(0, 0, 0.72);
    rifleRoot.add(muzzlePoint);
    rifleRoot.visible = true;
  }, undefined, (error) => console.error('M4 asset failed to load:', error));
}

function setScenePaused(paused) {
  scenePaused = paused;
  if (paused) {
    pauseStartedAt = performance.now();
    resumeIntroAudio = !introSound.paused;
    introSound.pause(); fireSound.pause(); gearSound.pause();
  } else if (pauseStartedAt !== null) {
    const shift = performance.now() - pauseStartedAt;
    if (introStart !== null) introStart += shift;
    if (poseTransition) poseTransition.startedAt += shift;
    if (neckTransition) neckTransition.startedAt += shift;
    for (const record of materialRecords) if (record.transition) record.transition.startedAt += shift;
    previousFrame = performance.now();
    pauseStartedAt = null;
    if (resumeIntroAudio && soundEnabled) introSound.play().catch(() => {});
    resumeIntroAudio = false;
  }
  experience.classList.toggle('is-paused', paused);
  controls.enabled = !paused;
  pauseButton.setAttribute('aria-pressed', String(paused));
  pauseButton.querySelector('.pause-scene__label').textContent = paused ? 'RESUME' : 'PAUSE SCENE';
  pauseButton.querySelector('[aria-hidden="true"]').textContent = paused ? '▶' : 'Ⅱ';
}

function playIntroSound() {
  if (!soundEnabled || !introSound) return;
  introSound.currentTime = 0;
  introSound.volume = 0.62;
  introSound.play().catch(() => {});
}

function beginPose(action) {
  if (!poseBones || scenePaused) return;
  neckTransition = null;
  weaponPose = action === 'holster' ? 'holstered' : 'ready';
  const poseTargets = {
    draw: {
      'R UpperArm': [0.92,0.02,-0.2], 'R Forearm': [-0.4,0.02,0.18], 'R Hand': [0.08,0,0.08],
      'L UpperArm': [0.76,0.02,0.28], 'L Forearm': [-0.34,0.03,-0.14], 'L Hand': [0.04,0,0],
    },
    fire: {
      'R UpperArm': [0.94,0.02,-0.2], 'R Forearm': [-0.43,0.02,0.18], 'R Hand': [0.08,0,0.08],
      'L UpperArm': [0.78,0.02,0.28], 'L Forearm': [-0.36,0.03,-0.14], 'L Hand': [0.04,0,0],
    },
    reload: {
      'R UpperArm': [0.72,0.04,-0.18], 'R Forearm': [-0.15,0.02,0.14], 'R Hand': [0.08,0,0.08],
      'L UpperArm': [0.95,0.05,0.28], 'L Forearm': [0.2,0.05,-0.16], 'L Hand': [-0.08,0,0],
    },
    holster: {
      'R UpperArm': [0.18,0,-0.08], 'R Forearm': [0.42,0,0.08], 'R Hand': [0.02,0,0],
      'L UpperArm': [0.12,0,0.08], 'L Forearm': [0.32,0,0], 'L Hand': [0,0,0],
    },
  };
  const targets = poseTargets[action] ?? poseTargets.draw;
  const startedAt = performance.now();
  const start = poseBones.rest.map(item => item.bone.quaternion.clone());
  const delays = [];
  const end = poseBones.rest.map((item) => {
    const name = item.bone.name;
    let angles = Object.entries(targets).find(([key]) => name.endsWith(key))?.[1] ?? null;
    let delay = 0;
    const finger = name.match(/([RL]) Finger(\d)(\d*)/);
    if (finger) {
      const side = finger[1]; const digit = Number(finger[2]); const segment = finger[3] ? Number(finger[3][0]) : 0;
      const holding = action !== 'holster';
      const base = digit === 0 ? 0.30 : digit === 1 ? 0.47 : 0.67 - digit * 0.035;
      let curl = holding ? base : 0.04;
      if (action === 'reload' && side === 'L') curl = 0.12;
      if (action === 'fire' && side === 'R' && digit === 1) curl += segment === 0 ? 0.3 : 0.14;
      if (digit === 0) angles = [curl, side === 'R' && holding ? -0.12 : 0, side === 'R' && holding ? 0.12 : 0];
      else angles = [curl * (segment === 0 ? 1 : segment === 1 ? 0.78 : 0.54), 0, 0];
      if (action === 'reload' && side === 'L' && digit === 0) angles = [0.1,0,0];
      delay = Math.min(segment,2) * 72 + (digit === 0 ? 42 : (4-digit)*28);
    }
    delays.push(delay);
    return angles ? item.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...angles))) : item.quaternion.clone();
  });
  poseTransition = { action, start, end, delays, startedAt, duration: action === 'fire' ? 170 : action === 'reload' ? 820 : action === 'holster' ? 720 : 650 };
}

function startNeckTurn() {
  if (!poseBones || !neckBone || scenePaused) return;
  const neckRest = poseBones.rest.find(item => item.bone === neckBone)?.quaternion;
  const headRest = headBone ? poseBones.rest.find(item => item.bone === headBone)?.quaternion : null;
  if (!neckRest) return;
  const start = [neckBone.quaternion.clone(), ...(headBone ? [headBone.quaternion.clone()] : [])];
  const end = [
    neckRest.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.24, 0))),
    ...(headRest ? [headRest.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.1, 0)))] : []),
  ];
  const startedAt = performance.now();
  neckTransition = { start, end, startedAt, duration: 440 };
  if (soundEnabled) { gearSound.currentTime = 0; gearSound.volume = 0.7; gearSound.play().catch(() => {}); }
}

function fireWeapon() {
  if (scenePaused) return;
  if (weaponPose === 'holstered') {
    beginPose('draw');
    window.setTimeout(() => { if (!scenePaused) fireWeapon(); }, 640);
    return;
  }
  beginPose('fire');
  if (soundEnabled) { fireSound.currentTime = 0; fireSound.volume = 0.82; fireSound.play().catch(() => {}); }
  if (muzzlePoint) {
    const world = muzzlePoint.getWorldPosition(new THREE.Vector3());
    const orientation = muzzlePoint.getWorldQuaternion(new THREE.Quaternion());
    const direction = new THREE.Vector3(0,0,1).applyQuaternion(orientation).normalize();
    if (!tracerMesh) {
      tracerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.34,6), new THREE.MeshBasicMaterial({ color:0xffe5a0, transparent:true, opacity:.95 }));
      tracerMesh.rotation.x = Math.PI / 2; scene.add(tracerMesh);
    }
    tracerMesh.position.copy(world);
    tracerMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), direction);
    pendingTracer = { start:world.clone(), direction, startedAt:performance.now() };
    const projected = world.project(camera);
    muzzleFlash.style.left = `${(projected.x * 0.5 + 0.5) * shell.clientWidth}px`;
    muzzleFlash.style.top = `${(-projected.y * 0.5 + 0.5) * shell.clientHeight}px`;
  } else { muzzleFlash.style.left = '68%'; muzzleFlash.style.top = '47%'; }
  muzzleFlash.classList.remove('is-firing');
  void muzzleFlash.offsetWidth;
  muzzleFlash.classList.add('is-firing');
  fireFlashUntil = performance.now() + 170;
  window.setTimeout(() => muzzleFlash.classList.remove('is-firing'), 180);
}

const loader = new GLTFLoader();
loader.load(
  './assets/character-standing.glb',
  (gltf) => {
    try {
      frameCharacter(gltf.scene);
    } catch (error) {
      showError(`The rigged model loaded but could not be framed: ${error.message}`);
      console.error(error);
    }
  },
  undefined,
  (error) => {
    console.error('Rigged character GLB failed to load:', error);
    showError('The rigged 3D character could not be loaded. The standing model render is shown as a labelled 2D fallback.');
  },
);

function resize() {
  const rect = shell.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.fov = width < 760 ? 42 : 38;
  camera.updateProjectionMatrix();
}
const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(shell);
resize();

function animate() {
  requestAnimationFrame(animate);
  if (!pageVisible) return;
  const now = performance.now();
  if (scenePaused) { renderer.render(scene, camera); return; }
  const elapsed = (now - animationStart) / 1000;
  const delta = Math.min((now - previousFrame) / 1000, 0.05);
  previousFrame = now;
  for (const record of materialRecords) {
    if (!record.transition) continue;
    const progress = Math.min(1, (now - record.transition.startedAt) / transitionDuration);
    const eased = progress * progress * (3 - 2 * progress);
    record.material.color.lerpColors(record.transition.from, record.transition.to, eased);
    if (progress >= 1) record.transition = null;
  }
  if (character) {
    if (introStart !== null && !introComplete) {
      const progress = Math.min(1, (now - introStart) / 2300);
      const eased = 1 - Math.pow(1 - progress, 3);
      turntable.scale.setScalar(0.025 + 0.975 * eased);
      if (progress > 0.36 && !introDrawStarted) { introDrawStarted = true; beginPose('draw'); }
      if (progress > 0.74 && !introHolsterStarted) { introHolsterStarted = true; beginPose('holster'); }
      if (progress >= 1) introComplete = true;
    }
    const breathing = reducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.008;
    if (!mixer) {
      character.position.y = breathing;
      character.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 0.52) * 0.003;
    } else if (!reducedMotion) mixer.update(delta);
  }
  if (pendingTracer && tracerMesh) {
    const age = (now - pendingTracer.startedAt) / 1000;
    if (age > 0.22) { pendingTracer = null; tracerMesh.visible = false; }
    else { tracerMesh.visible = true; tracerMesh.position.copy(pendingTracer.start).addScaledVector(pendingTracer.direction, age * 25); }
  }
  if (poseTransition && poseBones) {
    const tNow = performance.now();
    const complete = poseBones.rest.every((item, i) => {
      const raw = Math.max(0, Math.min(1, (tNow - poseTransition.startedAt - poseTransition.delays[i]) / poseTransition.duration));
      const eased = raw * raw * (3 - 2 * raw);
      item.bone.quaternion.slerpQuaternions(poseTransition.start[i], poseTransition.end[i], eased);
      return raw >= 1;
    });
    if (complete) {
      const action = poseTransition.action;
      poseTransition = null;
      startNeckTurn();
      if (action === 'fire') window.setTimeout(() => { if (!scenePaused) beginPose('draw'); }, 190);
    }
  }
  if (neckTransition && neckBone) {
    const t = Math.min(1, (now - neckTransition.startedAt) / neckTransition.duration);
    const eased = t * t * (3 - 2 * t);
    neckBone.quaternion.slerpQuaternions(neckTransition.start[0], neckTransition.end[0], eased);
    if (headBone && neckTransition.start[1]) headBone.quaternion.slerpQuaternions(neckTransition.start[1], neckTransition.end[1], eased);
    if (t >= 1) neckTransition = null;
  }
  controls.update();
  renderer.render(scene, camera);
}
animate();

document.addEventListener('visibilitychange', () => { pageVisible = !document.hidden; });
renderer.domElement.addEventListener('pointerdown', () => {
  firstInteraction = true;
  hint.classList.add('is-dimmed');
  if (!interactionDrawn) { interactionDrawn = true; introComplete = true; beginPose('draw'); }
}, { passive: true });
renderer.domElement.addEventListener('wheel', () => {
  firstInteraction = true;
  hint.classList.add('is-dimmed');
  if (!interactionDrawn) { interactionDrawn = true; introComplete = true; beginPose('draw'); }
}, { passive: true });
function orbitBy(direction) {
  const offset = camera.position.clone().sub(controls.target);
  const spherical = new THREE.Spherical().setFromVector3(offset);
  const step = 0.22;
  if (direction === 'left') spherical.theta += step;
  if (direction === 'right') spherical.theta -= step;
  if (direction === 'up') spherical.phi = Math.max(controls.minPolarAngle, spherical.phi - step);
  if (direction === 'down') spherical.phi = Math.min(controls.maxPolarAngle, spherical.phi + step);
  camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
  controls.update();
  firstInteraction = true;
  hint.classList.add('is-dimmed');
  if (!interactionDrawn) { interactionDrawn = true; introComplete = true; beginPose('draw'); }
}
document.querySelectorAll('[data-orbit]').forEach((button) => button.addEventListener('click', () => orbitBy(button.dataset.orbit)));
pauseButton.addEventListener('click', () => setScenePaused(!scenePaused));
soundToggle.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  if (!soundEnabled) { introSound.pause(); fireSound.pause(); gearSound.pause(); }
  soundToggle.textContent = soundEnabled ? 'SOUND ON' : 'SOUND OFF';
  soundToggle.setAttribute('aria-pressed', String(soundEnabled));
});
actionButtons.forEach(button => button.addEventListener('click', () => {
  const action = button.dataset.action;
  if (action === 'fire') fireWeapon();
  else { beginPose(action); firstInteraction = true; interactionDrawn = true; hint.classList.add('is-dimmed'); }
}));
canvas.addEventListener('keydown', (event) => {
  const directions = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  if (!directions[event.key]) return;
  event.preventDefault();
  orbitBy(directions[event.key]);
});
presetButtons.forEach(button => button.addEventListener('click', () => applyPreset(button.dataset.preset)));
resetButton.addEventListener('click', () => {
  camera.position.copy(defaultCamera);
  controls.target.copy(defaultTarget);
  controls.update();
  if (character) character.rotation.set(0, 0, 0);
  if (firstInteraction) hint.classList.add('is-dimmed');
});

window.addEventListener('beforeunload', () => {
  resizeObserver.disconnect();
  controls.dispose();
  renderer.dispose();
});
