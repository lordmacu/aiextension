// Gestión de estados del ícono de la extensión

let currentState = 'idle'; // idle, loading, success

// Crear ícono de color usando canvas
function createColorIcon(color, size, withSpinner, withCheck) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  
  // Círculo de fondo
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(size/2, size/2, size/2 - 2, 0, 2 * Math.PI);
  ctx.fill();
  
  if (withCheck) {
    // Dibujar check
    ctx.strokeStyle = 'white';
    ctx.lineWidth = size / 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.3, size * 0.5);
    ctx.lineTo(size * 0.45, size * 0.65);
    ctx.lineTo(size * 0.7, size * 0.35);
    ctx.stroke();
  } else if (withSpinner) {
    // Dibujar spinner (arco parcial)
    ctx.strokeStyle = 'white';
    ctx.lineWidth = size / 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(size/2, size/2, size/3, 0, 1.5 * Math.PI);
    ctx.stroke();
  } else {
    // Dibujar logo simple de ChatGPT (círculo con punto)
    ctx.fillStyle = 'white';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(size/2, size * 0.4, size/8, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size/2, size * 0.65, size/12, 0, 2 * Math.PI);
    ctx.fill();
  }
  
  return ctx.getImageData(0, 0, size, size);
}

// Cambiar el ícono según el estado
function setIconState(state) {
  currentState = state;
  
  const colors = {
    idle: '#9e9e9e',      // Gris
    loading: '#ff9800',    // Naranja
    success: '#4caf50'     // Verde
  };
  
  const color = colors[state] || colors.idle;
  const withSpinner = state === 'loading';
  const withCheck = state === 'success';
  
  // Crear íconos de diferentes tamaños
  const icon16 = createColorIcon(color, 16, withSpinner, withCheck);
  const icon48 = createColorIcon(color, 48, withSpinner, withCheck);
  
  chrome.action.setIcon({
    imageData: {
      "16": icon16,
      "48": icon48
    }
  });
  
  const titles = {
    idle: 'ChatGPT Auto Assistant - Esperando (Gris)',
    loading: 'ChatGPT Auto Assistant - Procesando... (Naranja)',
    success: 'ChatGPT Auto Assistant - Guardado ✓ (Verde)'
  };
  
  chrome.action.setTitle({ title: titles[state] || titles.idle });
  
  console.log('[IconState] Estado cambiado a: ' + state);
}

// Mostrar estado de carga
function showLoading() {
  setIconState('loading');
}

// Mostrar estado de éxito (vuelve a idle después de 3 segundos)
function showSuccess() {
  setIconState('success');
  
  // Volver a idle después de 3 segundos
  setTimeout(function() {
    if (currentState === 'success') {
      setIconState('idle');
    }
  }, 3000);
}

// Volver a estado idle
function showIdle() {
  setIconState('idle');
}

// Obtener estado actual
function getCurrentIconState() {
  return currentState;
}
