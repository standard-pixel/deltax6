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
const gearSound = document.querySelector('#gearSound');
const presetButtons = [...document.querySelectorAll('[data-preset]')];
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

let lastViewAngles = readViewAngles();
let gearStopTimer = null;
let rotationPointerActive = false;
let gearPlayedDuringCurrentMotion = false;

function readViewAngles() {
  const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  return { theta: spherical.theta, phi: spherical.phi };
}

function stopGearSound() {
  if (gearStopTimer !== null) window.clearTimeout(gearStopTimer);
  gearStopTimer = null;
  gearSound.pause();
  gearSound.currentTime = 0;
}

function playGearOnce() {
  if (scenePaused || !pageVisible) return;
  gearSound.loop = false;
  gearSound.volume = 0.45;
  gearSound.currentTime = 0;
  gearSound.play().catch(() => {});
}

function stopGearAfterRotationSettles() {
  if (gearStopTimer !== null) window.clearTimeout(gearStopTimer);
  gearStopTimer = window.setTimeout(() => {
    stopGearSound();
    gearPlayedDuringCurrentMotion = false;
  }, 110);
}

controls.addEventListener('change', () => {
  const current = readViewAngles();
  const deltaTheta = Math.atan2(Math.sin(current.theta - lastViewAngles.theta), Math.cos(current.theta - lastViewAngles.theta));
  const rotated = Math.abs(deltaTheta) > 0.00015 || Math.abs(current.phi - lastViewAngles.phi) > 0.00015;
  lastViewAngles = current;
  if (!rotated) return;
  if (rotationPointerActive) {
    if (!gearPlayedDuringCurrentMotion) {
      gearPlayedDuringCurrentMotion = true;
      playGearOnce();
    }
    stopGearAfterRotationSettles();
  }
});

canvas.addEventListener('pointerdown', (event) => {
  if (scenePaused || (event.pointerType === 'mouse' && event.button !== 0)) return;
  rotationPointerActive = true;
  gearPlayedDuringCurrentMotion = false;
}, { passive: true });
window.addEventListener('pointerup', () => {
  if (!rotationPointerActive) return;
  rotationPointerActive = false;
  gearPlayedDuringCurrentMotion = false;
  stopGearSound();
}, { passive: true });
window.addEventListener('pointercancel', () => {
  rotationPointerActive = false;
  gearPlayedDuringCurrentMotion = false;
  stopGearSound();
}, { passive: true });

const animationStart = performance.now();
let character = null;
let characterHeight = 3.25;
let firstInteraction = false;
let activePreset = 'chrome';
let pageVisible = true;
let scenePaused = false;
let introStart = null;
let pauseStartedAt = null;
let introComplete = false;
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
  turntable.add(root);
  character = root;
  introStart = performance.now();
  turntable.scale.setScalar(0.025);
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

function setScenePaused(paused) {
  scenePaused = paused;
  if (paused) {
    pauseStartedAt = performance.now();
    stopGearSound();
  } else if (pauseStartedAt !== null) {
    const shift = performance.now() - pauseStartedAt;
    if (introStart !== null) introStart += shift;
    for (const record of materialRecords) if (record.transition) record.transition.startedAt += shift;
    previousFrame = performance.now();
    pauseStartedAt = null;
  }
  experience.classList.toggle('is-paused', paused);
  controls.enabled = !paused;
  pauseButton.setAttribute('aria-pressed', String(paused));
  pauseButton.querySelector('.pause-scene__label').textContent = paused ? 'RESUME' : 'PAUSE SCENE';
  pauseButton.querySelector('[aria-hidden="true"]').textContent = paused ? '▶' : 'Ⅱ';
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
  const rect = canvas.getBoundingClientRect();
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
      if (progress >= 1) introComplete = true;
    }
    const breathing = reducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.008;
    if (!mixer) {
      character.position.y = breathing;
      character.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 0.52) * 0.003;
    } else if (!reducedMotion) mixer.update(delta);
  }
  controls.update();
  renderer.render(scene, camera);
}
animate();

document.addEventListener('visibilitychange', () => {
  pageVisible = !document.hidden;
  if (!pageVisible) stopGearSound();
});
renderer.domElement.addEventListener('pointerdown', () => {
  firstInteraction = true;
  hint.classList.add('is-dimmed');
}, { passive: true });
renderer.domElement.addEventListener('wheel', () => {
  firstInteraction = true;
  hint.classList.add('is-dimmed');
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
  playGearOnce();
  stopGearAfterRotationSettles();
  firstInteraction = true;
  hint.classList.add('is-dimmed');
}
document.querySelectorAll('[data-orbit]').forEach((button) => button.addEventListener('click', () => orbitBy(button.dataset.orbit)));
pauseButton.addEventListener('click', () => setScenePaused(!scenePaused));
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
  playGearOnce();
  stopGearAfterRotationSettles();
  if (character) character.rotation.set(0, 0, 0);
  if (firstInteraction) hint.classList.add('is-dimmed');
});

window.addEventListener('beforeunload', () => {
  resizeObserver.disconnect();
  controls.dispose();
  renderer.dispose();
});
