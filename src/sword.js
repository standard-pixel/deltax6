import * as THREE from 'three';

/** Standalone reusable VX-01 artifact. Kept outside the costume material system. */
export function createMythicSword() {
  const sword = new THREE.Group();
  sword.name = 'VX-01 Mythic Sword';

  const chrome = new THREE.MeshStandardMaterial({ color: 0xdde0e7, metalness: 0.94, roughness: 0.19, envMapIntensity: 1.8 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x25232c, metalness: 0.87, roughness: 0.3, envMapIntensity: 1.45 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe2b62b, metalness: 0.83, roughness: 0.22, envMapIntensity: 1.4 });
  const violet = new THREE.MeshPhysicalMaterial({ color: 0x942cff, emissive: 0x7c14ff, emissiveIntensity: 2.1, metalness: 0.28, roughness: 0.12, transmission: 0.22, thickness: 0.5, clearcoat: 1 });

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.095, 0.02);
  bladeShape.lineTo(-0.16, 0.23);
  bladeShape.lineTo(-0.145, 0.78);
  bladeShape.lineTo(-0.085, 1.3);
  bladeShape.lineTo(0, 1.62);
  bladeShape.lineTo(0.1, 1.26);
  bladeShape.lineTo(0.17, 0.72);
  bladeShape.lineTo(0.15, 0.22);
  bladeShape.lineTo(0.095, 0.02);
  bladeShape.closePath();
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(bladeShape, { depth: 0.075, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.025, bevelThickness: 0.025 }), chrome);
  blade.name = 'VX-01 / mirrored blade';
  blade.position.z = -0.035;
  blade.castShadow = true;
  sword.add(blade);

  const spineShape = new THREE.Shape();
  spineShape.moveTo(-0.035, 0.16); spineShape.lineTo(0, 1.44); spineShape.lineTo(0.045, 0.18); spineShape.closePath();
  const spine = new THREE.Mesh(new THREE.ExtrudeGeometry(spineShape, { depth: 0.018, bevelEnabled: false }), darkSteel);
  spine.position.set(0, 0, 0.012);
  sword.add(spine);

  const line = (points, material, radius = 0.008) => {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 5, false), material);
    mesh.castShadow = true;
    sword.add(mesh);
    return mesh;
  };
  line([[-0.102, 0.25, 0.06], [-0.108, 0.63, 0.06], [-0.052, 1.1, 0.06], [-0.025, 1.42, 0.06]], gold, 0.009);
  line([[0.105, 0.27, 0.055], [0.11, 0.63, 0.055], [0.065, 1.0, 0.055]], darkSteel, 0.013);

  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.027, 8, 28, Math.PI), gold);
  guard.rotation.z = Math.PI;
  guard.position.set(0, 0.06, 0.015);
  sword.add(guard);
  const hornGeometry = new THREE.ConeGeometry(0.045, 0.24, 5);
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(hornGeometry, chrome);
    horn.position.set(side * 0.17, 0.14, 0.015);
    horn.rotation.z = side * -0.78;
    horn.castShadow = true;
    sword.add(horn);
  }

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.05, 0.43, 8), darkSteel);
  grip.position.y = -0.22;
  grip.castShadow = true;
  sword.add(grip);
  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.009, 5, 12), gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.08 - i * 0.07;
    sword.add(ring);
  }
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.092, 0), chrome);
  pommel.position.y = -0.47;
  sword.add(pommel);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 1), violet);
  core.name = 'Signature violet energy core';
  core.position.set(0, 0.09, 0.1);
  core.scale.set(0.86, 1.15, 0.62);
  sword.add(core);
  const coreFrame = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.014, 6, 20), gold);
  coreFrame.position.copy(core.position);
  sword.add(coreFrame);
  const glow = new THREE.PointLight(0x923bff, 0.9, 1.5, 2);
  glow.position.set(0, 0.1, 0.19);
  sword.add(glow);

  sword.userData.pulse = core;
  sword.userData.energyLight = glow;
  return sword;
}
