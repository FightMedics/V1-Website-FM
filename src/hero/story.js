// Story data and maths for the cage hero.
//
// Everything here is a faithful port of the constants and pure helpers the original
// FightMedics landing page used around its 3D scene (production bundle main-eL4Ut0t6.js).
// The values are not tuning suggestions: the scene in ./cage-scene.js reads them, and the
// page chrome (captions, rail, panels) is timed against the same numbers.
// No DOM access in this file.

/* ------------------------------------------------------------------ */
/* Small maths helpers                                                 */
/* ------------------------------------------------------------------ */

export const clamp01 = (value) => Math.min(Math.max(value, 0), 1);

/** Modulo that stays positive for negative input. */
export const wrap = (value, length) => ((value % length) + length) % length;

/** GLSL-style smoothstep: 0 below `from`, 1 above `to`, Hermite in between. */
export const smoothstep = (from, to, value) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Sample a keyframe table. Each row is [progress, ...values]; values between two rows are
 * blended with easeInOutCubic. Writes the values (without the progress column) into `out`.
 */
export function sampleKeyframes(frames, progress, out) {
  let i = 0;
  while (i < frames.length - 2 && frames[i + 1][0] <= progress) i++;
  const a = frames[i];
  const b = frames[i + 1];
  const t = easeInOutCubic(clamp01((progress - a[0]) / Math.max(b[0] - a[0], 1e-4)));
  for (let k = 1; k < a.length; k++) out[k - 1] = a[k] + (b[k] - a[k]) * t;
  return out;
}

/* ------------------------------------------------------------------ */
/* Timeline (story progress 0..1)                                      */
/* ------------------------------------------------------------------ */

export const TIMELINE = {
  KICK_CONTACT: 0.43, // fraction of the kick window at which the foot lands
  KO_HIT: 0.9, // seconds into the knocked-out clip where the fall starts
  KO_BLEND: 0.03,
  IDLE_HOLD: 0.05, // below this the fighters idle in real time
  KICK_FROM: 0.16,
  KICK_TO: 0.4,
  KO_TO: 0.58,
  RUN_FROM: 0.44,
  RUN_TO: 0.56,
  STOP_FROM: 0.56,
  STOP_TO: 0.63,
  RUN_LOOPS: 3,
  CPR_FROM: 0.63,
  CPR_TO: 0.96,
  LOOP_FROM: 0.94, // above this the idle clock runs in real time again
  RECOVER: 0.1, // the kicker blends back to idle over this much progress
  BLEND_IN: 0.14,
  IDLE_RATE: 1,
  IDLE_CYCLES: 6, // idle loops played across the scrubbed part of the story
  ASSESS_T: 1.1, // fixed pose time (seconds) inside both CPR clips
};
// The knockout starts at the moment of contact: 0.16 + 0.24 * 0.43 = 0.2632.
TIMELINE.KO_FROM = TIMELINE.KICK_FROM + (TIMELINE.KICK_TO - TIMELINE.KICK_FROM) * TIMELINE.KICK_CONTACT;

/** Cage gate: swings open for the doctor and shuts behind them. */
export const DOOR = {
  OPEN_FROM: 0.36,
  OPEN_TO: 0.44,
  SHUT_FROM: 0.6,
  SHUT_TO: 0.67,
  SWING_DEG: -100,
  WIDTH: 1.05,
};

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */

/** Vertical field of view on wide canvases; narrow canvases (<= 900 CSS px) use fov + 9. */
export const CAMERA = { fov: 45 };

/**
 * Camera keyframes: [progress, distance, elevation in degrees, target x offset, target height above the deck].
 * On narrow canvases the distance is multiplied by 1.18 and the x offset by 0.4.
 */
export const CAMERA_KEYFRAMES = [
  [0, 11.5, 29, -1.05, 1.1],
  [0.24, 9.6, 25, -0.2, 1.35],
  [0.31, 9, 23, 0.5, 1.4],
  [0.52, 6.4, 18, 1.15, 1.05],
  [0.7, 5.3, 15, 1.62, 0.85],
  [0.88, 6.8, 18, 1.25, 1],
  [1, 7.3, 19, 1.2, 1],
];

/** Drag-to-orbit limits (elevation in degrees, yaw and pitch offsets in radians). */
export const ORBIT_LIMITS = { MIN_ELEV: 6, MAX_ELEV: 62, YAW_LIMIT: Math.PI, PITCH_LIMIT: 0.55 };

/**
 * Idle auto-play: after IDLE_S seconds without scroll, pointer aim or drag the camera starts
 * orbiting the cage, ramping up over RAMP_S seconds to SPEED radians per second. Any
 * interaction eases it back to the nearest whole turn.
 */
export const IDLE_ORBIT = { IDLE_S: 12, RAMP_S: 2.5, SPEED: 0.22 };

/* ------------------------------------------------------------------ */
/* Page chrome timed against the story                                 */
/* ------------------------------------------------------------------ */

/** Height of the scroll section that drives the story, in vh. The pinned stage is 100svh. */
export const STORY_HEIGHT_VH = { desktop: 520, mobile: 420 };

/** Media queries the page evaluates once on mount. */
export const MEDIA = {
  reduced: '(prefers-reduced-motion: reduce)',
  coarse: '(max-width: 767px)', // "coarse" means the small-screen quality tier, not pointer type
  // A window too small for the pinned card to hold the story's closing words (a desktop zoomed to 400%, say):
  // narrow and under 448px tall, any width under 320px tall, or wide (where the type is largest) under 352px.
  // The same query is written out in HeroStage.astro, where the still layout is styled.
  cramped: '(max-height: 28em) and (max-width: 30em), (max-height: 20em), (max-height: 22em) and (min-width: 64em)',
};

/** Rail label thresholds: the label is the last entry whose threshold is <= progress. */
export const RAIL_SECTIONS = [
  [0, 'Sec 01 / Open'],
  [0.16, 'Sec 02 / Exchange'],
  [0.27, 'Sec 03 / Contact'],
  [0.44, 'Sec 04 / Response'],
  [0.63, 'Sec 05 / Treatment'],
  [0.94, 'Sec 06 / Standing by'],
];

/** Fixed code shown at the foot of the rail. */
export const RAIL_POSTCODE = 'NG8 6PE';

/** Story captions, with the progress window in which each one is visible. */
export const CAPTIONS = [
  { from: 0.1, to: 0.22, kicker: 'Fight night · Round one', line: 'Two athletes. One cage.', accent: 'Every eventuality planned for.' },
  { from: 0.3, to: 0.48, kicker: 'T+0 seconds', line: 'A heavy shot lands.', accent: 'This is the moment that matters.' },
  {
    from: 0.54,
    to: 0.76,
    kicker: 'T+4 seconds · Doctor cage-side',
    line: 'Assessed. Protected. Cared for,',
    accent: 'before the crowd draws breath.',
  },
];

/** Captions fade in and out over this much progress at each end of their window. */
export const CAPTION_FADE = 0.05;

/** Heads-up display lines shown at the right of the stage (>= 1200px wide). */
export const HUD_LINES = [
  { live: true, text: '● Live feed' },
  { text: 'Cam ', strong: '01', tail: ' · Cage side' },
  { text: 'Red corner ', strong: '/', tail: ' Blue corner' },
  { text: 'Medical ', strong: 'standing by' },
];

/** The two hero copy panels and where they sit on the story. */
export const PANELS = {
  open: {
    fadeOutFrom: 0.05,
    fadeOutOver: 0.08,
    eyebrow: 'Medical team ready',
    lines: [{ text: 'Safety' }, { text: 'Meets', accent: true }, { text: 'Valor' }],
    body: 'Doctor and paramedic led medical cover for combat sports events. No complex jargon. Fighter-centred care, ringside, from weigh-in to the final bell.',
    markers: [
      { k: 'Led by', v: 'Doctor & Paramedic' },
      { k: 'Aligned to', v: 'SafeMMA / England Boxing' },
      { k: 'Base', v: 'Nottingham, UK' },
      { k: 'Lines open', v: '0900–2200, 7 days' },
    ],
  },
  final: {
    fadeInFrom: 0.78,
    fadeInOver: 0.08,
    eyebrow: "In the fighter's corner",
    lines: [{ text: 'When it' }, { text: 'Matters', accent: true }, { text: 'Most' }],
    body: "Doctor and paramedic led medical cover for combat sports events, at the fighter's side from weigh-in to the final bell.",
  },
};

/** The "Scroll" hint is visible while progress is below this. */
export const SCROLL_HINT_UNTIL = 0.03;

/** Accessible label the original canvas carried. */
export const STAGE_LABEL = 'Two fighters in a three-dimensional octagon; a doctor treats the fallen fighter';
/** What the still frame shows: used wherever the story is not playing (no scripting, reduced motion, no WebGL). */
export const STILL_LABEL = 'Two fighters face each other in a three-dimensional octagon cage';

/** Intro / loader overlay timings (milliseconds). */
export const INTRO = {
  MIN_MS: 1600, // the full intro stays up at least this long
  MAX_MS: 6000, // hard timeout: the overlay goes away even if the scene never reports ready
  SKIP_AFTER_MS: 1200, // the Skip button appears after this
  REMOVE_AFTER_MS: 600, // the overlay is unmounted this long after it starts fading
};

/* ------------------------------------------------------------------ */
/* Pure helpers the page used                                          */
/* ------------------------------------------------------------------ */

/**
 * Story progress from scroll position, exactly as the original page computed it:
 * the scroll distance available inside the story section (its height minus one viewport)
 * mapped linearly to 0..1 and clamped. There is no easing here; the scene itself eases
 * towards the value it is given. The original used window.scrollY directly because the
 * story section starts at the top of the document.
 */
export function scrollProgress(scrollY, sectionHeight, viewportHeight) {
  const range = sectionHeight - viewportHeight;
  return range > 0 ? Math.min(Math.max(scrollY / range, 0), 1) : 0;
}

/** Inverse of scrollProgress: the scrollY at which the story sits at `progress`. */
export function scrollForProgress(progress, sectionHeight, viewportHeight) {
  return clamp01(progress) * Math.max(sectionHeight - viewportHeight, 0);
}

/** Opacity of a caption at a given progress (linear ramps of CAPTION_FADE at both ends). */
export function captionOpacity(progress, caption) {
  return progress > caption.from && progress < caption.to
    ? Math.min((progress - caption.from) / CAPTION_FADE, (caption.to - progress) / CAPTION_FADE, 1)
    : 0;
}

/** Rail label for a given progress. */
export function railLabel(progress) {
  return RAIL_SECTIONS.reduce((label, [from, text]) => (progress >= from ? text : label), RAIL_SECTIONS[0][1]);
}

/** Value the rail progress bar received through its --scroll custom property. */
export const railProgress = (progress) => `${(progress * 100).toFixed(1)}%`;

/** Opening panel: fully visible until 0.05, gone by 0.13. Its links are clickable while opacity > 0.5. */
export const openPanelOpacity = (progress) => 1 - clamp01((progress - PANELS.open.fadeOutFrom) / PANELS.open.fadeOutOver);

/** Closing panel: starts at 0.78, fully visible from 0.86. Its links are clickable while opacity > 0.5. */
export const finalPanelOpacity = (progress) => clamp01((progress - PANELS.final.fadeInFrom) / PANELS.final.fadeInOver);

export const scrollHintVisible = (progress) => progress < SCROLL_HINT_UNTIL;

/**
 * Pointer position to the scene's aim input: -1..1 on both axes, relative to the canvas box.
 * `rect` is anything with left, top, width and height (for example a DOMRect).
 */
export function pointerToAim(clientX, clientY, rect) {
  return [((clientX - rect.left) / rect.width) * 2 - 1, ((clientY - rect.top) / rect.height) * 2 - 1];
}
