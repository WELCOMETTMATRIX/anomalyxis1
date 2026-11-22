import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, MeshDistortMaterial, Float } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/** Shared mutable state (no React re-renders per frame). */
export const scroll = { p: 0 };
export const interact = { x: 0, y: 0, pulse: 0, pulseAt: -10 };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const isMobile = () => typeof window !== "undefined" && (matchMedia("(pointer: coarse)").matches || innerWidth < 768);

function Core({ mobile }: { mobile: boolean }) {
  const g = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Mesh>(null);
  const rings = useRef<THREE.Group>(null);
  const shards = useRef<THREE.InstancedMesh>(null);
  const pts = useRef<THREE.Points>(null);
  const mat = useRef<any>(null);
  const light = useRef<THREE.PointLight>(null);
  const sp = useRef(0);
  const ptr = useRef({ x: 0, y: 0 });
  const N = mobile ? 70 : 140;
  const seeds = useMemo(() => Array.from({ length: N }, () => ({ r: 2.2 + Math.random() * 3.5, a: Math.random() * Math.PI * 2, y: (Math.random() - 0.5) * 3, s: 0.04 + Math.random() * 0.14, v: 0.05 + Math.random() * 0.25 })), [N]);
  const pGeo = useMemo(() => {
    const n = mobile ? 1200 : 2600, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const r = 6 + Math.random() * 18, t = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1); a.set([r * Math.sin(ph) * Math.cos(t), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(t)], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(a, 3)); return geo;
  }, [mobile]);
  useEffect(() => () => pGeo.dispose(), [pGeo]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, d) => {
    const dt = Math.min(d, 0.05), t = state.clock.elapsedTime;
    sp.current += (scroll.p - sp.current) * (1 - Math.exp(-4 * dt));
    ptr.current.x += (interact.x - ptr.current.x) * (1 - Math.exp(-3 * dt));
    ptr.current.y += (interact.y - ptr.current.y) * (1 - Math.exp(-3 * dt));
    interact.pulse *= Math.exp(-2.2 * dt);
    const pulse = interact.pulse;
    const p = sp.current;
    const breath = Math.sin(t * 1.3) * 0.5 + 0.5;
    const birth = smooth(0, 1, t / 2.5);
    const collapse = smooth(0.86, 0.98, p);
    const split = smooth(0.2, 0.45, p) * (1 - smooth(0.6, 0.75, p));
    const cam = state.camera;
    const aspect = state.size.width / state.size.height;
    const fit = aspect < 1 ? 1 + (1 - aspect) * 0.9 : 1;
    const ang = p * Math.PI * 2.2 + ptr.current.x * 0.5;
    const rad = (THREE.MathUtils.lerp(7, 4.2, smooth(0, 0.3, p)) + smooth(0.45, 0.7, p) * 3 - collapse * 2) * fit;
    cam.position.set(Math.sin(ang) * rad, 0.6 + Math.sin(p * Math.PI * 2) * 1.6 - ptr.current.y * 0.7, Math.cos(ang) * rad);
    cam.lookAt(smooth(0.1, 0.3, p) * (1 - smooth(0.5, 0.7, p)) * 1.4 * (aspect > 1.1 ? 1 : 0), aspect < 1 ? -0.4 * smooth(0, 0.1, p) : 0, 0);
    const s = birth * (1 - collapse) * (1 + breath * 0.025 + pulse * 0.12) + 0.0001;
    if (g.current) { g.current.scale.setScalar(s); g.current.rotation.y = t * 0.12 + p * 3 + pulse * 0.6; g.current.rotation.x = ptr.current.y * 0.3; }
    if (mat.current) { mat.current.distort = 0.25 + split * 0.45 + collapse * 0.5 + pulse * 0.5 + breath * 0.05; mat.current.speed = 1.2 + split * 3 + pulse * 6; }
    if (shell.current) { shell.current.rotation.x = t * 0.07; shell.current.rotation.z = t * 0.05; shell.current.scale.setScalar(1.6 + split * 1.4 + pulse * 1.2); }
    if (light.current) light.current.intensity = 30 + pulse * 120 + breath * 8;
    if (rings.current) rings.current.children.forEach((c, i) => { c.rotation.x = t * (0.1 + i * 0.05) + i; c.rotation.y = t * 0.08 * (i % 2 ? 1 : -1) + p * (i + 1); c.scale.setScalar(1 + split * (0.4 + i * 0.25) + pulse * (0.3 + i * 0.2)); });
    if (shards.current) {
      seeds.forEach((o, i) => { const a = o.a + t * o.v + p * 4; const r = o.r * (1 + split * 0.8 + pulse * 0.7) * (1 - collapse * 0.95);
        dummy.position.set(Math.cos(a) * r, o.y * (1 + split + pulse * 0.5) + Math.sin(t * o.v * 4 + i) * 0.08, Math.sin(a) * r); dummy.rotation.set(t * o.v * 3, a, i); dummy.scale.setScalar(o.s * birth * (1 - collapse)); dummy.updateMatrix(); shards.current!.setMatrixAt(i, dummy.matrix); });
      shards.current.instanceMatrix.needsUpdate = true;
    }
    if (pts.current) { pts.current.rotation.y = t * 0.01 + p + ptr.current.x * 0.1; pts.current.scale.setScalar((1 - collapse * 0.7) * (1 + pulse * 0.08)); }
  });

  return (
    <>
      <pointLight ref={light} position={[-4, -2, -3]} intensity={30} color="#c47a48" />
      <group ref={g}>
        <Float speed={1.5} rotationIntensity={0.4} floatIntensity={0.6}>
          <mesh>
            <icosahedronGeometry args={[1.25, mobile ? 40 : 64]} />
            <MeshDistortMaterial ref={mat} color="#2b2622" metalness={1} roughness={0.18} distort={0.3} speed={1.5} envMapIntensity={1.6} />
          </mesh>
          <mesh ref={shell}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#d8c3a5" wireframe transparent opacity={0.14} />
          </mesh>
        </Float>
        <group ref={rings}>
          {[2, 2.5, 3.1].map((r, i) => (
            <mesh key={r}><torusGeometry args={[r, 0.006 + i * 0.003, 8, mobile ? 120 : 220]} /><meshStandardMaterial color={i === 1 ? "#c98a5a" : "#e2d2bb"} metalness={0.8} roughness={0.3} /></mesh>
          ))}
        </group>
      </group>
      <instancedMesh ref={shards} args={[undefined, undefined, N]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#9a8c7a" metalness={0.95} roughness={0.2} flatShading />
      </instancedMesh>
      <points ref={pts} geometry={pGeo}>
        <pointsMaterial size={mobile ? 0.05 : 0.035} color="#d9c7ad" transparent opacity={0.55} sizeAttenuation depthWrite={false} />
      </points>
    </>
  );
}

export default function AnomalyScene() {
  const mobile = useMemo(isMobile, []);
  return (
    <Canvas camera={{ position: [0, 0.6, 7], fov: 40 }} dpr={mobile ? [1, 1.5] : [1, 2]} gl={{ antialias: !mobile, powerPreference: "high-performance" }} onCreated={({ gl }) => gl.domElement.parentElement?.parentElement?.setAttribute("data-scene-ready", "1")}>
      <color attach="background" args={["#100e0c"]} />
      <fog attach="fog" args={["#100e0c", 8, 30]} />
      <ambientLight intensity={0.12} />
      <directionalLight position={[5, 4, 3]} intensity={2.5} color="#f3dfc4" />
      <Environment resolution={mobile ? 128 : 256}>
        <Lightformer intensity={2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer intensity={3} color="#e0a878" position={[-6, 0, 0]} rotation-y={Math.PI / 2} scale={[20, 0.5, 1]} />
        <Lightformer intensity={1.5} color="#f5e8d6" position={[6, 1, 2]} rotation-y={-Math.PI / 2} scale={[20, 2, 1]} />
        <Lightformer intensity={1} position={[0, 0, -8]} scale={[10, 1, 1]} />
      </Environment>
      <Core mobile={mobile} />
    </Canvas>
  );
}
