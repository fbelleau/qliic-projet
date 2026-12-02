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
  userName: 'AJOUTE TON NOM',
  blinkCount: 3,
  blinkMs: 500,
  splashWaitMs: 2000,
  ledStartupWaitMs: 3000,
};

function escapeSmalltalkString(value: string): string {
  return value.replace(/'/g, "''");
}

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
  const blinkCount = Math.max(1, Math.round(config.blinkCount));
  const blinkMs = Math.max(50, Math.round(config.blinkMs));
  const splashWaitMs = Math.max(500, Math.round(config.splashWaitMs));
  const ledStartupWaitMs = Math.max(0, Math.round(config.ledStartupWaitMs));
  const displayName = config.userName.trim() || 'AJOUTE TON NOM';
  const escapedName = escapeSmalltalkString(displayName);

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
    `description 'Projet QLIIC-LED : 1) Au demarrage, afficher son nom. 2) Afficher les valeurs des capteurs sur l''ecran OLED. 3) Allumer un LED quand le bouton est presse et controler sa vitesse de clignotement avec le potentiometre.'`
  );
  push('variables bouton potentiometre');
  push('');

  const script1StartIdx = mainLines.length;
  // Task 1: Startup LED blink (3x), OLED welcome + name, continuous sensor display
  push('script 1021 -235 {');
  const startL = push('whenStarted');
  blockRanges.when_started = { start: startL, end: startL };

  const commentStart = push("comment 'Projet QLIIC-LED");
  push('');
  push('OBJECTIFS :');
  push('');
  push('1) Au démarrage, afficher son nom.');
  push("2) Afficher les valeurs des capteurs sur l''écran OLED.");
  push('3) Allumer un LED quand le bouton est pressé et contrôler ');
  push('sa vitesse de clignotement avec le potentiomètre. ');
  push('');
  push('BRANCHEMENTS :');
  push('');
  push(`- LED sur la broche ${ledPin}`);
  push('- Écran OLED dans port I2C');
  push(`- Bouton sur la broche ${btnPin}`);
  const commentEnd = push(`- Potentiomètre sur la broche ${potPin}'`);
  blockRanges.program_comment = { start: commentStart, end: commentEnd };

  const repeatStart = push(`repeat ${blinkCount} {`);
  const blinkOnL = push(`  digitalWriteOp ${ledPin} true`);
  blockRanges.boot_blink_on = { start: blinkOnL, end: blinkOnL };
  const blinkWaitOnL = push(`  waitMillis ${blinkMs}`);
  blockRanges.boot_blink_wait_on = { start: blinkWaitOnL, end: blinkWaitOnL };
  const blinkOffL = push(`  digitalWriteOp ${ledPin} false`);
  blockRanges.boot_blink_off = { start: blinkOffL, end: blinkOffL };
  const blinkWaitOffL = push(`  waitMillis ${blinkMs}`);
  blockRanges.boot_blink_wait_off = { start: blinkWaitOffL, end: blinkWaitOffL };
  const repeatEnd = push('}');
  blockRanges.boot_blink_repeat = { start: repeatStart, end: repeatEnd };

  const oledInitL = push(`OLEDInit_I2C 'OLED_0.96in' '${oledAddrHex}' '-' false`);
  blockRanges.oled_init = { start: oledInitL, end: oledInitL };

  const writeQliicL = push("OLEDwrite 'QliiC' 0 8 false 2");
  blockRanges.boot_write_qliic = { start: writeQliicL, end: writeQliicL };

  const waitQliicL = push(`waitMillis ${splashWaitMs}`);
  blockRanges.boot_wait_qliic = { start: waitQliicL, end: waitQliicL };

  const clearQliicL = push('OLEDclear');
  blockRanges.boot_clear_qliic = { start: clearQliicL, end: clearQliicL };

  const writeBonjourL = push(
    `OLEDwrite ('[data:join]' 'Bonjour ' '${escapedName}') 0 8 false 2`
  );
  blockRanges.boot_write_bonjour = { start: writeBonjourL, end: writeBonjourL };

  const waitBonjourL = push(`waitMillis ${splashWaitMs}`);
  blockRanges.boot_wait_bonjour = { start: waitBonjourL, end: waitBonjourL };

  const clearBonjourL = push('OLEDclear');
  blockRanges.boot_clear_bonjour = { start: clearBonjourL, end: clearBonjourL };

  const foreverStart = push('forever {');

  const btnStart = push(`  if (not (digitalReadOp ${btnPin} 'up')) {`);
  push('    bouton = 1');
  push('  } else {');
  push('    bouton = 0');
  const btnEnd = push('  }');
  blockRanges.btn_read_pullup = { start: btnStart, end: btnEnd };

  const potL = push(`  potentiometre = (analogReadOp ${potPin})`);
  blockRanges.pot_read = { start: potL, end: potL };

  const line1L = push(`  OLEDwrite ('[data:join]' 'B${btnPin}: ' bouton) 0 8 false 2`);
  blockRanges.oled_line1 = { start: line1L, end: line1L };

  const line2L = push(
    `  OLEDwrite ('[data:join]' 'P${potPin}: ' potentiometre '   ') 0 32 false 2`
  );
  blockRanges.oled_line2 = { start: line2L, end: line2L };

  const waitL = push('  waitMillis 50');
  blockRanges.poll_wait = { start: waitL, end: waitL };

  const foreverEnd = push('}');
  blockRanges.forever_loop = { start: foreverStart, end: foreverEnd };
  push('}');
  push('');

  // Task 2: LED blink in ms according to potentiometre when bouton == 1
  push('script 1594 -235 {');
  const ledStart = push('whenStarted');
  blockRanges.led_when_started = { start: ledStart, end: ledStart };

  const ledWait3sL = push(`waitMillis ${ledStartupWaitMs}`);
  blockRanges.led_wait_3s = { start: ledWait3sL, end: ledWait3sL };

  const ledForeverStart = push('forever {');
  const ledIfStart = push('  if (bouton == 1) {');

  const onL = push(`    digitalWriteOp ${ledPin} true`);
  blockRanges.led_blink_on = { start: onL, end: onL };

  const waitOnL = push('    waitMillis potentiometre');
  blockRanges.led_blink_wait_on = { start: waitOnL, end: waitOnL };

  const offL = push(`    digitalWriteOp ${ledPin} false`);
  blockRanges.led_blink_off = { start: offL, end: offL };

  const waitOffL = push('    waitMillis potentiometre');
  blockRanges.led_blink_wait_off = { start: waitOffL, end: waitOffL };

  push('  } else {');
  const elseOffL = push(`    digitalWriteOp ${ledPin} false`);
  blockRanges.led_else_off = { start: elseOffL, end: elseOffL };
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
  const catComment = tr('Commentaire', 'Comment');

  const blockMappings: Record<QliicBlockId, QliicBlockLineMapping> = {
    when_started: {
      blockId: 'when_started',
      label: tr('Tâche 1 : au démarrage', 'Task 1: when started'),
      category: catControl,
      summary: tr(
        `Lance les ${blinkCount} clignotements LED initiaux, l’écran QliiC, le message Bonjour puis la boucle des capteurs.`,
        `Runs the ${blinkCount} initial LED blinks, the QliiC splash, the Bonjour greeting, and then the continuous sensor loop.`
      ),
      startLine: r('when_started').start,
      endLine: r('when_started').end,
    },
    program_comment: {
      blockId: 'program_comment',
      label: tr('commentaire : Projet QLIIC-LED', 'comment: Projet QLIIC-LED'),
      category: catComment,
      summary: tr(
        'Documente les 3 objectifs et les 4 branchements directement dans le script MicroBlocks.',
        'Documents the 3 objectives and 4 hardware connections directly inside the MicroBlocks script.'
      ),
      startLine: r('program_comment').start,
      endLine: r('program_comment').end,
    },
    boot_blink_repeat: {
      blockId: 'boot_blink_repeat',
      label: tr(`répéter ${blinkCount} fois (clignotement démarrage)`, `repeat ${blinkCount} (startup blink)`),
      category: catControl,
      summary: tr(
        `Fait clignoter la LED broche ${ledPin} ${blinkCount} fois (${blinkMs} ms ON / ${blinkMs} ms OFF) au démarrage.`,
        `Blinks the LED on pin ${ledPin} ${blinkCount} times (${blinkMs} ms ON / ${blinkMs} ms OFF) on startup.`
      ),
      startLine: r('boot_blink_repeat').start,
      endLine: r('boot_blink_repeat').end,
    },
    boot_blink_on: {
      blockId: 'boot_blink_on',
      label: tr(`mettre broche numérique ${ledPin} à vrai`, `set digital pin ${ledPin} to true`),
      category: catPins,
      summary: tr(
        `Allume la LED broche ${ledPin} lors de la séquence de démarrage.`,
        `Turns ON the LED on pin ${ledPin} during the startup blink sequence.`
      ),
      startLine: r('boot_blink_on').start,
      endLine: r('boot_blink_on').end,
    },
    boot_blink_wait_on: {
      blockId: 'boot_blink_wait_on',
      label: tr(`attendre ${blinkMs} millisecondes`, `wait ${blinkMs} millisecs`),
      category: catControl,
      summary: tr(
        `Maintient la LED allumée pendant ${blinkMs} ms au démarrage.`,
        `Keeps the LED ON for ${blinkMs} ms during startup.`
      ),
      startLine: r('boot_blink_wait_on').start,
      endLine: r('boot_blink_wait_on').end,
    },
    boot_blink_off: {
      blockId: 'boot_blink_off',
      label: tr(`mettre broche numérique ${ledPin} à faux`, `set digital pin ${ledPin} to false`),
      category: catPins,
      summary: tr(
        `Éteint la LED broche ${ledPin} lors de la séquence de démarrage.`,
        `Turns OFF the LED on pin ${ledPin} during the startup blink sequence.`
      ),
      startLine: r('boot_blink_off').start,
      endLine: r('boot_blink_off').end,
    },
    boot_blink_wait_off: {
      blockId: 'boot_blink_wait_off',
      label: tr(`attendre ${blinkMs} millisecondes`, `wait ${blinkMs} millisecs`),
      category: catControl,
      summary: tr(
        `Maintient la LED éteinte pendant ${blinkMs} ms entre deux flashs.`,
        `Keeps the LED OFF for ${blinkMs} ms between startup flashes.`
      ),
      startLine: r('boot_blink_wait_off').start,
      endLine: r('boot_blink_wait_off').end,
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
      label: tr(
        'écrire « QliiC » à x 0 y 8 inversé faux taille 2',
        'write "QliiC" at x 0 y 8 inverse false scale 2'
      ),
      category: catOled,
      summary: tr(
        'Affiche « QliiC » en taille 2 sur l’écran OLED après les 3 clignotements de démarrage.',
        'Displays "QliiC" at scale 2 on the OLED screen after the 3 startup LED blinks.'
      ),
      startLine: r('boot_write_qliic').start,
      endLine: r('boot_write_qliic').end,
    },
    boot_wait_qliic: {
      blockId: 'boot_wait_qliic',
      label: tr(
        `attendre ${splashWaitMs} millisecondes (${splashWaitMs / 1000} s)`,
        `wait ${splashWaitMs} millisecs (${splashWaitMs / 1000} s)`
      ),
      category: catControl,
      summary: tr(
        `Laisse le logo « QliiC » affiché pendant ${splashWaitMs / 1000} secondes.`,
        `Keeps the "QliiC" splash displayed for ${splashWaitMs / 1000} seconds.`
      ),
      startLine: r('boot_wait_qliic').start,
      endLine: r('boot_wait_qliic').end,
    },
    boot_clear_qliic: {
      blockId: 'boot_clear_qliic',
      label: tr('OLED Graphics : effacer (OLEDclear)', 'OLED Graphics: clear (OLEDclear)'),
      category: catOled,
      summary: tr(
        'Efface « QliiC » avant d’afficher le message de bienvenue avec le nom.',
        'Clears "QliiC" before displaying the personalized greeting message.'
      ),
      startLine: r('boot_clear_qliic').start,
      endLine: r('boot_clear_qliic').end,
    },
    boot_write_bonjour: {
      blockId: 'boot_write_bonjour',
      label: tr(
        `écrire (joindre « Bonjour  » « ${displayName} ») à x 0 y 8 inversé faux taille 2`,
        `write (join "Bonjour " "${displayName}") at x 0 y 8 inverse false scale 2`
      ),
      category: catOled,
      summary: tr(
        'Objectif 1 : affiche « Bonjour » suivi de ton nom en taille 2 sur l’écran OLED.',
        'Objective 1: displays "Bonjour " followed by your name at scale 2 on the OLED display.'
      ),
      startLine: r('boot_write_bonjour').start,
      endLine: r('boot_write_bonjour').end,
    },
    boot_wait_bonjour: {
      blockId: 'boot_wait_bonjour',
      label: tr(
        `attendre ${splashWaitMs} millisecondes (${splashWaitMs / 1000} s)`,
        `wait ${splashWaitMs} millisecs (${splashWaitMs / 1000} s)`
      ),
      category: catControl,
      summary: tr(
        `Maintient le message « Bonjour ${displayName} » pendant ${splashWaitMs / 1000} secondes.`,
        `Holds the "Bonjour ${displayName}" greeting for ${splashWaitMs / 1000} seconds.`
      ),
      startLine: r('boot_wait_bonjour').start,
      endLine: r('boot_wait_bonjour').end,
    },
    boot_clear_bonjour: {
      blockId: 'boot_clear_bonjour',
      label: tr('OLED Graphics : effacer (OLEDclear)', 'OLED Graphics: clear (OLEDclear)'),
      category: catOled,
      summary: tr(
        'Efface le message de bienvenue avant d’entrer dans la boucle d’affichage des capteurs.',
        'Clears the greeting screen before entering the live sensor display loop.'
      ),
      startLine: r('boot_clear_bonjour').start,
      endLine: r('boot_clear_bonjour').end,
    },
    forever_loop: {
      blockId: 'forever_loop',
      label: tr('répéter indéfiniment (Capteurs & OLED)', 'forever (Sensors & OLED)'),
      category: catControl,
      summary: tr(
        `Lit en continu le bouton (broche ${btnPin} pull-up) et le potentiomètre (broche ${potPin}) puis met à jour l’OLED.`,
        `Continuously reads the button (pin ${btnPin} pull-up) and potentiometer (pin ${potPin}), then updates the OLED.`
      ),
      startLine: r('forever_loop').start,
      endLine: r('forever_loop').end,
    },
    btn_read_pullup: {
      blockId: 'btn_read_pullup',
      label: tr(
        `si non (broche numérique ${btnPin} up) → bouton = 1 sinon bouton = 0`,
        `if not (digital pin ${btnPin} up) → bouton = 1 else bouton = 0`
      ),
      category: catPins,
      summary: tr(
        `Active le pull-up interne ('up') sur la broche ${btnPin} : met bouton à 1 lorsque pressé, sinon 0.`,
        `Enables internal pull-up ('up') on pin ${btnPin}: sets bouton to 1 when pressed, otherwise 0.`
      ),
      startLine: r('btn_read_pullup').start,
      endLine: r('btn_read_pullup').end,
    },
    pot_read: {
      blockId: 'pot_read',
      label: tr(
        `mettre potentiometre à lire broche analogique ${potPin}`,
        `set potentiometre to read analog pin ${potPin}`
      ),
      category: catPins,
      summary: tr(
        `Lit la valeur analogique du potentiomètre sur la broche ${potPin} (0–1023).`,
        `Reads the analog value of the potentiometer on pin ${potPin} (0–1023).`
      ),
      startLine: r('pot_read').start,
      endLine: r('pot_read').end,
    },
    oled_line1: {
      blockId: 'oled_line1',
      label: tr(
        `écrire (joindre « B${btnPin}:  » bouton) à x 0 y 8 inversé faux taille 2`,
        `write (join "B${btnPin}: " bouton) at x 0 y 8 inverse false scale 2`
      ),
      category: catOled,
      summary: tr(
        `Affiche l’état du bouton B${btnPin}: 0 ou 1 sur la première ligne de l’OLED en taille 2.`,
        `Displays button state B${btnPin}: 0 or 1 on OLED line 1 at scale 2.`
      ),
      startLine: r('oled_line1').start,
      endLine: r('oled_line1').end,
    },
    oled_line2: {
      blockId: 'oled_line2',
      label: tr(
        `écrire (joindre « P${potPin}:  » potentiometre «    ») à x 0 y 32 inversé faux taille 2`,
        `write (join "P${potPin}: " potentiometre "   ") at x 0 y 32 inverse false scale 2`
      ),
      category: catOled,
      summary: tr(
        `Affiche P${potPin} suivi de 3 espaces afin d’effacer les anciens chiffres quand la valeur diminue.`,
        `Displays P${potPin} with 3 trailing spaces so leftover digits are cleanly overwritten when the value drops.`
      ),
      startLine: r('oled_line2').start,
      endLine: r('oled_line2').end,
    },
    poll_wait: {
      blockId: 'poll_wait',
      label: tr('attendre 50 millisecondes', 'wait 50 millisecs'),
      category: catControl,
      summary: tr(
        'Pause de 50 ms entre deux lectures capteurs et rafraîchissements OLED.',
        '50 ms delay between sensor reads and OLED refreshes.'
      ),
      startLine: r('poll_wait').start,
      endLine: r('poll_wait').end,
    },
    led_when_started: {
      blockId: 'led_when_started',
      label: tr('Tâche 2 : au démarrage (LED)', 'Task 2: when started (LED)'),
      category: catControl,
      summary: tr(
        `Démarre la tâche parallèle qui pilote le clignotement de la LED sur la broche ${ledPin}.`,
        `Starts the parallel task that controls LED blinking on pin ${ledPin}.`
      ),
      startLine: r('led_when_started').start,
      endLine: r('led_when_started').end,
    },
    led_wait_3s: {
      blockId: 'led_wait_3s',
      label: tr(
        `attendre ${ledStartupWaitMs} millisecondes (${ledStartupWaitMs / 1000} s)`,
        `wait ${ledStartupWaitMs} millisecs (${ledStartupWaitMs / 1000} s)`
      ),
      category: catControl,
      summary: tr(
        `Attend ${ledStartupWaitMs / 1000} s pour laisser la tâche 1 terminer les ${blinkCount} clignotements de démarrage.`,
        `Waits ${ledStartupWaitMs / 1000} s so Task 1 can finish the ${blinkCount} startup LED blinks without conflict.`
      ),
      startLine: r('led_wait_3s').start,
      endLine: r('led_wait_3s').end,
    },
    led_forever: {
      blockId: 'led_forever',
      label: tr('répéter indéfiniment (LED)', 'forever (LED)'),
      category: catControl,
      summary: tr(
        `Contrôle en continu la LED broche ${ledPin} en fonction de bouton et potentiometre.`,
        `Continuously controls the LED on pin ${ledPin} based on bouton and potentiometre.`
      ),
      startLine: r('led_forever').start,
      endLine: r('led_forever').end,
    },
    led_if_btn: {
      blockId: 'led_if_btn',
      label: tr('si bouton = 1 alors clignoter sinon éteindre', 'if bouton = 1 then blink else off'),
      category: catControl,
      summary: tr(
        'Fait clignoter la LED à la cadence potentiometre ms tant que bouton = 1, sinon l’éteint.',
        'Blinks the LED at potentiometre ms intervals while bouton = 1, otherwise turns it off.'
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
    led_blink_wait_on: {
      blockId: 'led_blink_wait_on',
      label: tr('attendre potentiometre millisecondes (ON)', 'wait potentiometre millisecs (ON)'),
      category: catControl,
      summary: tr(
        'Maintient la LED allumée pendant potentiometre millisecondes.',
        'Keeps the LED ON for potentiometre milliseconds.'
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
      label: tr('attendre potentiometre millisecondes (OFF)', 'wait potentiometre millisecs (OFF)'),
      category: catControl,
      summary: tr(
        'Maintient la LED éteinte pendant potentiometre millisecondes.',
        'Keeps the LED OFF for potentiometre milliseconds.'
      ),
      startLine: r('led_blink_wait_off').start,
      endLine: r('led_blink_wait_off').end,
    },
    led_else_off: {
      blockId: 'led_else_off',
      label: tr(`mettre broche numérique ${ledPin} à faux`, `set digital pin ${ledPin} to false`),
      category: catPins,
      summary: tr(
        `Éteint la LED broche ${ledPin} lorsque le bouton n’est pas pressé.`,
        `Turns OFF the LED on pin ${ledPin} when the button is not pressed.`
      ),
      startLine: r('led_else_off').start,
      endLine: r('led_else_off').end,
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
    fileName: 'qliic-led.ubp',
  };
}
