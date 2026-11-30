import {
  GeneratedNoelUbp,
  NoelBlockId,
  NoelBlockLineMapping,
  NoelConfig,
} from '../types/noel';
import { NOEL_SONGS } from './rtttl';

export const DEFAULT_NOEL_CONFIG: NoelConfig = {
  potPin: 34,
  ledPin: 12,
  ledCount: 7,
  buttonPin: 13,
  buzzerPin: 4,
  oledAddress: '0x3C',
  shiftIntervalMs: 1000,
  ledMode: 'single',
};

const NEOPIXEL_MODULE = `module NeoPixel Output
author MicroBlocks
version 1 11
tags led rgb neopixel ws2812
description 'Controle des anneaux et rubans LED RGB NeoPixel (WS2812B).'
variables _np_pixels

  spec ' ' 'neoPixelAttach' 'attacher _ NeoPixels sur la broche _' 'num num' 7 12
  spec ' ' 'clearNeoPixels' 'effacer NeoPixels'
  spec ' ' 'setNeoPixelColor' 'mettre NeoPixel _ couleur _' 'num color' 1 16711680
  spec ' ' 'rotateNeoPixelsBy' 'décaler les NeoPixels de _' 'num' 1
  spec 'r' 'randomColor' 'couleur aléatoire'

to neoPixelAttach count pin {
  if (or (pin == '') (pin < 0)) { return 0 }
  _np_pixels = (newList count 0)
  callCustomCommand '[misc:neoPixelSetPin]' ('[data:makeList]' pin false)
  callCustomCommand '[misc:neoPixelSend]' ('[data:makeList]' _np_pixels)
}

to clearNeoPixels {
  if (not (isType _np_pixels 'list')) { return 0 }
  atPut 'all' _np_pixels 0
  callCustomCommand '[misc:neoPixelSend]' ('[data:makeList]' _np_pixels)
}

to setNeoPixelColor i color {
  if (not (isType _np_pixels 'list')) { return 0 }
  if (and (1 <= i) (i <= (size _np_pixels))) {
    atPut i _np_pixels color
    callCustomCommand '[misc:neoPixelSend]' ('[data:makeList]' _np_pixels)
  }
}

to rotateNeoPixelsBy n {
  if (not (isType _np_pixels 'list')) { return 0 }
  local 'length' (size _np_pixels)
  if (length < 2) { return 0 }
  local 'shift' (n % length)
  if (shift < 0) { shift = (shift + length) }
  local 'copy' (newList length 0)
  for i length {
    local 'dest' (((i - 1 + shift) % length) + 1)
    atPut dest copy (at i _np_pixels)
  }
  _np_pixels = copy
  callCustomCommand '[misc:neoPixelSend]' ('[data:makeList]' _np_pixels)
}

to randomColor {
  local 'r' (random 30 255)
  local 'g' (random 30 255)
  local 'b' (random 30 255)
  return (((r << 16) | (g << 8)) | b)
}`;

const TONE_MODULE = `module Tone Output
author MicroBlocks
version 1 9
tags tone sound music buzzer
description 'Pilote un buzzer piezo sur une broche numerique avec frequence et duree.'
variables _tonePin _toneInitalized

  spec ' ' 'attach buzzer to pin' 'attacher le buzzer sur la broche _' 'num' 4
  spec ' ' 'play tone' 'jouer frequence _ Hz pendant _ ms' 'num num' 440 250
  spec ' ' 'stop tone' 'arreter le son'

to 'attach buzzer to pin' pinNumber {
  _tonePin = pinNumber
  _toneInitalized = (booleanConstant true)
}

to 'play tone' freq ms {
  if (not _toneInitalized) { _tonePin = 4 }
  if (freq > 0) {
    callCustomCommand '[io:playTone]' ('[data:makeList]' _tonePin freq)
  } else {
    callCustomCommand '[io:playTone]' ('[data:makeList]' _tonePin 0)
  }
  waitMillis ms
  callCustomCommand '[io:playTone]' ('[data:makeList]' _tonePin 0)
}

to 'stop tone' {
  callCustomCommand '[io:playTone]' ('[data:makeList]' _tonePin 0)
}`;

const RINGTONE_MODULE = `module Ringtone Output
author MicroBlocks
version 1 4
depends Tone
tags rtttl melody christmas buzzer
description 'Parse et joue des melodies au format RTTTL (Nokia Ringtone Text Transfer Language).'

  spec ' ' 'play ringtone' 'jouer melodie RTTTL _' 'str' 'ViveLeVent:d=4,o=5,b=150:e,e,2e'
  spec 'r' '_rtttl_freq' '_rtttl frequence note _ diese _ octave _' 'str bool num' 'c' false 5
  spec 'r' '_rtttl_parse_num' '_rtttl lire entier _' 'str' '120'

to 'play ringtone' rtttl {
  local 'sections' ('[data:split]' rtttl ':')
  if ((size sections) < 3) { return 0 }
  local 'defaults' ('[data:split]' (at 2 sections) ',')
  local 'defDur' 4
  local 'defOct' 5
  local 'bpm' 120
  for item defaults {
    local 'kv' ('[data:split]' item '=')
    if ((size kv) == 2) {
      if ((at 1 kv) == 'd') { defDur = ('_rtttl_parse_num' (at 2 kv)) }
      if ((at 1 kv) == 'o') { defOct = ('_rtttl_parse_num' (at 2 kv)) }
      if ((at 1 kv) == 'b') { bpm = ('_rtttl_parse_num' (at 2 kv)) }
    }
  }
  local 'wholeMs' ((240000) / bpm)
  local 'tokens' ('[data:split]' (at 3 sections) ',')
  for tok tokens {
    local 'len' (size tok)
    if (len > 0) {
      local 'idx' 1
      local 'dur' 0
      repeatUntil (or (idx > len) (not (and ((at idx tok) >= '0') ((at idx tok) <= '9')))) {
        dur = ((dur * 10) + ((unicodeAt idx tok) - 48))
        idx += 1
      }
      if (dur == 0) { dur = defDur }
      local 'noteCh' (at idx tok)
      idx += 1
      local 'sharp' (booleanConstant false)
      if (and (idx <= len) ((at idx tok) == '#')) {
        sharp = (booleanConstant true)
        idx += 1
      }
      local 'dotted' (booleanConstant false)
      if (and (idx <= len) ((at idx tok) == '.')) {
        dotted = (booleanConstant true)
        idx += 1
      }
      local 'oct' defOct
      if (and (idx <= len) (and ((at idx tok) >= '0') ((at idx tok) <= '9'))) {
        oct = ((unicodeAt idx tok) - 48)
        idx += 1
      }
      if (and (idx <= len) ((at idx tok) == '.')) {
        dotted = (booleanConstant true)
      }
      local 'ms' (wholeMs / dur)
      if dotted { ms = ((ms * 3) / 2) }
      local 'freq' ('_rtttl_freq' noteCh sharp oct)
      'play tone' freq ((ms * 9) / 10)
      waitMillis (ms / 10)
    }
  }
  'stop tone'
}

to '_rtttl_freq' noteCh sharp oct {
  if (noteCh == 'p') { return 0 }
  local 'base' ('[data:makeList]' 262 277 294 311 330 349 370 392 415 440 466 494)
  local 'idx' 1
  if (noteCh == 'c') { idx = 1 }
  if (noteCh == 'd') { idx = 3 }
  if (noteCh == 'e') { idx = 5 }
  if (noteCh == 'f') { idx = 6 }
  if (noteCh == 'g') { idx = 8 }
  if (noteCh == 'a') { idx = 10 }
  if (noteCh == 'b') { idx = 12 }
  if sharp { idx += 1 }
  local 'hz' (at idx base)
  if (oct == 5) { hz = (hz * 2) }
  if (oct == 6) { hz = (hz * 4) }
  if (oct == 7) { hz = (hz * 8) }
  return hz
}

to '_rtttl_parse_num' s {
  local 'acc' 0
  for i (size s) {
    local 'ch' (unicodeAt i s)
    if (and (ch >= 48) (ch <= 57)) {
      acc = ((acc * 10) + (ch - 48))
    }
  }
  return acc
}`;

const OLED_MODULE = `module 'OLED Graphics' Output
author 'MicroBlocks'
version 1 0
description 'Pilote I2C OLED monochrome SSD1306 (128x64) pour afficher l''etat du bouton et du potentiometre.'
variables _oled_addr _oled_w _oled_h _oled_pages _oled_buf

  spec ' ' 'OLEDInit_I2C' 'initialiser OLED I2C adr _ largeur _ hauteur _' 'num num num' 60 128 64
  spec ' ' 'OLEDClear' 'effacer ecran OLED'
  spec ' ' 'OLEDwrite' 'OLED ecrire _ a x _ y _ inverse _' 'str num num bool' 'b: 0' 0 8 false
  spec ' ' 'OLEDShowGDBuffer' 'afficher tampon OLED'
  spec ' ' '_oled_cmd' '_oled envoyer commande _' 'num' 174

to _oled_cmd cmd {
  '[sensors:i2cWrite]' _oled_addr ('[data:makeList]' 0 cmd)
}

to OLEDInit_I2C addr width height {
  _oled_addr = addr
  _oled_w = width
  _oled_h = height
  _oled_pages = (height / 8)
  _oled_buf = (newByteArray (width * _oled_pages))
  _oled_cmd 174
  _oled_cmd 213
  _oled_cmd 128
  _oled_cmd 168
  _oled_cmd (height - 1)
  _oled_cmd 211
  _oled_cmd 0
  _oled_cmd 64
  _oled_cmd 141
  _oled_cmd 20
  _oled_cmd 32
  _oled_cmd 0
  _oled_cmd 161
  _oled_cmd 200
  _oled_cmd 218
  _oled_cmd 18
  _oled_cmd 129
  _oled_cmd 207
  _oled_cmd 217
  _oled_cmd 241
  _oled_cmd 219
  _oled_cmd 64
  _oled_cmd 164
  _oled_cmd 166
  _oled_cmd 175
  OLEDClear
  OLEDShowGDBuffer
}

to OLEDClear {
  atPut 'all' _oled_buf 0
}

to OLEDwrite texte x y inverse {
  local 'page' (y / 8)
  if (or (page < 0) (page >= _oled_pages)) { return }
  local 'col' x
  for i (size texte) {
    local 'ch' (at i texte)
    local 'glyph' ('[misc:shapeforChar]' ch)
    for c 5 {
      if (and (col >= 0) (col < _oled_w)) {
        local 'bits' ((glyph >> ((c - 1) * 5)) & 31)
        if inverse { bits = (bits ^ 255) }
        atPut ((page * _oled_w) + col + 1) _oled_buf bits
      }
      col += 1
    }
    col += 1
  }
}

to OLEDShowGDBuffer {
  _oled_cmd 33
  _oled_cmd 0
  _oled_cmd (_oled_w - 1)
  _oled_cmd 34
  _oled_cmd 0
  _oled_cmd (_oled_pages - 1)
  local 'chunk' (newByteArray 17)
  atPut 1 chunk 64
  local 'idx' 1
  local 'total' (size _oled_buf)
  repeatUntil (idx > total) {
    for k 16 {
      if ((idx + k - 1) <= total) {
        atPut (k + 1) chunk (at (idx + k - 1) _oled_buf)
      }
    }
    '[sensors:i2cWrite]' _oled_addr chunk
    idx += 16
  }
}`;

export function generateNoelUbpProgram(
  config: NoelConfig,
  lang: 'fr' | 'en' = 'fr'
): GeneratedNoelUbp {
  const isEn = lang === 'en';
  const tr = (fr: string, en: string) => (isEn ? en : fr);
  const potPin = Math.max(0, Math.round(config.potPin));
  const ledPin = Math.max(0, Math.round(config.ledPin));
  const ledCount = Math.max(1, Math.min(24, Math.round(config.ledCount)));
  const buttonPin = Math.max(0, Math.round(config.buttonPin));
  const buzzerPin = Math.max(0, Math.round(config.buzzerPin));
  const oledAddrDec = config.oledAddress === '0x3D' ? 61 : 60;
  const shiftMs = Math.max(150, Math.round(config.shiftIntervalMs));

  const mainLines: string[] = [];
  const blockRanges: Partial<Record<NoelBlockId, { start: number; end: number }>> = {};

  const push = (line: string): number => {
    mainLines.push(line);
    return mainLines.length;
  };

  push('module main');
  push('author MicroBlocks');
  push('version 1 1');
  push(
    `description 'Projet noel : 2 taches paralleles (RGB ${ledCount} LED pin ${ledPin} couleur aleatoire a chaque iteration, 3 chants RTTTL buzzer pin ${buzzerPin}, pot pin ${potPin}, bouton pin ${buttonPin}) + OLED I2C ${config.oledAddress} (b: 0/1 et p: 1/2/3).'`
  );
  push('variables pot choix btn melodie');
  push('');

  // Task 1: RGB 7 LED on Pin 12 (random color on every iteration)
  push('script 40 40 {');
  const lStart = push('whenStarted');
  blockRanges.led_when_started = { start: lStart, end: lStart };

  push(
    `comment 'Tache 1 : LED RGB couleur aleatoire a chaque iteration (${shiftMs} ms) sur broche ${ledPin}'`
  );

  const lAttach = push(`neoPixelAttach ${ledCount} ${ledPin}`);
  blockRanges.led_attach = { start: lAttach, end: lAttach };

  if (config.ledMode === 'single') {
    const lForever = push('forever {');
    const lLoopStart = push(`  for i ${ledCount} {`);
    const lClear = push('    clearNeoPixels');
    blockRanges.led_clear = { start: lClear, end: lClear };

    const lRand = push('    setNeoPixelColor i (randomColor)');
    blockRanges.led_set_random = { start: lRand, end: lRand };

    const lWait = push(`    waitMillis ${shiftMs}`);
    blockRanges.led_wait = { start: lWait, end: lWait };

    const lLoopEnd = push('  }');
    blockRanges.led_rotate = { start: lLoopStart, end: lLoopEnd };

    const lForeverEnd = push('}');
    blockRanges.led_forever = { start: lForever, end: lForeverEnd };
  } else {
    const lClear = push('clearNeoPixels');
    blockRanges.led_clear = { start: lClear, end: lClear };

    const lForever = push('forever {');
    const lRot = push('  rotateNeoPixelsBy 1');
    blockRanges.led_rotate = { start: lRot, end: lRot };

    const lRand = push('  setNeoPixelColor 1 (randomColor)');
    blockRanges.led_set_random = { start: lRand, end: lRand };

    const lWait = push(`  waitMillis ${shiftMs}`);
    blockRanges.led_wait = { start: lWait, end: lWait };

    const lForeverEnd = push('}');
    blockRanges.led_forever = { start: lForever, end: lForeverEnd };
  }
  push('}');
  push('');

  // Task 2: Potentiometer Pin 34 + OLED I2C + Button Pin 13 + Buzzer Pin 4 RTTTL
  push('script 40 310 {');
  const mStart = push('whenStarted');
  blockRanges.melody_when_started = { start: mStart, end: mStart };

  push(
    `comment 'Tache 2 : Pot pin ${potPin} (p: 1/2/3), Bouton pin ${buttonPin} (b: 0/1), OLED ${config.oledAddress} et RTTTL buzzer pin ${buzzerPin}'`
  );

  const bAttach = push(`'attach buzzer to pin' ${buzzerPin}`);
  blockRanges.buzzer_attach = { start: bAttach, end: bAttach };

  const oInit = push(`OLEDInit_I2C ${oledAddrDec} 128 64`);
  blockRanges.oled_init = { start: oInit, end: oInit };

  const mForever = push('forever {');

  const pRead = push(`  pot = (analogReadOp ${potPin})`);
  blockRanges.pot_read = { start: pRead, end: pRead };

  const s1Start = push('  if (pot < 341) {');
  push('    choix = 1');
  const s1End = push(`    melodie = '${NOEL_SONGS[0].rtttl}'`);
  blockRanges.select_song_1 = { start: s1Start, end: s1End };

  push('  } else {');
  const s2Start = push('    if (pot < 682) {');
  push('      choix = 2');
  const s2End = push(`      melodie = '${NOEL_SONGS[1].rtttl}'`);
  blockRanges.select_song_2 = { start: s2Start, end: s2End };

  const s3Start = push('    } else {');
  push('      choix = 3');
  const s3End = push(`      melodie = '${NOEL_SONGS[2].rtttl}'`);
  blockRanges.select_song_3 = { start: s3Start, end: s3End };
  push('    }');
  push('  }');

  const btnReadStart = push(`  if (digitalReadOp ${buttonPin}) {`);
  push('    btn = 1');
  push('  } else {');
  push('    btn = 0');
  const btnReadEnd = push('  }');
  blockRanges.btn_read = { start: btnReadStart, end: btnReadEnd };

  const oledStart = push('  OLEDClear');
  push("  OLEDwrite ('[data:join]' 'b: ' btn) 0 8 false");
  push("  OLEDwrite ('[data:join]' 'p: ' choix) 0 32 false");
  const oledEnd = push('  OLEDShowGDBuffer');
  blockRanges.oled_update = { start: oledStart, end: oledEnd };

  const btnStart = push('  if (btn == 1) {');
  const playLine = push("    'play ringtone' melodie");
  blockRanges.play_rtttl = { start: playLine, end: playLine };

  const relStart = push(`    repeatUntil (not (digitalReadOp ${buttonPin})) {`);
  push('      waitMillis 20');
  const relEnd = push('    }');
  blockRanges.button_release_wait = { start: relStart, end: relEnd };

  const btnEnd = push('  }');
  blockRanges.button_check = { start: btnStart, end: btnEnd };

  const mPoll = push('  waitMillis 50');
  blockRanges.melody_poll_wait = { start: mPoll, end: mPoll };

  const mForeverEnd = push('}');
  blockRanges.melody_forever = { start: mForever, end: mForeverEnd };
  push('}');

  const mainSource = mainLines.join('\n');
  const fullParts = [mainSource, NEOPIXEL_MODULE, TONE_MODULE, RINGTONE_MODULE, OLED_MODULE];
  const fullSource = fullParts.join('\n\n\n');

  const mainLineCount = mainSource.split('\n').length;
  const neoStart = mainLineCount + 3;
  const neoCount = NEOPIXEL_MODULE.split('\n').length;
  const toneStart = neoStart + neoCount + 2;
  const toneCount = TONE_MODULE.split('\n').length;
  const ringtoneStart = toneStart + toneCount + 2;
  const ringtoneCount = RINGTONE_MODULE.split('\n').length;
  const oledModStart = ringtoneStart + ringtoneCount + 2;
  const oledModCount = OLED_MODULE.split('\n').length;

  const r = (id: NoelBlockId) => blockRanges[id] ?? { start: 1, end: 1 };

  const catControl = tr('Contrôle', 'Control');
  const catNeo = 'NeoPixel (RGB)';
  const catSound = tr('Son / RTTTL', 'Sound / RTTTL');
  const catOled = tr('Écran OLED', 'OLED Display');
  const catVars = 'Variables';
  const catPins = tr('Broches / Entrées', 'Pins / Inputs');

  const blockMappings: Record<NoelBlockId, NoelBlockLineMapping> = {
    led_when_started: {
      blockId: 'led_when_started',
      label: tr('Tâche 1 : au démarrage', 'Task 1: when started'),
      category: catControl,
      summary: tr(
        'Démarre la tâche parallèle dédiée au ruban/anneau RGB.',
        'Starts the parallel task dedicated to the RGB ring/strip.'
      ),
      startLine: r('led_when_started').start,
      endLine: r('led_when_started').end,
    },
    led_attach: {
      blockId: 'led_attach',
      label: tr(
        `attacher ${ledCount} NeoPixels broche ${ledPin}`,
        `attach ${ledCount} NeoPixels to pin ${ledPin}`
      ),
      category: catNeo,
      summary: tr(
        `Configure ${ledCount} LED RGB WS2812B sur la broche ${ledPin}.`,
        `Configures ${ledCount} WS2812B RGB LEDs on pin ${ledPin}.`
      ),
      startLine: r('led_attach').start,
      endLine: r('led_attach').end,
    },
    led_clear: {
      blockId: 'led_clear',
      label: tr('effacer NeoPixels', 'clear NeoPixels'),
      category: catNeo,
      summary:
        config.ledMode === 'single'
          ? tr(
              'Éteint la LED précédente avant d’allumer la LED suivante avec une nouvelle couleur aléatoire.',
              'Turns off the previous LED before lighting the next LED with a new random color.'
            )
          : tr(
              'Éteint toutes les LED RGB avant de démarrer la traînée.',
              'Turns off all RGB LEDs before starting the trail.'
            ),
      startLine: r('led_clear').start,
      endLine: r('led_clear').end,
    },
    led_set_random: {
      blockId: 'led_set_random',
      label:
        config.ledMode === 'single'
          ? tr('mettre NeoPixel i couleur aléatoire', 'set NeoPixel i random color')
          : tr('mettre NeoPixel 1 couleur aléatoire', 'set NeoPixel 1 random color'),
      category: catNeo,
      summary:
        config.ledMode === 'single'
          ? tr(
              'Attribue une nouvelle couleur RGB aléatoire à la LED i à chaque itération.',
              'Assigns a new random RGB color to LED i on every iteration.'
            )
          : tr(
              'Injecte une nouvelle couleur RGB aléatoire sur la LED 1 à chaque itération.',
              'Injects a new random RGB color onto LED 1 on every iteration.'
            ),
      startLine: r('led_set_random').start,
      endLine: r('led_set_random').end,
    },
    led_forever: {
      blockId: 'led_forever',
      label: tr('répéter indéfiniment (RGB)', 'forever (RGB)'),
      category: catControl,
      summary: tr(
        'Boucle infinie qui anime l’anneau RGB sans bloquer la musique ni l’OLED.',
        'Infinite loop driving the RGB ring without blocking the melody or OLED.'
      ),
      startLine: r('led_forever').start,
      endLine: r('led_forever').end,
    },
    led_wait: {
      blockId: 'led_wait',
      label: tr(`attendre ${shiftMs} millisecondes`, `wait ${shiftMs} millisecs`),
      category: catControl,
      summary: tr(
        `Cadence chaque itération LED toutes les ${(shiftMs / 1000).toFixed(1)} s.`,
        `Paces each LED iteration every ${(shiftMs / 1000).toFixed(1)} s.`
      ),
      startLine: r('led_wait').start,
      endLine: r('led_wait').end,
    },
    led_rotate: {
      blockId: 'led_rotate',
      label:
        config.ledMode === 'single'
          ? tr(`pour i de 1 à ${ledCount}`, `for i in ${ledCount}`)
          : tr('décaler les NeoPixels de 1', 'rotate NeoPixels by 1'),
      category: config.ledMode === 'single' ? catControl : catNeo,
      summary:
        config.ledMode === 'single'
          ? tr(
              `Parcourt chaque LED (1 à ${ledCount}) et change sa couleur aléatoirement à chaque itération.`,
              `Steps through each LED (1 to ${ledCount}) with a new random color on every iteration.`
            )
          : tr(
              `Décale circulairement les couleurs sur les ${ledCount} LED RGB.`,
              `Circularly shifts colors across all ${ledCount} RGB LEDs.`
            ),
      startLine: r('led_rotate').start,
      endLine: r('led_rotate').end,
    },
    melody_when_started: {
      blockId: 'melody_when_started',
      label: tr('Tâche 2 : au démarrage', 'Task 2: when started'),
      category: catControl,
      summary: tr(
        'Démarre la tâche parallèle OLED, potentiomètre, bouton et buzzer RTTTL.',
        'Starts the parallel OLED, potentiometer, button, and RTTTL buzzer task.'
      ),
      startLine: r('melody_when_started').start,
      endLine: r('melody_when_started').end,
    },
    buzzer_attach: {
      blockId: 'buzzer_attach',
      label: tr(`attacher buzzer broche ${buzzerPin}`, `attach buzzer to pin ${buzzerPin}`),
      category: catSound,
      summary: tr(
        `Associe le buzzer piézoélectrique à la broche ${buzzerPin}.`,
        `Binds the piezo buzzer to pin ${buzzerPin}.`
      ),
      startLine: r('buzzer_attach').start,
      endLine: r('buzzer_attach').end,
    },
    oled_init: {
      blockId: 'oled_init',
      label: tr(
        `initialiser OLED I2C ${config.oledAddress} (128×64)`,
        `init I2C OLED ${config.oledAddress} (128×64)`
      ),
      category: catOled,
      summary: tr(
        `Initialise l’écran OLED SSD1306 à l’adresse I2C ${config.oledAddress} (${oledAddrDec}).`,
        `Initializes the SSD1306 OLED display at I2C address ${config.oledAddress} (${oledAddrDec}).`
      ),
      startLine: r('oled_init').start,
      endLine: r('oled_init').end,
    },
    melody_forever: {
      blockId: 'melody_forever',
      label: tr('répéter indéfiniment (OLED & RTTTL)', 'forever (OLED & RTTTL)'),
      category: catControl,
      summary: tr(
        'Lit le potentiomètre et le bouton, met à jour l’OLED et lance la mélodie.',
        'Reads the potentiometer and button, refreshes the OLED, and plays the melody.'
      ),
      startLine: r('melody_forever').start,
      endLine: r('melody_forever').end,
    },
    pot_read: {
      blockId: 'pot_read',
      label: tr(`pot ← lire analogique broche ${potPin}`, `pot ← read analog pin ${potPin}`),
      category: catPins,
      summary: tr(
        `Lit la tension du potentiomètre (0 à 1023) sur la broche ${potPin}.`,
        `Reads the potentiometer value (0 to 1023) on pin ${potPin}.`
      ),
      startLine: r('pot_read').start,
      endLine: r('pot_read').end,
    },
    select_song_1: {
      blockId: 'select_song_1',
      label: tr('si pot < 341 → p = 1 (Vive le Vent)', 'if pot < 341 → p = 1 (Jingle Bells)'),
      category: catVars,
      summary: tr(
        'Sélectionne choix = 1 et la mélodie RTTTL Vive le Vent dans le premier tiers.',
        'Selects choice = 1 and the Jingle Bells RTTTL melody in the first third.'
      ),
      startLine: r('select_song_1').start,
      endLine: r('select_song_1').end,
    },
    select_song_2: {
      blockId: 'select_song_2',
      label: tr('si pot < 682 → p = 2 (Douce Nuit)', 'if pot < 682 → p = 2 (Silent Night)'),
      category: catVars,
      summary: tr(
        'Sélectionne choix = 2 et la mélodie RTTTL Douce Nuit dans le second tiers.',
        'Selects choice = 2 and the Silent Night RTTTL melody in the middle third.'
      ),
      startLine: r('select_song_2').start,
      endLine: r('select_song_2').end,
    },
    select_song_3: {
      blockId: 'select_song_3',
      label: tr(
        'sinon → p = 3 (We Wish You a Merry Christmas)',
        'else → p = 3 (We Wish You a Merry Christmas)'
      ),
      category: catVars,
      summary: tr(
        'Sélectionne choix = 3 et la 3e mélodie RTTTL dans le dernier tiers (682–1023).',
        'Selects choice = 3 and the 3rd RTTTL melody in the upper third (682–1023).'
      ),
      startLine: r('select_song_3').start,
      endLine: r('select_song_3').end,
    },
    btn_read: {
      blockId: 'btn_read',
      label: tr(
        `btn ← 1 si broche ${buttonPin} sinon 0`,
        `btn ← 1 if pin ${buttonPin} else 0`
      ),
      category: catPins,
      summary: tr(
        `Convertit l’état du bouton broche ${buttonPin} en 0 ou 1 pour l’affichage OLED.`,
        `Converts button pin ${buttonPin} state into 0 or 1 for the OLED display.`
      ),
      startLine: r('btn_read').start,
      endLine: r('btn_read').end,
    },
    oled_update: {
      blockId: 'oled_update',
      label: tr('OLED afficher « b: 0/1 » et « p: 1/2/3 »', 'OLED display "b: 0/1" & "p: 1/2/3"'),
      category: catOled,
      summary: tr(
        'Affiche l’état du bouton (b: 0 ou 1) sur la 1re ligne et le choix potentiomètre (p: 1, 2 ou 3) sur la 2e ligne.',
        'Shows button state (b: 0 or 1) on line 1 and potentiometer choice (p: 1, 2, or 3) on line 2.'
      ),
      startLine: r('oled_update').start,
      endLine: r('oled_update').end,
    },
    button_check: {
      blockId: 'button_check',
      label: tr('si btn = 1 alors jouer mélodie', 'if btn = 1 then play melody'),
      category: catControl,
      summary: tr(
        `Déclenche la lecture RTTTL dès que le bouton broche ${buttonPin} passe à 1.`,
        `Triggers RTTTL playback as soon as button pin ${buttonPin} reads 1.`
      ),
      startLine: r('button_check').start,
      endLine: r('button_check').end,
    },
    play_rtttl: {
      blockId: 'play_rtttl',
      label: tr('jouer mélodie RTTTL (melodie)', 'play RTTTL melody (melodie)'),
      category: catSound,
      summary: tr(
        `Interprète la chaîne RTTTL et joue chaque note sur le buzzer broche ${buzzerPin}.`,
        `Parses the RTTTL string and plays each note on buzzer pin ${buzzerPin}.`
      ),
      startLine: r('play_rtttl').start,
      endLine: r('play_rtttl').end,
    },
    button_release_wait: {
      blockId: 'button_release_wait',
      label: tr(
        `répéter jusqu'à relâchement broche ${buttonPin}`,
        `repeat until pin ${buttonPin} released`
      ),
      category: catControl,
      summary: tr(
        'Anti-rebond : attend que le bouton revienne à 0 avant de rejouer.',
        'Debounce: waits for the button to return to 0 before retriggering.'
      ),
      startLine: r('button_release_wait').start,
      endLine: r('button_release_wait').end,
    },
    melody_poll_wait: {
      blockId: 'melody_poll_wait',
      label: tr('attendre 50 millisecondes', 'wait 50 millisecs'),
      category: catControl,
      summary: tr(
        'Rafraîchit l’OLED et le potentiomètre ~20 fois par seconde.',
        'Refreshes the OLED and potentiometer ~20 times per second.'
      ),
      startLine: r('melody_poll_wait').start,
      endLine: r('melody_poll_wait').end,
    },
  };

  return {
    fullSource,
    sections: {
      main: {
        title: tr('module main (2 tâches)', 'module main (2 tasks)'),
        startLine: 1,
        endLine: mainLineCount,
        content: mainSource,
      },
      neopixel: {
        title: 'module NeoPixel',
        startLine: neoStart,
        endLine: neoStart + neoCount - 1,
        content: NEOPIXEL_MODULE,
      },
      tone: {
        title: 'module Tone',
        startLine: toneStart,
        endLine: toneStart + toneCount - 1,
        content: TONE_MODULE,
      },
      ringtone: {
        title: 'module Ringtone (RTTTL)',
        startLine: ringtoneStart,
        endLine: ringtoneStart + ringtoneCount - 1,
        content: RINGTONE_MODULE,
      },
      oled: {
        title: 'module OLED Graphics',
        startLine: oledModStart,
        endLine: oledModStart + oledModCount - 1,
        content: OLED_MODULE,
      },
    },
    blockMappings,
    totalLines: fullSource.split('\n').length,
    fileName: 'noel.ubp',
  };
}
