// Auto-polling para detectar nuevos prompts del servidor
// Usa chrome.alarms para funcionar aunque el service worker duerma

const ALARM_NAME = 'checkPromptAlarm';
const POPUP_CHECK_ALARM = 'checkPopupCloseAlarm';
const PROCESSING_TIMEOUT = 3 * 60 * 1000; // 3 minutos
let isProcessing = false;
let currentPromptBeingProcessed = null;
let wasNewChat = false;
let wasSaveLastMessageOnly = false;
let currentPromptId = null;
let shouldExtractJson = false;
let shouldBeFocused = false;
let promptExpectsImages = false;
let popupCheckEnabled = false;
let processingStartTime = null;
let processingTimeoutId = null;

// Resetear estado de procesamiento (llamado cuando se cierra la ventana manualmente)
function resetProcessingState(reason = 'ventana cerrada') {
  console.log('[AutoPolling] Reseteando estado de procesamiento:', reason);
  
  // Limpiar prompt del servidor si había uno en proceso
  if (currentPromptBeingProcessed) {
    console.log('[AutoPolling] Limpiando prompt del servidor:', currentPromptBeingProcessed.substring(0, 50));
    fetch(`${getServerApiUrl()}/api/prompt/clear`, { method: 'POST' })
      .catch(err => console.log('[AutoPolling] Error limpiando prompt:', err.message));
  }
  
  isProcessing = false;
  currentPromptBeingProcessed = null;
  wasNewChat = false;
  wasSaveLastMessageOnly = false;
  currentPromptId = null;
  shouldExtractJson = false;
  shouldBeFocused = false;
  promptExpectsImages = false;
  processingStartTime = null;
  
  // Cancelar timeout si existe
  if (processingTimeoutId) {
    clearTimeout(processingTimeoutId);
    processingTimeoutId = null;
  }
  
  // Detener polling si estaba activo
  if (typeof stopPolling === 'function') {
    stopPolling();
  }
  
  // Actualizar UI a idle
  if (typeof showIdle === 'function') {
    showIdle();
  }
}

// Iniciar timeout de procesamiento
function startProcessingTimeout() {
  // Cancelar timeout anterior si existe
  if (processingTimeoutId) {
    clearTimeout(processingTimeoutId);
  }
  
  processingStartTime = Date.now();
  
  processingTimeoutId = setTimeout(() => {
    const elapsed = Date.now() - processingStartTime;
    console.warn('[AutoPolling] ⚠️ TIMEOUT - Proceso bloqueado por', Math.floor(elapsed / 1000), 'segundos');
    console.warn('[AutoPolling] Prompt:', currentPromptBeingProcessed?.substring(0, 50));
    
    // Resetear todo
    resetProcessingState('timeout de 3 minutos');
    
    // Cerrar ventana si existe
    const tabId = getChatGPTTabId();
    if (tabId) {
      chrome.tabs.get(tabId).then(tab => {
        if (tab?.windowId) {
          chrome.windows.remove(tab.windowId).catch(() => {});
        }
      }).catch(() => {});
    }
    
  }, PROCESSING_TIMEOUT);
  
  console.log('[AutoPolling] Timeout de procesamiento iniciado: 3 minutos');
}

// Obtener URL del servidor
function getServerApiUrl() {
  return getServerUrl();
}

// Iniciar auto-polling con chrome.alarms
async function startAutoPolling() {
  console.log('[AutoPolling] Configurando alarma para polling cada 2 segundos...');

  // Limpiar alarma existente
  await chrome.alarms.clear(ALARM_NAME);

  // Crear alarma que se repite cada 2 segundos (0.033 minutos)
  chrome.alarms.create(ALARM_NAME, {
    delayInMinutes: 0.016, // Primera ejecución en ~1 segundo
    periodInMinutes: 0.033 // Repetir cada ~2 segundos
  });

  console.log('[AutoPolling] Alarma configurada');

  // También ejecutar inmediatamente
  checkForNewPrompt();
}

// Detener auto-polling
async function stopAutoPolling() {
  await chrome.alarms.clear(ALARM_NAME);
  console.log('[AutoPolling] Alarma detenida');
}

// Iniciar verificación periódica de cierre de popup
async function startPopupCloseCheck() {
  if (popupCheckEnabled) return; // Ya está activo
  
  console.log('[PopupCheck] Iniciando verificación de cierre cada 2 segundos...');
  popupCheckEnabled = true;
  
  await chrome.alarms.clear(POPUP_CHECK_ALARM);
  chrome.alarms.create(POPUP_CHECK_ALARM, {
    delayInMinutes: 0.033, // ~2 segundos
    periodInMinutes: 0.033 // Repetir cada ~2 segundos
  });
}

// Detener verificación de cierre de popup
async function stopPopupCloseCheck() {
  console.log('[PopupCheck] Deteniendo verificación de cierre');
  popupCheckEnabled = false;
  await chrome.alarms.clear(POPUP_CHECK_ALARM);
}

// Verificar si el servidor solicita cerrar el popup
async function checkIfShouldClosePopup() {
  if (!popupCheckEnabled) return;
  
  try {
    const response = await fetch(`${getServerApiUrl()}/api/popup/should-close`);
    if (!response.ok) return;
    
    const data = await response.json();
    
    if (data.shouldClose) {
      console.log('[PopupCheck] 🔴 Servidor solicita cerrar popup:', data.reason);
      
      // Cerrar ventana de ChatGPT si existe
      const tabId = getChatGPTTabId();
      if (tabId && typeof tabId === 'number') {
        try {
          const tab = await chrome.tabs.get(tabId);
          if (tab && tab.windowId) {
            console.log('[PopupCheck] Cerrando ventana de ChatGPT...');
            await chrome.windows.remove(tab.windowId);
            clearChatGPTWindow();
            
            // Resetear estado de procesamiento
            isProcessing = false;
            currentPromptBeingProcessed = null;
            console.log('[PopupCheck] Estado de procesamiento reseteado');
            
            // Actualizar UI a idle
            if (typeof showIdle === 'function') {
              showIdle();
            }
            
            // Confirmar cierre al servidor
            await fetch(`${getServerApiUrl()}/api/popup/closed`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' }
            });
            
            console.log('[PopupCheck] ✅ Popup cerrado exitosamente');
          }
        } catch (error) {
          console.log('[PopupCheck] Error cerrando ventana:', error.message);
        }
      } else {
        console.log('[PopupCheck] No hay ventana de ChatGPT abierta');
        // Aún así confirmar al servidor
        await fetch(`${getServerApiUrl()}/api/popup/closed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Detener la verificación después de cerrar
      await stopPopupCloseCheck();
    }
  } catch (error) {
    // Silencioso, solo loguear si no es error de conexión
    if (!error.message.includes('Failed to fetch')) {
      console.log('[PopupCheck] Error:', error.message);
    }
  }
}

// Listener para cuando suena la alarma
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    checkForNewPrompt();
  } else if (alarm.name === POPUP_CHECK_ALARM) {
    checkIfShouldClosePopup();
  }
});

// Obtener el último prompt guardado localmente
async function getLastSavedPrompt() {
  const result = await chrome.storage.local.get('lastProcessedPrompt');
  return result.lastProcessedPrompt || '';
}

// Guardar el último prompt procesado localmente
async function saveLastPrompt(prompt) {
  await chrome.storage.local.set({
    lastProcessedPrompt: prompt,
    lastProcessedTime: new Date().toISOString()
  });
  console.log('[AutoPolling] Prompt guardado en storage local');
}

// Verificar si hay un nuevo prompt
async function checkForNewPrompt() {
  if (isProcessing) {
    console.log('[AutoPolling] Ya hay un proceso en curso, saltando...');
    return;
  }

  try {
    const response = await fetch(`${getServerApiUrl()}/api/prompt`);
    const data = await response.json();

    // Obtener el último prompt guardado localmente
    const lastSavedPrompt = await getLastSavedPrompt();

    // Verificar que hay un prompt válido
    const currentPrompt = (data.prompt || '').trim();
    const hasValidPrompt = currentPrompt !== '';
    const newChat = data.newChat !== false; // Por defecto true

    // Comparar con el guardado localmente
    const isNew = hasValidPrompt && currentPrompt !== lastSavedPrompt;

    console.log('[AutoPolling] Check:', {
      currentPrompt: currentPrompt.substring(0, 30) || '(vacío)',
      lastSaved: lastSavedPrompt.substring(0, 30) || '(vacío)',
      isNew: isNew,
      newChat: newChat
    });

    if (isNew) {
      console.log('[AutoPolling] ¡Nuevo prompt detectado! newChat:', newChat);
      showLoading();
      await processPromptAutomatically(currentPrompt, newChat, data.id);
    }
  } catch (error) {
    // Solo loguear si es un error diferente a conexión rechazada
    if (!error.message.includes('Failed to fetch')) {
      console.log('[AutoPolling] Error:', error.message);
    }
  }
}

// Procesar el prompt automáticamente
async function processPromptAutomatically(prompt, newChat, promptId) {
  isProcessing = true;
  currentPromptBeingProcessed = prompt;
  wasNewChat = newChat;
  currentPromptId = promptId || null;

  // Iniciar timeout de 3 minutos
  startProcessingTimeout();

  try {
    console.log('[AutoPolling] Procesando prompt:', prompt.substring(0, 50) + '...', 'newChat:', newChat, 'promptId:', promptId);

    // Guardar inmediatamente en storage local para evitar duplicados
    await saveLastPrompt(prompt);

    // Obtener configuración de saveLastMessageOnly, extractJson y focused del servidor
    const promptResponse = await fetch(`${getServerApiUrl()}/api/prompt`);
    const promptData = await promptResponse.json();
    wasSaveLastMessageOnly = promptData.saveLastMessageOnly || false;
    shouldExtractJson = promptData.extractJson || false;
    shouldBeFocused = promptData.focused || false;
    promptExpectsImages = promptData.isImage || false;
    if (typeof setExpectedImages === 'function') {
      setExpectedImages(promptExpectsImages);
    }
    console.log('[AutoPolling] saveLastMessageOnly:', wasSaveLastMessageOnly, 'extractJson:', shouldExtractJson, 'focused:', shouldBeFocused, 'isImage:', promptExpectsImages);

    // Limpiar el prompt en el servidor
    await fetch(`${getServerApiUrl()}/api/prompt/clear`, { method: 'POST' }).catch(() => {});

    // Detener polling anterior si existe
    stopPolling();

    if (newChat) {
      // Crear nueva ventana de ChatGPT
      console.log('[AutoPolling] Creando nueva ventana de ChatGPT...');
      await getOrCreateChatGPTWindow(shouldBeFocused);

      const tabId = getChatGPTTabId();
      if (!tabId) {
        console.error('[AutoPolling] No se pudo abrir ChatGPT (newChat)');
        isProcessing = false;
        showIdle();
        return;
      }
      console.log('[AutoPolling] Ventana creada con tabId:', tabId);

      // Iniciar verificación de cierre de popup
      await startPopupCloseCheck();

      // Navegar a nuevo chat
      await chrome.tabs.update(getChatGPTTabId(), { url: 'https://chatgpt.com/' });
      console.log('[AutoPolling] Navegando a nuevo chat');

      // Esperar a que cargue
      await new Promise(resolve => setTimeout(resolve, 3000));
    } else {
      // Reutilizar ventana existente o crear si no existe
      console.log('[AutoPolling] Reutilizando ventana existente...');

      if (!getChatGPTTabId()) {
        console.log('[AutoPolling] No hay ventana existente, creando una...');
        await getOrCreateChatGPTWindow();

        const newTabId = getChatGPTTabId();
        if (!newTabId) {
          console.error('[AutoPolling] No se pudo abrir ChatGPT (reuse)');
          isProcessing = false;
          showIdle();
          return;
        }
        console.log('[AutoPolling] Ventana creada con tabId:', newTabId);

        // Navegar a nuevo chat solo si creamos ventana nueva
        await chrome.tabs.update(getChatGPTTabId(), { url: 'https://chatgpt.com/' });
        await new Promise(resolve => setTimeout(resolve, 3000));
      } else {
        // Enfocar la ventana existente
        const existingTabId = getChatGPTTabId();
        if (!existingTabId || typeof existingTabId !== 'number') {
          console.log('[AutoPolling] TabId inválido, creando nueva ventana...');
          await getOrCreateChatGPTWindow();
          
          const recreatedTabId = getChatGPTTabId();
          if (!recreatedTabId) {
            console.error('[AutoPolling] No se pudo recrear ventana');
            isProcessing = false;
            showIdle();
            return;
          }
          console.log('[AutoPolling] Ventana recreada con tabId:', recreatedTabId);
          
          await chrome.tabs.update(recreatedTabId, { url: 'https://chatgpt.com/' });
          await new Promise(resolve => setTimeout(resolve, 3000));
        } else {
          try {
            const tab = await chrome.tabs.get(existingTabId);
            await chrome.windows.update(tab.windowId, { focused: true });
            console.log('[AutoPolling] Ventana existente enfocada');
          } catch (e) {
            // La pestaña ya no existe, crear nueva
            console.log('[AutoPolling] La pestaña no existe, creando nueva...');
            await getOrCreateChatGPTWindow();
            await chrome.tabs.update(getChatGPTTabId(), { url: 'https://chatgpt.com/' });
            await new Promise(resolve => setTimeout(resolve, 3000));
          }
        }
      }
    }

    // Resetear estado
    resetPollingState();

    // Verificar que la pestaña todavía existe antes de inyectar
    const tabId = getChatGPTTabId();
    if (!tabId || typeof tabId !== 'number') {
      console.error('[AutoPolling] TabId inválido:', tabId);
      isProcessing = false;
      showIdle();
      return;
    }

    try {
      const tab = await chrome.tabs.get(tabId);
      if (!tab || !tab.id) {
        console.error('[AutoPolling] La pestaña de ChatGPT no existe');
        isProcessing = false;
        showIdle();
        return;
      }
    } catch (error) {
      console.error('[AutoPolling] Error verificando pestaña:', error.message);
      isProcessing = false;
      showIdle();
      return;
    }

    // Inyectar y enviar mensaje
    console.log('[AutoPolling] Enviando mensaje a ChatGPT...');
    const result = await executeInChatGPT(injectMessageInPage, [prompt]);

    console.log('[AutoPolling] Resultado de inyección:', result);

    if (!result) {
      console.error('[AutoPolling] Error: No se recibió respuesta al inyectar mensaje');
      console.error('[AutoPolling] Posibles causas: pestaña cerrada, navegó a otra URL, o página no cargada');
      isProcessing = false;
      showIdle();
      
      // Intentar verificar si la pestaña existe
      try {
        const tab = await chrome.tabs.get(getChatGPTTabId());
        console.log('[AutoPolling] La pestaña existe pero no respondió. URL:', tab.url);
        console.log('[AutoPolling] Verifica que estés en chatgpt.com');
      } catch (e) {
        console.error('[AutoPolling] La pestaña fue cerrada');
        setChatGPTTabId(null);
      }
      return;
    }

    if (!result.success) {
      console.error('[AutoPolling] Error al enviar mensaje:', result.error || 'Error desconocido');
      isProcessing = false;
      showIdle();
      return;
    }

    console.log('[AutoPolling] ✅ Mensaje enviado exitosamente');

    // Iniciar polling para obtener respuesta
    setTimeout(() => {
      if (typeof setChatGPTTab === 'function') {
        setChatGPTTab(getChatGPTTabId());
      }
      startPolling();
    }, 500);

  } catch (error) {
    console.error('[AutoPolling] Error procesando prompt:', error);
    showIdle();
    isProcessing = false;
  }
}

// Guardar respuesta en el servidor
function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function fetchImageAsBase64(url) {
  const response = await fetch(url, { credentials: 'include' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} al descargar imagen`);
  }

  const buffer = await response.arrayBuffer();
  return arrayBufferToBase64(buffer);
}

async function convertImageUrlsToBase64(urls) {
  const results = [];
  for (const url of urls) {
    try {
      const base64 = await fetchImageAsBase64(url);
      if (base64) results.push(base64);
    } catch (error) {
      console.error('[AutoPolling] Error convirtiendo imagen a base64:', error);
    }
  }
  return results;
}

async function saveResponseToServer(text, images = [], chatGptTabId) {
  try {
    console.log('[AutoPolling] Guardando respuesta en servidor...');

    const imageUrls = (images || []).map(img => img.src).filter(Boolean);
    const shouldSendImageBase64Only = promptExpectsImages && imageUrls.length > 0;
    let finalText = text;

    if (shouldSendImageBase64Only) {
      console.log('[AutoPolling] Detectadas', imageUrls.length, 'imágenes iniciales');
      console.log('[AutoPolling] Esperando 2 segundos para que las imágenes terminen de cargar...');
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Re-detectar imágenes después del delay
      console.log('[AutoPolling] Re-detectando imágenes después del delay...');
      const updatedState = await executeInChatGPT(getChatGPTState);
      const updatedImageUrls = (updatedState?.images || []).map(img => img.src).filter(Boolean);
      console.log('[AutoPolling] Imágenes re-detectadas:', updatedImageUrls.length);
      
      console.log('[AutoPolling] Iniciando conversión de imágenes a base64...');
      const base64Images = await convertImageUrlsToBase64(updatedImageUrls);
      if (base64Images.length === 0) {
        console.error('[AutoPolling] No se pudo convertir ninguna imagen a base64');
        return;
      }
      finalText = base64Images.join('\n');
      console.log('[AutoPolling] Enviando base64 de imágenes. Total:', base64Images.length);
    }

    const body = {
      text: finalText,
      prompt: currentPromptBeingProcessed,
      extractJson: shouldExtractJson
    };

    // Agregar promptId si existe
    if (currentPromptId) {
      body.promptId = currentPromptId;
      console.log('[AutoPolling] Enviando promptId:', currentPromptId);
    } else {
      console.log('[AutoPolling] No hay promptId para enviar');
    }

    console.log('[AutoPolling] Body completo:', JSON.stringify(body));

    const response = await fetch(`${getServerApiUrl()}/api/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const data = await response.json();
    console.log('[AutoPolling] Respuesta guardada:', data);
    console.log('[AutoPolling] Conversación ID:', data.conversationId);

    showSuccess();
    
    // Cancelar timeout (completado exitosamente)
    if (processingTimeoutId) {
      clearTimeout(processingTimeoutId);
      processingTimeoutId = null;
      console.log('[AutoPolling] Timeout cancelado - proceso completado exitosamente');
    }

    // Si fue newChat y saveLastMessageOnly, cerrar la ventana de ChatGPT
    if (wasNewChat && wasSaveLastMessageOnly) {
      console.log('[AutoPolling] Cerrando ventana de ChatGPT (newChat + saveLastMessageOnly)...');
      setTimeout(function() {
        closePreviousChatGPTWindow();
      }, 1000);
    }

    currentPromptBeingProcessed = null;
    isProcessing = false;
    wasNewChat = false;
    wasSaveLastMessageOnly = false;
    currentPromptId = null;
    shouldExtractJson = false;
    promptExpectsImages = false;
    processingStartTime = null;
    if (typeof setExpectedImages === 'function') {
      setExpectedImages(false);
    }
  } catch (error) {
    console.error('[AutoPolling] Error guardando respuesta:', error);
    showIdle();
    
    // Cancelar timeout en caso de error
    if (processingTimeoutId) {
      clearTimeout(processingTimeoutId);
      processingTimeoutId = null;
    }
    
    currentPromptBeingProcessed = null;
    isProcessing = false;
    currentPromptId = null;
    shouldExtractJson = false;
    promptExpectsImages = false;
    processingStartTime = null;
    if (typeof setExpectedImages === 'function') {
      setExpectedImages(false);
    }
  }
}

// Iniciar auto-polling cuando se carga el background
startAutoPolling();
