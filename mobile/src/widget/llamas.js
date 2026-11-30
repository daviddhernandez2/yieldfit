import { Platform } from 'react-native';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { widgetsDirectory } from 'expo-widgets';

// La llama del widget Racha (bloque 12): la LlamaRacha de la web (tarjeta Racha del design system)
// en sus tres estados, como imágenes. El widget es SwiftUI y no puede dibujar la ruta SVG de la
// llama; sí puede mostrar una imagen de la carpeta que comparte con la app (App Group). Las imágenes
// (mobile/assets/racha/) se generaron del mismo SVG y los mismos tokens que LlamaRacha.jsx, sobre el
// fondo del widget (surface-1), y la app las copia a esa carpeta antes de dar datos al widget.
//
// El nombre lleva versión: si se vuelven a generar, se cambia aquí y se copian las nuevas.
const VERSION = 1;
const LLAMAS = {
  activa: require('../../assets/racha/llama-activa.png'),
  enRiesgo: require('../../assets/racha/llama-enRiesgo.png'),
  rota: require('../../assets/racha/llama-rota.png'),
};

const nombre = (estado) => `llama-${estado}-v${VERSION}.png`;

// URL de la imagen de cada estado para el widget (Image uiImage). widgetsDirectory ya es una URL de
// archivo que termina en "/". null si no hay carpeta compartida (Android, de momento).
export const urlLlama = (estado) => (widgetsDirectory ? `${widgetsDirectory}${nombre(estado)}` : null);

let preparadas = null;
// Copia las tres a la carpeta compartida si aún no están. Una vez por arranque de la app.
export const prepararLlamas = () => {
  if (Platform.OS !== 'ios' || !widgetsDirectory) return Promise.resolve();
  preparadas ??= (async () => {
    for (const [estado, modulo] of Object.entries(LLAMAS)) {
      const destino = new File(urlLlama(estado));
      if (destino.exists) continue;
      const asset = Asset.fromModule(modulo);
      await asset.downloadAsync();
      new File(asset.localUri).copy(destino);
    }
  })().catch(() => {
    preparadas = null; // se reintenta la próxima vez
  });
  return preparadas;
};
