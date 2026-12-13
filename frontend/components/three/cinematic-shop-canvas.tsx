"use client";

import { Component, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as THREE from "three";
import type { StorefrontFrame } from "@/components/landing/storefront-story";
import { buildModel, STORE_MATERIALS } from "./storefront-model";
import { StorefrontBackdrop } from "./storefront-backdrop";

type Position = [number, number, number];
type SceneProps = {
  frame: RefObject<StorefrontFrame>;
  invalidate: RefObject<(() => void) | null>;
  compact: boolean;
  visible: boolean;
  stockBudget: number;
  onReady: (ready: boolean) => void;
};

function InstanceBatch({ pieces, geometry }: { pieces: ReturnType<typeof buildModel>; geometry: THREE.BufferGeometry }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const transform = new THREE.Object3D();
    pieces.forEach(({ at, size }, index) => {
      transform.position.set(...at);
      transform.scale.set(...size);
      transform.updateMatrix();
      mesh.current?.setMatrixAt(index, transform.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [pieces]);
  const material = STORE_MATERIALS[pieces[0].material];
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, pieces.length]} castShadow receiveShadow>
      <meshStandardMaterial {...material} />
    </instancedMesh>
  );
}

function RetailModel({ compact }: { compact: boolean }) {
  const batches = useMemo(() => {
    const groups: Record<string, ReturnType<typeof buildModel>> = {};
    buildModel(compact).forEach((piece) => {
      const key = `${piece.shape}:${piece.material}`;
      (groups[key] ??= []).push(piece);
    });
    return Object.entries(groups);
  }, [compact]);

  const box = useMemo(() => compact ? new THREE.BoxGeometry(1, 1, 1) : new RoundedBoxGeometry(1, 1, 1, 1, 0.035), [compact]);
  const round = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, compact ? 8 : 14), [compact]);
  useEffect(() => () => { box.dispose(); round.dispose(); }, [box, round]);

  return batches.map(([name, pieces]) => (
    <InstanceBatch key={`${name}-${pieces.length}`} pieces={pieces} geometry={pieces[0].shape === "box" ? box : round} />
  ));
}

function Plaque({ position, width, height, title, subtitle, paper = false }: {
  position: Position; width: number; height: number; title: string; subtitle?: string; paper?: boolean;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = paper ? "#e9d49b" : "#233d30";
      context.fillRect(0, 0, 512, 128);
      context.strokeStyle = paper ? "#8b7041" : "#c5a26b";
      context.lineWidth = 4;
      context.strokeRect(8, 8, 496, 112);
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = paper ? "#293c2d" : "#f5e8c4";
      context.font = title === "SHOPPILOT" ? "bold 61px Georgia" : "bold 44px sans-serif";
      context.fillText(title, 256, subtitle ? 49 : 68, 450);
      if (subtitle) {
        context.font = "600 22px sans-serif";
        context.fillText(subtitle, 256, 98, 450);
      }
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 2;
    return map;
  }, [title, subtitle, paper]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={position}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

const ROUTES: Position[][] = [
  [[-3.08, 2.17, -1.48], [-2.7, 2.75, -0.8], [-1.45, 2.25, -0.33], [0, 1.43, 0.17]],
  [[2.84, 2.07, -1.58], [2.26, 2.66, -0.83], [1.03, 2.22, -0.24], [0, 1.43, 0.17]],
  [[0.02, 1.05, -2.33], [0.04, 1.62, -1.65], [0.025, 1.71, -0.61], [0, 1.43, 0.17]],
  [[0, 1.43, 0.17], [0.94, 2.19, 0.45], [1.69, 2.12, 1.28], [2.76, 1.56, 1.75]],
  [[0, 1.43, 0.17], [-0.93, 2.03, 0.54], [-1.65, 2.05, 1.28], [-2.84, 1.25, 1.83]],
];

function SignalRoutes({ frame, compact }: { frame: RefObject<StorefrontFrame>; compact: boolean }) {
  const lineMaterial = useRef<THREE.LineBasicMaterial>(null);
  const particles = useRef<THREE.InstancedMesh>(null);
  const count = compact ? 2 : 4;
  const curves = useMemo(() => ROUTES.map(([a,b,c,d]) => new THREE.CubicBezierCurve3(
    new THREE.Vector3(...a), new THREE.Vector3(...b), new THREE.Vector3(...c), new THREE.Vector3(...d),
  )), []);
  const vertices = useMemo(() => {
    const positions: number[] = [];
    curves.forEach((curve) => {
      const points = curve.getPoints(compact ? 9 : 20);
      for (let i = 1; i < points.length; i++) positions.push(...points[i - 1].toArray(), ...points[i].toArray());
    });
    return new Float32Array(positions);
  }, [curves, compact]);
  const transform = useMemo(() => new THREE.Object3D(), []);

  useFrame(() => {
    const { traffic, network } = frame.current;
    if (!particles.current || !lineMaterial.current) return;
    lineMaterial.current.opacity = 0.14 + traffic * 0.16 + network * 0.13;
    curves.forEach((curve, index) => {
      for (let dot = 0; dot < count; dot++) {
        const offset = (traffic * 4 + dot / count + index * 0.13) % 1;
        curve.getPointAt(offset, transform.position);
        transform.scale.setScalar(0.023 + network * 0.013 + 0.017 * Math.sin(Math.PI * offset));
        transform.updateMatrix();
        particles.current?.setMatrixAt(index * count + dot, transform.matrix);
      }
    });
    particles.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <lineSegments>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[vertices, 3]} /></bufferGeometry>
        <lineBasicMaterial ref={lineMaterial} color="#e4b879" transparent opacity={0.15} depthWrite={false} toneMapped={false} />
      </lineSegments>
      <instancedMesh ref={particles} args={[undefined, undefined, count * curves.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 4]} />
        <meshBasicMaterial color="#ffe0a3" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

function StationDetails({ frame, stockBudget }: { frame: RefObject<StorefrontFrame>; stockBudget: number }) {
  const inventory = useRef<THREE.Group>(null);
  const forecast = useRef<THREE.Group>(null);
  const finance = useRef<THREE.Group>(null);
  const promotion = useRef<THREE.Group>(null);
  const stockColor = useRef<THREE.MeshBasicMaterial>(null);
  const originalForecast = [0.45, 0.53, 0.59, 0.69, 0.81, 0.94];
  useFrame(() => {
    const signal = frame.current;
    if (stockColor.current) stockColor.current.opacity = 0.12 + signal.stock * 0.55;
    if (inventory.current) inventory.current.position.y = signal.stock * 0.105;
    forecast.current?.children.forEach((bar, index) => {
      const height = originalForecast[index] * (0.38 + 0.62 * signal.forecast);
      bar.position.y = 1.285 + height / 2;
      bar.scale.y = height;
    });
    finance.current?.children.forEach((bar, index) => {
      const budgetRatio = THREE.MathUtils.clamp(stockBudget / 6500, 0.12, 1);
      const length = (index === 0 ? budgetRatio : 0.28) * (0.36 + signal.finance * 0.64);
      bar.position.x = 2.9 + length / 2;
      bar.scale.x = length;
    });
    if (promotion.current) {
      promotion.current.position.y = 0.13 * signal.promotion;
      promotion.current.rotation.x = -0.065 * signal.promotion;
    }
  });
  return (
    <>
      <Plaque position={[0, 3.266, -1.836]} width={4.18} height={0.55} title="SHOPPILOT" subtitle="MINI MART" />
      <Plaque position={[-3.07, 2.435, -1.56]} width={1.8} height={0.31} title="STOCKROOM" />
      <Plaque position={[2.8, 2.44, -1.96]} width={1.54} height={0.29} title="DEMAND" />
      <Plaque position={[2.83, 0.68, 2.535]} width={1.21} height={0.26} title="CHECKOUT" />
      <Plaque position={[-2.84, 0.48, 2.405]} width={1.45} height={0.25} title="MARKET DEALS" />
      <group ref={inventory}>
        <mesh position={[-3.13, 1.415, -1.57]}>
          <boxGeometry args={[2.29, 0.055, 0.03]} />
          <meshBasicMaterial ref={stockColor} color="#ffbb70" transparent opacity={0.12} toneMapped={false} />
        </mesh>
        <Plaque position={[-3.44, 1.65, -1.61]} width={0.9} height={0.23} title="LOW STOCK" paper />
        <Plaque position={[-2.7, 0.7, -1.50]} width={0.88} height={0.21} title="SURPLUS" paper />
      </group>
      <group ref={forecast}>
        {originalForecast.map((_, index) => (
          <mesh key={index} position={[2.05 + index * 0.29, 1.4, -1.918]}>
            <boxGeometry args={[0.17, 1, 0.075]} />
            <meshStandardMaterial color={index < 3 ? "#7ea486" : "#dbbb72"} emissive={index < 3 ? "#2a5140" : "#6d522e"} emissiveIntensity={0.44} roughness={0.55} />
          </mesh>
        ))}
      </group>
      <group ref={finance}>
        <mesh position={[3.2, 1.33, 1.74]}><boxGeometry args={[1, 0.1, 0.21]} /><meshStandardMaterial color="#6c9a72" roughness={0.55} /></mesh>
        <mesh position={[3, 1.33, 2.02]}><boxGeometry args={[1, 0.1, 0.21]} /><meshStandardMaterial color="#dfb777" roughness={0.49} /></mesh>
      </group>
      <group ref={promotion}>
        <Plaque position={[-2.86, 1.36, 2.36]} width={1.06} height={0.34} title="BUNDLE DEAL" paper />
      </group>
    </>
  );
}

function StoreScene({ frame, invalidate, compact, stockBudget, visible, onReady }: SceneProps) {
  const { camera, size, gl, invalidate: requestRender } = useThree();
  const lookAt = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    const canvas = gl.domElement;
    const onLost = (event: Event) => { event.preventDefault(); onReady(false); };
    const onRestored = () => { onReady(true); requestRender(); };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    invalidate.current = requestRender;
    onReady(true);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      invalidate.current = null;
    };
  }, [gl, invalidate, requestRender, onReady]);

  useEffect(() => {
    if (visible) requestRender();
  }, [requestRender, visible, compact, stockBudget]);

  useFrame(() => {
    const { x, y, z, lookX, lookY, lookZ } = frame.current;
    const aspect = size.width / Math.max(1, size.height);
    const widen = Math.max(1, 1.04 / Math.max(0.37, aspect));
    lookAt.set(lookX, lookY, lookZ);
    camera.position.set(lookX + (x - lookX) * widen, lookY + (y - lookY) * widen, lookZ + (z - lookZ) * widen);
    camera.lookAt(lookAt);
  });

  return (
    <>
      <StorefrontBackdrop frame={frame} />
      <hemisphereLight args={["#fff0d0", "#596a5b", 1.65]} />
      <directionalLight position={[-4.8, 9.6, 5.5]} color="#ffe4bc" intensity={2.55}
        castShadow={!compact} shadow-mapSize-width={1024} shadow-mapSize-height={1024}
        shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={7} shadow-camera-bottom={-7}
        shadow-camera-near={0.5} shadow-camera-far={23} shadow-normalBias={0.025} shadow-bias={-0.0004} />
      <directionalLight position={[5, 4, -5]} color="#beddd1" intensity={1.35} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.65, 0]} receiveShadow>
        <circleGeometry args={[8.5, compact ? 32 : 80]} />
        <meshStandardMaterial color="#334d40" roughness={0.92} />
      </mesh>
      <RetailModel compact={compact} />
      <StationDetails frame={frame} stockBudget={stockBudget} />
      <SignalRoutes frame={frame} compact={compact} />
    </>
  );
}

class RendererFallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

export function CinematicShopCanvas(props: SceneProps) {
  const { compact, visible } = props;
  return (
    <RendererFallback>
      <Canvas
        shadows={!compact}
        frameloop={visible ? "demand" : "never"}
        dpr={compact ? 1 : [1, 1.35]}
        camera={{ fov: 36, near: 0.1, far: 60 }}
        gl={{ antialias: !compact, powerPreference: compact ? "low-power" : "default" }}
      >
        <StoreScene {...props} />
      </Canvas>
    </RendererFallback>
  );
}
