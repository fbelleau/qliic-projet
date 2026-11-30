export type LedShiftMode = 'single' | 'trail';
export type NoelOledAddress = '0x3C' | '0x3D';

export interface NoelConfig {
  potPin: number;
  ledPin: number;
  ledCount: number;
  buttonPin: number;
  buzzerPin: number;
  oledAddress: NoelOledAddress;
  shiftIntervalMs: number;
  ledMode: LedShiftMode;
}

export interface NoelSong {
  id: 1 | 2 | 3;
  title: string;
  subtitle: string;
  potMin: number;
  potMax: number;
  rtttl: string;
}

export interface ParsedRtttlNote {
  label: string;
  freqHz: number; // 0 for pause
  durationMs: number;
}

export interface ParsedRtttlSong {
  name: string;
  defaultDuration: number;
  defaultOctave: number;
  bpm: number;
  notes: ParsedRtttlNote[];
  totalDurationMs: number;
}

export type NoelBlockId =
  | 'led_when_started'
  | 'led_attach'
  | 'led_clear'
  | 'led_set_random'
  | 'led_forever'
  | 'led_wait'
  | 'led_rotate'
  | 'melody_when_started'
  | 'buzzer_attach'
  | 'oled_init'
  | 'melody_forever'
  | 'pot_read'
  | 'select_song_1'
  | 'select_song_2'
  | 'select_song_3'
  | 'btn_read'
  | 'oled_update'
  | 'button_check'
  | 'play_rtttl'
  | 'button_release_wait'
  | 'melody_poll_wait';

export type NoelModuleKey = 'all' | 'main' | 'neopixel' | 'tone' | 'ringtone' | 'oled';

export interface NoelBlockLineMapping {
  blockId: NoelBlockId;
  label: string;
  category:
    | 'Contrôle'
    | 'NeoPixel (RGB)'
    | 'Son / RTTTL'
    | 'Écran OLED'
    | 'Variables'
    | 'Broches / Entrées';
  summary: string;
  startLine: number;
  endLine: number;
}

export interface GeneratedNoelUbp {
  fullSource: string;
  sections: Record<
    Exclude<NoelModuleKey, 'all'>,
    { title: string; startLine: number; endLine: number; content: string }
  >;
  blockMappings: Record<NoelBlockId, NoelBlockLineMapping>;
  totalLines: number;
  fileName: string;
}
