import dhtOledWiringImg from '../assets/images/esp32_dht_oled_9v_1796067020586.jpg';
import noelWiringImg from '../assets/images/esp32_noel_9v_fixed_1796067042435.jpg';
import qliicBaseWiringImg from '../assets/images/esp32_qliic_base_9v_1796067023866.jpg';

export interface ProjectMeta {
  id: string;
  index: number;
  name: string;
  title: string;
  summary: string;
  status: 'ready' | 'planned';
  hardware: string;
  ubpFileName: string;
  wiringImage?: string;
  wiringAlt?: string;
}

export const PROJECTS: ProjectMeta[] = [
  {
    id: 'dht-oled',
    index: 1,
    name: 'dht-oled',
    title: 'Station DHT20, OLED I2C, graphique Pin 123 & BLE',
    summary:
      'Affichage température/humidité sur SSD1306 (60 s), graphique de variation 1 s via broche 123, journal horodaté 5 min et transfert Bluetooth « download ».',
    status: 'ready',
    hardware: 'DHT20 (0x38) · OLED SSD1306 (0x3C) · Pin 123 · BLE',
    ubpFileName: 'dht20_oled_pin123_ble_log.ubp',
    wiringImage: dhtOledWiringImg,
    wiringAlt:
      'Montage ESP32 branché sur breadboard avec alimentation par pile 9 V, relié par câbles Dupont au capteur DHT20, à l’écran OLED I2C SSD1306 et au bouton poussoir',
  },
  {
    id: 'noel',
    index: 2,
    name: 'noel',
    title: 'Anneau RGB 7 LED, écran OLED I2C & 3 chants RTTTL',
    summary:
      '2 tâches parallèles : décalage d’une LED RGB aléatoire chaque seconde (Pin 12), affichage OLED de l’état bouton (b: 0/1) et potentiomètre (p: 1/2/3), et lecture RTTTL sur buzzer (Pin 4).',
    status: 'ready',
    hardware: 'Pot. Pin 34 · RGB 7 LED Pin 12 · Bouton Pin 13 · Buzzer Pin 4 · OLED I2C',
    ubpFileName: 'noel.ubp',
    wiringImage: noelWiringImg,
    wiringAlt:
      'Montage ESP32 branché sur breadboard avec pile 9 V, relié par câbles Dupont à un anneau 7 LED RGB, un écran OLED I2C affichant b: 0 et p: 1, un potentiomètre, un bouton poussoir et un buzzer piézo',
  },
  {
    id: 'qliic-base',
    index: 3,
    name: 'qliic-base',
    title: 'QliiC : ID BLE (30 s), B13 pull-up, P34 & LED clignotante',
    summary:
      'Affiche QliiC + ID Bluetooth 3 lettres pendant 30 s, puis en continu B13: 0/1 (pull-up interne) et P34: 0–1024 sur OLED, avec clignotement LED Pin 2 en ms selon P34 quand B13 est pressé.',
    status: 'ready',
    hardware: 'Bouton Pin 13 (pull-up) · Pot. Pin 34 · LED Pin 2 · OLED I2C · BLE',
    ubpFileName: 'qliic-base.ubp',
    wiringImage: qliicBaseWiringImg,
    wiringAlt:
      'Montage ESP32 qliic-base branché sur breadboard avec pile 9 V, relié par câbles Dupont à un écran OLED I2C, un potentiomètre, un bouton poussoir et une LED bleue',
  },
  ...Array.from({ length: 9 }, (_, idx): ProjectMeta => {
    const num = idx + 4;
    const id = `proj-${num}`;
    return {
      id,
      index: num,
      name: id,
      title: `Projet MicroBlocks ${num}`,
      summary:
        'Emplacement réservé pour le programme MicroBlocks, ses blocs visuels, son fichier Smalltalk .ubp et son simulateur.',
      status: 'planned',
      hardware: 'À définir',
      ubpFileName: `${id}.ubp`,
    };
  }),
];
