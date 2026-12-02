import {
  GeneratedQliicUbp,
  QliicBaseConfig,
  QliicBlockId,
  QliicBlockLineMapping,
} from '../types/qliicBase';
import { OFFICIAL_OLED_GRAPHICS_UBL } from './oledGraphicsUbl';

export const DEFAULT_QLIIC_CONFIG: QliicBaseConfig = {
  buttonPin: 13,
  potPin: 34,
  ledPin: 2,
  oledAddress: '0x3C',
  startupWaitSeconds: 3,
  bleId: 'QLC',
};

export function generateQliicBaseUbp(
  config: QliicBaseConfig,
  lang: 'fr' | 'en' = 'fr'
): GeneratedQliicUbp {
  const isEn = lang === 'en';
  const tr = (fr: string, en: string) => (isEn ? en : fr);
  const btnPin = Math.max(0, Math.round(config.buttonPin));
  const potPin = Math.max(0, Math.round(config.potPin));
  const ledPin = Math.max(0, Math.round(config.ledPin));
  const oledAddrHex = config.oledAddress === '0x3D' ? '3D' : '3C';
  const bootMs = Math.max(1, Math.round(config.startupWaitSeconds)) * 1000;

  const mainLines: string[] = [];
  const blockRanges: Partial<Record<QliicBlockId, { start: number; end: number }>> = {};

  const push = (line: string): number => {
    mainLines.push(line);
    return mainLines.length;
  };

  push('module main');
  push('author MicroBlocks');
  push('version 1 0');
  push("depends 'OLED Graphics'");
  push(
    `description 'Projet QliiC : qliic-base V1. Allumer une LED quand le bouton est presse et controler sa vitesse de clignotement avec le potentiometre. Afficher les valeurs des capteurs sur l''ecran OLED.'`
  );
  push('variables btn pot pret');
  push('');

  const script1StartIdx = mainLines.length;
  // Task 1: Exact GP Scripts program for qliic-base V1
  push('script 761 131 {');
  const startL = push('whenStarted');
  blockRanges.when_started = { start: startL, end: startL };

  const commentStart = push("comment 'Projet QliiC : qliic-base V1");
  push('');
  push('Allumer un LED quand le bouton est pressé et contrôler ');
  push('sa vitesse de clignotement avec le potentiomètre. ');
  const commentEnd = push("Afficher les valeurs des cateurs sur l''écran OLED.'");
  blockRanges.program_comment = { start: commentStart, end: commentEnd };

  const pretFalseL = push('pret = (booleanConstant false)');
  blockRanges.boot_pret_false = { start: pretFalseL, end: pretFalseL };

  const oledInitL = push(`OLEDInit_I2C 'OLED_0.96in' '${oledAddrHex}' '-' false`);
  blockRanges.oled_init = { start: oledInitL, end: oledInitL };

  const writeQliicL = push("OLEDwrite 'QliiC' 0 8 false");
  blockRanges.boot_write_qliic = { start: writeQliicL, end: writeQliicL };

  const writeBleL = push("OLEDwrite ('[data:join]' 'BLE: ' ('[misc:bleID]')) 0 32 false");
  blockRanges.boot_write_ble = { start: writeBleL, end: writeBleL };

  const wait3L = push(`waitMillis ${bootMs}`);
  blockRanges.boot_wait_3s = { start: wait3L, end: wait3L };

  const clearBootL = push('OLEDclear');
  blockRanges.boot_oled_clear = { start: clearBootL, end: clearBootL };

  const pretTrueL = push('pret = (booleanConstant true)');
  blockRanges.boot_pret_true = { start: pretTrueL, end: pretTrueL };

  const foreverStart = push('forever {');

  const btnStart = push(`  if (not (digitalReadOp ${btnPin} 'up')) {`);
  push('    btn = 1');
  push('  } else {');
  push('    btn = 0');
  const btnEnd = push('  }');
  blockRanges.btn_read_pullup = { start: btnStart, end: btnEnd };

  const potL = push(`  pot = (analogReadOp ${potPin})`);
  blockRanges.pot_read = { start: potL, end: potL };

  const line1L = push(`  OLEDwrite ('[data:join]' 'B${btnPin}: ' btn) 0 8 false`);
  blockRanges.oled_line1 = { start: line1L, end: line1L };

  const line2L = push(`  OLEDwrite ('[data:join]' 'P${potPin}: ' pot) 0 32 false`);
  blockRanges.oled_line2 = { start: line2L, end: line2L };

  const waitL = push('  waitMillis 50');
  blockRanges.poll_wait = { start: waitL, end: waitL };

  const foreverEnd = push('}');
  blockRanges.forever_loop = { start: foreverStart, end: foreverEnd };
  push('}');
  push('');

  // Task 2: LED Pin 2 blink in ms according to potentiometer when button pressed
  push('script 1517 153 {');
  const ledStart = push('whenStarted');
  blockRanges.led_when_started = { start: ledStart, end: ledStart };

  const ledInitOffL = push(`digitalWriteOp ${ledPin} false`);
  blockRanges.led_init_off = { start: ledInitOffL, end: ledInitOffL };

  const ledReadyStart = push('repeatUntil pret {');
  push('  waitMillis 100');
  const ledReadyEnd = push('}');
  blockRanges.led_wait_ready = { start: ledReadyStart, end: ledReadyEnd };

  const ledForeverStart = push('forever {');
  const ledIfStart = push('  if (btn == 1) {');

  const onL = push(`    digitalWriteOp ${ledPin} true`);
  blockRanges.led_blink_on = { start: onL, end: onL };

  const ifPotStart = push('    if (pot > 0) {');
  const waitOnL = push('      waitMillis pot');
  blockRanges.led_blink_wait_on = { start: waitOnL, end: waitOnL };

  const offL = push(`      digitalWriteOp ${ledPin} false`);
  blockRanges.led_blink_off = { start: offL, end: offL };

  const waitOffL = push('      waitMillis pot');
  blockRanges.led_blink_wait_off = { start: waitOffL, end: waitOffL };

  push('    } else {');
  const elseWaitPotL = push('      waitMillis 20');
  blockRanges.led_else_wait_pot = { start: elseWaitPotL, end: elseWaitPotL };
  const ifPotEnd = push('    }');
  blockRanges.led_if_pot = { start: ifPotStart, end: ifPotEnd };

  push('  } else {');
  const elseOffL = push(`    digitalWriteOp ${ledPin} false`);
  blockRanges.led_else_off = { start: elseOffL, end: elseOffL };
  const elseWaitBtnL = push('    waitMillis 20');
  blockRanges.led_else_wait_btn = { start: elseWaitBtnL, end: elseWaitBtnL };
  const ledIfEnd = push('  }');
  blockRanges.led_if_btn = { start: ledIfStart, end: ledIfEnd };

  const ledForeverEnd = push('}');
  blockRanges.led_forever = { start: ledForeverStart, end: ledForeverEnd };
  push('}');

  const mainSource = mainLines.join('\n');
  const scriptsOnly = mainLines.slice(script1StartIdx).join('\n');

  // MicroBlocksExchange format for https://microblocks.fun/run/microblocks.html#scripts=...
  const scriptsSource = `depends 'OLED Graphics'\n\n${scriptsOnly}`;

  const fullSource = `${mainSource}\n\n\n${OFFICIAL_OLED_GRAPHICS_UBL}`;

  const mainCount = mainSource.split('\n').length;
  const oledStart = mainCount + 3;
  const oledCount = OFFICIAL_OLED_GRAPHICS_UBL.split('\n').length;

  const r = (id: QliicBlockId) => blockRanges[id] ?? { start: 1, end: 1 };

  const catControl = tr('Contrôle', 'Control');
  const catOled = tr('OLED Graphics (Sorties)', 'OLED Graphics (Output)');
  const catPins = tr('Broches / Sorties', 'Pins / Outputs');
  const catVar = tr('Variables', 'Variables');
  const catComment = tr('Commentaire', 'Comment');

  const blockMappings: Record<QliicBlockId, QliicBlockLineMapping> = {
    when_started: {
      blockId: 'when_started',
      label: tr('Tâche 1 : au démarrage', 'Task 1: when started'),
      category: catControl,
      summary: tr(
        'Lance l’écran de démarrage QliiC + BLE id puis la boucle d’affichage continu.',
        'Launches the QliiC + BLE id startup screen, then enters the continuous display loop.'
      ),
      startLine: r('when_started').start,
      endLine: r('when_started').end,
    },
    program_comment: {
      blockId: 'program_comment',
      label: tr('commentaire : Projet QliiC : qliic-base V1', 'comment: Projet QliiC : qliic-base V1'),
      category: catComment,
      summary: tr(
        'Note descriptive intégrée directement dans le script MicroBlocks qliic-base V1.',
        'Descriptive note embedded directly in the qliic-base V1 MicroBlocks script.'
      ),
      startLine: r('program_comment').start,
      endLine: r('program_comment').end,
    },
    boot_pret_false: {
      blockId: 'boot_pret_false',
      label: tr('mettre pret à faux', 'set pret to false'),
      category: catVar,
      summary: tr(
        'Verrouille la tâche 2 (LED) pendant l’affichage de l’écran de démarrage.',
        'Holds Task 2 (LED) inactive while the startup screen is displayed.'
      ),
      startLine: r('boot_pret_false').start,
      endLine: r('boot_pret_false').end,
    },
    oled_init: {
      blockId: 'oled_init',
      label: tr(
        `OLED Graphics : initialiser i2c OLED_0.96in adresse(hex) ${oledAddrHex}`,
        `OLED Graphics: initialize i2c OLED_0.96in address(hex) ${oledAddrHex}`
      ),
      category: catOled,
      summary: tr(
        `Initialise l’écran OLED 0.96" SSD1306 via OLED Graphics à l’adresse hex ${oledAddrHex} (reset '-', flip false).`,
        `Initializes the 0.96" SSD1306 OLED via OLED Graphics at hex address ${oledAddrHex} (reset '-', flip false).`
      ),
      startLine: r('oled_init').start,
      endLine: r('oled_init').end,
    },
    boot_write_qliic: {
      blockId: 'boot_write_qliic',
      label: tr('écrire « QliiC » à x 0 y 8 inversé faux', 'write "QliiC" at x 0 y 8 inverse false'),
      category: catOled,
      summary: tr(
        'Affiche « QliiC » sur la première ligne de l’écran OLED.',
        'Displays "QliiC" on the first row of the OLED screen.'
      ),
      startLine: r('boot_write_qliic').start,
      endLine: r('boot_write_qliic').end,
    },
    boot_write_ble: {
      blockId: 'boot_write_ble',
      label: tr(
        'écrire (joindre « BLE:  » + BLE id) à x 0 y 32 inversé faux',
        'write (join "BLE: " + BLE id) at x 0 y 32 inverse false'
      ),
      category: catOled,
      summary: tr(
        'Lit l’identifiant Bluetooth avec le bloc natif Input « BLE id » ([misc:bleID]) et l’affiche sur la ligne 2.',
        'Reads the Bluetooth ID via the native Input "BLE id" block ([misc:bleID]) and displays it on row 2.'
      ),
      startLine: r('boot_write_ble').start,
      endLine: r('boot_write_ble').end,
    },
    boot_wait_3s: {
      blockId: 'boot_wait_3s',
      label: tr(
        `attendre ${bootMs} millisecondes (${config.startupWaitSeconds} s)`,
        `wait ${bootMs} millisecs (${config.startupWaitSeconds} s)`
      ),
      category: catControl,
      summary: tr(
        `Maintient l’écran QliiC + BLE id pendant ${config.startupWaitSeconds} secondes.`,
        `Holds the QliiC + BLE id splash screen for ${config.startupWaitSeconds} seconds.`
      ),
      startLine: r('boot_wait_3s').start,
      endLine: r('boot_wait_3s').end,
    },
    boot_oled_clear: {
      blockId: 'boot_oled_clear',
      label: tr('OLED Graphics : effacer (OLEDclear)', 'OLED Graphics: clear (OLEDclear)'),
      category: catOled,
      summary: tr(
        'Efface l’écran OLED après les 3 secondes de démarrage avant d’afficher B13 et P34.',
        'Clears the OLED display after the 3-second startup screen before showing B13 and P34.'
      ),
      startLine: r('boot_oled_clear').start,
      endLine: r('boot_oled_clear').end,
    },
    boot_pret_true: {
      blockId: 'boot_pret_true',
      label: tr('mettre pret à vrai', 'set pret to true'),
      category: catVar,
      summary: tr(
        'Débloque la tâche 2 (clignotement LED) maintenant que le démarrage est terminé.',
        'Unlocks Task 2 (LED blinking) now that startup is complete.'
      ),
      startLine: r('boot_pret_true').start,
      endLine: r('boot_pret_true').end,
    },
    forever_loop: {
      blockId: 'forever_loop',
      label: tr('répéter indéfiniment (OLED)', 'forever (OLED)'),
      category: catControl,
      summary: tr(
        `Lit en continu le bouton B${btnPin} (pull-up) et le potentiomètre P${potPin} puis met à jour l’OLED.`,
        `Continuously reads button B${btnPin} (pull-up) and potentiometer P${potPin}, then updates the OLED.`
      ),
      startLine: r('forever_loop').start,
      endLine: r('forever_loop').end,
    },
    btn_read_pullup: {
      blockId: 'btn_read_pullup',
      label: tr(
        `si non (broche numérique ${btnPin} up) → btn = 1 sinon btn = 0`,
        `if not (digital pin ${btnPin} up) → btn = 1 else btn = 0`
      ),
      category: catPins,
      summary: tr(
        `Active le pull-up interne ('up') sur la broche ${btnPin} : renvoie btn = 1 quand le bouton est pressé.`,
        `Enables internal pull-up ('up') on pin ${btnPin}: sets btn = 1 when the button is pressed.`
      ),
      startLine: r('btn_read_pullup').start,
      endLine: r('btn_read_pullup').end,
    },
    pot_read: {
      blockId: 'pot_read',
      label: tr(`mettre pot à lire broche analogique ${potPin}`, `set pot to analog pin ${potPin}`),
      category: catPins,
      summary: tr(
        `Lit le potentiomètre (broche ${potPin}) pour l’affichage OLED et le délai en ms.`,
        `Reads the potentiometer (pin ${potPin}) for the OLED readout and blink delay in ms.`
      ),
      startLine: r('pot_read').start,
      endLine: r('pot_read').end,
    },
    oled_line1: {
      blockId: 'oled_line1',
      label: tr(
        `écrire (joindre « B${btnPin}:  » btn) à x 0 y 8 inversé faux`,
        `write (join "B${btnPin}: " btn) at x 0 y 8 inverse false`
      ),
      category: catOled,
      summary: tr(
        `Affiche l’état du bouton B${btnPin}: 0 ou 1 sur la première ligne de l’OLED.`,
        `Displays button state B${btnPin}: 0 or 1 on line 1 of the OLED.`
      ),
      startLine: r('oled_line1').start,
      endLine: r('oled_line1').end,
    },
    oled_line2: {
      blockId: 'oled_line2',
      label: tr(
        `écrire (joindre « P${potPin}:  » pot) à x 0 y 32 inversé faux`,
        `write (join "P${potPin}: " pot) at x 0 y 32 inverse false`
      ),
      category: catOled,
      summary: tr(
        `Affiche la valeur du potentiomètre P${potPin} sur la deuxième ligne de l’OLED.`,
        `Displays potentiometer value P${potPin} on line 2 of the OLED.`
      ),
      startLine: r('oled_line2').start,
      endLine: r('oled_line2').end,
    },
    poll_wait: {
      blockId: 'poll_wait',
      label: tr('attendre 50 millisecondes', 'wait 50 millisecs'),
      category: catControl,
      summary: tr(
        'Pause de 50 ms entre deux rafraîchissements de l’écran OLED.',
        '50 ms delay between OLED screen refreshes.'
      ),
      startLine: r('poll_wait').start,
      endLine: r('poll_wait').end,
    },
    led_when_started: {
      blockId: 'led_when_started',
      label: tr('Tâche 2 : au démarrage (LED)', 'Task 2: when started (LED)'),
      category: catControl,
      summary: tr(
        `Démarre la tâche parallèle dédiée à la LED sur la broche ${ledPin}.`,
        `Starts the parallel task dedicated to the LED on pin ${ledPin}.`
      ),
      startLine: r('led_when_started').start,
      endLine: r('led_when_started').end,
    },
    led_init_off: {
      blockId: 'led_init_off',
      label: tr(`mettre broche numérique ${ledPin} à faux`, `set digital pin ${ledPin} to false`),
      category: catPins,
      summary: tr(
        `S’assure que la LED broche ${ledPin} démarre éteinte.`,
        `Ensures the LED on pin ${ledPin} starts turned off.`
      ),
      startLine: r('led_init_off').start,
      endLine: r('led_init_off').end,
    },
    led_wait_ready: {
      blockId: 'led_wait_ready',
      label: tr('répéter jusqu’à pret { attendre 100 ms }', 'repeat until pret { wait 100 ms }'),
      category: catControl,
      summary: tr(
        `Attend que pret devienne vrai (fin des ${config.startupWaitSeconds} s de démarrage).`,
        `Waits until pret becomes true (end of the ${config.startupWaitSeconds} s startup splash).`
      ),
      startLine: r('led_wait_ready').start,
      endLine: r('led_wait_ready').end,
    },
    led_forever: {
      blockId: 'led_forever',
      label: tr('répéter indéfiniment (LED)', 'forever (LED)'),
      category: catControl,
      summary: tr(
        `Pilote la LED broche ${ledPin} en parallèle de la tâche OLED.`,
        `Drives the LED on pin ${ledPin} in parallel with the OLED task.`
      ),
      startLine: r('led_forever').start,
      endLine: r('led_forever').end,
    },
    led_if_btn: {
      blockId: 'led_if_btn',
      label: tr('si btn = 1 alors ... sinon ...', 'if btn = 1 then ... else ...'),
      category: catControl,
      summary: tr(
        'Fait clignoter la LED tant que btn = 1, sinon la garde éteinte.',
        'Blinks the LED while btn = 1, otherwise keeps it turned off.'
      ),
      startLine: r('led_if_btn').start,
      endLine: r('led_if_btn').end,
    },
    led_blink_on: {
      blockId: 'led_blink_on',
      label: tr(`mettre broche numérique ${ledPin} à vrai`, `set digital pin ${ledPin} to true`),
      category: catPins,
      summary: tr(
        `Allume la LED sur la broche ${ledPin}.`,
        `Turns ON the LED on pin ${ledPin}.`
      ),
      startLine: r('led_blink_on').start,
      endLine: r('led_blink_on').end,
    },
    led_if_pot: {
      blockId: 'led_if_pot',
      label: tr('si pot > 0 alors clignoter sinon attendre 20 ms', 'if pot > 0 then blink else wait 20 ms'),
      category: catControl,
      summary: tr(
        'Fait clignoter la LED à la cadence pot ms si pot > 0, sinon la laisse allumée fixe.',
        'Blinks the LED at pot ms intervals if pot > 0, otherwise keeps it solid ON.'
      ),
      startLine: r('led_if_pot').start,
      endLine: r('led_if_pot').end,
    },
    led_blink_wait_on: {
      blockId: 'led_blink_wait_on',
      label: tr('attendre pot millisecondes (ON)', 'wait pot millisecs (ON)'),
      category: catControl,
      summary: tr(
        'Maintient la LED allumée pendant pot millisecondes.',
        'Keeps the LED ON for pot milliseconds.'
      ),
      startLine: r('led_blink_wait_on').start,
      endLine: r('led_blink_wait_on').end,
    },
    led_blink_off: {
      blockId: 'led_blink_off',
      label: tr(`mettre broche numérique ${ledPin} à faux`, `set digital pin ${ledPin} to false`),
      category: catPins,
      summary: tr(
        `Éteint la LED broche ${ledPin} pour la seconde moitié du cycle.`,
        `Turns OFF the LED on pin ${ledPin} for the second half of the cycle.`
      ),
      startLine: r('led_blink_off').start,
      endLine: r('led_blink_off').end,
    },
    led_blink_wait_off: {
      blockId: 'led_blink_wait_off',
      label: tr('attendre pot millisecondes (OFF)', 'wait pot millisecs (OFF)'),
      category: catControl,
      summary: tr(
        'Maintient la LED éteinte pendant pot millisecondes.',
        'Keeps the LED OFF for pot milliseconds.'
      ),
      startLine: r('led_blink_wait_off').start,
      endLine: r('led_blink_wait_off').end,
    },
    led_else_wait_pot: {
      blockId: 'led_else_wait_pot',
      label: tr('attendre 20 millisecondes (pot = 0)', 'wait 20 millisecs (pot = 0)'),
      category: catControl,
      summary: tr(
        'Quand pot = 0, attend 20 ms en laissant la LED allumée en continu.',
        'When pot = 0, waits 20 ms while keeping the LED continuously ON.'
      ),
      startLine: r('led_else_wait_pot').start,
      endLine: r('led_else_wait_pot').end,
    },
    led_else_off: {
      blockId: 'led_else_off',
      label: tr(`mettre broche numérique ${ledPin} à faux`, `set digital pin ${ledPin} to false`),
      category: catPins,
      summary: tr(
        `Éteint la LED broche ${ledPin} lorsque le bouton n’est pas pressé.`,
        `Turns OFF the LED on pin ${ledPin} when the button is released.`
      ),
      startLine: r('led_else_off').start,
      endLine: r('led_else_off').end,
    },
    led_else_wait_btn: {
      blockId: 'led_else_wait_btn',
      label: tr('attendre 20 millisecondes (bouton relâché)', 'wait 20 millisecs (button released)'),
      category: catControl,
      summary: tr(
        'Pause de 20 ms avant de revérifier l’état du bouton.',
        'Waits 20 ms before checking the button state again.'
      ),
      startLine: r('led_else_wait_btn').start,
      endLine: r('led_else_wait_btn').end,
    },
  };

  return {
    fullSource,
    scriptsSource,
    sections: {
      main: {
        title: tr('module main (2 tâches)', 'module main (2 tasks)'),
        startLine: 1,
        endLine: mainCount,
        content: mainSource,
      },
      oled: {
        title: 'module OLED Graphics (v1.24)',
        startLine: oledStart,
        endLine: oledStart + oledCount - 1,
        content: OFFICIAL_OLED_GRAPHICS_UBL,
      },
    },
    blockMappings,
    totalLines: fullSource.split('\n').length,
    fileName: 'qliic-base.ubp',
  };
}
