"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState, createContext, useContext } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, Html, Plane, Sphere } from "@react-three/drei";
import { Download, Heart, X } from "lucide-react";

type Card = {
  id: string;
  imageUrl: string;
  alt: string;
  title: string;
};

type CardContextType = {
  selectedCard: Card | null;
  setSelectedCard: (card: Card | null) => void;
  cards: Card[];
};

const CardContext = createContext<CardContextType | undefined>(undefined);

function useCard() {
  const ctx = useContext(CardContext);
  if (!ctx) throw new Error("useCard must be used within CardProvider");
  return ctx;
}

const DEFAULT_CARDS: Card[] = [
  { id: "1", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.54%20PM.jpeg", alt: "Partner in Crime", title: "Partner in Crime" },
  { id: "2", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.55%20PM.jpeg", alt: "Day One", title: "Day One" },
  { id: "3", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.55%20PM%20(1).jpeg", alt: "Chaos Buddy", title: "Chaos Buddy" },
  { id: "4", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.56%20PM.jpeg", alt: "Vibe Check", title: "Vibe Check" },
  { id: "5", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.57%20PM.jpeg", alt: "Pure Gold", title: "Pure Gold" },
  { id: "6", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.57%20PM%20(1).jpeg", alt: "Legend", title: "Legend" },
  { id: "7", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.58%20PM.jpeg", alt: "Iconic", title: "Iconic" },
  { id: "8", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.58%20PM%20(1).jpeg", alt: "Bestie Forever", title: "Bestie Forever" },
  { id: "9", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.58%20PM%20(2).jpeg", alt: "Core Memory", title: "Core Memory" },
  { id: "10", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.41.58%20PM%20(3).jpeg", alt: "Ride or Die", title: "Ride or Die" },
  { id: "11", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-01%20at%2010.43.31%20PM.jpeg", alt: "Unstoppable", title: "Unstoppable" },
  { id: "12", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.10%20AM.jpeg", alt: "Main Character", title: "Main Character" },
  { id: "13", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.11%20AM.jpeg", alt: "Golden Hour", title: "Golden Hour" },
  { id: "14", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.14%20AM.jpeg", alt: "Zero Regrets", title: "Zero Regrets" },
  { id: "15", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.14%20AM%20(1).jpeg", alt: "Squad Goals", title: "Squad Goals" },
  { id: "16", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.15%20AM.jpeg", alt: "2 AM Laughs", title: "2 AM Laughs" },
  { id: "17", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.15%20AM%20(1).jpeg", alt: "All Smiles", title: "All Smiles" },
  { id: "18", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.16%20AM.jpeg", alt: "Birthday Star", title: "Birthday Star" },
  { id: "19", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.17%20AM.jpeg", alt: "Forever Crew", title: "Forever Crew" },
  { id: "20", imageUrl: "./assets/images/WhatsApp%20Image%202026-12-02%20at%203.12.18%20AM.jpeg", alt: "Bestie Anthem", title: "Bestie Anthem" }
];

function CardProvider({ children }: { children: React.ReactNode }) {
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  return (
    <CardContext.Provider value={{ selectedCard, setSelectedCard, cards: DEFAULT_CARDS }}>
      {children}
    </CardContext.Provider>
  );
}

function StarfieldBackground() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(0x09090b, 1);
    mountRef.current.appendChild(renderer.domElement);

    const starsGeometry = new THREE.BufferGeometry();
    const starsCount = 10000;
    const positions = new Float32Array(starsCount * 3);
    for (let i = 0; i < starsCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 2000;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 2000;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2000;
    }
    starsGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const starsMaterial = new THREE.PointsMaterial({ color: 0xfafafa, size: 0.7, sizeAttenuation: true });
    const stars = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(stars);
    camera.position.z = 10;

    let animationId = 0;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      stars.rotation.y += 0.0001;
      stars.rotation.x += 0.00005;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationId);
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
      starsGeometry.dispose();
      starsMaterial.dispose();
    };
  }, []);

  return <div ref={mountRef} className="fixed top-0 left-0 w-full h-full z-0 bg-[#09090b]" />;
}

function FloatingCard({
  card,
  position,
}: {
  card: Card;
  position: { x: number; y: number; z: number };
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const { setSelectedCard } = useCard();

  useFrame(({ camera }) => {
    if (groupRef.current) {
      groupRef.current.lookAt(camera.position);
    }
  });

  return (
    <group ref={groupRef} position={[position.x, position.y, position.z]}>
      <Plane
        args={[4.5, 6]}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedCard(card);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
      >
        <meshBasicMaterial transparent opacity={0} />
      </Plane>

      <Html
        transform
        distanceFactor={10}
        position={[0, 0, 0.01]}
        style={{
          transition: "all 0.3s ease",
          transform: hovered ? "scale(1.15)" : "scale(1)",
          pointerEvents: "none",
        }}
      >
        <div
          className="w-40 h-52 rounded-lg overflow-hidden shadow-2xl bg-[#101013] p-3 select-none"
          style={{
            boxShadow: hovered
              ? "0 25px 50px rgba(227, 175, 53, 0.45), 0 0 30px rgba(227, 175, 53, 0.25)"
              : "0 15px 30px rgba(0, 0, 0, 0.6)",
            border: hovered ? "2px solid #e3af35" : "1px solid rgba(255, 255, 255, 0.08)",
          }}
        >
          <img
            src={card.imageUrl}
            alt={card.alt}
            className="w-full h-40 object-cover rounded-md"
            loading="lazy"
            draggable={false}
          />
          <div className="mt-1 text-center">
            <p className="text-[#fafafa] text-xs font-medium truncate">{card.title}</p>
          </div>
        </div>
      </Html>
    </group>
  );
}

function CardModal() {
  const { selectedCard, setSelectedCard } = useCard();
  const [isFavorited, setIsFavorited] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  if (!selectedCard) return null;

  const handleMouseMove: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateX = (y - rect.height / 2) / 15;
    const rotateY = (rect.width / 2 - x) / 15;
    cardRef.current.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  };

  const handleMouseLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.transition = "transform 0.5s ease-out";
      cardRef.current.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg)";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/85 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && setSelectedCard(null)}
    >
      <div className="relative max-w-md w-full mx-4">
        <button
          onClick={() => setSelectedCard(null)}
          className="absolute -top-12 right-0 text-[#fafafa] hover:text-[#e3af35] transition-colors z-10"
        >
          <X className="w-8 h-8" />
        </button>
        <div style={{ perspective: "1000px" }} className="w-full">
          <div
            ref={cardRef}
            className="relative cursor-pointer rounded-[16px] bg-[#101013] border border-white/[0.08] p-4 transition-all duration-500 ease-out w-full"
            style={{ transformStyle: "preserve-3d" }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <div className="relative w-full mb-4" style={{ aspectRatio: "3 / 4" }}>
              <img
                loading="lazy"
                className="absolute inset-0 h-full w-full rounded-[16px] bg-[#09090b] object-cover"
                alt={selectedCard.alt}
                src={selectedCard.imageUrl}
              />
            </div>
            <h3 className="text-[#fafafa] text-lg font-semibold mb-4 text-center">{selectedCard.title}</h3>
            <div className="flex gap-2">
              <a
                href={selectedCard.imageUrl}
                download
                className="inline-flex h-9 flex-1 items-center justify-center rounded-lg text-base font-medium text-[#09090b] bg-[#e3af35] transition duration-300 ease-out hover:opacity-85 active:scale-[0.97]"
              >
                <div className="flex items-center gap-1.5">
                  <Download className="h-4 w-4" strokeWidth={1.8} />
                  <span>Download</span>
                </div>
              </a>
              <button
                type="button"
                onClick={() => setIsFavorited((v) => !v)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#09090b] bg-[#e3af35] transition duration-300 ease-out hover:opacity-85 active:scale-[0.97]"
              >
                <Heart className="h-4 w-4" strokeWidth={1.8} fill={isFavorited ? "currentColor" : "none"} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardGalaxy() {
  const { cards } = useCard();
  const cardPositions = useMemo(() => {
    const positions: { x: number; y: number; z: number }[] = [];
    const numCards = cards.length;
    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    for (let i = 0; i < numCards; i++) {
      const y = 1 - (i / (numCards - 1)) * 2;
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = (2 * Math.PI * i) / goldenRatio;
      const layerRadius = 12 + (i % 3) * 4;
      positions.push({
        x: Math.cos(theta) * radiusAtY * layerRadius,
        y: y * layerRadius,
        z: Math.sin(theta) * radiusAtY * layerRadius,
      });
    }
    return positions;
  }, [cards.length]);

  return (
    <>
      <Sphere args={[2, 32, 32]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#17171b" transparent opacity={0.15} wireframe />
      </Sphere>
      <Sphere args={[12, 32, 32]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#e3af35" transparent opacity={0.05} wireframe />
      </Sphere>
      <Sphere args={[16, 32, 32]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#e3af35" transparent opacity={0.03} wireframe />
      </Sphere>
      <Sphere args={[20, 32, 32]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#e3af35" transparent opacity={0.02} wireframe />
      </Sphere>
      {cards.map((card, i) => (
        <FloatingCard key={card.id} card={card} position={cardPositions[i]} />
      ))}
    </>
  );
}

export default function StellarCardGallerySingle() {
  return (
    <CardProvider>
      <div className="w-full h-screen relative overflow-hidden bg-[#09090b]">
        <StarfieldBackground />
        <Canvas camera={{ position: [0, 0, 15], fov: 60 }} className="absolute inset-0 z-10">
          <Suspense fallback={null}>
            <Environment preset="night" />
            <ambientLight intensity={0.4} />
            <pointLight position={[10, 10, 10]} intensity={0.6} />
            <pointLight position={[-10, -10, -10]} intensity={0.3} />
            <CardGalaxy />
            <OrbitControls enablePan enableZoom enableRotate minDistance={5} maxDistance={40} rotateSpeed={0.5} />
          </Suspense>
        </Canvas>
        <CardModal />
        <div className="absolute top-4 left-4 z-20 text-[#fafafa] pointer-events-none">
          <h1 className="text-2xl font-bold mb-2">3D Stellar Card Gallery</h1>
          <p className="text-sm text-[#a1a1aa]">Drag to look around • Scroll to zoom • Click cards to view details</p>
        </div>
      </div>
    </CardProvider>
  );
}
