# ChatGPT Auto Assistant

Extensión de Chrome que procesa automáticamente prompts desde un servidor local y obtiene respuestas de ChatGPT.

## 🎯 Características

- **Procesamiento automático**: Detecta nuevos prompts cada 10 segundos
- **Indicadores visuales**: 
  - 🔵 Ícono normal: En espera
  - 🔄 Spinner azul: Procesando prompt
  - ✅ Check verde: Guardado exitosamente (3 segundos, luego vuelve a normal)
- **Sin interfaz de chat**: La extensión trabaja automáticamente en segundo plano
- **Gestión de conversaciones**: Puede crear nuevos chats o continuar en el mismo
- **Guardado selectivo**: Opción de guardar solo el último mensaje o toda la conversación

## 📦 Instalación

1. Abre Chrome y ve a `chrome://extensions/`
2. Activa el "Modo de desarrollador" (esquina superior derecha)
3. Haz clic en "Cargar extensión sin empaquetar"
4. Selecciona la carpeta de la extensión

## 🚀 Uso

1. Inicia el servidor de prueba:
   ```bash
   cd test-server
   npm install
   node server.js
   ```

2. La extensión detectará automáticamente nuevos prompts del servidor

3. Estados visuales del ícono:
   - **Esperando**: Ícono normal (ChatGPT logo)
   - **Procesando**: Spinner azul animado
   - **Completado**: Check verde (por 3 segundos)

4. Si llega un nuevo prompt mientras está procesando uno anterior, el spinner se mantiene

## 🔧 Configuración del Servidor

El servidor lee prompts desde `test-server/prompt.json`:

```json
{
  "prompt": "Escribe una historia corta",
  "newChat": false,
  "saveLastMessageOnly": false
}
```

### Parámetros:

- **prompt**: El texto a enviar a ChatGPT
- **newChat**: 
  - `true`: Crea una nueva ventana de ChatGPT
  - `false`: Reutiliza la ventana existente
- **saveLastMessageOnly**:
  - `true`: Guarda solo la última respuesta (útil para mantener contexto en el chat pero guardar solo el resultado final)
  - `false`: Guarda toda la conversación

## 💾 Guardado de Respuestas

Las respuestas se guardan automáticamente en:
- `test-server/conversations/`: Conversaciones completas (archivos JSON individuales)
- `test-server/stories.json`: Histórico de todas las respuestas

## 📁 Estructura del Proyecto

```
aiextension/
├── manifest.json           # Configuración de la extensión
├── background.js           # Service worker principal
├── content.js              # Script para páginas web (no usado actualmente)
├── styles.css              # Estilos (no usado actualmente)
├── icons/
│   ├── icon16.png         # Ícono normal 16x16
│   ├── icon48.png         # Ícono normal 48x48
│   ├── loading16.svg      # Spinner 16x16
│   ├── loading48.svg      # Spinner 48x48
│   ├── success16.svg      # Check 16x16
│   └── success48.svg      # Check 48x48
└── scripts/
    ├── icon-state.js      # Gestión de estados del ícono
    ├── auto-polling.js    # Polling automático del servidor
    ├── chatgpt-injector.js # Inyección de mensajes en ChatGPT
    ├── message-handler.js # Manejo de mensajes
    ├── polling-manager.js # Gestión de polling de respuestas
    └── window-manager.js  # Gestión de ventanas de ChatGPT
```

## 🔄 Flujo de Trabajo

1. **Polling**: La extensión verifica cada 10 segundos si hay un nuevo prompt en el servidor
2. **Detección**: Si encuentra un prompt diferente al último procesado:
   - Cambia el ícono a spinner (loading)
   - Guarda el prompt localmente para evitar duplicados
   - Limpia el prompt del servidor
3. **Procesamiento**:
   - Abre o enfoca la ventana de ChatGPT
   - Si `newChat: true`, navega a un nuevo chat
   - Inyecta el prompt en ChatGPT
   - Espera la respuesta (polling cada 2 segundos)
4. **Guardado**:
   - Cuando detecta la respuesta completa, la envía al servidor
   - Cambia el ícono a check (success)
   - Después de 3 segundos, vuelve a ícono normal
5. **Repetición**: Vuelve al paso 1

## ⚠️ Requisitos

- Debes estar logueado en [chatgpt.com](https://chatgpt.com)
- El servidor debe estar corriendo en `http://localhost:3000`
- Chrome debe permitir la extensión cargar scripts en ChatGPT

## 🐛 Solución de Problemas

### El ícono no cambia
- Verifica que el servidor esté corriendo
- Revisa la consola del background script (chrome://extensions/ > Detalles > Inspeccionar vistas > service worker)

### No envía mensajes a ChatGPT
- Asegúrate de estar logueado en chatgpt.com
- Verifica que la extensión tenga permisos para el sitio

### Respuestas no se guardan
- Confirma que el servidor esté recibiendo los POST en `/api/save`
- Revisa los logs del servidor

## 📝 Licencia

Uso personal. La extensión usa tu sesión activa de ChatGPT.
