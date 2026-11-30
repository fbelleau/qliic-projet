import {
  GeneratedQliicUbp,
  QliicBaseConfig,
  QliicBlockId,
  QliicBlockLineMapping,
} from '../types/qliicBase';

export const DEFAULT_QLIIC_CONFIG: QliicBaseConfig = {
  buttonPin: 13,
  potPin: 34,
  ledPin: 2,
  oledAddress: '0x3C',
  startupWaitSeconds: 30,
  bleId: 'QLC',
};

const OLED_MODULE = `module 'OLED Graphics' Output
author 'MicroBlocks'
version 1 0
description 'Pilote I2C OLED monochrome SSD1306 (128x64) pour QliiC.'
variables _oled_addr _oled_w _oled_h _oled_pages _oled_buf

  spec ' ' 'OLEDInit_I2C' 'initialiser OLED I2C adr _ largeur _ hauteur _' 'num num num' 60 128 64
  spec ' ' 'OLEDClear' 'effacer ecran OLED'
  spec ' ' 'OLEDwrite' 'OLED ecrire _ a x _ y _ inverse _' 'str num num bool' 'QliiC' 0 8 false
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

const BLE_ID_MODULE = `module 'BLE Identity' Comm
author 'MicroBlocks'
version 1 0
description 'Recupere l''identifiant Bluetooth BLE a 3 lettres de la carte MicroBlocks.'

  spec 'r' 'ble_id_3' 'identifiant Bluetooth (3 lettres)'

to ble_id_3 {
  local 'nom' ('[ble:id]')
  if ((size nom) >= 3) {
    return ('[data:copyFromTo]' nom ((size nom) - 2) (size nom))
  }
  return nom
}`;

export function generateQliicBaseUbp(config: QliicBaseConfig): GeneratedQliicUbp {
  const btnPin = Math.max(0, Math.round(config.buttonPin));
  const potPin = Math.max(0, Math.round(config.potPin));
  const ledPin = Math.max(0, Math.round(config.ledPin));
  const oledAddrDec = config.oledAddress === '0x3D' ? 61 : 60;
  const bootMs = Math.max(1, Math.round(config.startupWaitSeconds)) * 1000;

  const mainLines: string[] = [];
  const blockRanges: Partial<Record<QliicBlockId, { start: number; end: number }>> = {};

  const push = (line: string): number => {
    mainLines.push(line);
    return mainLines.length;
  };

  push('module main');
  push('author MicroBlocks');
  push('version 1 1');
  push(
    `description 'Projet qliic-base : ecran QliiC + ID BLE 3 lettres (${config.startupWaitSeconds} s), B${btnPin}: 0/1 (pull-up), P${potPin}: 0-1024 et clignotement LED pin ${ledPin} en ms.'`
  );
  push('variables ble_id btn pot pret');
  push('');

  // Task 1: Boot splash (QliiC + 3-letter BLE ID for 30s) + continuous OLED B13/P34
  push('script 40 40 {');
  const startL = push('whenStarted');
  blockRanges.when_started = { start: startL, end: startL };

  push('pret = (booleanConstant false)');
  const oledInitL = push(`OLEDInit_I2C ${oledAddrDec} 128 64`);
  blockRanges.oled_init = { start: oledInitL, end: oledInitL };

  const bleL = push('ble_id = (ble_id_3)');
  blockRanges.boot_ble_id = { start: bleL, end: bleL };

  const bootStart = push('OLEDClear');
  push("OLEDwrite 'QliiC' 0 8 false");
  push("OLEDwrite ('[data:join]' 'BLE: ' ble_id) 0 32 false");
  const bootEnd = push('OLEDShowGDBuffer');
  blockRanges.boot_oled_show = { start: bootStart, end: bootEnd };

  const wait30Start = push(`waitMillis ${bootMs}`);
  const wait30End = push('pret = (booleanConstant true)');
  blockRanges.boot_wait_30s = { start: wait30Start, end: wait30End };

  const foreverStart = push('forever {');

  const btnStart = push(`  if (not (digitalReadOp ${btnPin} 'up')) {`);
  push('    btn = 1');
  push('  } else {');
  push('    btn = 0');
  const btnEnd = push('  }');
  blockRanges.btn_read_pullup = { start: btnStart, end: btnEnd };

  const potL = push(`  pot = (analogReadOp ${potPin})`);
  blockRanges.pot_read = { start: potL, end: potL };

  const clearL = push('  OLEDClear');
  blockRanges.oled_clear = { start: clearL, end: clearL };

  const line1L = push(`  OLEDwrite ('[data:join]' 'B${btnPin}: ' btn) 0 8 false`);
  blockRanges.oled_line1 = { start: line1L, end: line1L };

  const line2L = push(`  OLEDwrite ('[data:join]' 'P${potPin}: ' pot) 0 32 false`);
  blockRanges.oled_line2 = { start: line2L, end: line2L };

  const showL = push('  OLEDShowGDBuffer');
  blockRanges.oled_show = { start: showL, end: showL };

  const waitL = push('  waitMillis 50');
  blockRanges.poll_wait = { start: waitL, end: waitL };

  const foreverEnd = push('}');
  blockRanges.forever_loop = { start: foreverStart, end: foreverEnd };
  push('}');
  push('');

  // Task 2: LED Pin 2 blink in ms according to potentiometer when button pressed
  push('script 40 420 {');
  const ledStart = push('whenStarted');
  blockRanges.led_when_started = { start: ledStart, end: ledStart };

  push(`digitalWriteOp ${ledPin} false`);
  const ledReadyStart = push('repeatUntil pret {');
  push('  waitMillis 100');
  const ledReadyEnd = push('}');
  blockRanges.led_wait_ready = { start: ledReadyStart, end: ledReadyEnd };

  const ledForeverStart = push('forever {');
  const ledIfStart = push('  if (btn == 1) {');

  const onL = push(`    digitalWriteOp ${ledPin} true`);
  blockRanges.led_blink_on = { start: onL, end: onL };

  const waitOnStart = push('    if (pot > 0) {');
  const waitOnMid = push('      waitMillis pot');
  blockRanges.led_blink_wait_on = { start: waitOnStart, end: waitOnMid };

  const offL = push(`      digitalWriteOp ${ledPin} false`);
  blockRanges.led_blink_off = { start: offL, end: offL };

  const waitOffStart = push('      waitMillis pot');
  push('    } else {');
  push('      waitMillis 20');
  const waitOffEnd = push('    }');
  blockRanges.led_blink_wait_off = { start: waitOffStart, end: waitOffEnd };

  push('  } else {');
  push(`    digitalWriteOp ${ledPin} false`);
  push('    waitMillis 20');
  const ledIfEnd = push('  }');
  blockRanges.led_if_btn = { start: ledIfStart, end: ledIfEnd };

  const ledForeverEnd = push('}');
  blockRanges.led_forever = { start: ledForeverStart, end: ledForeverEnd };
  push('}');

  const mainSource = mainLines.join('\n');
  const fullSource = `${mainSource}\n\n\n${OLED_MODULE}\n\n\n${BLE_ID_MODULE}`;

  const mainCount = mainSource.split('\n').length;
  const oledStart = mainCount + 3;
  const oledCount = OLED_MODULE.split('\n').length;
  const bleStart = oledStart + oledCount + 2;
  const bleCount = BLE_ID_MODULE.split('\n').length;

  const r = (id: QliicBlockId) => blockRanges[id] ?? { start: 1, end: 1 };

  const blockMappings: Record<QliicBlockId, QliicBlockLineMapping> = {
    when_started: {
      blockId: 'when_started',
      label: 'Tâche 1 : au démarrage',
      category: 'Contrôle',
      summary: 'Lance l’écran de démarrage QliiC + ID BLE puis la boucle d’affichage continu.',
      startLine: r('when_started').start,
      endLine: r('when_started').end,
    },
    oled_init: {
      blockId: 'oled_init',
      label: `initialiser OLED I2C ${config.oledAddress} (128×64)`,
      category: 'Écran OLED',
      summary: `Initialise le contrôleur SSD1306 à l’adresse ${config.oledAddress} (${oledAddrDec}).`,
      startLine: r('oled_init').start,
      endLine: r('oled_init').end,
    },
    boot_ble_id: {
      blockId: 'boot_ble_id',
      label: 'ble_id ← identifiant Bluetooth (3 lettres)',
      category: 'Bluetooth BLE',
      summary: 'Récupère l’identifiant Bluetooth à 3 lettres de la carte MicroBlocks.',
      startLine: r('boot_ble_id').start,
      endLine: r('boot_ble_id').end,
    },
    boot_oled_show: {
      blockId: 'boot_oled_show',
      label: 'OLED afficher « QliiC » et « BLE: XXX »',
      category: 'Écran OLED',
      summary: 'Affiche le nom QliiC et l’identifiant Bluetooth à 3 lettres au démarrage.',
      startLine: r('boot_oled_show').start,
      endLine: r('boot_oled_show').end,
    },
    boot_wait_30s: {
      blockId: 'boot_wait_30s',
      label: `attendre ${bootMs} ms (${config.startupWaitSeconds} s)`,
      category: 'Contrôle',
      summary: `Maintient l’écran QliiC + ID BLE pendant ${config.startupWaitSeconds} secondes avant la mesure.`,
      startLine: r('boot_wait_30s').start,
      endLine: r('boot_wait_30s').end,
    },
    forever_loop: {
      blockId: 'forever_loop',
      label: 'répéter indéfiniment (OLED)',
      category: 'Contrôle',
      summary: `Lit en continu le bouton B${btnPin} (pull-up) et le potentiomètre P${potPin}.`,
      startLine: r('forever_loop').start,
      endLine: r('forever_loop').end,
    },
    btn_read_pullup: {
      blockId: 'btn_read_pullup',
      label: `btn ← 1 si non (broche ${btnPin} pull-up) sinon 0`,
      category: 'Broches / Sorties',
      summary: `Active le pull-up interne sur GPIO ${btnPin} (actif bas vers GND) et renvoie 1 quand pressé.`,
      startLine: r('btn_read_pullup').start,
      endLine: r('btn_read_pullup').end,
    },
    pot_read: {
      blockId: 'pot_read',
      label: `pot ← lire analogique broche ${potPin}`,
      category: 'Broches / Sorties',
      summary: `Lit le potentiomètre (0 à 1024) pour l’affichage P${potPin} et la vitesse de clignotement.`,
      startLine: r('pot_read').start,
      endLine: r('pot_read').end,
    },
    oled_clear: {
      blockId: 'oled_clear',
      label: 'effacer écran OLED',
      category: 'Écran OLED',
      summary: 'Vide le tampon graphique avant d’écrire les deux lignes.',
      startLine: r('oled_clear').start,
      endLine: r('oled_clear').end,
    },
    oled_line1: {
      blockId: 'oled_line1',
      label: `OLED ligne 1 : « B${btnPin}: 0/1 »`,
      category: 'Écran OLED',
      summary: `Affiche B${btnPin}: 0 (relâché) ou B${btnPin}: 1 (pressé) sur la première ligne.`,
      startLine: r('oled_line1').start,
      endLine: r('oled_line1').end,
    },
    oled_line2: {
      blockId: 'oled_line2',
      label: `OLED ligne 2 : « P${potPin}: 0..1024 »`,
      category: 'Écran OLED',
      summary: `Affiche la valeur du potentiomètre sur la deuxième ligne de l’OLED.`,
      startLine: r('oled_line2').start,
      endLine: r('oled_line2').end,
    },
    oled_show: {
      blockId: 'oled_show',
      label: 'afficher tampon OLED',
      category: 'Écran OLED',
      summary: 'Envoie le tampon complet vers le contrôleur SSD1306 par bus I2C.',
      startLine: r('oled_show').start,
      endLine: r('oled_show').end,
    },
    poll_wait: {
      blockId: 'poll_wait',
      label: 'attendre 50 millisecondes',
      category: 'Contrôle',
      summary: 'Rafraîchit l’écran OLED 20 fois par seconde sans bloquer la tâche LED.',
      startLine: r('poll_wait').start,
      endLine: r('poll_wait').end,
    },
    led_when_started: {
      blockId: 'led_when_started',
      label: 'Tâche 2 : au démarrage (LED)',
      category: 'Contrôle',
      summary: `Démarre la tâche parallèle dédiée au clignotement de la LED sur GPIO ${ledPin}.`,
      startLine: r('led_when_started').start,
      endLine: r('led_when_started').end,
    },
    led_wait_ready: {
      blockId: 'led_wait_ready',
      label: 'attendre fin des 30 s (pret)',
      category: 'Contrôle',
      summary: 'Maintient la LED éteinte tant que l’écran de démarrage QliiC est affiché.',
      startLine: r('led_wait_ready').start,
      endLine: r('led_wait_ready').end,
    },
    led_forever: {
      blockId: 'led_forever',
      label: 'répéter indéfiniment (LED)',
      category: 'Contrôle',
      summary: `Pilote la LED broche ${ledPin} en parallèle de l’affichage OLED.`,
      startLine: r('led_forever').start,
      endLine: r('led_forever').end,
    },
    led_if_btn: {
      blockId: 'led_if_btn',
      label: 'si btn = 1 alors allumer/clignoter LED',
      category: 'Contrôle',
      summary: `Allume et fait clignoter la LED broche ${ledPin} tant que le bouton est pressé.`,
      startLine: r('led_if_btn').start,
      endLine: r('led_if_btn').end,
    },
    led_blink_on: {
      blockId: 'led_blink_on',
      label: `allumer LED broche ${ledPin}`,
      category: 'Broches / Sorties',
      summary: `Met la broche ${ledPin} à l’état haut (LED allumée).`,
      startLine: r('led_blink_on').start,
      endLine: r('led_blink_on').end,
    },
    led_blink_wait_on: {
      blockId: 'led_blink_wait_on',
      label: 'attendre pot millisecondes (ON)',
      category: 'Contrôle',
      summary: 'Durée d’allumage en millisecondes réglée par le potentiomètre (0 = allumé fixe).',
      startLine: r('led_blink_wait_on').start,
      endLine: r('led_blink_wait_on').end,
    },
    led_blink_off: {
      blockId: 'led_blink_off',
      label: `éteindre LED broche ${ledPin}`,
      category: 'Broches / Sorties',
      summary: `Met la broche ${ledPin} à l’état bas pour la phase éteinte du clignotement.`,
      startLine: r('led_blink_off').start,
      endLine: r('led_blink_off').end,
    },
    led_blink_wait_off: {
      blockId: 'led_blink_wait_off',
      label: 'attendre pot millisecondes (OFF)',
      category: 'Contrôle',
      summary: 'Durée d’extinction en millisecondes égale à la valeur du potentiomètre.',
      startLine: r('led_blink_wait_off').start,
      endLine: r('led_blink_wait_off').end,
    },
  };

  return {
    fullSource,
    sections: {
      main: {
        title: 'module main (2 tâches)',
        startLine: 1,
        endLine: mainCount,
        content: mainSource,
      },
      oled: {
        title: 'module OLED Graphics',
        startLine: oledStart,
        endLine: oledStart + oledCount - 1,
        content: OLED_MODULE,
      },
      ble: {
        title: 'module BLE Identity',
        startLine: bleStart,
        endLine: bleStart + bleCount - 1,
        content: BLE_ID_MODULE,
      },
    },
    blockMappings,
    totalLines: fullSource.split('\n').length,
    fileName: 'qliic-base.ubp',
  };
}
