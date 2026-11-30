export type TemperatureUnit = 'C' | 'F';
export type OledResolution = '128x64' | '128x32';
export type OledAddress = '0x3C' | '0x3D';
export type OledPhosphor = 'dual' | 'ice' | 'white';

export interface ProgramConfig {
  intervalSeconds: number;
  graphIntervalSeconds: number;
  logIntervalMinutes: number;
  buttonPin: number;
  unit: TemperatureUnit;
  showHumidity: boolean;
  oledResolution: OledResolution;
  oledAddress: OledAddress;
  oledPhosphor: OledPhosphor;
  headerTitle: string;
}

export interface LogRecord {
  id: number;
  timestampSec: number;
  clockLabel: string;
  tempC: number;
  humidityPct: number;
}

export type BlockId =
  | 'when_started'
  | 'dht20_init'
  | 'oled_init'
  | 'forever_loop'
  | 'check_button'
  | 'graph_read'
  | 'graph_push'
  | 'graph_draw'
  | 'graph_wait'
  | 'read_temp'
  | 'read_hum'
  | 'oled_clear'
  | 'oled_header'
  | 'oled_temp'
  | 'oled_hum'
  | 'oled_show'
  | 'wait_interval'
  | 'log_started'
  | 'log_loop'
  | 'log_capture'
  | 'log_append'
  | 'log_wait'
  | 'ble_when_download'
  | 'ble_send_header'
  | 'ble_for_each'
  | 'ble_send_line'
  | 'ble_send_end';

export type UbpModuleKey = 'all' | 'main' | 'dht20' | 'oled' | 'ble' | 'strings';

export interface BlockLineMapping {
  blockId: BlockId;
  label: string;
  category:
    | 'Contrôle'
    | 'Capteur DHT20'
    | 'Écran OLED'
    | 'Variables'
    | 'Broches / Entrées'
    | 'Bluetooth BLE';
  summary: string;
  startLine: number;
  endLine: number;
}

export interface GeneratedUbp {
  fullSource: string;
  sections: Record<
    Exclude<UbpModuleKey, 'all'>,
    { title: string; startLine: number; endLine: number; content: string }
  >;
  blockMappings: Record<BlockId, BlockLineMapping>;
  totalLines: number;
  fileName: string;
}
