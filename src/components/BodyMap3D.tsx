import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw, RotateCw } from 'lucide-react';
import { buildBodyModel, BodyModelHandle } from '../three/buildBodyModel';
import { MuscleGroupId } from '../utils/exercises';

export type BodyColorMode = 'readiness' | 'rank';

export interface BodyMap3DProps {
  selectedId: MuscleGroupId;
  colorMode: BodyColorMode;
  muscleColors: Record<MuscleGroupId, string>;
  muscleLabels: Record<MuscleGroupId, string>;
  onSelectMuscle: (id: MuscleGroupId) => void;
  onColorModeChange: (mode: BodyColorMode) => void;
}

const CAMERA_PRESETS: Record<'front' | 'back' | 'side', THREE.Vector3> = {
  front: new THREE.Vector3(0.32, 1.24, 3.25),
  back: new THREE.Vector3(-0.32, 1.24, -3.25),
  side: new THREE.Vector3(3.25, 1.24, 0.15),
};
const ORBIT_TARGET = new THREE.Vector3(0, 0.96, 0);

// Pre-allocated scratch helpers (zero GC inside render loop)
const _pointerNdc = new THREE.Vector2();
const _targetColor = new THREE.Color();
const _zeroEmissive = new THREE.Color(0x000000);

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function BodyMap3D({
  selectedId,
  colorMode,
  muscleColors,
  muscleLabels,
  onSelectMuscle,
  onColorModeChange,
}: BodyMap3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [autoSpin, setAutoSpin] = useState(false);

  // Refs so React state updates never tear down or reset the WebGL canvas
  const selectedIdRef = useRef(selectedId);
  const muscleColorsRef = useRef(muscleColors);
  const muscleLabelsRef = useRef(muscleLabels);
  const onSelectRef = useRef(onSelectMuscle);
  const autoSpinRef = useRef(autoSpin);
  const hoveredIdRef = useRef<MuscleGroupId | null>(null);

  const apiRef = useRef<{
    syncColors: () => void;
    goToPreset: (preset: 'front' | 'back' | 'side') => void;
    setAutoSpin: (enabled: boolean) => void;
  } | null>(null);

  selectedIdRef.current = selectedId;
  muscleColorsRef.current = muscleColors;
  muscleLabelsRef.current = muscleLabels;
  onSelectRef.current = onSelectMuscle;
  autoSpinRef.current = autoSpin;

  // Mount Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(240, container.clientWidth);
    const height = Math.max(360, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07080d);
    scene.fog = new THREE.FogExp2(0x07080d, 0.085);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.copy(CAMERA_PRESETS.front);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.cursor = 'grab';
    container.appendChild(renderer.domElement);

    // Mandatory Studio Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Balanced Warm/Cool 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x9fb8ff, 0x161926, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1de, 2.15);
    keyLight.position.set(2.8, 4.2, 3.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    const d = 1.8;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x88a8ff, 0.9);
    fillLight.position.set(-2.6, 2.0, 2.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x7c9bff, 1.8);
    rimLight.position.set(-1.8, 2.8, -3.2);
    scene.add(rimLight);

    // Floor horizon plane subtle dark reflection
    const floorGeo = new THREE.CircleGeometry(6, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x090b13,
      roughness: 0.78,
      metalness: 0.25,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.005;
    floor.receiveShadow = true;
    scene.add(floor);

    // Sculpted 3D Athlete Model
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const model: BodyModelHandle = buildBodyModel(maxAniso);
    scene.add(model.root);

    // OrbitControls — user can freely spin 360°, tilt, and zoom!
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(ORBIT_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.1;
    controls.maxDistance = 5.4;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.autoRotate = !isSoftwareGl && autoSpinRef.current;
    controls.autoRotateSpeed = 1.65;
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycaster locked strictly to selectable muscle layer (1)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    // Smooth camera preset transition state
    let transitionTarget: THREE.Vector3 | null = null;
    let lastTickMs = performance.now();
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastHoverCheckMs = 0;

    const syncColors = () => {
      const colors = muscleColorsRef.current;
      const sel = selectedIdRef.current;
      const hov = hoveredIdRef.current;
      (Object.keys(model.muscleMaterials) as MuscleGroupId[]).forEach((id) => {
        const mat = model.muscleMaterials[id];
        const hex = colors[id] || '#334155';
        _targetColor.set(hex);
        mat.color.copy(_targetColor);

        if (id === sel) {
          mat.emissive.copy(_targetColor);
          mat.emissiveIntensity = 0.42;
          mat.roughness = 0.26;
        } else if (id === hov) {
          mat.emissive.copy(_targetColor);
          mat.emissiveIntensity = 0.24;
          mat.roughness = 0.3;
        } else {
          mat.emissive.copy(_zeroEmissive);
          mat.emissiveIntensity = 0;
          mat.roughness = 0.42;
        }
      });
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        const now = performance.now();
        const dt = Math.min(0.08, Math.max(0.001, (now - lastTickMs) / 1000));
        lastTickMs = now;

        let needsMore = false;

        if (transitionTarget) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            transitionTarget.x,
            7.5,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            transitionTarget.y,
            7.5,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            transitionTarget.z,
            7.5,
            dt
          );
          controls.target.lerp(ORBIT_TARGET, 1 - Math.exp(-7.5 * dt));
          if (camera.position.distanceTo(transitionTarget) < 0.015) {
            camera.position.copy(transitionTarget);
            transitionTarget = null;
          } else {
            needsMore = true;
          }
        }

        controls.update();
        if (controls.autoRotate && !isSoftwareGl) {
          needsMore = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || needsMore)) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    // Cancel camera glide immediately when user interacts
    const onControlStart = () => {
      transitionTarget = null;
      renderer.domElement.style.cursor = 'grabbing';
    };
    const onControlEnd = () => {
      renderer.domElement.style.cursor = hoveredIdRef.current ? 'pointer' : 'grab';
    };
    const onControlChange = () => {
      requestRender();
    };

    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);
    controls.addEventListener('change', onControlChange);

    // Click vs Drag muscle picking
    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerDownActive = false;

    const getMuscleHit = (clientX: number, clientY: number): MuscleGroupId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(model.pickables, false);
      if (hits.length === 0) return null;
      const muscleId = hits[0].object.userData.muscleId as MuscleGroupId | undefined;
      return muscleId ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownActive = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownActive) return;
      pointerDownActive = false;
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (dist > 6) return; // User was dragging/orbiting the 3D body
      const hitId = getMuscleHit(e.clientX, e.clientY);
      if (hitId) {
        onSelectRef.current(hitId);
        selectedIdRef.current = hitId;
        syncColors();
        requestRender();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (pointerDownActive) return;
      const now = performance.now();
      if (now - lastHoverCheckMs < 42) return;
      lastHoverCheckMs = now;
      const hitId = getMuscleHit(e.clientX, e.clientY);
      if (hitId !== hoveredIdRef.current) {
        hoveredIdRef.current = hitId;
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
        setHoveredLabel(hitId ? muscleLabelsRef.current[hitId] : null);
        syncColors();
        requestRender();
      }
    };

    const onPointerLeave = () => {
      if (hoveredIdRef.current !== null) {
        hoveredIdRef.current = null;
        setHoveredLabel(null);
        syncColors();
        requestRender();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, entry.contentRect.width);
        const h = Math.max(360, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    // Expose imperative hooks to React props
    apiRef.current = {
      syncColors: () => {
        syncColors();
        requestRender();
      },
      goToPreset: (preset) => {
        if (isSoftwareGl) {
          camera.position.copy(CAMERA_PRESETS[preset]);
          controls.target.copy(ORBIT_TARGET);
          controls.update();
          transitionTarget = null;
        } else {
          transitionTarget = CAMERA_PRESETS[preset].clone();
          lastTickMs = performance.now();
        }
        requestRender();
      },
      setAutoSpin: (enabled) => {
        controls.autoRotate = !isSoftwareGl && enabled;
        if (enabled && !isSoftwareGl) {
          lastTickMs = performance.now();
        }
        requestRender();
      },
    };

    syncColors();
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      model.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      apiRef.current = null;
    };
  }, []);

  // Sync updated colors & selection without rebuilding WebGL scene
  useEffect(() => {
    apiRef.current?.syncColors();
  }, [selectedId, muscleColors, colorMode]);

  useEffect(() => {
    apiRef.current?.setAutoSpin(autoSpin);
  }, [autoSpin]);

  return (
    <div className="relative w-full h-[390px] sm:h-[430px] rounded-xl overflow-hidden bg-[#07080D] border border-white/[0.08]">
      {/* Isolated WebGL Mount Node (zero React sibling overlays inside) */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal Top-Left Spec Badge (solid/rgba surface — no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1.5 rounded-lg bg-[#0A0D16]/90 border border-white/10">
        <span className="text-[11px] font-semibold text-white block leading-tight">
          {hoveredLabel ? hoveredLabel : muscleLabels[selectedId]}
        </span>
        <span className="text-[10px] text-[#9AA4B8] block leading-tight">
          Drag to orbit · Scroll to zoom · Tap muscle
        </span>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Mid-Screen Occlusion) */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 w-[calc(100%-20px)] max-w-[440px] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="px-2.5 py-0.5 rounded-t-lg bg-[#0D101B]/95 border border-b-0 border-white/12 text-[10px] font-medium text-[#9AA4B8] hover:text-white inline-flex items-center gap-1 transition-colors"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
        </button>

        {dockOpen && (
          <div className="w-full px-2 py-1.5 rounded-xl bg-[#0D101B]/95 border border-white/12 flex flex-wrap items-center justify-between gap-1.5">
            {/* View Angle Presets */}
            <div className="flex items-center gap-1">
              {(['front', 'side', 'back'] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => apiRef.current?.goToPreset(view)}
                  className="px-2 py-1 rounded-lg bg-[#161A2B] hover:bg-[#1F253E] text-[10px] font-medium text-[#C7D0E0] hover:text-white capitalize transition-colors"
                >
                  {view}
                </button>
              ))}
              <button
                type="button"
                aria-label="Reset camera angle"
                onClick={() => apiRef.current?.goToPreset('front')}
                className="p-1 rounded-lg bg-[#161A2B] hover:bg-[#1F253E] text-[#C7D0E0] hover:text-white transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>

            {/* Color Mode Toggle & Auto-Spin */}
            <div className="flex items-center gap-1">
              <div className="flex items-center p-0.5 rounded-lg bg-[#07080D] border border-white/10">
                <button
                  type="button"
                  onClick={() => onColorModeChange('readiness')}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors ${
                    colorMode === 'readiness'
                      ? 'bg-[#5B7CFF] text-white'
                      : 'text-[#9AA4B8] hover:text-white'
                  }`}
                >
                  Readiness
                </button>
                <button
                  type="button"
                  onClick={() => onColorModeChange('rank')}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors ${
                    colorMode === 'rank'
                      ? 'bg-[#5B7CFF] text-white'
                      : 'text-[#9AA4B8] hover:text-white'
                  }`}
                >
                  Rank
                </button>
              </div>
              <button
                type="button"
                onClick={() => setAutoSpin((s) => !s)}
                aria-label="Toggle auto-rotate"
                title="Toggle auto-rotate"
                className={`p-1 rounded-lg border transition-colors ${
                  autoSpin
                    ? 'bg-[#5B7CFF]/20 border-[#5B7CFF]/60 text-[#7C9BFF]'
                    : 'bg-[#161A2B] border-white/10 text-[#9AA4B8] hover:text-white'
                }`}
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
