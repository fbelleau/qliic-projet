export type QliicOledAddress = '0x3C' | '0x3D';

export interface QliicBaseConfig {
  buttonPin: number;
  potPin: number;
  ledPin: number;
  oledAddress: QliicOledAddress;
  startupWaitSeconds: number;
  bleId: string;
}

export type QliicBlockId =
  | 'when_started'
  | 'oled_init'
  | 'boot_ble_id'
  | 'boot_oled_show'
  | 'boot_wait_30s'
  | 'forever_loop'
  | 'btn_read_pullup'
  | 'pot_read'
  | 'oled_clear'
  | 'oled_line1'
  | 'oled_line2'
  | 'oled_show'
  | 'poll_wait'
  | 'led_when_started'
  | 'led_wait_ready'
  | 'led_forever'
  | 'led_if_btn'
  | 'led_blink_on'
  | 'led_blink_wait_on'
  | 'led_blink_off'
  | 'led_blink_wait_off';

export type QliicModuleKey = 'all' | 'main' | 'oled' | 'ble';

export interface QliicBlockLineMapping {
  blockId: QliicBlockId;
  label: string;
  category: 'Contrôle' | 'Écran OLED' | 'Variables' | 'Broches / Sorties' | 'Bluetooth BLE';
  summary: string;
  startLine: number;
  endLine: number;
}

export interface GeneratedQliicUbp {
  fullSource: string;
  sections: Record<
    Exclude<QliicModuleKey, 'all'>,
    { title: string; startLine: number; endLine: number; content: string }
  >;
  blockMappings: Record<QliicBlockId, QliicBlockLineMapping>;
  totalLines: number;
  fileName: string;
}
