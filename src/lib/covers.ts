/** Palettes and motifs for the generated cover art. Deterministic: the same seed always gives the same cover. */
export type Motif = 'octagon' | 'rings' | 'pulse' | 'cross' | 'steps' | 'dots' | 'ropes';

type Look = { colours: [string, string, string]; motif: Motif; dark?: boolean };

export const looks: Record<string, Look> = {
  // Research categories
  'head-injury': { colours: ['#e8192c', '#ff7700', '#ffd23f'], motif: 'rings' },
  emergencies: { colours: ['#b30a1c', '#ff1f35', '#ff9db0'], motif: 'pulse' },
  'injury-patterns': { colours: ['#ff7700', '#ffc233', '#ff1f35'], motif: 'octagon' },
  'weight-cutting': { colours: ['#1b0d02', '#ff7700', '#b30a1c'], motif: 'steps', dark: true },
  'pre-fight-medicals': { colours: ['#ff4d7d', '#e8192c', '#ffb347'], motif: 'cross' },
  'return-to-fight': { colours: ['#ff8a1f', '#e8192c', '#6b2d5c'], motif: 'steps' },
  governance: { colours: ['#2a1508', '#e8192c', '#ff7700'], motif: 'ropes', dark: true },
  'soft-tissue': { colours: ['#ff7a8f', '#ff7700', '#ffd9a8'], motif: 'dots' },
  infection: { colours: ['#6b2d5c', '#ff1f35', '#ffa21a'], motif: 'dots' },
  // Services
  cover: { colours: ['#e8192c', '#ff7700', '#ffd23f'], motif: 'octagon' },
  readiness: { colours: ['#b30a1c', '#ff1f35', '#ff9db0'], motif: 'pulse' },
  pathway: { colours: ['#ff8a1f', '#e8192c', '#6b2d5c'], motif: 'steps' },
  support: { colours: ['#2a1508', '#e8192c', '#ff7700'], motif: 'ropes', dark: true },
  // Everything else
  film: { colours: ['#1b0d02', '#b30a1c', '#ff7700'], motif: 'octagon', dark: true },
  course: { colours: ['#ff7700', '#ffd23f', '#e8192c'], motif: 'steps' },
  default: { colours: ['#e8192c', '#ff7700', '#ffd23f'], motif: 'octagon' },
};

/** Small, stable string hash (FNV-1a). */
export function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A run of repeatable pseudo-random numbers in [0, 1) for a seed. */
export function sequence(seed: string) {
  let state = hash(seed) || 1;
  return () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}
