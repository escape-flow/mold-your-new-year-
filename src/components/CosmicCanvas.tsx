import { useEffect, useRef } from 'react';

export type CosmicStage = 'intro' | 'blackhole' | 'clouds' | 'aurora';

interface CosmicCanvasProps {
  stage: CosmicStage;
  isSwallowingNo: boolean;
  onIntroReady?: () => void;
}

interface Star {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  r: number;
  baseAlpha: number;
  phase: number;
  speed: number;
  color: string;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  width: number;
  alpha: number;
  life: number;
  maxLife: number;
  hue: 'white' | 'cyan' | 'warm';
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

interface AccretionParticle {
  angle: number;
  radius: number; // ratio to base blackhole radius
  speed: number;
  size: number;
  verticalScale: number;
  color: string;
  alpha: number;
}

interface CloudPuff {
  ox: number; // normalized offset inside cloud
  oy: number;
  rx: number;
  ry: number;
  alpha: number;
}

interface Cloud {
  x: number; // normalized -0.4..1.4
  y: number; // normalized 0.1..1.05
  width: number; // ratio to viewport width
  speed: number;
  layer: 0 | 1 | 2;
  puffs: CloudPuff[];
}

interface EntryStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  width: number;
  color: string;
}

interface AuroraMote {
  x: number;
  y: number;
  r: number;
  vy: number;
  driftPhase: number;
  alpha: number;
  color: string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

export function CosmicCanvas({
  stage,
  isSwallowingNo,
  onIntroReady,
}: CosmicCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<CosmicStage>(stage);
  const swallowRef = useRef<boolean>(isSwallowingNo);
  const readyCbRef = useRef(onIntroReady);

  // Persistent animation state ref so transitions smoothly interpolate
  const animStateRef = useRef({
    introElapsed: 0,
    impactDone: false,
    readyFired: false,
    spaceBlend: 0, // 0 = pitch black, 1 = deep starry space
    blackholeBlend: 0, // 0..1
    nebulaBlend: 0, // 0..1
    cloudsBlend: 0, // 0..1
    auroraBlend: 0, // 0..1
    descentTimer: 0,
    descentActive: false,
    prevStage: stage as CosmicStage,
    flashAlpha: 0,
    shockRadius: 0,
    shockAlpha: 0,
    shakeTime: 0,
    meteorTimer: 0.4,
    time: 0,
  });


  useEffect(() => {
    readyCbRef.current = onIntroReady;
  }, [onIntroReady]);

  useEffect(() => {
    const state = animStateRef.current;
    if (stage === 'clouds' && state.prevStage !== 'clouds') {
      state.descentTimer = 0;
      state.descentActive = true;
    }
    state.prevStage = stage;
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    swallowRef.current = isSwallowingNo;
  }, [isSwallowingNo]);


  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Seed stars with realistic temperature palette
    const starPalette = ['#ffffff', '#e0f2fe', '#bae6fd', '#f8fafc', '#fef3c7', '#ddd6fe'];
    const stars: Star[] = Array.from({ length: 220 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: i < 20 ? 1.6 + Math.random() * 1.1 : 0.55 + Math.random() * 1.15,
      baseAlpha: i < 20 ? 0.72 + Math.random() * 0.25 : 0.25 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      speed: 0.5 + Math.random() * 1.8,
      color: starPalette[Math.floor(Math.random() * starPalette.length)],
    }));

    // Active gentle meteors & impact sparks
    const meteors: Meteor[] = [];
    const sparks: Spark[] = [];

    // Seed black hole accretion particles
    const accretionColors = ['#fef9c3', '#fde68a', '#fdba74', '#ffffff', '#c4b5fd', '#7dd3fc'];
    const accretionParticles: AccretionParticle[] = Array.from({ length: 165 }, () => {
      const r = 1.12 + Math.pow(Math.random(), 1.35) * 3.1;
      return {
        angle: Math.random() * Math.PI * 2,
        radius: r,
        speed: (0.45 + Math.random() * 0.55) / Math.pow(r, 0.72),
        size: 0.8 + Math.random() * 2.1,
        verticalScale: 0.22 + Math.random() * 0.14,
        color: accretionColors[Math.floor(Math.random() * accretionColors.length)],
        alpha: 0.35 + Math.random() * 0.65,
      };
    });

    // Seed atmospheric entry streaks for Stage 3 descent
    const entryStreaks: EntryStreak[] = Array.from({ length: 58 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 70 + Math.random() * 190,
      speed: 0.9 + Math.random() * 1.4,
      alpha: 0.25 + Math.random() * 0.6,
      width: 1 + Math.random() * 1.8,
      color: Math.random() > 0.35 ? '#e0f2fe' : '#fde68a',
    }));

    // Seed painterly layered clouds for Stage 3
    const createCloud = (layer: 0 | 1 | 2, initialX: number): Cloud => {
      const puffCount = 5 + Math.floor(Math.random() * 4);
      const puffs: CloudPuff[] = [];
      for (let i = 0; i < puffCount; i++) {
        const progress = puffCount === 1 ? 0.5 : i / (puffCount - 1);
        const arch = Math.sin(progress * Math.PI);
        puffs.push({
          ox: (progress - 0.5) * 0.95 + (Math.random() - 0.5) * 0.12,
          oy: (Math.random() - 0.5) * 0.18 - arch * 0.16,
          rx: 0.22 + arch * 0.16 + Math.random() * 0.08,
          ry: 0.3 + arch * 0.22 + Math.random() * 0.1,
          alpha: 0.35 + arch * 0.28,
        });
      }
      const layerSpeed = layer === 0 ? 0.008 : layer === 1 ? 0.014 : 0.022;
      const layerY =
        layer === 0
          ? 0.22 + Math.random() * 0.35
          : layer === 1
            ? 0.45 + Math.random() * 0.32
            : 0.68 + Math.random() * 0.26;
      return {
        x: initialX,
        y: layerY,
        width: layer === 0 ? 0.36 + Math.random() * 0.18 : layer === 1 ? 0.32 + Math.random() * 0.2 : 0.42 + Math.random() * 0.22,
        speed: layerSpeed * (0.8 + Math.random() * 0.45),
        layer,
        puffs,
      };
    };

    const clouds: Cloud[] = [
      ...Array.from({ length: 5 }, (_, i) => createCloud(0, -0.15 + i * 0.32)),
      ...Array.from({ length: 5 }, (_, i) => createCloud(1, -0.1 + i * 0.3)),
      ...Array.from({ length: 4 }, (_, i) => createCloud(2, -0.2 + i * 0.38)),
    ];

    // Seed gentle aurora dust motes for Stage 4
    const auroraMotes: AuroraMote[] = Array.from({ length: 38 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 1.9,
      vy: 0.008 + Math.random() * 0.018,
      driftPhase: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.5,
      color: Math.random() > 0.45 ? '#6ee7b7' : Math.random() > 0.5 ? '#67e8f9' : '#c4b5fd',
    }));

    const spawnGentleMeteor = (isHeroic = false) => {
      // Spawn across the right & upper sky so meteors sweep visibly from top-right toward left/top-left
      const startFromRightEdge = Math.random() < 0.65;
      const startX = startFromRightEdge
        ? width * (0.78 + Math.random() * 0.34)
        : width * (0.42 + Math.random() * 0.6);
      const startY = startFromRightEdge
        ? height * (Math.random() * 0.42) - 30
        : -25 - Math.random() * 45;
      // 144deg..170deg sweeps prominently across from top-right toward top-left / mid-left
      const angle = (144 + Math.random() * 26) * (Math.PI / 180);
      const speed = isHeroic ? 760 : 420 + Math.random() * 280;
      const hues: Meteor['hue'][] = ['white', 'cyan', 'warm'];
      meteors.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: isHeroic ? 260 : 135 + Math.random() * 125,
        width: isHeroic ? 3.0 : 1.55 + Math.random() * 1.35,
        alpha: 0.85 + Math.random() * 0.15,
        life: 0,
        maxLife: 1.35 + Math.random() * 0.95,
        hue: hues[Math.floor(Math.random() * hues.length)],
      });
    };

    const spawnImpactSparks = (ix: number, iy: number) => {
      const colors = ['#ffffff', '#e0f2fe', '#7dd3fc', '#fde68a', '#bae6fd'];
      for (let i = 0; i < 68; i++) {
        const angle = -Math.PI + Math.random() * Math.PI; // fan upward across ground plane
        const speed = 90 + Math.pow(Math.random(), 0.7) * 520;
        sparks.push({
          x: ix + (Math.random() - 0.5) * 18,
          y: iy,
          vx: Math.cos(angle) * speed * (0.7 + Math.random() * 0.5),
          vy: Math.sin(angle) * speed * (0.45 + Math.random() * 0.65),
          r: 1.0 + Math.random() * 2.8,
          life: 0,
          maxLife: 0.75 + Math.random() * 1.15,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    };

    // Draw background sky gradient based on current blends
    const drawSky = (st: typeof animStateRef.current) => {
      // Base deep space
      const zenithBase: [number, number, number] = [2, 2, 5];
      const horizonBase: [number, number, number] = [2, 2, 5];

      // Space night sky
      let zR = lerp(zenithBase[0], 5, st.spaceBlend);
      let zG = lerp(zenithBase[1], 8, st.spaceBlend);
      let zB = lerp(zenithBase[2], 22, st.spaceBlend);

      let hR = lerp(horizonBase[0], 11, st.spaceBlend);
      let hG = lerp(horizonBase[1], 18, st.spaceBlend);
      let hB = lerp(horizonBase[2], 42, st.spaceBlend);

      // Blend into twilight cloud sky (Stage 3)
      zR = lerp(zR, 18, st.cloudsBlend);
      zG = lerp(zG, 26, st.cloudsBlend);
      zB = lerp(zB, 58, st.cloudsBlend);

      const midTwilight = st.cloudsBlend;
      const midR = lerp(lerp(zR, hR, 0.55), 54, midTwilight);
      const midG = lerp(lerp(zG, hG, 0.55), 67, midTwilight);
      const midB = lerp(lerp(zB, hB, 0.55), 112, midTwilight);

      hR = lerp(hR, 154, st.cloudsBlend);
      hG = lerp(hG, 118, st.cloudsBlend);
      hB = lerp(hB, 134, st.cloudsBlend);

      // Blend into Arctic Aurora night sky (Stage 4)
      zR = lerp(zR, 3, st.auroraBlend);
      zG = lerp(zG, 9, st.auroraBlend);
      zB = lerp(zB, 24, st.auroraBlend);

      const fMidR = lerp(midR, 6, st.auroraBlend);
      const fMidG = lerp(midG, 21, st.auroraBlend);
      const fMidB = lerp(midB, 38, st.auroraBlend);

      hR = lerp(hR, 9, st.auroraBlend);
      hG = lerp(hG, 36, st.auroraBlend);
      hB = lerp(hB, 46, st.auroraBlend);

      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, `rgb(${Math.round(zR)}, ${Math.round(zG)}, ${Math.round(zB)})`);
      grad.addColorStop(0.58, `rgb(${Math.round(fMidR)}, ${Math.round(fMidG)}, ${Math.round(fMidB)})`);
      grad.addColorStop(1, `rgb(${Math.round(hR)}, ${Math.round(hG)}, ${Math.round(hB)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Soft dusk horizon glow during Stage 3
      if (st.cloudsBlend > 0.01) {
        const glow = ctx.createRadialGradient(
          width * 0.52,
          height * 1.05,
          height * 0.04,
          width * 0.52,
          height * 0.96,
          height * 0.55
        );
        glow.addColorStop(0, `rgba(251, 191, 152, ${0.28 * st.cloudsBlend})`);
        glow.addColorStop(0.45, `rgba(196, 138, 168, ${0.14 * st.cloudsBlend})`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }
    };

    const drawNebula = (alpha: number, time: number) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const cloudsSpec = [
        { x: 0.22 + Math.sin(time * 0.05) * 0.02, y: 0.3, r: 0.45, color: `rgba(79, 70, 229, ${0.14 * alpha})` },
        { x: 0.78 + Math.cos(time * 0.04) * 0.025, y: 0.26, r: 0.42, color: `rgba(139, 92, 246, ${0.13 * alpha})` },
        { x: 0.55, y: 0.74, r: 0.48, color: `rgba(14, 165, 233, ${0.11 * alpha})` },
        { x: 0.32, y: 0.68, r: 0.38, color: `rgba(168, 85, 247, ${0.12 * alpha})` },
      ];

      for (const c of cloudsSpec) {
        const radius = Math.max(width, height) * c.r;
        const g = ctx.createRadialGradient(c.x * width, c.y * height, 0, c.x * width, c.y * height, radius);
        g.addColorStop(0, c.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    };

    const drawStars = (st: typeof animStateRef.current, dt: number) => {
      // Visibility depends on space, clouds (dimmed toward horizon), aurora (full)
      const baseVis = clamp(Math.max(st.spaceBlend, st.auroraBlend, st.cloudsBlend * 0.75), 0, 1);
      if (baseVis <= 0.01) return;

      const cx = width * 0.5;
      const cy = height * 0.34;
      const bhActive = st.blackholeBlend;
      const bhR = Math.min(width, height) * 0.145 * bhActive;

      for (const s of stars) {
        s.phase += s.speed * dt;
        const twinkle = 0.55 + 0.45 * Math.sin(s.phase);
        let alpha = s.baseAlpha * twinkle * baseVis;

        // Fade stars near the horizon in Stage 3 twilight clouds
        if (st.cloudsBlend > 0.01) {
          const verticalMask = clamp(1 - s.y * 1.45, 0, 1);
          alpha *= lerp(1, verticalMask * 0.85, st.cloudsBlend);
        }

        // Boost crisp stars in Aurora stage
        if (st.auroraBlend > 0.01) {
          alpha = clamp(alpha * lerp(1, 1.2, st.auroraBlend), 0, 1);
        }

        if (alpha <= 0.01) continue;

        let sx = s.x * width;
        let sy = s.y * height;

        // Relativistic gravitational lensing around the black hole
        if (bhActive > 0.02) {
          const dx = sx - cx;
          const dy = sy - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < bhR * 0.96) {
            continue;
          }
          if (dist < bhR * 4.2 && dist > 0.1) {
            const bend = (bhR * bhR * 1.45) / (dist * 0.95);
            const factor = 1 + (bend / dist) * bhActive * 0.68;
            sx = cx + dx * factor;
            sy = cy + dy * factor;
          }
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();

        // Subtle diamond glint on brightest stars
        if (s.r > 2.0 && alpha > 0.65) {
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = alpha * 0.45;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(sx - s.r * 2.8, sy);
          ctx.lineTo(sx + s.r * 2.8, sy);
          ctx.moveTo(sx, sy - s.r * 2.8);
          ctx.lineTo(sx, sy + s.r * 2.8);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };

    const drawMeteorsAndSparks = (dt: number, meteorOpacity: number) => {
      // Meteors
      if (meteorOpacity > 0.01) {
        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.life += dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;

          if (m.life >= m.maxLife || m.x < -300 || m.y > height + 250) {
            meteors.splice(i, 1);
            continue;
          }

          const progress = m.life / m.maxLife;
          const fade = Math.sin(progress * Math.PI);
          const normLen = Math.hypot(m.vx, m.vy) || 1;
          const tx = m.x - (m.vx / normLen) * m.length;
          const ty = m.y - (m.vy / normLen) * m.length;

          const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
          const a = m.alpha * fade * meteorOpacity;
          const tailRgb = m.hue === 'cyan' ? '125, 211, 252' : m.hue === 'warm' ? '253, 230, 138' : '226, 232, 240';
          grad.addColorStop(0, `rgba(255, 255, 255, ${a})`);
          grad.addColorStop(0.25, `rgba(${tailRgb}, ${a * 0.65})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

          ctx.save();
          ctx.strokeStyle = grad;
          ctx.lineWidth = m.width;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          // Bright meteor head
          ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.width * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Impact sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt; // subtle downward arc
        p.vx *= 0.985;
        if (p.life >= p.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        const fade = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fade * 0.95;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * fade), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const drawOpeningStrike = (st: typeof animStateRef.current) => {
      const strikeStart = 1.0;
      const strikeDuration = 0.56;
      const impactX = width * 0.52;
      const impactY = height * 0.95;
      const startX = width * 0.14;
      const startY = -height * 0.08;

      if (st.introElapsed >= strikeStart && !st.impactDone) {
        const p = clamp((st.introElapsed - strikeStart) / strikeDuration, 0, 1);
        // Accelerating plunge
        const eased = Math.pow(p, 1.38);
        const mx = lerp(startX, impactX, eased);
        const my = lerp(startY, impactY, eased);

        const dx = impactX - startX;
        const dy = impactY - startY;
        const dist = Math.hypot(dx, dy) || 1;
        const trailLen = 190 + p * 340;
        const tx = mx - (dx / dist) * trailLen;
        const ty = my - (dy / dist) * trailLen;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Outer ionized plasma glow
        const outerGrad = ctx.createLinearGradient(mx, my, tx, ty);
        outerGrad.addColorStop(0, 'rgba(186, 230, 253, 0.9)');
        outerGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.45)');
        outerGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = outerGrad;
        ctx.lineWidth = 14 + p * 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        // Blinding white core trail
        const coreGrad = ctx.createLinearGradient(mx, my, tx + (mx - tx) * 0.25, ty + (my - ty) * 0.25);
        coreGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        coreGrad.addColorStop(0.5, 'rgba(224, 242, 254, 0.85)');
        coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.strokeStyle = coreGrad;
        ctx.lineWidth = 4.5 + p * 3;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(tx + (mx - tx) * 0.25, ty + (my - ty) * 0.25);
        ctx.stroke();

        // Bright meteor head flare
        const flareR = 26 + p * 44;
        const flare = ctx.createRadialGradient(mx, my, 0, mx, my, flareR);
        flare.addColorStop(0, 'rgba(255, 255, 255, 1)');
        flare.addColorStop(0.22, 'rgba(224, 242, 254, 0.92)');
        flare.addColorStop(0.55, 'rgba(125, 211, 252, 0.35)');
        flare.addColorStop(1, 'rgba(125, 211, 252, 0)');
        ctx.fillStyle = flare;
        ctx.beginPath();
        ctx.arc(mx, my, flareR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Small sparks shedding behind meteor head
        if (Math.random() < 0.85) {
          sparks.push({
            x: mx + (Math.random() - 0.5) * 10,
            y: my + (Math.random() - 0.5) * 10,
            vx: -dx * 0.08 + (Math.random() - 0.5) * 90,
            vy: -dy * 0.08 + (Math.random() - 0.5) * 90,
            r: 1.0 + Math.random() * 1.8,
            life: 0,
            maxLife: 0.35 + Math.random() * 0.35,
            color: '#e0f2fe',
          });
        }

        if (p >= 1) {
          st.impactDone = true;
          st.flashAlpha = 0.92;
          st.shockRadius = 24;
          st.shockAlpha = 0.95;
          st.shakeTime = 0.55;
          spawnImpactSparks(impactX, impactY);
          // Immediate dramatic opening burst of shooting stars across the sky
          spawnGentleMeteor(true);
          spawnGentleMeteor(false);
          spawnGentleMeteor(false);
          spawnGentleMeteor(false);
          st.meteorTimer = 0.18;
        }
      }

      // Expanding glowing shockwave rings at impact point
      if (st.shockAlpha > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Ground-plane horizontal plasma bloom
        const bloomR = st.shockRadius * 0.95;
        const bloom = ctx.createRadialGradient(impactX, impactY, 0, impactX, impactY, bloomR);
        bloom.addColorStop(0, `rgba(255, 255, 255, ${st.shockAlpha * 0.65})`);
        bloom.addColorStop(0.28, `rgba(125, 211, 252, ${st.shockAlpha * 0.38})`);
        bloom.addColorStop(0.7, `rgba(56, 189, 248, ${st.shockAlpha * 0.14})`);
        bloom.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bloom;
        ctx.beginPath();
        ctx.arc(impactX, impactY, bloomR, 0, Math.PI * 2);
        ctx.fill();

        // Outer shockwave ring
        ctx.strokeStyle = `rgba(224, 242, 254, ${st.shockAlpha * 0.85})`;
        ctx.lineWidth = 3.2 * st.shockAlpha + 0.8;
        ctx.beginPath();
        ctx.ellipse(impactX, impactY, st.shockRadius, st.shockRadius * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Secondary trailing wave
        if (st.shockRadius > 80) {
          ctx.strokeStyle = `rgba(125, 211, 252, ${st.shockAlpha * 0.55})`;
          ctx.lineWidth = 1.8 * st.shockAlpha + 0.5;
          ctx.beginPath();
          ctx.ellipse(impactX, impactY, st.shockRadius * 0.68, st.shockRadius * 0.24, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Full-screen impact flash fading smoothly
      if (st.flashAlpha > 0.005) {
        const flashGrad = ctx.createRadialGradient(impactX, impactY, 0, impactX, impactY, Math.max(width, height));
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${st.flashAlpha})`);
        flashGrad.addColorStop(0.45, `rgba(224, 242, 254, ${st.flashAlpha * 0.6})`);
        flashGrad.addColorStop(1, `rgba(56, 189, 248, ${st.flashAlpha * 0.15})`);
        ctx.fillStyle = flashGrad;
        ctx.fillRect(0, 0, width, height);
      }
    };

    const drawBlackHole = (st: typeof animStateRef.current, dt: number) => {
      const a = st.blackholeBlend;
      if (a <= 0.01) return;

      const cx = width * 0.5;
      const cy = height * 0.34;
      const scale = 0.25 + 0.75 * (1 - Math.pow(1 - a, 3));
      const baseR = Math.min(width, height) * 0.145 * scale;
      const t = st.time;

      ctx.save();
      ctx.translate(cx, cy);

      // Ambient outer gravitational glow
      ctx.globalCompositeOperation = 'screen';
      const outerHalo = ctx.createRadialGradient(0, 0, baseR * 0.85, 0, 0, baseR * 4.4);
      outerHalo.addColorStop(0, `rgba(251, 191, 36, ${0.32 * a})`);
      outerHalo.addColorStop(0.24, `rgba(167, 139, 250, ${0.22 * a})`);
      outerHalo.addColorStop(0.55, `rgba(56, 189, 248, ${0.1 * a})`);
      outerHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 4.4, 0, Math.PI * 2);
      ctx.fill();

      // Subtle tilt of accretion plane
      const tilt = -0.14 + Math.sin(t * 0.35) * 0.02;

      // Upper relativistic light-bent arch (far side of disk curving OVER event horizon)
      ctx.save();
      ctx.rotate(tilt);
      const upperGrad = ctx.createRadialGradient(0, 0, baseR * 0.96, 0, 0, baseR * 2.05);
      upperGrad.addColorStop(0, `rgba(255, 255, 255, ${0.9 * a})`);
      upperGrad.addColorStop(0.18, `rgba(253, 224, 71, ${0.68 * a})`);
      upperGrad.addColorStop(0.42, `rgba(196, 181, 253, ${0.42 * a})`);
      upperGrad.addColorStop(0.75, `rgba(56, 189, 248, ${0.14 * a})`);
      upperGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = upperGrad;
      ctx.lineWidth = baseR * 0.42;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 1.18, Math.PI, Math.PI * 2);
      ctx.stroke();

      // Lower subtle bent lensing arc
      ctx.lineWidth = baseR * 0.24;
      ctx.globalAlpha = 0.62 * a;
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 1.14, 0, Math.PI);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Back half of flat swirling accretion disk
      const backDisk = ctx.createRadialGradient(0, 0, baseR * 0.95, 0, 0, baseR * 3.45);
      backDisk.addColorStop(0, `rgba(255, 255, 255, ${0.82 * a})`);
      backDisk.addColorStop(0.2, `rgba(251, 191, 36, ${0.58 * a})`);
      backDisk.addColorStop(0.48, `rgba(167, 139, 250, ${0.34 * a})`);
      backDisk.addColorStop(0.78, `rgba(56, 189, 248, ${0.12 * a})`);
      backDisk.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = backDisk;
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 3.4, baseR * 0.72, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Swirling plasma particles
      ctx.save();
      ctx.rotate(tilt);
      for (const p of accretionParticles) {
        const pullBoost = swallowRef.current ? 3.2 : 1;
        p.angle += p.speed * dt * (1.2 + pullBoost * 0.5);
        p.radius -= dt * 0.14 * pullBoost;
        if (p.radius < 1.01) {
          p.radius = 2.6 + Math.random() * 1.75;
          p.angle = Math.random() * Math.PI * 2;
        }
        const px = Math.cos(p.angle) * baseR * p.radius;
        const py = Math.sin(p.angle) * baseR * p.radius * p.verticalScale;
        const heat = clamp(1 - (p.radius - 1.0) / 2.8, 0, 1);

        // Motion trail along tangent
        const prevAngle = p.angle - 0.12 - heat * 0.12;
        const tx = Math.cos(prevAngle) * baseR * p.radius;
        const ty = Math.sin(prevAngle) * baseR * p.radius * p.verticalScale;

        ctx.strokeStyle = p.color;
        ctx.globalAlpha = p.alpha * a * (0.35 + heat * 0.65);
        ctx.lineWidth = p.size * (0.7 + heat * 0.7);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Pitch-black event horizon core
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#010103';
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.99, 0, Math.PI * 2);
      ctx.fill();

      // Razor-thin glowing photon ring edge
      ctx.globalCompositeOperation = 'screen';
      ctx.strokeStyle = `rgba(255, 250, 235, ${0.95 * a})`;
      ctx.lineWidth = Math.max(2, baseR * 0.045);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 1.0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(167, 139, 250, ${0.55 * a})`;
      ctx.lineWidth = Math.max(4, baseR * 0.11);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 1.03, 0, Math.PI * 2);
      ctx.stroke();

      // Front gleaming accretion band sweeping across the shadow
      ctx.save();
      ctx.rotate(tilt);
      const frontGrad = ctx.createRadialGradient(0, baseR * 0.12, baseR * 0.4, 0, 0, baseR * 3.35);
      frontGrad.addColorStop(0, `rgba(255, 255, 255, ${0.88 * a})`);
      frontGrad.addColorStop(0.24, `rgba(253, 224, 71, ${0.52 * a})`);
      frontGrad.addColorStop(0.54, `rgba(196, 181, 253, ${0.28 * a})`);
      frontGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = frontGrad;
      ctx.lineWidth = baseR * 0.22;
      ctx.beginPath();
      ctx.ellipse(0, baseR * 0.06, baseR * 2.15, baseR * 0.34, 0, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    };

    const drawAtmosphericEntry = (st: typeof animStateRef.current, dt: number) => {
      if (!st.descentActive) return;
      const duration = 3.15;
      st.descentTimer += dt;
      const p = clamp(st.descentTimer / duration, 0, 1);

      if (p >= 1) {
        st.descentActive = false;
        return;
      }

      // Meteors dive strongest during 0.0 -> 0.68, then soften as clouds take over
      const diveEnvelope =
        p < 0.18
          ? p / 0.18
          : p < 0.58
            ? 1
            : clamp(1 - (p - 0.58) / 0.34, 0, 1);

      // Curved Earth atmospheric limb rises up at the bottom during 0.0 -> 0.72, then blends into twilight horizon
      const earthRise = clamp(p / 0.62, 0, 1);
      const earthFadeOut = p > 0.66 ? clamp(1 - (p - 0.66) / 0.34, 0, 1) : 1;
      const earthAlpha = earthRise * earthFadeOut;

      ctx.save();
      if (earthAlpha > 0.01) {
        const arcR = Math.max(width, height) * 1.45;
        const arcCx = width * 0.5;
        const arcCy = height + arcR - lerp(height * 0.02, height * 0.28, 1 - Math.pow(1 - earthRise, 2.2));

        // Atmospheric blue/cyan scattering halo along Earth's curved rim
        ctx.globalCompositeOperation = 'screen';
        const limbHalo = ctx.createRadialGradient(arcCx, arcCy, arcR * 0.96, arcCx, arcCy, arcR * 1.075);
        limbHalo.addColorStop(0, `rgba(14, 165, 233, ${0.42 * earthAlpha})`);
        limbHalo.addColorStop(0.32, `rgba(125, 211, 252, ${0.55 * earthAlpha})`);
        limbHalo.addColorStop(0.55, `rgba(253, 186, 116, ${0.24 * earthAlpha})`);
        limbHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = limbHalo;
        ctx.beginPath();
        ctx.arc(arcCx, arcCy, arcR * 1.075, Math.PI * 1.15, Math.PI * 1.85);
        ctx.arc(arcCx, arcCy, arcR * 0.96, Math.PI * 1.85, Math.PI * 1.15, true);
        ctx.closePath();
        ctx.fill();

        // Subtle curved Earth silhouette edge beneath the atmosphere glow
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = `rgba(14, 24, 48, ${0.55 * earthAlpha})`;
        ctx.beginPath();
        ctx.arc(arcCx, arcCy, arcR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp bright blue atmospheric rim line
        ctx.strokeStyle = `rgba(186, 230, 253, ${0.62 * earthAlpha})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(arcCx, arcCy, arcR, Math.PI * 1.2, Math.PI * 1.8);
        ctx.stroke();
      }

      // Meteors changing course and plunging downward toward Earth's atmosphere
      if (diveEnvelope > 0.01) {
        ctx.globalCompositeOperation = 'lighter';
        const convergeX = width * 0.5;
        const convergeY = height * 1.28;

        for (const s of entryStreaks) {
          s.y += s.speed * dt * (0.72 + diveEnvelope * 0.78);
          if (s.y > 1.12) {
            s.y = -0.18 - Math.random() * 0.28;
            s.x = Math.random();
          }

          const sx = s.x * width;
          const sy = s.y * height;

          // Subtle angle curving slightly inward toward Earth's curved horizon
          const dx = (convergeX - sx) * 0.24;
          const dy = convergeY - sy;
          const norm = Math.hypot(dx, dy) || 1;
          const ux = dx / norm;
          const uy = dy / norm;

          const tailX = sx - ux * s.len * (0.65 + diveEnvelope * 0.6);
          const tailY = sy - uy * s.len * (0.65 + diveEnvelope * 0.6);

          // Shift glow warmer orange/gold as meteors descend lower into denser atmosphere
          const depthHeat = clamp(s.y * 1.15, 0, 1);
          const trailColor =
            depthHeat > 0.55
              ? `rgba(253, 186, 116, ${s.alpha * diveEnvelope * 0.78})`
              : `rgba(186, 230, 253, ${s.alpha * diveEnvelope * 0.72})`;

          const g = ctx.createLinearGradient(tailX, tailY, sx, sy);
          g.addColorStop(0, 'rgba(255,255,255,0)');
          g.addColorStop(0.58, trailColor);
          g.addColorStop(1, `rgba(255,255,255,${s.alpha * diveEnvelope * 0.95})`);

          ctx.strokeStyle = g;
          ctx.lineWidth = s.width * (0.9 + depthHeat * 0.5);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(sx, sy);
          ctx.stroke();

          // Glowing head of each plunging meteor
          ctx.fillStyle = depthHeat > 0.6 ? '#fef3c7' : '#ffffff';
          ctx.globalAlpha = s.alpha * diveEnvelope * 0.92;
          ctx.beginPath();
          ctx.arc(sx, sy, s.width * (1.05 + depthHeat * 0.55), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      ctx.restore();
    };

    const drawClouds = (st: typeof animStateRef.current, dt: number) => {
      const a = st.cloudsBlend;
      if (a <= 0.01) return;

      const layers: [number, number, number][] = [
        [232, 238, 248], // back layer soft moonlight white
        [245, 247, 252], // mid layer bright pearl white
        [255, 255, 255], // front layer crisp pure white
      ];

      const sortedLayers: (0 | 1 | 2)[] = [0, 1, 2];
      for (const layerIdx of sortedLayers) {
        const tint = layers[layerIdx];
        for (const c of clouds) {
          if (c.layer !== layerIdx) continue;
          c.x += c.speed * dt * (prefersReducedMotion ? 0.2 : 1);
          if (c.x - c.width * 0.7 > 1.25) {
            c.x = -c.width * 0.75;
          }

          const cw = c.width * width;
          const ch = cw * 0.34;
          const cx = c.x * width;
          const cy = c.y * height;

          for (const puff of c.puffs) {
            const px = cx + puff.ox * cw;
            const py = cy + puff.oy * ch;
            const pr = Math.max(puff.rx * cw, puff.ry * ch);

            ctx.save();
            ctx.translate(px, py);
            ctx.scale(1, (puff.ry * ch) / pr);

            const g = ctx.createRadialGradient(0, -pr * 0.24, pr * 0.04, 0, 0, pr);
            const puffAlpha = puff.alpha * a * (layerIdx === 2 ? 0.78 : layerIdx === 1 ? 0.62 : 0.46);
            g.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.92, puffAlpha * 1.18)})`);
            g.addColorStop(0.36, `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${puffAlpha})`);
            g.addColorStop(0.72, `rgba(${Math.max(150, tint[0] - 42)}, ${Math.max(158, tint[1] - 38)}, ${Math.max(182, tint[2] - 24)}, ${puffAlpha * 0.62})`);
            g.addColorStop(1, 'rgba(180, 194, 224, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, pr, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    };

    const drawAurora = (st: typeof animStateRef.current, dt: number) => {
      const a = st.auroraBlend;
      if (a <= 0.01) return;

      const t = st.time;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Flowing Northern Lights curtains (emerald, cyan, violet)
      const ribbons = [
        {
          yBase: 0.3,
          amp: 0.085,
          freq: 2.1,
          speed: 0.32,
          phase: 0.2,
          heightRatio: 0.34,
          bottom: [16, 245, 168] as [number, number, number], // emerald
          mid: [34, 211, 238] as [number, number, number], // cyan
          top: [139, 92, 246] as [number, number, number], // violet
          opacity: 0.42,
        },
        {
          yBase: 0.36,
          amp: 0.095,
          freq: 2.6,
          speed: 0.24,
          phase: 1.9,
          heightRatio: 0.38,
          bottom: [52, 211, 153] as [number, number, number],
          mid: [20, 184, 166] as [number, number, number],
          top: [192, 132, 252] as [number, number, number],
          opacity: 0.36,
        },
        {
          yBase: 0.24,
          amp: 0.07,
          freq: 1.85,
          speed: 0.4,
          phase: 3.8,
          heightRatio: 0.3,
          bottom: [34, 211, 238] as [number, number, number],
          mid: [99, 102, 241] as [number, number, number],
          top: [168, 85, 247] as [number, number, number],
          opacity: 0.32,
        },
      ];

      // Vertical curtain slices for authentic shimmering Northern Lights texture
      const step = Math.max(10, Math.floor(width / 92));
      for (const r of ribbons) {
        const curtainH = height * r.heightRatio;
        for (let x = 0; x <= width + step; x += step) {
          const nx = x / width;
          const wave1 = Math.sin(nx * Math.PI * r.freq + t * r.speed + r.phase);
          const wave2 = Math.cos(nx * Math.PI * (r.freq * 1.9) - t * r.speed * 0.72 + r.phase * 0.5);
          const yBottom = height * (r.yBase + (wave1 * 0.65 + wave2 * 0.35) * r.amp);

          const rayHeight = curtainH * (0.72 + 0.28 * Math.sin(nx * 14 + t * 0.9 + r.phase));
          const rayTop = yBottom - rayHeight;
          const shimmer = 0.55 + 0.45 * Math.sin(nx * 26 - t * 1.3 + r.phase * 1.7);
          const edgeFade = Math.sin(clamp(nx, 0, 1) * Math.PI);
          const alpha = r.opacity * a * shimmer * (0.35 + 0.65 * edgeFade);

          if (alpha <= 0.008) continue;

          const grad = ctx.createLinearGradient(0, yBottom, 0, rayTop);
          grad.addColorStop(0, `rgba(${r.bottom[0]}, ${r.bottom[1]}, ${r.bottom[2]}, 0)`);
          grad.addColorStop(0.14, `rgba(${r.bottom[0]}, ${r.bottom[1]}, ${r.bottom[2]}, ${alpha})`);
          grad.addColorStop(0.45, `rgba(${r.mid[0]}, ${r.mid[1]}, ${r.mid[2]}, ${alpha * 0.68})`);
          grad.addColorStop(0.78, `rgba(${r.top[0]}, ${r.top[1]}, ${r.top[2]}, ${alpha * 0.34})`);
          grad.addColorStop(1, `rgba(${r.top[0]}, ${r.top[1]}, ${r.top[2]}, 0)`);

          ctx.fillStyle = grad;
          ctx.fillRect(x, rayTop, step + 2, rayHeight + 18);
        }
      }

      // Soft horizon aurora reflection mist
      const reflection = ctx.createRadialGradient(
        width * 0.5,
        height * 0.98,
        width * 0.04,
        width * 0.5,
        height * 0.98,
        width * 0.68
      );
      reflection.addColorStop(0, `rgba(16, 185, 129, ${0.18 * a})`);
      reflection.addColorStop(0.48, `rgba(34, 211, 238, ${0.09 * a})`);
      reflection.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = reflection;
      ctx.fillRect(0, 0, width, height);

      // Gently rising aurora motes
      for (const m of auroraMotes) {
        m.y -= m.vy * dt;
        m.driftPhase += dt * 0.7;
        if (m.y < -0.05) {
          m.y = 1.05;
          m.x = Math.random();
        }
        const mx = (m.x + Math.sin(m.driftPhase) * 0.015) * width;
        const my = m.y * height;
        ctx.globalAlpha = m.alpha * a * (0.6 + 0.4 * Math.sin(m.driftPhase * 2));
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Subtle serene alpine horizon silhouette for depth and wonder
      ctx.save();
      ctx.fillStyle = lerpColor([4, 10, 22], [2, 6, 14], a);
      ctx.globalAlpha = a * 0.92;
      ctx.beginPath();
      ctx.moveTo(0, height);
      const ridgePoints = 28;
      for (let i = 0; i <= ridgePoints; i++) {
        const px = (i / ridgePoints) * width;
        const n = i / ridgePoints;
        const peaks =
          Math.sin(n * Math.PI * 3.1 + 0.4) * 28 +
          Math.sin(n * Math.PI * 7.8 + 1.2) * 14 +
          Math.cos(n * Math.PI * 15.2) * 5;
        const py = height * 0.945 - Math.abs(peaks) * 0.85 - (1 - Math.abs(n - 0.5) * 1.4) * 12;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const st = animStateRef.current;
      const curStage = stageRef.current;
      st.time += dt;

      if (curStage === 'intro') {
        st.introElapsed += dt;
        // Skip long delay if user prefers reduced motion
        if (prefersReducedMotion && !st.impactDone) {
          st.introElapsed = 2.6;
          st.impactDone = true;
          st.spaceBlend = 1;
          if (!st.readyFired) {
            st.readyFired = true;
            readyCbRef.current?.();
          }
        }
        if (st.impactDone) {
          st.spaceBlend = clamp(st.spaceBlend + dt * 1.25, 0, 1);
          // Let the full meteor shower play prominently for ~7.7s after impact (~9.3s total) before showing Stage 1 card
          if (!st.readyFired && st.introElapsed >= 9.3) {
            st.readyFired = true;
            readyCbRef.current?.();
          }
        }
        st.blackholeBlend = lerp(st.blackholeBlend, swallowRef.current ? 1 : 0, dt * (swallowRef.current ? 3.2 : 3));
        st.nebulaBlend = lerp(st.nebulaBlend, swallowRef.current ? 0.9 : 0.25, dt * 1.5);
        st.cloudsBlend = lerp(st.cloudsBlend, 0, dt * 2.2);
        st.auroraBlend = lerp(st.auroraBlend, 0, dt * 2.2);
      } else if (curStage === 'blackhole') {
        st.spaceBlend = lerp(st.spaceBlend, 1, dt * 2);
        st.blackholeBlend = lerp(st.blackholeBlend, 1, dt * 2.8);
        st.nebulaBlend = lerp(st.nebulaBlend, 1, dt * 1.8);
        st.cloudsBlend = lerp(st.cloudsBlend, 0, dt * 2.5);
        st.auroraBlend = lerp(st.auroraBlend, 0, dt * 2.5);
      } else if (curStage === 'clouds') {
        const meteorsDiving = st.descentActive && st.descentTimer < 1.35;
        st.spaceBlend = lerp(st.spaceBlend, meteorsDiving ? 0.95 : 0.3, dt * (meteorsDiving ? 2.2 : 1.0));
        st.blackholeBlend = lerp(st.blackholeBlend, 0, dt * 4.2);
        st.nebulaBlend = lerp(st.nebulaBlend, meteorsDiving ? 0.25 : 0, dt * 2.0);
        st.cloudsBlend = meteorsDiving
          ? lerp(st.cloudsBlend, 0, dt * 4.0)
          : lerp(st.cloudsBlend, 1, dt * 1.15);
        st.auroraBlend = lerp(st.auroraBlend, 0, dt * 1.8);
      } else if (curStage === 'aurora') {
        st.spaceBlend = lerp(st.spaceBlend, 1, dt * 1.4);
        st.blackholeBlend = lerp(st.blackholeBlend, 0, dt * 3);
        st.nebulaBlend = lerp(st.nebulaBlend, 0.2, dt * 1.5);
        st.cloudsBlend = lerp(st.cloudsBlend, 0, dt * 1.35);
        st.auroraBlend = lerp(st.auroraBlend, 1, dt * 1.15);
      }

      // Shockwave & flash decay
      if (st.flashAlpha > 0) {
        st.flashAlpha = Math.max(0, st.flashAlpha - dt * 1.65);
      }
      if (st.shockAlpha > 0) {
        st.shockRadius += dt * Math.max(width, height) * 0.72;
        st.shockAlpha = Math.max(0, st.shockAlpha - dt * 0.85);
      }
      if (st.shakeTime > 0) {
        st.shakeTime = Math.max(0, st.shakeTime - dt);
      }

      // Continuous sweeping meteor shower (extra rich during the opening 6–10s showcase before Stage 1 card appears)
      const allowShower = (curStage === 'intro' && st.impactDone) || curStage === 'blackhole' || curStage === 'aurora';
      if (allowShower) {
        st.meteorTimer -= dt;
        if (st.meteorTimer <= 0) {
          const isOpeningShowcase = curStage === 'intro' && !st.readyFired;
          spawnGentleMeteor(isOpeningShowcase && Math.random() < 0.22);
          if (isOpeningShowcase && Math.random() < 0.38) {
            spawnGentleMeteor(false);
          }
          st.meteorTimer =
            isOpeningShowcase
              ? 0.2 + Math.random() * 0.22
              : curStage === 'blackhole'
                ? 0.72 + Math.random() * 0.85
                : curStage === 'aurora'
                  ? 2.2 + Math.random() * 2.2
                  : 0.48 + Math.random() * 0.55;
        }
      }

      // Subtle camera shake on meteor impact
      ctx.save();
      if (st.shakeTime > 0 && !prefersReducedMotion) {
        const mag = (st.shakeTime / 0.55) * 10;
        const sx = (Math.random() - 0.5) * mag;
        const sy = (Math.random() - 0.5) * mag;
        ctx.translate(sx, sy);
      }

      drawSky(st);
      drawNebula(st.nebulaBlend * st.spaceBlend, st.time);
      drawStars(st, dt);
      drawAurora(st, dt);
      drawMeteorsAndSparks(dt, clamp(Math.max(st.spaceBlend, st.auroraBlend * 0.8), 0, 1));
      drawBlackHole(st, dt);
      drawAtmosphericEntry(st, dt);
      drawClouds(st, dt);

      if (curStage === 'intro') {
        drawOpeningStrike(st);
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 h-full w-full block pointer-events-none select-none"
    />
  );
}
