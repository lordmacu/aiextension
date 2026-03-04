# ChatGPT Auto Assistant - Documentación Completa

Sistema automatizado de procesamiento de prompts con ChatGPT mediante extensión de Chrome.

## 📋 Tabla de Contenidos

- [Descripción General](#descripción-general)
- [Características](#características)
- [Instalación](#instalación)
- [Configuración](#configuración)
- [Uso](#uso)
- [API del Servidor](#api-del-servidor)
- [Estructura de Archivos](#estructura-de-archivos)
- [Ejemplos](#ejemplos)
- [Solución de Problemas](#solución-de-problemas)

---

## 🎯 Descripción General

Este sistema permite:
1. Definir prompts en un archivo JSON
2. La extensión detecta automáticamente nuevos prompts cada 10 segundos
3. Envía el prompt a ChatGPT
4. Espera la respuesta completa
5. Guarda la respuesta en archivos JSON
6. Opcionalmente extrae JSON de la respuesta
7. Muestra el estado mediante un ícono con colores

**Flujo completo:**
```
prompt.json → Extensión (polling) → ChatGPT → Respuesta → Servidor → conversations/
```

---

## ✨ Características

### 🔄 Procesamiento Automático
- Polling cada 10 segundos para detectar nuevos prompts
- Envío automático a ChatGPT
- Guardado automático de respuestas

### 🎨 Indicadores Visuales
El ícono de la extensión cambia de color según el estado:
- 🔘 **Gris**: Esperando nuevos prompts
- 🟠 **Naranja**: Procesando (leyendo prompt y enviando a ChatGPT)
- 🟢 **Verde**: Respuesta guardada exitosamente (se muestra 3 segundos)

### 💾 Gestión de Conversaciones
- Crear nuevas conversaciones o continuar existentes
- Guardar conversaciones completas o solo el último mensaje
- IDs personalizados para archivos de conversación
- Extracción automática de JSON de las respuestas

### 🪟 Gestión de Ventanas
- Abre ChatGPT en ventana popup automáticamente
- Cierra ventanas automáticamente cuando no se necesitan más
- Reutiliza ventanas para mantener contexto

---

## 📦 Instalación

### Requisitos Previos
- Google Chrome
- Node.js (v14 o superior)
- Cuenta de ChatGPT activa

### Instalar la Extensión

1. Abre Chrome y ve a `chrome://extensions/`
2. Activa el **"Modo de desarrollador"** (esquina superior derecha)
3. Haz clic en **"Cargar extensión sin empaquetar"**
4. Selecciona la carpeta `aiextension`
5. La extensión aparecerá con un ícono gris

### Instalar el Servidor

```bash
cd test-server
npm install
```

---

## ⚙️ Configuración

### Archivo `prompt.json`

Este es el archivo principal de configuración. Ubicación: `test-server/prompt.json`

```json
{
  "prompt": "Escribe una historia corta sobre robots",
  "newChat": true,
  "saveLastMessageOnly": false,
  "id": 12345,
  "extractJson": false,
  "focused": false
}
```

#### Parámetros:

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| `prompt` | string | Texto a enviar a ChatGPT |
| `newChat` | boolean | `true`: Crea nueva ventana de ChatGPT<br>`false`: Reutiliza ventana existente |
| `saveLastMessageOnly` | boolean | `true`: Guarda solo la última respuesta<br>`false`: Guarda toda la conversación |
| `id` | number/string/null | ID personalizado para el archivo de conversación. Si está presente, siempre se usa como nombre del archivo |
| `extractJson` | boolean | `true`: Extrae JSON de la respuesta<br>`false`: Guarda respuesta completa |
| `isImage` | boolean | `true`: La respuesta esperada es una imagen (se convierte automáticamente a archivo)<br>`false`: Respuesta de texto normal |
| `focused` | boolean | `true`: Ventana de ChatGPT aparece en primer plano<br>`false`: Ventana se abre en segundo plano (no interrumpe) |

---

## � Formatos de Respuesta

El servidor maneja diferentes tipos de respuestas de ChatGPT automáticamente. A continuación se describen todos los formatos posibles:

### 1. 📝 Respuesta de Texto Normal

**Configuración:**
```json
{
  "prompt": "Explica qué es la fotosíntesis en 50 palabras",
  "id": "fotosintesis",
  "newChat": true,
  "saveLastMessageOnly": true,
  "extractJson": false,
  "isImage": false,
  "focused": false
}
```

**Archivo guardado** (`conversations/fotosintesis.json`):
```json
{
  "id": "fotosintesis",
  "createdAt": "2026-01-26T10:30:00.000Z",
  "updatedAt": "2026-01-26T10:30:45.000Z",
  "promptId": "fotosintesis",
  "messages": [
    {
      "role": "assistant",
      "text": "La fotosíntesis es el proceso mediante el cual las plantas convierten la luz solar, agua y dióxido de carbono en glucosa y oxígeno...",
      "timestamp": "2026-01-26T10:30:45.000Z"
    }
  ]
}
```

**Características:**
- ✅ Respuesta completa de ChatGPT en el campo `text`
- ✅ Sin procesamiento adicional
- ✅ Ideal para: contenido narrativo, explicaciones, código, traducciones

---

### 2. 🔷 Respuesta con JSON Embebido

**Configuración:**
```json
{
  "prompt": "Dame 3 productos electrónicos en formato JSON con campos: nombre, precio, categoria. Devuelve SOLO el JSON.",
  "id": "productos",
  "newChat": true,
  "saveLastMessageOnly": true,
  "extractJson": true,
  "isImage": false,
  "focused": false
}
```

**Respuesta de ChatGPT:**
````
Aquí están los productos:

```json
{
  "productos": [
    {
      "nombre": "Laptop Dell XPS",
      "precio": 1299,
      "categoria": "Computadoras"
    }
  ]
}
```
````

**Archivo guardado:**
```json
{
  "id": "productos",
  "messages": [
    {
      "role": "assistant",
      "text": "{\n  \"productos\": [...]\n}",
      "timestamp": "2026-01-26T11:00:30.000Z"
    }
  ]
}
```

**Al consultar vía API GET `/api/conversations/productos`:**
```json
{
  "id": "productos",
  "messages": [
    {
      "role": "assistant",
      "text": {
        "productos": [
          {
            "nombre": "Laptop Dell XPS",
            "precio": 1299,
            "categoria": "Computadoras"
          }
        ]
      },
      "timestamp": "2026-01-26T11:00:30.000Z"
    }
  ]
}
```

**Características:**
- ✅ Con `extractJson: true` extrae JSON de bloques de código
- ✅ Al leer vía API, el JSON se parsea automáticamente
- ✅ Busca JSON en: bloques ` ```json ... ``` `, bloques ` ``` ... ``` `, o JSON directo
- ✅ Ideal para: obtener datos estructurados, APIs, configuraciones

---

### 3. 🖼️ Respuesta con Imagen (DALL-E)

**Configuración:**
```json
{
  "prompt": "Crea una imagen de un gato astronauta flotando en el espacio",
  "id": "gato_astronauta",
  "newChat": true,
  "saveLastMessageOnly": true,
  "extractJson": false,
  "isImage": true,
  "focused": false
}
```

**Proceso automático:**
1. ChatGPT genera imagen con DALL-E
2. La extensión captura imagen en formato base64
3. El servidor **detecta automáticamente** que es una imagen
4. Convierte base64 → archivo físico (PNG, JPEG, etc.)
5. Guarda archivo en `/images/`
6. Almacena URL en lugar del base64

**Archivo guardado** (`conversations/gato_astronauta.json`):
```json
{
  "id": "gato_astronauta",
  "createdAt": "2026-01-26T12:00:00.000Z",
  "updatedAt": "2026-01-26T12:00:50.000Z",
  "promptId": "gato_astronauta",
  "messages": [
    {
      "role": "assistant",
      "text": "/images/gato_astronauta_1738012345678_abc123.png",
      "timestamp": "2026-01-26T12:00:50.000Z",
      "isImage": true
    }
  ]
}
```

**Archivo físico creado:**
```
test-server/images/gato_astronauta_1738012345678_abc123.png
```

**Acceso a la imagen:**
```bash
# Vía navegador
http://localhost:54321/images/gato_astronauta_1738012345678_abc123.png

# Vía curl (descargar)
curl http://localhost:54321/images/gato_astronauta_1738012345678_abc123.png -o mi_imagen.png

# En HTML
<img src="http://localhost:54321/images/gato_astronauta_1738012345678_abc123.png" />
```

**Características:**
- ✅ Detección automática de base64 (no necesitas configurar nada especial)
- ✅ Conversión a archivos físicos optimizados
- ✅ Formatos soportados: PNG, JPEG, GIF, WEBP, BMP, SVG
- ✅ URLs accesibles vía HTTP
- ✅ Campo `isImage: true` para identificación
- ✅ Ahorra espacio (archivo en disco vs base64 en JSON)
- ✅ Nombrado único con timestamp y ID aleatorio

**Detección automática de formatos:**
- PNG: `iVBORw0KGgo...`
- JPEG: `/9j/...`
- GIF: `R0lGODlh...`
- WEBP: `UklGR...`
- BMP: `Qk0...`
- Data URLs: `data:image/png;base64,...`

---

### 4. 💬 Conversación Completa (Múltiples Mensajes)

**Primera ejecución:**
```json
{
  "prompt": "Hola, soy un desarrollador de Python",
  "id": "conversacion_dev",
  "newChat": true,
  "saveLastMessageOnly": false,
  "extractJson": false,
  "isImage": false,
  "focused": false
}
```

**Segunda ejecución (misma conversación):**
```json
{
  "prompt": "¿Qué librerías me recomiendas para web scraping?",
  "id": "conversacion_dev",
  "newChat": false,
  "saveLastMessageOnly": false,
  "extractJson": false,
  "isImage": false,
  "focused": false
}
```

**Archivo guardado** (`conversations/conversacion_dev.json`):
```json
{
  "id": "conversacion_dev",
  "createdAt": "2026-01-26T13:00:00.000Z",
  "updatedAt": "2026-01-26T13:02:30.000Z",
  "promptId": "conversacion_dev",
  "messages": [
    {
      "role": "user",
      "text": "Hola, soy un desarrollador de Python",
      "timestamp": "2026-01-26T13:00:00.000Z"
    },
    {
      "role": "assistant",
      "text": "¡Hola! Es un placer conocer a un desarrollador de Python...",
      "timestamp": "2026-01-26T13:00:15.000Z"
    },
    {
      "role": "user",
      "text": "¿Qué librerías me recomiendas para web scraping?",
      "timestamp": "2026-01-26T13:02:00.000Z"
    },
    {
      "role": "assistant",
      "text": "Para web scraping en Python, te recomiendo:\n\n1. BeautifulSoup4...",
      "timestamp": "2026-01-26T13:02:30.000Z"
    }
  ]
}
```

**Características:**
- ✅ Con `newChat: false` continúa la conversación existente
- ✅ Con `saveLastMessageOnly: false` guarda todo el historial
- ✅ Mantiene contexto entre prompts
- ✅ Ideal para: conversaciones multi-turno, debugging, asistencia interactiva

---

### 5. 📄 Solo Última Respuesta (Sin Prompt)

**Configuración:**
```json
{
  "prompt": "Dame el código completo de una API REST en Express.js",
  "id": "api_express",
  "newChat": true,
  "saveLastMessageOnly": true,
  "extractJson": false,
  "isImage": false,
  "focused": false
}
```

**Archivo guardado:**
```json
{
  "id": "api_express",
  "messages": [
    {
      "role": "assistant",
      "text": "```javascript\nconst express = require('express');\n...",
      "timestamp": "2026-01-26T14:01:20.000Z"
    }
  ]
}
```

**Características:**
- ✅ Solo guarda la respuesta de ChatGPT
- ✅ No incluye el prompt del usuario
- ✅ Ahorra espacio en el archivo
- ✅ Ideal para: resultados finales, reportes, cuando solo importa el output

---

### 6. 🪟 Ventana en Primer Plano vs Segundo Plano

#### Ventana en Primer Plano (`focused: true`)
```json
{
  "prompt": "Necesito ayuda urgente con este error",
  "id": "ayuda_urgente",
  "focused": true
}
```

**Comportamiento:**
- ✅ La ventana de ChatGPT se abre y queda visible
- ✅ Interrumpe el trabajo actual (ventana activa)
- ✅ Útil para: debugging interactivo, consultas que requieren atención

#### Ventana en Segundo Plano (`focused: false`)
```json
{
  "prompt": "Genera un reporte de ventas para enero",
  "id": "reporte_enero",
  "focused": false
}
```

**Comportamiento:**
- ✅ La ventana se abre en segundo plano
- ✅ No interrumpe el trabajo
- ✅ Ideal para: procesamiento automático, tareas batch, múltiples prompts

---

### 7. 🎨 Conversación Mixta (Texto + Imágenes)

**Escenario:** Conversación donde algunos mensajes son texto y otros son imágenes.

**Archivo guardado:**
```json
{
  "id": "tutorial_diseno",
  "messages": [
    {
      "role": "user",
      "text": "Necesito un logo para mi empresa de tecnología",
      "timestamp": "2026-01-26T16:00:00.000Z"
    },
    {
      "role": "assistant",
      "text": "Claro, te ayudo. ¿Qué estilo prefieres?",
      "timestamp": "2026-01-26T16:00:15.000Z"
    },
    {
      "role": "user",
      "text": "Minimalista y moderno, azul y blanco",
      "timestamp": "2026-01-26T16:01:00.000Z"
    },
    {
      "role": "assistant",
      "text": "/images/tutorial_diseno_logo1.png",
      "timestamp": "2026-01-26T16:02:00.000Z",
      "isImage": true
    },
    {
      "role": "user",
      "text": "Me gusta pero más simple",
      "timestamp": "2026-01-26T16:03:00.000Z"
    },
    {
      "role": "assistant",
      "text": "/images/tutorial_diseno_logo2.png",
      "timestamp": "2026-01-26T16:05:30.000Z",
      "isImage": true
    }
  ]
}
```

**Características:**
- ✅ Conversación completa con mensajes de texto e imágenes mezclados
- ✅ Cada imagen tiene su propio archivo físico
- ✅ Campo `isImage: true` identifica mensajes con imágenes
- ✅ URLs apuntan a archivos reales en `/images/`
- ✅ Ideal para: diseño iterativo, tutoriales visuales, documentación ilustrada

---

### 8. 📊 Combinaciones Avanzadas

#### Imagen + Metadata Completa
```json
{
  "prompt": "Genera una imagen de paisaje de montañas",
  "id": "paisaje",
  "newChat": true,
  "saveLastMessageOnly": false,  // ← Guarda también el prompt
  "isImage": true,
  "focused": false
}
```

**Resultado:**
```json
{
  "id": "paisaje",
  "messages": [
    {
      "role": "user",
      "text": "Genera una imagen de paisaje de montañas",
      "timestamp": "2026-01-26T15:00:00.000Z"
    },
    {
      "role": "assistant",
      "text": "/images/paisaje_1738015260000_xyz789.png",
      "timestamp": "2026-01-26T15:01:10.000Z",
      "isImage": true
    }
  ]
}
```

**Ventajas:**
- ✅ Sabes qué prompt generó cada imagen
- ✅ Útil para iteraciones y mejoras
- ✅ Historial completo de generación

#### JSON + Conversación de Contexto
```json
{
  "prompt": "Genera datos de 3 usuarios",
  "id": "usuarios",
  "newChat": true,
  "saveLastMessageOnly": false,
  "extractJson": true,
  "focused": false
}
```

Luego:
```json
{
  "prompt": "Ahora genera productos para esos usuarios",
  "id": "usuarios",
  "newChat": false,
  "saveLastMessageOnly": false,
  "extractJson": true,
  "focused": false
}
```

**Resultado:**
- ✅ Dos JSONs parseados en la misma conversación
- ✅ Mantiene contexto entre generaciones
- ✅ Ideal para: datos relacionados, sistemas complejos

---

## 🔍 Identificar Tipo de Respuesta Programáticamente

```javascript
async function procesarRespuesta(conversacionId) {
  const conv = await fetch(`http://localhost:54321/api/conversations/${conversacionId}`)
    .then(r => r.json());
  
  const ultimoMensaje = conv.messages[conv.messages.length - 1];
  
  // Detectar tipo de respuesta
  if (ultimoMensaje.isImage) {
    console.log('📸 Es una imagen:', ultimoMensaje.text);
    const imageUrl = `http://localhost:54321${ultimoMensaje.text}`;
    console.log('URL completa:', imageUrl);
    
    // Descargar o mostrar imagen
    document.getElementById('img').src = imageUrl;
    
  } else if (typeof ultimoMensaje.text === 'object') {
    console.log('📋 Es JSON parseado');
    console.log('Datos:', ultimoMensaje.text);
    
    // Procesar datos estructurados
    const datos = ultimoMensaje.text;
    procesarDatos(datos);
    
  } else {
    console.log('📝 Es texto plano');
    console.log('Contenido:', ultimoMensaje.text);
    
    // Procesar texto
    document.getElementById('output').textContent = ultimoMensaje.text;
  }
}
```

---

## 📊 Tabla Resumen de Configuraciones

| Caso de Uso | newChat | saveLastMessageOnly | extractJson | isImage | focused | Resultado |
|-------------|---------|---------------------|-------------|---------|---------|-----------|
| Respuesta simple de texto | `true` | `true` | `false` | `false` | `false` | Solo respuesta en texto |
| Extraer JSON | `true` | `true` | `true` | `false` | `false` | JSON limpio y parseado |
| Generar imagen | `true` | `true` | `false` | `true` | `false` | Imagen como archivo |
| Conversación multi-turno | `false` | `false` | `false` | `false` | `false` | Historial completo |
| Debug interactivo | `true` | `false` | `false` | `false` | `true` | Ventana visible + historial |
| Procesamiento batch | `true` | `true` | `false` | `false` | `false` | Sin interrupciones |
| Imagen con historial | `true` | `false` | `false` | `true` | `false` | Imagen + prompt guardado |
| JSON con contexto | `false` | `false` | `true` | `false` | `false` | JSONs relacionados |

---

## �🚀 Uso

### Inicio Rápido

1. **Inicia sesión en ChatGPT**
   - Ve a [chatgpt.com](https://chatgpt.com) e inicia sesión

2. **Inicia el servidor**
   ```bash
   cd test-server
   node server.js
   ```
   
   Deberías ver:
   ```
   🚀 Servidor corriendo en http://localhost:3000
   📝 Prompt disponible en: http://localhost:3000/api/prompt
   💾 Endpoint para guardar: POST http://localhost:3000/api/save
   📚 Conversaciones: http://localhost:3000/api/conversations
   ```

3. **Edita el prompt**
   
   Abre `test-server/prompt.json` y configura tu prompt:
   ```json
   {
     "prompt": "Hola, ¿cómo estás?",
     "newChat": true,
     "saveLastMessageOnly": true,
     "id": null,
     "extractJson": false
   }
   ```

4. **Observa el proceso**
   - El ícono cambiará a 🟠 (procesando)
   - Se abrirá ChatGPT automáticamente
   - El prompt se enviará
   - Cuando termine, el ícono cambiará a 🟢 (completado)
   - Después de 3 segundos volverá a 🔘 (esperando)

5. **Revisa el resultado**
   ```bash
   cat test-server/conversations/conv_*.json
   ```

### Casos de Uso

#### 1. Generar Historia y Guardar Completa

```json
{
  "prompt": "Escribe una historia corta sobre un viaje espacial",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": "historia_001",
  "extractJson": false
}
```

**Resultado:** Archivo `test-server/conversations/historia_001.json` con la historia completa.

#### 2. Generar JSON y Extraer Automáticamente

```json
{
  "prompt": "Genera un JSON con 3 productos ficticios. Cada producto debe tener: nombre, precio, categoría. Devuelve SOLO el JSON, sin explicaciones.",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": "productos_001",
  "extractJson": true
}
```

**Resultado:** Archivo `test-server/conversations/productos_001.json` con solo el JSON extraído.

#### 3. Conversación Continua con Contexto

```json
{
  "prompt": "¿Cuál es la capital de Francia?",
  "newChat": true,
  "saveLastMessageOnly": false,
  "id": null,
  "extractJson": false
}
```

Luego:
```json
{
  "prompt": "¿Y cuál es su población?",
  "newChat": false,
  "saveLastMessageOnly": false,
  "id": null,
  "extractJson": false
}
```

**Resultado:** Conversación completa guardada con contexto.

#### 4. Solo Guardar Última Respuesta con ID Personalizado

```json
{
  "prompt": "Resume este artículo: [texto largo...]",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": "resumen_articulo_789",
  "extractJson": false
}
```

**Resultado:** 
- Archivo: `test-server/conversations/resumen_articulo_789.json`
- Contenido: Solo el resumen generado
- Ventana de ChatGPT se cierra automáticamente

---

## 🔌 API del Servidor

### Endpoints Disponibles

#### `GET /api/prompt`
Obtiene el prompt actual y configuración.

**Respuesta:**
```json
{
  "prompt": "Hola",
  "newChat": true,
  "saveLastMessageOnly": false,
  "id": 12345,
  "extractJson": false
}
```

#### `POST /api/prompt/clear`
Limpia el prompt del archivo (lo pone vacío).

**Respuesta:**
```json
{
  "success": true
}
```

#### `POST /api/save`
Guarda una respuesta de ChatGPT.

**Body:**
```json
{
  "text": "Respuesta de ChatGPT",
  "prompt": "Prompt original",
  "promptId": 12345,
  "extractJson": false
}
```

**Respuesta:**
```json
{
  "success": true,
  "message": "Respuesta guardada correctamente",
  "conversationId": "12345",
  "messageCount": 1,
  "total": 10
}
```

#### `GET /api/conversations`
Lista todas las conversaciones guardadas.

**Respuesta:**
```json
{
  "conversations": [
    {
      "id": "conv_123",
      "createdAt": "2026-01-26T03:00:00.000Z",
      "updatedAt": "2026-01-26T03:05:00.000Z",
      "messageCount": 2
    }
  ]
}
```

#### `GET /api/conversations/:id`
Obtiene una conversación específica.

**Respuesta:**
```json
{
  "id": "conv_123",
  "promptId": 12345,
  "createdAt": "2026-01-26T03:00:00.000Z",
  "messages": [
    {
      "role": "assistant",
      "text": "Hola, ¿cómo estás?",
      "timestamp": "2026-01-26T03:00:00.000Z"
    }
  ],
  "updatedAt": "2026-01-26T03:00:00.000Z"
}
```

#### `GET /api/stories`
Obtiene historial de todas las respuestas (compatibilidad).

**Respuesta:**
```json
{
  "stories": [
    {
      "text": "Respuesta guardada",
      "conversationId": "conv_123",
      "timestamp": "2026-01-26T03:00:00.000Z"
    }
  ]
}
```

---

## 📁 Estructura de Archivos

```
aiextension/
├── manifest.json              # Configuración de la extensión
├── background.js              # Service worker principal
├── icons/                     # Íconos en diferentes estados
│   ├── icon16.png            # Ícono normal 16x16
│   ├── icon48.png            # Ícono normal 48x48
│   ├── icon128.png           # Ícono normal 128x128
│   ├── idle16.svg            # Gris (esperando) - no usado
│   ├── loading16.svg         # Naranja (procesando) - no usado
│   └── success16.svg         # Verde (completado) - no usado
└── scripts/
    ├── icon-state.js         # Gestión de estados del ícono
    ├── auto-polling.js       # Polling automático del servidor
    ├── chatgpt-injector.js   # Inyección de mensajes en ChatGPT
    ├── message-handler.js    # Manejo de mensajes
    ├── polling-manager.js    # Gestión de polling de respuestas
    └── window-manager.js     # Gestión de ventanas de ChatGPT

test-server/
├── server.js                 # Servidor Express
├── package.json              # Dependencias
├── prompt.json               # Configuración de prompts
├── stories.json              # Historial de respuestas
├── current-conversation.json # Tracking de conversación actual
└── conversations/            # Conversaciones guardadas
    ├── conv_123.json
    ├── 12345.json           # Con ID personalizado
    └── ...
```

---

## 📝 Ejemplos Prácticos

### Ejemplo 1: Enviar Texto Simple

Genera contenido de texto y guárdalo.

**Configuración en `prompt.json`:**
```json
{
  "prompt": "Escribe una historia corta sobre un viaje espacial",
  "newChat": true,
  "saveLastMessageOnly,
  "focused": false
}
```

**Qué hace:**
- ✅ Crea nueva ventana de ChatGPT
- ✅ Envía el prompt
- ✅ Guarda solo la respuesta (sin mensajes previos)
- ✅ Nombre del archivo: `historia_espacial_001.json`
- ✅ La ventana se abre en segundo plano (no interrumpe)
- ✅ Guarda solo la respuesta (sin mensajes previos)
- ✅ Nombre del archivo: `historia_espacial_001.json`
- ✅ La ventana se cierra automáticamente al terminar

**Resultado en `conversations/historia_espacial_001.json`:**
```json
{
  "id": "historia_espacial_001",
  "promptId": "historia_espacial_001",
  "createdAt": "2026-01-26T03:00:00.000Z",
  "messages": [
    {
      "role": "assistant",
      "text": "En el año 2157, la capitana Elena Mora comandaba la nave Odisea rumbo a Próxima Centauri. Era el primer viaje tripulado más allá del sistema solar...",
      "timestamp": "2026-01-26T03:00:12.000Z"
    }
  ],
  "updatedAt": "2026-01-26T03:00:12.000Z"
}
```

---

### Ejemplo 2: Generar y Extraer JSON

Solicita un JSON específico y guárdalo limpio.

**Configuración en `prompt.json`:**
```json
{
  "prompt": "Genera u,
  "focused": falsen JSON con información de 3 productos de tecnología. Cada producto debe tener: id (number), nombre (string), precio (number), stock (number), categoría (string). Devuelve SOLO el JSON en formato de array, sin texto adicional.",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": 8271940,
  "extractJson": true
}
```

**Qué hace:**
- ✅ ChatGPT genera JSON con posible texto explicativo
- ✅ El servidor extrae automáticamente solo el JSON
- ✅ Guarda solo el JSON limpio
- ✅ Nombre del archivo: `8271940.json`

**Respuesta de ChatGPT (ejemplo):**
```
Aquí está el JSON con los productos:

```json
[
  {
    "id": 1,
    "nombre": "Laptop Pro X1",
    "precio": 1299.99,
    "stock": 45,
    "categoría": "Computadoras"
  },
  {
    "id": 2,
    "nombre": "Mouse Gamer RGB",
    "precio": 59.99,
    "stock": 120,
    "categoría": "Accesorios"
  },
  {
    "id": 3,
    "nombre": "Monitor 4K 27\"",
    "precio": 399.99,
    "stock": 30,
    "categoría": "Pantallas"
  }
]
```

Este JSON cumple con los requisitos especificados.
```

**Resultado guardado en `conversations/8271940.json`:**
```json
{
  "id": "8271940",
  "promptId": 8271940,
  "createdAt": "2026-01-26T03:10:00.000Z",
  "messages": [
    {
      "role": "assistant",
      "text": "[\n  {\n    \"id\": 1,\n    \"nombre\": \"Laptop Pro X1\",\n    \"precio\": 1299.99,\n    \"stock\": 45,\n    \"categoría\": \"Computadoras\"\n  },\n  {\n    \"id\": 2,\n    \"nombre\": \"Mouse Gamer RGB\",\n    \"precio\": 59.99,\n    \"stock\": 120,\n    \"categoría\": \"Accesorios\"\n  },\n  {\n    \"id\": 3,\n    \"nombre\": \"Monitor 4K 27\\\"\",\n    \"precio\": 399.99,\n    \"stock\": 30,\n    \"categoría\": \"Pantallas\"\n  }\n]",
      "timestamp": "2026-01-26T03:10:08.000Z"
    }
  ],
  "updatedAt": "2026-01-26T03:10:08.000Z"
}
```

---

### Ejemplo 3: Conversación con Contexto

Mantén el contexto entre múltiples prompts.

**Primera ejecución en `prompt.json`:**
```json
{,
  "focused": true
}
```

**Qué hace:**
- ✅ Crea nueva conversación
- ✅ Guarda tanto el prompt como la respuesta
- ✅ Mantiene la ventana abierta
- ✅ La ventana aparece en primer plano (focused: true)

**Qué hace:**
- ✅ Crea nueva conversación
- ✅ Guarda tanto el prompt como la respuesta
- ✅ Mantiene la ventana abierta
- ✅ Genera ID automático (ej: `conv_1769398351360_p9gdq2vyf`)

**Respuesta de ChatGPT:**
```
¡Hola! Claro, estaré encantado de ayudarte con tu proyecto de Python. 
¿En qué estás trabajando y qué necesitas?
```

**Segunda ejecución (después de que termine la primera):**
```json
{,
  "focused": false
}
```

**Qué hace:**
- ✅ Reutiliza la misma ventana de ChatGPT
- ✅ Mantiene el contexto de la conversación anterior
- ✅ Guarda el nuevo mensaje en la misma conversación
- ✅ La ventana no se enfoca (continúas trabajando)

**Qué hace:**
- ✅ Reutiliza la misma ventana de ChatGPT
- ✅ Mantiene el contexto de la conversación anterior
- ✅ Guarda el nuevo mensaje en la misma conversación

**Resultado en `conversations/conv_1769398351360_p9gdq2vyf.json`:**
```json
{
  "id": "conv_1769398351360_p9gdq2vyf",
  "createdAt": "2026-01-26T03:15:00.000Z",
  "messages": [
    {
      "role": "user",
      "text": "Hola, soy desarrollador de Python. Necesito ayuda con mi proyecto.",
      "timestamp": "2026-01-26T03:15:00.000Z"
    },
    {
      "role": "assistant",
      "text": "¡Hola! Claro, estaré encantado de ayudarte con tu proyecto de Python...",
      "timestamp": "2026-01-26T03:15:03.000Z"
    },
    {
      "role": "user",
      "text": "Necesito crear una API REST con FastAPI. ¿Me ayudas con un ejemplo básico?",
      "timestamp": "2026-01-26T03:16:00.000Z"
    },
    {
      "role": "assistant",
      "text": "¡Por supuesto! Aquí te muestro un ejemplo básico de una API REST con FastAPI...",
      "timestamp": "2026-01-26T03:16:05.000Z"
    }
  ],
  "updatedAt": "2026-01-26T03:16:05.000Z"
}
```

---

### Ejemplo 4: Generar Múltiples Textos en Secuencia

Procesa varios prompts uno tras otro.

**Primera ejecución:**
```json
{
  "prompt": "Escribe un eslogan publicitario para una marca de café artesanal",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": "eslogan_cafe",
  "extractJson": false
}
```

Espera a que el ícono se ponga verde ✅, luego cambia a:

**Segunda ejecución:**
```json
{
  "prompt": "Escribe un eslogan publicitario para una app de fitness",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": "eslogan_fitness",
  "extractJson": false
}
```

**Resultado:**
- ✅ Archivo 1: `conversations/eslogan_cafe.json`
- ✅ Archivo 2: `conversations/eslogan_fitness.json`
- ✅ Cada uno con su respuesta independiente

---

### Ejemplo 5: Generar Código y Guardarlo

Solicita código y guárdalo como texto.

**Configuración en `prompt.json`:**
```json
{
  "prompt": "Crea una función en JavaScript que valide si un email es válido usando regex. Incluye comentarios explicativos.",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": "funcion_validar_email",
  "extractJson": false
}
```

**Resultado en `conversations/funcion_validar_email.json`:**
```json
{
  "id": "funcion_validar_email",
  "promptId": "funcion_validar_email",
  "createdAt": "2026-01-26T03:20:00.000Z",
  "messages": [
    {
      "role": "assistant",
      "text": "```javascript\n// Función para validar email usando regex\nfunction validarEmail(email) {\n  // Patrón regex para emails\n  const regex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;\n  return regex.test(email);\n}\n\n// Ejemplos de uso:\nconsole.log(validarEmail('usuario@example.com')); // true\nconsole.log(validarEmail('invalido.com')); // false\n```",
      "timestamp": "2026-01-26T03:20:05.000Z"
    }
  ],
  "updatedAt": "2026-01-26T03:20:05.000Z"
}
```

---

### Ejemplo 6: Generar JSON Complejo con Validación

Genera un JSON estructurado y complejo.

**Configuración en `prompt.json`:**
```json
{
  "prompt": "Genera un JSON que represente un sistema de biblioteca. Debe incluir: un array de 'libros' (cada libro con: id, titulo, autor, año, genero, disponible) y un array de 'prestamos' (cada préstamo con: id, idLibro, nombreUsuario, fechaPrestamo, fechaDevolucion). Genera 3 libros y 2 préstamos. Devuelve SOLO el JSON.",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": "sistema_biblioteca",
  "extractJson": true
}
```

**Resultado en `conversations/sistema_biblioteca.json`:**
```json
{
  "id": "sistema_biblioteca",
  "promptId": "sistema_biblioteca",
  "createdAt": "2026-01-26T03:25:00.000Z",
  "messages": [
    {
      "role": "assistant",
      "text": "{\n  \"libros\": [\n    {\n      \"id\": 1,\n      \"titulo\": \"Cien años de soledad\",\n      \"autor\": \"Gabriel García Márquez\",\n      \"año\": 1967,\n      \"genero\": \"Realismo mágico\",\n      \"disponible\": false\n    },\n    {\n      \"id\": 2,\n      \"titulo\": \"1984\",\n      \"autor\": \"George Orwell\",\n      \"año\": 1949,\n      \"genero\": \"Distopía\",\n      \"disponible\": true\n    },\n    {\n      \"id\": 3,\n      \"titulo\": \"El principito\",\n      \"autor\": \"Antoine de Saint-Exupéry\",\n      \"año\": 1943,\n      \"genero\": \"Fábula\",\n      \"disponible\": false\n    }\n  ],\n  \"prestamos\": [\n    {\n      \"id\": 1,\n      \"idLibro\": 1,\n      \"nombreUsuario\": \"Ana Martínez\",\n      \"fechaPrestamo\": \"2026-01-20\",\n      \"fechaDevolucion\": \"2026-02-03\"\n    },\n    {\n      \"id\": 2,\n      \"idLibro\": 3,\n      \"nombreUsuario\": \"Carlos Ruiz\",\n      \"fechaPrestamo\": \"2026-01-22\",\n      \"fechaDevolucion\": \"2026-02-05\"\n    }\n  ]\n}",
      "timestamp": "2026-01-26T03:25:10.000Z"
    }
  ],
  "updatedAt": "2026-01-26T03:25:10.000Z"
}
```

---

### Ejemplo 7: Traducción Automática

Traduce texto y guarda el resultado.

**Configuración en `prompt.json`:**
```json
{
  "prompt": "Traduce el siguiente texto al inglés de forma profesional: 'Nuestra empresa ofrece soluciones tecnológicas innovadoras para pequeñas y medianas empresas. Contamos con más de 10 años de experiencia en el sector.'",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": "traduccion_001",
  "extractJson": false
}
```

---

### Ejemplo 8: Resumen de Texto Largo

Resume un artículo o documento.

**Configuración en `prompt.json`:**
```json
{
  "prompt": "Resume este artículo en 3 puntos clave:\n\n[Aquí pegas un artículo largo de varias páginas sobre inteligencia artificial, blockchain, o cualquier tema]\n\nDevuelve solo los 3 puntos principales, sin introducción.",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": "resumen_articulo_ia",
  "extractJson": false
}
```

---

### Ejemplo 9: Generar Múltiples JSONs con IDs Numéricos

Genera datos para diferentes entidades.

**Ejecución 1 - Usuarios:**
```json
{
  "prompt": "Genera un JSON con 5 usuarios. Campos: id, username, email, role (admin/user). Devuelve SOLO el JSON.",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": 1001,
  "extractJson": true
}
```

**Ejecución 2 - Productos:**
```json
{
  "prompt": "Genera un JSON con 5 productos. Campos: id, name, price, category. Devuelve SOLO el JSON.",
  "newChat": true,
  "saveLastMessageOnly": true,
  "id": 1002,
  "extractJson": true
}
```

**Resultado:**
- ✅ `conversations/1001.json` → Usuarios
- ✅ `conversations/1002.json` → Productos

---

### Ejemplo 10: Chat Asistente con Contexto Largo

Conversación técnica manteniendo contexto.

**Ejecución 1:**
```json
{
  "prompt": "Soy nuevo en React. Explícame qué son los hooks.",
  "newChat": true,
  "saveLastMessageOnly": false,
  "id": null,
  "extractJson": false
}
```

**Ejecución 2:**
```json
{
  "prompt": "Dame un ejemplo práctico de useState",
  "newChat": false,
  "saveLastMessageOnly": false,
  "id": null,
  "extractJson": false
}
```

**Ejecución 3:**
```json
{
  "prompt": "¿Y cómo funciona useEffect?",
  "newChat": false,
  "saveLastMessageOnly": false,
  "id": null,
  "extractJson": false
}
```

**Resultado:**
- ✅ Una sola conversación con todo el contexto
- ✅ ChatGPT recuerda todo lo anterior
- ✅ Archivo único con todos los mensajes

---

## 🐛 Solución de Problemas

### El ícono no cambia de color

**Problema:** El ícono permanece gris.

**Soluciones:**
1. Verifica que el servidor esté corriendo:
   ```bash
   curl http://localhost:3000/api/prompt
   ```

2. Revisa la consola del service worker:
   - Ve a `chrome://extensions/`
   - Encuentra "ChatGPT Auto Assistant"
   - Haz clic en "service worker"
   - Busca errores en la consola

3. Recarga la extensión:
   - En `chrome://extensions/`
   - Haz clic en el botón de recargar (🔄)

### No se envía el mensaje a ChatGPT

**Problema:** La ventana se abre pero no se envía el mensaje.

**Soluciones:**
1. Verifica que estés logueado en [chatgpt.com](https://chatgpt.com)
2. Revisa la consola del navegador en la ventana de ChatGPT (F12)
3. Asegúrate de que ChatGPT no haya cambiado su interfaz

### El JSON no se extrae correctamente

**Problema:** Con `extractJson: true` se guarda todo el texto.

**Soluciones:**
1. Asegúrate de que ChatGPT devuelva el JSON en formato de código:
   ```
   Prompt sugerido: "Devuelve SOLO el JSON en un bloque de código"
   ```

2. El sistema busca JSON en este orden:
   - Bloques ` ```json ... ``` `
   - Bloques ` ``` ... ``` `
   - JSON directo `{ ... }`

3. Revisa los logs del servidor para ver qué recibe

### La ventana no se cierra automáticamente

**Problema:** Con `newChat: true` y `saveLastMessageOnly: true`, la ventana no se cierra.

**Soluciones:**
1. Verifica que ambos parámetros estén en `true`
2. Revisa los logs: `[AutoPolling] Cerrando ventana de ChatGPT...`
3. Puede haber un retraso de 1 segundo después del guardado

### Errores de sintaxis en el service worker

**Problema:** `Service worker registration failed`

**Soluciones:**
1. Verifica la sintaxis de los archivos:
   ```bash
   node -c scripts/icon-state.js
   node -c scripts/auto-polling.js
   ```

2. Asegúrate de que no haya caracteres especiales o sintaxis incorrecta

### El servidor no guarda la conversación

**Problema:** No se crea archivo en `conversations/`

**Soluciones:**
1. Verifica permisos de escritura en la carpeta
2. Revisa logs del servidor
3. Asegúrate de que el directorio `conversations/` exista

---

## 🔧 Configuración Avanzada

### Cambiar Intervalo de Polling

Edita `scripts/auto-polling.js`:

```javascript
chrome.alarms.create(ALARM_NAME, {
  delayInMinutes: 0.1,      // Primera ejecución (~6 segundos)
  periodInMinutes: 0.167    // Repetir cada ~10 segundos
});
```

Para cambiar a 5 segundos:
```javascript
periodInMinutes: 0.083  // ~5 segundos
```

### Personalizar Extracción de JSON

Edita la función `extractJsonFromText` en `server.js` para ajustar la lógica de extracción.

### Cambiar Puerto del Servidor

Edita `server.js`:

```javascript
const PORT = 3000;  // Cambiar a otro puerto
```

Y en `scripts/auto-polling.js`:

```javascript
const SERVER_URL = 'http://localhost:3000';  // Actualizar puerto
```

---

## 📊 Logs y Debugging

### Logs de la Extensión

1. Ve a `chrome://extensions/`
2. Encuentra "ChatGPT Auto Assistant"
3. Haz clic en "service worker"
4. Observa logs con prefijos:
   - `[AutoPolling]`: Detección y procesamiento de prompts
   - `[IconState]`: Cambios de estado del ícono
   - `[WindowManager]`: Gestión de ventanas
   - `[ChatGPT Injector]`: Inyección de mensajes

### Logs del Servidor

El servidor muestra logs con emojis:
- `🚀`: Servidor iniciado
- `✅`: Operación exitosa
- `🆕`: Nueva conversación
- `💬`: Mensaje guardado
- `📋`: JSON extraído
- `📌`: ID personalizado usado

---

## 🤝 Contribuciones

Este proyecto es de código abierto. Siéntete libre de:
- Reportar bugs
- Sugerir mejoras
- Hacer fork y modificar según tus necesidades

---

## 📄 Licencia

Uso personal. La extensión utiliza tu sesión activa de ChatGPT.

---

## 🔗 Enlaces Útiles

- [ChatGPT](https://chatgpt.com)
- [Chrome Extensions Documentation](https://developer.chrome.com/docs/extensions/)
- [Express.js Documentation](https://expressjs.com/)

---

**Versión:** 1.0.0  
**Última actualización:** Enero 2026
