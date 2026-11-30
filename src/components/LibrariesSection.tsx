import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { MICROBLOCKS_LIBRARIES } from '../lib/ubpGenerator';
import { OledAddress, OledResolution } from '../types/microblocks';
import dhtOledWiringImg from '../assets/images/esp32_dht_oled_9v_1796067020586.jpg';

interface LibrariesSectionProps {
  oledAddress: OledAddress;
  oledResolution: OledResolution;
  buttonPin: number;
}

const LIBRARIES_EN: Record<
  'dht20' | 'oled' | 'ble' | 'strings',
  {
    name: string;
    category: string;
    i2cAddress?: string;
    summary: string;
    blocks: Record<string, { specType: string; description: string }>;
  }
> = {
  dht20: {
    name: 'DHT20 (I2C Sensor)',
    category: 'Input / Sensors',
    i2cAddress: '0x38 (56 dec.)',
    summary:
      'I2C driver for the DHT20 / AHT20 sensor using native MicroBlocks primitives ([sensors:i2cWrite] and [sensors:i2cRead]) with overflow-safe 31-bit integer math.',
    blocks: {
      dht20_init: {
        specType: 'Command',
        description: 'Checks the status register (0x71) and calibrates the sensor on startup.',
      },
      dht20_temperature_x10: {
        specType: 'Reporter',
        description: 'Triggers a reading (0xAC 0x33 0x00), waits 80 ms, and returns temperature in tenths of °C.',
      },
      dht20_humidity: {
        specType: 'Reporter',
        description: 'Extracts the 20-bit relative humidity value from the latest I2C frame (0 to 100%).',
      },
      dht20_format_dec: {
        specType: 'Reporter',
        description: 'Converts a tenths integer (e.g. 224) into a readable string like "22.4".',
      },
    },
  },
  oled: {
    name: 'OLED Graphics (SSD1306 I2C)',
    category: 'Output / Display',
    i2cAddress: '0x3C (60 dec.) or 0x3D (61 dec.)',
    summary:
      'Monochrome SSD1306 I2C OLED display driver (128×64 or 128×32) with framebuffer, 5×7 font rendering, Bresenham line drawing, and auto-scaled variation graphing.',
    blocks: {
      OLEDInit_I2C: {
        specType: 'Command',
        description: 'Sends the SSD1306 init sequence and allocates the graphics framebuffer.',
      },
      OLEDwrite: {
        specType: 'Command',
        description: 'Draws a text string (5×7 font) at pixel coordinates (x, y).',
      },
      OLEDDrawGraph: {
        specType: 'Command',
        description: 'Plots the temperature variation curve from the history list.',
      },
      OLEDShowGDBuffer: {
        specType: 'Command',
        description: 'Flushes the full framebuffer to the OLED over I2C in 16-byte chunks.',
      },
    },
  },
  ble: {
    name: 'BLE Transfer (Bluetooth UART)',
    category: 'Communication / Wireless',
    i2cAddress: 'BLE Nordic UART',
    summary:
      'Timestamped CSV logging and line-by-line Bluetooth transfer triggered by the "download" message over MicroBlocks native BLE broadcast.',
    blocks: {
      ble_format_record: {
        specType: 'Reporter',
        description: 'Builds a timestamped CSV line "timestamp_s,temp,hum" ready to archive.',
      },
      ble_send_line: {
        specType: 'Command',
        description: 'Sends a single line over Bluetooth (sendBroadcast) with a 50 ms pacing delay.',
      },
    },
  },
  strings: {
    name: 'Strings (Text Helpers)',
    category: 'Data / Text',
    summary:
      'Text concatenation helpers built on the VM primitive [data:join] to compose OLED rows and CSV frames.',
    blocks: {
      str_join2: {
        specType: 'Reporter',
        description: 'Concatenates two text fragments or numbers.',
      },
      str_join3: {
        specType: 'Reporter',
        description: 'Joins a label, measured value, and unit (e.g. "Temp: 22.4 C").',
      },
    },
  },
};

export const LibrariesSection: React.FC<LibrariesSectionProps> = ({
  oledAddress,
  oledResolution,
  buttonPin,
}) => {
  const { isEn, t } = useLanguage();
  const oledAddrDec = oledAddress === '0x3D' ? 61 : 60;

  return (
    <div className="space-y-10">
      {/* Libraries Section */}
      <section id="bibliotheques" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              {t('Bibliothèques nécessaires intégrées', 'Embedded Required Libraries')}
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              {t(
                'Les bibliothèques ci-dessous sont directement incluses dans le fichier ',
                'The libraries below are embedded directly inside the '
              )}
              <span className="font-mono text-slate-800">.ubp</span>
              {t(
                ' : glissez-le dans MicroBlocks IDE pour charger tout le programme et ses blocs personnalisés d’un seul coup.',
                ' file: drag it into MicroBlocks IDE to load the entire program and all custom blocks in one step.'
              )}
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500 tabular-nums">
            {t('4 modules · 12 blocs exportés', '4 modules · 12 exported blocks')}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {MICROBLOCKS_LIBRARIES.map((lib, idx) => {
            const enLib = LIBRARIES_EN[lib.id];
            const libName = isEn ? enLib.name : lib.name;
            const libCategory = isEn ? enLib.category : lib.category;
            const libI2c = isEn ? enLib.i2cAddress : lib.i2cAddress;
            const libSummary = isEn ? enLib.summary : lib.summary;

            return (
              <article
                key={lib.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                    <span>
                      0{idx + 1}. {libCategory}
                    </span>
                    {libI2c && <span className="font-mono text-slate-700">{libI2c}</span>}
                  </div>

                  <h3 className="text-base font-bold text-slate-900">{libName}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{libSummary}</p>

                  <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                    {lib.blocks.map((blk) => {
                      const enBlk = enLib.blocks[blk.smalltalkName];
                      return (
                        <div key={blk.smalltalkName}>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-900">
                              {blk.smalltalkName}
                            </span>
                            <span className="text-[11px] text-slate-500 shrink-0">
                              {isEn && enBlk ? enBlk.specType : blk.specType}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                            {isEn && enBlk ? enBlk.description : blk.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Hardware I2C Wiring & Deployment */}
      <section
        id="cablage-i2c"
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <figure className="lg:col-span-6 space-y-2.5">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video">
              <img
                src={dhtOledWiringImg}
                alt={t(
                  `Montage ESP32 sur breadboard alimenté par pile 9 V, relié par câbles Dupont au capteur DHT20, à l’écran OLED I2C ${oledResolution} et au bouton poussoir Pin ${buttonPin}`,
                  `ESP32 on breadboard powered by a 9V battery, wired with Dupont jumpers to a DHT20 sensor, ${oledResolution} I2C OLED display, and Pin ${buttonPin} push button`
                )}
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-slate-500 leading-relaxed">
              {t(
                'Montage ESP32 branché sur breadboard avec alimentation par ',
                'ESP32 mounted on a breadboard powered by a '
              )}
              <span className="font-mono text-slate-700">{t('pile 9 V', '9V battery')}</span>
              {t(' et câbles Dupont : capteur ', ' with Dupont wires: ')}
              <span className="font-mono text-slate-700">DHT20</span> (I2C 0x38),{' '}
              {t('écran ', 'display ')}
              <span className="font-mono text-slate-700">OLED {oledResolution}</span> ({oledAddress})
              {t(' et bouton poussoir (broche ', ' and push button (Pin ')}
              <span className="font-mono text-slate-700">{buttonPin}</span>).
            </figcaption>
          </figure>

          <div className="lg:col-span-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              {t(
                `Câblage matériel (Bus I2C + Bouton Pin ${buttonPin})`,
                `Hardware Wiring (I2C Bus + Pin ${buttonPin} Button)`
              )}
            </h2>
            <p className="text-sm text-slate-600">
              {t('Le DHT20 et l’OLED partagent le bus I2C (', 'The DHT20 and OLED share the I2C bus (')}
              <span className="font-mono text-slate-800">SDA</span> /{' '}
              <span className="font-mono text-slate-800">SCL</span>
              {t(
                ') et le bouton poussoir déclenche le graphique sur la broche numérique ',
                ') and the push button triggers the graph on digital Pin '
              )}
              <span className="font-mono text-slate-800">{buttonPin}</span>.
            </p>

            <div className="overflow-x-auto pt-1">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4 font-semibold">{t('Signal', 'Signal')}</th>
                    <th className="py-2 pr-4 font-semibold">DHT20 (0x38 / 56)</th>
                    <th className="py-2 font-semibold">
                      OLED {oledResolution} ({oledAddress} / {oledAddrDec})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                  <tr>
                    <td className="py-2 pr-4 font-semibold text-red-700">VCC</td>
                    <td className="py-2 pr-4">{t('Broche 1 (VDD 3.3V)', 'Pin 1 (VDD 3.3V)')}</td>
                    <td className="py-2">VCC (3.3V)</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-semibold text-sky-700">SDA</td>
                    <td className="py-2 pr-4">{t('Broche 2 (SDA)', 'Pin 2 (SDA)')}</td>
                    <td className="py-2">SDA</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-semibold text-slate-700">GND</td>
                    <td className="py-2 pr-4">{t('Broche 3 (GND)', 'Pin 3 (GND)')}</td>
                    <td className="py-2">GND</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-semibold text-amber-700">SCL</td>
                    <td className="py-2 pr-4">{t('Broche 4 (SCL)', 'Pin 4 (SCL)')}</td>
                    <td className="py-2">SCL</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-semibold text-cyan-800">Pin {buttonPin}</td>
                    <td colSpan={2} className="py-2">
                      {t(
                        'Bouton poussoir vers 3.3V (résistance pull-down 10 kΩ vers GND)',
                        'Push button to 3.3V (10 kΩ pull-down resistor to GND)'
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-200 space-y-3">
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {t('Charger le programme dans MicroBlocks', 'Load the Program in MicroBlocks')}
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm text-slate-600">
            <li>
              <span className="font-semibold text-slate-900 block mb-1">
                {t('01. Télécharger le fichier .ubp', '01. Download the .ubp file')}
              </span>
              {t('Cliquez sur ', 'Click ')}
              <span className="font-medium text-slate-800">
                {t('Télécharger .ubp', 'Download .ubp')}
              </span>
              {t(
                ' pour récupérer le fichier Smalltalk complet.',
                ' to save the complete Smalltalk program.'
              )}
            </li>
            <li>
              <span className="font-semibold text-slate-900 block mb-1">
                {t('02. Ouvrir microblocks.fun', '02. Open microblocks.fun')}
              </span>
              {t(
                'Connectez votre carte ESP32 (ou RP2040 / micro:bit v2) en USB dans MicroBlocks IDE.',
                'Connect your ESP32 (or RP2040 / micro:bit v2) board via USB in MicroBlocks IDE.'
              )}
            </li>
            <li>
              <span className="font-semibold text-slate-900 block mb-1">
                {t('03. Glisser-déposer le fichier', '03. Drag and drop the file')}
              </span>
              {t(
                'MicroBlocks reconstruit immédiatement les blocs visuels et les bibliothèques ',
                'MicroBlocks immediately reconstructs the visual blocks and the '
              )}
              <span className="font-mono text-slate-800">DHT20</span>,{' '}
              <span className="font-mono text-slate-800">OLED Graphics</span>,{' '}
              <span className="font-mono text-slate-800">BLE Transfer</span>{' '}
              {t('et', 'and')} <span className="font-mono text-slate-800">Strings</span>
              {isEn ? ' libraries.' : '.'}
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
};
