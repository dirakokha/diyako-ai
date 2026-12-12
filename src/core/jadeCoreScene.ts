import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { CoreState } from '../state/AppContext';
import { clamp, damp, randomBetween } from '../lib/utils';
import { hexToNumber, withAlpha } from '../lib/stateColors';

/* ============================================================
   DIAKO AI — JADE CORE scene
   A procedural energy intelligence: displaced icosahedral shell,
   orbital rings, HUD ticks, waveform halo, particles, bloom.
   All state transitions are damped; no external assets.
   ============================================================ */

const WHITE = new THREE.Color(0xffffff);

const PALETTE = {
  void: 0x020706,
  /** Jade is the permanent brand identity — surfaces never follow the state. */
  jade: 0x40d6a0,
  deepJade: 0x0a4a36,
};

interface StateProfile {
  /** Exact state colour (brief). */
  base: number;
  accent: number;
  /** Secondary luminous tint (state colour pushed toward white / mint). */
  inner: number;
  energy: number;
  spin: number;
  displace: number;
  pulse: number;
  waveAmp: number;
  waveSpeed: number;
  /** 0..1 — warning-specific behaviour (sharp pulses, red rim). */
  warning: number;
  bloom: number;
  /** Ambient light contribution of the state (subtle, never washes the shell). */
  ambient: number;
}

/** accents from src/lib/stateColors.ts @ 40D6A0 35D9E8 A78BFA 6CA8FF FFB85C FF6175 */
const STATE_PROFILES: Record<CoreState, StateProfile> = {
  IDLE: {
    base: 0x0a4a36,
    accent: 0x40d6a0,
    inner: 0xb8ffe4,
    energy: 0.32,
    spin: 0.1,
    displace: 0.055,
    pulse: 0.5,
    waveAmp: 0.06,
    waveSpeed: 1.2,
    warning: 0,
    bloom: 0.6,
    ambient: 0.22,
  },
  LISTENING: {
    base: 0x0a4f5c,
    accent: 0x35d9e8,
    inner: 0xc9fbff,
    energy: 0.62,
    spin: 0.16,
    displace: 0.075,
    pulse: 1.1,
    waveAmp: 0.34,
    waveSpeed: 2.4,
    warning: 0,
    bloom: 0.78,
    ambient: 0.34,
  },
  THINKING: {
    base: 0x2a2257,
    accent: 0xa78bfa,
    inner: 0xe6dcff,
    energy: 0.95,
    spin: 0.5,
    displace: 0.115,
    pulse: 1.6,
    waveAmp: 0.15,
    waveSpeed: 5.5,
    warning: 0,
    bloom: 0.88,
    ambient: 0.30,
  },
  SPEAKING: {
    base: 0x173a63,
    accent: 0x6ca8ff,
    inner: 0xdcf0ff,
    energy: 0.78,
    spin: 0.2,
    displace: 0.085,
    pulse: 1.9,
    waveAmp: 0.62,
    waveSpeed: 7.5,
    warning: 0,
    bloom: 0.84,
    ambient: 0.32,
  },
  EXECUTING: {
    base: 0x5c3a12,
    accent: 0xffb85c,
    inner: 0xffeccb,
    energy: 0.82,
    spin: 0.34,
    displace: 0.1,
    pulse: 1.2,
    waveAmp: 0.22,
    waveSpeed: 4.0,
    warning: 0,
    bloom: 0.8,
    ambient: 0.26,
  },
  WARNING: {
    base: 0x5e1f28,
    accent: 0xff6175,
    inner: 0xffd9de,
    energy: 0.7,
    spin: 0.24,
    displace: 0.09,
    pulse: 1.5,
    waveAmp: 0.3,
    waveSpeed: 3.2,
    warning: 1,
    bloom: 0.82,
    ambient: 0.28,
  },
};

const SIMPLEX = /* glsl */ `
vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x){ return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`;

const CORE_VERT = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
uniform float uDisplace;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
varying float vNoise;
${SIMPLEX}
void main() {
  vec3 pos = position;
  float n1 = snoise(pos * 1.15 + vec3(0.0, uTime * 0.22, uTime * 0.05));
  float n2 = snoise(pos * 3.1 - vec3(uTime * 0.3, 0.0, uTime * 0.12));
  float n = n1 * 0.74 + n2 * 0.26;
  vNoise = n;
  vec3 displaced = pos + normal * n * uDisplace * (0.55 + uEnergy * 1.15);
  vNormal = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
  vView = normalize(-mv.xyz);
  vPos = displaced;
  gl_Position = projectionMatrix * mv;
}
`;

const CORE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
uniform vec3 uBase;
uniform vec3 uAccent;
uniform vec3 uInner;
uniform float uWarning;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
varying float vNoise;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vView);
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.0);
  float rim = smoothstep(0.15, 1.0, fres);

  float veins = smoothstep(0.18, 0.85, abs(vNoise) * (1.1 + uEnergy * 0.7));
  float bands = sin(vPos.y * 16.0 - uTime * 1.3 + vNoise * 6.0) * 0.5 + 0.5;
  bands = pow(bands, 7.0);

  vec3 inner = mix(uBase * 0.22, uAccent * 0.55, veins);
  inner += uAccent * bands * 0.12;
  vec3 col = inner + uAccent * rim * (0.55 + uEnergy * 0.8);

  // hot core bleeding through the facets (state identity)
  float core = smoothstep(0.55, 0.0, length(vPos) * 0.36);
  col += uInner * core * 0.35;
  // warning tightens the rim
  col += uAccent * uWarning * pow(rim, 3.0) * 0.6;

  float alpha = 0.5 + rim * 0.5;
  gl_FragColor = vec4(col, alpha);
}
`;

const DOME_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const DOME_FRAG = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uBottom;
uniform vec3 uHaze;
varying vec3 vDir;
void main() {
  float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(uBottom, uTop, smoothstep(0.0, 1.0, h));
  float haze = pow(clamp(1.0 - abs(vDir.y + 0.05), 0.0, 1.0), 6.0);
  col += uHaze * haze * 0.55;
  // dithering to prevent banding on very dark gradients
  float dither = fract(sin(dot(vDir.xy * 512.0, vec2(12.9898, 78.233))) * 43758.5453);
  col += (dither - 0.5) * 0.0045;
  gl_FragColor = vec4(col, 1.0);
}
`;

const PARTICLE_VERT = /* glsl */ `
attribute float aSeed;
attribute float aSize;
uniform float uTime;
uniform float uPixelRatio;
uniform float uEnergy;
varying float vSeed;
varying float vFade;
void main() {
  vec3 p = position;
  float s = aSeed;
  p.x += sin(uTime * 0.12 + s * 6.283) * 0.55;
  p.y += cos(uTime * 0.085 + s * 4.1) * 0.45;
  p.z += sin(uTime * 0.07 + s * 3.3) * 0.5;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float dist = -mv.z;
  gl_PointSize = aSize * uPixelRatio * (150.0 / max(dist, 0.8)) * (0.85 + uEnergy * 0.5);
  gl_Position = projectionMatrix * mv;
  vSeed = s;
  vFade = smoothstep(26.0, 4.0, dist);
}
`;

const PARTICLE_FRAG = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uTime;
varying float vSeed;
varying float vFade;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  if (d > 0.5) discard;
  float core = smoothstep(0.5, 0.0, d);
  float twinkle = 0.55 + 0.45 * sin(uTime * 1.6 + vSeed * 40.0);
  vec3 col = mix(uColorA, uColorB, vSeed);
  gl_FragColor = vec4(col * (0.5 + core), core * core * twinkle * vFade);
}
`;

function glowTexture(): THREE.Texture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(200,255,232,0.62)');
    g.addColorStop(0.55, 'rgba(92,242,192,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface JadeCoreOptions {
  quality: 'high' | 'low';
  reduceMotion: boolean;
}

export class JadeCoreScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private clock = new THREE.Clock();
  private disposed = false;

  private root = new THREE.Group();
  private coreGroup = new THREE.Group();
  private ringGroup = new THREE.Group();
  private particleGroup = new THREE.Group();

  private shell!: THREE.Mesh<THREE.IcosahedronGeometry, THREE.ShaderMaterial>;
  private inner!: THREE.Mesh<THREE.IcosahedronGeometry, THREE.MeshBasicMaterial>;
  private wire!: THREE.Mesh<THREE.IcosahedronGeometry, THREE.MeshBasicMaterial>;
  private halo!: THREE.Sprite;
  private rings: Array<{ mesh: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>; speed: number; axis: THREE.Euler }> = [];
  private arcs: Array<{ mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; speed: number }> = [];
  private ticks: THREE.InstancedMesh | null = null;
  private waveBars: THREE.InstancedMesh | null = null;
  private pulseRings: Array<{ mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; phase: number }> = [];
  private satellites: Array<{ mesh: THREE.Group; radius: number; speed: number; phase: number; tilt: number }> = [];
  private particles: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private dust: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private dome!: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;

  private target = { ...STATE_PROFILES.IDLE };
  private state: CoreState = 'IDLE';
  private colors = {
    base: new THREE.Color(STATE_PROFILES.IDLE.base),
    accent: new THREE.Color(STATE_PROFILES.IDLE.accent),
    inner: new THREE.Color(STATE_PROFILES.IDLE.inner),
  };
  /** Ambient lighting that follows the state — subtle, never washes the shell. */
  private ambient = {
    rim: new THREE.PointLight(0x40d6a0, 26, 26, 2),
    key: new THREE.DirectionalLight(0x40d6a0, 0.55),
    halo: null as THREE.Sprite | null,
    floor: null as THREE.Mesh | null,
    back: null as THREE.Sprite | null,
    dome: new THREE.Color(0x03150f),
    domeHaze: new THREE.Color(0x0a3f2f),
  };
  private scratchInnerTint = new THREE.Color();
  private ringTinted: THREE.Mesh[] = [];
  private waveFrame = 0;
  private scratchBase = new THREE.Color();
  private scratchAccent = new THREE.Color();
  private scratchInner = new THREE.Color();

  private pointer = new THREE.Vector2(0, 0);
  private smoothPointer = new THREE.Vector2(0, 0);
  private pointerActive = false;
  private clickPulse = 0;
  private elapsed = 0;
  private reduceMotion: boolean;
  private quality: 'high' | 'low';
  private onNeedRender?: () => void;
  private resizeObserver: ResizeObserver | null = null;
  private frameStamps: number[] = [];
  private degraded = false;
  private paused = false;
  private baseDistance = 8.9;
  private dummy = new THREE.Object3D();

  constructor(
    private canvas: HTMLCanvasElement,
    opts: JadeCoreOptions,
    onResizeNeeded?: () => void,
  ) {
    this.quality = opts.quality;
    this.reduceMotion = opts.reduceMotion;
    this.onNeedRender = onResizeNeeded;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: opts.quality === 'high',
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setClearColor(PALETTE.void, 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(this.pixelRatio());

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
    this.camera.position.set(0, 0.25, 7.4);

    this.scene.add(this.root);
    this.root.add(this.coreGroup);
    this.root.add(this.ringGroup);
    this.root.add(this.particleGroup);

    this.buildDome();
    this.buildCore();
    this.buildRings();
    this.buildTicks();
    this.buildArcs();
    this.buildWaveBars();
    this.buildPulseRings();
    this.buildSatellites();
    this.buildParticles();
    this.buildDust();

    this.setupComposer();
    this.resize();
    this.attachEvents();
    this.observeResize();

    this.renderer.setAnimationLoop(this.tick);
  }

  static isSupported(): boolean {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
      if (!gl) return false;
      const lose = gl.getExtension('WEBGL_lose_context');
      lose?.loseContext();
      return true;
    } catch {
      return false;
    }
  }

  private pixelRatio(): number {
    const dpr = window.devicePixelRatio || 1;
    if (this.quality === 'low') return Math.min(1.25, dpr);
    return Math.min(1.8, dpr);
  }

  private setupComposer() {
    if (this.quality === 'low') {
      this.composer = null;
      this.bloom = null;
      return;
    }
    const size = this.renderer.getSize(new THREE.Vector2());
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(size, 0.72, 0.72, 0.32);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
  }

  /* ---------------- construction ---------------- */

  private buildDome() {
    const geo = new THREE.SphereGeometry(48, 32, 24);
    const mat = new THREE.ShaderMaterial({
      vertexShader: DOME_VERT,
      fragmentShader: DOME_FRAG,
      uniforms: {
        uTop: { value: new THREE.Color(0x020706) },
        uBottom: { value: new THREE.Color(0x03150f) },
        uHaze: { value: new THREE.Color(0x0a3f2f) },
      },
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.dome = new THREE.Mesh(geo, mat);
    this.scene.add(this.dome);

    // horizon glow disc beneath the core
    const glow = glowTexture();
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 15),
      new THREE.MeshBasicMaterial({
        map: glow,
        color: 0x1fbf8c,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -2.7;
    this.scene.add(plane);
    this.ambient.floor = plane;

    const backGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: 0x12a878,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    backGlow.scale.setScalar(9);
    backGlow.position.z = -6;
    this.scene.add(backGlow);
    this.ambient.back = backGlow;

    // Physical lights give the shell dimensionality; they are re-tinted per state
    // and kept dim so the dark-premium identity is preserved.
    this.ambient.rim.position.set(-2.6, 1.8, 2.4);
    this.ambient.key.position.set(3.2, 2.6, 3.4);
    this.scene.add(this.ambient.rim, this.ambient.key);
  }

  private buildCore() {
    const geo = new THREE.IcosahedronGeometry(1.5, 5);
    const mat = new THREE.ShaderMaterial({
      vertexShader: CORE_VERT,
      fragmentShader: CORE_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uEnergy: { value: 0.32 },
        uDisplace: { value: 0.055 },
        uBase: { value: this.colors.base },
        uAccent: { value: this.colors.accent },
        uInner: { value: this.colors.inner },
        uWarning: { value: 0 },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    this.shell = new THREE.Mesh(geo, mat);
    this.coreGroup.add(this.shell);

    // solid inner intelligence
    const innerGeo = new THREE.IcosahedronGeometry(0.62, 3);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xcffcee,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.inner = new THREE.Mesh(innerGeo, innerMat);
    this.coreGroup.add(this.inner);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture(),
        color: 0x5cf2c0,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.scale.setScalar(5.6);
    this.halo = halo;
    this.coreGroup.add(halo);
    this.ambient.halo = halo;

    // faceted crystal wireframe
    const wireGeo = new THREE.IcosahedronGeometry(1.82, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x43d8a4,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.wire = new THREE.Mesh(wireGeo, wireMat);
    this.coreGroup.add(this.wire);
  }

  private ringMaterial(color: number, opacity: number) {
    return new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }

  private buildRings() {
    const configs = [
      { radius: 2.25, tube: 0.017, rotation: new THREE.Euler(1.16, 0.18, 0.1), speed: 0.22, opacity: 0.85, color: 0x5cf2c0 },
      { radius: 2.62, tube: 0.011, rotation: new THREE.Euler(0.44, 1.02, 1.15), speed: -0.16, opacity: 0.6, color: 0x2aa87f },
      { radius: 3.05, tube: 0.007, rotation: new THREE.Euler(1.4, 0.6, -0.4), speed: 0.11, opacity: 0.45, color: 0x7ff5cc },
    ];
    for (const cfg of configs) {
      const geo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 8, 256);
      const mesh = new THREE.Mesh(geo, this.ringMaterial(cfg.color, cfg.opacity));
      mesh.rotation.copy(cfg.rotation);
      this.rings.push({ mesh, speed: cfg.speed, axis: cfg.rotation.clone() });
      this.ringGroup.add(mesh);

      // soft volumetric twin
      const softGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube * 6, 8, 256);
      const soft = new THREE.Mesh(softGeo, this.ringMaterial(cfg.color, cfg.opacity * 0.12));
      soft.rotation.copy(cfg.rotation);
      this.ringGroup.add(soft);
    }
  }

  private buildTicks() {
    const count = 84;
    const geo = new THREE.BoxGeometry(0.012, 0.09, 0.012);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x7ff5cc,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      const long = i % 7 === 0;
      this.dummy.position.set(Math.cos(angle) * 2.8, Math.sin(angle) * 2.8, 0);
      this.dummy.rotation.set(0, 0, angle + Math.PI / 2);
      this.dummy.scale.set(1, long ? 2.4 : 1, 1);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(i, this.dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.rotation.z = 0.2;
    this.ticks = mesh;
    this.ringGroup.add(mesh);
  }

  private buildArcs() {
    const configs = [
      { radius: 2.86, width: 0.05, start: 0.2, length: 0.9, speed: 0.5, opacity: 0.9, color: 0x9dffdd },
      { radius: 3.32, width: 0.022, start: 2.1, length: 1.5, speed: -0.34, opacity: 0.55, color: 0x2aa87f },
      { radius: 2.44, width: 0.03, start: 3.6, length: 0.5, speed: 0.72, opacity: 0.7, color: 0x5cf2c0 },
    ];
    for (const cfg of configs) {
      const geo = new THREE.RingGeometry(cfg.radius - cfg.width, cfg.radius + cfg.width, 96, 1, cfg.start, cfg.length);
      const mesh = new THREE.Mesh(geo, this.ringMaterial(cfg.color, cfg.opacity));
      mesh.rotation.x = 0.18;
      this.arcs.push({ mesh, speed: cfg.speed });
      this.ringGroup.add(mesh);
    }
  }

  private buildWaveBars() {
    const count = 72;
    const geo = new THREE.BoxGeometry(0.016, 1, 0.016);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x8dffd8,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.frustumCulled = false;
    this.waveBars = mesh;
    this.ringGroup.add(mesh);
  }

  private buildPulseRings() {
    for (let i = 0; i < 3; i += 1) {
      const geo = new THREE.RingGeometry(1.9, 1.92, 128);
      const mat = this.ringMaterial(0x7ff5cc, 0);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = 0.16;
      this.pulseRings.push({ mesh, phase: i / 3 });
      this.ringGroup.add(mesh);
    }
  }

  private buildSatellites() {
    const tex = glowTexture();
    const defs = [
      { radius: 2.25, speed: 0.55, phase: 0.2, tilt: 1.16, size: 0.1 },
      { radius: 3.05, speed: -0.34, phase: 2.4, tilt: 0.5, size: 0.07 },
      { radius: 2.62, speed: 0.42, phase: 4.1, tilt: 1.3, size: 0.055 },
    ];
    for (const def of defs) {
      const group = new THREE.Group();
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(def.size, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xeafff6 }),
      );
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          color: 0x5cf2c0,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      sprite.scale.setScalar(def.size * 12);
      group.add(sphere, sprite);
      this.satellites.push({ mesh: group, radius: def.radius, speed: def.speed, phase: def.phase, tilt: def.tilt });
      this.ringGroup.add(group);
    }
  }

  private buildParticles() {
    const count = this.quality === 'high' ? 1500 : 650;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const radius = randomBetween(2.4, 13);
      const theta = randomBetween(0, Math.PI * 2);
      const phi = Math.acos(randomBetween(-1, 1));
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i * 3 + 2] = radius * Math.cos(phi);
      seeds[i] = Math.random();
      sizes[i] = randomBetween(0.055, 0.24);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uEnergy: { value: 0.3 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uColorA: { value: new THREE.Color(0x2aa87f) },
        uColorB: { value: new THREE.Color(0x9dffdd) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.particles = new THREE.Points(geo, mat);
    this.particleGroup.add(this.particles);
  }

  private buildDust() {
    const count = this.quality === 'high' ? 420 : 200;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const r = randomBetween(1.85, 2.5);
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = randomBetween(-0.12, 0.12);
      positions[i * 3 + 2] = Math.sin(angle) * r;
      seeds[i] = Math.random();
      sizes[i] = randomBetween(0.05, 0.14);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uEnergy: { value: 0.4 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uColorA: { value: new THREE.Color(0x5cf2c0) },
        uColorB: { value: new THREE.Color(0xeafff6) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dust = new THREE.Points(geo, mat);
    this.dust.rotation.x = 0.18;
    this.ringGroup.add(this.dust);
  }

  /* ---------------- interaction / lifecycle ---------------- */

  private onPointerMove = (event: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    this.pointer.set(x, y);
    this.pointerActive = true;
  };

  private onPointerLeave = () => {
    this.pointerActive = false;
    this.pointer.set(0, 0);
  };

  private onPointerDown = () => {
    this.clickPulse = 1;
  };

  private attachEvents() {
    this.canvas.addEventListener('pointermove', this.onPointerMove, { passive: true });
    this.canvas.addEventListener('pointerleave', this.onPointerLeave, { passive: true });
    this.canvas.addEventListener('pointerdown', this.onPointerDown, { passive: true });
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    this.renderer.setAnimationLoop(null);
    this.onNeedRender?.();
  };

  setState(state: CoreState) {
    this.state = state;
    this.target = { ...STATE_PROFILES[state] };
  }

  setQuality(quality: 'high' | 'low') {
    if (quality === this.quality) return;
    this.quality = quality;
    this.renderer.setPixelRatio(this.pixelRatio());
    this.disposeComposer();
    this.setupComposer();
    this.resize();
  }

  setReduceMotion(reduce: boolean) {
    this.reduceMotion = reduce;
  }

  pause() {
    if (this.paused) return;
    this.paused = true;
    this.renderer.setAnimationLoop(null);
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.clock.getDelta(); // discard the gap so nothing jumps
    this.renderer.setAnimationLoop(this.tick);
  }

  resize() {
    const parent = this.canvas.parentElement;
    const width = parent?.clientWidth || this.canvas.clientWidth || 800;
    const height = parent?.clientHeight || this.canvas.clientHeight || 600;
    if (width === 0 || height === 0) return;
    this.renderer.setSize(width, height, false);
    this.composer?.setSize(width, height);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    const aspect = width / height;
    this.camera.aspect = aspect;
    // Frame the orbital system: wide stage → pull back a little so all three
    // main rings stay inside the frame (only the decorative waveform halo may
    // bleed past the edges); tall stage → widen the lens instead.
    if (aspect < 0.9) {
      this.camera.fov = 52;
      this.baseDistance = 8.8;
    } else if (aspect < 1.6) {
      this.camera.fov = 44;
      this.baseDistance = 8.1;
    } else {
      this.camera.fov = 40;
      this.baseDistance = 8.9;
    }
    this.camera.position.z = this.baseDistance;
    this.camera.updateProjectionMatrix();
    const particlesMat = this.particles?.material;
    if (particlesMat) particlesMat.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
    const dustMat = this.dust?.material;
    if (dustMat) dustMat.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
  }

  private observeResize() {
    const parent = this.canvas.parentElement;
    if (!parent || typeof ResizeObserver === 'undefined') return;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(parent);
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;
    const t = this.elapsed;
    const motionScale = this.reduceMotion ? 0.28 : 1;
    const profile = this.target;

    // frame pacing watchdog — degrade once if the GPU is struggling
    if (!this.degraded && this.quality === 'high') {
      this.frameStamps.push(t);
      if (this.frameStamps.length > 120) this.frameStamps.shift();
      if (this.frameStamps.length === 120) {
        const span = this.frameStamps[this.frameStamps.length - 1] - this.frameStamps[0];
        const fps = 119 / Math.max(span, 0.001);
        if (fps < 40) {
          this.degraded = true;
          this.renderer.setPixelRatio(Math.min(1, window.devicePixelRatio));
          this.resize();
        }
      }
    }

    // damp palette + energy
    const blend = 1 - Math.exp(-2.4 * dt);
    this.scratchBase.setHex(profile.base);
    this.scratchAccent.setHex(profile.accent);
    this.scratchInnerTint.setHex(profile.inner);
    this.colors.base.lerp(this.scratchBase, blend);
    this.colors.accent.lerp(this.scratchAccent, blend);
    this.colors.inner.lerp(this.scratchInnerTint, blend);
    const energy = damp(this.shell.material.uniforms.uEnergy.value, profile.energy, 2.6, dt);
    const warning = damp(this.shell.material.uniforms.uWarning.value, profile.warning, 3.2, dt);
    this.shell.material.uniforms.uEnergy.value = energy;
    this.shell.material.uniforms.uWarning.value = warning;
    this.shell.material.uniforms.uDisplace.value = damp(
      this.shell.material.uniforms.uDisplace.value,
      profile.displace,
      2.4,
      dt,
    );
    this.shell.material.uniforms.uBase.value.copy(this.colors.base);
    this.shell.material.uniforms.uAccent.value.copy(this.colors.accent);
    this.shell.material.uniforms.uInner.value.copy(this.colors.inner);

    // ---- state-specific lighting -------------------------------------------------
    // Lights follow the state hue at low intensity: enough for dimensionality,
    // never enough to lift the black background.
    const lam = this.ambient;
    lam.rim.color.lerp(this.scratchAccent, blend);
    lam.key.color.lerp(this.scratchAccent, blend);
    lam.rim.intensity = damp(lam.rim.intensity, 14 + profile.energy * 22, 1.6, dt);
    lam.key.intensity = damp(lam.key.intensity, 0.25 + profile.energy * 0.55, 1.6, dt);
    lam.dome.lerp(this.scratchBase, blend * 0.6);
    lam.domeHaze.lerp(this.scratchAccent, blend * 0.5);
    (this.dome.material as THREE.ShaderMaterial).uniforms.uHaze.value.copy(lam.domeHaze).multiplyScalar(0.42);
    (this.dome.material as THREE.ShaderMaterial).uniforms.uBottom.value.copy(lam.dome).multiplyScalar(0.4);
    if (lam.floor) {
      const floorMat = (lam.floor as THREE.Mesh).material as THREE.MeshBasicMaterial;
      floorMat.color.lerp(this.scratchAccent, blend * 0.4);
      floorMat.opacity = 0.12 + profile.ambient * 0.16;
    }
    if (lam.back) {
      const backMat = (lam.back as THREE.Sprite).material as THREE.SpriteMaterial;
      backMat.color.lerp(this.scratchAccent, blend * 0.55);
      backMat.opacity = 0.28 + profile.ambient * 0.3;
    }

    const waveAmp = damp(this.target.waveAmp, profile.waveAmp, 3, dt);
    this.shell.material.uniforms.uTime.value = t * motionScale;

    // breathing / pulsing
    const pulseSpeed = 0.9 + profile.pulse * 1.5;
    const breath = Math.sin(t * pulseSpeed * motionScale) * 0.5 + 0.5;
    this.clickPulse = Math.max(0, this.clickPulse - dt * 1.6);
    const click = Math.sin(this.clickPulse * Math.PI) * 0.16;
    const coreScale = 1 + breath * 0.018 * (0.4 + profile.pulse) + click;
    this.coreGroup.scale.setScalar(coreScale);

    // shell + wire rotation
    const spin = profile.spin * motionScale;
    this.shell.rotation.y += spin * dt * 1.4;
    this.shell.rotation.x = Math.sin(t * 0.23) * 0.12;
    this.wire.rotation.y -= spin * dt * 0.9;
    this.wire.rotation.z += spin * dt * 0.35;

    const innerScale = 1 + breath * 0.12 + click * 0.8;
    this.inner.scale.setScalar(innerScale);
    this.colors.inner.lerp(this.scratchInnerTint.setHex(profile.inner), 1 - Math.exp(-2.4 * dt));
    this.inner.material.color.copy(this.scratchInner);
    this.halo.material.color.copy(this.colors.accent);
    this.halo.material.opacity = 0.42 + breath * 0.22 + click * 0.5;
    this.halo.scale.setScalar(5.2 + breath * 0.35 + click * 4);

    // rings
    for (const ring of this.rings) {
      ring.mesh.rotation.z += ring.speed * dt * (0.6 + profile.spin * 2.4) * motionScale;
      ring.mesh.rotation.y += ring.speed * dt * 0.6 * motionScale;
    }
    // ring bodies: luminous state colour, with the primary ring travelling furthest
    if (!this.ringTinted) {
      this.ringTinted = this.ringGroup.children.filter(
        (child) => (child as THREE.Mesh).material instanceof THREE.MeshBasicMaterial,
      ) as THREE.Mesh[];
    }
    for (let i = 0; i < this.ringTinted.length; i += 1) {
      const mat = (this.ringTinted[i] as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.color.copy(this.colors.accent);
      if (i < 3) mat.opacity = damp(mat.opacity, [0.8, 0.5, 0.34][i], 1.5, dt);
    }
    for (const arc of this.arcs) {
      arc.mesh.rotation.z += arc.speed * dt * (0.5 + profile.energy) * motionScale;
      arc.mesh.material.color.copy(this.colors.accent);
    }
    if (this.ticks) {
      this.ticks.rotation.z += 0.06 * dt * motionScale * (1 + profile.spin * 3);
      const tickMat = this.ticks.material as THREE.MeshBasicMaterial;
      tickMat.opacity = 0.22 + breath * 0.2;
      tickMat.color.copy(this.colors.inner);
    }

    // waveform halo (skipped on alternate frames for the high-energy states,
    // where the motion is fast enough that the eye cannot resolve single frames)
    this.waveFrame = (this.waveFrame + 1) % 2;
    const updateWave = this.waveFrame === 0 || this.quality === 'low';
    if (this.waveBars && updateWave) {
      const count = this.waveBars.count;
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2;
        const wave =
          Math.abs(Math.sin(i * 0.7 + t * profile.waveSpeed * motionScale)) * 0.65 +
          Math.abs(Math.sin(i * 1.9 - t * profile.waveSpeed * 0.6 * motionScale)) * 0.35;
        const height = 0.035 + wave * waveAmp * 0.34;
        this.dummy.position.set(Math.cos(angle) * 3.42, Math.sin(angle) * 3.42, 0);
        this.dummy.rotation.set(0, 0, angle - Math.PI / 2);
        this.dummy.scale.set(1, height, 1);
        this.dummy.updateMatrix();
        this.waveBars.setMatrixAt(i, this.dummy.matrix);
      }
      this.waveBars.instanceMatrix.needsUpdate = true;
      (this.waveBars.material as THREE.MeshBasicMaterial).color.copy(this.colors.accent);
      this.waveBars.rotation.z = -t * 0.05;
    }

    // expanding pulse rings
    const pulseAmp = Math.max(profile.waveAmp, 0.12);
    for (const ring of this.pulseRings) {
      ring.phase = (ring.phase + dt * (0.16 + profile.waveSpeed * 0.025) * motionScale) % 1;
      const p = ring.phase;
      const scale = 1 + p * 1.5;
      ring.mesh.scale.setScalar(scale);
      ring.mesh.material.opacity = Math.pow(1 - p, 2.4) * pulseAmp * 0.55;
      ring.mesh.material.color.copy(this.colors.accent);
    }

    // satellites
    for (const sat of this.satellites) {
      const angle = t * sat.speed * (0.5 + profile.energy) * motionScale + sat.phase;
      sat.mesh.position.set(
        Math.cos(angle) * sat.radius,
        Math.sin(angle) * sat.radius * Math.sin(sat.tilt),
        Math.sin(angle) * sat.radius * Math.cos(sat.tilt),
      );
      const twinkle = 0.6 + 0.4 * Math.sin(t * 3 + sat.phase);
      const sprite = sat.mesh.children[1] as THREE.Sprite;
      sprite.material.opacity = 0.45 + twinkle * 0.35;
      sprite.material.color.copy(this.colors.inner);
      (sat.mesh.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.color.copy(
        this.colors.inner,
      );
    }

    // particles
    if (this.particles) {
      this.particles.material.uniforms.uTime.value = t * motionScale;
      this.particles.material.uniforms.uEnergy.value = energy;
      // particle tint: deep accent → bright inner tint (keeps depth, not a flat wash)
      (this.particles.material.uniforms.uColorA.value as THREE.Color).lerp(this.scratchBase.copy(this.colors.accent).multiplyScalar(0.85), blend * 0.9);
      (this.particles.material.uniforms.uColorB.value as THREE.Color).lerp(this.colors.inner, blend * 0.9);
      this.particles.rotation.y += dt * 0.018 * motionScale * (1 + profile.spin);
      this.particles.rotation.x = Math.sin(t * 0.06) * 0.06;
    }
    if (this.dust) {
      this.dust.material.uniforms.uTime.value = t * motionScale;
      this.dust.material.uniforms.uEnergy.value = energy;
      (this.dust.material.uniforms.uColorA.value as THREE.Color).lerp(this.colors.accent, blend * 0.9);
      (this.dust.material.uniforms.uColorB.value as THREE.Color).lerp(WHITE, blend * 0.2);
      this.dust.rotation.y += dt * 0.14 * (0.4 + profile.spin) * motionScale;
      this.dust.rotation.x = 0.18 + Math.sin(t * 0.2) * 0.1;
    }
    this.particleGroup.rotation.y -= dt * 0.005 * motionScale;

    // ambient sprites breathe with the state energy (depth without extra draw calls)
    if (this.ambient.back) {
      const s = 8.4 + profile.ambient * 2.6 + breath * 0.18;
      this.ambient.back.scale.setScalar(s);
    }

    // pointer parallax
    const targetX = this.pointerActive ? this.pointer.x * 0.24 : 0;
    const targetY = this.pointerActive ? this.pointer.y * 0.16 : 0;
    this.smoothPointer.x = damp(this.smoothPointer.x, targetX, 2.4, dt);
    this.smoothPointer.y = damp(this.smoothPointer.y, targetY, 2.4, dt);
    this.root.rotation.y = damp(this.root.rotation.y, this.smoothPointer.x, 1.6, dt);
    this.root.rotation.x = damp(this.root.rotation.x, this.smoothPointer.y, 1.6, dt);
    this.particleGroup.rotation.z = -this.smoothPointer.x * 0.08;

    // camera breathing
    const camZ = this.baseDistance + Math.sin(t * 0.18) * 0.09;
    this.camera.position.z = damp(this.camera.position.z, camZ, 1.2, dt);
    this.camera.lookAt(0, 0.1, 0);

    // bloom responds to state
    if (this.bloom) {
      this.bloom.strength = damp(this.bloom.strength, profile.bloom * 0.92, 2, dt);
      // tighten the bloom radius so highlights stay crisp instead of hazy
      this.bloom.radius = damp(this.bloom.radius, 0.62, 2, dt);
    }
    // exposure responds gently: dark surfaces must stay dark
    this.renderer.toneMappingExposure = damp(
      this.renderer.toneMappingExposure,
      1.08 + profile.energy * 0.1,
      1.4,
      dt,
    );

    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  };

  private disposeComposer() {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.bloom = null;
    }
  }

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(material)) material.forEach((m) => m.dispose());
      else material?.dispose();
    });
    this.disposeComposer();
    this.renderer.dispose();
  }
}

export { STATE_PROFILES };
export type { StateProfile };
