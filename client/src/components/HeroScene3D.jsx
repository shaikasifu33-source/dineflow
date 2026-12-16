import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Sparkles, useTexture } from '@react-three/drei';
import { motion } from 'framer-motion';
import gsap from 'gsap';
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
 * Generates a radial alpha mask texture so the dark studio background of the
 * photorealistic Chicken Dum Biryani feathers seamlessly into the hero mesh
 * with zero rectangular borders while keeping the entire copper handi uncropped.
 */
const createRadialFeatherAlphaMap = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(256, 268, 155, 256, 256, 252);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.68, '#FFFFFF');
  grad.addColorStop(0.86, '#999999');
  grad.addColorStop(1, '#000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
};

/**
 * Generates a soft radial steam puff texture for natural rising aroma wisps.
 */
const createSoftSteamTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 247, 236, 0.34)');
  grad.addColorStop(0.5, 'rgba(255, 232, 204, 0.12)');
  grad.addColorStop(1, 'rgba(255, 247, 236, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
};

/**
 * Generates a soft warm glow / shadow sprite behind the bowl for 3D depth.
 */
const createWarmAmbientTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255, 164, 91, 0.34)');
  grad.addColorStop(0.55, 'rgba(100, 30, 53, 0.16)');
  grad.addColorStop(1, 'rgba(20, 16, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
};

/**
 * Subtle rising aroma steam wisps above the hot Chicken Dum Biryani.
 */
const BiryaniSteamWisps = () => {
  const spritesRef = useRef([]);
  const steamTexture = useMemo(() => createSoftSteamTexture(), []);

  useEffect(() => () => steamTexture.dispose(), [steamTexture]);

  const plumes = useMemo(
    () => [
      { x: -0.32, y: 0.45, z: 0.25, speed: 0.22, offset: 0.0, scale: 0.95 },
      { x: 0.18, y: 0.52, z: 0.28, speed: 0.19, offset: 0.36, scale: 1.05 },
      { x: -0.04, y: 0.48, z: 0.32, speed: 0.24, offset: 0.72, scale: 0.88 },
    ],
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    spritesRef.current.forEach((sprite, idx) => {
      if (!sprite) return;
      const cfg = plumes[idx];
      const cycle = (t * cfg.speed + cfg.offset) % 1;
      sprite.position.y = cfg.y + cycle * 1.15;
      sprite.position.x = cfg.x + Math.sin(t * 0.95 + idx * 1.6) * 0.12;
      sprite.position.z = cfg.z;
      const s = cfg.scale * (0.7 + cycle * 0.8);
      sprite.scale.set(s, s * 1.15, 1);
      sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.24;
    });
  });

  return (
    <group>
      {plumes.map((_, idx) => (
        <sprite
          key={idx}
          ref={(el) => {
            spritesRef.current[idx] = el;
          }}
        >
          <spriteMaterial map={steamTexture} transparent opacity={0.18} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
};

/**
 * Subtle floating spice & saffron motes orbiting gently in 3D space around the biryani.
 */
const FloatingSpiceParticles = ({ pointer }) => {
  const groupRef = useRef();

  const particles = useMemo(
    () => [
      { pos: [-1.85, 0.72, 0.55], size: 0.036, color: '#FFC857', speed: 1.1 },
      { pos: [1.82, 0.58, 0.45], size: 0.032, color: '#FF8738', speed: 0.9 },
      { pos: [-1.62, -0.82, 0.65], size: 0.03, color: '#86EFAC', speed: 1.25 },
      { pos: [1.68, -0.76, 0.55], size: 0.038, color: '#FFC857', speed: 1.0 },
      { pos: [0.25, 1.65, 0.35], size: 0.028, color: '#FF8738', speed: 1.3 },
      { pos: [-0.95, 1.48, 0.4], size: 0.03, color: '#FFC857', speed: 0.85 },
      { pos: [1.15, 1.32, 0.48], size: 0.026, color: '#FDE68A', speed: 1.15 },
    ],
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!groupRef.current) return;
    groupRef.current.rotation.y = (pointer.x || 0) * 0.14 + Math.sin(t * 0.25) * 0.06;
    groupRef.current.rotation.x = -(pointer.y || 0) * 0.08;
    groupRef.current.children.forEach((mesh, idx) => {
      const cfg = particles[idx];
      if (!cfg) return;
      mesh.position.y = cfg.pos[1] + Math.sin(t * cfg.speed + idx) * 0.1;
      mesh.rotation.x = t * 0.4;
      mesh.rotation.y = t * 0.5;
    });
  });

  return (
    <group ref={groupRef}>
      {particles.map((p, idx) => (
        <mesh key={idx} position={p.pos}>
          <icosahedronGeometry args={[p.size, 0]} />
          <meshStandardMaterial
            color={p.color}
            emissive={p.color}
            emissiveIntensity={0.45}
            roughness={0.35}
            metalness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
};

/**
 * Main Photorealistic 3D Hyderabadi Chicken Dum Biryani Stage.
 * Uses high-resolution studio photography with radial feathering, smooth slow rotation,
 * mouse-driven 3D parallax tilt, studio rim lighting, and rising aroma steam.
 */
const ChickenBiryani3DStage = ({ pointer }) => {
  const pivotRef = useRef();
  const bowlPlaneRef = useRef();
  const { gl } = useThree();

  const biryaniTexture = useTexture('/images/menu/hero-biryani.jpg');
  const alphaMap = useMemo(() => createRadialFeatherAlphaMap(), []);
  const glowTexture = useMemo(() => createWarmAmbientTexture(), []);

  useEffect(() => {
    biryaniTexture.colorSpace = THREE.SRGBColorSpace;
    biryaniTexture.anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy());
    biryaniTexture.minFilter = THREE.LinearMipmapLinearFilter;
    biryaniTexture.magFilter = THREE.LinearFilter;
    biryaniTexture.needsUpdate = true;

    return () => {
      alphaMap.dispose();
      glowTexture.dispose();
    };
  }, [biryaniTexture, alphaMap, glowTexture, gl]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (pivotRef.current) {
      // Smooth mouse-controlled 3D perspective tilt + gentle slow organic rotation
      const targetRotY = (pointer.x || 0) * 0.24 + Math.sin(t * 0.35) * 0.09;
      const targetRotX = -(pointer.y || 0) * 0.16 + Math.cos(t * 0.4) * 0.04;
      pivotRef.current.rotation.y += (targetRotY - pivotRef.current.rotation.y) * 0.06;
      pivotRef.current.rotation.x += (targetRotX - pivotRef.current.rotation.x) * 0.06;
    }
    if (bowlPlaneRef.current) {
      // Subtle slow rotational drift on Z for living culinary presentation without cropping
      bowlPlaneRef.current.rotation.z = Math.sin(t * 0.28) * 0.045;
    }
  });

  return (
    <group ref={pivotRef}>
      {/* Warm depth halo behind the handi */}
      <mesh position={[0, -0.05, -0.35]}>
        <planeGeometry args={[4.8, 4.8]} />
        <meshBasicMaterial map={glowTexture} transparent opacity={0.75} depthWrite={false} />
      </mesh>

      <Float speed={1.35} rotationIntensity={0.05} floatIntensity={0.22}>
        <group position={[0, 0, 0]}>
          <mesh ref={bowlPlaneRef} position={[0, 0, 0]}>
            <planeGeometry args={[3.95, 3.95]} />
            <meshStandardMaterial
              map={biryaniTexture}
              alphaMap={alphaMap}
              transparent
              roughness={0.42}
              metalness={0.04}
            />
          </mesh>

          <BiryaniSteamWisps />
        </group>
      </Float>

      <FloatingSpiceParticles pointer={pointer} />
    </group>
  );
};

/**
 * Clean high-resolution static fallback for non-WebGL environments.
 */
const BiryaniStaticFallback = () => (
  <motion.div
    initial={{ opacity: 0, scale: 0.94 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.9, ease: 'easeOut' }}
    className="relative w-full h-[360px] sm:h-[440px] lg:h-[520px] flex items-center justify-center p-4"
  >
    <div className="relative w-full max-w-[440px] aspect-square flex items-center justify-center">
      <div className="absolute inset-6 rounded-full bg-gradient-to-tr from-burgundy-700/45 via-saffron-500/25 to-gold-400/20 blur-3xl pointer-events-none" />
      <img
        src="/images/menu/hero-biryani.jpg"
        alt="Hyderabadi Chicken Dum Biryani in Hammered Copper Handi"
        className="w-full h-full object-contain animate-float-slow select-none"
        style={{
          WebkitMaskImage:
            'radial-gradient(circle at 50% 52%, black 58%, rgba(0,0,0,0.6) 76%, transparent 96%)',
          maskImage:
            'radial-gradient(circle at 50% 52%, black 58%, rgba(0,0,0,0.6) 76%, transparent 96%)',
        }}
      />
    </div>
  </motion.div>
);

const HeroScene3D = () => {
  const [webglReady, setWebglReady] = useState(true);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const stageContainerRef = useRef(null);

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

  // GSAP cinematic entrance animation
  useEffect(() => {
    if (!stageContainerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        stageContainerRef.current,
        { opacity: 0, y: 28, scale: 0.92 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 1.1,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );
    }, stageContainerRef);

    return () => ctx.revert();
  }, []);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setPointer({ x: nx, y: ny });
  };

  if (!webglReady) {
    return <BiryaniStaticFallback />;
  }

  return (
    <div
      ref={stageContainerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPointer({ x: 0, y: 0 })}
      className="relative w-full h-[360px] sm:h-[440px] lg:h-[520px] select-none"
      aria-label="Interactive 3D Hyderabadi Chicken Dum Biryani"
    >
      <SceneErrorBoundary fallback={<BiryaniStaticFallback />}>
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0, 5.1], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={1.25} color="#FFF7EC" />
          <directionalLight position={[3.5, 4.5, 5]} intensity={1.1} color="#FFEAD0" />
          <pointLight position={[-3.5, 1.5, 3]} intensity={0.75} color="#FF9E4F" />
          <pointLight position={[3, -2, 2.5]} intensity={0.55} color="#FFC857" />

          <Suspense fallback={null}>
            <ChickenBiryani3DStage pointer={pointer} />
          </Suspense>

          <Sparkles
            count={26}
            scale={[4.8, 3.6, 2.2]}
            size={1.6}
            speed={0.22}
            opacity={0.42}
            color="#FFC857"
          />
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
};

export default HeroScene3D;
