// Gestión de la ventana popup de ChatGPT

let chatGPTWindowId = null;
let chatGPTTabId = null;

// Cerrar ventana anterior de ChatGPT si existe
async function closePreviousChatGPTWindow() {
  if (chatGPTWindowId) {
    try {
      await chrome.windows.remove(chatGPTWindowId);
      console.log('[WindowManager] Ventana anterior cerrada');
    } catch (e) {
      // La ventana ya no existe, ignorar
      console.log('[WindowManager] Ventana anterior ya no existía');
    }
    chatGPTWindowId = null;
    chatGPTTabId = null;
  }
}

// Crear nueva ventana popup de ChatGPT (cierra la anterior si existe)
async function getOrCreateChatGPTWindow(focused) {
  // Siempre cerrar la ventana anterior para empezar con estado limpio
  await closePreviousChatGPTWindow();

  console.log('[WindowManager] Creando nueva ventana...');

  // Crear nueva ventana popup
  const window = await chrome.windows.create({
    url: 'https://chatgpt.com',
    type: 'popup',
    width: 500,
    height: 700,
    top: 50,
    focused: focused !== undefined ? focused : false  // Usar parámetro o false por defecto
  });

  if (!window || !window.tabs || !window.tabs[0]) {
    console.error('[WindowManager] Error: ventana creada sin pestañas');
    return null;
  }

  chatGPTWindowId = window.id;
  chatGPTTabId = window.tabs[0].id;

  console.log('[WindowManager] Nueva ventana creada - WindowId:', chatGPTWindowId, 'TabId:', chatGPTTabId);

  // Esperar a que cargue ChatGPT
  await new Promise(resolve => setTimeout(resolve, 3000));

  return { window, tab: window.tabs[0] };
}

// Obtener ventana existente SIN cerrarla (para reutilizar)
async function getExistingChatGPTWindow() {
  if (chatGPTWindowId && chatGPTTabId) {
    try {
      // Verificar que la ventana y pestaña aún existen
      const tab = await chrome.tabs.get(chatGPTTabId);
      const window = await chrome.windows.get(chatGPTWindowId);
      console.log('[WindowManager] Ventana existente encontrada:', chatGPTWindowId);
      return { window, tab };
    } catch (e) {
      // La ventana o pestaña ya no existe
      console.log('[WindowManager] Ventana existente ya no existe');
      chatGPTWindowId = null;
      chatGPTTabId = null;
      return null;
    }
  }
  return null;
}

// Obtener el ID de la pestaña de ChatGPT
function getChatGPTTabId() {
  return chatGPTTabId;
}

// Limpiar referencias de ventana
function clearChatGPTWindow() {
  chatGPTWindowId = null;
  chatGPTTabId = null;
}

// Limpiar cuando se cierra la ventana
chrome.windows.onRemoved.addListener((windowId) => {
  if (windowId === chatGPTWindowId) {
    console.log('[WindowManager] Ventana cerrada manualmente');
    clearChatGPTWindow();
    // Resetear estado de procesamiento en auto-polling
    if (typeof resetProcessingState === 'function') {
      resetProcessingState();
    }
  }
});

// Limpiar cuando se cierra la pestaña
chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === chatGPTTabId) {
    console.log('[WindowManager] Pestaña cerrada manualmente');
    clearChatGPTWindow();
    // Resetear estado de procesamiento en auto-polling
    if (typeof resetProcessingState === 'function') {
      resetProcessingState();
    }
  }
});
