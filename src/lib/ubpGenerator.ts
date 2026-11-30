import {
  BlockId,
  BlockLineMapping,
  GeneratedUbp,
  ProgramConfig,
} from '../types/microblocks';

export const DEFAULT_CONFIG: ProgramConfig = {
  intervalSeconds: 60,
  graphIntervalSeconds: 1,
  logIntervalMinutes: 5,
  buttonPin: 123,
  unit: 'C',
  showHumidity: true,
  oledResolution: '128x64',
  oledAddress: '0x3C',
  oledPhosphor: 'dual',
  headerTitle: 'TEMP DHT20',
};

export interface LibrarySpec {
  id: 'dht20' | 'oled' | 'ble' | 'strings';
  name: string;
  category: string;
  i2cAddress?: string;
  summary: string;
  blocks: Array<{
    signature: string;
    specType: 'Commande' | 'Rapporteur';
    smalltalkName: string;
    description: string;
  }>;
}

export const MICROBLOCKS_LIBRARIES: LibrarySpec[] = [
  {
    id: 'dht20',
    name: 'DHT20 (Capteur I2C)',
    category: 'Entrée / Capteurs',
    i2cAddress: '0x38 (56 déc.)',
    summary:
      'Pilote I2C du capteur DHT20 / AHT20 utilisant les primitives natives MicroBlocks ([sensors:i2cWrite] et [sensors:i2cRead]) avec calcul entier 31 bits sans débordement.',
    blocks: [
      {
        signature: 'initialiser DHT20',
        specType: 'Commande',
        smalltalkName: 'dht20_init',
        description: 'Vérifie le registre d’état (0x71) et calibre le capteur au démarrage.',
      },
      {
        signature: 'DHT20 température (°C ×10)',
        specType: 'Rapporteur',
        smalltalkName: 'dht20_temperature_x10',
        description: 'Déclenche une mesure (0xAC 0x33 0x00), attend 80 ms et renvoie la température en dixièmes de °C.',
      },
      {
        signature: 'DHT20 humidité (%)',
        specType: 'Rapporteur',
        smalltalkName: 'dht20_humidity',
        description: 'Extrait les 20 bits d’humidité relative de la dernière trame I2C (0 à 100 %).',
      },
      {
        signature: 'formater dixièmes _',
        specType: 'Rapporteur',
        smalltalkName: 'dht20_format_dec',
        description: 'Convertit un entier en dixièmes (ex. 224) en chaîne lisible « 22.4 ».',
      },
    ],
  },
  {
    id: 'oled',
    name: 'OLED Graphics (SSD1306 I2C)',
    category: 'Sortie / Affichage',
    i2cAddress: '0x3C (60 déc.) ou 0x3D (61 déc.)',
    summary:
      'Pilote d’écran OLED monochrome I2C SSD1306 (128×64 ou 128×32) avec tampon graphique, texte 5×7, tracé de lignes Bresenham et courbe de variation auto-ajustée.',
    blocks: [
      {
        signature: 'initialiser OLED I2C adr _ largeur _ hauteur _',
        specType: 'Commande',
        smalltalkName: 'OLEDInit_I2C',
        description: 'Envoie la séquence SSD1306 et alloue le tampon graphique.',
      },
      {
        signature: 'OLED écrire _ à x _ y _ inversé _',
        specType: 'Commande',
        smalltalkName: 'OLEDwrite',
        description: 'Trace une chaîne de caractères (police 5×7) aux coordonnées (x, y).',
      },
      {
        signature: 'OLED tracer graphique _ y _ hauteur _',
        specType: 'Commande',
        smalltalkName: 'OLEDDrawGraph',
        description: 'Trace la courbe de variation de température depuis la liste historique.',
      },
      {
        signature: 'afficher tampon OLED',
        specType: 'Commande',
        smalltalkName: 'OLEDShowGDBuffer',
        description: 'Transfère le tampon complet vers l’OLED via I2C par paquets de 16 octets.',
      },
    ],
  },
  {
    id: 'ble',
    name: 'BLE Transfer (Bluetooth UART)',
    category: 'Communication / Sans-fil',
    i2cAddress: 'BLE Nordic UART',
    summary:
      'Bibliothèque d’enregistrement CSV horodaté et de transfert Bluetooth ligne par ligne sur réception du message « download » via le canal broadcast BLE natif de MicroBlocks.',
    blocks: [
      {
        signature: 'BLE formater ligne ts _ temp _ hum _',
        specType: 'Rapporteur',
        smalltalkName: 'ble_format_record',
        description: 'Construit une ligne CSV horodatée « timestamp_s,temp,hum » prête à archiver.',
      },
      {
        signature: 'BLE envoyer ligne _',
        specType: 'Commande',
        smalltalkName: 'ble_send_line',
        description: 'Transmet une ligne unique sur le canal Bluetooth (sendBroadcast) avec temporisation 50 ms.',
      },
    ],
  },
  {
    id: 'strings',
    name: 'Strings (Chaînes de texte)',
    category: 'Données / Texte',
    summary:
      'Blocs d’assemblage de texte basés sur la primitive VM [data:join] pour construire les lignes OLED et les trames CSV.',
    blocks: [
      {
        signature: 'joindre _ et _',
        specType: 'Rapporteur',
        smalltalkName: 'str_join2',
        description: 'Concatène deux fragments de texte ou nombres.',
      },
      {
        signature: 'joindre _ _ _',
        specType: 'Rapporteur',
        smalltalkName: 'str_join3',
        description: 'Assemble un libellé, la valeur mesurée et son unité (ex. « Temp: 22.4 C »).',
      },
    ],
  },
];

function escapeSmalltalkString(input: string): string {
  return input.replace(/'/g, "''");
}

export function generateUbpProgram(
  config: ProgramConfig,
  lang: 'fr' | 'en' = 'fr'
): GeneratedUbp {
  const isEn = lang === 'en';
  const tr = (fr: string, en: string) => (isEn ? en : fr);
  const intervalSec = Math.max(1, Math.round(config.intervalSeconds));
  const graphIntervalMs = Math.max(1, Math.round(config.graphIntervalSeconds)) * 1000;
  const logIntervalMin = Math.max(1, Math.round(config.logIntervalMinutes));
  const logIntervalMs = logIntervalMin * 60 * 1000;
  const oledAddrDec = config.oledAddress === '0x3D' ? 61 : 60;
  const oledHeight = config.oledResolution === '128x32' ? 32 : 64;
  const graphTopY = config.oledResolution === '128x32' ? 10 : 16;
  const graphHeight = config.oledResolution === '128x32' ? 20 : 46;
  const safeHeader = escapeSmalltalkString(config.headerTitle.trim() || 'TEMP DHT20');
  const unitLabel = config.unit === 'F' ? ' F' : ' C';
  const csvHeader = config.unit === 'F' ? 'timestamp_s,temp_f,hum_pct' : 'timestamp_s,temp_c,hum_pct';
  const pin = Math.max(0, Math.round(config.buttonPin));

  const vars: string[] = ['temp_x10', 'temp_txt'];
  if (config.showHumidity) vars.push('hum_pct');
  vars.push('historique', 'journal', 'att', 'ts_sec', 'log_t', 'log_h', 'ligne');

  const mainLines: string[] = [];
  const lineMarks: Partial<Record<BlockId, { start: number; end: number }>> = {};

  const pushMain = (line: string, blockId?: BlockId) => {
    const lineNum = mainLines.length + 1;
    mainLines.push(line);
    if (blockId) {
      if (!lineMarks[blockId]) {
        lineMarks[blockId] = { start: lineNum, end: lineNum };
      } else {
        lineMarks[blockId]!.end = lineNum;
      }
    }
  };

  const tempReadExpr =
    config.unit === 'F'
      ? '((((dht20_temperature_x10) * 9) / 5) + 320)'
      : '(dht20_temperature_x10)';

  pushMain('module main');
  pushMain("author 'MicroBlocks'");
  pushMain('version 1 0');
  pushMain(
    `description 'Affiche la température DHT20 sur OLED (${intervalSec} s), graphique 1 s via broche ${pin}, enregistre temp/hum toutes les ${logIntervalMin} min avec timestamp et transfère en Bluetooth sur message download.'`
  );
  pushMain(`variables ${vars.join(' ')}`);
  pushMain('');

  // Script 1: OLED Display + Pin 123 Graph
  pushMain('script 50 50 {');
  pushMain('whenStarted', 'when_started');
  pushMain('dht20_init', 'dht20_init');
  pushMain(`OLEDInit_I2C ${oledAddrDec} 128 ${oledHeight}`, 'oled_init');
  pushMain("historique = ('[data:makeList]')", 'oled_init');
  pushMain("journal = ('[data:makeList]')", 'oled_init');
  pushMain('forever {', 'forever_loop');
  pushMain(`  if (digitalReadOp ${pin}) {`, 'check_button');
  pushMain(`    temp_x10 = ${tempReadExpr}`, 'graph_read');
  pushMain('    temp_txt = (dht20_format_dec temp_x10)', 'graph_read');
  pushMain("    '[data:addLast]' temp_x10 historique", 'graph_push');
  pushMain("    if ((size historique) > 40) { '[data:delete]' 1 historique }", 'graph_push');
  pushMain('    OLEDClear', 'graph_draw');
  pushMain(`    OLEDwrite (str_join3 'GRAPH ' temp_txt '${unitLabel}') 0 0 false`, 'graph_draw');
  pushMain(`    OLEDDrawGraph historique ${graphTopY} ${graphHeight}`, 'graph_draw');
  pushMain('    OLEDShowGDBuffer', 'graph_draw');
  pushMain(`    waitMillis ${graphIntervalMs}`, 'graph_wait');
  pushMain('  } else {', 'check_button');
  pushMain(`    temp_x10 = ${tempReadExpr}`, 'read_temp');
  pushMain('    temp_txt = (dht20_format_dec temp_x10)', 'read_temp');
  if (config.showHumidity) {
    pushMain('    hum_pct = (dht20_humidity)', 'read_hum');
  }
  pushMain('    OLEDClear', 'oled_clear');
  if (config.oledResolution === '128x64') {
    pushMain(`    OLEDwrite '${safeHeader}' 0 0 false`, 'oled_header');
    pushMain(`    OLEDwrite (str_join3 'Temp: ' temp_txt '${unitLabel}') 0 24 false`, 'oled_temp');
    if (config.showHumidity) {
      pushMain(`    OLEDwrite (str_join3 'Hum:  ' hum_pct ' %') 0 44 false`, 'oled_hum');
    }
  } else {
    pushMain(`    OLEDwrite '${safeHeader}' 0 0 false`, 'oled_header');
    pushMain(`    OLEDwrite (str_join3 'T:' temp_txt '${unitLabel}') 0 12 false`, 'oled_temp');
    if (config.showHumidity) {
      pushMain(`    OLEDwrite (str_join3 'H:' hum_pct '%') 0 23 false`, 'oled_hum');
    }
  }
  pushMain('    OLEDShowGDBuffer', 'oled_show');
  pushMain('    att = 0', 'wait_interval');
  pushMain(`    repeatUntil (or (att >= ${intervalSec}) (digitalReadOp ${pin})) {`, 'wait_interval');
  pushMain('      waitMillis 1000', 'wait_interval');
  pushMain('      att += 1', 'wait_interval');
  pushMain('    }', 'wait_interval');
  pushMain('  }', 'check_button');
  pushMain('}', 'forever_loop');
  pushMain('}');
  pushMain('');

  // Script 2: 5-Minute Timestamped Logger
  pushMain('script 520 50 {');
  pushMain('whenStarted', 'log_started');
  pushMain('waitMillis 1500', 'log_started');
  pushMain('forever {', 'log_loop');
  pushMain('  ts_sec = ((millisOp) / 1000)', 'log_capture');
  pushMain(`  log_t = (dht20_format_dec ${tempReadExpr})`, 'log_capture');
  pushMain('  log_h = (dht20_humidity)', 'log_capture');
  pushMain('  ligne = (ble_format_record ts_sec log_t log_h)', 'log_append');
  pushMain("  '[data:addLast]' ligne journal", 'log_append');
  pushMain("  if ((size journal) > 288) { '[data:delete]' 1 journal }", 'log_append');
  pushMain(`  waitMillis ${logIntervalMs}`, 'log_wait');
  pushMain('}', 'log_loop');
  pushMain('}');
  pushMain('');

  // Script 3: Bluetooth BLE Download Handler (one line at a time)
  pushMain('script 520 340 {');
  pushMain("whenBroadcastReceived 'download'", 'ble_when_download');
  pushMain(`ble_send_line '${csvHeader}'`, 'ble_send_header');
  pushMain('for entree journal {', 'ble_for_each');
  pushMain('  ble_send_line entree', 'ble_send_line');
  pushMain('}', 'ble_for_each');
  pushMain("ble_send_line 'END'", 'ble_send_end');
  pushMain('}');

  const mainContent = mainLines.join('\n');

  const dht20Content = [
    "module 'DHT20' Input",
    "author 'MicroBlocks'",
    'version 1 0',
    "description 'Bibliothèque I2C pour capteur température et humidité DHT20 / AHT20 (adresse 0x38).'",
    'variables _dht20_buf _dht20_temp_raw _dht20_hum_raw',
    '',
    "  spec ' ' 'dht20_init' 'initialiser DHT20'",
    "  spec 'r' 'dht20_temperature_x10' 'DHT20 température (°C ×10)'",
    "  spec 'r' 'dht20_humidity' 'DHT20 humidité (%)'",
    "  spec 'r' 'dht20_format_dec' 'formater dixièmes _' 'num' 224",
    "  spec ' ' '_dht20_read_frame' '_dht20 lire trame I2C'",
    '',
    'to dht20_init {',
    '  _dht20_buf = (newByteArray 6)',
    '  waitMillis 100',
    "  local 'status' (i2cGet 56 113)",
    '  if ((status & 24) != 24) {',
    "    '[sensors:i2cWrite]' 56 ('[data:makeList]' 190 8 0)",
    '    waitMillis 10',
    '  }',
    '}',
    '',
    'to _dht20_read_frame {',
    "  comment 'Adresse I2C 0x38 = 56, commande de mesure 0xAC 0x33 0x00'",
    "  '[sensors:i2cWrite]' 56 ('[data:makeList]' 172 51 0)",
    '  waitMillis 80',
    '  _dht20_buf = (newByteArray 6)',
    "  '[sensors:i2cRead]' 56 _dht20_buf",
    "  comment 'Extraction 20 bits humidité (octets 2..4) et température (octets 4..6)'",
    "  local 'b1' (at 2 _dht20_buf)",
    "  local 'b2' (at 3 _dht20_buf)",
    "  local 'b3' (at 4 _dht20_buf)",
    "  local 'b4' (at 5 _dht20_buf)",
    "  local 'b5' (at 6 _dht20_buf)",
    '  _dht20_hum_raw = (((b1 << 12) | (b2 << 4)) | (b3 >> 4))',
    '  _dht20_temp_raw = ((((b3 & 15) << 16) | (b4 << 8)) | b5)',
    '}',
    '',
    'to dht20_temperature_x10 {',
    '  _dht20_read_frame',
    "  comment 'Décalage >> 4 pour rester dans les entiers signés 31 bits MicroBlocks'",
    "  local 't16' (_dht20_temp_raw >> 4)",
    '  return (((t16 * 2000) / 65536) - 500)',
    '}',
    '',
    'to dht20_humidity {',
    "  local 'h16' (_dht20_hum_raw >> 4)",
    '  return ((h16 * 100) / 65536)',
    '}',
    '',
    'to dht20_format_dec valeur_x10 {',
    "  local 'signe' ''",
    "  local 'v' valeur_x10",
    '  if (v < 0) {',
    "    signe = '-'",
    '    v = (0 - v)',
    '  }',
    "  local 'entier' (v / 10)",
    "  local 'decimale' (v % 10)",
    "  return ('[data:join]' signe entier '.' decimale)",
    '}',
  ].join('\n');

  const oledContent = [
    "module 'OLED Graphics' Output",
    "author 'MicroBlocks'",
    'version 1 0',
    "depends 'Strings'",
    "description 'Pilote I2C OLED monochrome SSD1306 (128×64 et 128×32) avec tampon graphique et tracé de courbe.'",
    'variables _oled_addr _oled_w _oled_h _oled_pages _oled_buf',
    '',
    "  spec ' ' 'OLEDInit_I2C' 'initialiser OLED I2C adr _ largeur _ hauteur _' 'num num num' 60 128 64",
    "  spec ' ' 'OLEDClear' 'effacer écran OLED'",
    "  spec ' ' 'OLEDwrite' 'OLED écrire _ à x _ y _ inversé _' 'str num num bool' 'Bonjour' 0 0 false",
    "  spec ' ' 'OLEDSetPixel' 'OLED pixel x _ y _ allumé _' 'num num bool' 0 0 true",
    "  spec ' ' 'OLEDDrawLine' 'OLED ligne x1 _ y1 _ à x2 _ y2 _' 'num num num num' 0 16 127 63",
    "  spec ' ' 'OLEDDrawGraph' 'OLED tracer graphique _ y _ hauteur _' 'auto num num' 'historique' 16 46",
    "  spec ' ' 'OLEDShowGDBuffer' 'afficher tampon OLED'",
    "  spec ' ' '_oled_cmd' '_oled envoyer commande _' 'num' 174",
    '',
    'to _oled_cmd cmd {',
    "  '[sensors:i2cWrite]' _oled_addr ('[data:makeList]' 0 cmd)",
    '}',
    '',
    'to OLEDInit_I2C addr width height {',
    '  _oled_addr = addr',
    '  _oled_w = width',
    '  _oled_h = height',
    '  _oled_pages = (height / 8)',
    '  _oled_buf = (newByteArray (width * _oled_pages))',
    '  _oled_cmd 174',
    '  _oled_cmd 213',
    '  _oled_cmd 128',
    '  _oled_cmd 168',
    '  _oled_cmd (height - 1)',
    '  _oled_cmd 211',
    '  _oled_cmd 0',
    '  _oled_cmd 64',
    '  _oled_cmd 141',
    '  _oled_cmd 20',
    '  _oled_cmd 32',
    '  _oled_cmd 0',
    '  _oled_cmd 161',
    '  _oled_cmd 200',
    '  _oled_cmd 218',
    '  if (height == 32) { _oled_cmd 2 } else { _oled_cmd 18 }',
    '  _oled_cmd 129',
    '  _oled_cmd 207',
    '  _oled_cmd 217',
    '  _oled_cmd 241',
    '  _oled_cmd 219',
    '  _oled_cmd 64',
    '  _oled_cmd 164',
    '  _oled_cmd 166',
    '  _oled_cmd 175',
    '  OLEDClear',
    '  OLEDShowGDBuffer',
    '}',
    '',
    'to OLEDClear {',
    "  atPut 'all' _oled_buf 0",
    '}',
    '',
    'to OLEDSetPixel x y on {',
    '  if (or (or (x < 0) (x >= _oled_w)) (or (y < 0) (y >= _oled_h))) { return }',
    "  local 'idx' ((((y / 8) * _oled_w) + x) + 1)",
    "  local 'mask' (1 << (y % 8))",
    "  local 'cur' (at idx _oled_buf)",
    '  if on { atPut idx _oled_buf (cur | mask) } else { atPut idx _oled_buf (cur & (255 - mask)) }',
    '}',
    '',
    'to OLEDDrawLine x0 y0 x1 y1 {',
    "  local 'dx' (absoluteValue (x1 - x0))",
    "  local 'dy' (absoluteValue (y1 - y0))",
    "  local 'sx' (if (x0 < x1) { 1 } else { -1 })",
    "  local 'sy' (if (y0 < y1) { 1 } else { -1 })",
    "  local 'err' (dx - dy)",
    '  repeatUntil false {',
    '    OLEDSetPixel x0 y0 true',
    '    if (and (x0 == x1) (y0 == y1)) { return }',
    "    local 'e2' (err * 2)",
    '    if (e2 > (0 - dy)) {',
    '      err = (err - dy)',
    '      x0 += sx',
    '    }',
    '    if (e2 < dx) {',
    '      err = (err + dx)',
    '      y0 += sy',
    '    }',
    '  }',
    '}',
    '',
    'to OLEDDrawGraph liste topY h {',
    "  local 'n' (size liste)",
    '  if (n < 1) { return }',
    "  local 'vmin' (at 1 liste)",
    "  local 'vmax' vmin",
    '  for i n {',
    "    local 'v' (at i liste)",
    '    if (v < vmin) { vmin = v }',
    '    if (v > vmax) { vmax = v }',
    '  }',
    '  if ((vmax - vmin) < 20) {',
    '    vmin = (vmin - 10)',
    '    vmax = (vmax + 10)',
    '  }',
    "  local 'span' (vmax - vmin)",
    "  local 'baseY' ((topY + h) - 1)",
    '  OLEDDrawLine 0 topY 0 baseY',
    '  OLEDDrawLine 0 baseY (_oled_w - 1) baseY',
    "  local 'prevX' 2",
    "  local 'prevY' (baseY - ((((at 1 liste) - vmin) * (h - 2)) / span))",
    '  if (n == 1) {',
    '    OLEDSetPixel prevX prevY true',
    '    return',
    '  }',
    '  for i (n - 1) {',
    "    local 'idx' (i + 1)",
    "    local 'cx' (2 + (((idx - 1) * (_oled_w - 5)) / (n - 1)))",
    "    local 'cy' (baseY - ((((at idx liste) - vmin) * (h - 2)) / span))",
    '    OLEDDrawLine prevX prevY cx cy',
    '    prevX = cx',
    '    prevY = cy',
    '  }',
    '}',
    '',
    'to OLEDwrite texte x y inverse {',
    "  comment 'Rendu texte 5x7 dans le tampon mémoire _oled_buf (page = y / 8)'",
    "  local 'page' (y / 8)",
    '  if (or (page < 0) (page >= _oled_pages)) { return }',
    "  local 'col' x",
    '  for i (size texte) {',
    "    local 'ch' (at i texte)",
    "    local 'glyph' ('[misc:shapeforChar]' ch)",
    '    for c 5 {',
    '      if (and (col >= 0) (col < _oled_w)) {',
    "        local 'bits' ((glyph >> ((c - 1) * 5)) & 31)",
    '        if inverse { bits = (bits ^ 255) }',
    '        atPut ((page * _oled_w) + col + 1) _oled_buf bits',
    '      }',
    '      col += 1',
    '    }',
    '    col += 1',
    '  }',
    '}',
    '',
    'to OLEDShowGDBuffer {',
    '  _oled_cmd 33',
    '  _oled_cmd 0',
    '  _oled_cmd (_oled_w - 1)',
    '  _oled_cmd 34',
    '  _oled_cmd 0',
    '  _oled_cmd (_oled_pages - 1)',
    "  local 'chunk' (newByteArray 17)",
    '  atPut 1 chunk 64',
    "  local 'idx' 1",
    "  local 'total' (size _oled_buf)",
    '  repeatUntil (idx > total) {',
    '    for k 16 {',
    '      if ((idx + k - 1) <= total) {',
    '        atPut (k + 1) chunk (at (idx + k - 1) _oled_buf)',
    '      }',
    '    }',
    "    '[sensors:i2cWrite]' _oled_addr chunk",
    '    idx += 16',
    '  }',
    '}',
  ].join('\n');

  const bleContent = [
    "module 'BLE Transfer' Comm",
    "author 'MicroBlocks'",
    'version 1 0',
    "description 'Formatage CSV horodaté et transfert Bluetooth (BLE UART / broadcast) une ligne à la fois sur message download.'",
    '',
    "  spec 'r' 'ble_format_record' 'BLE formater ligne ts _ temp _ hum _' 'num str num' 300 '22.4' 48",
    "  spec ' ' 'ble_send_line' 'BLE envoyer ligne _' 'str' '300,22.4,48'",
    '',
    'to ble_format_record ts tempTxt humVal {',
    "  return ('[data:join]' ts ',' tempTxt ',' humVal)",
    '}',
    '',
    'to ble_send_line texte {',
    "  comment 'Transmet une ligne sur le canal BLE Nordic UART via sendBroadcast avec pause 50 ms'",
    '  sendBroadcast texte',
    '  waitMillis 50',
    '}',
  ].join('\n');

  const stringsContent = [
    "module 'Strings' Data",
    "author 'MicroBlocks'",
    'version 1 0',
    "description 'Utilitaires de concaténation de chaînes pour affichage OLED.'",
    '',
    "  spec 'r' 'str_join2' 'joindre _ et _' 'str str' 'Temp: ' '22.4'",
    "  spec 'r' 'str_join3' 'joindre _ _ _' 'str str str' 'Temp: ' '22.4' ' C'",
    '',
    'to str_join2 a b {',
    "  return ('[data:join]' a b)",
    '}',
    '',
    'to str_join3 a b c {',
    "  return ('[data:join]' a b c)",
    '}',
  ].join('\n');

  const separator = '\n\n';
  const mainStart = 1;
  const mainEnd = mainLines.length;

  const dht20Start = mainEnd + 2;
  const dht20End = dht20Start + dht20Content.split('\n').length - 1;

  const oledStart = dht20End + 2;
  const oledEnd = oledStart + oledContent.split('\n').length - 1;

  const bleStart = oledEnd + 2;
  const bleEnd = bleStart + bleContent.split('\n').length - 1;

  const stringsStart = bleEnd + 2;
  const stringsEnd = stringsStart + stringsContent.split('\n').length - 1;

  const fullSource = [mainContent, dht20Content, oledContent, bleContent, stringsContent].join(
    separator
  );

  const makeMapping = (
    blockId: BlockId,
    label: string,
    category: BlockLineMapping['category'],
    summary: string,
    fallbackLine = 8
  ): BlockLineMapping => {
    const range = lineMarks[blockId];
    return {
      blockId,
      label,
      category,
      summary,
      startLine: range ? range.start : fallbackLine,
      endLine: range ? range.end : fallbackLine,
    };
  };

  const catControl = tr('Contrôle', 'Control');
  const catDht = tr('Capteur DHT20', 'DHT20 Sensor');
  const catOled = tr('Écran OLED', 'OLED Display');
  const catVars = tr('Variables', 'Variables');
  const catPins = tr('Broches / Entrées', 'Pins / Inputs');
  const catBle = tr('Bluetooth BLE', 'Bluetooth BLE');

  const blockMappings: Record<BlockId, BlockLineMapping> = {
    when_started: makeMapping(
      'when_started',
      tr('au démarrage (OLED)', 'when started (OLED)'),
      catControl,
      tr(
        'Démarre automatiquement la boucle d’affichage OLED à la mise sous tension.',
        'Automatically starts the OLED display loop at power-up.'
      )
    ),
    dht20_init: makeMapping(
      'dht20_init',
      tr('initialiser DHT20', 'init DHT20'),
      catDht,
      tr(
        'Vérifie le registre d’état (0x71) et calibre le capteur DHT20 à l’adresse I2C 0x38.',
        'Checks status register (0x71) and calibrates the DHT20 sensor at I2C address 0x38.'
      )
    ),
    oled_init: makeMapping(
      'oled_init',
      tr(
        `initialiser OLED (${config.oledAddress}), historique & journal`,
        `init OLED (${config.oledAddress}), history & log`
      ),
      catOled,
      tr(
        `Initialise le SSD1306 (${config.oledResolution}) et crée les listes historique (courbe 1 s) et journal (archive ${logIntervalMin} min).`,
        `Initializes the SSD1306 (${config.oledResolution}) and creates the history (1 s graph) and log (${logIntervalMin} min archive) lists.`
      )
    ),
    forever_loop: makeMapping(
      'forever_loop',
      tr('répéter indéfiniment', 'forever'),
      catControl,
      tr('Boucle principale d’affichage OLED.', 'Main OLED display loop.')
    ),
    check_button: makeMapping(
      'check_button',
      tr(`si broche numérique ${pin}`, `if digital pin ${pin}`),
      catPins,
      tr(
        `Lit le bouton sur la broche ${pin} (digitalReadOp ${pin}) : graphique 1 s si pressé, sinon affichage texte ${intervalSec} s.`,
        `Reads the button on pin ${pin} (digitalReadOp ${pin}): 1 s graph when pressed, otherwise ${intervalSec} s text display.`
      )
    ),
    graph_read: makeMapping(
      'graph_read',
      tr(`lire température DHT20 (°${config.unit})`, `read DHT20 temperature (°${config.unit})`),
      catDht,
      tr(
        'Mesure instantanée sur le bus I2C pour la courbe de variation chaque seconde.',
        'Instant I2C bus reading for the 1-second variation curve.'
      )
    ),
    graph_push: makeMapping(
      'graph_push',
      tr('ajouter temp_x10 à historique (max 40)', 'add temp_x10 to history (max 40)'),
      catVars,
      tr(
        'Ajoute la dernière température dans la fenêtre glissante du graphique OLED.',
        'Appends the latest temperature to the OLED graph sliding window.'
      )
    ),
    graph_draw: makeMapping(
      'graph_draw',
      tr('tracer graphique sur OLED + afficher tampon', 'draw graph on OLED + show buffer'),
      catOled,
      tr(
        'Efface le tampon, affiche l’en-tête GRAPH et trace la courbe avec OLEDDrawGraph.',
        'Clears the buffer, writes the GRAPH header, and plots the curve with OLEDDrawGraph.'
      )
    ),
    graph_wait: makeMapping(
      'graph_wait',
      tr(`attendre ${graphIntervalMs} ms (1 s)`, `wait ${graphIntervalMs} ms (1 s)`),
      catControl,
      tr(
        'Cadence le graphique de variation exactement chaque seconde.',
        'Paces the live variation graph at exactly one sample per second.'
      )
    ),
    read_temp: makeMapping(
      'read_temp',
      tr(`lire température DHT20 (°${config.unit})`, `read DHT20 temperature (°${config.unit})`),
      catDht,
      tr(
        'Envoie la commande 0xAC 0x33 0x00, lit la trame 20 bits I2C et formate la température.',
        'Sends 0xAC 0x33 0x00, reads the 20-bit I2C frame, and formats the temperature.'
      )
    ),
    read_hum: makeMapping(
      'read_hum',
      tr('lire humidité DHT20 (%)', 'read DHT20 humidity (%)'),
      catDht,
      tr(
        'Calcule le pourcentage d’humidité relative depuis la dernière lecture I2C.',
        'Computes the relative humidity percentage from the latest I2C reading.'
      )
    ),
    oled_clear: makeMapping(
      'oled_clear',
      tr('effacer écran OLED', 'clear OLED display'),
      catOled,
      tr('Remet le tampon graphique mémoire à zéro.', 'Resets the graphics memory buffer to zero.')
    ),
    oled_header: makeMapping(
      'oled_header',
      tr(
        `écrire en-tête « ${config.headerTitle || 'TEMP DHT20'} »`,
        `write header "${config.headerTitle || 'TEMP DHT20'}"`
      ),
      catOled,
      tr(
        'Écrit le titre sur la ligne supérieure (x=0, y=0) de l’OLED.',
        'Writes the title on the top line (x=0, y=0) of the OLED.'
      )
    ),
    oled_temp: makeMapping(
      'oled_temp',
      tr('écrire température formatée', 'write formatted temperature'),
      catOled,
      tr(
        `Concatène « Temp: », la température formatée et « °${config.unit} ».`,
        `Joins "Temp: ", the formatted temperature, and "°${config.unit}".`
      )
    ),
    oled_hum: makeMapping(
      'oled_hum',
      tr('écrire humidité (%)', 'write humidity (%)'),
      catOled,
      tr(
        'Affiche le taux d’humidité relative sur la ligne suivante.',
        'Displays the relative humidity reading on the next line.'
      )
    ),
    oled_show: makeMapping(
      'oled_show',
      tr('afficher tampon OLED', 'show OLED buffer'),
      catOled,
      tr(
        'Transfère le tampon mémoire vers l’OLED via I2C.',
        'Transfers the memory buffer to the OLED over I2C.'
      )
    ),
    wait_interval: makeMapping(
      'wait_interval',
      tr(
        `attendre ${intervalSec} s (ou appui broche ${pin})`,
        `wait ${intervalSec} s (or pin ${pin} press)`
      ),
      catControl,
      tr(
        `Attend ${intervalSec} s par pas de 1 s afin de basculer immédiatement sur le graphique lors d’un appui broche ${pin}.`,
        `Waits ${intervalSec} s in 1 s steps to switch immediately to graph mode if pin ${pin} is pressed.`
      )
    ),
    log_started: makeMapping(
      'log_started',
      tr(`au démarrage (Journal ${logIntervalMin} min)`, `when started (Log ${logIntervalMin} min)`),
      catControl,
      tr(
        'Tâche parallèle dédiée à l’enregistrement horodaté de la température et de l’humidité.',
        'Parallel task dedicated to timestamped temperature and humidity logging.'
      )
    ),
    log_loop: makeMapping(
      'log_loop',
      tr('répéter indéfiniment (enregistrement)', 'forever (logging)'),
      catControl,
      tr(
        `Boucle parallèle indépendante exécutée toutes les ${logIntervalMin} minutes.`,
        `Independent parallel loop running every ${logIntervalMin} minutes.`
      )
    ),
    log_capture: makeMapping(
      'log_capture',
      tr(
        'lire timestamp (millisOp / 1000), temp et hum',
        'read timestamp (millisOp / 1000), temp & hum'
      ),
      catDht,
      tr(
        'Capture l’horodatage en secondes depuis le démarrage avec la température et l’humidité DHT20.',
        'Captures the uptime timestamp in seconds along with DHT20 temperature and humidity.'
      )
    ),
    log_append: makeMapping(
      'log_append',
      tr('ajouter ligne CSV à journal (max 288)', 'append CSV line to log (max 288)'),
      catVars,
      tr(
        'Formate « timestamp_s,temp,hum » via ble_format_record et l’ajoute à la liste journal (24 h max).',
        'Formats "timestamp_s,temp,hum" via ble_format_record and appends it to the log list (24 h max).'
      )
    ),
    log_wait: makeMapping(
      'log_wait',
      tr(
        `attendre ${logIntervalMs.toLocaleString('fr-FR')} ms (${logIntervalMin} min)`,
        `wait ${logIntervalMs.toLocaleString('en-US')} ms (${logIntervalMin} min)`
      ),
      catControl,
      tr(
        `Met en pause la tâche d’enregistrement exactement ${logIntervalMin} minutes entre deux archives.`,
        `Pauses the logging task for exactly ${logIntervalMin} minutes between records.`
      )
    ),
    ble_when_download: makeMapping(
      'ble_when_download',
      tr('quand je reçois « download » (Bluetooth)', 'when I receive "download" (Bluetooth)'),
      catBle,
      tr(
        'Bloc chapeau déclenché dès la réception du message Bluetooth BLE « download ».',
        'Hat block triggered as soon as the "download" Bluetooth BLE message is received.'
      )
    ),
    ble_send_header: makeMapping(
      'ble_send_header',
      tr(`BLE envoyer en-tête « ${csvHeader} »`, `BLE send header "${csvHeader}"`),
      catBle,
      tr(
        'Envoie la ligne d’en-tête CSV en début de transfert Bluetooth.',
        'Sends the CSV header row at the start of the Bluetooth transfer.'
      )
    ),
    ble_for_each: makeMapping(
      'ble_for_each',
      tr('pour chaque entree dans journal', 'for each entry in log'),
      catControl,
      tr(
        'Parcourt séquentiellement tous les enregistrements stockés dans la liste journal.',
        'Iterates sequentially over every record stored in the log list.'
      )
    ),
    ble_send_line: makeMapping(
      'ble_send_line',
      tr('BLE envoyer ligne entree (1 ligne à la fois)', 'BLE send entry line (1 line at a time)'),
      catBle,
      tr(
        'Transfère chaque enregistrement CSV un par un sur Bluetooth (sendBroadcast + pause 50 ms).',
        'Transfers each CSV record one by one over Bluetooth (sendBroadcast + 50 ms pause).'
      )
    ),
    ble_send_end: makeMapping(
      'ble_send_end',
      tr('BLE envoyer « END »', 'BLE send "END"'),
      catBle,
      tr(
        'Envoie le marqueur de fin de transmission une fois toute la liste transférée.',
        'Sends the end-of-transmission marker once the full list has been transferred.'
      )
    ),
  };

  return {
    fullSource,
    sections: {
      main: { title: 'module main', startLine: mainStart, endLine: mainEnd, content: mainContent },
      dht20: {
        title: "module 'DHT20'",
        startLine: dht20Start,
        endLine: dht20End,
        content: dht20Content,
      },
      oled: {
        title: "module 'OLED Graphics'",
        startLine: oledStart,
        endLine: oledEnd,
        content: oledContent,
      },
      ble: {
        title: "module 'BLE Transfer'",
        startLine: bleStart,
        endLine: bleEnd,
        content: bleContent,
      },
      strings: {
        title: "module 'Strings'",
        startLine: stringsStart,
        endLine: stringsEnd,
        content: stringsContent,
      },
    },
    blockMappings,
    totalLines: stringsEnd,
    fileName: `dht20_oled_pin${pin}_ble_log.ubp`,
  };
}
