// Configuración de la URL del servidor

const DEFAULT_SERVER_URL = 'http://localhost:54321';
let currentServerUrl = DEFAULT_SERVER_URL;

// Cargar URL configurada del storage
async function loadServerUrl() {
  return new Promise((resolve) => {
    chrome.storage.local.get('serverUrl', (result) => {
      currentServerUrl = result.serverUrl || DEFAULT_SERVER_URL;
      console.log('[Config] URL del servidor:', currentServerUrl);
      resolve(currentServerUrl);
    });
  });
}

// Guardar nueva URL del servidor
async function saveServerUrl(url) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ serverUrl: url }, () => {
      currentServerUrl = url;
      console.log('[Config] URL del servidor guardada:', url);
      resolve();
    });
  });
}

// Obtener URL actual del servidor
function getServerUrl() {
  return currentServerUrl;
}

// Resetear a URL por defecto
async function resetServerUrl() {
  return saveServerUrl(DEFAULT_SERVER_URL);
}
