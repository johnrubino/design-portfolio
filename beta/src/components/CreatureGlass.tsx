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
  ShaderMaterial,
  SpotLight,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from 'three';
import type { Mood, RigProps } from './Creature';
import { ARCHETYPE, createSpin, GALAXY_FRAGMENT, GALAXY_VERTEX, PHASE } from './galaxy';
import { createBlend, mix, stepBlend, type Blend } from './creatureBlend';

/** How long the ship takes to bring him in, or to take him home. */
const PASS = 3;
const HOVER = 2.55;
const AWAY = 3.85;

// Render a cone of illuminated mist back-to-front in one instanced draw.
// Every slice depth-tests against the shell, eyes and ship. Only the mist
// between the viewer and each visible surface contributes to that pixel.
const SLICES = 40;
const beamVertex = `
  varying vec3 samplePoint;
  void main() {
    float z = ((float(gl_InstanceID) + 0.5) / ${SLICES}.0 - 0.5) * 3.4;
    vec3 point = vec3(position.xy, z);
    samplePoint = vec3(point.x, 1.0 - uv.y, point.z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
  }
`;
const beamFragment = `
  uniform float strength;
  uniform float bodyDepth;
  uniform float bodyRadius;
  varying vec3 samplePoint;
  void main() {
    float down = samplePoint.y;
    float radius = 0.58 + 1.08 * pow(down, 0.42);
    float r = length(samplePoint.xz) / radius;
    if (r > 1.0) discard;
    float edge = 1.0 - smoothstep(0.80, 1.0, r);
    float core = exp(-3.0 * r * r);
    float falloff = 1.0 - smoothstep(0.92, 1.0, down);
    // A translucent pebble leaves a soft penumbra below it. It moves with
    // the descent, leaving more light along the outside of the column.
    float below = smoothstep(bodyDepth, bodyDepth + 0.15, down);
    float shade = below * (1.0 - smoothstep(bodyRadius * 0.55, bodyRadius + 0.18, length(samplePoint.xz)));
    float density = (0.64 + 0.35 * core) * (1.0 - 0.55 * shade) * edge * falloff / (0.72 + down);
    float opacity = 1.0 - exp(-density * strength * (3.4 / ${SLICES}.0));
    // Dither sub-byte opacity to avoid rings when the slices accumulate.
    float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)) + samplePoint.z * 0.37));
    opacity = floor(opacity * 255.0 + noise) / 255.0;
    vec3 light = mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.96, 0.79), core);
    gl_FragColor = vec4(light, opacity);
    #include <colorspace_fragment>
  }
`;

function makePool() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (!g) return null;
  const rad = g.createRadialGradient(128, 128, 8, 128, 128, 120);
  rad.addColorStop(0, 'rgba(255,255,255,0.95)');
  rad.addColorStop(0.5, 'rgba(255,218,138,0.62)');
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
 * material, so the rim stays smooth. Inside it a small galaxy drifts (galaxy.ts).
 * The eyes, the galaxy and the warm light inside are driven by the page: where
 * he looks, and when a reply is being thought about or written.
 * A metal saucer brings him in and takes him home.
 */
export function CreatureGlass(props: RigProps) {
  return (
    <div className="creature-live" aria-hidden="true">
      <Canvas
        frameloop="demand"
        resize={{ offsetSize: true }}
        dpr={[1.5, 2]}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 1.1, 9], fov: 30 }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          // What the glass sees through (his galaxy) is drawn at a lower resolution:
          // the glass softens it anyway, and the galaxy shader is the costliest thing here.
          gl.transmissionResolutionScale = TRANSMISSION_SCALE;
        }}
      >
        <FrameRate active={props.visit !== 'here' || (props.mood !== 'idle' && props.mood !== 'unsure')} />
        <Studio />
        <hemisphereLight args={['#c5f1f8', '#d7f3f6', 0.95]} />
        <directionalLight position={[2.4, 3.2, 4]} intensity={1.15} color="#ffffff" />
        <directionalLight position={[-2.2, 1.4, 3.2]} intensity={0.55} color="#f4fbff" />
        <directionalLight position={[-2.6, -0.4, 1.5]} intensity={0.4} color="#9adff0" />
        <Visit {...props} />
      </Canvas>
    </div>
  );
}

/** A small idle character needs far fewer redraws than a moving ship. */
function FrameRate({ active }: { active: boolean }) {
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    let timer: number | undefined;
    let settle: number | undefined;
    const run = (fps: number) => {
      window.clearInterval(timer);
      timer = window.setInterval(() => invalidate(), 1000 / fps);
    };
    const schedule = () => {
      window.clearInterval(timer);
      window.clearTimeout(settle);
      if (document.hidden) return;
      invalidate();
      run(60);
      // A mood eases out over a moment, so stay smooth until it has settled.
      if (!active) settle = window.setTimeout(() => run(20), 900);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(settle);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [active, invalidate]);
  return null;
}

function Visit({ mood, visit, motion, onVisitDone }: RigProps) {
  const ship = useRef<Group>(null);
  const hull = useRef<Group>(null);
  const beam = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    strength: { value: 0 }, bodyDepth: { value: 0 }, bodyRadius: { value: 0 },
  }), []);
  const birth = useRef(visit === 'arrive' ? 0 : 1);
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
  useFrame(({ camera }, dt) => {
    const stepDt = Math.min(dt, 0.1);
    const dir = visit === 'arrive' ? 1 : visit === 'leave' ? -1 : 0;
    if (dir === 0) {
      progress.current = 1;
      finished.current = false;
    } else {
      progress.current = Math.min(1, Math.max(0, progress.current + (dir * stepDt) / PASS));
      clock.current += stepDt * dir;
    }
    const p = progress.current;
    const enter = 1 - Math.pow(1 - Math.min(p / 0.29, 1), 2.5);
    const emerge = ramp(p, 0.33, 0.52);
    const lower = ramp(p, 0.44, 0.75);
    const exit = ramp(p, 0.77, 0.98);
    const beamAmt = ramp(p, 0.25, 0.36) * (1 - ramp(p, 0.74, 0.86));
    const shipY = -2.2 + (HOVER + 2.2) * enter + (AWAY - HOVER) * exit;
    const land = Math.max(0, p - 0.72);
    const bounce = -0.14 * Math.sin(land * 36) * Math.exp(-land * 13);
    // Keep the pebble under the aperture as it materializes and widens.
    birth.current = 0.78 * emerge + 0.22 * lower;
    lift.current = (HOVER - 0.23) * (1 - emerge) + (HOVER - 1.5) * emerge * (1 - lower) + bounce;
    const zoom = ramp(p, 0.76, 1);
    const y = 1.1 * (1 - zoom);
    camera.position.set(0, y, 9 - zoom * 3.15);
    camera.lookAt(0, y, 0);
    if (ship.current) {
      ship.current.visible = p < 1;
      ship.current.position.y = shipY;
      ship.current.rotation.z = (1 - enter) * -0.18 + exit * 0.22;
    }
    if (hull.current) hull.current.rotation.y = clock.current * 3.2;
    if (beam.current) {
      beam.current.visible = beamAmt > 0;
      beam.current.uniforms.strength.value = beamAmt;
      beam.current.uniforms.bodyDepth.value = (shipY - 0.21 - lift.current) / 3.4;
      beam.current.uniforms.bodyRadius.value = 0.84 * birth.current;
    }
    if (spot.current && spotTarget.current) {
      spot.current.target = spotTarget.current;
      spot.current.intensity = beamAmt * 7;
    }
    if (pool.current) pool.current.opacity = beamAmt * (0.94 - birth.current * 0.27);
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
      onVisitDone(dir > 0 ? 'here' : 'gone');
    }
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.02, 0]}>
        <circleGeometry args={[0.62, 40]} />
        <meshBasicMaterial ref={shadow} color="#c5d6da" transparent opacity={visit === 'arrive' ? 0 : 0.55} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.01, 0]}>
        <circleGeometry args={[1.65, 64]} />
        <meshBasicMaterial ref={pool} map={poolMap} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={ship} visible={visit !== 'here'} position={[0, AWAY, 0]}>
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
        <instancedMesh args={[undefined, undefined, SLICES]} position={[0, -1.91, 0]}
          renderOrder={12} frustumCulled={false}>
          <planeGeometry args={[3.4, 3.4]} />
          <shaderMaterial ref={beam} uniforms={uniforms} vertexShader={beamVertex} fragmentShader={beamFragment}
            transparent depthTest depthWrite={false} toneMapped={false} />
        </instancedMesh>
        <spotLight ref={spot} position={[0, -0.22, 0.12]} angle={0.76} penumbra={0.72}
          decay={2} distance={4.7} color="#ffeac0" intensity={0} />
        <object3D ref={spotTarget} position={[0, -3.55, 0]} />
      </group>
      <Pebble mood={mood} lift={lift} birth={birth} motion={motion} />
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
    scene.background = null;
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

/** His warm inner glow while he thinks and talks. */
const EMBER: Array<[number, string]> = [
  [0, 'rgba(255, 206, 168, 0.95)'],
  [0.22, 'rgba(255, 186, 145, 0.5)'],
  [0.5, 'rgba(255, 176, 140, 0.2)'],
  [0.78, 'rgba(255, 170, 140, 0.05)'],
  [1, 'rgba(255, 170, 140, 0)'],
];
/** The sky-blue halo behind him while he listens: a tight glow just outside his outline. */
const HALO: Array<[number, string]> = [
  [0, 'rgba(96, 182, 255, 0.95)'],
  [0.84, 'rgba(96, 182, 255, 0.95)'],
  [0.91, 'rgba(96, 182, 255, 0.6)'],
  [0.96, 'rgba(96, 182, 255, 0.2)'],
  [1, 'rgba(96, 182, 255, 0)'],
];
/** The halo fades out toward his feet, so it stays off his shadow (fractions of its height). */
const HALO_FADE: [number, number] = [0.66, 0.86];

function makeGlow(stops: Array<[number, string]>, fadeBelow?: [number, number]) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (!g) return null;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, color] of stops) grd.addColorStop(at, color);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  if (fadeBelow) {
    const fade = g.createLinearGradient(0, 0, 0, 256);
    fade.addColorStop(fadeBelow[0], 'rgba(0, 0, 0, 1)');
    fade.addColorStop(fadeBelow[1], 'rgba(0, 0, 0, 0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = fade;
    g.fillRect(0, 0, 256, 256);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function makePebble() {
  const geo = new SphereGeometry(1, 56, 48);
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

/** How his bob changes with mood: slow and small while he thinks. */
const BOB_RATE: Record<Mood, number> = { idle: 1.7, listen: 1.7, think: 1, talk: 1.7, unsure: 1.7, navigate: 1.7 };
const BOB_SIZE: Record<Mood, number> = { idle: 0.044, listen: 0.044, think: 0.016, talk: 0.044, unsure: 0.044, navigate: 0.044 };

function Pebble({ mood, lift, birth, motion }: {
  mood: Mood; lift: RefObject<number>; birth: RefObject<number>; motion: RigProps['motion'];
}) {
  const body = useRef<Group>(null);
  const shell = useRef<MeshPhysicalMaterial>(null);
  const glow = useRef<PointLight>(null);
  const ember = useRef<SpriteMaterial>(null);
  const emberMesh = useRef<Sprite>(null);
  const halo = useRef<SpriteMaterial>(null);
  const cool = useMemo(() => new Color('#8edff2'), []);
  const hot = useMemo(() => new Color('#f4d4c2'), []);
  const glowMap = useMemo(() => makeGlow(EMBER), []);
  const haloMap = useMemo(() => makeGlow(HALO, HALO_FADE), []);
  const geometry = useMemo(makePebble, []);
  const look = useRef({ x: 0, y: 0 });
  const blend = useRef(createBlend(mood));
  const bob = useRef(0);

  useLayoutEffect(() => {
    if (body.current) {
      body.current.position.y = lift.current;
      body.current.visible = birth.current > 0.01;
    }
  }, [lift, birth]);

  // Before anything else each frame: ease the moods, then let the signals fade.
  useFrame((_, dt) => {
    const heard = motion.current;
    stepBlend(blend.current, mood, dt, heard);
    heard.pulse *= Math.exp(-dt * 5);
    heard.typing *= Math.exp(-dt * 3.5);
  }, -1);

  useFrame((state, dt) => {
    const time = state.clock.elapsedTime;
    const { w, energy } = blend.current;
    const { x, y } = motion.current;
    const glance = w.idle * Math.pow(Math.max(0, Math.sin(time * 0.87)), 24);
    look.current.x = x + (Math.sin(time * 0.4) - x) * glance;
    look.current.y = y - 0.24 * glance;
    const step = 1 - Math.exp(-8 * Math.min(dt, 0.1));
    const listening = w.listen * energy;
    const speaking = w.talk * energy;
    if (body.current) {
      const node = body.current;
      // One running phase, so the bob slows down and speeds up without a jump.
      bob.current += Math.min(dt, 0.1) * mix(w, BOB_RATE);
      const sway = Math.sin(bob.current) * mix(w, BOB_SIZE);
      node.position.y = lift.current + (lift.current < 0.05 ? sway : 0);
      node.visible = birth.current > 0.01;
      const tilt = w.unsure * 0.23 - x * (0.05 + 0.16 * w.navigate - 0.05 * w.unsure);
      node.rotation.z += (tilt - node.rotation.z) * step;
      node.rotation.y += (x * (0.09 + 0.06 * w.listen) - node.rotation.y) * step;
      node.rotation.x += (y * 0.09 + 0.09 * w.listen - node.rotation.x) * step;
      // He swells toward you as he listens, settles wider while he thinks,
      // and stretches a little on each beat as he talks.
      const swell = 1 + 0.012 * w.listen + 0.03 * listening;
      const size = 0.9 * birth.current * swell;
      node.scale.set(
        size * (1 + 0.02 * w.think - 0.008 * speaking),
        size * (1 - 0.03 * w.think + 0.018 * speaking),
        size * (1 + 0.02 * w.think - 0.008 * speaking),
      );
      node.scale.y += birth.current * (Math.sin(time * 2.2) * 0.009 + Math.min(0, lift.current) * 0.9);
    }
    const wave = w.think * (0.2 + 0.08 * Math.sin(time * 2)) + w.talk * (0.25 + 0.75 * energy);
    if (shell.current) {
      shell.current.emissiveIntensity += ((wave * 0.04) - shell.current.emissiveIntensity) * step;
      shell.current.attenuationColor.lerpColors(cool, hot, wave * 0.1);
    }
    if (glow.current) glow.current.intensity += ((wave * 0.4) - glow.current.intensity) * step;
    if (ember.current) ember.current.opacity += ((wave * 0.95) - ember.current.opacity) * step;
    if (emberMesh.current) emberMesh.current.scale.setScalar(1.05 + wave * 0.32);
    if (halo.current) halo.current.opacity = w.listen * (0.85 + 0.15 * energy);
  });

  return (
    <group ref={body} scale={0.9}>
      {/* Just behind his widest outline, so it stays centred when he leans; his body hides the middle. */}
      <sprite position={[0, 0, -0.06]} scale={[2.16, 2.48, 1]}>
        <spriteMaterial ref={halo} map={haloMap} transparent depthWrite={false} opacity={0} />
      </sprite>
      <mesh geometry={geometry} renderOrder={0}>
        <meshBasicMaterial colorWrite={false} depthWrite />
      </mesh>
      <Galaxy geometry={geometry} blend={blend} />
      <mesh geometry={geometry} renderOrder={1}>
        <meshPhysicalMaterial
          ref={shell}
          color={SHELL}
          emissive="#ffd8c4"
          emissiveIntensity={0}
          roughness={0.06}
          metalness={0}
          transmission={0.9}
          thickness={0.5}
          ior={1.12}
          attenuationColor="#8edff2"
          attenuationDistance={2.2}
          clearcoat={0.35}
          clearcoatRoughness={0.25}
          envMapIntensity={0.36}
        />
      </mesh>
      <sprite ref={emberMesh} position={[0, -0.2, 1.05]} renderOrder={1}>
        <spriteMaterial ref={ember} map={glowMap} transparent depthWrite={false} opacity={0} toneMapped={false} />
      </sprite>
      <pointLight ref={glow} position={[0, -0.2, 0.45]} color="#ffc8a4" intensity={0} distance={1.8} decay={2} />
      <Eye look={look} position={[-0.34, -0.02, 0]} radius={0.2} />
      <Eye look={look} position={[0.36, 0.04, 0]} radius={0.175} />
      <mesh position={[-0.46, -0.4, 0.48]}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshBasicMaterial color="#f0c2b0" />
      </mesh>
    </group>
  );
}

/** Resolution of the pass the glass sees through, relative to the canvas. */
const TRANSMISSION_SCALE = 0.5;

/** The glass's colour, which also tints everything seen through it. */
const SHELL = '#82d0ed';

/** Linear-light colour as a plain vec3, floored so dividing by it stays sane. */
function linear(hex: string) {
  const c = new Color(hex);
  return new Vector3(Math.max(c.r, 0.2), Math.max(c.g, 0.2), Math.max(c.b, 0.2));
}

/** Display-space colour as a plain vec3: the orb's palette math expects it unconverted. */
function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** The galaxy's colours: a deep blue for space, then sky cyan, violet and a pink that echoes his blush. */
const WARM = { anchor: rgb('#2f5fd0'), a: rgb('#4fd2ff'), b: rgb('#8a5cff'), c: rgb('#ff74a8') };
/** When he's unsure the galaxy cools. */
const COOL = { anchor: rgb('#2a4aa8'), a: rgb('#9fd8ff'), b: rgb('#6f8cff'), c: rgb('#a6c8ff') };

/** How the galaxy moves in each mood: pace, spin, "voice" and brightness. */
const GALAXY_SPEED: Record<Mood, number> = { idle: 0.55, listen: 0.8, think: 1.1, talk: 1.15, unsure: 0.45, navigate: 1.4 };
const GALAXY_SPIN: Record<Mood, number> = { idle: 1, listen: 1, think: 1.15, talk: 1, unsure: 0.8, navigate: 1.4 };
const GALAXY_VOICE: Record<Mood, number> = { idle: 0, listen: 0, think: 0.1, talk: 0.18, unsure: 0, navigate: 0.12 };
const GALAXY_GLOW: Record<Mood, number> = { idle: 1.15, listen: 1.25, think: 1.35, talk: 1.45, unsure: 1, navigate: 1.35 };

/** Share of the shell the galaxy core fills: nearly all of it across, but flatter, so the blush stays in front. */
const CORE: [number, number, number] = [0.9, 0.9, 0.5];

/**
 * A galaxy on an opaque core inside the shell. The glass samples what's behind
 * it, so the galaxy shows through softened and tinted, under the eyes and blush.
 */
function Galaxy({ geometry, blend }: { geometry: SphereGeometry; blend: RefObject<Blend> }) {
  const mesh = useRef<Mesh>(null);
  const uniforms = useMemo(() => ({
    uRes: { value: new Vector2(200, 200) },
    uBg: { value: rgb('#0b1630') },
    uAnchor: { value: WARM.anchor.clone() },
    uC0: { value: WARM.a.clone() },
    uC1: { value: WARM.b.clone() },
    uC2: { value: WARM.c.clone() },
    uTime: { value: 0 },
    uPhase: { value: PHASE },
    uAudio: { value: 0 },
    uSpin: { value: 0 },
    uArch: { value: ARCHETYPE },
    uGlow: { value: 1 },
    uRim: { value: rgb('#bfe6f3') },
    uLift: { value: rgb('#b4e4f6') },
    uLiftAmt: { value: 0.5 },
    uTint: { value: linear(SHELL) },
    uGain: { value: 1.8 },
    uWave: { value: 0 },
    uClock: { value: 0 },
    uHidden: { value: 0 },
  }), []);
  const spin = useMemo(() => createSpin(), []);
  const pace = useRef({ time: 0 });

  // The glass sees the core through its own render pass. On the main pass the
  // shell hides the core entirely, so the shader stops at once there: half the cost.
  useLayoutEffect(() => {
    const node = mesh.current;
    if (!node) return;
    node.onBeforeRender = (renderer, _scene, _camera, _geometry, material) => {
      const shader = material as ShaderMaterial;
      shader.uniforms.uHidden.value = renderer.getRenderTarget() === null ? 1 : 0;
      shader.uniformsNeedUpdate = true;
    };
  }, []);
  const scale = useMemo(() => new Vector3(), []);

  useFrame((state, dt) => {
    const node = mesh.current;
    if (!node) return;
    const step = Math.min(dt, 0.1);
    const { w, energy, clock } = blend.current;
    const speed = mix(w, GALAXY_SPEED);
    pace.current.time += step * speed;
    // The orb was made to hear a voice: here it hears your typing and his speech.
    const voice = mix(w, GALAXY_VOICE) + energy * (0.35 * w.listen + 0.6 * w.talk);
    // Write to the material's own uniforms: what it holds can be a copy of ours.
    const u = (node.material as ShaderMaterial).uniforms as typeof uniforms;
    u.uAudio.value = spin.step(step * speed, voice, mix(w, GALAXY_SPIN));
    u.uSpin.value = spin.angle;
    u.uTime.value = pace.current.time;
    u.uGlow.value = mix(w, GALAXY_GLOW);
    u.uWave.value = w.think;
    u.uClock.value = clock;
    u.uAnchor.value.lerpVectors(WARM.anchor, COOL.anchor, w.unsure);
    u.uC0.value.lerpVectors(WARM.a, COOL.a, w.unsure);
    u.uC1.value.lerpVectors(WARM.b, COOL.b, w.unsure);
    u.uC2.value.lerpVectors(WARM.c, COOL.c, w.unsure);
    // How many pixels tall the core is on screen: the orb thins its stars when small.
    node.getWorldScale(scale);
    const cam = state.camera as typeof state.camera & { fov?: number };
    const span = 2 * Math.abs(cam.position.z) * Math.tan(((cam.fov ?? 30) * Math.PI) / 360);
    const px = (2 * 1.08 * scale.y / span) * state.size.height * state.gl.getPixelRatio() * TRANSMISSION_SCALE;
    u.uRes.value.set(px, px);
  });

  return (
    <mesh ref={mesh} geometry={geometry} scale={CORE} renderOrder={-1}>
      <shaderMaterial uniforms={uniforms} vertexShader={GALAXY_VERTEX} fragmentShader={GALAXY_FRAGMENT} toneMapped={false} />
    </mesh>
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
    const tx = x + lx * 0.043;
    const ty = y - ly * 0.049;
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
