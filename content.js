// Content Script - Inyecta el widget flotante en todas las páginas

(function() {
  // Evitar múltiples inyecciones
  if (document.getElementById('gpt-floating-widget')) return;

  // Verificar si el contexto de la extensión es válido
  function isExtensionContextValid() {
    try {
      return chrome.runtime && chrome.runtime.id;
    } catch (e) {
      return false;
    }
  }

  // Si el contexto es inválido, salir
  if (!isExtensionContextValid()) {
    console.log('Extension context invalidated. Please reload the page.');
    return;
  }

  // Crear el contenedor principal
  const widget = document.createElement('div');
  widget.id = 'gpt-floating-widget';
  widget.innerHTML = `
    <div class="gpt-widget-toggle" id="gpt-toggle-btn">
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 20C7.59 20 4 16.41 4 12C4 7.59 7.59 4 12 4C16.41 4 20 7.59 20 12C20 16.41 16.41 20 12 20Z" fill="currentColor"/>
        <path d="M12 6C9.79 6 8 7.79 8 10H10C10 8.9 10.9 8 12 8C13.1 8 14 8.9 14 10C14 11.1 13.1 12 12 12C11.45 12 11 12.45 11 13V15H13V13.83C14.72 13.42 16 11.86 16 10C16 7.79 14.21 6 12 6Z" fill="currentColor"/>
        <circle cx="12" cy="18" r="1" fill="currentColor"/>
      </svg>
    </div>
    <div class="gpt-widget-container" id="gpt-container">
      <div class="gpt-widget-header">
        <span>💬 ChatGPT Assistant</span>
        <div class="gpt-header-actions">
          <button class="gpt-btn-icon" id="gpt-test-btn" title="Prueba automática">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
            </svg>
          </button>
          <button class="gpt-btn-icon" id="gpt-new-chat" title="Nueva conversación">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 5v14M5 12h14"/>
            </svg>
          </button>
          <button class="gpt-btn-icon" id="gpt-minimize" title="Minimizar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 15l-6-6-6 6"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="gpt-widget-messages" id="gpt-messages">
        <div class="gpt-welcome-message">
          <p>👋 ¡Hola! Escribe tu pregunta.</p>
          <p class="gpt-hint">Se abrirá una ventana de ChatGPT automáticamente</p>
        </div>
      </div>
      <div class="gpt-widget-input-area">
        <div class="gpt-input-wrapper">
          <textarea 
            id="gpt-input" 
            placeholder="Escribe tu mensaje..." 
            rows="1"
          ></textarea>
          <button class="gpt-send-btn" id="gpt-send" title="Enviar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(widget);

  // Referencias a elementos
  const container = document.getElementById('gpt-container');
  const toggleBtn = document.getElementById('gpt-toggle-btn');
  const minimizeBtn = document.getElementById('gpt-minimize');
  const newChatBtn = document.getElementById('gpt-new-chat');
  const testBtn = document.getElementById('gpt-test-btn');
  const messagesContainer = document.getElementById('gpt-messages');
  const input = document.getElementById('gpt-input');
  const sendBtn = document.getElementById('gpt-send');

  let isOpen = false;
  let isLoading = false;
  let isAutoTest = false; // Flag para detectar modo de prueba automática

  // Toggle del widget
  function toggleWidget() {
    isOpen = !isOpen;
    container.classList.toggle('gpt-open', isOpen);
    toggleBtn.classList.toggle('gpt-hidden', isOpen);
    if (isOpen) {
      input.focus();
    }
  }

  toggleBtn.addEventListener('click', toggleWidget);
  minimizeBtn.addEventListener('click', toggleWidget);

  // Botón de prueba automática
  testBtn.addEventListener('click', async () => {
    try {
      addMessage('assistant', '🧪 Iniciando prueba automática...');
      
      // 1. Obtener el prompt del servidor
      const response = await fetch('http://localhost:3000/api/prompt');
      const data = await response.json();
      
      addMessage('assistant', `📝 Prompt obtenido: "${data.prompt}"`);
      
      // 2. Enviar el prompt a ChatGPT
      isAutoTest = true; // Activar modo de prueba
      console.log('[Widget] Modo de prueba activado:', isAutoTest);
      input.value = data.prompt;
      sendMessage();
      
    } catch (error) {
      addMessage('assistant', `❌ Error: ${error.message}. Asegúrate de que el servidor esté corriendo en http://localhost:3000`);
      isAutoTest = false;
    }
  });

  // Nueva conversación
  newChatBtn.addEventListener('click', () => {
    try {
      chrome.runtime.sendMessage({ type: 'NEW_CONVERSATION' });
      messagesContainer.innerHTML = `
        <div class="gpt-welcome-message">
          <p>👋 Nueva conversación iniciada</p>
        </div>
      `;
    } catch (e) {
      showContextInvalidatedError();
    }
  });

  // Auto-resize del textarea
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
  });

  // Enviar con Enter (Shift+Enter para nueva línea)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  sendBtn.addEventListener('click', sendMessage);

  // Enviar mensaje
  function sendMessage() {
    const message = input.value.trim();
    if (!message) return;
    if (isLoading) return;

    // Agregar mensaje del usuario
    addMessage('user', message);
    
    // Limpiar input
    input.value = '';
    input.style.height = 'auto';

    // Mostrar indicador de carga
    isLoading = true;
    addLoadingMessage();

    // Enviar al background script
    try {
      chrome.runtime.sendMessage({
        type: 'SEND_MESSAGE',
        message: message
      });
    } catch (e) {
      isLoading = false;
      const loadingMsg = document.getElementById('gpt-loading-message');
      if (loadingMsg) loadingMsg.remove();
      showContextInvalidatedError();
    }
  }

  function showContextInvalidatedError() {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'gpt-message gpt-assistant';
    errorDiv.innerHTML = `
      <div class="gpt-message-content">
        ⚠️ La extensión fue recargada. Por favor, recarga esta página para continuar.
        <br><br>
        <button onclick="location.reload()" style="padding: 8px 16px; background: #10a37f; color: white; border: none; border-radius: 4px; cursor: pointer;">
          Recargar página
        </button>
      </div>
    `;
    messagesContainer.appendChild(errorDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function addMessage(role, content) {
    // Remover mensaje de bienvenida si existe
    const welcome = messagesContainer.querySelector('.gpt-welcome-message');
    if (welcome) welcome.remove();

    const messageDiv = document.createElement('div');
    messageDiv.className = `gpt-message gpt-${role}`;
    messageDiv.innerHTML = `<div class="gpt-message-content">${escapeHtml(content)}</div>`;
    
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    return messageDiv;
  }

  function addLoadingMessage() {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'gpt-message gpt-assistant gpt-loading';
    messageDiv.id = 'gpt-loading-message';
    messageDiv.innerHTML = `
      <div class="gpt-message-content">
        <div class="gpt-typing-indicator">
          <span></span><span></span><span></span>
        </div>
      </div>
    `;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    return messageDiv;
  }

  function updateAssistantMessage(content, images = []) {
    // Ignorar contenido vacío
    if (!content || content.trim() === '') return;
    
    console.log('[Widget] Actualizando mensaje con', images?.length || 0, 'imágenes');
    
    let loadingMsg = document.getElementById('gpt-loading-message');
    if (loadingMsg) {
      loadingMsg.remove();
    }
    
    let assistantMsg = document.querySelector('.gpt-message.gpt-assistant.gpt-streaming');
    if (!assistantMsg) {
      assistantMsg = document.createElement('div');
      assistantMsg.className = 'gpt-message gpt-assistant gpt-streaming';
      assistantMsg.innerHTML = '<div class="gpt-message-content"></div>';
      messagesContainer.appendChild(assistantMsg);
    }
    
    let html = formatMessage(content);
    
    // Agregar imágenes si existen
    if (images && images.length > 0) {
      console.log('[Widget] Renderizando imágenes:', images);
      html += '<div class="gpt-message-images">';
      images.forEach(img => {
        html += `<img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.alt)}" style="max-width: 100%; border-radius: 8px; margin-top: 8px;">`;
      });
      html += '</div>';
    }
    
    assistantMsg.querySelector('.gpt-message-content').innerHTML = html;
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function formatMessage(text) {
    // Convertir markdown básico a HTML
    return text
      .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Escuchar mensajes del background
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    try {
      if (request.type === 'STREAM_RESPONSE') {
        console.log('[Widget] STREAM_RESPONSE recibido:', {
          contentLength: request.content?.length,
          imageCount: request.images?.length,
          images: request.images
        });
        isLoading = false; // Reset loading state when response starts
        updateAssistantMessage(request.content, request.images);
      }
      
      if (request.type === 'STREAM_COMPLETE') {
        console.log('[Widget] STREAM_COMPLETE recibido, isAutoTest:', isAutoTest);
        isLoading = false;
        const streamingMsg = document.querySelector('.gpt-message.gpt-assistant.gpt-streaming');
        if (streamingMsg) {
          streamingMsg.classList.remove('gpt-streaming');
          
          // Si estamos en modo de prueba, enviar el texto al servidor
          if (isAutoTest) {
            console.log('[Widget] Modo autotest detectado, enviando al servidor...');
            isAutoTest = false; // Resetear flag
            
            // Obtener el texto completo del mensaje  
            const messageContent = streamingMsg.querySelector('.gpt-message-content');
            const generatedText = messageContent?.innerText || messageContent?.textContent || '';
            
            console.log('[Widget] Texto extraído:', generatedText.substring(0, 100));
            
            if (generatedText) {
              addMessage('assistant', '📤 Enviando historia al servidor...');
              
              fetch('http://localhost:3000/api/save', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({ text: generatedText })
              })
              .then(res => res.json())
              .then(data => {
                console.log('[Widget] Respuesta del servidor:', data);
                addMessage('assistant', `✅ Historia guardada! Total: ${data.total} historias`);
              })
              .catch(error => {
                console.error('[Widget] Error guardando:', error);
                addMessage('assistant', `❌ Error guardando: ${error.message}`);
              });
            } else {
              console.log('[Widget] No se pudo extraer el texto generado');
              addMessage('assistant', '⚠️ No se pudo extraer el texto generado');
            }
          } else {
            console.log('[Widget] No está en modo autotest, saltando envío al servidor');
          }
        }
      }
      
      if (request.type === 'ERROR') {
        isLoading = false;
        const loadingMsg = document.getElementById('gpt-loading-message');
        if (loadingMsg) loadingMsg.remove();
        
        addMessage('assistant', `❌ Error: ${request.error}`);
      }
      
      if (request.type === 'TOGGLE_WIDGET') {
        toggleWidget();
      }
    } catch (e) {
      console.error('Error handling message:', e);
    }
  });

  // Hacer el widget draggable
  let isDragging = false;
  let dragOffset = { x: 0, y: 0 };
  
  const header = widget.querySelector('.gpt-widget-header');
  
  header.addEventListener('mousedown', (e) => {
    if (e.target.closest('.gpt-header-actions')) return;
    isDragging = true;
    dragOffset.x = e.clientX - widget.offsetLeft;
    dragOffset.y = e.clientY - widget.offsetTop;
    widget.style.transition = 'none';
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    const x = Math.max(0, Math.min(window.innerWidth - 380, e.clientX - dragOffset.x));
    const y = Math.max(0, Math.min(window.innerHeight - 500, e.clientY - dragOffset.y));
    
    widget.style.left = x + 'px';
    widget.style.bottom = 'auto';
    widget.style.top = y + 'px';
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
    widget.style.transition = '';
  });

})();
