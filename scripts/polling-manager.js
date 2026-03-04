// Gestión del polling para obtener respuestas de ChatGPT

let pollingInterval = null;
let lastMessageCount = 0;
let lastResponseText = '';
let lastImageCount = 0;
let lastImageIds = '';
let hasStartedReceiving = false;
let noChangeCount = 0;
let sourceTabId = null;
let chatGptTabId = null;
let shouldExpectImages = false;

function setExpectedImages(value) {
  shouldExpectImages = !!value;
}

// Establecer la pestaña origen
function setSourceTab(tabId) {
  sourceTabId = tabId;
}

// Establecer la pestaña de ChatGPT
function setChatGPTTab(tabId) {
  chatGptTabId = tabId;
}

// Enviar mensaje a la pestaña origen
function sendToSource(message) {
  if (!sourceTabId) return;
  
  chrome.tabs.sendMessage(sourceTabId, message).catch((error) => {
    console.log('Error sending to source tab:', error.message);
    // Si el tab no existe, limpiar
    if (error.message.includes('Receiving end does not exist')) {
      sourceTabId = null;
      stopPolling();
    }
  });
}

// Iniciar polling para obtener respuestas
function startPolling() {
  stopPolling();
  
  pollingInterval = setInterval(async () => {
    // Verificar que todavía tenemos un tabId válido
    const tabId = getChatGPTTabId();
    if (!tabId || typeof tabId !== 'number') {
      console.log('[Polling] TabId inválido, deteniendo polling');
      stopPolling();
      return;
    }

    const state = await executeInChatGPT(getChatGPTState);
    
    if (!state) {
      stopPolling();
      sendToSource({ type: 'ERROR', error: 'Perdida la conexión con ChatGPT' });
      return;
    }

    // Detectar nuevo mensaje del asistente
    const hasNewMessage = state.messageCount > lastMessageCount;
    const currentText = (state.text || '').trim();
    const currentLen = currentText.length;
    const lastLen = lastResponseText.length;
    // Usar longitud para detectar cambios (el texto puede tener cambios sutiles del DOM)
    const textChanged = currentLen > 0 && currentLen !== lastLen;

    console.log('[Polling] Longitudes:', { currentLen, lastLen, textChanged });
    const imageCount = (state.images || []).length;
    
    // Comparar imágenes por ID de archivo, no por URL completa (los parámetros pueden cambiar)
    const currentImageIds = (state.images || []).map(img => {
      const match = img.src.match(/id=([^&]+)/);
      return match ? match[1] : img.src;
    }).sort().join(',');
    
    const imagesChanged = currentImageIds !== lastImageIds;
    const imageUrls = (state.images || []).map(img => img.src).filter(Boolean);
    
    console.log('[Polling] Estado:', {
      messageCount: state.messageCount,
      imageCount: imageCount,
      lastImageCount: lastImageCount,
      imagesChanged: imagesChanged,
      currentImageIds: currentImageIds.substring(0, 50),
      lastImageIds: lastImageIds.substring(0, 50),
      isGenerating: state.isGenerating,
      noChangeCount: noChangeCount,
      hasStartedReceiving: hasStartedReceiving,
      textChanged: textChanged,
      currentLen: currentLen,
      lastLen: lastLen,
      hasNewMessage: hasNewMessage
    });

    if (imagesChanged && imageCount > 0) {
      console.log('[Polling] he encontrado la imagen o imagenes:', imageUrls, 'isImage:', shouldExpectImages);
    }
    
    // Si hay contenido (texto o imágenes), marcamos que empezó
    if (state.text.trim() !== '' || imageCount > 0) {
      hasStartedReceiving = true;
    }
    
    // Enviar actualizaciones si hay cambios
    if (hasNewMessage || textChanged || imagesChanged) {
      if (state.text && state.text.trim() !== '') {
        lastResponseText = currentText; // Guardar texto trimmed para comparación consistente
        lastImageCount = imageCount;
        lastImageIds = currentImageIds;
        console.log('[Polling] Enviando actualización - texto:', state.text.length, 'chars, imágenes:', imageCount);
        sendToSource({
          type: 'STREAM_RESPONSE',
          content: state.text,
          images: state.images || []
        });
      } else if (imagesChanged && imageCount > 0) {
        lastImageCount = imageCount;
        lastImageIds = currentImageIds;
        console.log('[Polling] Enviando solo imágenes:', imageCount);
        sendToSource({
          type: 'STREAM_RESPONSE',
          content: '',
          images: state.images || []
        });
      }
    }

    // Manejar contador de estabilidad - basado en cambios de TEXTO o IMÁGENES
    // hasNewMessage se queda true todo el rato porque lastMessageCount solo se actualiza al completar
    if (hasStartedReceiving) {
      if (textChanged || imagesChanged) {
        noChangeCount = 0;
        console.log('[Polling] Contenido cambió, reseteando contador');
      } else {
        noChangeCount++;
        console.log('[Polling] Sin cambios de contenido, contador:', noChangeCount);
      }
    }

    // Detectar completado: tiene contenido, no esta generando y lleva 10 iteraciones sin cambios (3 segundos)
    const hasContent = state.text.trim() !== '' || imageCount > 0;
    const isStable = noChangeCount >= 10;
    const isComplete = hasStartedReceiving && !state.isGenerating && isStable && hasContent;
    
    console.log('[Polling] Verificando completado:', {
      hasStartedReceiving,
      hasContent,
      isGenerating: state.isGenerating,
      noChangeCount,
      isStable,
      isComplete,
      textLength: state.text.length
    });
    
    if (isComplete) {
      console.log('[Polling] ✅ COMPLETADO - Enviando STREAM_COMPLETE');
      stopPolling();
      lastMessageCount = state.messageCount;

      // Enviar a la pestaña origen si existe
      sendToSource({
        type: 'STREAM_COMPLETE'
      });

      // Guardar automáticamente en el servidor (para auto-polling)
      if (typeof saveResponseToServer === 'function') {
        saveResponseToServer(state.text, state.images || [], chatGptTabId);
      }
    }
  }, 300);
}

function stopPolling() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
}

function resetPollingState() {
  lastMessageCount = 0;
  lastResponseText = '';
  lastImageCount = 0;
  lastImageIds = '';
  hasStartedReceiving = false;
  noChangeCount = 0;
}

// Limpiar cuando se cierra la pestaña origen
chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId === sourceTabId) {
    sourceTabId = null;
    stopPolling();
  }
});
