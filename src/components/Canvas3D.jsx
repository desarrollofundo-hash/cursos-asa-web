import { Canvas, useFrame } from '@react-three/fiber';
import { MeshDistortMaterial, Stars } from '@react-three/drei';
import { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';

function AnimatedSphere({ position, speed, color, mousePos }) {
  const meshRef = useRef(null);
  const targetPos = useRef(new THREE.Vector3(...position));

  useFrame(() => {
    if (meshRef.current) {
      // Seguir la posición del mouse
      if (mousePos.current) {
        targetPos.current.x = (mousePos.current.x / window.innerWidth - 0.5) * 8;
        targetPos.current.y = -(mousePos.current.y / window.innerHeight - 0.5) * 8;
      }

      // Suavizar el movimiento
      meshRef.current.position.lerp(targetPos.current, 0.05);

      // Rotación continua
      meshRef.current.rotation.x += 0.001;
      meshRef.current.rotation.y += 0.002;
    }
  });

  return (
    <mesh ref={meshRef} position={position}>
      <sphereGeometry args={[1.2, 32, 32]} />
      <MeshDistortMaterial
        color={color}
        attach="material"
        distort={0.6}
        speed={speed}
        roughness={0.7}
        emissive={color}
        emissiveIntensity={0.4}
      />
    </mesh>
  );
}

function CameraFollowMouse({ mousePos }) {
  useFrame(({ camera }) => {
    if (mousePos.current) {
      const x = (mousePos.current.x / window.innerWidth - 0.5) * 2;
      const y = -(mousePos.current.y / window.innerHeight - 0.5) * 2;

      camera.position.x += (x - camera.position.x) * 0.02;
      camera.position.y += (y - camera.position.y) * 0.02;
    }
  });

  return null;
}

function Scene({ mousePos }) {
  return (
    <>
      <color attach="background" args={['#0f172a']} />

      {/* Luces dinámicas */}
      <pointLight position={[10, 10, 10]} intensity={0.8} color="#0ea5e9" />
      <pointLight position={[-10, -10, -10]} intensity={0.6} color="#38bdf8" />
      <ambientLight intensity={0.4} />

      {/* Camera que sigue el mouse */}
      <CameraFollowMouse mousePos={mousePos} />

      {/* Esferas animadas que siguen el mouse */}
      <AnimatedSphere position={[0, 0, 0]} speed={2} color="#0ea5e9" mousePos={mousePos} />
      <AnimatedSphere position={[3, 2, -5]} speed={1.5} color="#38bdf8" mousePos={mousePos} />
      <AnimatedSphere position={[-4, -1, -3]} speed={2.5} color="#0ea5e9" mousePos={mousePos} />

      {/* Estrellas de fondo */}
      <Stars radius={100} depth={50} count={1000} factor={4} saturation={0} fade />
    </>
  );
}

export default function Canvas3D() {
  const mousePos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}>
      <Canvas
        camera={{ position: [0, 0, 10], fov: 75 }}
        style={{ background: 'transparent' }}
      >
        <Scene mousePos={mousePos} />
      </Canvas>
    </div>
  );
}
