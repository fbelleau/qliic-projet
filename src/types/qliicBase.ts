export type QliicOledAddress = '0x3C' | '0x3D';

export type QliicBootPhase = 'led_blink' | 'splash_qliic' | 'splash_bonjour' | 'running';

export interface QliicBaseConfig {
  buttonPin: number;
  potPin: number;
  ledPin: number;
  oledAddress: QliicOledAddress;
  userName: string;
  blinkCount: number;
  blinkMs: number;
  splashWaitMs: number;
  ledStartupWaitMs: number;
}

export type QliicBlockId =
  | 'when_started'
  | 'program_comment'
  | 'boot_blink_repeat'
  | 'boot_blink_on'
  | 'boot_blink_wait_on'
  | 'boot_blink_off'
  | 'boot_blink_wait_off'
  | 'oled_init'
  | 'boot_write_qliic'
  | 'boot_wait_qliic'
  | 'boot_clear_qliic'
  | 'boot_write_bonjour'
  | 'boot_wait_bonjour'
  | 'boot_clear_bonjour'
  | 'forever_loop'
  | 'btn_read_pullup'
  | 'pot_read'
  | 'oled_line1'
  | 'oled_line2'
  | 'poll_wait'
  | 'led_when_started'
  | 'led_wait_3s'
  | 'led_forever'
  | 'led_if_btn'
  | 'led_blink_on'
  | 'led_blink_wait_on'
  | 'led_blink_off'
  | 'led_blink_wait_off'
  | 'led_else_off';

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
