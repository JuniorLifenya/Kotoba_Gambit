
// The shared 3D stage. Each Kotoba page builds its world from here.
import * as THREE from "three";

export function createWorld(canvas, bubble) {

  const calm = matchMedia(
    '(prefers-reduced-motion:reduce)'
  ).matches;

  let view = 'welcome';


  // =====================================================
  // §1 WORLD INITIALIZATION
  // =====================================================

  const R = new THREE.WebGLRenderer({
    canvas,
    antialias: true
  });

  R.setPixelRatio(Math.min(devicePixelRatio, 1.5));

  const scene = new THREE.Scene();

  scene.background = new THREE.Color(0x141127);
  scene.fog = new THREE.Fog(0x141127, 30, 130);

  const cam = new THREE.PerspectiveCamera(
    60, 1, 0.1, 500
  );

  const mat = (color, o) =>
    new THREE.MeshBasicMaterial(
      Object.assign({ color }, o)
    );

  const add = (geo, m, x, y, z, to = scene) => {

    const o = new THREE.Mesh(geo, m);

    o.position.set(x, y, z);

    to.add(o);

    return o;

  };

  const paint = (w, h, draw) => {

    const c = document.createElement('canvas');

    c.width = w;
    c.height = h;

    draw(c.getContext('2d'));

    const t = new THREE.CanvasTexture(c);

    t.colorSpace = THREE.SRGBColorSpace;

    return t;

  };


  // =====================================================
  // §2 ENVIRONMENT: POND, MOON AND GROUND
  // =====================================================

  add(
    new THREE.CircleGeometry(9, 48),
    mat(0xfff1d6, { fog: false }),
    -28, 34, -125
  );

  add(
    new THREE.CylinderGeometry(6, 52, 30, 48, 1, true),
    mat(0x2b2650, { fog: false }),
    10, 12, -130
  );

  add(
    new THREE.CylinderGeometry(6.1, 15.4, 6.1, 48, 1, true),
    mat(0xbdb7dc, { fog: false }),
    10, 24, -130
  );

  add(
    new THREE.PlaneGeometry(600, 600),
    mat(0x0e1a30),
    0, -1, 0
  ).rotation.x = -Math.PI / 2;


  // =====================================================
  // §3 TORII GATES
  // =====================================================

  const red = mat(0xd8402a);

  const torii = (x, z, s) => {

    const g = new THREE.Group();

    [-4, 4].forEach(px => {

      add(
        new THREE.CylinderGeometry(.5, .6, 12, 10),
        red,
        px, 6, 0,
        g
      );

    });

    add(
      new THREE.BoxGeometry(13, 1, 1.2),
      red,
      0, 12, 0,
      g
    );

    add(
      new THREE.BoxGeometry(10, .7, .9),
      red,
      0, 9.6, 0,
      g
    );

    g.position.set(x, -1, z);
    g.scale.setScalar(s);

    scene.add(g);

    return g;

  };

  torii(0, -48, 1.5);

  const gates = [
    torii(-5, -22, .55),
    torii(5, -22, .55)
  ];


  // =====================================================
  // §4 CHESSBOARD
  // =====================================================

  const checker = paint(8, 8, g => {

    for (let i = 0; i < 64; i++) {

      g.fillStyle =
        (i % 8 + (i >> 3)) % 2
          ? '#2a2547'
          : '#cbb894';

      g.fillRect(i % 8, i >> 3, 1, 1);

    }

  });

  checker.magFilter = THREE.NearestFilter;

  const side = mat(0x3a1c14);

  add(
    new THREE.BoxGeometry(19.2, .8, 19.2),

    [
      side,
      side,
      mat(0xffffff, { map: checker }),
      side,
      side,
      side
    ],

    0, -.4, -14
  );


  // =====================================================
  // §5 LANTERNS
  // =====================================================

  const glow = paint(64, 64, g => {

    const r = g.createRadialGradient(
      32, 32, 0,
      32, 32, 32
    );

    r.addColorStop(0, '#ffd89a');

    r.addColorStop(
      1,
      'rgba(255,160,60,0)'
    );

    g.fillStyle = r;

    g.fillRect(0, 0, 64, 64);

  });

  [-6, -14, -22].forEach(z => {

    [-10.5, 10.5].forEach(x => {

      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glow,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );

      s.position.set(x, .8, z);

      s.scale.setScalar(3);

      scene.add(s);

    });

  });


  // =====================================================
  // §6 CHARACTER CREATION FUNCTIONS
  // =====================================================

  const doll = (colour, mark, shadow) =>

    paint(192, 256, g => {

      const dot = (x, y, r, f) => {

        g.fillStyle = f;

        g.beginPath();

        g.arc(x, y, r, 0, 7);

        g.fill();

      };

      g.fillStyle = shadow
        ? '#06050d'
        : colour;

      g.beginPath();

      g.moveTo(36, 256);

      g.quadraticCurveTo(
        36, 110,
        96, 110
      );

      g.quadraticCurveTo(
        156, 110,
        156, 256
      );

      g.fill();

      dot(
        96, 74, 66,
        shadow ? '#06050d' : '#ffe3c8'
      );

      if (!shadow) {

        dot(74, 82, 7, '#1d1a2b');

        dot(118, 82, 7, '#1d1a2b');

      }

      g.fillStyle = shadow
        ? '#7ee7e1'
        : '#fff';

      g.font = 'bold 56px serif';

      g.textAlign = 'center';

      g.fillText(mark, 96, 215);

    });


  const actor = (map, x, z) => {

    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        alphaTest: .5
      })
    );

    s.center.set(.5, 0);

    s.scale.set(3.3, 4.4, 1);

    s.position.set(x, 0, z);

    scene.add(s);

    return s;

  };


  // =====================================================
  // §7 PLAYER CHARACTERS
  // =====================================================

  const looks = {

    you: [
      doll('#00707f', '私'),
      doll('', '私', true)
    ],

    hana: [
      doll('#d8402a', '花'),
      doll('', '？', true)
    ]

  };

  const you = actor(
    looks.you[0],
    -4.5,
    -7
  );

  const hana = actor(
    looks.hana[0],
    4.5,
    -20
  );


  // =====================================================
  // §8 SENSEI ROSTER
  // =====================================================

  // Add new Senseis here.
  // Image paths refer to files inside public/.

  const SENSEI_ROSTER = [

    {
      id: "opening",

      name: "Daniel Sensei",

      kanji: "序",

      image: "/Pictures/Daniel_Sensei1.png",

      position: [-4.5, 0, -16],

      height: 4.4

    },

    {
      id: "middlegame",

      name: "Middlegame Sensei",

      kanji: "中",

      image: "/Pictures/Middlegame_Sensei.png",

      position: [0, 0, -16],

      height: 4.4

    },

    {
      id: "endgame",

      name: "Endgame Sensei",

      kanji: "終",

      image: "/Pictures/Endgame_Sensei.png",

      position: [4.5, 0, -16],

      height: 4.4

    }

  ];


  // =====================================================
  // §9 CREATE SENSEI SPRITES
  // =====================================================

  const senseis = SENSEI_ROSTER.map(sensei => {

    // Placeholder while the real image loads.

    const placeholder = doll(
      '#4b3f72',
      sensei.kanji
    );

    const sprite = actor(
      placeholder,
      sensei.position[0],
      sensei.position[2]
    );

    // Apply the complete XYZ position.

    sprite.position.set(
      ...sensei.position
    );

    // Senseis only appear in the Sensei scene.

    sprite.visible = false;

    sprite.userData.senseiId = sensei.id;

    sprite.userData.senseiName = sensei.name;

    return sprite;

  });


  // =====================================================
  // §10 LOAD SENSEI IMAGES
  // =====================================================

  const senseiLoader = new THREE.TextureLoader();

  SENSEI_ROSTER.forEach((sensei, index) => {

    senseiLoader.load(

      sensei.image,

      texture => {

        texture.colorSpace = THREE.SRGBColorSpace;

        const sprite = senseis[index];

        const previousMap = sprite.material.map;

        sprite.material.map = texture;

        sprite.material.transparent = true;

        sprite.material.alphaTest = 0.05;

        sprite.material.needsUpdate = true;

        // Maintain the original image aspect ratio.

        const aspect =
          texture.image.width / texture.image.height;

        const height = sensei.height;

        sprite.scale.set(
          height * aspect,
          height,
          1
        );

        // Dispose of the temporary placeholder texture.

        previousMap?.dispose();

      },

      undefined,

      error => {

        console.error(
          `Could not load ${sensei.name}:`,
          sensei.image,
          error
        );

      }

    );

  });


  // =====================================================
  // §11 SAKURA PARTICLES
  // =====================================================

  const pts = new Float32Array(900);

  for (let i = 0; i < 900; i += 3) {

    pts.set(
      [
        (Math.random() - .5) * 60,
        Math.random() * 24,
        14 - Math.random() * 60
      ],
      i
    );

  }

  const pg = new THREE.BufferGeometry();

  pg.setAttribute(
    'position',
    new THREE.BufferAttribute(pts, 3)
  );

  const petal = paint(32, 32, g => {

    g.fillStyle = '#ffc2d8';

    g.beginPath();

    g.ellipse(
      16, 16,
      14, 8,
      .7, 0, 7
    );

    g.fill();

  });

  scene.add(
    new THREE.Points(
      pg,
      new THREE.PointsMaterial({
        map: petal,
        size: .4,
        transparent: true,
        alphaTest: .4
      })
    )
  );


  // =====================================================
  // §12 CAMERA POSITIONS
  // =====================================================

  const POSE = {

    welcome: [
      [0, 9, 30],
      [0, 1, -14]
    ],

    demo: [
      [0, 9, 9],
      [0, -3, -14]
    ],

    sensei: [
      [0, 6, 2],
      [0, -2, -16]
    ],

    modes: [
      [0, 8, 8],
      [0, -1, -22]
    ]

  };


  // =====================================================
  // §13 CAMERA INPUT AND RESIZE
  // =====================================================

  let mx = 0;

  let last = 0;

  addEventListener(
    'pointermove',

    e => {
      mx = e.clientX / innerWidth - .5;
    },

    { passive: true }
  );


  function resize() {

    R.setSize(
      innerWidth,
      innerHeight,
      false
    );

    cam.aspect = innerWidth / innerHeight;

    cam.fov = cam.aspect < 1
      ? 74
      : 60;

    cam.updateProjectionMatrix();

  }

  addEventListener('resize', resize);


  // =====================================================
  // §14 CAMERA ANIMATION
  // =====================================================

  const pos = new THREE.Vector3(
    0, 16, 48
  );

  const look = new THREE.Vector3(
    0, 1, -14
  );

  const goalP = new THREE.Vector3();

  const goalL = new THREE.Vector3();

  const head = new THREE.Vector3();


  function tick(now) {

    requestAnimationFrame(tick);

    const dt = Math.min(
      (now - last) / 1000,
      .1
    );

    last = now;

    goalP.set(...POSE[view][0]);

    goalL.set(...POSE[view][1]);


    // Mobile camera adjustment.

    if (cam.aspect < 1) {

      goalP.sub(goalL)
        .multiplyScalar(1.25)
        .add(goalL);

    }


    const k = calm
      ? 1
      : 1 - Math.exp(-2.5 * dt);


    pos.lerp(goalP, k);

    look.lerp(goalL, k);

    cam.position.copy(pos);


    // Mouse movement and Sakura animation.

    if (!calm) {

      cam.position.x += mx * 1.5;

      for (let i = 1; i < 900; i += 3) {

        pts[i] =
          (pts[i] - dt * 1.2 + 24) % 24;

      }

      pg.attributes.position.needsUpdate = true;

    }


    cam.lookAt(look);

    cam.updateMatrixWorld();


    // Dialogue bubble positioning.

    head.set(
      4.5, 4.8, -20
    ).project(cam);

    bubble.style.left =
      Math.min(
        Math.max(
          (head.x + 1) / 2 * innerWidth,
          130
        ),
        innerWidth - 130
      ) + 'px';

    bubble.style.top =
      Math.max(
        (1 - head.y) / 2 * innerHeight,
        180
      ) + 'px';


    R.render(scene, cam);

  }


  // =====================================================
  // §15 START WORLD
  // =====================================================

  resize();

  requestAnimationFrame(tick);


  // =====================================================
  // §16 SCENE NAVIGATION
  // =====================================================

  return {

    go(name) {

      if (!POSE[name]) {

        console.warn(
          `Kotoba World: unknown scene "${name}"`
        );

        return;

      }

      view = name;


      // Player character appearance.

      const dark = name === 'welcome'
        ? 1
        : 0;

      you.material.map = looks.you[dark];

      hana.material.map = looks.hana[dark];


      // Player visibility.

      you.visible =
        name === 'welcome' ||
        name === 'demo';

      hana.visible =
        name === 'welcome' ||
        name === 'demo';


      // Sensei visibility.

      senseis.forEach(s => {

        s.visible = name === 'sensei';

      });


      // Gate visibility.

      gates.forEach(g => {

        g.visible = name === 'modes';

      });

    }

  };

}
