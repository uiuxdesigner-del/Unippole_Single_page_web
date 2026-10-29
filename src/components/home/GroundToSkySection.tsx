
"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  OrbitControls,
  RoundedBox,
} from "@react-three/drei";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import type { Variants } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as THREE from "three";

/* ============================================================
   01 — INSTALLATION CONTENT
============================================================ */

const INSTALLATION_STEPS = [
  {
    title: "Site Survey & Soil Analysis",
    description:
      "Completing utility clearance, total-station survey, borehole sampling and soil-strength verification before structural work begins.",
  },
  {
    title: "Structural Engineering",
    description:
      "Engineering the foundation, tapered pole, rear frame and wind-load requirements for long-term safety.",
  },
  {
    title: "Foundation Preparation",
    description:
      "Preparing a reinforced concrete foundation with accurately aligned anchor bolts and base plates.",
  },
  {
    title: "Pole Installation",
    description:
      "Lifting and securing the primary galvanized steel pole with precise vertical alignment and bracing.",
  },
  {
    title: "Display Frame Assembly",
    description:
      "Bringing the structural frame from behind the pole and locking it into the mounting assembly.",
  },
  {
    title: "Electrical & Lighting",
    description:
      "Installing protected cabling, rear maintenance access and precisely aimed top floodlights for reliable night visibility.",
  },
  {
    title: "Signage Installation",
    description:
      "Bringing the finished display panel from the front and seating it cleanly onto the completed rear frame.",
  },
  {
    title: "Final Safety Inspection",
    description:
      "Inspecting the foundation, fasteners, frame alignment, lighting and finishing before handover.",
  },
] as const;

const TOTAL_STAGES = INSTALLATION_STEPS.length;

/* Stage 8 fills the area below the stuck heading (5.9rem top + its height). */
const FINAL_STAGE_HEIGHT =
  "min-h-[calc(100svh-5.9rem-69px)] sm:min-h-[calc(100svh-5.9rem-73px)] lg:min-h-[calc(100svh-5.9rem-81px)]";

/* Stage 8 then sticks right below the stuck heading. */
const FINAL_STAGE_STICKY =
  "sticky top-[calc(5.9rem+69px)] sm:top-[calc(5.9rem+73px)] lg:top-[calc(5.9rem+81px)]";

/* Extra scroll after Stage 8 arrives: the 3D view, heading and Stage 8
   stay put for this distance, then all leave together. */
const FINAL_STAGE_HOLD = "h-[70svh]";
const FINAL_STAGE_HOLD_OFFSET = "-mt-[70svh]";

/** Viewport y of the bottom edge of the stuck heading. */
function stuckBottom(heading: HTMLElement | null) {
  if (!heading) return 0;
  return (
    (Number.parseFloat(getComputedStyle(heading).top) || 0) +
    heading.offsetHeight
  );
}
const BLACK = "#07090a";

type Vec3 = [number, number, number];

type SceneProps = {
  progressRef: MutableRefObject<number>;
  reducedMotion: boolean;
  compact?: boolean;
};

const clamp01 = (v: number) =>
  Math.min(1, Math.max(0, v));

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

/** Writes the point at `t` on the quadratic curve a → b (control) → c into `out`. */
function quadraticBezier(
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  t: number,
  out: THREE.Vector3,
) {
  const u = 1 - t;
  out.set(
    u * u * a.x + 2 * u * t * b.x + t * t * c.x,
    u * u * a.y + 2 * u * t * b.y + t * t * c.y,
    u * u * a.z + 2 * u * t * b.z + t * t * c.z,
  );
}

/* Front display panel installation path (model-group coordinates).
   Seated = the completed billboard position; staging sits just in front
   of the frame (clear of the light heads above); start is far off-screen
   to the upper right on the camera side. */
const PANEL_SEATED = new THREE.Vector3(0, 11.55, 0.22);
const PANEL_STAGING = new THREE.Vector3(0, 11.9, 2.6);
const PANEL_CONTROL = new THREE.Vector3(13, 15.6, 4.4);
const PANEL_START = new THREE.Vector3(30, 17.5, 4.8);
/* Share of the panel window spent on the approach; the rest seats it. */
const PANEL_APPROACH_END = 0.72;

function smoothStep(a: number, b: number, v: number) {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/* ============================================================
   02 — REUSABLE 3D PARTS
============================================================ */

function Steel({
  color = "#848a8f",
}: {
  color?: string;
}) {
  return (
    <meshStandardMaterial
      color={color}
      metalness={0.88}
      roughness={0.35}
    />
  );
}

function BoxMember({
  position,
  size,
  color = "#73797e",
}: {
  position: Vec3;
  size: Vec3;
  color?: string;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <Steel color={color} />
    </mesh>
  );
}

function Beam({
  start,
  end,
  radius = 0.06,
  color = "#686e73",
}: {
  start: Vec3;
  end: Vec3;
  radius?: number;
  color?: string;
}) {
  const transform = useMemo(() => {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const direction = b.clone().sub(a);

    const rotation = new THREE.Quaternion()
      .setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        direction.clone().normalize(),
      );

    return {
      position: a.clone().add(b).multiplyScalar(0.5),
      rotation,
      length: direction.length(),
    };
  }, [start, end]);

  return (
    <mesh
      position={transform.position}
      quaternion={transform.rotation}
      castShadow
    >
      <cylinderGeometry
        args={[radius, radius, transform.length, 12]}
      />
      <Steel color={color} />
    </mesh>
  );
}

/* ============================================================
   03 — ORIGINAL BLACK 3D ENVIRONMENT
============================================================ */

function RoadEnvironment() {
  const buildings = [
    { x: -8.4, z: -8.8, w: 2.2, h: 5.8, d: 2.1 },
    { x: -5.7, z: -10.2, w: 1.8, h: 4.2, d: 1.8 },
    { x: -3.1, z: -9.4, w: 2.6, h: 7.1, d: 2.2 },
    { x: 3.6, z: -10.3, w: 2.4, h: 6.6, d: 2.4 },
    { x: 6.5, z: -9.2, w: 2.1, h: 4.8, d: 2 },
    { x: 9, z: -10.6, w: 2.7, h: 7.5, d: 2.6 },
  ];

  return (
    <group>
      <mesh
        position={[0, -0.29, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[34, 34]} />
        <meshStandardMaterial
          color="#15191c"
          roughness={0.92}
        />
      </mesh>

      <mesh
        position={[0, -0.275, -1.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[10.5, 28]} />
        <meshStandardMaterial
          color="#20252a"
          roughness={0.88}
        />
      </mesh>

      {[-5.4, 5.4].map((x) => (
        <mesh
          key={x}
          position={[x, -0.262, -1.2]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.32, 26]} />
          <meshStandardMaterial color="#2c3136" />
        </mesh>
      ))}

      {[-2.3, 2.3].flatMap((x) =>
        [-10, -5, 0, 5, 10].map((z) => (
          <mesh
            key={`${x}-${z}`}
            position={[x, -0.245, z]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[0.1, 2.2]} />
            <meshBasicMaterial
              color="#d7d6cf"
              transparent
              opacity={0.42}
            />
          </mesh>
        )),
      )}

      {buildings.map((building, index) => (
        <group
          key={index}
          position={[
            building.x,
            building.h / 2 - 0.18,
            building.z,
          ]}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry
              args={[
                building.w,
                building.h,
                building.d,
              ]}
            />
            <meshStandardMaterial
              color={
                index % 2 === 0
                  ? "#26313a"
                  : "#1f2930"
              }
              roughness={0.78}
            />
          </mesh>

          {Array.from({ length: 4 }, (_, row) =>
            Array.from({ length: 2 }, (_, col) => (
              <mesh
                key={`${row}-${col}`}
                position={[
                  (col - 0.5) * building.w * 0.38,
                  building.h * 0.27 -
                    row * building.h * 0.17,
                  building.d / 2 + 0.013,
                ]}
              >
                <planeGeometry args={[0.24, 0.16]} />
                <meshBasicMaterial
                  color={
                    (row + col + index) % 3 === 0
                      ? "#e9c98a"
                      : "#89b9c9"
                  }
                  transparent
                  opacity={0.38}
                />
              </mesh>
            )),
          )}
        </group>
      ))}
    </group>
  );
}

/* ============================================================
   04 — BILLBOARD ARTWORK
============================================================ */

function useBillboardTexture() {
  const [texture, setTexture] =
    useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    let cancelled = false;
    const textures: THREE.CanvasTexture[] = [];

    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 768;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const render = (logo: HTMLImageElement | null) => {
      ctx.fillStyle = "#f8f8f5";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#d71920";
      ctx.fillRect(0, 0, 22, canvas.height);

      if (logo) {
        ctx.drawImage(logo, 96, 78, 300, 112);
      } else {
        ctx.font = "800 65px Arial";
        ctx.fillStyle = "#111111";
        ctx.textAlign = "left";
        ctx.fillText("ADINN", 96, 156);
      }

      ctx.fillStyle = "#666666";
      ctx.textAlign = "left";
      ctx.font = "600 28px Arial";
      ctx.fillText("UNIPOLE ADVERTISING", 96, 228);

      ctx.fillStyle = "#171717";
      ctx.font = "800 92px Arial";
      ctx.fillText("STAND TALL.", 96, 400);
      ctx.fillText("STAY MEMORABLE.", 96, 496);

      ctx.fillStyle = "#d71920";
      ctx.fillRect(98, 531, 662, 6);

      ctx.fillStyle = "#3a3a3a";
      ctx.font = "600 40px Arial";
      ctx.fillText("Guiding Journeys.", 96, 602);
      ctx.fillText("Defining Destinations.", 96, 654);

      ctx.textAlign = "right";
      ctx.fillStyle = "#d71920";
      ctx.font = "700 36px Arial";
      ctx.fillText(
        "FROM GROUND TO SKY",
        canvas.width - 96,
        190,
      );

      ctx.fillStyle = "#282828";
      ctx.font = "600 30px Arial";
      ctx.fillText(
        "STANDARD UNIPOLE",
        canvas.width - 96,
        258,
      );
      ctx.fillText(
        "LED UNIPOLE",
        canvas.width - 96,
        306,
      );
      ctx.fillText(
        "SPECIAL SIGNAGE",
        canvas.width - 96,
        354,
      );

      ctx.fillStyle = "#171717";
      ctx.font = "700 22px Arial";
      ctx.fillText(
        "ADINN ADVERTISING SERVICES LTD.",
        canvas.width - 96,
        660,
      );

      const next = new THREE.CanvasTexture(canvas);
      next.colorSpace = THREE.SRGBColorSpace;
      next.anisotropy = 8;
      next.needsUpdate = true;

      textures.push(next);
      if (!cancelled) setTexture(next);
    };

    render(null);

    const logo = new window.Image();
    logo.onload = () => {
      if (!cancelled) render(logo);
    };
    logo.src = "/AdinnLogo.svg";

    return () => {
      cancelled = true;
      textures.forEach((item) => item.dispose());
    };
  }, []);

  return texture;
}

/* ============================================================
   05 — SURVEY + FOUNDATION
============================================================ */

function SurveyScene() {
  return (
    <group>
      <gridHelper
        args={[13, 13, "#5d6267", "#2e3338"]}
        position={[0, 0.02, 0]}
      />

      {[
        [-4.8, 0.48, -3.8],
        [4.8, 0.48, -3.8],
        [-4.8, 0.48, 3.8],
        [4.8, 0.48, 3.8],
      ].map((position, index) => (
        <group key={index} position={position as Vec3}>
          <mesh castShadow>
            <cylinderGeometry
              args={[0.055, 0.055, 0.95, 12]}
            />
            <meshStandardMaterial color="#d71920" />
          </mesh>

          <mesh position={[0, 0.44, 0]}>
            <sphereGeometry args={[0.1, 12, 12]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}

      <mesh
        position={[0, 0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[2.2, 2.25, 96]} />
        <meshBasicMaterial
          color="#d71920"
          transparent
          opacity={0.74}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function Foundation() {
  return (
    <group>
      <RoundedBox
        position={[0, 0.34, 0]}
        args={[3.15, 0.68, 3.15]}
        radius={0.08}
        smoothness={3}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#8b8e91"
          roughness={0.9}
        />
      </RoundedBox>

      {[
        [-0.96, 0.94, -0.96],
        [0.96, 0.94, -0.96],
        [-0.96, 0.94, 0.96],
        [0.96, 0.94, 0.96],
        [-0.96, 0.94, 0],
        [0.96, 0.94, 0],
      ].map((position, index) => (
        <group key={index} position={position as Vec3}>
          <mesh castShadow>
            <cylinderGeometry
              args={[0.06, 0.06, 0.68, 12]}
            />
            <Steel color="#33383d" />
          </mesh>

          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry
              args={[0.15, 0.15, 0.08, 6]}
            />
            <Steel color="#24282c" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ============================================================
   06 — POLE + MOUNTING STRUCTURE
============================================================ */

function Ladder() {
  return (
    <group position={[0, 5.15, -0.64]}>
      <BoxMember
        position={[-0.23, -0.6, 0]}
        size={[0.055, 7, 0.055]}
        color="#42474b"
      />
      <BoxMember
        position={[0.23, -0.6, 0]}
        size={[0.055, 7, 0.055]}
        color="#42474b"
      />

      {Array.from({ length: 18 }, (_, index) => (
        <BoxMember
          key={index}
          position={[0, -4 + index * 0.4, 0]}
          size={[0.5, 0.045, 0.055]}
          color="#3a3f43"
        />
      ))}
    </group>
  );
}

function PoleAndBase() {
  const poleHeight = 7.5;
  const poleTop = 0.45 + poleHeight;

  return (
    <group>
      <mesh
        position={[0, 0.45 + poleHeight / 2, 0]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry
          args={[0.44, 0.72, poleHeight, 56]}
        />
        <meshStandardMaterial
          color="#c5c9cc"
          metalness={0.9}
          roughness={0.38}
        />
      </mesh>

      <mesh position={[0, 0.48, 0]} castShadow>
        <cylinderGeometry
          args={[1.02, 1.02, 0.22, 44]}
        />
        <Steel color="#8f9599" />
      </mesh>

      {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map(
        (angle, index) => (
          <mesh
            key={index}
            position={[
              Math.sin(angle) * 0.68,
              0.76,
              Math.cos(angle) * 0.68,
            ]}
            rotation={[0, angle, 0]}
            castShadow
          >
            <boxGeometry args={[0.12, 0.72, 0.68]} />
            <Steel color="#747a7e" />
          </mesh>
        ),
      )}

      <mesh
        position={[0, poleTop + 0.08, 0]}
        castShadow
      >
        <cylinderGeometry
          args={[0.5, 0.46, 0.16, 28]}
        />
        <Steel color="#5a6165" />
      </mesh>

      <BoxMember
        position={[0, poleTop + 0.32, 0]}
        size={[1.55, 0.18, 0.34]}
        color="#565d61"
      />

      <Beam
        start={[0, poleTop + 0.24, 0.02]}
        end={[0, 8.7, -0.68]}
        radius={0.17}
      />

      <Beam
        start={[0, poleTop + 0.2, -0.05]}
        end={[-1.85, 8.35, -0.73]}
        radius={0.095}
      />

      <Beam
        start={[0, poleTop + 0.2, -0.05]}
        end={[1.85, 8.35, -0.73]}
        radius={0.095}
      />

      <Ladder />
    </group>
  );
}

/* ============================================================
   07 — FRAME + CATWALK
============================================================ */

function MaintenanceDeck() {
  return (
    <group position={[0, -2.24, 0.72]}>
      <BoxMember
        position={[0, 0, 0]}
        size={[9.15, 0.15, 1.6]}
        color="#7f8589"
      />

      {[-3.75, -2.5, -1.25, 0, 1.25, 2.5, 3.75].map(
        (x) => (
          <group key={x} position={[x, 0.11, 0]}>
            <BoxMember
              position={[0, 0, 0]}
              size={[1.02, 0.07, 1.34]}
              color="#93989c"
            />

            {[-0.44, -0.22, 0, 0.22, 0.44].map(
              (z) => (
                <BoxMember
                  key={z}
                  position={[0, 0.05, z]}
                  size={[0.9, 0.025, 0.03]}
                  color="#63686c"
                />
              ),
            )}
          </group>
        ),
      )}
    </group>
  );
}

function RearStructuralFrame() {
  const posts = [
    -4.35,
    -2.9,
    -1.45,
    0,
    1.45,
    2.9,
    4.35,
  ];

  return (
    <group>
      <BoxMember
        position={[0, 1.82, -0.52]}
        size={[9.5, 0.18, 0.24]}
      />
      <BoxMember
        position={[0, -1.82, -0.52]}
        size={[9.5, 0.18, 0.24]}
      />
      <BoxMember
        position={[-4.66, 0, -0.52]}
        size={[0.18, 3.82, 0.24]}
      />
      <BoxMember
        position={[4.66, 0, -0.52]}
        size={[0.18, 3.82, 0.24]}
      />

      {posts.map((x) => (
        <BoxMember
          key={`post-${x}`}
          position={[x, 0, -0.95]}
          size={[0.08, 3.45, 0.08]}
          color="#656b6f"
        />
      ))}

      {posts.map((x, index) => (
        <Beam
          key={`brace-${x}`}
          start={[x - 0.52, -1.55, -0.92]}
          end={[x + 0.52, 1.55, -0.92]}
          radius={0.045}
          color={
            index % 2 === 0 ? "#5e6468" : "#70767a"
          }
        />
      ))}

      <BoxMember
        position={[0, -2.22, -0.7]}
        size={[5.8, 0.28, 0.36]}
      />

      <BoxMember
        position={[0, -3.75, -0.15]}
        size={[2.35, 0.3, 0.44]}
      />

      <MaintenanceDeck />
    </group>
  );
}

/* ============================================================
   08 — LIGHTING + FRONT PANEL
============================================================ */

const LIGHT_X = [-3.75, -1.88, 0, 1.88, 3.75];

function LightingRig() {
  return (
    <group>
      {LIGHT_X.map((x) => (
        <group key={x}>
          <Beam
            start={[x, 1.86, -0.06]}
            end={[x, 3.21, 1.08]}
            radius={0.05}
            color="#454a4e"
          />

          <group
            position={[x, 3.25, 1.14]}
            rotation={[0.58, 0, 0]}
          >
            <RoundedBox
              args={[0.56, 0.32, 0.42]}
              radius={0.045}
              smoothness={4}
              castShadow
            >
              <meshStandardMaterial
                color="#20262a"
                metalness={0.76}
                roughness={0.22}
              />
            </RoundedBox>

            <RoundedBox
              position={[0, 0, 0.222]}
              args={[0.4, 0.2, 0.035]}
              radius={0.025}
              smoothness={4}
            >
              <meshPhysicalMaterial
                color="#fff5d6"
                emissive="#ffe5a3"
                emissiveIntensity={4.6}
                roughness={0.08}
                clearcoat={1}
                toneMapped={false}
              />
            </RoundedBox>
          </group>
        </group>
      ))}
    </group>
  );
}

function FrontDisplayPanel() {
  const texture = useBillboardTexture();

  return (
    <group>
      <RoundedBox
        args={[9.14, 3.52, 0.16]}
        radius={0.035}
        smoothness={3}
        castShadow
      >
        <meshStandardMaterial
          map={texture ?? undefined}
          color="#ffffff"
          roughness={0.46}
        />
      </RoundedBox>

      <BoxMember
        position={[0, 1.85, -0.02]}
        size={[9.38, 0.12, 0.23]}
      />
      <BoxMember
        position={[0, -1.85, -0.02]}
        size={[9.38, 0.12, 0.23]}
      />
      <BoxMember
        position={[-4.7, 0, -0.02]}
        size={[0.12, 3.8, 0.23]}
      />
      <BoxMember
        position={[4.7, 0, -0.02]}
        size={[0.12, 3.8, 0.23]}
      />
    </group>
  );
}

/* ============================================================
   09 — EIGHT-STAGE 3D BUILD
============================================================ */

function RealisticUnipoleModel({
  progressRef,
  reducedMotion,
}: SceneProps) {
  const surveyRef = useRef<THREE.Group>(null);
  const blueprintRef = useRef<THREE.Group>(null);
  const foundationRef = useRef<THREE.Group>(null);
  const poleRef = useRef<THREE.Group>(null);
  const frameRef = useRef<THREE.Group>(null);
  const lightingRef = useRef<THREE.Group>(null);
  const panelRef = useRef<THREE.Group>(null);

  const currentProgress = useRef(0);

  useFrame((_, delta) => {
    const target = progressRef.current;

    currentProgress.current = reducedMotion
      ? target
      : THREE.MathUtils.damp(
          currentProgress.current,
          target,
          5.4,
          delta,
        );

    const progress = currentProgress.current;

    const survey = 1 - smoothStep(0.1, 0.22, progress);
    const blueprint =
      smoothStep(0.04, 0.14, progress) *
      (1 - smoothStep(0.2, 0.34, progress));
    const foundation = smoothStep(0.18, 0.31, progress);
    const pole = smoothStep(0.31, 0.45, progress);
    const frame = smoothStep(0.44, 0.59, progress);
    const lighting = smoothStep(0.58, 0.73, progress);
    /* Linear panel progress inside Stage 7 (stage 7 is shown from
       progress 0.786 to 0.929), eased per phase below. */
    const panelT = clamp01((progress - 0.775) / (0.905 - 0.775));

    if (surveyRef.current) {
      surveyRef.current.visible = survey > 0.01;
    }

    if (blueprintRef.current) {
      blueprintRef.current.visible = blueprint > 0.01;
      blueprintRef.current.scale.setScalar(
        0.9 + 0.1 * blueprint,
      );
    }

    if (foundationRef.current) {
      foundationRef.current.visible = foundation > 0.01;
      foundationRef.current.position.y =
        -1.35 * (1 - foundation);
      foundationRef.current.scale.y =
        0.24 + 0.76 * foundation;
    }

    if (poleRef.current) {
      poleRef.current.visible = pole > 0.01;
      poleRef.current.scale.y = Math.max(0.001, pole);
      poleRef.current.rotation.z =
        -0.045 * (1 - pole);
    }

    if (frameRef.current) {
      frameRef.current.visible = frame > 0.01;
      frameRef.current.position.z =
        -6.2 + frame * 6.02;
      frameRef.current.position.y =
        10.95 + frame * 0.6;
      frameRef.current.rotation.x =
        -0.1 * (1 - frame);
    }

    if (lightingRef.current) {
      lightingRef.current.visible = lighting > 0.01;
      lightingRef.current.position.y =
        10.85 + lighting * 0.7;
      lightingRef.current.scale.setScalar(
        Math.max(0.001, lighting),
      );
    }

    if (panelRef.current) {
      const group = panelRef.current;
      group.visible = panelT > 0.001;

      if (panelT < PANEL_APPROACH_END) {
        /* Phase A: crane-like swing from far off-screen (upper right, on
           the camera side) along a curve to a staging point just in front
           of the frame. The start is outside the visible frustum, so the
           panel never pops in near the camera. */
        const t = easeInOutCubic(panelT / PANEL_APPROACH_END);
        quadraticBezier(PANEL_START, PANEL_CONTROL, PANEL_STAGING, t, group.position);
        group.rotation.y = -0.42 * (1 - t);
        group.rotation.z = 0.05 * (1 - t);
      } else {
        /* Phase B: straight back from the camera-facing side and seat
           onto the rear frame (final transform = completed billboard). */
        const t = easeOutCubic(
          (panelT - PANEL_APPROACH_END) / (1 - PANEL_APPROACH_END),
        );
        group.position.lerpVectors(PANEL_STAGING, PANEL_SEATED, t);
        group.rotation.y = 0;
        group.rotation.z = 0;
      }
    }
  });

  return (
    <group scale={0.94} position={[0, -0.46, 0]}>
      <group ref={surveyRef}>
        <SurveyScene />
      </group>

      <group ref={blueprintRef} visible={false}>
        <mesh position={[0, 5.35, 0]}>
          <cylinderGeometry
            args={[0.48, 0.74, 9.6, 32]}
          />
          <meshBasicMaterial
            color="#ff3340"
            wireframe
            transparent
            opacity={0.4}
          />
        </mesh>

        <mesh position={[0, 11.55, -0.2]}>
          <boxGeometry args={[9.5, 3.85, 0.5]} />
          <meshBasicMaterial
            color="#ff3340"
            wireframe
            transparent
            opacity={0.4}
          />
        </mesh>
      </group>

      <group ref={foundationRef} visible={false}>
        <Foundation />
      </group>

      <group
        ref={poleRef}
        position={[0, 0.66, 0]}
        scale={[1, 0.001, 1]}
        visible={false}
      >
        <PoleAndBase />
      </group>

      <group
        ref={frameRef}
        position={[0, 10.95, -6.2]}
        visible={false}
      >
        <RearStructuralFrame />
      </group>

      <group
        ref={lightingRef}
        position={[0, 11.55, -0.15]}
        visible={false}
      >
        <LightingRig />
      </group>

      <group
        ref={panelRef}
        position={[0, 11.78, 7.2]}
        visible={false}
      >
        <FrontDisplayPanel />
      </group>
    </group>
  );
}

/* ============================================================
   10 — SCENE LIGHTS, CAMERA, ORBIT
============================================================ */

function Scene({
  progressRef,
  reducedMotion,
  compact = false,
}: SceneProps) {
  return (
    <>
      <color attach="background" args={[BLACK]} />

      <fog
        attach="fog"
        args={compact
          ? [BLACK, 40, 78]
          : [BLACK, 24, 43]
        }
      />

      <ambientLight intensity={1.05} />

      <hemisphereLight
        args={["#eef5ff", "#101214", 1.75]}
      />

      <directionalLight
        position={[8, 18, 12]}
        intensity={4.1}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={20}
        shadow-camera-bottom={-6}
      />

      <directionalLight
        position={[-9, 12, 4]}
        intensity={1.7}
        color="#c5d5e8"
      />

      <spotLight
        position={[0, 15, 9]}
        angle={0.42}
        penumbra={0.85}
        intensity={3.2}
        color="#ffffff"
      />

      <pointLight
        position={[-8, 5, 4]}
        intensity={0.9}
        color="#d71920"
      />

      <directionalLight
        position={[-3, 9, -14]}
        intensity={2.2}
        color="#dce6f2"
      />

      <RoadEnvironment />

      <RealisticUnipoleModel
        progressRef={progressRef}
        reducedMotion={reducedMotion}
      />

      <ContactShadows
        position={[0, -0.27, 0]}
        opacity={0.56}
        scale={19}
        blur={2.6}
        far={9}
        color="#000000"
      />

      <OrbitControls
        makeDefault
        target={[0, 5.8, 0]}
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.075}
        rotateSpeed={0.4}
        minPolarAngle={1.1}
        maxPolarAngle={1.65}
        minAzimuthAngle={-0.8}
        maxAzimuthAngle={0.8}
      />
    </>
  );
}

/* ============================================================
   MOBILE CAMERA FIT
   ≤480px: the stage card covers the lower canvas, so the camera is
   framed to the free area above it — the vertical FOV fits the full
   unipole (or its width, whichever needs more) into that area, and a
   view offset centres the orbit target in it. Geometry is untouched.
   Larger screens keep the original 34° with no offset.
============================================================ */

const BASE_FOV = 34;
/* Orbit distance from the camera position [0, 9.2, 28.8] to the
   OrbitControls target [0, 5.8, 0]. */
const CAMERA_DISTANCE = Math.hypot(9.2 - 5.8, 28.8);
/* World units the free area must show: unipole height incl. lights
   plus breathing room, and board width incl. light arms. */
const MOBILE_VIEW_HEIGHT = 17.5;
const MOBILE_VIEW_WIDTH = 12.5;
/* The built unipole's visual centre sits ~1 unit above the target. */
const MOBILE_MODEL_CENTRE_OFFSET = 1;

function MobileCameraFit({
  viewRef,
}: {
  viewRef: MutableRefObject<HTMLDivElement | null>;
}) {
  const get = useThree((state) => state.get);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);

  useEffect(() => {
    const apply = () => {
      const camera = get().camera;
      if (!(camera instanceof THREE.PerspectiveCamera)) return;

      const usable = viewRef.current?.offsetHeight ?? 0;

      if (window.innerWidth >= 481 || usable <= 0 || height <= 0) {
        camera.fov = BASE_FOV;
        camera.clearViewOffset();
        camera.updateProjectionMatrix();
        return;
      }

      const visibleHeight = Math.max(
        (MOBILE_VIEW_HEIGHT * height) / usable,
        (MOBILE_VIEW_WIDTH * height) / width,
      );

      camera.fov = THREE.MathUtils.radToDeg(
        2 * Math.atan(visibleHeight / (2 * CAMERA_DISTANCE)),
      );
      /* Shift the frame so the unipole sits mid-way in the free area. */
      const pixelsPerUnit = height / visibleHeight;
      camera.setViewOffset(
        width,
        height,
        0,
        (height - usable) / 2 -
          MOBILE_MODEL_CENTRE_OFFSET * pixelsPerUnit,
        width,
        height,
      );
    };

    apply();

    const view = viewRef.current;
    if (!view) return;
    const observer = new ResizeObserver(apply);
    observer.observe(view);
    return () => observer.disconnect();
  }, [get, width, height, viewRef]);

  return null;
}

/* Mobile stage card — bottom-up slide like the Types of Unipoles deck,
   at full opacity, clipped to the fixed card frame. Forward: the next
   card rises from the frame's bottom edge over the current one, which holds still. Reverse: the current card
   drops back down, revealing the previous one beneath it. The 0.001%
   hold value keeps the covered card mounted until the slide ends. */

const STAGE_CARD_VARIANTS: Variants = {
  enter: (direction: number) =>
    direction > 0 ? { y: "100%", zIndex: 2 } : { y: "0%", zIndex: 0 },
  active: { y: "0%", zIndex: 1 },
  exit: (direction: number) =>
    direction > 0 ? { y: "0.001%", zIndex: 0 } : { y: "100%", zIndex: 2 },
};

/* ============================================================
   11 — MAIN MERGED SECTION
   LEFT: Sticky black 3D
   RIGHT: Original scrolling typography
============================================================ */

export function GroundToSkySection() {
  const reducedMotion = Boolean(useReducedMotion());

  const sectionRef = useRef<HTMLElement | null>(null);

  const stepRefs = useRef<
    Array<HTMLElement | null>
  >([]);

  const titleRefs = useRef<
    Array<HTMLHeadingElement | null>
  >([]);

  const descriptionRefs = useRef<
    Array<HTMLParagraphElement | null>
  >([]);

  const numberRefs = useRef<
    Array<HTMLSpanElement | null>
  >([]);

  const progressRef = useRef(0);

  const headingRef = useRef<HTMLDivElement | null>(null);
  const mobileViewRef = useRef<HTMLDivElement | null>(null);
  const finalWrapRef = useRef<HTMLDivElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [sceneActive, setSceneActive] = useState(false);
  const [sceneMounted, setSceneMounted] = useState(false);

  /* Mobile card tilt direction: forward stages tilt up from below,
     reverse stages tilt down from above. */
  const [cardStage, setCardStage] = useState(0);
  const [cardDirection, setCardDirection] = useState(1);

  if (cardStage !== activeIndex) {
    setCardDirection(activeIndex > cardStage ? 1 : -1);
    setCardStage(activeIndex);
  }

  /* ----------------------------------------------------------
     CLICK A STAGE TO SCROLL INTO PLACE
  ---------------------------------------------------------- */

  const scrollToStep = useCallback(
    (index: number) => {
      const step = stepRefs.current[index];
      if (!step) return;

      step.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "center",
      });
    },
    [reducedMotion],
  );

  /* ----------------------------------------------------------
     MOUNT 3D ONLY WHEN NEAR VIEWPORT
  ---------------------------------------------------------- */

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setSceneActive(entry.isIntersecting);

        if (entry.isIntersecting) {
          setSceneMounted(true);
        }
      },
      {
        rootMargin: "700px 0px 700px 0px",
        threshold: 0,
      },
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  /* ----------------------------------------------------------
     GSAP — ONE SCROLL SOURCE FOR BOTH SIDES
  ---------------------------------------------------------- */

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const firstStep = stepRefs.current[0];
    const lastStep =
      stepRefs.current[TOTAL_STAGES - 1];
    const finalWrap = finalWrapRef.current;

    if (!section || !firstStep || !lastStep || !finalWrap) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const context = gsap.context(() => {
      ScrollTrigger.create({
        trigger: firstStep,
        endTrigger: finalWrap,

        start: "center center",
        end: () =>
          `top ${Math.round(stuckBottom(headingRef.current))}px`,

        scrub: reducedMotion ? false : 0.45,
        invalidateOnRefresh: true,

        onUpdate: (self) => {
          progressRef.current = self.progress;

          const nextIndex = Math.min(
            TOTAL_STAGES - 1,
            Math.max(
              0,
              Math.round(
                self.progress * (TOTAL_STAGES - 1),
              ),
            ),
          );

          setActiveIndex((previous) =>
            previous === nextIndex
              ? previous
              : nextIndex,
          );
        },
      });

      const finalIndex = TOTAL_STAGES - 1;

      stepRefs.current.forEach((step, index) => {
        const title = titleRefs.current[index];
        const description =
          descriptionRefs.current[index];
        const number = numberRefs.current[index];

        if (
          !step ||
          !title ||
          !description ||
          !number
        ) {
          return;
        }

        const isFinal = index === finalIndex;

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: step,
            start: "top 86%",
            end: isFinal
              ? "center center"
              : "bottom 18%",
            scrub: reducedMotion ? false : 0.35,
            invalidateOnRefresh: true,
          },
        });

        if (isFinal) {
          timeline.set(title, {
            scale: 1,
            y: 0,
            opacity: 1,
            transformOrigin: "left center",
          });

          timeline.set(
            description,
            { y: 0, opacity: 0.92 },
            0,
          );

          timeline.set(
            number,
            {
              scale: 1.2,
              opacity: 1,
              transformOrigin: "center center",
            },
            0,
          );

          timeline.to({}, { duration: 1 });
        } else {
          timeline
            .fromTo(
              title,
              {
                scale: 0.58,
                y: 72,
                opacity: 0.28,
                transformOrigin: "left center",
              },
              {
                scale: 1,
                y: 0,
                opacity: 1,
                duration: 0.5,
                ease: "none",
              },
            )
            .to(title, {
              scale: 0.58,
              y: -72,
              opacity: 0.24,
              duration: 0.5,
              ease: "none",
            });

          timeline
            .fromTo(
              description,
              { y: 30, opacity: 0 },
              {
                y: 0,
                opacity: 0.92,
                duration: 0.5,
                ease: "none",
              },
              0,
            )
            .to(
              description,
              {
                y: -26,
                opacity: 0,
                duration: 0.5,
                ease: "none",
              },
              0.5,
            );

          timeline
            .fromTo(
              number,
              {
                scale: 0.72,
                y: 72,
                opacity: 0.58,
                transformOrigin: "center center",
              },
              {
                scale: 1.2,
                y: 0,
                opacity: 1,
                duration: 0.5,
                ease: "none",
              },
              0,
            )
            .to(
              number,
              {
                scale: 0.72,
                y: -72,
                opacity: 0.52,
                duration: 0.5,
                ease: "none",
              },
              0.5,
            );
        }
      });
    }, section);

    /* Each number sits on the vertical centre of its full heading (all
       lines). Layout offsets ignore transforms, so the heading's scroll
       motion is matched by the number's own tween above. */
    const alignNumbers = () => {
      stepRefs.current.forEach((step, index) => {
        const title = titleRefs.current[index];
        const holder = numberRefs.current[index]?.parentElement;
        if (!step || !title || !holder) return;
        const headingCentre =
          title.offsetTop + title.offsetHeight / 2;
        const holderCentre =
          holder.offsetTop + holder.offsetHeight / 2;
        holder.style.transform = `translateY(${
          headingCentre - holderCentre
        }px)`;
      });
    };

    alignNumbers();
    ScrollTrigger.addEventListener("refresh", alignNumbers);
    void document.fonts?.ready.then(alignNumbers);

    const refreshId = window.requestAnimationFrame(
      () => {
        ScrollTrigger.refresh();
        ScrollTrigger.update();
      },
    );

    return () => {
      window.cancelAnimationFrame(refreshId);
      ScrollTrigger.removeEventListener("refresh", alignNumbers);
      context.revert();
    };
  }, [reducedMotion]);

  /* ============================================================
     MERGED UI
  ============================================================ */

  const renderStep = (
    step: (typeof INSTALLATION_STEPS)[number],
    index: number,
  ) => (
    <article
      key={index}
      ref={(element) => {
        stepRefs.current[index] = element;
      }}
      className={`relative grid grid-cols-[64px_minmax(0,1fr)] items-center py-10 sm:grid-cols-[80px_minmax(0,1fr)] ${
        index === TOTAL_STAGES - 1
          ? `${FINAL_STAGE_HEIGHT} ${FINAL_STAGE_STICKY}`
          : "min-h-[62svh] first:min-h-[58svh] lg:min-h-[68svh]"
      }`}
    >
      {/* NUMBER CIRCLE */}

      <div className="relative flex h-full items-center justify-center">
        <span
          ref={(element) => {
            numberRefs.current[index] =
              element;
          }}
          className="relative z-10 grid h-12 w-12 place-items-center rounded-full border border-white/70 bg-black text-lg font-medium text-white shadow-[0_0_0_8px_rgba(255,255,255,0.025)] will-change-transform sm:h-14 sm:w-14 sm:text-xl"
        >
          {index + 1}
        </span>
      </div>

      {/* STAGE TYPOGRAPHY */}

      <button
        type="button"
        onClick={() => scrollToStep(index)}
        className="min-w-0 pr-2 text-left"
        aria-current={
          activeIndex === index
            ? "step"
            : undefined
        }
      >
        <h3
          ref={(element) => {
            titleRefs.current[index] =
              element;
          }}
          className={`overflow-visible bg-gradient-to-r from-[#fd8d94] to-[#7a6ee6] bg-clip-text pb-[0.12em] font-medium leading-[1.08] tracking-[-0.06em] text-transparent will-change-transform ${
            index === TOTAL_STAGES - 1
              ? "max-w-[700px] text-[clamp(2.55rem,4.4vw,5.15rem)]"
              : "max-w-[760px] text-[clamp(2.8rem,5vw,5.7rem)]"
          }`}
        >
          {step.title}
        </h3>

        <p
          ref={(element) => {
            descriptionRefs.current[index] =
              element;
          }}
          className="mt-6 max-w-[660px] text-base leading-7 text-white/90 will-change-transform sm:text-lg"
        >
          {step.description}
        </p>
      </button>
    </article>
  );


  return (
    <section
      ref={sectionRef}
      id="installation"
      className="relative overflow-clip bg-black py-20 text-white max-[481px]:pb-0 sm:py-24 lg:py-28"
      aria-labelledby="installation-title"
    >
      <div className="container-x">

        {/* MAIN HEADING — PRESERVED */}

        <header className="relative z-30 mx-auto max-w-4xl text-center">
          <p className="text-[clamp(1.25rem,1.8vw,1.8rem)] font-medium leading-tight tracking-[-0.025em] text-white/80">
            From Ground to Sky
          </p>

          <h2
            id="installation-title"
            className="mt-2 text-[clamp(2.35rem,3.8vw,3.75rem)] font-normal leading-[1] tracking-[-0.045em] text-white"
          >
            The installation journey.
          </h2>
        </header>

        {/* ORIGINAL TWO-COLUMN LAYOUT */}

        <div className="mx-auto mt-20 grid max-w-[1520px] items-start gap-12 max-[481px]:-mt-5 max-[481px]:gap-0 lg:relative lg:left-1/2 lg:mt-28 lg:w-[calc(100vw-2rem)] lg:max-w-[1780px] lg:-translate-x-1/2 lg:grid-cols-[minmax(0,1.35fr)_minmax(420px,0.9fr)] lg:gap-10 xl:w-[calc(100vw-3rem)] xl:gap-14">

          {/* ==========================================
              LEFT — STICKY BLACK 3D UNIPOLE
          ========================================== */}

          <div className="max-[481px]:sticky max-[481px]:top-[4.75rem] max-[481px]:-mx-4 lg:sticky lg:top-[6.5rem]">
            <div className="relative h-[460px] w-full overflow-hidden bg-[#07090a] max-[481px]:h-[calc(100svh-4.75rem)] sm:h-[600px] md:h-[680px] lg:h-[calc(100svh-7rem)] lg:min-h-[620px] lg:max-h-[880px]">

              {sceneMounted && (
                <Canvas
                  className="cursor-grab active:cursor-grabbing"
                  dpr={[1, 1.5]}
                  shadows
                  frameloop={
                    sceneActive ? "always" : "never"
                  }
                  camera={{
                    position: [0, 9.2, 28.8],
                    fov: 34,
                    near: 0.1,
                    far: 110,
                  }}
                  gl={{
                    antialias: true,
                    alpha: false,
                    powerPreference: "high-performance",
                  }}
                >
                  <MobileCameraFit viewRef={mobileViewRef} />

                  <Scene
                    progressRef={progressRef}
                    reducedMotion={reducedMotion}
                  />
                </Canvas>
              )}

              {/* 3D DRAG HINT */}

              <div className="pointer-events-none absolute left-5 top-5 rounded-full border border-white/15 bg-black/55 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.22em] text-white/70 backdrop-blur-md sm:left-6 sm:top-6">
                Drag to rotate
              </div>

              {/* CURRENT STAGE OVERLAY */}

              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent px-5 pb-5 pt-24 max-[481px]:hidden sm:px-7 sm:pb-7">
                <div className="flex items-end justify-between gap-6">
                  <div>
                    <p className="max-w-[460px] text-lg font-medium tracking-[-0.025em] text-white sm:text-xl">
                      {
                        INSTALLATION_STEPS[
                          activeIndex
                        ].title
                      }
                    </p>
                  </div>
                </div>
              </div>
              {/* MOBILE (≤480px) — STAGE PROGRESS + ACTIVE STAGE CARD.
                  The top flex area is the free 3D view above the card: the
                  camera frames the unipole into it and the progress line
                  is centred in it. */}

              <div className="pointer-events-none absolute inset-0 flex flex-col min-[481px]:hidden">
                <div ref={mobileViewRef} className="relative min-h-0 flex-1">
                  <div
                    aria-hidden="true"
                    className="absolute right-4 top-1/2 flex -translate-y-1/2 flex-col gap-2"
                  >
                    {INSTALLATION_STEPS.map((_, index) => (
                      <span
                        key={index}
                        className={`h-3 w-[2px] rounded-full transition-colors duration-300 ${
                          index <= activeIndex
                            ? "bg-white"
                            : "bg-white/35"
                        }`}
                      />
                    ))}
                  </div>
                </div>

              <div className="relative mx-5 mb-6 grid overflow-hidden rounded-[18px]">
                <AnimatePresence initial={false} custom={cardDirection}>
                <motion.div
                  key={activeIndex}
                  custom={cardDirection}
                  variants={STAGE_CARD_VARIANTS}
                  initial="enter"
                  animate="active"
                  exit="exit"
                  transition={{
                    duration: reducedMotion ? 0 : 0.6,
                    ease: [0.4, 0, 0.2, 1],
                  }}
                  className="rounded-[18px] border border-white/10 bg-[#0b0b0c] p-4 [grid-area:1/1] will-change-transform"
                >
                  {/* All stages share one grid cell, so the card always takes
                      the height of the longest stage and never resizes. */}

                  <div className="grid">
                    {INSTALLATION_STEPS.map((step, index) => (
                      <div
                        key={index}
                        aria-hidden={index !== activeIndex}
                        className={`[grid-area:1/1] ${
                          index === activeIndex ? "" : "invisible"
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/70 bg-black text-sm font-medium text-white">
                            {index + 1}
                          </span>

                        </div>

                        <p className="mt-4 bg-gradient-to-r from-[#fd8d94] to-[#7a6ee6] bg-clip-text pb-[0.12em] text-[clamp(1.5rem,7.4vw,1.85rem)] font-medium leading-[1.08] tracking-[-0.04em] text-transparent">
                          {step.title}
                        </p>

                        <p className="mt-2 text-sm leading-[1.6] text-white/90">
                          {step.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </motion.div>
                </AnimatePresence>
              </div>
              </div>
            </div>
          </div>

          {/* ==========================================
              RIGHT — ORIGINAL TYPOGRAPHY AND TIMELINE
          ========================================== */}

          {/* ≤480px: kept in flow (invisible) so it still drives the scroll
              length and stage sync; the active stage shows in the card above. */}

          <div className="relative min-w-0 max-[481px]:invisible max-[481px]:-mt-[80svh]">

            {/* The heading's sticky container ends where Stage 8 begins, so
                the heading releases exactly when Stage 8 fills the visible
                area and both leave together. */}

            <div className="relative">

            {/* STICKY LABEL */}

            <div ref={headingRef} className="sticky top-[5.9rem] z-20 bg-black">

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-full h-[calc(5.9rem+2px)] bg-black"
              />

              <div className="relative grid grid-cols-[64px_minmax(0,1fr)] items-center border-b border-white/10 bg-black py-5 sm:grid-cols-[80px_minmax(0,1fr)] lg:py-6">
                <div aria-hidden="true" />

                <p className="text-xl font-semibold lowercase tracking-[-0.03em] text-white sm:text-2xl">
                  installation stage
                </p>
              </div>

              <div className="pointer-events-none absolute inset-x-0 top-full h-16 bg-gradient-to-b from-black via-black/95 to-transparent" />
            </div>

            {/* TIMELINE */}

            <div className="relative pt-[12svh]">

              <div className="absolute bottom-0 left-8 top-0 w-px -translate-x-1/2 bg-white/[0.22] sm:left-10" />

              {INSTALLATION_STEPS.slice(0, -1).map(renderStep)}
            </div>

            {/* Keeps the heading stuck through the Stage 8 hold; the
                Stage 8 wrapper below is pulled up over it by the same
                amount, so Stage 8 still starts right after Stage 7. */}

            <div aria-hidden="true" className={FINAL_STAGE_HOLD} />
            </div>

            {/* STAGE 8 — sized to the visible area below the sticky heading.
                It sticks there for the hold distance, then releases together
                with the heading and the 3D view. The wrapper (not the sticky
                article) is the scroll trigger, so measurements stay stable. */}

            <div
              ref={finalWrapRef}
              className={`relative ${FINAL_STAGE_HOLD_OFFSET}`}
            >
              <div className="absolute bottom-0 left-8 top-0 w-px -translate-x-1/2 bg-white/[0.22] sm:left-10" />

              {renderStep(
                INSTALLATION_STEPS[TOTAL_STAGES - 1],
                TOTAL_STAGES - 1,
              )}

              <div aria-hidden="true" className={FINAL_STAGE_HOLD} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default GroundToSkySection;