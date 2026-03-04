// Manejo de mensajes y comunicación

// Enviar mensaje a ChatGPT
async function sendToChatGPT(message, tabId) {
  setSourceTab(tabId);

  try {
    // Detener polling anterior si existe
    stopPolling();

    // Obtener o crear ventana de ChatGPT
    await getOrCreateChatGPTWindow();

    if (!getChatGPTTabId()) {
      sendToSource({
        type: 'ERROR',
        error: 'No se pudo abrir ChatGPT'
      });
      return;
    }

    // Navegar a nuevo chat para asegurar conversación limpia
    await chrome.tabs.update(getChatGPTTabId(), { url: 'https://chatgpt.com/' });
    console.log('[MessageHandler] Navegando a nuevo chat');

    // Esperar a que cargue la página
    await new Promise(resolve => setTimeout(resolve, 2500));

    // Resetear estado antes de nuevo mensaje
    resetPollingState();

    // Inyectar y enviar mensaje
    const result = await executeInChatGPT(injectMessageInPage, [message]);
    
    if (!result || !result.success) {
      sendToSource({
        type: 'ERROR',
        error: result?.error || 'Error al enviar mensaje a ChatGPT'
      });
      return;
    }
    
    // Iniciar polling
    setTimeout(() => {
      if (typeof setChatGPTTab === 'function') {
        setChatGPTTab(getChatGPTTabId());
      }
      startPolling();
    }, 500);
    
  } catch (e) {
    sendToSource({
      type: 'ERROR',
      error: 'Error comunicándose con ChatGPT: ' + e.message
    });
  }
}

// Manejar nueva conversación
async function handleNewConversation() {
  stopPolling();
  resetPollingState();
  
  if (getChatGPTTabId()) {
    try {
      await executeInChatGPT(startNewChatInPage);
    } catch (e) {
      console.error('Error al iniciar nueva conversación:', e);
    }
  }
}

// Escuchar mensajes del content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'SEND_MESSAGE') {
    if (request.imageData) {
      chrome.tabs.sendMessage(sender.tab.id, {
        type: 'ERROR',
        error: 'El envío de imágenes no está soportado actualmente.'
      }).catch(() => {});
      return true;
    }
    sendToChatGPT(request.message, sender.tab.id);
    sendResponse({ received: true });
    return true;
  }
  
  if (request.type === 'NEW_CONVERSATION') {
    handleNewConversation();
    sendResponse({ success: true });
    return true;
  }
  
  if (request.type === 'CHECK_AUTH') {
    sendResponse({ authenticated: true });
    return true;
  }
  
  if (request.type === 'CONFIG_UPDATED') {
    // Recargar configuración cuando se actualiza
    loadServerUrl().then(() => {
      console.log('[MessageHandler] Configuración actualizada');
    });
    return true;
  }
  
  return false;
});

// El ícono ahora es solo un indicador visual, no hace nada al hacer click
// La extensión trabaja automáticamente detectando prompts del servidor
