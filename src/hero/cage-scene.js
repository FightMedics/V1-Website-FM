// The FightMedics cage scene: two fighters in an octagon, a knockout, and a doctor who
// runs in through the gate to treat the fallen fighter.
//
// This is a line-for-line port of the scene in the original production bundle
// (main-eL4Ut0t6.js, three.js r149). Every number, colour, light, material setting and
// timing below is taken from that bundle; do not "tidy" them. The oddities that look like
// bugs (noted where they occur) are reproduced on purpose because they shape the picture.
//
// Loaders: the bundle inlined FBXLoader, GLTFLoader, SkeletonUtils.clone, NURBS helpers
// and fflate from three r149. They were diffed against node_modules/three@0.149.0 after
// normalising identifiers: all 316 inlined units are stock (the only differences are
// bundler tree-shaking), so the stock modules are imported here and no patch is needed.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  AnimationMixer,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  FogExp2,
  Group,
  HemisphereLight,
  InstancedMesh,
  LoadingManager,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  RepeatWrapping,
  Scene,
  SkinnedMesh,
  SpotLight,
  sRGBEncoding,
  Texture,
  TextureLoader,
  Uint16BufferAttribute,
  Vector3,
  WebGLRenderer,
} from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  CAMERA,
  CAMERA_KEYFRAMES,
  DOOR,
  IDLE_ORBIT,
  ORBIT_LIMITS,
  TIMELINE,
  clamp01,
  sampleKeyframes,
  smoothstep,
  wrap,
} from './story.js';

/* ------------------------------------------------------------------ */
/* Configuration                                                       */
/* ------------------------------------------------------------------ */

/** Octagon dimensions in metres. */
const RING = { R: 4.6, PLAT_R: 6.7, DECK_H: 1.25, WALL_H: 1.9 };
RING.SIDE = 2 * RING.R * Math.tan(Math.PI / 8);
RING.DECK_TOP = RING.DECK_H + 0.06;

const BASE = '/';

/** Asset URLs. The files live in /public at the same paths the original site used. */
export const ASSETS = {
  model: BASE + 'assets/model/mma.FBX',
  textures: BASE + 'assets/model/',
  doctor: BASE + 'assets/model/doctor/doctor.gltf',
  clips: {
    idle: BASE + 'assets/anim/mma-idle.fbx',
    kick: BASE + 'assets/anim/mma-kick.fbx',
    ko: BASE + 'assets/anim/knocked-out.fbx',
    cprGet: BASE + 'assets/anim/receiving-cpr.fbx',
    cprGive: BASE + 'assets/anim/administering-cpr.fbx',
    run: BASE + 'assets/anim/run-forward.fbx',
    runStop: BASE + 'assets/anim/run-to-stop.fbx',
  },
};

/** Where the characters stand. */
const STAGING = {
  FIGHTER_H: 1.86,
  FIGHT_GAP: 0.74,
  DOC_GATE_R: 6.2, // the doctor starts this far from the centre, outside the gate
  DOC_ARC_IN: 0.5,
  B_Z: -0.05,
  B_RY: -Math.PI / 2,
  GATE_ANGLE: (3 * Math.PI) / 4,
};

const RED_CORNER = 0xff1f35;
const BLUE_CORNER = 0x4fe3ff;

// State the original kept at module level, shared by every scene instance on the page.
// Root-motion data measured from the clips when the characters load:
const clipMeta = { rootScale: undefined, clipOffset: undefined, clipEnd: undefined };
// The idle animation clock (seconds) and the story progress seen on the previous frame:
let idleClock = 0;
let lastStoryP = 0;

/* ------------------------------------------------------------------ */
/* Canvas-drawn textures                                               */
/* ------------------------------------------------------------------ */

/** Chain-link pattern for the cage walls. */
function makeFenceTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(190,214,235,.85)';
  ctx.lineWidth = 3;
  for (let x = -size; x < size * 2; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + size, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + size, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.encoding = sRGBEncoding;
  return texture;
}

/** The canvas mat: weave lines, two octagon outlines, eight stars and the FM branding. */
function makeMatTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  ctx.fillStyle = '#e9e9e7';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(0,0,0,.035)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 7) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const octagon = (radius) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const x = half + Math.sin(a) * radius;
      const y = half + Math.cos(a) * radius;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
  };
  ctx.strokeStyle = 'rgba(40,42,46,.55)';
  ctx.lineWidth = 7;
  octagon(half * 0.9);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(40,42,46,.30)';
  ctx.lineWidth = 4;
  octagon(half * 0.66);
  ctx.stroke();

  const star = (cx, cy, radius, rotation) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? radius * 0.44 : radius;
      const a = rotation + (i * Math.PI) / 5;
      const x = cx + Math.sin(a) * r;
      const y = cy - Math.cos(a) * r;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = '#d0202c';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    star(half + Math.sin(a) * half * 0.78, half + Math.cos(a) * half * 0.78, 30, a);
  }

  ctx.save();
  ctx.translate(half, half);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(190,28,40,.90)';
  ctx.font = "700 150px Impact, 'Arial Narrow', sans-serif";
  ctx.fillText('FM', 0, -6);
  ctx.fillStyle = 'rgba(45,47,52,.80)';
  ctx.font = "700 54px Impact, 'Arial Narrow', sans-serif";
  ctx.fillText('FIGHTMEDICS', 0, 96);
  ctx.restore();

  ctx.save();
  ctx.translate(half, half);
  ctx.fillStyle = 'rgba(45,47,52,.62)';
  ctx.font = "700 46px Impact, 'Arial Narrow', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillText('FIGHT', 0, -half * 0.78);
    ctx.restore();
  }
  ctx.restore();

  const texture = new CanvasTexture(canvas);
  texture.encoding = sRGBEncoding;
  return texture;
}

/** Glowing banner that wraps the lighting box above the cage. */
function makeBannerTexture() {
  const width = 512;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#141414';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#d9a441';
  for (let x = 0; x < width; x += 26) ctx.fillRect(x, height * 0.52, 13, height * 0.48);
  ctx.fillStyle = '#f6efe2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = "700 62px Impact, 'Arial Narrow', sans-serif";
  ctx.fillText('FIGHTMEDICS', width * 0.25, height * 0.3);
  ctx.fillText('FIGHTMEDICS', width * 0.75, height * 0.3);
  const texture = new CanvasTexture(canvas);
  texture.encoding = sRGBEncoding;
  texture.wrapS = RepeatWrapping;
  return texture;
}

/* ------------------------------------------------------------------ */
/* Arena: platform, cage, gate, crowd seating, lighting rig            */
/* ------------------------------------------------------------------ */

function buildArena(scene) {
  const { R, PLAT_R, DECK_H, WALL_H, SIDE, DECK_TOP } = RING;
  const { GATE_ANGLE } = STAGING;
  const gateWidth = DOOR.WIDTH;

  const ring = new Group();
  scene.add(ring);
  const cage = new Group();
  ring.add(cage);

  const platformMat = new MeshStandardMaterial({ color: 0x15171b, roughness: 0.78, metalness: 0.18 });
  const steelMat = new MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.55, metalness: 0.55 });
  const padMat = new MeshStandardMaterial({ color: 0xb3121f, roughness: 0.62, metalness: 0.05 });
  const floorMat = new MeshStandardMaterial({ color: 0x55565a, roughness: 0.97, metalness: 0 });
  const riserMat = new MeshStandardMaterial({ color: 0x25262a, roughness: 0.92, metalness: 0.03 });
  const seatMat = new MeshStandardMaterial({ color: 0x9e1420, roughness: 0.72, metalness: 0.03 });
  const handrailMat = new MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.45, metalness: 0.7 });

  // Platform skirt, slightly flared towards the floor.
  const platform = new Mesh(new CylinderGeometry(PLAT_R, PLAT_R * 1.045, DECK_H, 8, 1, false), platformMat);
  platform.position.y = DECK_H / 2;
  platform.rotation.y = Math.PI / 8;
  platform.castShadow = platform.receiveShadow = true;
  cage.add(platform);

  // The mat: a thin octagonal slab whose top cap carries the painted canvas.
  const mat = new Mesh(new CylinderGeometry(R, R, 0.06, 8, 1, false), [
    platformMat,
    new MeshStandardMaterial({ map: makeMatTexture(), roughness: 0.88, metalness: 0 }),
    platformMat,
  ]);
  mat.position.y = DECK_H + 0.03;
  mat.rotation.y = Math.PI / 8;
  mat.receiveShadow = true;
  cage.add(mat);

  // Three steps up to the gate.
  const steps = new Group();
  for (let i = 0; i < 3; i++) {
    const step = new Mesh(new BoxGeometry(1.7, 0.3, 0.42), steelMat);
    step.position.set(0, 0.15 + i * 0.3, PLAT_R * 1.02 + 0.62 - i * 0.42);
    step.castShadow = step.receiveShadow = true;
    steps.add(step);
  }
  steps.rotation.y = GATE_ANGLE;
  cage.add(steps);

  const fenceTexture = makeFenceTexture();
  fenceTexture.repeat.set(9, 5);
  const fenceMat = new MeshStandardMaterial({
    map: fenceTexture,
    transparent: true,
    opacity: 0.34,
    alphaTest: 0.03,
    side: DoubleSide,
    roughness: 0.6,
    metalness: 0.65,
    color: 0x9aa6b4,
    depthWrite: false,
  });

  const apothem = R * Math.cos(Math.PI / 8);
  const gateSide = Math.round(GATE_ANGLE / (Math.PI / 4)) % 8;
  let door = null;
  const fencePanel = (width) => new Mesh(new PlaneGeometry(width, WALL_H), fenceMat);
  const railGeometry = (width) => new BoxGeometry(width, 0.1, 0.1);

  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const x = Math.sin(angle) * apothem;
    const z = Math.cos(angle) * apothem;
    const side = new Group();
    side.position.set(x, 0, z);
    side.rotation.y = angle;
    cage.add(side);

    const isGate = i === gateSide;
    const wingWidth = isGate ? (SIDE - gateWidth) / 2 : SIDE;

    if (!isGate) {
      const panel = fencePanel(SIDE);
      panel.position.set(0, DECK_TOP + WALL_H / 2, 0);
      side.add(panel);
      [DECK_TOP + 0.04, DECK_TOP + WALL_H].forEach((y) => {
        const rail = new Mesh(railGeometry(SIDE), steelMat);
        rail.position.set(0, y, 0);
        rail.castShadow = true;
        side.add(rail);
      });
      continue;
    }

    // Gate side: a fixed wing either side of the opening, each with a jamb post.
    [-1, 1].forEach((dir) => {
      const wingX = (dir * (gateWidth + wingWidth)) / 2;
      const wing = fencePanel(wingWidth);
      wing.position.set(wingX, DECK_TOP + WALL_H / 2, 0);
      side.add(wing);
      [DECK_TOP + 0.04, DECK_TOP + WALL_H].forEach((y) => {
        const rail = new Mesh(railGeometry(wingWidth), steelMat);
        rail.position.set(wingX, y, 0);
        rail.castShadow = true;
        side.add(rail);
      });
      const jamb = new Mesh(new CylinderGeometry(0.07, 0.07, WALL_H + 0.12, 10), steelMat);
      jamb.position.set((dir * gateWidth) / 2, DECK_TOP + (WALL_H + 0.12) / 2, 0);
      jamb.castShadow = true;
      side.add(jamb);
    });

    // The door leaf pivots about its hinge at the left jamb.
    const leaf = new Group();
    leaf.position.set(-gateWidth / 2, 0, 0);
    leaf.userData.closedY = 0;
    side.add(leaf);
    door = leaf;
    const leafPanel = fencePanel(gateWidth);
    leafPanel.position.set(gateWidth / 2, DECK_TOP + WALL_H / 2, 0);
    leaf.add(leafPanel);
    [DECK_TOP + 0.04, DECK_TOP + WALL_H].forEach((y) => {
      const rail = new Mesh(railGeometry(gateWidth), steelMat);
      rail.position.set(gateWidth / 2, y, 0);
      rail.castShadow = true;
      leaf.add(rail);
    });
    const latchPost = new Mesh(new CylinderGeometry(0.05, 0.05, WALL_H, 8), steelMat);
    latchPost.position.set(gateWidth, DECK_TOP + WALL_H / 2, 0);
    latchPost.castShadow = true;
    leaf.add(latchPost);
  }

  // Padded corner posts.
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + Math.PI / 8;
    const post = new Mesh(new CylinderGeometry(0.15, 0.15, WALL_H + 0.3, 12), padMat);
    post.position.set(Math.sin(angle) * R, DECK_TOP + (WALL_H + 0.3) / 2, Math.cos(angle) * R);
    post.castShadow = true;
    cage.add(post);
  }

  const floor = new Mesh(new PlaneGeometry(190, 190), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.01;
  floor.receiveShadow = true;
  scene.add(floor);

  // Crowd seating. Seats are instanced: a pad, a backrest, and one riser block per row.
  const seatPadGeometry = new BoxGeometry(0.44, 0.1, 0.42);
  const seatBackGeometry = new BoxGeometry(0.44, 0.46, 0.09);
  const riserGeometry = new BoxGeometry(1, 1, 1);

  function buildStand(seatsPerRow, rows, seatPitch, rowDepth, rowRise) {
    const stand = new Group();
    const seatCount = seatsPerRow * rows;
    const pads = new InstancedMesh(seatPadGeometry, seatMat, seatCount);
    const backs = new InstancedMesh(seatBackGeometry, seatMat, seatCount);
    const risers = new InstancedMesh(riserGeometry, riserMat, rows);
    pads.castShadow = backs.castShadow = true;
    risers.castShadow = risers.receiveShadow = true;
    const m = new Matrix4();
    let seat = 0;
    for (let row = 0; row < rows; row++) {
      const y = row * rowRise;
      const z = -row * rowDepth;
      m.makeScale(seatsPerRow * seatPitch + 0.7, rowRise, rowDepth);
      m.setPosition(0, y - rowRise / 2, z);
      risers.setMatrixAt(row, m);
      for (let col = 0; col < seatsPerRow; col++) {
        const x = (col - (seatsPerRow - 1) / 2) * seatPitch;
        m.makeTranslation(x, y + 0.3, z + 0.05);
        pads.setMatrixAt(seat, m);
        m.makeTranslation(x, y + 0.56, z - 0.14);
        backs.setMatrixAt(seat, m);
        seat++;
      }
    }
    pads.instanceMatrix.needsUpdate = true;
    backs.instanceMatrix.needsUpdate = true;
    risers.instanceMatrix.needsUpdate = true;
    stand.add(risers, pads, backs);
    [-1, 1].forEach((dir) => {
      const handrail = new Mesh(new BoxGeometry(0.06, 0.06, rows * rowDepth), handrailMat);
      handrail.position.set(dir * ((seatsPerRow * seatPitch) / 2 + 0.45), rows * rowRise * 0.55, (-rows * rowDepth) / 2);
      handrail.rotation.x = -Math.atan2(rows * rowRise, rows * rowDepth);
      stand.add(handrail);
    });
    return stand;
  }

  // Eight raked stands in a ring around the cage.
  const stands = new Group();
  scene.add(stands);
  const standTemplate = buildStand(15, 12, 0.56, 1.15, 0.55);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const stand = standTemplate.clone();
    stand.position.set(Math.sin(angle) * 15.5, 0.85, Math.cos(angle) * 15.5);
    stand.rotation.y = angle + Math.PI;
    stands.add(stand);
  }

  // Four rings of floor-level seats between the cage and the stands.
  {
    const radii = [8.6, 9.7, 10.8, 11.9];
    let total = 0;
    const perRing = radii.map((radius) => {
      const count = Math.floor(radius * 4.4);
      total += count;
      return count;
    });
    const pads = new InstancedMesh(seatPadGeometry, seatMat, total);
    const backs = new InstancedMesh(seatBackGeometry, seatMat, total);
    pads.castShadow = backs.castShadow = true;
    const m = new Matrix4();
    const q = new Quaternion();
    const p = new Vector3();
    const unit = new Vector3(1, 1, 1);
    const up = new Vector3(0, 1, 0);
    let seat = 0;
    radii.forEach((radius, ringIndex) => {
      for (let i = 0; i < perRing[ringIndex]; i++) {
        const angle = (i / perRing[ringIndex]) * Math.PI * 2 + ringIndex * 0.06;
        q.setFromAxisAngle(up, angle);
        p.set(Math.sin(angle) * radius, 0.3, Math.cos(angle) * radius);
        m.compose(p, q, unit);
        pads.setMatrixAt(seat, m);
        p.set(Math.sin(angle) * (radius + 0.19), 0.56, Math.cos(angle) * (radius + 0.19));
        m.compose(p, q, unit);
        backs.setMatrixAt(seat, m);
        seat++;
      }
    });
    pads.instanceMatrix.needsUpdate = true;
    backs.instanceMatrix.needsUpdate = true;
    scene.add(pads, backs);
  }

  // Overhead truss grid with the lit banner box and its lamp panel.
  const truss = new Group();
  truss.position.y = 15.5;
  scene.add(truss);
  for (let i = 0; i < 6; i++) {
    const beamX = new Mesh(new BoxGeometry(60, 0.28, 0.28), steelMat);
    beamX.position.set(0, 1.6, -14 + i * 5.6);
    truss.add(beamX);
    const beamZ = new Mesh(new BoxGeometry(0.28, 0.28, 60), steelMat);
    beamZ.position.set(-14 + i * 5.6, 1.9, 0);
    truss.add(beamZ);
  }
  const bannerTexture = makeBannerTexture();
  const banner = new Mesh(
    new CylinderGeometry(3.1, 4.5, 1.7, 4, 1, true),
    new MeshStandardMaterial({
      map: bannerTexture,
      emissive: 0xffffff,
      emissiveMap: bannerTexture,
      emissiveIntensity: 1.15,
      roughness: 0.6,
      side: DoubleSide,
    }),
  );
  banner.rotation.y = Math.PI / 4;
  truss.add(banner);
  const lamp = new Mesh(
    new CircleGeometry(3.1, 4),
    new MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffe9c0, emissiveIntensity: 0.7, roughness: 0.5 }),
  );
  lamp.rotation.x = Math.PI / 2;
  lamp.rotation.z = Math.PI / 4;
  lamp.position.y = -0.85;
  truss.add(lamp);

  return { ring, cage, door };
}

/* ------------------------------------------------------------------ */
/* Lights                                                              */
/* ------------------------------------------------------------------ */

function buildLights(scene, { castShadows }) {
  const deckTop = RING.DECK_TOP;
  scene.add(new AmbientLight(0x1b2029, 0.04));

  // Key light straight down from the lighting box; the only shadow caster.
  const key = new SpotLight(0xfff6e8, 600, 60, 0.38, 0.4, 2);
  key.position.set(0, 15.2, 0);
  key.target.position.set(0, deckTop, 0);
  if (castShadows) {
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 4;
    key.shadow.camera.far = 42;
    key.shadow.bias = -0.0012;
    key.shadow.radius = 2.5;
  }
  scene.add(key, key.target);

  // Wide wash over the seating bowl.
  const bowlWash = new SpotLight(0xbcd0e6, 600, 90, 0.85, 1, 2);
  bowlWash.position.set(0, 17, 0);
  bowlWash.target.position.set(0, 0, 0);
  scene.add(bowlWash, bowlWash.target);

  const fill = new HemisphereLight(0x6a707c, 0x090c12, 0.35);
  scene.add(fill);

  // Corner-coloured rim lights.
  const rimRed = new SpotLight(RED_CORNER, 40, 24, 0.8, 0.9, 2);
  rimRed.position.set(-7.5, 5.5, -4.5);
  rimRed.target.position.set(0, deckTop, 0);
  scene.add(rimRed, rimRed.target);
  const rimCyan = new SpotLight(BLUE_CORNER, 36, 24, 0.8, 0.9, 2);
  rimCyan.position.set(7.5, 5, 4);
  rimCyan.target.position.set(0, deckTop, 0);
  scene.add(rimCyan, rimCyan.target);

  // Flash at the point of impact; off until the kick lands.
  const impact = new PointLight(0xffd7b0, 0, 12, 2);
  impact.position.set(0, deckTop + 1.5, 0);
  scene.add(impact);

  return { key, bowlWash, fill, rimRed, rimCyan, impact, BASE_RED: 40, BASE_CYAN: 36 };
}

/* ------------------------------------------------------------------ */
/* Particles: drifting dust and impact sparks                          */
/* ------------------------------------------------------------------ */

function buildParticles(scene, { coarse }) {
  const DUST = coarse ? 140 : 320;
  const dustPositions = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 26;
    dustPositions[i * 3 + 1] = Math.random() * 9;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 26;
  }
  const dust = new Points(
    new BufferGeometry().setAttribute('position', new BufferAttribute(dustPositions, 3)),
    new PointsMaterial({ color: 0x9fc4dd, size: 0.05, transparent: true, opacity: 0.5, depthWrite: false, blending: AdditiveBlending }),
  );
  scene.add(dust);

  const SPK = 40;
  const spkPos = new Float32Array(SPK * 3);
  const spkVel = new Float32Array(SPK * 3);
  const sparks = new Points(
    new BufferGeometry().setAttribute('position', new BufferAttribute(spkPos, 3)),
    new PointsMaterial({ color: 0xffd7b0, size: 0.11, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }),
  );
  scene.add(sparks);

  return { DUST, dust, SPK, spkPos, spkVel, sparks };
}

/* ------------------------------------------------------------------ */
/* Characters: loading                                                 */
/* ------------------------------------------------------------------ */

/** Load the doctor glTF and return its first mesh (geometry and material only are used). */
function loadDoctorMesh() {
  return new GLTFLoader().loadAsync(ASSETS.doctor).then((gltf) => {
    let mesh = null;
    gltf.scene.traverse((node) => {
      if (node.isMesh && !mesh) mesh = node;
    });
    return mesh;
  });
}

/**
 * Take the fighter FBX apart: keep the hips bone hierarchy and the Mixamo-skinned meshes,
 * and give each mesh a material built from the FuseModel_* texture set.
 * Returns a Group; group.userData.texturesReady resolves when every texture has either
 * loaded, failed, or been waiting for 8 seconds.
 */
function prepareFighter(fbx) {
  const textureLoader = new TextureLoader();
  const pending = [];
  // Each texture gets a promise that resolves on load, on error, or after 8 s.
  const track = () => {
    let done;
    pending.push(
      new Promise((resolve) => {
        done = resolve;
        setTimeout(resolve, 8000);
      }),
    );
    return () => done();
  };

  const loadTexture = (file, isColour) => {
    const done = track();
    const texture = textureLoader.load(ASSETS.textures + file, done, undefined, done);
    if (isColour) texture.encoding = sRGBEncoding;
    texture.wrapS = texture.wrapT = RepeatWrapping;
    return texture;
  };

  // Load an image, run `process` over its RGBA pixels on a 2D canvas, and use the canvas as the texture.
  function loadProcessedTexture(file, process) {
    const done = track();
    const texture = new Texture();
    texture.wrapS = texture.wrapT = RepeatWrapping;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      process(pixels.data);
      ctx.putImageData(pixels, 0, 0);
      texture.image = canvas;
      texture.needsUpdate = true;
      done();
    };
    image.onerror = done;
    image.src = ASSETS.textures + file;
    return texture;
  }

  // The specular maps are inverted to serve as roughness maps.
  const loadInverted = (file) =>
    loadProcessedTexture(file, (data) => {
      for (let i = 0; i < data.length; i += 4) {
        data[i] = 255 - data[i];
        data[i + 1] = 255 - data[i + 1];
        data[i + 2] = 255 - data[i + 2];
      }
    });

  // The shorts' diffuse map is reduced to luminance so each corner's tint colours it cleanly.
  const loadGreyscale = (file) => {
    const texture = loadProcessedTexture(file, (data) => {
      for (let i = 0; i < data.length; i += 4) {
        const luma = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
        data[i] = data[i + 1] = data[i + 2] = luma;
      }
    });
    texture.encoding = sRGBEncoding;
    return texture;
  };

  const textureSets = {
    Bodymat: { d: 'FuseModel_Body_diffuse.jpg', n: 'FuseModel_Body_normal_Normal_Bump.jpg', s: 'FuseModel_Body_specular.jpg' },
    Glovemat: { d: 'FuseModel_Glove_diffuse.jpg', n: 'FuseModel_Glove_normal_Normal_Bump.jpg', s: 'FuseModel_Glove_specular.jpg' },
    Bottommat: { d: 'FuseModel_Bottom_diffuse.jpg', n: 'FuseModel_Bottom_normal_Normal_Bump.jpg', s: 'FuseModel_Bottom_specular.jpg' },
  };
  const materials = {};
  // Unknown material names fall back to the body material.
  const materialFor = (name) => {
    const key = textureSets[name] ? name : 'Bodymat';
    if (materials[key]) return materials[key];
    const set = textureSets[key];
    // The bundle also passed `skinning: true`. three r149 has no such material property:
    // it is ignored with a console warning, so it is left out here (no change in output).
    materials[key] = new MeshStandardMaterial({
      map: key === 'Bottommat' ? loadGreyscale(set.d) : loadTexture(set.d, true),
      normalMap: loadTexture(set.n, false),
      roughnessMap: loadInverted(set.s),
      roughness: key === 'Bodymat' ? 0.78 : 0.88,
      metalness: 0,
    });
    return materials[key];
  };

  const isMixamoSkinned = (mesh) => mesh.skeleton && mesh.skeleton.bones.some((bone) => /^mixamorig/.test(bone.name));
  const meshes = [];
  let hips = null;
  fbx.traverse((node) => {
    if (node.isSkinnedMesh && isMixamoSkinned(node)) meshes.push(node);
    if (node.isBone && /^mixamorigHips$/.test(node.name) && !hips) hips = node;
  });

  const fighter = new Group();
  if (hips) fighter.add(hips);
  meshes.forEach((mesh) => {
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map((m) => materialFor(m && m.name))
      : materialFor(mesh.material && mesh.material.name);
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    fighter.add(mesh);
  });
  fighter.userData.texturesReady = Promise.all(pending);
  return fighter;
}

/** Some clips name their bones mixamorig1Hips, mixamorig2Hips...; strip the digits. */
function normaliseTrackNames(clips) {
  for (const key in clips) for (const track of clips[key].tracks) track.name = track.name.replace(/^mixamorig\d+/, 'mixamorig');
}

/**
 * The clips were authored at a different scale from the model. Scale every hips position
 * track so the idle clip's hip height matches the model's, remember where each clip starts
 * and ends, and pin the two run clips in place (the scene moves the doctor itself).
 */
function scaleRootMotion(fighter, clips) {
  fighter.updateMatrixWorld(true);
  let hips = null;
  fighter.traverse((node) => {
    if (!hips && node.isBone && node.name === 'mixamorigHips') hips = node;
  });
  if (!hips) return;
  const hipHeight = new Vector3().setFromMatrixPosition(hips.matrixWorld).y;
  const idleTrack = clips.idle && clips.idle.tracks.find((track) => /Hips\.position$/.test(track.name));
  if (!idleTrack || !hipHeight) return;

  const scale = hipHeight / idleTrack.values[1];
  clipMeta.rootScale = scale;
  clipMeta.clipOffset = {};
  clipMeta.clipEnd = {};
  for (const key in clips) {
    const track = clips[key].tracks.find((t) => /Hips\.position$/.test(t.name));
    if (!track) continue;
    for (let i = 0; i < track.values.length; i++) track.values[i] *= scale;
    const n = track.values.length;
    clipMeta.clipOffset[key] = new Vector3(track.values[0], track.values[1], track.values[2]);
    clipMeta.clipEnd[key] = new Vector3(track.values[n - 3], track.values[n - 2], track.values[n - 1]);
    if (key === 'run' || key === 'runStop') {
      for (let i = 0; i < track.values.length; i += 3) {
        track.values[i] = track.values[0];
        track.values[i + 2] = track.values[2];
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Characters: the doctor                                              */
/* ------------------------------------------------------------------ */

const NEIGHBOURS = 4; // skin weights are borrowed from this many nearest fighter vertices
const CELL = 4; // spatial hash cell size, in rig units
const cellKey = (x, y, z) => ((x + 1024) * 2048 + (y + 1024)) * 2048 + (z + 1024);

/**
 * Build the doctor: a static glTF mesh fitted onto a copy of the fighter's skeleton so the
 * same Mixamo clips drive it. The mesh is scaled to the fighter's height, its arms and legs
 * are nudged onto the fighter's bones, and skin weights are transferred from the nearest
 * fighter vertices. Returns the cloned rig with the fighter's own meshes removed.
 */
function buildDoctor(fighter, doctorMesh) {
  const rig = cloneSkinned(fighter);
  const skinned = [];
  rig.traverse((node) => {
    if (node.isSkinnedMesh) skinned.push(node);
  });
  const body = skinned.find((mesh) => mesh.name === 'Body') || skinned[0];
  const boneIndex = new Map(body.skeleton.bones.map((bone, i) => [bone.name, i]));
  const toBodySpace = body.bindMatrix.clone().invert();

  // Bind-pose joint positions, in the body mesh's space.
  const joint = {};
  body.skeleton.bones.forEach((bone, i) => {
    joint[bone.name] = new Vector3().setFromMatrixPosition(body.skeleton.boneInverses[i].clone().invert()).applyMatrix4(toBodySpace);
  });

  // Gather every fighter vertex (deduplicated on a quarter-unit grid) with its skinning.
  const vertexTotal = skinned.reduce((sum, mesh) => sum + mesh.geometry.attributes.position.count, 0);
  const srcPosition = new Float32Array(vertexTotal * 3);
  const srcSkinIndex = new Uint16Array(vertexTotal * 4);
  const srcSkinWeight = new Float32Array(vertexTotal * 4);
  const srcPoints = [];
  const seen = new Set();
  const v = new Vector3();
  let srcCount = 0;
  for (const mesh of skinned) {
    const position = mesh.geometry.attributes.position;
    const skinIndex = mesh.geometry.attributes.skinIndex;
    const skinWeight = mesh.geometry.attributes.skinWeight;
    const toBody = toBodySpace.clone().multiply(mesh.bindMatrix);
    const remap = mesh.skeleton.bones.map((bone) => boneIndex.get(bone.name) ?? 0);
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(toBody);
      const key = cellKey(Math.round(v.x * 4), Math.round(v.y * 4), Math.round(v.z * 4));
      if (!seen.has(key)) {
        seen.add(key);
        srcPosition[srcCount * 3] = v.x;
        srcPosition[srcCount * 3 + 1] = v.y;
        srcPosition[srcCount * 3 + 2] = v.z;
        for (let k = 0; k < 4; k++) {
          srcSkinIndex[srcCount * 4 + k] = remap[skinIndex.array[i * 4 + k]];
          srcSkinWeight[srcCount * 4 + k] = skinWeight.array[i * 4 + k];
        }
        srcPoints.push(v.clone());
        srcCount++;
      }
    }
  }

  // Scale the doctor to the fighter's height, feet on the same floor, centred the same way.
  const geometry = doctorMesh.geometry.clone();
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  geometry.computeBoundingBox();
  const doctorBox = geometry.boundingBox;
  body.geometry.computeBoundingBox();
  const bodyBox = body.geometry.boundingBox;
  const scale = (bodyBox.max.y - bodyBox.min.y) / (doctorBox.max.y - doctorBox.min.y);
  const doctorCentre = doctorBox.getCenter(new Vector3());
  const bodyCentre = bodyBox.getCenter(new Vector3());
  const points = [];
  for (let i = 0; i < position.count; i++) {
    points.push(
      new Vector3(
        (position.getX(i) - doctorCentre.x) * scale + bodyCentre.x,
        (position.getY(i) - doctorBox.min.y) * scale + bodyBox.min.y,
        (position.getZ(i) - doctorCentre.z) * scale + bodyCentre.z,
      ),
    );
  }

  // Measure both figures (left side only, x > 0) to line the T-poses up.
  const extent = (list, accept, axis) => {
    let min = Infinity;
    let max = -Infinity;
    for (const p of list) {
      if (p.x > 0 && accept(p)) {
        min = Math.min(min, p[axis]);
        max = Math.max(max, p[axis]);
      }
    }
    return [min, max];
  };
  const middle = (range) => (range[0] + range[1]) / 2;
  const fighterReach = extent(srcPoints, () => true, 'x')[1];
  const doctorReach = extent(points, () => true, 'x')[1];
  const fighterArmY = middle(extent(srcPoints, (p) => p.x > fighterReach * 0.55 && p.x < fighterReach * 0.8, 'y'));
  const doctorArmY = middle(extent(points, (p) => p.x > doctorReach * 0.55 && p.x < doctorReach * 0.8, 'y'));
  const fighterChestHalf = extent(srcPoints, (p) => p.y > fighterArmY - 30 && p.y < fighterArmY - 20, 'x')[1];
  const doctorChestHalf = extent(points, (p) => p.y > doctorArmY - 30 && p.y < doctorArmY - 20, 'x')[1];
  const shoulderX = joint.mixamorigLeftArm.x;
  const doctorShoulderX = (shoulderX * doctorChestHalf) / fighterChestHalf;
  const armLift = fighterArmY - doctorArmY;
  const armStretch = (fighterReach - shoulderX) / (doctorReach - doctorShoulderX);

  // How far the doctor's leg centre sits from the fighter's leg bones, at four heights.
  const legBoneX = (y) => {
    const foot = joint.mixamorigLeftFoot;
    const knee = joint.mixamorigLeftLeg;
    const hip = joint.mixamorigLeftUpLeg;
    return y < knee.y ? MathUtils.mapLinear(y, foot.y, knee.y, foot.x, knee.x) : MathUtils.mapLinear(y, knee.y, hip.y, knee.x, hip.x);
  };
  const doctorLimbX = (y) => middle(extent(points, (p) => Math.abs(p.y - y) < 2, 'x'));
  const knots = [joint.mixamorigLeftFoot.y, joint.mixamorigLeftLeg.y, (joint.mixamorigLeftLeg.y + joint.mixamorigLeftUpLeg.y) / 2]
    .map((y) => [y, doctorLimbX(y) - legBoneX(y)])
    .concat([[fighterArmY - 25, doctorShoulderX - shoulderX]]);
  const inwardShift = (y) => {
    if (y <= knots[0][0]) return knots[0][1];
    for (let i = 1; i < knots.length; i++) {
      if (y <= knots[i][0]) return MathUtils.mapLinear(y, knots[i - 1][0], knots[i][0], knots[i - 1][1], knots[i][1]);
    }
    return knots[knots.length - 1][1];
  };

  for (let i = 0; i < position.count; i++) {
    const p = points[i];
    const absX = Math.abs(p.x);
    const sign = Math.sign(p.x);
    if (absX > doctorShoulderX && p.y > doctorArmY - 15) {
      // Arms: stretch along x from the shoulder and lift to the fighter's arm height.
      p.set(sign * (shoulderX + (absX - doctorShoulderX) * armStretch), p.y + armLift * MathUtils.smoothstep(absX - doctorShoulderX, 0, 8), p.z);
      v.fromBufferAttribute(normal, i);
      normal.setXYZ(i, v.x / armStretch, v.y, v.z);
    } else {
      // Torso and legs: pull in towards the fighter's bones, fading out at the centre line.
      p.x -= sign * inwardShift(p.y) * MathUtils.smoothstep(absX, 0, 6);
    }
    position.setXYZ(i, p.x, p.y, p.z);
  }
  geometry.normalizeNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  // Spatial hash of the fighter's vertices for the nearest-neighbour search.
  const grid = new Map();
  for (let i = 0; i < srcCount; i++) {
    const key = cellKey(
      Math.floor(srcPosition[i * 3] / CELL),
      Math.floor(srcPosition[i * 3 + 1] / CELL),
      Math.floor(srcPosition[i * 3 + 2] / CELL),
    );
    const bucket = grid.get(key);
    if (bucket) bucket.push(i);
    else grid.set(key, [i]);
  }

  const skinIndex = new Uint16Array(position.count * 4);
  const skinWeight = new Float32Array(position.count * 4);
  const nearestDistSq = new Float64Array(NEIGHBOURS);
  const nearestId = new Int32Array(NEIGHBOURS);
  const boneWeight = new Float64Array(body.skeleton.bones.length);
  for (let i = 0; i < position.count; i++) {
    const p = points[i];
    const cx = Math.floor(p.x / CELL);
    const cy = Math.floor(p.y / CELL);
    const cz = Math.floor(p.z / CELL);
    nearestDistSq.fill(Infinity);
    // Widen the search one shell at a time until four neighbours are found. Each pass
    // rescans the inner cells as well (so a vertex can be counted more than once), exactly
    // as the original did; the resulting weights depend on it.
    for (let reach = 1; nearestDistSq[NEIGHBOURS - 1] === Infinity && reach < 12; reach++) {
      for (let x = cx - reach; x <= cx + reach; x++) {
        for (let y = cy - reach; y <= cy + reach; y++) {
          for (let z = cz - reach; z <= cz + reach; z++) {
            const bucket = grid.get(cellKey(x, y, z));
            if (!bucket) continue;
            for (const id of bucket) {
              const dx = srcPosition[id * 3] - p.x;
              const dy = srcPosition[id * 3 + 1] - p.y;
              const dz = srcPosition[id * 3 + 2] - p.z;
              const distSq = dx * dx + dy * dy + dz * dz;
              if (distSq >= nearestDistSq[NEIGHBOURS - 1]) continue;
              let slot = NEIGHBOURS - 1;
              while (slot > 0 && nearestDistSq[slot - 1] > distSq) {
                nearestDistSq[slot] = nearestDistSq[slot - 1];
                nearestId[slot] = nearestId[slot - 1];
                slot--;
              }
              nearestDistSq[slot] = distSq;
              nearestId[slot] = id;
            }
          }
        }
      }
    }
    // Blend the neighbours' bone weights by inverse squared distance, keep the top four.
    boneWeight.fill(0);
    for (let k = 0; k < NEIGHBOURS && nearestDistSq[k] !== Infinity; k++) {
      const influence = 1 / (Math.sqrt(nearestDistSq[k]) + 0.5) ** 2;
      const id = nearestId[k];
      for (let j = 0; j < 4; j++) boneWeight[srcSkinIndex[id * 4 + j]] += srcSkinWeight[id * 4 + j] * influence;
    }
    let total = 0;
    for (let k = 0; k < 4; k++) {
      let best = 0;
      for (let b = 1; b < boneWeight.length; b++) if (boneWeight[b] > boneWeight[best]) best = b;
      skinIndex[i * 4 + k] = best;
      skinWeight[i * 4 + k] = boneWeight[best];
      total += boneWeight[best];
      boneWeight[best] = 0;
    }
    for (let k = 0; k < 4; k++) skinWeight[i * 4 + k] /= total || 1;
  }
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(skinWeight, 4));

  const material = doctorMesh.material;
  material.metalnessMap = null;
  material.metalness = 0;
  const doctor = new SkinnedMesh(geometry, material);
  doctor.name = 'Doctor';
  doctor.position.copy(body.position);
  doctor.quaternion.copy(body.quaternion);
  doctor.scale.copy(body.scale);
  doctor.castShadow = true;
  doctor.frustumCulled = false;
  body.parent.add(doctor);
  doctor.bind(body.skeleton, body.bindMatrix);
  skinned.forEach((mesh) => mesh.removeFromParent());
  rig.userData.fit = { s: scale, shM: shoulderX, shD: doctorShoulderX, armK: armStretch, dy: armLift, knots };
  return rig;
}

/** Load everything the characters need. Rejects if any FBX or the glTF fails to load. */
function loadCharacters() {
  const manager = new LoadingManager();
  // The FBX files reference FuseModel_*.png textures that are not shipped (the jpgs are
  // applied by hand in prepareFighter). Point those requests at a 1x1 transparent png.
  const blankPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  manager.setURLModifier((url) => (/FuseModel_.*\.png$/.test(url) ? blankPng : url));
  const fbxLoader = new FBXLoader(manager);
  const loadFbx = (url) => new Promise((resolve, reject) => fbxLoader.load(url, resolve, undefined, reject));
  const keys = Object.keys(ASSETS.clips);
  return Promise.all([...keys.map((key) => loadFbx(ASSETS.clips[key])), loadFbx(ASSETS.model), loadDoctorMesh()]).then((loaded) => {
    const clips = {};
    keys.forEach((key, i) => {
      clips[key] = loaded[i].animations[0];
    });
    const character = prepareFighter(loaded[keys.length]);
    normaliseTrackNames(clips);
    scaleRootMotion(character, clips);
    const doctor = buildDoctor(character, loaded[keys.length + 1]);
    return { character, doctor, clips };
  });
}

/* ------------------------------------------------------------------ */
/* Characters: actors and posing                                       */
/* ------------------------------------------------------------------ */

/**
 * Make an independent, animatable copy of a character.
 * group (placed on the deck) > ground (scale and foot offset) > rig (bones and meshes).
 * `tint` colours the shorts; the doctor has none.
 */
function createActor(source, clips, tint) {
  const rig = cloneSkinned(source);
  const group = new Group();
  const ground = new Group();
  ground.add(rig);
  group.add(ground);
  rig.traverse((node) => {
    if (node.isSkinnedMesh && node.name === 'Bottoms') {
      node.material = node.material.clone();
      node.material.color = new Color(tint).multiplyScalar(0.72);
    }
  });
  const bones = {};
  rig.traverse((node) => {
    if (node.isBone) bones[node.name] = node;
  });

  // Every clip is always "playing" but paused; the scene sets times and weights by hand.
  const mixer = new AnimationMixer(rig);
  const actions = {};
  Object.keys(clips).forEach((key) => {
    const action = mixer.clipAction(clips[key]);
    action.play();
    action.paused = true;
    action.enabled = true;
    action.setEffectiveWeight(key === 'idle' ? 1 : 0);
    action.time = 0;
    actions[key] = action;
  });
  mixer.update(0);

  const v = new Vector3();
  const boneY = (name) => (bones[name] ? v.setFromMatrixPosition(bones[name].matrixWorld).y : NaN);
  const lowestToeY = () => Math.min(boneY('mixamorigLeftToeBase'), boneY('mixamorigRightToeBase'));

  // Scale the rig so head-to-toe is 87% of FIGHTER_H, then lift it so the feet sit at y = 0.
  // Note: only the rig's world matrices are refreshed after the scale change, not its
  // parent's, so the foot offset below is measured in unscaled units. The original did the
  // same and placeActorsOnDeck() corrects the height afterwards; keep the order as it is.
  ground.scale.setScalar(1);
  rig.scale.setScalar(1);
  rig.position.y = 0;
  rig.updateMatrixWorld(true);
  const height = boneY('mixamorigHead') - lowestToeY();
  ground.scale.setScalar((STAGING.FIGHTER_H * 0.87) / Math.max(height, 0.001));
  ground.position.y = 0;
  rig.updateMatrixWorld(true);
  let lowest = Infinity;
  const p = new Vector3();
  const toes = [];
  rig.traverse((node) => {
    if (node.isBone && /Toe/i.test(node.name)) toes.push(node);
    if (node.isBone && /Toe|Foot/i.test(node.name)) {
      const y = p.setFromMatrixPosition(node.matrixWorld).y;
      if (y < lowest) lowest = y;
    }
  });
  if (isFinite(lowest)) ground.position.y = -lowest;

  return {
    group,
    ground,
    rig,
    mixer,
    actions,
    bones,
    toes,
    durations: Object.fromEntries(Object.keys(clips).map((key) => [key, clips[key].duration])),
  };
}

/** Stand each actor on the deck in the idle pose so the lowest toe touches `deckY`. */
function placeActorsOnDeck(actors, deckY) {
  const v = new Vector3();
  actors.forEach((actor) => {
    for (const key in actor.actions) {
      actor.actions[key].setEffectiveWeight(key === 'idle' ? 1 : 0);
      actor.actions[key].time = 0;
    }
    actor.mixer.update(0);
    actor.group.position.y = deckY;
    actor.group.updateMatrixWorld(true);
    let lowest = Infinity;
    actor.rig.traverse((node) => {
      if (node.isBone && /Toe/i.test(node.name)) {
        const y = v.setFromMatrixPosition(node.matrixWorld).y;
        if (y < lowest) lowest = y;
      }
    });
    if (isFinite(lowest)) actor.ground.position.y += deckY - lowest;
  });
}

/** Apply a list of { clip, weight, time } layers to an actor. */
function applyPose(actor, layers) {
  for (const key in actor.actions) actor.actions[key].setEffectiveWeight(0);
  for (const layer of layers) {
    const action = actor.actions[layer.clip];
    if (!action || layer.weight <= 0) continue;
    action.paused = true;
    action.time = Math.min(Math.max(layer.time, 0), actor.durations[layer.clip]);
    action.setEffectiveWeight(layer.weight);
  }
  actor.mixer.update(0);
}

/* ------------------------------------------------------------------ */
/* Clip timeline                                                       */
/* ------------------------------------------------------------------ */

/** 1 while the idle animation should run in real time (very start and very end), 0 while it is scrubbed. */
function idleLiveAmount(p) {
  const atStart = 1 - smoothstep(TIMELINE.IDLE_HOLD * 0.4, TIMELINE.IDLE_HOLD, p);
  const atEnd = smoothstep(TIMELINE.LOOP_FROM, Math.min(TIMELINE.LOOP_FROM + 0.02, 1), p);
  return Math.max(atStart, atEnd);
}

/** Advance the idle clock: by real time when live, by story movement when scrubbed. */
function advanceIdleClock(dt, p, idleDuration) {
  const live = idleLiveAmount(p);
  const scrubbed = (p - lastStoryP) * TIMELINE.IDLE_CYCLES * idleDuration;
  lastStoryP = p;
  idleClock += live * dt * TIMELINE.IDLE_RATE + (1 - live) * scrubbed;
}

const idleTime = (idleDuration) => wrap(idleClock, idleDuration);
const cprPoseTime = () => TIMELINE.ASSESS_T;

/**
 * Layer clip segments over the idle base. Each segment that has started takes its weight
 * from the layers below it; `out` fades a segment back out, `time` overrides the clip time.
 */
function layerSegments(actor, p, segments) {
  const layers = [{ clip: 'idle', weight: 1, time: idleTime(actor.durations.idle) }];
  for (const segment of segments) {
    if (p <= segment.from) break;
    const t = clamp01((p - segment.from) / (segment.to - segment.from));
    let weight = smoothstep(0, segment.blend || TIMELINE.BLEND_IN, t);
    if (segment.out) weight *= 1 - smoothstep(segment.out[0], segment.out[1], p);
    for (const layer of layers) layer.weight *= 1 - weight;
    layers.push({
      clip: segment.clip,
      weight,
      time: segment.time ? segment.time(p, actor) : t * actor.durations[segment.clip] * (segment.rate || 1),
    });
  }
  return layers;
}

// Red corner: idle, one kick, back to idle.
const kickerSegments = () => [
  { clip: 'kick', from: TIMELINE.KICK_FROM, to: TIMELINE.KICK_TO, out: [TIMELINE.KICK_TO, TIMELINE.KICK_TO + TIMELINE.RECOVER] },
];

// The knockout clip is entered at the moment of the hit (KO_HIT seconds in), not from its start.
const knockoutTime = (p, actor) =>
  TIMELINE.KO_HIT + clamp01((p - TIMELINE.KO_FROM) / (TIMELINE.KO_TO - TIMELINE.KO_FROM)) * (actor.durations.ko - TIMELINE.KO_HIT);

// Blue corner: idle, knocked out, then held in the receiving-CPR pose.
const fallenSegments = () => [
  { clip: 'ko', from: TIMELINE.KO_FROM, to: TIMELINE.KO_TO, time: knockoutTime, blend: TIMELINE.KO_BLEND },
  { clip: 'cprGet', from: TIMELINE.CPR_FROM, to: TIMELINE.CPR_TO, time: cprPoseTime },
];

const kickerPose = (p, actor) => layerSegments(actor, p, kickerSegments());
const fallenPose = (p, actor) => layerSegments(actor, p, fallenSegments());

// Doctor: run (looped), run-to-stop, then held in the administering-CPR pose.
const doctorPose = (p, actor) => {
  const run = clamp01((p - TIMELINE.RUN_FROM) / (TIMELINE.RUN_TO - TIMELINE.RUN_FROM));
  const layers = [{ clip: 'run', weight: 1, time: wrap(run * TIMELINE.RUN_LOOPS * actor.durations.run, actor.durations.run) }];
  if (p > TIMELINE.STOP_FROM) {
    const t = clamp01((p - TIMELINE.STOP_FROM) / (TIMELINE.STOP_TO - TIMELINE.STOP_FROM));
    const weight = smoothstep(0, 0.3, t);
    for (const layer of layers) layer.weight *= 1 - weight;
    layers.push({ clip: 'runStop', weight, time: t * actor.durations.runStop });
  }
  if (p > TIMELINE.CPR_FROM) {
    const t = clamp01((p - TIMELINE.CPR_FROM) / (TIMELINE.CPR_TO - TIMELINE.CPR_FROM));
    const weight = smoothstep(0, TIMELINE.BLEND_IN, t);
    for (const layer of layers) layer.weight *= 1 - weight;
    layers.push({ clip: 'cprGive', weight, time: cprPoseTime() });
  }
  return layers;
};

/* ------------------------------------------------------------------ */
/* Drag-to-orbit controller                                            */
/* ------------------------------------------------------------------ */

/**
 * Horizontal drag turns the camera around the cage (up to half a turn each way); vertical
 * drag tilts it, but not for touch input, where vertical movement is left to page scroll.
 * Double-click recentres. Targets are eased by tick().
 */
function createOrbit(canvas, { onChange, getSize }) {
  const orbit = { yaw: 0, yawTarget: 0, pitch: 0, pitchTarget: 0, ...ORBIT_LIMITS, dragging: false, id: null, lastX: 0, lastY: 0 };
  const clampAbs = (value, limit) => Math.min(Math.max(value, -limit), limit);

  const onDown = (event) => {
    if (orbit.dragging) return;
    orbit.dragging = true;
    orbit.id = event.pointerId;
    orbit.lastX = event.clientX;
    orbit.lastY = event.clientY;
    canvas.classList.add('grabbing');
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Capture can fail for synthetic or already-released pointers; dragging still works.
    }
  };
  const onMove = (event) => {
    if (!orbit.dragging || event.pointerId !== orbit.id) return;
    const { w, h } = getSize();
    const dx = event.clientX - orbit.lastX;
    const dy = event.clientY - orbit.lastY;
    orbit.lastX = event.clientX;
    orbit.lastY = event.clientY;
    orbit.yawTarget = clampAbs(orbit.yawTarget - (dx / Math.max(w, 1)) * Math.PI, orbit.YAW_LIMIT);
    if (event.pointerType !== 'touch') orbit.pitchTarget = clampAbs(orbit.pitchTarget + (dy / Math.max(h, 1)) * 1.2, orbit.PITCH_LIMIT);
    onChange();
  };
  const onUp = (event) => {
    if (event && orbit.id !== null && event.pointerId !== orbit.id) return;
    orbit.dragging = false;
    orbit.id = null;
    canvas.classList.remove('grabbing');
  };
  const onReset = () => {
    orbit.yawTarget = 0;
    orbit.pitchTarget = 0;
    onChange();
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('lostpointercapture', onUp);
  canvas.addEventListener('dblclick', onReset);
  window.addEventListener('pointerup', onUp);

  orbit.dispose = () => {
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onUp);
    canvas.removeEventListener('lostpointercapture', onUp);
    canvas.removeEventListener('dblclick', onReset);
    window.removeEventListener('pointerup', onUp);
  };
  orbit.tick = () => {
    orbit.yaw += (orbit.yawTarget - orbit.yaw) * 0.12;
    orbit.pitch += (orbit.pitchTarget - orbit.pitch) * 0.12;
  };
  return orbit;
}

/* ------------------------------------------------------------------ */
/* The scene                                                           */
/* ------------------------------------------------------------------ */

export class CageScene {
  /**
   * @param {HTMLCanvasElement} canvas  sized by CSS; the scene reads its box on resize()
   * @param {{ reduced?: boolean, coarse?: boolean }} [options]
   *   reduced: no animation loop; frames are drawn only on load, resize and drag.
   *   coarse: small-screen quality tier (no antialiasing, no shadows, fewer dust motes).
   * Throws if a WebGL context cannot be created (the original did not guard this either).
   */
  constructor(canvas, { reduced = false, coarse = false } = {}) {
    this._frame = (now) => {
      this.rafId = 0;
      if (this.running) {
        this.rafId = requestAnimationFrame(this._frame);
        if (this.visible()) this.render(now);
      }
    };

    this.canvas = canvas;
    this.reduced = reduced;
    this.coarse = coarse;
    this.deckTop = RING.DECK_TOP;
    this.mocap = null; // { A: red fighter, B: blue fighter, D: doctor } once loaded
    this.W = 0;
    this.H = 0;
    this.wide = false;
    this.aimX = 0;
    this.aimY = 0;
    this.storyTarget = 0;
    this.storyP = 0;
    this.impactDone = false;
    this.shake = 0;
    this.spkLife = 0;
    this.docFoot = 0;
    this.lastNow = performance.now();
    this.started = performance.now();
    this.lastInteract = performance.now();
    this.spinAngle = 0;
    this.running = false;
    this.rafId = 0;
    this.onScreen = true;
    this.tabVisible = true;
    this._tmp = new Array(4);
    this._v = new Vector3();
    /** Called once the characters and their textures are ready and a frame has been drawn. */
    this.onReady = undefined;
    /** Called with the error if the characters fail to load; the empty arena keeps rendering. */
    this.onError = undefined;

    this.scene = new Scene();
    this.scene.fog = new FogExp2(0x04060a, 0.028);
    this.camera = new PerspectiveCamera(40, 1, 0.1, 300);
    this.renderer = new WebGLRenderer({ canvas, antialias: !coarse, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0, 0);
    this.renderer.outputEncoding = sRGBEncoding;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.86;
    this.renderer.physicallyCorrectLights = true;
    if (!coarse) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = PCFSoftShadowMap;
    }

    const { ring, door } = buildArena(this.scene);
    this.ring = ring;
    this.door = door;
    this.lights = buildLights(this.scene, { castShadows: !coarse });
    this.particles = buildParticles(this.scene, { coarse });
    this.orbit = createOrbit(canvas, {
      getSize: () => ({ w: this.W, h: this.H }),
      onChange: () => {
        this.lastInteract = performance.now();
        if (!this.reduced) return this.kick();
        // No loop to ease the camera in this mode, so it goes straight to where the drag points.
        this.orbit.yaw = this.orbit.yawTarget;
        this.orbit.pitch = this.orbit.pitchTarget;
        return this.render(performance.now());
      },
    });

    this._onResize = () => {
      this.resize();
      if (this.reduced) this.render(performance.now());
    };
    this._onVisibility = () => {
      this.tabVisible = !document.hidden;
      this.setPaused(!this.visible());
      if (this.visible()) this.kick();
    };
    this._onContextLost = (event) => {
      event.preventDefault();
      this.running = false;
    };
    this._onContextRestored = () => {
      this.resize();
      this.pausedAt = 0;
      // Reduced motion, or motion paused by the visitor: redraw the one frame and leave the loop stopped.
      if (this.reduced) {
        this.render(performance.now());
        return;
      }
      this.running = true;
      this.kick();
    };
    window.addEventListener('resize', this._onResize, { passive: true });
    document.addEventListener('visibilitychange', this._onVisibility);
    canvas.addEventListener('webglcontextlost', this._onContextLost, false);
    canvas.addEventListener('webglcontextrestored', this._onContextRestored, false);
    // Stop drawing while the canvas is scrolled out of view.
    this._io = new IntersectionObserver(
      (entries) => {
        this.onScreen = entries[0].isIntersecting;
        this.setPaused(!this.visible());
      },
      { threshold: 0.01 },
    );
    this._io.observe(canvas);
    this.pausedAt = 0;
  }

  visible() {
    return this.onScreen && this.tabVisible;
  }

  /** Keep the scene clock (used for the slow camera sway) from jumping across a pause. */
  setPaused(paused) {
    if (paused) {
      if (!this.pausedAt) this.pausedAt = performance.now();
    } else if (this.pausedAt) {
      this.started += performance.now() - this.pausedAt;
      this.pausedAt = 0;
    }
  }

  /** Set the story progress target (0..1). The scene eases towards it; reduced motion jumps. */
  story(p) {
    if (p !== this.storyTarget) this.lastInteract = performance.now();
    this.storyTarget = p;
    if (this.reduced) this.storyP = p;
  }

  /** Pointer position over the canvas, -1..1 on each axis; nudges the camera slightly. */
  aim(x, y) {
    this.aimX = x;
    this.aimY = y;
    this.lastInteract = performance.now();
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    this.W = box.width;
    this.H = box.height;
    this.wide = this.W > 900;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.coarse ? 1.5 : 1.75));
    this.renderer.setSize(this.W, this.H, false);
    this.camera.aspect = this.W / Math.max(this.H, 1);
    this.camera.fov = this.wide ? CAMERA.fov : CAMERA.fov + 9;
    this.camera.updateProjectionMatrix();
    this.ring.rotation.y = 0;
    this.ring.position.set(0, 0, this.wide ? 0 : -0.8);
  }

  /** Size the renderer, start loading the characters and start the render loop. */
  start() {
    this.resize();
    this.started = performance.now();
    loadCharacters()
      .then(async ({ character, doctor, clips }) => {
        this.mocap = {
          A: createActor(character, clips, RED_CORNER),
          B: createActor(character, clips, BLUE_CORNER),
          D: createActor(doctor, clips),
        };
        this.ring.add(this.mocap.A.group, this.mocap.B.group, this.mocap.D.group);
        placeActorsOnDeck([this.mocap.A, this.mocap.B, this.mocap.D], this.deckTop);
        await (character.userData.texturesReady || Promise.resolve());
        this.render(performance.now());
        this.onReady?.();
        this.kick();
      })
      .catch((error) => {
        console.warn('Characters failed to load; the arena renders without them.', error);
        this.onError?.(error);
      });
    if (this.reduced) {
      // One still frame of the empty arena, 1.9 s into the camera sway; no loop.
      this.render(this.started + 1900);
      return;
    }
    this.running = true;
    this.kick();
  }

  /** (Re)schedule the next animation frame. Does nothing unless the loop is running. */
  kick() {
    if (!this.running) return;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame(this._frame);
  }

  /** The kick lands: sparks, a light flash and a camera shake at the point of contact. */
  spawnImpact(x, y, z) {
    const { SPK, spkPos, spkVel } = this.particles;
    this.shake = 1;
    this.spkLife = 1;
    this.lights.impact.intensity = 90;
    for (let i = 0; i < SPK; i++) {
      spkPos[i * 3] = x;
      spkPos[i * 3 + 1] = y;
      spkPos[i * 3 + 2] = z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = 0.03 + Math.random() * 0.11;
      spkVel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      spkVel[i * 3 + 1] = Math.cos(phi) * speed + 0.02;
      spkVel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
  }

  /**
   * Where the fallen fighter is moved to for treatment: the spot where the knockout clip
   * ends, corrected for where the receiving-CPR clip begins, so the body does not jump
   * when one clip hands over to the other.
   */
  cprAnchor() {
    const { FIGHT_GAP, B_Z, B_RY } = STAGING;
    const scale = this.mocap.B.ground.scale.x;
    const offsets = clipMeta.clipOffset;
    const ends = clipMeta.clipEnd;
    let ax = FIGHT_GAP;
    let az = B_Z;
    if (offsets && ends && offsets.cprGet && ends.ko) {
      const cos = Math.cos(B_RY);
      const sin = Math.sin(B_RY);
      const rotate = (x, z) => ({ x: x * cos + z * sin, z: -x * sin + z * cos });
      const koEnd = rotate(ends.ko.x * scale, ends.ko.z * scale);
      const cprStart = rotate(offsets.cprGet.x * scale, offsets.cprGet.z * scale);
      ax = FIGHT_GAP + koEnd.x - cprStart.x;
      az = B_Z + koEnd.z - cprStart.z;
    }
    return { ax, az };
  }

  /** Place the three characters and the gate for story progress `p`. */
  stageCharacters(p) {
    const { FIGHT_GAP, B_Z, B_RY, DOC_GATE_R, DOC_ARC_IN, GATE_ANGLE } = STAGING;
    const { A, B, D } = this.mocap;
    const deck = this.deckTop;

    A.group.position.set(-FIGHT_GAP, deck, -0.29);
    A.group.rotation.y = Math.PI / 2;

    const { ax, az } = this.cprAnchor();
    const toAnchor = smoothstep(TIMELINE.CPR_FROM, TIMELINE.CPR_FROM + (TIMELINE.CPR_TO - TIMELINE.CPR_FROM) * TIMELINE.BLEND_IN, p);
    B.group.position.set(MathUtils.lerp(FIGHT_GAP, ax, toAnchor), deck, MathUtils.lerp(B_Z, az, toAnchor));
    B.group.rotation.y = B_RY;

    // The doctor runs a quadratic Bezier: outside the gate > just inside the gate > the patient.
    const gateX = Math.sin(GATE_ANGLE) * DOC_GATE_R;
    const gateZ = Math.cos(GATE_ANGLE) * DOC_GATE_R;
    const run = smoothstep(TIMELINE.RUN_FROM, TIMELINE.STOP_TO, p);
    const eased = run * run * (3 - 2 * run);

    // Keep the doctor's lowest toe on the deck while running; release once treatment starts.
    if (p < TIMELINE.CPR_FROM && D.toes.length) {
      let lowest = Infinity;
      for (const toe of D.toes) {
        const y = this._v.setFromMatrixPosition(toe.matrixWorld).y;
        if (y < lowest) lowest = y;
      }
      if (isFinite(lowest)) this.docFoot += (deck - lowest) * 0.4;
    } else this.docFoot *= 0.82;

    const apothem = RING.R * Math.cos(Math.PI / 8);
    const insideX = Math.sin(GATE_ANGLE) * (apothem - DOC_ARC_IN);
    const insideZ = Math.cos(GATE_ANGLE) * (apothem - DOC_ARC_IN);
    const t = eased;
    const u = 1 - t;
    D.group.position.set(
      u * u * gateX + 2 * u * t * insideX + t * t * ax,
      deck + this.docFoot,
      u * u * gateZ + 2 * u * t * insideZ + t * t * az,
    );
    // Face along the path, then turn to the treatment heading while slowing to a stop.
    const heading = Math.atan2(u * (insideX - gateX) + t * (ax - insideX), u * (insideZ - gateZ) + t * (az - insideZ));
    const settle = smoothstep(TIMELINE.STOP_FROM, TIMELINE.CPR_FROM, p);
    let turn = B_RY - heading;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    D.group.rotation.y = heading + turn * settle;
    D.group.visible = p >= TIMELINE.RUN_FROM;

    this.updateDoor(p);
  }

  updateDoor(p) {
    if (!this.door) return;
    const open = smoothstep(DOOR.OPEN_FROM, DOOR.OPEN_TO, p) - smoothstep(DOOR.SHUT_FROM, DOOR.SHUT_TO, p);
    this.door.rotation.y = this.door.userData.closedY + ((DOOR.SWING_DEG * Math.PI) / 180) * open;
  }

  /** Advance the scene one step and draw it. `now` is a performance.now() style timestamp. */
  render(now) {
    const elapsed = (now - this.started) / 1000;
    const dt = Math.min((now - this.lastNow) / 1000, 0.05);
    this.storyP += (this.storyTarget - this.storyP) * (this.reduced ? 1 : 0.1);
    const p = this.storyP;
    const treatment = smoothstep(0.5, 0.7, p);

    if (this.mocap) {
      advanceIdleClock(dt, p, this.mocap.A.durations.idle);
      applyPose(this.mocap.A, kickerPose(p, this.mocap.A));
      applyPose(this.mocap.B, fallenPose(p, this.mocap.B));
      applyPose(this.mocap.D, doctorPose(p, this.mocap.D));
      this.stageCharacters(p);
    }

    // The coloured rim lights give way to a brighter neutral fill as treatment begins.
    const lights = this.lights;
    lights.rimRed.intensity = lights.BASE_RED * (1 - treatment * 0.85);
    lights.rimCyan.intensity = lights.BASE_CYAN * (1 - treatment * 0.85);
    lights.fill.intensity = 0.35 + treatment * 0.3;

    // Fire the impact once each time the story crosses the moment of contact.
    if (this.mocap && p >= TIMELINE.KO_FROM && !this.impactDone) {
      this.impactDone = true;
      const { A } = this.mocap;
      A.group.updateMatrixWorld(true);
      const foot = this._v
        .setFromMatrixPosition(A.bones.mixamorigRightFoot.matrixWorld)
        .add(new Vector3().setFromMatrixPosition(A.bones.mixamorigRightToeBase.matrixWorld))
        .multiplyScalar(0.5);
      lights.impact.position.copy(foot);
      this.spawnImpact(foot.x, foot.y, foot.z);
    }
    if (p < TIMELINE.KO_FROM - 0.02) this.impactDone = false;

    const { SPK, spkPos, spkVel, sparks, dust, DUST } = this.particles;
    if (this.spkLife > 0) {
      this.spkLife -= 0.022;
      for (let i = 0; i < SPK; i++) {
        spkPos[i * 3] += spkVel[i * 3];
        spkPos[i * 3 + 1] += spkVel[i * 3 + 1];
        spkPos[i * 3 + 2] += spkVel[i * 3 + 2];
        spkVel[i * 3 + 1] -= 0.0035;
      }
      sparks.geometry.attributes.position.needsUpdate = true;
      sparks.material.opacity = Math.max(this.spkLife, 0);
    }
    lights.impact.intensity *= 0.88;
    this.shake = Math.max(0, this.shake - 0.045);

    // Dust drifts upwards and wraps at 9 m.
    const dustPositions = dust.geometry.attributes.position.array;
    for (let i = 0; i < DUST; i++) {
      dustPositions[i * 3 + 1] += 0.0016;
      if (dustPositions[i * 3 + 1] > 9) dustPositions[i * 3 + 1] = 0;
    }
    dust.geometry.attributes.position.needsUpdate = true;

    // Camera: keyframed distance / elevation / target, plus drag orbit, idle spin, sway and aim.
    const key = sampleKeyframes(CAMERA_KEYFRAMES, p, this._tmp);
    this.orbit.tick();
    if (!this.reduced) {
      const idleFor = (now - this.lastInteract) / 1000;
      if (idleFor > IDLE_ORBIT.IDLE_S) {
        const ramp = clamp01((idleFor - IDLE_ORBIT.IDLE_S) / IDLE_ORBIT.RAMP_S);
        this.spinAngle += IDLE_ORBIT.SPEED * ramp * dt;
      } else if (this.spinAngle !== 0) {
        // Ease back to the nearest whole turn so the view returns to the keyframed angle.
        const rest = Math.round(this.spinAngle / (2 * Math.PI)) * 2 * Math.PI;
        this.spinAngle += (rest - this.spinAngle) * 0.06;
        if (Math.abs(this.spinAngle - rest) < 1e-4) this.spinAngle = 0;
      }
    }
    const dragAmount = Math.min(Math.abs(this.orbit.yaw) + Math.abs(this.orbit.pitch), 1);
    const yaw = Math.sin(elapsed * 0.05) * 0.11 * (1 - dragAmount) + this.aimX * 0.08 + this.orbit.yaw + this.spinAngle;
    const distance = key[0] * (this.wide ? 1 : 1.18);
    const targetX = this.ring.position.x + (this.wide ? key[2] : key[2] * 0.4);
    const targetY = this.deckTop + key[3];
    const elevation = Math.min(Math.max(key[1] + this.orbit.pitch * 57.2958, this.orbit.MIN_ELEV), this.orbit.MAX_ELEV);
    const cameraY = targetY + Math.tan((elevation * Math.PI) / 180) * distance - this.aimY * 0.5;
    const jitter = this.shake * 0.09;
    this.camera.position.set(
      this.ring.position.x + Math.sin(yaw) * distance + (Math.random() - 0.5) * jitter,
      cameraY + (Math.random() - 0.5) * jitter,
      Math.cos(yaw) * distance + this.ring.position.z,
    );
    this.camera.lookAt(targetX, targetY, this.ring.position.z);

    this.lastNow = now;
    this.renderer.render(this.scene, this.camera);
  }

  /** Internals for tests and tooling. */
  debug() {
    return {
      storyP: this.storyP,
      storyTarget: this.storyTarget,
      mocap: this.mocap,
      camera: this.camera,
      orbit: this.orbit,
      scene: this.scene,
      deckTop: this.deckTop,
      idleClock,
    };
  }

  /** Stop the loop and release listeners and the renderer. Scene resources are not freed individually. */
  dispose() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this._io.disconnect();
    this.orbit.dispose();
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.canvas.removeEventListener('webglcontextlost', this._onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this._onContextRestored);
    this.renderer.dispose();
  }
}

export default CageScene;
