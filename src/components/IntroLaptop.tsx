import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox, ContactShadows } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const LINES = [
  "ANOMALYXIS BIOS v9.0.1 — (c) 2026",
  "> checking memory lattice ........ 128 PB OK",
  "> calibrating temporal sensors ... OK",
  "> mounting /reality ............... READ-ONLY",
  "> mounting /anomaly ............... OK",
  "> decrypting origin signal ........",
  "  ██████████████████████ 100%",
  "> WARNING: geometry exceeds known dimensions",
  "> override accepted.",
  "",
  "  WELCOME, OBSERVER.",
];
const T_OPEN = 1.8, T_BOOT = 5.2, T_DIVE = 6.8;
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

function Laptop({ onDone }: { onDone: () => void }) {
  const lid = useRef<THREE.Group>(null);
  const t = useRef(0);
  const done = useRef(false);
  const lastN = useRef(-1);
  const { camera } = useThree();
  const { canvas, ctx, tex } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024; canvas.height = 640;
    const ctx = canvas.getContext("2d")!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, tex };
  }, []);
  const screenMat = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.PointLight>(null);

  const draw = (n: number, power: number, cursor: boolean) => {
    ctx.fillStyle = "#0d0b09"; ctx.fillRect(0, 0, 1024, 640);
    if (power > 0) {
      const g = ctx.createRadialGradient(512, 320, 50, 512, 320, 700);
      g.addColorStop(0, `rgba(60,44,28,${0.6 * power})`); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 640);
      ctx.font = "24px 'IBM Plex Mono', monospace";
      LINES.slice(0, n).forEach((l, i) => {
        ctx.fillStyle = i === LINES.length - 1 ? "#f0dcc0" : i === 7 ? "#d98f5c" : "#c9b498";
        ctx.fillText(l, 60, 80 + i * 44);
      });
      if (cursor) { ctx.fillStyle = "#e8d2b4"; ctx.fillRect(60 + (LINES[n - 1]?.length ?? 0) * 14.5, 60 + (n - 1) * 44, 14, 26); }
      for (let y = 0; y < 640; y += 4) { ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(0, y, 1024, 1); }
    }
    tex.needsUpdate = true;
  };

  useFrame((state, d) => {
    const dt = Math.min(d, 0.05);
    t.current += dt;
    const time = t.current;
    const open = ease(clamp(time / T_OPEN));
    if (lid.current) lid.current.rotation.x = THREE.MathUtils.lerp(Math.PI / 2 - 0.02, -0.22, open);
    const power = clamp((time - T_OPEN + 0.2) / 0.6);
    const n = Math.floor(clamp((time - T_OPEN - 0.3) / (T_BOOT - T_OPEN - 0.6)) * LINES.length);
    const cur = Math.floor(time * 3) % 2 === 0;
    const key = n * 2 + (cur ? 1 : 0) + Math.round(power * 10) * 100;
    if (key !== lastN.current) { lastN.current = key; draw(n, power, cur); }
    if (glow.current) glow.current.intensity = power * 6 * (0.95 + Math.random() * 0.05);
    // camera: orbit then dive
    const orbit = ease(clamp(time / T_BOOT));
    const dive = ease(clamp((time - T_BOOT) / (T_DIVE - T_BOOT)));
    const a = THREE.MathUtils.lerp(0.9, 0, orbit);
    const r = THREE.MathUtils.lerp(5.6, 4.2, orbit);
    const start = new THREE.Vector3(Math.sin(a) * r, THREE.MathUtils.lerp(2.6, 1.6, orbit), Math.cos(a) * r - 0.6);
    const end = new THREE.Vector3(0, 0.95, -0.72);
    // portrait phones: widen lens + pull back so the whole laptop fits
    const asp = state.size.width / state.size.height;
    const fit = asp < 1 ? 1 + (1 - asp) * 1.1 : 1;
    const cam = camera as THREE.PerspectiveCamera;
    const fov = asp < 1 ? 48 : 38;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    start.multiplyScalar(fit);
    camera.position.lerpVectors(start, end, dive);
    camera.lookAt(0, THREE.MathUtils.lerp(0.5, 0.95, Math.max(orbit * 0.6, dive)), -1.1);
    state.scene.rotation.y = Math.sin(time * 0.3) * 0.02 * (1 - dive);
    if (time > T_DIVE && !done.current) { done.current = true; onDone(); }
  });
  void canvas;

  return (
    <group>
      <pointLight ref={glow} position={[0, 0.9, -0.4]} color="#e6b98a" distance={4} intensity={0} />
      {/* base */}
      <RoundedBox args={[3, 0.12, 2]} radius={0.05} position={[0, 0, 0]}>
        <meshStandardMaterial color="#5a544d" metalness={0.85} roughness={0.35} />
      </RoundedBox>
      <mesh position={[0, 0.061, -0.15]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[2.5, 1.0]} />
        <meshStandardMaterial color="#141210" roughness={0.8} />
      </mesh>
      {Array.from({ length: 5 }).map((_, row) =>
        Array.from({ length: 14 }).map((__, c) => (
          <mesh key={`${row}-${c}`} position={[-1.13 + c * 0.174, 0.072, -0.55 + row * 0.19]}>
            <boxGeometry args={[0.15, 0.02, 0.16]} />
            <meshStandardMaterial color="#1c1a18" roughness={0.55} metalness={0.2} />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.062, 0.62]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.0, 0.55]} />
        <meshStandardMaterial color="#3a3632" metalness={0.8} roughness={0.25} />
      </mesh>
      {/* lid */}
      <group ref={lid} position={[0, 0.06, -0.98]} rotation-x={Math.PI / 2}>
        <RoundedBox args={[3, 1.9, 0.06]} radius={0.03} position={[0, 0.95, 0]}>
          <meshStandardMaterial color="#5a544d" metalness={0.85} roughness={0.33} />
        </RoundedBox>
        <mesh position={[0, 0.95, 0.032]}>
          <planeGeometry args={[2.82, 1.76]} />
          <meshStandardMaterial color="#050505" roughness={0.1} />
        </mesh>
        <mesh position={[0, 0.97, 0.034]}>
          <planeGeometry args={[2.64, 1.65]} />
          <meshBasicMaterial ref={screenMat} map={tex} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

export default function IntroLaptop({ onDone }: { onDone: () => void }) {
  return (
    <Canvas camera={{ position: [4, 2.6, 4], fov: 38, near: 0.05 }} dpr={typeof window !== "undefined" && innerWidth < 768 ? [1, 1.5] : [1, 2]} gl={{ antialias: true, powerPreference: "high-performance" }}>
      <color attach="background" args={["#0e0c0a"]} />
      <fog attach="fog" args={["#0e0c0a", 6, 14]} />
      <ambientLight intensity={0.35} />
      <spotLight position={[3, 6, 3]} angle={0.4} penumbra={1} intensity={40} color="#f2dcc0" />
      <Environment resolution={256}>
        <Lightformer intensity={1.5} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer intensity={2} color="#d9a777" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 0.6, 1]} />
        <Lightformer intensity={1} position={[5, 2, 2]} rotation-y={-Math.PI / 2} scale={[10, 1, 1]} />
      </Environment>
      <Laptop onDone={onDone} />
      <ContactShadows position={[0, -0.07, 0]} opacity={0.7} scale={10} blur={2.5} far={2} />
    </Canvas>
  );
}
