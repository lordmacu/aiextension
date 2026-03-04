// Background Service Worker Principal
// Importa y coordina todos los módulos

// Importar scripts
importScripts(
  'scripts/config.js',
  'scripts/icon-state.js',
  'scripts/window-manager.js',
  'scripts/chatgpt-injector.js',
  'scripts/polling-manager.js',
  'scripts/message-handler.js',
  'scripts/auto-polling.js'
);

console.log('ChatGPT Assistant Background Worker iniciado');

// Inicializar configuración y estado
async function initialize() {
  await loadServerUrl();
  showIdle();
}

initialize();
