import dhtOledWiringImg from '../assets/images/esp32_dht_oled_9v_1796067020586.jpg';
import noelWiringImg from '../assets/images/esp32_noel_9v_fixed_1796067042435.jpg';
import qliicBaseWiringImg from '../assets/images/esp32_qliic_base_9v_1796067023866.jpg';
import { Language } from '../contexts/LanguageContext';

export interface ProjectMeta {
  id: string;
  index: number;
  name: string;
  title: string;
  titleEn: string;
  summary: string;
  summaryEn: string;
  status: 'ready' | 'planned';
  hardware: string;
  hardwareEn: string;
  ubpFileName: string;
  wiringImage?: string;
  wiringAlt?: string;
  wiringAltEn?: string;
}

export function getProjectText(project: ProjectMeta, lang: Language) {
  if (lang === 'en') {
    return {
      title: project.titleEn,
      summary: project.summaryEn,
      hardware: project.hardwareEn,
      wiringAlt: project.wiringAltEn ?? `ESP32 ${project.name} wiring`,
    };
  }
  return {
    title: project.title,
    summary: project.summary,
    hardware: project.hardware,
    wiringAlt: project.wiringAlt ?? `Montage ESP32 ${project.name}`,
  };
}

export const PROJECTS: ProjectMeta[] = [
  {
    id: 'proj-1',
    index: 1,
    name: 'proj-1',
    title: 'Projet MicroBlocks 1',
    titleEn: 'MicroBlocks Project 1',
    summary:
      'Emplacement réservé pour le programme MicroBlocks, ses blocs visuels, son fichier Smalltalk .ubp et son simulateur.',
    summaryEn:
      'Reserved slot for the MicroBlocks program, visual blocks, Smalltalk .ubp file, and interactive hardware simulator.',
    status: 'planned',
    hardware: 'À définir',
    hardwareEn: 'To be defined',
    ubpFileName: 'proj-1.ubp',
  },
  {
    id: 'noel',
    index: 2,
    name: 'noel',
    title: 'Anneau RGB 7 LED, écran OLED I2C & 3 chants RTTTL',
    titleEn: '7-LED RGB Ring, I2C OLED & 3 RTTTL Christmas Carols',
    summary:
      '2 tâches parallèles : décalage d’une LED RGB qui change pour une nouvelle couleur aléatoire à chaque itération (Pin 12), affichage OLED (b: 0/1 et p: 1/2/3), et lecture RTTTL sur buzzer (Pin 4).',
    summaryEn:
      '2 parallel tasks: shifts an RGB LED with a new random color on every iteration (Pin 12), displays button state (b: 0/1) and potentiometer zone (p: 1/2/3) on I2C OLED, and plays 3 RTTTL melodies on a buzzer (Pin 4).',
    status: 'ready',
    hardware: 'Pot. Pin 34 · RGB 7 LED Pin 12 · Bouton Pin 13 · Buzzer Pin 4 · OLED I2C',
    hardwareEn: 'Pot. Pin 34 · 7-LED RGB Pin 12 · Button Pin 13 · Buzzer Pin 4 · I2C OLED',
    ubpFileName: 'noel.ubp',
    wiringImage: noelWiringImg,
    wiringAlt:
      'Montage ESP32 branché sur breadboard avec pile 9 V, relié par câbles Dupont à un anneau 7 LED RGB, un écran OLED I2C affichant b: 0 et p: 1, un potentiomètre, un bouton poussoir et un buzzer piézo',
    wiringAltEn:
      'ESP32 mounted on a breadboard powered by a 9V battery, wired with Dupont jumpers to a 7-LED RGB ring, I2C OLED showing b: 0 and p: 1, potentiometer, push button, and piezo buzzer',
  },
  {
    id: 'qliic-led',
    index: 3,
    name: 'qliic-led',
    title: 'Projet QLIIC-LED : Nom sur OLED, capteurs B13/P34 & LED',
    titleEn: 'Projet QLIIC-LED: Startup Name on OLED, B13/P34 Sensors & LED',
    summary:
      'Clignote 3× la LED Pin 2, affiche « QliiC » puis « Bonjour » avec son nom en taille 2 sur l’OLED, lit en continu B13 (pull-up) et P34, et contrôle la vitesse de clignotement de la LED avec le potentiomètre.',
    summaryEn:
      'Blinks LED Pin 2 three times, displays "QliiC" then "Bonjour" with your name at scale 2 on the OLED, continuously reads B13 (pull-up) and P34, and controls LED blink speed with the potentiometer.',
    status: 'ready',
    hardware: 'LED Pin 2 · OLED I2C · Bouton Pin 13 (pull-up) · Pot. Pin 34',
    hardwareEn: 'LED Pin 2 · I2C OLED · Button Pin 13 (pull-up) · Pot. Pin 34',
    ubpFileName: 'qliic-led.ubp',
    wiringImage: qliicBaseWiringImg,
    wiringAlt:
      'Montage ESP32 qliic-led branché sur breadboard avec pile 9 V, relié par câbles Dupont à un écran OLED I2C, un potentiomètre, un bouton poussoir et une LED bleue',
    wiringAltEn:
      'ESP32 qliic-led mounted on a breadboard powered by a 9V battery, wired with Dupont jumpers to an I2C OLED display, potentiometer, push button, and blue LED',
  },
  {
    id: 'dht-oled',
    index: 4,
    name: 'dht-oled',
    title: 'Station DHT20, OLED I2C, graphique Pin 123 & BLE',
    titleEn: 'DHT20 Station, I2C OLED, Pin 123 Graph & BLE',
    summary:
      'Affichage température/humidité sur SSD1306 (60 s), graphique de variation 1 s via broche 123, journal horodaté 5 min et transfert Bluetooth « download ».',
    summaryEn:
      'Temperature & humidity on SSD1306 (60 s), 1 s live variation graph via Pin 123, 5-minute timestamped logger, and Bluetooth "download" line-by-line export.',
    status: 'ready',
    hardware: 'DHT20 (0x38) · OLED SSD1306 (0x3C) · Pin 123 · BLE',
    hardwareEn: 'DHT20 (0x38) · OLED SSD1306 (0x3C) · Pin 123 · BLE',
    ubpFileName: 'dht20_oled_pin123_ble_log.ubp',
    wiringImage: dhtOledWiringImg,
    wiringAlt:
      'Montage ESP32 branché sur breadboard avec alimentation par pile 9 V, relié par câbles Dupont au capteur DHT20, à l’écran OLED I2C SSD1306 et au bouton poussoir',
    wiringAltEn:
      'ESP32 mounted on a breadboard powered by a 9V battery, wired with Dupont jumpers to a DHT20 sensor, SSD1306 I2C OLED display, and push button',
  },
  ...Array.from({ length: 8 }, (_, idx): ProjectMeta => {
    const num = idx + 5;
    const id = `proj-${num}`;
    return {
      id,
      index: num,
      name: id,
      title: `Projet MicroBlocks ${num}`,
      titleEn: `MicroBlocks Project ${num}`,
      summary:
        'Emplacement réservé pour le programme MicroBlocks, ses blocs visuels, son fichier Smalltalk .ubp et son simulateur.',
      summaryEn:
        'Reserved slot for the MicroBlocks program, visual blocks, Smalltalk .ubp file, and interactive hardware simulator.',
      status: 'planned',
      hardware: 'À définir',
      hardwareEn: 'To be defined',
      ubpFileName: `${id}.ubp`,
    };
  }),
];
