// Popup de configuración

const serverUrlInput = document.getElementById('serverUrl');
const saveBtn = document.getElementById('saveBtn');
const resetBtn = document.getElementById('resetBtn');
const status = document.getElementById('status');

// Cargar configuración actual
chrome.storage.local.get('serverUrl', (result) => {
  serverUrlInput.value = result.serverUrl || 'http://localhost:3000';
});

// Guardar configuración
saveBtn.addEventListener('click', () => {
  const url = serverUrlInput.value.trim();
  
  if (!url) {
    showStatus('Por favor ingresa una URL válida', 'error');
    return;
  }

  // Validar formato básico de URL
  try {
    new URL(url);
  } catch (e) {
    showStatus('URL inválida. Debe incluir http:// o https://', 'error');
    return;
  }

  chrome.storage.local.set({ serverUrl: url }, () => {
    showStatus('✓ Configuración guardada correctamente', 'success');
    
    // Notificar al background script
    chrome.runtime.sendMessage({ 
      type: 'CONFIG_UPDATED',
      serverUrl: url 
    });
  });
});

// Resetear a localhost
resetBtn.addEventListener('click', () => {
  const defaultUrl = 'http://localhost:3000';
  serverUrlInput.value = defaultUrl;
  
  chrome.storage.local.set({ serverUrl: defaultUrl }, () => {
    showStatus('✓ Reseteado a localhost:3000', 'success');
    
    // Notificar al background script
    chrome.runtime.sendMessage({ 
      type: 'CONFIG_UPDATED',
      serverUrl: defaultUrl 
    });
  });
});

// Mostrar mensaje de estado
function showStatus(message, type) {
  status.textContent = message;
  status.className = `status ${type}`;
  
  setTimeout(() => {
    status.className = 'status';
  }, 3000);
}
