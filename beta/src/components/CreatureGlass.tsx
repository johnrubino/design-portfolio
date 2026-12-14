import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ACESFilmicToneMapping,
  BackSide,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PMREMGenerator,
  PointLight,
  Scene,
  SphereGeometry,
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
          gl.toneMappingExposure = 1.05;
        }}
      >
        <Studio />
        <hemisphereLight args={['#f7fbfc', '#e7ebec', 0.7]} />
        <directionalLight position={[2.4, 3.2, 4]} intensity={1.15} color="#ffffff" />
        <directionalLight position={[-2.6, -0.4, 1.5]} intensity={0.2} color="#e7f3f4" />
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
      new MeshBasicMaterial({ color: '#f4f8f8', side: BackSide }),
    );
    const key = new Mesh(new SphereGeometry(1.1, 16, 16), new MeshBasicMaterial({ color: '#ffffff' }));
    key.position.set(2.2, 3.4, 4);
    const warm = new Mesh(new SphereGeometry(0.7, 16, 16), new MeshBasicMaterial({ color: '#ffe7da' }));
    warm.position.set(-3.2, 0.4, 2.4);
    envScene.add(shell, key, warm);
    const env = pmrem.fromScene(envScene, 0).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.8;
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
  const cool = useMemo(() => new Color('#c5e4ea'), []);
  const hot = useMemo(() => new Color('#f2cbb8'), []);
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
    const wave = talking ? 0.72 + Math.sin(state.clock.elapsedTime * (Math.PI * 2) / 2.2) * 0.28 : 0;
    const step = 1 - Math.exp(-3.2 * dt);
    if (shell.current) {
      shell.current.emissive.set('#ffd4be');
      shell.current.emissiveIntensity += ((wave * 0.7) - shell.current.emissiveIntensity) * step;
      shell.current.attenuationColor.lerpColors(cool, hot, wave);
    }
    if (glow.current) glow.current.intensity += ((wave * 4) - glow.current.intensity) * step;
  });

  return (
    <group ref={body} scale={0.9}>
      <mesh geometry={geometry} renderOrder={1}>
        <meshPhysicalMaterial
          ref={shell}
          color="#f4fbfc"
          emissive="#ffd4be"
          emissiveIntensity={0}
          roughness={0.1}
          metalness={0}
          transmission={0.92}
          thickness={0.55}
          ior={1.15}
          attenuationColor="#c5e4ea"
          attenuationDistance={1.5}
          clearcoat={0.5}
          clearcoatRoughness={0.2}
          envMapIntensity={0.5}
        />
      </mesh>
      <pointLight ref={glow} color="#ffd0b4" intensity={0} distance={3} decay={2} />
      <Eye look={look} position={[-0.3, -0.02, 0.84]} radius={0.2} />
      <Eye look={look} position={[0.32, 0.04, 0.82]} radius={0.175} />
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
  const blink = useRef(false);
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
    if (!node || !shell) return;
    const tx = x + look.current.x * 0.055;
    const ty = y - look.current.y * 0.045;
    const k = 1 - Math.exp(-8 * dt);
    node.position.x += (tx - node.position.x) * k;
    node.position.y += (ty - node.position.y) * k;
    const open = blink.current ? 0.08 : 1;
    const bk = 1 - Math.exp(-26 * dt);
    shell.scale.y += (open - shell.scale.y) * bk;
  });

  return (
    <group ref={group} position={position} renderOrder={2}>
      <group ref={lid}>
        <mesh scale={[1, 1, 0.42]}>
          <sphereGeometry args={[radius, 32, 32]} />
          <meshStandardMaterial color="#0c141c" roughness={0.28} metalness={0.02} />
        </mesh>
        <mesh position={[-radius * 0.22, radius * 0.28, radius * 0.36]}>
          <sphereGeometry args={[radius * 0.22, 16, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>
    </group>
  );
}
