import * as THREE from 'three';
import { MuscleGroupId } from '../utils/exercises';

export interface BodyModelHandle {
  root: THREE.Group;
  muscleGroups: Record<MuscleGroupId, THREE.Group>;
  muscleMaterials: Record<MuscleGroupId, THREE.MeshPhysicalMaterial>;
  pickables: THREE.Object3D[];
  dispose: () => void;
}

/**
 * Generates a crisp procedural calibration ring texture for the pedestal top.
 */
function createPedestalDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 240);
    grad.addColorStop(0, '#1B2138');
    grad.addColorStop(0.65, '#101424');
    grad.addColorStop(1, '#090C16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric telemetry rings
    [76, 128, 178, 214, 232].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle =
        idx === 3 ? 'rgba(91,124,255,0.52)' : 'rgba(148,163,184,0.16)';
      ctx.lineWidth = idx === 3 ? 2.5 : 1.2;
      ctx.stroke();
    });

    // Degree tick marks around outer calibration track
    for (let i = 0; i < 72; i++) {
      const angle = (i / 72) * Math.PI * 2;
      const isMajor = i % 9 === 0;
      const r0 = isMajor ? 192 : 204;
      const r1 = 212;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
      ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
      ctx.strokeStyle = isMajor
        ? 'rgba(124,155,255,0.75)'
        : 'rgba(148,163,184,0.28)';
      ctx.lineWidth = isMajor ? 2.4 : 1;
      ctx.stroke();
    }

    // Cardinal FRONT / BACK markers
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(199,208,224,0.62)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FRONT', cx, cy + 156);
    ctx.save();
    ctx.translate(cx, cy - 156);
    ctx.rotate(Math.PI);
    ctx.fillText('BACK', 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      8,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(0,0,0,0.65)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBeveledPlate(
  pts: Array<[number, number]>,
  depth: number,
  bevelSize = 0.016,
  bevelThickness = 0.016
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

/**
 * Builds an anatomically sculpted, articulated 3D athletic physique grounded
 * flush on a bevelled hexagonal Liftoff-style pedestal (`y = 0`).
 * Every selectable muscle group sits on layer `1` for clean, fast raycasting.
 */
export function buildBodyModel(maxAnisotropy: number): BodyModelHandle {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // --- Shared Structural Materials (high roughness contrast vs sculpted muscle plates) ---
  const chassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1f32,
      roughness: 0.72,
      metalness: 0.16,
    })
  );
  const jointMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262d46,
      roughness: 0.34,
      metalness: 0.78,
    })
  );
  const headMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x20273e,
      roughness: 0.42,
      metalness: 0.22,
      clearcoat: 0.28,
      clearcoatRoughness: 0.45,
    })
  );
  const visorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x5b7cff,
      emissive: 0x2b42a8,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.9,
      clearcoat: 1.0,
    })
  );

  // --- 10 Interactive Muscle Materials ---
  const muscleIds: MuscleGroupId[] = [
    'chest',
    'shoulders',
    'biceps',
    'core',
    'quads',
    'upperBack',
    'lowerBack',
    'glutes',
    'hamstrings',
    'calves',
  ];

  const muscleMaterials = {} as Record<MuscleGroupId, THREE.MeshPhysicalMaterial>;
  const muscleGroups = {} as Record<MuscleGroupId, THREE.Group>;
  const pickables: THREE.Object3D[] = [];

  for (const id of muscleIds) {
    muscleMaterials[id] = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b4466,
        emissive: 0x000000,
        emissiveIntensity: 0.18,
        roughness: 0.36,
        metalness: 0.14,
        clearcoat: 0.38,
        clearcoatRoughness: 0.36,
      })
    );
    const grp = new THREE.Group();
    grp.name = `muscle_${id}`;
    grp.userData.muscleId = id;
    muscleGroups[id] = grp;
  }

  const addBaseMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    rot: [number, number, number] = [0, 0, 0],
    scale: [number, number, number] = [1, 1, 1]
  ) => {
    const m = new THREE.Mesh(trackGeo(geo), mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    m.scale.set(scale[0], scale[1], scale[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };

  const addMusclePart = (
    id: MuscleGroupId,
    geo: THREE.BufferGeometry,
    pos: [number, number, number],
    rot: [number, number, number] = [0, 0, 0],
    scale: [number, number, number] = [1, 1, 1]
  ) => {
    const m = new THREE.Mesh(trackGeo(geo), muscleMaterials[id]);
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    m.scale.set(scale[0], scale[1], scale[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    m.layers.enable(1);
    m.userData.muscleId = id;
    muscleGroups[id].add(m);
    pickables.push(m);
    return m;
  };

  // --- Grounded Calibration Pedestal (bottom flush at y = 0) ---
  const pedHeight = 0.085;
  const pedBaseGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.76, pedHeight, 12));
  const pedBaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f1320,
      roughness: 0.42,
      metalness: 0.68,
    })
  );
  const pedBase = new THREE.Mesh(pedBaseGeo, pedBaseMat);
  pedBase.position.y = pedHeight / 2;
  pedBase.receiveShadow = true;
  root.add(pedBase);

  const dialTex = createPedestalDialTexture(maxAnisotropy);
  textures.push(dialTex);
  const dialTopGeo = trackGeo(new THREE.CircleGeometry(0.64, 48));
  const dialTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: dialTex,
      roughness: 0.55,
      metalness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const dialTop = new THREE.Mesh(dialTopGeo, dialTopMat);
  dialTop.rotation.x = -Math.PI / 2;
  dialTop.position.y = pedHeight + 0.002;
  dialTop.receiveShadow = true;
  root.add(dialTop);

  // Subtle glowing accent rim ring around pedestal edge
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.665, 0.009, 12, 64));
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c9bff,
      emissive: 0x5b7cff,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.85,
    })
  );
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = pedHeight - 0.004;
  root.add(rim);

  // Soft contact shadow directly beneath the feet
  const shadowTex = createContactShadowTexture();
  textures.push(shadowTex);
  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.95, 0.95)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      })
    )
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = pedHeight + 0.004;
  root.add(contactShadow);

  // Offset figure so feet rest flush on top of the pedestal
  const Y0 = pedHeight;

  // --- Base Anatomical Frame ---
  // Head & Neck
  addBaseMesh(new THREE.SphereGeometry(0.118, 28, 24), headMat, [0, Y0 + 1.66, 0.01], [0, 0, 0], [0.88, 1.12, 0.96]);
  // Sculpted jaw / chin
  addBaseMesh(new THREE.CylinderGeometry(0.088, 0.058, 0.08, 16), headMat, [0, Y0 + 1.56, 0.032], [0.15, 0, 0], [0.95, 1, 0.85]);
  // Sleek athletic brow visor strip (distinguishes Front instantly)
  addBaseMesh(new THREE.BoxGeometry(0.145, 0.022, 0.038), visorMat, [0, Y0 + 1.665, 0.105], [0, 0, 0]);
  // Neck + Sternum collar
  addBaseMesh(new THREE.CylinderGeometry(0.06, 0.072, 0.13, 18), chassisMat, [0, Y0 + 1.485, 0.0], [0, 0, 0]);
  // Clavicle metal bridge
  addBaseMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 12), jointMat, [0, Y0 + 1.41, 0.038], [0, 0, Math.PI / 2]);

  // Ribcage & Abdominal Core Frame
  addBaseMesh(new THREE.CylinderGeometry(0.178, 0.132, 0.42, 20), chassisMat, [0, Y0 + 1.18, 0.0], [0, 0, 0], [1.18, 1, 0.72]);
  // Pelvis / Waist Core
  addBaseMesh(new THREE.CylinderGeometry(0.136, 0.148, 0.16, 20), chassisMat, [0, Y0 + 0.91, 0.0], [0, 0, 0], [1.16, 1, 0.74]);
  // Spine metal ridge
  addBaseMesh(new THREE.BoxGeometry(0.026, 0.44, 0.022), jointMat, [0, Y0 + 1.17, -0.108]);

  // Symmetric Left / Right Base Limbs (Arms, Hands, Thighs, Shins, Feet)
  for (const side of [-1, 1] as const) {
    // Shoulder socket joint
    addBaseMesh(new THREE.SphereGeometry(0.065, 16, 14), jointMat, [side * 0.245, Y0 + 1.36, 0.0]);
    // Upper arm bone core
    addBaseMesh(new THREE.CylinderGeometry(0.052, 0.044, 0.29, 14), chassisMat, [side * 0.275, Y0 + 1.2, 0.0], [0, 0, side * 0.12]);
    // Elbow joint ring
    addBaseMesh(new THREE.SphereGeometry(0.042, 14, 12), jointMat, [side * 0.295, Y0 + 1.045, -0.005]);
    // Forearm tapered silhouette
    addBaseMesh(new THREE.CylinderGeometry(0.048, 0.032, 0.28, 14), chassisMat, [side * 0.312, Y0 + 0.9, 0.015], [-0.08, 0, side * 0.06]);
    // Hand / Fist
    addBaseMesh(new THREE.BoxGeometry(0.052, 0.075, 0.044), headMat, [side * 0.326, Y0 + 0.74, 0.026], [0, 0, side * 0.08]);

    // Hip joint ring
    addBaseMesh(new THREE.SphereGeometry(0.072, 14, 12), jointMat, [side * 0.112, Y0 + 0.85, 0.0]);
    // Thigh structural core
    addBaseMesh(new THREE.CylinderGeometry(0.082, 0.058, 0.42, 16), chassisMat, [side * 0.118, Y0 + 0.65, 0.0], [0, 0, side * -0.03]);
    // Knee joint cap
    addBaseMesh(new THREE.SphereGeometry(0.056, 14, 12), jointMat, [side * 0.122, Y0 + 0.44, 0.015]);
    // Lower leg / Shin
    addBaseMesh(new THREE.CylinderGeometry(0.056, 0.038, 0.38, 16), chassisMat, [side * 0.124, Y0 + 0.24, 0.0]);
    // Ankle joint
    addBaseMesh(new THREE.SphereGeometry(0.036, 12, 10), jointMat, [side * 0.124, Y0 + 0.06, 0.0]);
    // Grounded Athletic Boot / Foot (bottom flush at y = Y0)
    addBaseMesh(
      createBeveledPlate(
        [
          [-0.042, 0.0],
          [0.042, 0.0],
          [0.048, 0.16],
          [-0.048, 0.16],
        ],
        0.048,
        0.012,
        0.012
      ),
      headMat,
      [side * 0.124, Y0 + 0.03, 0.058],
      [Math.PI / 2, 0, side * -0.06]
    );
  }

  // --- Sculpted Selectable Muscle Groups (10 Anatomical Zones) ---

  // 1. CHEST (twin sculpted pectoral bevel plates)
  for (const side of [-1, 1] as const) {
    const pecGeo = createBeveledPlate(
      [
        [0, 0.0],
        [side * 0.145, 0.015],
        [side * 0.168, 0.105],
        [side * 0.118, 0.155],
        [0, 0.138],
      ],
      0.048,
      0.02,
      0.02
    );
    addMusclePart('chest', pecGeo, [side * 0.092, Y0 + 1.305, 0.102], [0.06, side * 0.22, 0]);
  }

  // 2. SHOULDERS (3-head deltoid armor caps wrapped front/side/rear)
  for (const side of [-1, 1] as const) {
    addMusclePart(
      'shoulders',
      new THREE.SphereGeometry(0.088, 20, 18),
      [side * 0.258, Y0 + 1.365, 0.0],
      [0, 0, side * 0.24],
      [0.92, 1.18, 0.94]
    );
    // Anterior/lateral delt cap
    addMusclePart(
      'shoulders',
      new THREE.CapsuleGeometry(0.042, 0.065, 8, 12),
      [side * 0.246, Y0 + 1.345, 0.045],
      [0.12, 0, side * 0.2]
    );
    // Posterior delt cap
    addMusclePart(
      'shoulders',
      new THREE.CapsuleGeometry(0.04, 0.058, 8, 12),
      [side * 0.244, Y0 + 1.348, -0.048],
      [-0.12, 0, side * 0.2]
    );
  }

  // 3. ARMS (Biceps + Triceps sculpted muscle bellies)
  for (const side of [-1, 1] as const) {
    // Bicep peak (front)
    addMusclePart(
      'biceps',
      new THREE.CapsuleGeometry(0.036, 0.12, 8, 14),
      [side * 0.278, Y0 + 1.2, 0.042],
      [0.05, 0, side * 0.12],
      [1.0, 1.0, 1.15]
    );
    // Tricep horseshoe (back)
    addMusclePart(
      'biceps',
      new THREE.CapsuleGeometry(0.038, 0.13, 8, 14),
      [side * 0.28, Y0 + 1.205, -0.04],
      [-0.04, 0, side * 0.12],
      [1.05, 1.0, 1.08]
    );
  }

  // 4. CORE & ABS (6-pack segmented bevel plates + side obliques)
  const abRows = [
    { y: 1.165, w: 0.062, h: 0.062 },
    { y: 1.082, w: 0.058, h: 0.06 },
    { y: 0.998, w: 0.052, h: 0.064 },
  ];
  for (const row of abRows) {
    for (const side of [-1, 1] as const) {
      addMusclePart(
        'core',
        createBeveledPlate(
          [
            [-row.w / 2, -row.h / 2],
            [row.w / 2, -row.h / 2],
            [row.w / 2, row.h / 2],
            [-row.w / 2, row.h / 2],
          ],
          0.03,
          0.012,
          0.014
        ),
        [side * 0.044, Y0 + row.y, 0.114],
        [0.04, side * 0.1, 0]
      );
    }
  }
  // Obliques
  for (const side of [-1, 1] as const) {
    addMusclePart(
      'core',
      new THREE.CapsuleGeometry(0.036, 0.15, 8, 12),
      [side * 0.136, Y0 + 1.06, 0.052],
      [0.08, 0, side * -0.18],
      [0.95, 1, 0.85]
    );
  }

  // 5. QUADS (twin sculpted teardrop thighs — rectus femoris + vastus lateralis)
  for (const side of [-1, 1] as const) {
    addMusclePart(
      'quads',
      new THREE.CapsuleGeometry(0.052, 0.25, 10, 16),
      [side * 0.116, Y0 + 0.655, 0.056],
      [0.05, 0, side * -0.04],
      [1.05, 1.0, 0.92]
    );
    addMusclePart(
      'quads',
      new THREE.CapsuleGeometry(0.046, 0.21, 8, 14),
      [side * 0.162, Y0 + 0.67, 0.025],
      [0.04, 0, side * -0.1],
      [0.92, 1.0, 1.0]
    );
  }

  // 6. UPPER BACK (wide V-taper Lats + Trapezius diamond)
  addMusclePart(
    'upperBack',
    createBeveledPlate(
      [
        [0, 0.14],
        [-0.14, 0.04],
        [-0.08, -0.06],
        [0, -0.12],
        [0.08, -0.06],
        [0.14, 0.04],
      ],
      0.036,
      0.016,
      0.016
    ),
    [0, Y0 + 1.38, -0.098],
    [-0.14, 0, 0]
  );
  for (const side of [-1, 1] as const) {
    addMusclePart(
      'upperBack',
      createBeveledPlate(
        [
          [0, 0.12],
          [side * 0.165, 0.14],
          [side * 0.135, -0.04],
          [side * 0.058, -0.14],
          [0, -0.1],
        ],
        0.042,
        0.018,
        0.018
      ),
      [side * 0.105, Y0 + 1.24, -0.095],
      [-0.06, side * -0.24, 0]
    );
  }

  // 7. LOWER BACK (twin erector spinae ridges framing lumbar spine)
  for (const side of [-1, 1] as const) {
    addMusclePart(
      'lowerBack',
      new THREE.CapsuleGeometry(0.038, 0.16, 8, 12),
      [side * 0.062, Y0 + 1.045, -0.092],
      [-0.05, 0, side * 0.08],
      [1.08, 1.0, 0.78]
    );
  }

  // 8. GLUTES (sculpted gluteus maximus contours)
  for (const side of [-1, 1] as const) {
    addMusclePart(
      'glutes',
      new THREE.SphereGeometry(0.092, 20, 16),
      [side * 0.094, Y0 + 0.865, -0.078],
      [0, 0, 0],
      [1.06, 0.98, 0.96]
    );
  }

  // 9. HAMSTRINGS (twin posterior thigh bellies)
  for (const side of [-1, 1] as const) {
    addMusclePart(
      'hamstrings',
      new THREE.CapsuleGeometry(0.048, 0.22, 10, 14),
      [side * 0.118, Y0 + 0.64, -0.056],
      [-0.04, 0, side * -0.03],
      [1.02, 1.0, 0.95]
    );
    addMusclePart(
      'hamstrings',
      new THREE.CapsuleGeometry(0.038, 0.18, 8, 12),
      [side * 0.155, Y0 + 0.65, -0.038],
      [-0.03, 0, side * -0.06],
      [0.88, 1.0, 0.92]
    );
  }

  // 10. CALVES (twin gastrocnemius diamond bellies)
  for (const side of [-1, 1] as const) {
    addMusclePart(
      'calves',
      new THREE.CapsuleGeometry(0.038, 0.14, 8, 14),
      [side * 0.114, Y0 + 0.3, -0.044],
      [-0.06, 0, 0],
      [0.88, 1.05, 1.08]
    );
    addMusclePart(
      'calves',
      new THREE.CapsuleGeometry(0.032, 0.11, 8, 12),
      [side * 0.145, Y0 + 0.31, -0.036],
      [-0.04, 0, 0],
      [0.82, 1.0, 0.98]
    );
  }

  // Mount every muscle group onto the root hierarchy
  for (const id of muscleIds) {
    root.add(muscleGroups[id]);
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { root, muscleGroups, muscleMaterials, pickables, dispose };
}
