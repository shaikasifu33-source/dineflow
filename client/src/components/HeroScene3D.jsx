import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles, useTexture } from '@react-three/drei';
import * as THREE from 'three';

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Animated translucent 3D steam plumes rising smoothly from the hot Dum Biryani handi.
 */
const SteamPlumes = () => {
  const puffsRef = useRef([]);
  const seeds = useMemo(
    () => [
      { x: -0.35, z: 0.15, speed: 0.42, offset: 0.0, scale: 0.28 },
      { x: 0.25, z: -0.2, speed: 0.36, offset: 0.3, scale: 0.32 },
      { x: 0.0, z: 0.3, speed: 0.48, offset: 0.6, scale: 0.24 },
      { x: -0.15, z: -0.25, speed: 0.4, offset: 0.85, scale: 0.3 },
      { x: 0.38, z: 0.18, speed: 0.34, offset: 1.1, scale: 0.26 },
    ],
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    puffsRef.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const cfg = seeds[idx];
      const cycle = ((t * cfg.speed + cfg.offset) % 1);
      mesh.position.y = 0.2 + cycle * 1.9;
      mesh.position.x = cfg.x + Math.sin(t * 1.4 + idx) * 0.16;
      mesh.position.z = cfg.z + Math.cos(t * 1.2 + idx) * 0.12;
      const s = cfg.scale * (0.7 + cycle * 1.15);
      mesh.scale.set(s, s * 1.25, s);
      if (mesh.material) {
        mesh.material.opacity = Math.sin(cycle * Math.PI) * 0.19;
      }
    });
  });

  return (
    <group>
      {seeds.map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            puffsRef.current[idx] = el;
          }}
        >
          <sphereGeometry args={[1, 18, 18]} />
          <meshStandardMaterial
            color="#FFF7EC"
            transparent
            opacity={0.14}
            depthWrite={false}
            roughness={1}
          />
        </mesh>
      ))}
    </group>
  );
};

/**
 * 3D Copper & Gold Handi Bowl filled with textured Hyderabadi Chicken Dum Biryani + floating spices.
 */
const BiryaniHandi3D = ({ pointer }) => {
  const groupRef = useRef();
  const spiceOrbitRef = useRef();

  const biryaniTexture = useTexture('/images/menu/hero-biryani.jpg');
  biryaniTexture.colorSpace = THREE.SRGBColorSpace;
  biryaniTexture.center.set(0.5, 0.5);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.24;
      const targetX = 0.28 + (pointer.y || 0) * 0.16;
      const targetZ = -(pointer.x || 0) * 0.15;
      groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.06;
      groupRef.current.rotation.z += (targetZ - groupRef.current.rotation.z) * 0.06;
    }
    if (spiceOrbitRef.current) {
      spiceOrbitRef.current.rotation.y = -t * 0.38;
    }
  });

  return (
    <Float speed={1.7} rotationIntensity={0.18} floatIntensity={0.45}>
      <group ref={groupRef} position={[0, -0.2, 0]} rotation={[0.28, 0, 0]}>
        {/* Outer Dark Royal Charger Plate */}
        <mesh position={[0, -0.68, 0]}>
          <cylinderGeometry args={[2.25, 2.0, 0.1, 64]} />
          <meshStandardMaterial color="#1B191C" roughness={0.28} metalness={0.65} />
        </mesh>

        {/* Gold Charger Trim */}
        <mesh position={[0, -0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.16, 0.035, 20, 80]} />
          <meshStandardMaterial color="#FFC857" roughness={0.18} metalness={0.92} />
        </mesh>

        {/* Sculpted Copper-Burgundy Handi Bowl */}
        <mesh position={[0, -0.28, 0]}>
          <cylinderGeometry args={[1.68, 1.15, 0.72, 64]} />
          <meshStandardMaterial color="#641E35" roughness={0.3} metalness={0.72} />
        </mesh>

        {/* Handi Hammered Brass Rim */}
        <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.66, 0.065, 24, 80]} />
          <meshStandardMaterial color="#FFC857" roughness={0.2} metalness={0.9} />
        </mesh>

        {/* Sculpted Biryani Mound Surface with Real Biryani Photograph */}
        <mesh position={[0, 0.06, 0]} scale={[1, 0.22, 1]}>
          <sphereGeometry args={[1.56, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            map={biryaniTexture}
            roughness={0.55}
            metalness={0.05}
          />
        </mesh>

        {/* Floating Whole Spices (Cardamom, Saffron, Cinnamon, Clove Orbs) */}
        <group ref={spiceOrbitRef}>
          {[
            { pos: [1.95, 0.45, 0.4], color: '#FFC857', size: 0.11 },
            { pos: [-1.92, 0.35, -0.5], color: '#36B37E', size: 0.1 },
            { pos: [0.55, 0.78, -1.85], color: '#FF8738', size: 0.12 },
            { pos: [-0.85, 0.7, 1.78], color: '#FFC857', size: 0.1 },
            { pos: [1.35, 0.9, -1.25], color: '#FF8738', size: 0.09 },
          ].map((orb, idx) => (
            <mesh key={idx} position={orb.pos}>
              <dodecahedronGeometry args={[orb.size, 0]} />
              <meshStandardMaterial
                color={orb.color}
                emissive={orb.color}
                emissiveIntensity={0.35}
                roughness={0.3}
                metalness={0.5}
              />
            </mesh>
          ))}
        </group>

        {/* Rising Hot Steam */}
        <SteamPlumes />
      </group>
    </Float>
  );
};

/**
 * Fallback real photograph presentation with CSS depth, floating & steam when WebGL is unavailable.
 */
const BiryaniPhotoFallback = () => (
  <div className="relative w-full h-[360px] sm:h-[440px] flex items-center justify-center">
    <div className="relative w-72 h-72 sm:w-96 sm:h-96 flex items-center justify-center">
      <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-burgundy-700/60 via-saffron-500/40 to-gold-400/40 blur-3xl animate-pulse-soft" />
      <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-full p-2 bg-gradient-to-br from-gold-400 via-saffron-500 to-burgundy-700 shadow-2xl animate-float-slow">
        <img
          src="/images/menu/hero-biryani.jpg"
          alt="Hyderabadi Chicken Dum Biryani"
          className="w-full h-full object-cover rounded-full border-4 border-charcoal"
        />
      </div>
    </div>
  </div>
);

const HeroScene3D = () => {
  const [webglReady, setWebglReady] = useState(true);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl');
      if (!gl) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }
  }, []);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setPointer({ x: nx, y: ny });
  };

  if (!webglReady) {
    return <BiryaniPhotoFallback />;
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPointer({ x: 0, y: 0 })}
      className="relative w-full h-[360px] sm:h-[440px] lg:h-[500px] select-none"
      aria-label="Interactive 3D Hyderabadi Chicken Dum Biryani"
    >
      <SceneErrorBoundary fallback={<BiryaniPhotoFallback />}>
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 1.65, 5.1], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.95} color="#FFF7EC" />
          <directionalLight position={[4, 6, 5]} intensity={1.7} color="#FFE4B5" />
          <pointLight position={[-4, 2, 3]} intensity={1.4} color="#FF8738" />
          <pointLight position={[3, -1, -3]} intensity={1.2} color="#641E35" />

          <Suspense fallback={null}>
            <BiryaniHandi3D pointer={pointer} />
          </Suspense>

          <Sparkles
            count={42}
            scale={[5.2, 3.8, 4]}
            size={2.2}
            speed={0.32}
            opacity={0.55}
            color="#FFC857"
          />
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
};

export default HeroScene3D;
