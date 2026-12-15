import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ACESFilmicToneMapping,
  BackSide,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PMREMGenerator,
  PointLight,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { Mood } from './Creature';

/**
 * A solid pebble drawn live. The shell is a smooth mesh with a milky glass
 * material, so the rim stays smooth. The eyes and the warm light inside are
 * driven by the page: where he looks, and when a reply is being written.
 */
export function CreatureGlass({ mood }: { mood: Mood }) {
  return (
    <div className="creature-live" aria-hidden="true">
      <Canvas
        dpr={[1.5, 2]}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 0.02, 4.15], fov: 30 }}
        onCreated={({ gl }) => {
          gl.setClearColor('#E7EBEC', 1);
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.22;
        }}
      >
        <Studio />
        <hemisphereLight args={['#c5f1f8', '#d7f3f6', 0.95]} />
        <directionalLight position={[2.4, 3.2, 4]} intensity={0.9} color="#f7fdff" />
        <directionalLight position={[-2.6, -0.4, 1.5]} intensity={0.4} color="#9adff0" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.02, 0]}>
          <circleGeometry args={[0.62, 40]} />
          <meshBasicMaterial color="#c5d6da" transparent opacity={0.55} />
        </mesh>
        <Pebble mood={mood} />
      </Canvas>
    </div>
  );
}

function Studio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const envScene = new Scene();
    const shell = new Mesh(
      new SphereGeometry(8, 24, 24),
      new MeshBasicMaterial({ color: '#c7eef8', side: BackSide }),
    );
    const key = new Mesh(new SphereGeometry(1.1, 16, 16), new MeshBasicMaterial({ color: '#ffffff' }));
    key.position.set(2.2, 3.4, 4);
    const warm = new Mesh(new SphereGeometry(0.7, 16, 16), new MeshBasicMaterial({ color: '#ffe7da' }));
    warm.position.set(-3.2, 0.4, 2.4);
    envScene.add(shell, key, warm);
    const env = pmrem.fromScene(envScene, 0).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.22;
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

function Pebble({ mood }: { mood: Mood }) {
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

  useFrame((state, dt) => {
    const bob = gl.domElement.closest('.creature-bob');
    if (bob instanceof HTMLElement) {
      look.current.x = Number(bob.style.getPropertyValue('--lx')) || 0;
      look.current.y = Number(bob.style.getPropertyValue('--ly')) || 0;
    }
    if (body.current) {
      const reduce = state.clock.elapsedTime;
      body.current.position.y = Math.sin(reduce * 1.5) * 0.045;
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
          envMapIntensity={0.2}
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
    <group ref={group} position={position} renderOrder={2}>
      <group ref={lid}>
        <mesh scale={[1, 1, 0.28]}>
          <sphereGeometry args={[radius, 32, 32]} />
          <meshStandardMaterial color="#0c141c" roughness={0.28} metalness={0.02} transparent opacity={1} />
        </mesh>
        <mesh ref={dot} position={[-radius * 0.02, radius * 0.1, radius * 0.72]}>
          <sphereGeometry args={[radius * 0.2, 16, 16]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} transparent opacity={1} />
        </mesh>
      </group>
    </group>
  );
}
