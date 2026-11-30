// Metro es el empaquetador de React Native (el equivalente a Vite en la web). Por defecto solo lee
// archivos de dentro de mobile/; compartido/ está fuera, en la raíz del repo, así que hay que
// decirle que también la vigile. Es lo mismo que server.fs.allow en client/vite.config.js.
// El alias @compartido/… está en jsconfig.json (Expo lo lee de ahí).
const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, '../compartido')];

module.exports = config;
