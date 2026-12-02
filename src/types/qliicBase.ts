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
  | 'program_comment'
  | 'boot_pret_false'
  | 'oled_init'
  | 'boot_write_qliic'
  | 'boot_write_ble'
  | 'boot_wait_3s'
  | 'boot_oled_clear'
  | 'boot_pret_true'
  | 'forever_loop'
  | 'btn_read_pullup'
  | 'pot_read'
  | 'oled_line1'
  | 'oled_line2'
  | 'poll_wait'
  | 'led_when_started'
  | 'led_init_off'
  | 'led_wait_ready'
  | 'led_forever'
  | 'led_if_btn'
  | 'led_blink_on'
  | 'led_if_pot'
  | 'led_blink_wait_on'
  | 'led_blink_off'
  | 'led_blink_wait_off'
  | 'led_else_wait_pot'
  | 'led_else_off'
  | 'led_else_wait_btn';

export type QliicModuleKey = 'all' | 'main' | 'oled';

export interface QliicBlockLineMapping {
  blockId: QliicBlockId;
  label: string;
  category: string;
  summary: string;
  startLine: number;
  endLine: number;
}

export interface GeneratedQliicUbp {
  fullSource: string;
  scriptsSource: string;
  sections: Record<
    Exclude<QliicModuleKey, 'all'>,
    { title: string; startLine: number; endLine: number; content: string }
  >;
  blockMappings: Record<QliicBlockId, QliicBlockLineMapping>;
  totalLines: number;
  fileName: string;
}
