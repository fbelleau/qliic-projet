import React from 'react';
import { MICROBLOCKS_LIBRARIES } from '../lib/ubpGenerator';
import { OledAddress, OledResolution } from '../types/microblocks';
import dhtOledWiringImg from '../assets/images/esp32_dht_oled_9v_1796067020586.jpg';

interface LibrariesSectionProps {
  oledAddress: OledAddress;
  oledResolution: OledResolution;
  buttonPin: number;
}

export const LibrariesSection: React.FC<LibrariesSectionProps> = ({
  oledAddress,
  oledResolution,
  buttonPin,
}) => {
  const oledAddrDec = oledAddress === '0x3D' ? 61 : 60;

  return (
    <div className="space-y-10">
      {/* Libraries Section */}
      <section id="bibliotheques" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Bibliothèques nécessaires intégrées
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Les trois bibliothèques ci-dessous sont directement incluses dans le fichier{' '}
              <span className="font-mono text-slate-800">.ubp</span> : glissez-le dans MicroBlocks IDE pour charger tout le programme et ses blocs personnalisés d’un seul coup.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500 tabular-nums">
            4 modules · 12 blocs exportés
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {MICROBLOCKS_LIBRARIES.map((lib, idx) => (
            <article
              key={lib.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                  <span>
                    0{idx + 1}. {lib.category}
                  </span>
                  {lib.i2cAddress && (
                    <span className="font-mono text-slate-700">{lib.i2cAddress}</span>
                  )}
                </div>

                <h3 className="text-base font-bold text-slate-900">{lib.name}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{lib.summary}</p>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                  {lib.blocks.map((blk) => (
                    <div key={blk.smalltalkName}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-900">
                          {blk.smalltalkName}
                        </span>
                        <span className="text-[11px] text-slate-500 shrink-0">
                          {blk.specType}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                        {blk.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          ))}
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
                alt={`Montage ESP32 sur breadboard alimenté par pile 9 V, relié par câbles Dupont au capteur DHT20, à l’écran OLED I2C ${oledResolution} et au bouton poussoir Pin ${buttonPin}`}
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-slate-500 leading-relaxed">
              Montage ESP32 branché sur breadboard avec alimentation par{' '}
              <span className="font-mono text-slate-700">pile 9 V</span> et câbles Dupont : capteur{' '}
              <span className="font-mono text-slate-700">DHT20</span> (I2C 0x38), écran{' '}
              <span className="font-mono text-slate-700">OLED {oledResolution}</span> ({oledAddress})
              et bouton poussoir (broche <span className="font-mono text-slate-700">{buttonPin}</span>).
            </figcaption>
          </figure>

          <div className="lg:col-span-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Câblage matériel (Bus I2C + Bouton Pin {buttonPin})
            </h2>
          <p className="text-sm text-slate-600">
            Le DHT20 et l’OLED partagent le bus I2C (<span className="font-mono text-slate-800">SDA</span> /{' '}
            <span className="font-mono text-slate-800">SCL</span>) et le bouton poussoir déclenche le graphique sur la broche numérique{' '}
            <span className="font-mono text-slate-800">{buttonPin}</span>.
          </p>

          <div className="overflow-x-auto pt-1">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Signal</th>
                  <th className="py-2 pr-4 font-semibold">DHT20 (0x38 / 56)</th>
                  <th className="py-2 font-semibold">
                    OLED {oledResolution} ({oledAddress} / {oledAddrDec})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                <tr>
                  <td className="py-2 pr-4 font-semibold text-red-700">VCC</td>
                  <td className="py-2 pr-4">Broche 1 (VDD 3.3V)</td>
                  <td className="py-2">VCC (3.3V)</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 font-semibold text-sky-700">SDA</td>
                  <td className="py-2 pr-4">Broche 2 (SDA)</td>
                  <td className="py-2">SDA</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 font-semibold text-slate-700">GND</td>
                  <td className="py-2 pr-4">Broche 3 (GND)</td>
                  <td className="py-2">GND</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 font-semibold text-amber-700">SCL</td>
                  <td className="py-2 pr-4">Broche 4 (SCL)</td>
                  <td className="py-2">SCL</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 font-semibold text-cyan-800">Pin {buttonPin}</td>
                  <td colSpan={2} className="py-2">
                    Bouton poussoir vers 3.3V (résistance pull-down 10 kΩ vers GND)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        </div>

        <div className="pt-6 border-t border-slate-200 space-y-3">
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            Charger le programme dans MicroBlocks
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm text-slate-600">
            <li>
              <span className="font-semibold text-slate-900 block mb-1">
                01. Télécharger le fichier .ubp
              </span>
              Cliquez sur <span className="font-medium text-slate-800">Télécharger .ubp</span> pour
              récupérer le fichier Smalltalk complet.
            </li>
            <li>
              <span className="font-semibold text-slate-900 block mb-1">
                02. Ouvrir microblocks.fun
              </span>
              Connectez votre carte ESP32 (ou RP2040 / micro:bit v2) en USB dans MicroBlocks IDE.
            </li>
            <li>
              <span className="font-semibold text-slate-900 block mb-1">
                03. Glisser-déposer le fichier
              </span>
              MicroBlocks reconstruit immédiatement les blocs visuels et les bibliothèques{' '}
              <span className="font-mono text-slate-800">DHT20</span>,{' '}
              <span className="font-mono text-slate-800">OLED Graphics</span>,{' '}
              <span className="font-mono text-slate-800">BLE Transfer</span> et{' '}
              <span className="font-mono text-slate-800">Strings</span>.
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
};
