import { NoelSong, ParsedRtttlNote, ParsedRtttlSong } from '../types/noel';

export const NOEL_SONGS: [NoelSong, NoelSong, NoelSong] = [
  {
    id: 1,
    title: 'Vive le Vent',
    subtitle: 'Jingle Bells',
    potMin: 0,
    potMax: 340,
    rtttl:
      'ViveLeVent:d=4,o=5,b=150:e,e,2e,e,e,2e,e,g,c.,8d,1e,f,f,f.,8f,f,e,e,8e,8e,e,d,d,e,2d,2g',
  },
  {
    id: 2,
    title: 'Douce Nuit',
    subtitle: 'Silent Night',
    potMin: 341,
    potMax: 681,
    rtttl:
      'DouceNuit:d=4,o=5,b=110:g.,8a,g,2e.,g.,8a,g,2e.,2d6,d6,2b.,2c6,c6,2g.,2a,a,c6.,8b,a,g.,8a,g,2e.',
  },
  {
    id: 3,
    title: 'We Wish You a Merry Christmas',
    subtitle: 'Chant traditionnel',
    potMin: 682,
    potMax: 1023,
    rtttl:
      'MerryXmas:d=4,o=5,b=140:c,f,8f,8g,8f,8e,d,d,d,g,8g,8a,8g,8f,e,c,c,a,8a,8a#,8a,8g,f,d,8c,8c,d,g,e,2f',
  },
];

export function getSongForPotValue(potValue: number): NoelSong {
  if (potValue < 341) return NOEL_SONGS[0];
  if (potValue < 682) return NOEL_SONGS[1];
  return NOEL_SONGS[2];
}

const NOTE_SEMITONES: Record<string, number> = {
  c: 0,
  'c#': 1,
  d: 2,
  'd#': 3,
  e: 4,
  f: 5,
  'f#': 6,
  g: 7,
  'g#': 8,
  a: 9,
  'a#': 10,
  b: 11,
};

function midiToFreq(midi: number): number {
  return Math.round(440 * Math.pow(2, (midi - 69) / 12));
}

export function parseRtttl(rtttl: string): ParsedRtttlSong {
  const parts = rtttl.split(':');
  const name = (parts[0] || 'Noel').trim();
  const defaultsStr = parts[1] || '';
  const bodyStr = parts[2] || '';

  let defaultDuration = 4;
  let defaultOctave = 5;
  let bpm = 120;

  for (const token of defaultsStr.split(',')) {
    const [rawKey, rawVal] = token.trim().split('=');
    const val = parseInt(rawVal, 10);
    if (Number.isNaN(val)) continue;
    if (rawKey === 'd') defaultDuration = val;
    if (rawKey === 'o') defaultOctave = val;
    if (rawKey === 'b') bpm = val;
  }

  const wholeNoteMs = (60_000 * 4) / Math.max(30, bpm);
  const notes: ParsedRtttlNote[] = [];

  for (const rawToken of bodyStr.split(',')) {
    const token = rawToken.trim().toLowerCase();
    if (!token) continue;

    const match = token.match(/^(\d{1,2})?([a-gp])(#?)(\.?)(\d?)(\.?)$/);
    if (!match) continue;

    const durVal = match[1] ? parseInt(match[1], 10) : defaultDuration;
    const letter = match[2];
    const sharp = match[3] === '#';
    const isDotted = match[4] === '.' || match[6] === '.';
    const octave = match[5] ? parseInt(match[5], 10) : defaultOctave;

    let durationMs = Math.round(wholeNoteMs / Math.max(1, durVal));
    if (isDotted) {
      durationMs = Math.round(durationMs * 1.5);
    }

    if (letter === 'p') {
      notes.push({ label: 'Pause', freqHz: 0, durationMs });
      continue;
    }

    const noteKey = sharp ? `${letter}#` : letter;
    const semitone = NOTE_SEMITONES[noteKey];
    if (semitone === undefined) continue;

    const midi = (octave + 1) * 12 + semitone;
    const freqHz = midiToFreq(midi);
    const label = `${noteKey.toUpperCase()}${octave}`;
    notes.push({ label, freqHz, durationMs });
  }

  const totalDurationMs = notes.reduce((acc, n) => acc + n.durationMs, 0);

  return {
    name,
    defaultDuration,
    defaultOctave,
    bpm,
    notes,
    totalDurationMs,
  };
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // Ignore resume errors when triggered outside gesture
    });
  }
  return sharedAudioCtx;
}

export function playBuzzerNote(freqHz: number, durationMs: number, volume = 0.14): void {
  if (freqHz <= 0 || volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const sec = Math.max(0.04, (durationMs * 0.88) / 1000);

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  // Piezo buzzer timbre (filtered square wave)
  osc.type = 'square';
  osc.frequency.setValueAtTime(freqHz, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(3600, freqHz * 3.5), now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.012);
  gain.gain.setValueAtTime(volume * 0.85, now + Math.max(0.02, sec - 0.025));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + sec);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + sec + 0.01);
}
