// Funciones que se inyectan en la página de ChatGPT

// Ejecutar script en la pestaña de ChatGPT
async function executeInChatGPT(func, args = []) {
  const tabId = getChatGPTTabId();
  if (!tabId) {
    console.error('[ChatGPT Injector] No hay tabId configurado');
    return null;
  }
  
  try {
    // Verificar que la pestaña existe
    const tab = await chrome.tabs.get(tabId);
    if (!tab) {
      console.error('[ChatGPT Injector] La pestaña no existe');
      return null;
    }
    
    console.log('[ChatGPT Injector] Ejecutando en pestaña:', {
      tabId: tabId,
      url: tab.url,
      status: tab.status
    });
    
    const results = await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: func,
      args: args,
      world: 'MAIN'
    });
    
    console.log('[ChatGPT Injector] Resultado:', results[0]?.result);
    return results[0]?.result;
  } catch (e) {
    // Si el frame fue removido, la pestaña se cerró o navegó
    if (e.message.includes('Frame') || e.message.includes('tab') || e.message.includes('removed')) {
      console.log('[ChatGPT Injector] Pestaña cerrada o navegó, deteniendo polling');
      return null;
    }
    if (e.message.includes('Cannot access') || e.message.includes('extension')) {
      console.error('[ChatGPT Injector] Error de permisos o URL inválida');
      console.error('[ChatGPT Injector] Asegúrate de estar en chatgpt.com');
      return null;
    }
    console.error('[ChatGPT Injector] Error ejecutando script:', e.message);
    console.error('[ChatGPT Injector] Stack:', e.stack);
    return null;
  }
}

// Función que se ejecuta EN la página de ChatGPT para obtener estado
function getChatGPTState() {
  // Usar window solo si estamos en la página (no en service worker)
  const globalObj = typeof window !== 'undefined' ? window : globalThis;
  if (!globalObj._chatGPTFinishedTime) {
    globalObj._chatGPTFinishedTime = null;
  }
  
  // Buscar el último article del asistente (data-turn="assistant")
  const assistantArticles = document.querySelectorAll('article[data-turn="assistant"]');
  const lastArticle = assistantArticles.length > 0 ? assistantArticles[assistantArticles.length - 1] : null;
  
  console.log('[ChatGPT] Total articles asistente:', assistantArticles.length);
  console.log('[ChatGPT] Último article existe:', !!lastArticle);
  
  if (lastArticle) {
    console.log('[ChatGPT] HTML del último article (primeros 500 chars):', lastArticle.innerHTML.substring(0, 500));
  }
  
  // Extraer texto directamente del article
  // Intentar primero con el selector específico, sino tomar el texto del article completo
  let text = '';
  if (lastArticle) {
    const messageElement = lastArticle.querySelector('[data-message-author-role="assistant"]');
    if (messageElement) {
      text = (messageElement.innerText || messageElement.textContent || '').trim();
      console.log('[ChatGPT] Texto extraído de [data-message-author-role]');
    } else {
      // Si no existe ese selector, tomar texto del article completo
      text = (lastArticle.innerText || lastArticle.textContent || '').trim();
      console.log('[ChatGPT] Texto extraído del article completo');
    }
  }
  
  console.log('[ChatGPT] Longitud del texto:', text.length);
  
  // Buscar imágenes - las imágenes están en el article completo
  const images = [];
  const seenUrls = new Set();
  
  if (lastArticle) {
    // Buscar todas las imágenes en el article completo del asistente
    console.log('[ChatGPT] Buscando imágenes en article');
    
    const imgElements = lastArticle.querySelectorAll('img');
    console.log('[ChatGPT] Total imágenes en article:', imgElements.length);
      
    imgElements.forEach(img => {
      console.log('[ChatGPT] Imagen:', {
        src: img.src?.substring(0, 100),
        alt: img.alt,
        class: img.className
      });
      
      // Capturar todas las imágenes: DALL-E (backend-api, estuary, oaiusercontent, files) 
      // y también imágenes de internet (cualquier otra URL válida)
      // Excluir imágenes de fondo blur (absolute) y duplicados
      if (img.src && !seenUrls.has(img.src) && 
          !img.src.includes('gravatar') && // Excluir avatares
          !img.src.includes('logo') && // Excluir logos
          !img.className.includes('avatar') && // Excluir avatares por clase
          !img.className.includes('absolute') && // Excluir imágenes de fondo/blur
          !img.className.includes('blur')) { // Excluir imágenes blur
        seenUrls.add(img.src);
        images.push({
          src: img.src,
          alt: img.alt || 'Imagen'
        });
      }
    });
  }
  
  console.log('[ChatGPT] Imágenes únicas capturadas:', images.length, images);
  
  // Detectar si está generando: buscar el spinner de carga con animate-spin
  const spinner = document.querySelector('.animate-spin') ||
                  document.querySelector('svg.animate-spin');
  const stopButton = document.querySelector('button[aria-label*="Stop"]') ||
                    document.querySelector('button[aria-label*="Detener"]') ||
                    document.querySelector('button[data-testid="stop-button"]');
  
  const isGenerating = !!spinner || !!stopButton;
  
  console.log('[ChatGPT] Está generando:', isGenerating);
  
  return {
    messageCount: assistantArticles.length,
    text: text,
    images: images, // Siempre devolver imágenes, sin esperar
    isGenerating: isGenerating
  };
}

// Función que se ejecuta EN la página de ChatGPT para inyectar mensaje
function injectMessageInPage(message) {
  const textarea = document.getElementById('prompt-textarea') || 
                  document.querySelector('textarea') || 
                  document.querySelector('div[contenteditable="true"]');
  
  if (!textarea) {
    return { success: false, error: 'No se encontró el campo de texto' };
  }

  if (textarea.getAttribute('contenteditable') === 'true') {
    textarea.innerHTML = '<p>' + message + '</p>';
    textarea.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
  } else {
    textarea.value = message;
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  setTimeout(() => {
    const sendButton = document.querySelector('button[data-testid="send-button"]') ||
                      document.querySelector('button[aria-label*="Send"]') ||
                      document.querySelector('button[aria-label*="Enviar"]');
    
    if (sendButton && !sendButton.disabled) {
      sendButton.click();
    } else {
      const enterEvent = new KeyboardEvent('keydown', {
        key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true
      });
      textarea.dispatchEvent(enterEvent);
    }
  }, 300);

  return { success: true };
}

// Función que se ejecuta EN la página de ChatGPT para nuevo chat
function startNewChatInPage() {
  const btn = document.querySelector('a[href="/"]') || 
              document.querySelector('nav a[href="/"]');
  if (btn) btn.click();
  return { success: true };
}
