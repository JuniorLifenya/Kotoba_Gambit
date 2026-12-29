// src/scripts/kotoba/arena.js

import * as THREE from "three";

const TILE_COUNT = 8;
const TILE_SIZE = 2.1;
const BOARD_TOP = 0.15;

const COLORS = {
  ink: 0x292438,
  darkWood: 0x33272a,
  cream: 0xe8d8bd,
  stone: 0xb9a991,
  red: 0xd8402a,
  player: 0x08737b,
  rival: 0x6b263e,
  skin: 0xf0c8a8,
  hair: 0x241d29,
  lantern: 0xffb45c,
};

const material = (color, roughness = 0.88) =>
  new THREE.MeshStandardMaterial({ color, roughness });

function addBox(parent, size, position, mat) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    mat
  );

  mesh.position.set(...position);
  parent.add(mesh);

  return mesh;
}

// ======================================================
// 0. SURROUNDING STONE PLATFORM
// ======================================================

function createPlatform(parent) {

  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(24.8, 0.55, 24.8),
    material(COLORS.stone)
  );

  // Its upper surface is at local y = -0.205.
  platform.position.set(0, -0.48, 0);

  parent.add(platform);

}


// ======================================================
// 1. THE PHYSICAL CHESSBOARD
// ======================================================

function createBoard(parent) {

  // Thick foundation, slightly submerged in the pond.
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(18.4, 0.7, 18.4),
    material(COLORS.darkWood)
  );

  foundation.position.y = -0.35;
  parent.add(foundation);

  // Two shared materials, 64 repeated tile instances.
  const geometry = new THREE.BoxGeometry(
    TILE_SIZE - 0.045,
    0.15,
    TILE_SIZE - 0.045
  );

  const lightTiles = new THREE.InstancedMesh(
    geometry,
    material(COLORS.cream),
    32
  );

  const darkTiles = new THREE.InstancedMesh(
    geometry,
    material(COLORS.ink),
    32
  );

  const dummy = new THREE.Object3D();

  let lightIndex = 0;
  let darkIndex = 0;

  for (let row = 0; row < TILE_COUNT; row++) {

    for (let col = 0; col < TILE_COUNT; col++) {

      const x = (col - 3.5) * TILE_SIZE;
      const z = (row - 3.5) * TILE_SIZE;

      dummy.position.set(x, 0.075, z);
      dummy.updateMatrix();

      if ((row + col) % 2 === 0) {
        lightTiles.setMatrixAt(lightIndex++, dummy.matrix);
      } else {
        darkTiles.setMatrixAt(darkIndex++, dummy.matrix);
      }
    }
  }

  lightTiles.instanceMatrix.needsUpdate = true;
  darkTiles.instanceMatrix.needsUpdate = true;

  lightTiles.computeBoundingSphere();
  darkTiles.computeBoundingSphere();

  parent.add(lightTiles, darkTiles);

  // Subtle vermilion border around the actual playing surface.
  const red = material(COLORS.red);

  for (const side of [-1, 1]) {

    addBox(
      parent,
      [18.05, 0.045, 0.055],
      [0, 0.025, side * 8.95],
      red
    );

    addBox(
      parent,
      [0.055, 0.045, 18.05],
      [side * 8.95, 0.025, 0],
      red
    );
  }
}


// ======================================================
// 2. PLACEHOLDER GAME CHARACTERS
// ======================================================

function createPawn({ x, z, coat, accent, hair }) {

  const pawn = new THREE.Group();

  const coatMat = material(coat);
  const accentMat = material(accent);
  const hairMat = material(hair);
  const skinMat = material(COLORS.skin);
  const eyeMat = material(COLORS.ink);

  // Soft fake shadow.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 24),
    new THREE.MeshBasicMaterial({
      color: 0x080711,
      transparent: true,
      opacity: 0.3,
      depthWrite: false
    })
  );

  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  pawn.add(shadow);

  // Character position marker.
  const marker = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.68, 32),
    new THREE.MeshBasicMaterial({
      color: accent,
      side: THREE.DoubleSide
    })
  );

  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.025;
  pawn.add(marker);

  // Torso.
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.52, 0.92, 12),
    coatMat
  );

  body.position.y = 0.5;
  pawn.add(body);

  // Coloured collar.
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.12, 12),
    accentMat
  );

  collar.position.y = 0.87;
  pawn.add(collar);

  // Head.
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 16, 12),
    skinMat
  );

  head.position.y = 1.28;
  pawn.add(head);

  // Simplified hair.
  const hairMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 16, 10),
    hairMat
  );

  hairMesh.scale.set(1.08, 0.53, 1.05);
  hairMesh.position.y = 1.55;
  pawn.add(hairMesh);

  // Eyes.
  const eyeGeometry = new THREE.SphereGeometry(0.045, 8, 8);

  [-1, 1].forEach(side => {

    const eye = new THREE.Mesh(eyeGeometry, eyeMat);

    eye.position.set(
      side * 0.13,
      1.29,
      0.345
    );

    pawn.add(eye);

  });

  pawn.position.set(x, BOARD_TOP, z);

  // Turn the character toward the centre of the board.
  pawn.rotation.y = Math.atan2(-x, -z);

  return pawn;
}


// ======================================================
// 3. TORII — BACKGROUND LANDMARK
// ======================================================

function createTorii(parent) {

  const gate = new THREE.Group();
  gate.position.set(0, -0.205, -11);

  const red = material(COLORS.red);

  const pillarGeometry = new THREE.CylinderGeometry(
    0.22,
    0.3,
    5.2,
    10
  );

  [-3.9, 3.9].forEach(x => {

    const pillar = new THREE.Mesh(pillarGeometry, red);

    pillar.position.set(x, 2.6, 0);

    gate.add(pillar);
  });

  addBox(
    gate,
    [10, 0.38, 0.75],
    [0, 5.55, 0],
    red
  );

  addBox(
    gate,
    [9.3, 0.45, 0.85],
    [0, 5.95, 0],
    red
  );

  addBox(
    gate,
    [7.4, 0.32, 0.55],
    [0, 4.75, 0],
    red
  );

  gate.position.set(0, 0, -11);

  parent.add(gate);
}


// ======================================================
// 4. LANTERNS
// ======================================================

function createLantern(parent, x, z) {

  const lantern = new THREE.Group();
  lantern.position.set(x, -0.205, z);

  const wood = material(COLORS.darkWood);

  const glow = new THREE.MeshStandardMaterial({
    color: COLORS.lantern,
    emissive: COLORS.lantern,
    emissiveIntensity: 1.3,
    roughness: 0.6
  });

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.13, 1.7, 8),
    wood
  );

  post.position.y = 0.85;
  lantern.add(post);

  addBox(
    lantern,
    [0.5, 0.15, 0.5],
    [0, 0.12, 0],
    wood
  );

  addBox(
    lantern,
    [0.38, 0.5, 0.38],
    [0, 1.65, 0],
    glow
  );

  addBox(
    lantern,
    [0.62, 0.13, 0.62],
    [0, 1.98, 0],
    wood
  );

  lantern.position.set(x, 0, z);

  parent.add(lantern);
}


// ======================================================
// 5. CREATE THE ARENA
// ======================================================

export function createArena(scene) {

 const root = new THREE.Group();

  root.position.set(0, 0.42, -14);

  root.visible = false;

  scene.add(root);

  createPlatform(root);
  createBoard(root);
  createTorii(root);

  createLantern(root, -10.2, -5);
  createLantern(root, 10.2, -5);
  createLantern(root, -10.2, 5);
  createLantern(root, 10.2, 5);

  const player = createPawn({
    x: -4.5,
    z: 4.2,
    coat: COLORS.player,
    accent: COLORS.cream,
    hair: 0x241d29
  });

  const opponent = createPawn({
    x: 4.5,
    z: -4.2,
    coat: COLORS.rival,
    accent: COLORS.red,
    hair: 0x201b24
  });

  root.add(player, opponent);

  const actors = [
    { object: player, phase: 0 },
    { object: opponent, phase: Math.PI }
  ];

  return {

    root,
    player,
    opponent,

    setVisible(visible) {
      root.visible = visible;
    },

    update(dt, time) {

      actors.forEach(actor => {

        actor.object.position.y =
          BOARD_TOP + Math.sin(time * 1.8 + actor.phase) * 0.025;

      });

    }

  };
}