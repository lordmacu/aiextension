const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 54321;

// Estado global de procesamiento
let isProcessing = false;
let currentTaskId = null;
let processingStartTime = null;
const PROCESSING_TIMEOUT = 3 * 60 * 1000; // 3 minutos en milisegundos

// Estado para control de cierre de popup
let shouldClosePopup = false;
let closePopupReason = null;

// Función para verificar y resetear timeout
function checkAndResetTimeout() {
  if (isProcessing && processingStartTime) {
    const elapsed = Date.now() - processingStartTime;
    if (elapsed > PROCESSING_TIMEOUT) {
      console.log('⚠️ TIMEOUT - Sistema bloqueado por más de 3 minutos, reseteando...');
      console.log('   Tiempo transcurrido:', Math.floor(elapsed / 1000), 'segundos');
      console.log('   Task ID:', currentTaskId);
      isProcessing = false;
      currentTaskId = null;
      processingStartTime = null;
      return true; // Se reseteó
    }
  }
  return false; // No se reseteó
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
// Servir imágenes estáticas
app.use('/images', express.static(path.join(__dirname, 'images')));

// Archivo JSON para guardar las historias
const STORIES_FILE = path.join(__dirname, 'stories.json');
// Archivo JSON para el prompt
const PROMPT_FILE = path.join(__dirname, 'prompt.json');
// Archivo para trackear la conversación actual
const CURRENT_CONV_FILE = path.join(__dirname, 'current-conversation.json');
// Directorio para guardar conversaciones
const CONVERSATIONS_DIR = path.join(__dirname, 'conversations');
// Directorio para guardar imágenes
const IMAGES_DIR = path.join(__dirname, 'images');

// Inicializar archivo de historias si no existe
if (!fs.existsSync(STORIES_FILE)) {
  fs.writeFileSync(STORIES_FILE, JSON.stringify({ stories: [] }, null, 2));
}

// Inicializar archivo de prompt si no existe
if (!fs.existsSync(PROMPT_FILE)) {
  fs.writeFileSync(PROMPT_FILE, JSON.stringify({ prompt: '', newChat: true, saveLastMessageOnly: false, id: null, extractJson: false, isImage: false, focused: false }, null, 2));
}

// Inicializar directorio de conversaciones
if (!fs.existsSync(CONVERSATIONS_DIR)) {
  fs.mkdirSync(CONVERSATIONS_DIR);
}

// Inicializar directorio de imágenes
if (!fs.existsSync(IMAGES_DIR)) {
  fs.mkdirSync(IMAGES_DIR);
}

// Inicializar archivo de conversación actual
if (!fs.existsSync(CURRENT_CONV_FILE)) {
  fs.writeFileSync(CURRENT_CONV_FILE, JSON.stringify({ conversationId: null }, null, 2));
}

// Generar ID único para conversación
function generateConversationId() {
  return `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Detectar si el texto es una imagen en base64
function isBase64Image(text) {
  if (!text || typeof text !== 'string') return false;
  
  console.log('🔍 Verificando si el texto es una imagen base64...');
  console.log('📏 Longitud del texto:', text.length);
  console.log('📝 Primeros 50 caracteres:', text.substring(0, 50));
  
  // Detectar data URL de imagen
  const dataUrlPattern = /^data:image\/(png|jpg|jpeg|gif|webp|bmp|svg\+xml);base64,/;
  if (dataUrlPattern.test(text)) {
    console.log('✅ Detectado: Data URL de imagen');
    return true;
  }
  
  // Verificar si empieza con headers comunes de imágenes en base64
  const imageHeaders = [
    { header: 'iVBORw0KGgo', type: 'PNG' },
    { header: '/9j/', type: 'JPEG' },
    { header: 'R0lGODlh', type: 'GIF' },
    { header: 'UklGR', type: 'WEBP' },
    { header: 'Qk0', type: 'BMP' },
  ];
  
  for (const { header, type } of imageHeaders) {
    if (text.startsWith(header)) {
      // Verificar que el contenido sea mayormente caracteres base64 válidos
      // Tomar una muestra del texto (primeros 1000 caracteres) para validar
      const sample = text.substring(0, Math.min(1000, text.length));
      const base64Chars = sample.match(/[A-Za-z0-9+/=]/g);
      const ratio = base64Chars ? base64Chars.length / sample.length : 0;
      
      // Si más del 95% son caracteres base64 válidos, es una imagen
      if (ratio > 0.95) {
        console.log(`✅ Detectado: Imagen ${type} en base64 puro`);
        console.log(`📊 Ratio de caracteres base64 válidos: ${(ratio * 100).toFixed(2)}%`);
        return true;
      }
    }
  }
  
  console.log('❌ No es una imagen base64');
  return false;
}

// Guardar imagen base64 en el sistema de archivos
function saveBase64Image(base64Data, conversationId) {
  try {
    console.log('💾 Iniciando proceso de guardado de imagen...');
    console.log('📁 Conversación ID:', conversationId);
    
    // Generar nombre único para la imagen
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substr(2, 9);
    
    // Determinar el tipo de imagen y extensión
    let imageBuffer;
    let extension = 'png'; // Por defecto
    
    if (base64Data.startsWith('data:image/')) {
      // Es una data URL
      console.log('🔄 Procesando Data URL...');
      const matches = base64Data.match(/^data:image\/([a-zA-Z+]+);base64,(.+)$/);
      if (matches) {
        extension = matches[1].replace('svg+xml', 'svg');
        console.log('🎨 Formato detectado:', extension.toUpperCase());
        imageBuffer = Buffer.from(matches[2], 'base64');
      }
    } else {
      // Es base64 puro - detectar formato por los primeros bytes
      console.log('🔄 Procesando base64 puro...');
      if (base64Data.startsWith('iVBORw0KGgo')) {
        extension = 'png';
        console.log('🎨 Formato detectado: PNG');
      } else if (base64Data.startsWith('/9j/')) {
        extension = 'jpg';
        console.log('🎨 Formato detectado: JPEG');
      } else if (base64Data.startsWith('R0lGODlh')) {
        extension = 'gif';
        console.log('🎨 Formato detectado: GIF');
      } else if (base64Data.startsWith('UklGR')) {
        extension = 'webp';
        console.log('🎨 Formato detectado: WEBP');
      } else if (base64Data.startsWith('Qk0')) {
        extension = 'bmp';
        console.log('🎨 Formato detectado: BMP');
      }
      imageBuffer = Buffer.from(base64Data, 'base64');
    }
    
    console.log('📊 Tamaño del buffer:', imageBuffer.length, 'bytes');
    
    // Crear nombre de archivo
    const filename = `${conversationId}_${timestamp}_${randomId}.${extension}`;
    const filepath = path.join(IMAGES_DIR, filename);
    
    console.log('📝 Nombre del archivo:', filename);
    console.log('📂 Ruta completa:', filepath);
    
    // Guardar la imagen
    fs.writeFileSync(filepath, imageBuffer);
    
    // Retornar la URL relativa
    const imageUrl = `/images/${filename}`;
    console.log('✅ Imagen guardada exitosamente');
    console.log('🔗 URL final:', imageUrl);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    return imageUrl;
  } catch (error) {
    console.error('❌ Error guardando imagen:', error);
    return null;
  }
}

// Obtener o crear conversación actual
function getCurrentConversationId(forceNew = false) {
  const data = JSON.parse(fs.readFileSync(CURRENT_CONV_FILE, 'utf8'));

  if (forceNew || !data.conversationId) {
    const newId = generateConversationId();
    fs.writeFileSync(CURRENT_CONV_FILE, JSON.stringify({ conversationId: newId }, null, 2));
    console.log('🆕 Nueva conversación creada:', newId);
    return newId;
  }

  return data.conversationId;
}

// Guardar mensaje en archivo de conversación
function saveToConversation(conversationId, role, text, promptId) {
  const convFile = path.join(CONVERSATIONS_DIR, `${conversationId}.json`);

  let conversation;
  if (fs.existsSync(convFile)) {
    conversation = JSON.parse(fs.readFileSync(convFile, 'utf8'));
  } else {
    conversation = {
      id: conversationId,
      createdAt: new Date().toISOString(),
      messages: []
    };
  }

  // Agregar promptId si se proporciona y aún no existe en la conversación
  if (promptId !== undefined && promptId !== null && !conversation.promptId) {
    conversation.promptId = promptId;
  }

  // Detectar si el texto es una imagen base64 y procesarla
  let finalText = text;
  let isImageMessage = false;
  if (isBase64Image(text)) {
    console.log('🖼️  INICIANDO CONVERSIÓN DE BASE64 A IMAGEN');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    const imageUrl = saveBase64Image(text, conversationId);
    if (imageUrl) {
      console.log('🎉 CONVERSIÓN COMPLETADA');
      console.log('📥 Texto original: Base64 (', text.length, 'caracteres)');
      console.log('📤 Texto guardado:', imageUrl);
      finalText = imageUrl;
      isImageMessage = true;
    } else {
      console.log('⚠️  Error en conversión, guardando texto original');
    }
  }

  const messageObj = {
    role: role,
    text: finalText,
    timestamp: new Date().toISOString()
  };
  
  if (isImageMessage) {
    messageObj.isImage = true;
  }
  
  conversation.messages.push(messageObj);

  conversation.updatedAt = new Date().toISOString();

  fs.writeFileSync(convFile, JSON.stringify(conversation, null, 2));
  console.log(`💬 Mensaje guardado en conversación ${conversationId}`);

  return conversation;
}

// Función para extraer JSON de un texto
function extractJsonFromText(text) {
  try {
    // Buscar bloques de código JSON (```json ... ```)
    const jsonBlockMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonBlockMatch) {
      return jsonBlockMatch[1].trim();
    }

    // Buscar bloques de código sin especificar lenguaje (``` ... ```)
    const codeBlockMatch = text.match(/```\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch) {
      const content = codeBlockMatch[1].trim();
      // Verificar si es JSON válido
      try {
        JSON.parse(content);
        return content;
      } catch (e) {
        // No es JSON válido, continuar
      }
    }

    // Buscar objetos JSON directamente en el texto
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        JSON.parse(jsonMatch[0]);
        return jsonMatch[0];
      } catch (e) {
        // No es JSON válido
      }
    }

    // Si no se encuentra JSON, devolver el texto completo
    return text;
  } catch (error) {
    console.error('Error extrayendo JSON:', error);
    return text;
  }
}

// Endpoint 1: Página con el prompt
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>ChatGPT Test Server</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: 50px auto;
          padding: 20px;
          background: #f5f5f5;
        }
        .container {
          background: white;
          padding: 30px;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 {
          color: #333;
        }
        .prompt-box {
          background: #e3f2fd;
          padding: 15px;
          border-radius: 5px;
          margin: 20px 0;
          border-left: 4px solid #2196f3;
        }
        .prompt-text {
          font-size: 18px;
          font-weight: bold;
          color: #1976d2;
        }
        button {
          background: #10a37f;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 5px;
          cursor: pointer;
          font-size: 16px;
        }
        button:hover {
          background: #0d8c6c;
        }
        .stories {
          margin-top: 30px;
        }
        .story-item {
          background: #f9f9f9;
          padding: 15px;
          margin: 10px 0;
          border-radius: 5px;
          border-left: 3px solid #4caf50;
        }
        .story-date {
          font-size: 12px;
          color: #666;
          margin-bottom: 5px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🤖 ChatGPT Test Server</h1>
        <p>Este servidor proporciona un prompt para que tu extensión lo envíe a ChatGPT.</p>
        
        <div class="prompt-box">
          <div class="prompt-text">
            📝 Prompt: hola como estas
          </div>
        </div>

        <button onclick="testExtension()">🧪 Probar Extensión</button>

        <div class="stories">
          <h2>📚 Historias Generadas</h2>
          <div id="stories-list"></div>
        </div>
      </div>

      <script>
        async function testExtension() {
          alert('Usa el botón de prueba en tu extensión para enviar este prompt');
        }

        async function loadStories() {
          try {
            const response = await fetch('http://localhost:3000/api/stories');
            const data = await response.json();
            const storiesList = document.getElementById('stories-list');
            
            if (data.stories.length === 0) {
              storiesList.innerHTML = '<p>No hay historias generadas aún.</p>';
              return;
            }

            storiesList.innerHTML = data.stories
              .reverse()
              .map(story => \`
                <div class="story-item">
                  <div class="story-date">\${new Date(story.timestamp).toLocaleString()}</div>
                  <div>\${story.text}</div>
                </div>
              \`)
              .join('');
          } catch (error) {
            console.error('Error loading stories:', error);
          }
        }

        // Cargar historias al inicio
        loadStories();
        
        // Recargar cada 5 segundos
        setInterval(loadStories, 5000);
      </script>
    </body>
    </html>
  `);
});

// Endpoint 2: Obtener el prompt (lee del archivo prompt.json)
app.get('/api/prompt', (req, res) => {
  try {
    // Verificar timeout antes de procesar
    checkAndResetTimeout();

    // Leer el prompt del archivo JSON
    const data = JSON.parse(fs.readFileSync(PROMPT_FILE, 'utf8'));

    // El sistema está ocupado si hay un prompt no vacío
    const hasPrompt = data.prompt && data.prompt.trim() !== '';
    
    // Actualizar el estado de procesamiento según si hay prompt
    if (hasPrompt && !isProcessing) {
      isProcessing = true;
      currentTaskId = Date.now();
      processingStartTime = Date.now();
      console.log('🔒 Sistema bloqueado - Prompt detectado (Task ID:', currentTaskId, ')');
    }
    
    // Si no hay prompt, el sistema debe estar disponible
    if (!hasPrompt && isProcessing) {
      console.log('⚠️  Prompt vacío pero sistema marcado como ocupado - manteniendo bloqueo');
    }

    res.json({
      prompt: data.prompt || '',
      newChat: data.newChat !== false, // Por defecto true
      saveLastMessageOnly: data.saveLastMessageOnly || false,
      id: data.id || null,
      extractJson: data.extractJson || false,
      isImage: data.isImage || false,
      focused: data.focused || false,
      isProcessing: isProcessing,
      taskId: currentTaskId
    });
  } catch (error) {
    console.error('Error leyendo prompt:', error);
    res.status(500).json({ error: 'Error al leer el prompt' });
  }
});

// Endpoint para limpiar el prompt después de procesarlo
app.post('/api/prompt/clear', (req, res) => {
  try {
    // Resetear a valores por defecto
    const defaultData = {
      prompt: '',
      newChat: true,
      saveLastMessageOnly: false,
      id: null,
      extractJson: false,
      isImage: false,
      focused: false
    };

    fs.writeFileSync(PROMPT_FILE, JSON.stringify(defaultData, null, 2));

    // Desbloquear el sistema cuando se limpia el prompt
    if (isProcessing) {
      isProcessing = false;
      console.log('🔓 Sistema desbloqueado - Prompt limpiado (Task ID:', currentTaskId, ')');
      currentTaskId = null;
      processingStartTime = null;
    }

    console.log('✅ Prompt limpiado y reseteado a valores por defecto');

    res.json({ success: true });
  } catch (error) {
    console.error('Error limpiando prompt:', error);
    res.status(500).json({ error: 'Error al limpiar el prompt' });
  }
});

// Endpoint para establecer un nuevo prompt
app.post('/api/prompt/set', (req, res) => {
  try {
    // Verificar timeout antes de procesar
    const wasReset = checkAndResetTimeout();
    
    // Leer el estado actual del prompt
    const currentData = JSON.parse(fs.readFileSync(PROMPT_FILE, 'utf8'));
    const hasExistingPrompt = currentData.prompt && currentData.prompt.trim() !== '';
    
    // Verificar si el sistema está ocupado (hay un prompt pendiente)
    if (hasExistingPrompt || isProcessing) {
      console.log('⚠️  Rechazado - Sistema ocupado (hay prompt pendiente o procesando)');
      return res.status(409).json({ 
        error: 'El sistema está ocupado procesando un prompt. Intenta de nuevo más tarde.',
        isProcessing: true,
        taskId: currentTaskId,
        hasExistingPrompt: hasExistingPrompt
      });
    }
    
    if (wasReset) {
      console.log('✅ Sistema fue reseteado por timeout, ahora está disponible');
    }

    const {
      prompt,
      newChat,
      saveLastMessageOnly,
      id,
      extractJson,
      isImage,
      focused
    } = req.body;

    console.log('[Server] Recibido en /api/prompt/set:', {
      prompt: prompt ? prompt.substring(0, 100) + '...' : null,
      newChat,
      saveLastMessageOnly,
      id,
      extractJson,
      isImage,
      focused
    });

    if (prompt === undefined) {
      return res.status(400).json({ error: 'El campo "prompt" es requerido' });
    }

    // Crear objeto con el prompt y los parámetros
    const data = {
      prompt: prompt, // JSON.stringify maneja el escapado automáticamente
      newChat: newChat !== undefined ? newChat : true,
      saveLastMessageOnly: saveLastMessageOnly !== undefined ? saveLastMessageOnly : false,
      id: id !== undefined ? id : null,
      extractJson: extractJson !== undefined ? extractJson : false,
      isImage: isImage !== undefined ? isImage : false,
      focused: focused !== undefined ? focused : false
    };

    fs.writeFileSync(PROMPT_FILE, JSON.stringify(data, null, 2));

    // Bloquear el sistema al escribir un nuevo prompt
    isProcessing = true;
    currentTaskId = Date.now();
    processingStartTime = Date.now();

    console.log('🔒 Sistema bloqueado - Nuevo prompt establecido (Task ID:', currentTaskId, ')');
    console.log('✅ Prompt establecido:', {
      promptLength: prompt.length,
      newChat: data.newChat,
      saveLastMessageOnly: data.saveLastMessageOnly,
      id: data.id,
      extractJson: data.extractJson,
      isImage: data.isImage,
      focused: data.focused
    });

    res.json({
      success: true,
      message: 'Prompt establecido correctamente',
      data: data
    });
  } catch (error) {
    console.error('Error estableciendo prompt:', error);
    res.status(500).json({ error: 'Error al establecer el prompt' });
  }
});

// Endpoint 3: Guardar texto generado
app.post('/api/save', (req, res) => {
  try {
    const { text, prompt, extractJson } = req.body;

    console.log('[Server] Recibido en /api/save:', {
      text: text ? text.substring(0, 50) + '...' : null,
      prompt: prompt,
      promptId: req.body.promptId,
      extractJson: extractJson
    });

    if (!text) {
      return res.status(400).json({ error: 'El campo "text" es requerido' });
    }

    // Extraer JSON si se solicita
    let finalText = text;
    if (extractJson) {
      finalText = extractJsonFromText(text);
      console.log('📋 JSON extraído de la respuesta');
    }

    // Leer el estado del prompt para saber si es newChat y saveLastMessageOnly
    const promptData = JSON.parse(fs.readFileSync(PROMPT_FILE, 'utf8'));
    const isNewChat = promptData.newChat !== false;
    const saveLastMessageOnly = promptData.saveLastMessageOnly || false;

    // Determinar el ID de conversación a usar
    let conversationId;
    if (req.body.promptId) {
      // Si viene promptId, siempre usarlo como nombre de archivo (sin importar newChat)
      conversationId = req.body.promptId.toString();
      console.log('📌 Usando promptId como nombre de archivo:', conversationId);
      
      // Actualizar el tracking de conversación actual
      fs.writeFileSync(CURRENT_CONV_FILE, JSON.stringify({ conversationId: conversationId }, null, 2));
    } else {
      // Si no hay promptId, usar la lógica normal (crear nueva o continuar según newChat)
      conversationId = getCurrentConversationId(isNewChat);
    }

    let conversation;

    if (saveLastMessageOnly) {
      // Si saveLastMessageOnly es true, limpiar la conversación y solo guardar el último mensaje
      const convFile = path.join(CONVERSATIONS_DIR, `${conversationId}.json`);
      conversation = {
        id: conversationId,
        createdAt: fs.existsSync(convFile) 
          ? JSON.parse(fs.readFileSync(convFile, 'utf8')).createdAt 
          : new Date().toISOString(),
        messages: []
      };

      // Agregar promptId si viene en el body
      if (req.body.promptId) {
        conversation.promptId = req.body.promptId;
      }

      // Detectar si es imagen base64 y procesarla
      let finalTextToSave = finalText;
      let isImageMessage = false;
      if (isBase64Image(finalText)) {
        console.log('🖼️  INICIANDO CONVERSIÓN DE BASE64 A IMAGEN (saveLastMessageOnly)');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        const imageUrl = saveBase64Image(finalText, conversationId);
        if (imageUrl) {
          console.log('🎉 CONVERSIÓN COMPLETADA');
          console.log('📥 Texto original: Base64 (', finalText.length, 'caracteres)');
          console.log('📤 Texto guardado:', imageUrl);
          finalTextToSave = imageUrl;
          isImageMessage = true;
        } else {
          console.log('⚠️  Error en conversión, guardando texto original');
        }
      }

      // Solo agregar el último mensaje (la respuesta)
      const messageObj = {
        role: 'assistant',
        text: finalTextToSave,
        timestamp: new Date().toISOString()
      };
      
      if (isImageMessage) {
        messageObj.isImage = true;
      }
      
      conversation.messages.push(messageObj);

      conversation.updatedAt = new Date().toISOString();
      fs.writeFileSync(convFile, JSON.stringify(conversation, null, 2));
      console.log(`💬 Solo último mensaje guardado en conversación ${conversationId}`);
    } else {
      // Comportamiento normal: guardar prompt del usuario si viene
      if (prompt) {
        saveToConversation(conversationId, 'user', prompt, req.body.promptId);
      }

      // Guardar respuesta de ChatGPT
      conversation = saveToConversation(conversationId, 'assistant', finalText, req.body.promptId);
    }

    // También guardar en historias (compatibilidad)
    const data = JSON.parse(fs.readFileSync(STORIES_FILE, 'utf8'));
    data.stories.push({
      text: finalText,
      conversationId: conversationId,
      timestamp: new Date().toISOString()
    });
    fs.writeFileSync(STORIES_FILE, JSON.stringify(data, null, 2));

    console.log('✅ Respuesta guardada en conversación:', conversationId);

    // Nota: El desbloqueo se hace en /api/prompt/clear cuando la extensión limpia el prompt

    res.json({
      success: true,
      message: 'Respuesta guardada correctamente',
      conversationId: conversationId,
      messageCount: conversation.messages.length,
      total: data.stories.length
    });
  } catch (error) {
    console.error('Error guardando respuesta:', error);
    
    // En caso de error, NO desbloquear automáticamente
    // El timeout de 3 minutos se encargará si es necesario
    console.log('⚠️  Error en procesamiento - Sistema permanece bloqueado hasta timeout o limpieza manual');
    
    res.status(500).json({ error: 'Error al guardar la respuesta' });
  }
});

// Endpoint 4: Obtener todas las historias
app.get('/api/stories', (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(STORIES_FILE, 'utf8'));
    res.json(data);
  } catch (error) {
    console.error('Error leyendo historias:', error);
    res.status(500).json({ error: 'Error al leer las historias' });
  }
});

// Endpoint: Consultar estado del sistema (ocupado/disponible)
app.get('/api/status', (req, res) => {
  res.json({
    isProcessing: isProcessing,
    taskId: currentTaskId,
    available: !isProcessing
  });
});

// Endpoint 5: Listar todas las conversaciones
app.get('/api/conversations', (req, res) => {
  try {
    const files = fs.readdirSync(CONVERSATIONS_DIR);
    const conversations = files
      .filter(f => f.endsWith('.json'))
      .map(f => {
        const conv = JSON.parse(fs.readFileSync(path.join(CONVERSATIONS_DIR, f), 'utf8'));
        return {
          id: conv.id,
          createdAt: conv.createdAt,
          updatedAt: conv.updatedAt,
          messageCount: conv.messages.length
        };
      })
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    res.json({ conversations });
  } catch (error) {
    console.error('Error listando conversaciones:', error);
    res.status(500).json({ error: 'Error al listar conversaciones' });
  }
});

// Endpoint 6: Obtener una conversación específica por ID
app.get('/api/conversations/:id', (req, res) => {
  try {
    const convFile = path.join(CONVERSATIONS_DIR, `${req.params.id}.json`);

    if (!fs.existsSync(convFile)) {
      return res.status(404).json({ 
        error: 'Aún no se ha generado el archivo',
        id: req.params.id
      });
    }

    const conversation = JSON.parse(fs.readFileSync(convFile, 'utf8'));
    
    // Procesar mensajes para detectar y parsear JSON en el campo text
    if (conversation.messages && Array.isArray(conversation.messages)) {
      conversation.messages = conversation.messages.map(message => {
        if (message.text && typeof message.text === 'string') {
          try {
            // Primero intentar parsear directamente (por si es JSON string)
            const directParse = JSON.parse(message.text);
            return {
              ...message,
              text: directParse
            };
          } catch (e) {
            // Si falla el parseo directo, intentar extraer JSON del texto
            try {
              const extractedJson = extractJsonFromText(message.text);
              if (extractedJson) {
                const parsedJson = JSON.parse(extractedJson);
                return {
                  ...message,
                  text: parsedJson
                };
              }
            } catch (e2) {
              // Si todo falla, mantener el texto original
            }
          }
        }
        return message;
      });
    }
    
    res.json(conversation);
  } catch (error) {
    console.error('Error leyendo conversación:', error);
    res.status(500).json({ error: 'Error al leer la conversación' });
  }
});

// Endpoint: Eliminar conversación por ID
app.delete('/api/conversations/:id', (req, res) => {
  try {
    const convFile = path.join(CONVERSATIONS_DIR, `${req.params.id}.json`);

    if (!fs.existsSync(convFile)) {
      return res.status(404).json({ 
        error: 'Conversación no encontrada',
        id: req.params.id
      });
    }

    // Eliminar el archivo
    fs.unlinkSync(convFile);
    console.log(`🗑️ Conversación eliminada: ${req.params.id}`);

    res.json({ 
      success: true,
      message: 'Conversación eliminada exitosamente',
      id: req.params.id
    });
  } catch (error) {
    console.error('Error eliminando conversación:', error);
    res.status(500).json({ error: 'Error al eliminar la conversación' });
  }
});

// Endpoint 7: Obtener conversación actual
app.get('/api/conversations/current', (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(CURRENT_CONV_FILE, 'utf8'));

    if (!data.conversationId) {
      return res.json({ conversationId: null, conversation: null });
    }

    const convFile = path.join(CONVERSATIONS_DIR, `${data.conversationId}.json`);

    if (!fs.existsSync(convFile)) {
      return res.json({ conversationId: data.conversationId, conversation: null });
    }

    const conversation = JSON.parse(fs.readFileSync(convFile, 'utf8'));
    res.json({ conversationId: data.conversationId, conversation });
  } catch (error) {
    console.error('Error leyendo conversación actual:', error);
    res.status(500).json({ error: 'Error al leer la conversación actual' });
  }
});

// Endpoint: Consultar si se debe cerrar el popup
app.get('/api/popup/should-close', (req, res) => {
  try {
    res.json({
      shouldClose: shouldClosePopup,
      reason: closePopupReason
    });
  } catch (error) {
    console.error('Error consultando estado de popup:', error);
    res.status(500).json({ error: 'Error al consultar estado' });
  }
});

// Endpoint: Solicitar cierre del popup
app.post('/api/popup/request-close', (req, res) => {
  try {
    const { reason } = req.body;
    shouldClosePopup = true;
    closePopupReason = reason || 'Manual close requested';
    
    console.log('🔴 Solicitado cierre de popup:', closePopupReason);
    
    res.json({
      success: true,
      message: 'Cierre de popup solicitado',
      reason: closePopupReason
    });
  } catch (error) {
    console.error('Error solicitando cierre de popup:', error);
    res.status(500).json({ error: 'Error al solicitar cierre' });
  }
});

// Endpoint: Confirmar que el popup se cerró
app.post('/api/popup/closed', (req, res) => {
  try {
    console.log('✅ Popup cerrado confirmado');
    shouldClosePopup = false;
    closePopupReason = null;
    
    res.json({
      success: true,
      message: 'Cierre confirmado'
    });
  } catch (error) {
    console.error('Error confirmando cierre:', error);
    res.status(500).json({ error: 'Error al confirmar cierre' });
  }
});

// Endpoint: Resetear estado de cierre
app.post('/api/popup/reset-close', (req, res) => {
  try {
    shouldClosePopup = false;
    closePopupReason = null;
    
    console.log('🔄 Estado de cierre reseteado');
    
    res.json({
      success: true,
      message: 'Estado de cierre reseteado'
    });
  } catch (error) {
    console.error('Error reseteando estado:', error);
    res.status(500).json({ error: 'Error al resetear estado' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📝 Prompt disponible en: http://localhost:${PORT}/api/prompt`);
  console.log(`✏️  Establecer prompt: POST http://localhost:${PORT}/api/prompt/set`);
  console.log(`💾 Endpoint para guardar: POST http://localhost:${PORT}/api/save`);
  console.log(`📚 Conversaciones: http://localhost:${PORT}/api/conversations`);
  console.log(`🪟  Control de popup: http://localhost:${PORT}/api/popup/should-close`);
});
