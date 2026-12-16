import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ACESFilmicToneMapping,
  CanvasTexture,
  Color,
  EquirectangularReflectionMapping,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Object3D,
  PMREMGenerator,
  PointLight,
  SphereGeometry,
  SpotLight,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { Mood, Visit } from './Creature';

/** How long the ship takes to bring him in, or to take him home. */
const PASS = 5.6;
const HOVER = 2.55;
const AWAY = 3.85;

function makeBeam() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  if (!g) return null;
  const img = g.createImageData(256, 512);
  for (let y = 0; y < 512; y += 1) {
    const down = y / 511;
    const half = 22 + down * 100;
    const fade = 1 - down * 0.12;
    for (let x = 0; x < 256; x += 1) {
      const t = Math.min(1, Math.abs(x - 128) / half);
      const u = t <= 0.58 ? 0 : (t - 0.58) / 0.42;
      const edge = t >= 1 ? 0 : u <= 0 ? 1 : 1 - u * u * (3 - 2 * u);
      const a = Math.round(edge * fade * 255);
      const i = (y * 256 + x) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 250;
      img.data[i + 2] = 236;
      img.data[i + 3] = a;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function makePool() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (!g) return null;
  const rad = g.createRadialGradient(128, 128, 8, 128, 128, 120);
  rad.addColorStop(0, 'rgba(255,255,255,0.95)');
  rad.addColorStop(0.4, 'rgba(255,252,246,0.4)');
  rad.addColorStop(1, 'rgba(255,252,246,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 256, 256);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function ramp(p: number, from: number, to: number) {
  const t = Math.min(1, Math.max(0, (p - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * A solid pebble drawn live. The shell is a smooth mesh with a milky glass
 * material, so the rim stays smooth. The eyes and the warm light inside are
 * driven by the page: where he looks, and when a reply is being written.
 * A metal saucer brings him in and takes him home.
 */
export function CreatureGlass({
  mood,
  visit,
  onVisitDone,
}: {
  mood: Mood;
  visit: Visit;
  onVisitDone?: (next: 'here' | 'gone') => void;
}) {
  return (
    <div className="creature-live" aria-hidden="true">
      <Canvas
        dpr={[1.5, 2]}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 1.1, 9], fov: 30 }}
        onCreated={({ gl }) => {
          gl.setClearColor('#E7EBEC', 1);
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.22;
        }}
      >
        <Frame visit={visit} />
        <Studio />
        <hemisphereLight args={['#c5f1f8', '#d7f3f6', 0.95]} />
        <directionalLight position={[2.4, 3.2, 4]} intensity={1.15} color="#ffffff" />
        <directionalLight position={[-2.2, 1.4, 3.2]} intensity={0.55} color="#f4fbff" />
        <directionalLight position={[-2.6, -0.4, 1.5]} intensity={0.4} color="#9adff0" />
        <Visit mood={mood} visit={visit} onVisitDone={onVisitDone} />
      </Canvas>
    </div>
  );
}

function Frame({ visit }: { visit: Visit }) {
  const { camera } = useThree();
  const visitRef = useRef(visit);
  const zoom = useRef(visit === 'here' ? 1 : 0);
  visitRef.current = visit;

  useFrame((_, dt) => {
    const want = visitRef.current === 'here' ? 1 : 0;
    zoom.current += (want - zoom.current) * (1 - Math.exp(-2.4 * Math.min(dt, 0.05)));
    const y = 1.1 * (1 - zoom.current);
    camera.position.set(0, y, 9 - zoom.current * 3.15);
    camera.lookAt(0, y, 0);
  });
  return null;
}

function Visit({
  mood,
  visit,
  onVisitDone,
}: {
  mood: Mood;
  visit: Visit;
  onVisitDone?: (next: 'here' | 'gone') => void;
}) {
  const ship = useRef<Group>(null);
  const hull = useRef<Group>(null);
  const beamMap = useMemo(makeBeam, []);
  const beamMat = useRef<MeshBasicMaterial>(null);
  const beamCore = useRef<MeshBasicMaterial>(null);
  const beamFront = useRef<MeshBasicMaterial>(null);
  const poolMap = useMemo(makePool, []);
  const pool = useRef<MeshBasicMaterial>(null);
  const shadow = useRef<MeshBasicMaterial>(null);
  const lights = useRef<Group>(null);
  const spot = useRef<SpotLight>(null);
  const spotTarget = useRef<Object3D>(null);
  const lift = useRef(visit === 'arrive' ? AWAY : 0);
  const progress = useRef(visit === 'arrive' ? 0 : 1);
  const clock = useRef(0);
  const finished = useRef(false);
  const visitRef = useRef(visit);
  const doneRef = useRef(onVisitDone);
  visitRef.current = visit;
  doneRef.current = onVisitDone;

  useFrame((_, dt) => {
    const stepDt = Math.min(dt, 0.1);
    const mode = visitRef.current;
    const dir = mode === 'arrive' ? 1 : mode === 'leave' ? -1 : 0;
    if (dir === 0) finished.current = false;
    else {
      progress.current = Math.min(1, Math.max(0, progress.current + (dir * stepDt) / PASS));
      clock.current += stepDt * dir;
    }
    const p = progress.current;
    const enter = ramp(p, 0, 0.26);
    const emerge = ramp(p, 0.34, 0.46);
    const lower = ramp(p, 0.42, 0.8);
    const beamOut = ramp(p, 0.78, 0.88);
    const exit = ramp(p, 0.86, 1);
    const beamIn = ramp(p, 0.28, 0.4);
    const beamAmt = beamIn * (1 - beamOut);
    const shipY = AWAY + (HOVER - AWAY) * enter + (AWAY - HOVER) * exit;
    const inside = shipY - 0.06;
    const under = HOVER - 1.5;
    lift.current = inside * (1 - emerge) + under * emerge * (1 - lower);

    if (ship.current) ship.current.position.y = shipY;
    if (hull.current) hull.current.rotation.y = clock.current * 3.2;
    if (beamMat.current) beamMat.current.opacity = beamAmt * 0.9;
    if (beamCore.current) beamCore.current.opacity = beamAmt * 0.4;
    if (beamFront.current) beamFront.current.opacity = beamAmt * 0.34;
    if (spot.current && spotTarget.current) {
      spot.current.target = spotTarget.current;
      spot.current.intensity = beamAmt * 11;
    }
    if (pool.current) pool.current.opacity = beamAmt * 0.7;
    if (shadow.current) shadow.current.opacity = 0.55 * (1 - Math.min(1, Math.max(0, lift.current) / 0.4));
    const bulbs = lights.current;
    if (bulbs) {
      bulbs.children.forEach((child, i) => {
        const bulb = child.children[1] as Mesh | undefined;
        if (!bulb) return;
        const mat = bulb.material as MeshBasicMaterial;
        const phase = (((clock.current * 0.42) - i / 8) % 1 + 1) % 1;
        mat.opacity = phase < 0.5 ? 1 : 0.28;
      });
    }
    const ended = dir > 0 ? p >= 0.999 : dir < 0 ? p <= 0.001 : false;
    if (ended && !finished.current) {
      finished.current = true;
      doneRef.current?.(dir > 0 ? 'here' : 'gone');
    }
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.02, 0]}>
        <circleGeometry args={[0.62, 40]} />
        <meshBasicMaterial ref={shadow} color="#c5d6da" transparent opacity={visit === 'arrive' ? 0 : 0.55} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.01, 0]}>
        <circleGeometry args={[0.95, 40]} />
        <meshBasicMaterial ref={pool} map={poolMap} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={ship} position={[0, visit === 'arrive' ? AWAY : AWAY, 0]}>
        <group ref={hull} scale={0.92}>
          <mesh scale={[1.32, 0.34, 1.32]}>
            <sphereGeometry args={[1, 80, 40, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial color="#d5dee6" metalness={1} roughness={0.012} clearcoat={1} clearcoatRoughness={0.02} envMapIntensity={4} />
          </mesh>
          <mesh position={[0, -0.01, 0]} rotation={[Math.PI, 0, 0]} scale={[1.26, 0.24, 1.26]}>
            <sphereGeometry args={[1, 80, 36, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial color="#c9d3dc" metalness={1} roughness={0.02} clearcoat={1} clearcoatRoughness={0.03} envMapIntensity={3.8} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.012, 0]}>
            <torusGeometry args={[1.3, 0.042, 16, 96]} />
            <meshPhysicalMaterial color="#f7f8f9" metalness={1} roughness={0.015} envMapIntensity={3.6} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.27, 0]}>
            <torusGeometry args={[0.72, 0.016, 8, 64]} />
            <meshPhysicalMaterial color="#8d9ba6" metalness={1} roughness={0.3} envMapIntensity={1.6} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.11, 0]}>
            <torusGeometry args={[1.05, 0.038, 12, 80]} />
            <meshPhysicalMaterial color="#3c4850" metalness={1} roughness={0.5} envMapIntensity={0.9} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.16, 0]}>
            <torusGeometry args={[0.78, 0.03, 12, 72]} />
            <meshPhysicalMaterial color="#f4f7f8" metalness={1} roughness={0.01} envMapIntensity={3.4} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.2, 0]}>
            <torusGeometry args={[0.5, 0.026, 10, 56]} />
            <meshPhysicalMaterial color="#46525a" metalness={1} roughness={0.46} envMapIntensity={1} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.22, 0]}>
            <torusGeometry args={[0.36, 0.022, 10, 40]} />
            <meshPhysicalMaterial color="#eef1f3" metalness={1} roughness={0.02} envMapIntensity={3} />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
            return (
              <mesh key={`top-${i}`} position={[Math.cos(a) * 0.78, 0.26, Math.sin(a) * 0.78]} rotation={[0, -a, 0]}>
                <boxGeometry args={[0.42, 0.016, 0.028]} />
                <meshPhysicalMaterial color="#7f8d98" metalness={1} roughness={0.36} envMapIntensity={1.4} />
              </mesh>
            );
          })}
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <mesh key={`belly-${i}`} position={[Math.cos(a) * 0.78, -0.16, Math.sin(a) * 0.78]} rotation={[0, -a, 0]}>
                <boxGeometry args={[0.5, 0.02, 0.04]} />
                <meshPhysicalMaterial color="#3e4a52" metalness={1} roughness={0.48} envMapIntensity={0.9} />
              </mesh>
            );
          })}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}>
            <torusGeometry args={[0.34, 0.03, 12, 40]} />
            <meshPhysicalMaterial color="#f4f6f7" metalness={1} roughness={0.02} envMapIntensity={3.2} />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <sphereGeometry args={[0.3, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial color="#d5eef6" metalness={0.55} roughness={0.015} transmission={0.62} thickness={0.35} transparent opacity={0.96} envMapIntensity={2.8} clearcoat={1} clearcoatRoughness={0.02} />
          </mesh>
          <pointLight position={[0.2, -0.28, 1.05]} intensity={6} color="#ffffff" distance={1.15} decay={2} />
          <group ref={lights}>
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2;
              const x = Math.cos(a);
              const z = Math.sin(a);
              return (
                <group key={i} position={[x * 1.34, -0.02, z * 1.34]}>
                  <mesh>
                    <sphereGeometry args={[0.05, 14, 14]} />
                    <meshPhysicalMaterial color="#8e99a2" metalness={1} roughness={0.2} envMapIntensity={2.2} />
                  </mesh>
                  <mesh position={[x * 0.03, -0.01, z * 0.03]}>
                    <sphereGeometry args={[0.042, 12, 12]} />
                    <meshBasicMaterial color="#3dff62" transparent opacity={1} toneMapped={false} />
                  </mesh>
                </group>
              );
            })}
          </group>
        </group>
        <group position={[0, -1.48, 0]}>
          <mesh position={[0, 0, -0.85]} renderOrder={0}>
            <planeGeometry args={[2.7, 2.6]} />
            <meshBasicMaterial ref={beamMat} map={beamMap} transparent opacity={0} depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, -0.8]} renderOrder={0} scale={[0.5, 0.98, 1]}>
            <planeGeometry args={[2.7, 2.6]} />
            <meshBasicMaterial ref={beamCore} map={beamMap} transparent opacity={0} depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0.95]} renderOrder={4}>
            <planeGeometry args={[2.7, 2.6]} />
            <meshBasicMaterial ref={beamFront} map={beamMap} transparent opacity={0} depthWrite={false} toneMapped={false} />
          </mesh>
          <spotLight ref={spot} position={[0, 1.22, 0.2]} angle={0.58} penumbra={0.8} decay={2} distance={3.6} color="#fff6ea" intensity={0} />
          <object3D ref={spotTarget} position={[0, -1.5, 0.2]} />
        </group>
      </group>
      <Pebble mood={mood} lift={lift} />
    </group>
  );
}

function Studio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = document.createElement('canvas');
    room.width = 512;
    room.height = 256;
    const paint = room.getContext('2d');
    if (!paint) return undefined;
    const sky = paint.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#8ecfe2');
    sky.addColorStop(0.42, '#e8eef1');
    sky.addColorStop(0.5, '#fbfbfb');
    sky.addColorStop(0.66, '#7d888f');
    sky.addColorStop(1, '#3a4348');
    paint.fillStyle = sky;
    paint.fillRect(0, 0, 512, 256);
    paint.fillStyle = '#ffffff';
    paint.fillRect(0, 112, 512, 14);
    paint.fillRect(300, 28, 78, 96);
    paint.fillRect(64, 48, 34, 120);
    const equirect = new CanvasTexture(room);
    equirect.mapping = EquirectangularReflectionMapping;
    equirect.colorSpace = SRGBColorSpace;
    const env = pmrem.fromEquirectangular(equirect).texture;
    scene.environment = env;
    scene.environmentIntensity = 1.05;
    equirect.dispose();
    scene.background = new Color('#E7EBEC');
    return () => {
      scene.environment = null;
      scene.background = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

/** Front of the pebble at a point on the face, so an eye can ride the surface. */
function surfaceZ(x: number, y: number) {
  const inside = (x / 0.94) ** 2 + (y / 1.08) ** 2;
  if (inside >= 0.92) return 0.25;
  return 0.86 * Math.sqrt(1 - inside);
}

function makeGlow() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (!g) return null;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255, 206, 168, 0.95)');
  grd.addColorStop(0.22, 'rgba(255, 186, 145, 0.5)');
  grd.addColorStop(0.5, 'rgba(255, 176, 140, 0.2)');
  grd.addColorStop(0.78, 'rgba(255, 170, 140, 0.05)');
  grd.addColorStop(1, 'rgba(255, 170, 140, 0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function makePebble() {
  const geo = new SphereGeometry(1, 96, 96);
  const pos = geo.attributes.position;
  const v = new Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const wobble = 1
      + Math.sin(n.x * 2.4 + n.y * 1.7) * 0.015
      + Math.cos(n.y * 2.8 + n.z * 1.4) * 0.01;
    v.multiplyScalar(wobble);
    v.x *= 0.94;
    v.y *= 1.08;
    v.z *= 0.86;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function Pebble({ mood, lift }: { mood: Mood; lift: RefObject<number> }) {
  const body = useRef<Group>(null);
  const shell = useRef<MeshPhysicalMaterial>(null);
  const glow = useRef<PointLight>(null);
  const ember = useRef<SpriteMaterial>(null);
  const emberMesh = useRef<Sprite>(null);
  const cool = useMemo(() => new Color('#8edff2'), []);
  const hot = useMemo(() => new Color('#f4d4c2'), []);
  const glowMap = useMemo(makeGlow, []);
  const moodRef = useRef(mood);
  moodRef.current = mood;
  const geometry = useMemo(makePebble, []);
  const look = useRef({ x: 0, y: 0 });
  const { gl } = useThree();

  useLayoutEffect(() => {
    if (body.current) {
      body.current.position.y = lift.current;
      body.current.visible = lift.current < HOVER - 0.7;
    }
  }, [lift]);

  useFrame((state, dt) => {
    const bob = gl.domElement.closest('.creature-bob');
    if (bob instanceof HTMLElement) {
      look.current.x = Number(bob.style.getPropertyValue('--lx')) || 0;
      look.current.y = Number(bob.style.getPropertyValue('--ly')) || 0;
    }
    if (body.current) {
      const reduce = state.clock.elapsedTime;
      const bob = lift.current < 0.05 ? Math.sin(reduce * 1.5) * 0.045 : 0;
      body.current.position.y = lift.current + bob;
      body.current.visible = lift.current < HOVER - 0.7;
    }
    const talking = moodRef.current === 'talk';
    const wave = talking ? 0.4 + (Math.sin(state.clock.elapsedTime * (Math.PI * 2) / 2.2) * 0.5 + 0.5) * 0.6 : 0;
    const step = 1 - Math.exp(-3.2 * dt);
    if (shell.current) {
      shell.current.emissive.set('#ffd8c4');
      shell.current.emissiveIntensity += ((wave * 0.04) - shell.current.emissiveIntensity) * step;
      shell.current.attenuationColor.lerpColors(cool, hot, wave * 0.1);
    }
    if (glow.current) glow.current.intensity += ((wave * 0.4) - glow.current.intensity) * step;
    if (ember.current) ember.current.opacity += ((wave * 0.95) - ember.current.opacity) * step;
    if (emberMesh.current) emberMesh.current.scale.setScalar(1.05 + wave * 0.32);
  });

  return (
    <group ref={body} scale={0.9}>
      <mesh geometry={geometry} renderOrder={0}>
        <meshBasicMaterial colorWrite={false} depthWrite />
      </mesh>
      <mesh geometry={geometry} renderOrder={1}>
        <meshPhysicalMaterial
          ref={shell}
          color="#86dff4"
          emissive="#ffd8c4"
          emissiveIntensity={0}
          roughness={0.16}
          metalness={0}
          transmission={0.22}
          thickness={0.5}
          ior={1.12}
          attenuationColor="#8edff2"
          attenuationDistance={2.2}
          clearcoat={0.35}
          clearcoatRoughness={0.25}
          envMapIntensity={0.1}
        />
      </mesh>
      <sprite ref={emberMesh} position={[0, -0.2, 1.05]} renderOrder={1}>
        <spriteMaterial ref={ember} map={glowMap} transparent depthWrite={false} opacity={0} toneMapped={false} />
      </sprite>
      <pointLight ref={glow} position={[0, -0.2, 0.45]} color="#ffc8a4" intensity={0} distance={1.8} decay={2} />
      <Eye look={look} position={[-0.3, -0.02, 0]} radius={0.2} />
      <Eye look={look} position={[0.32, 0.04, 0]} radius={0.175} />
      <mesh position={[-0.46, -0.4, 0.48]}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshBasicMaterial color="#f0c2b0" />
      </mesh>
    </group>
  );
}

function Eye({
  look,
  position,
  radius,
}: {
  look: RefObject<{ x: number; y: number }>;
  position: [number, number, number];
  radius: number;
}) {
  const group = useRef<Group>(null);
  const lid = useRef<Group>(null);
  const dot = useRef<Mesh>(null);
  const blink = useRef(false);
  const motion = useRef({ x: position[0], y: position[1], vx: 0, vy: 0, hx: 0, hy: 0, hvx: 0, hvy: 0 });
  const [x, y] = position;

  useEffect(() => {
    let close = 0;
    let wait = 0;
    const wink = () => {
      blink.current = true;
      close = window.setTimeout(() => { blink.current = false; }, 140);
      wait = window.setTimeout(wink, 2600 + Math.random() * 1800);
    };
    wait = window.setTimeout(wink, 1400);
    return () => {
      window.clearTimeout(close);
      window.clearTimeout(wait);
    };
  }, []);

  useFrame((_, dt) => {
    const node = group.current;
    const shell = lid.current;
    const mark = dot.current;
    if (!node || !shell || !mark) return;
    const stepDt = Math.min(dt, 0.05);
    const m = motion.current;
    const lx = look.current.x;
    const ly = look.current.y;
    const tx = x + lx * 0.06;
    const ty = y - ly * 0.07;
    m.vx += ((tx - m.x) * 70 - m.vx * 11) * stepDt;
    m.vy += ((ty - m.y) * 70 - m.vy * 11) * stepDt;
    m.x += m.vx * stepDt;
    m.y += m.vy * stepDt;
    node.position.set(m.x, m.y, surfaceZ(m.x, m.y) + 0.24);

    const htx = lx * radius * 0.5;
    const hty = -ly * radius * 0.42;
    m.hvx += ((htx - m.hx) * 140 - m.hvx * 14) * stepDt;
    m.hvy += ((hty - m.hy) * 140 - m.hvy * 14) * stepDt;
    m.hx += m.hvx * stepDt;
    m.hy += m.hvy * stepDt;
    const reach = radius * 0.52;
    const len = Math.hypot(m.hx, m.hy) || 1;
    const clamped = Math.min(len, reach) / len;
    mark.position.set(-radius * 0.02 + m.hx * clamped, radius * 0.1 + m.hy * clamped, radius * 0.72);

    const open = blink.current ? 0.08 : 1;
    const bk = 1 - Math.exp(-26 * stepDt);
    shell.scale.y += (open - shell.scale.y) * bk;
  });

  return (
    <group ref={group} position={position}>
      <group ref={lid}>
        <mesh scale={[1, 1, 0.28]} renderOrder={8}>
          <sphereGeometry args={[radius, 32, 32]} />
          <meshStandardMaterial color="#0c141c" roughness={0.28} metalness={0.02} transparent opacity={1} />
        </mesh>
        <mesh ref={dot} position={[-radius * 0.02, radius * 0.1, radius * 0.72]} renderOrder={9}>
          <sphereGeometry args={[radius * 0.2, 16, 16]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} transparent opacity={1} />
        </mesh>
      </group>
    </group>
  );
}
