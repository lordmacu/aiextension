# Instrucciones de Prueba

## Para probar la nueva funcionalidad:

1. **Recarga la extensión en Chrome**:
   - Ve a `chrome://extensions/`
   - Encuentra "ChatGPT Auto Assistant"
   - Haz clic en el ícono de recargar (🔄)

2. **Verifica que el servidor esté corriendo**:
   ```bash
   cd test-server
   node server.js
   ```

3. **Modifica el prompt.json**:
   ```json
   {
     "prompt": "Hola, cuéntame un chiste",
     "newChat": true,
     "saveLastMessageOnly": false
   }
   ```

4. **Observa el ícono de la extensión**:
   - Debería cambiar a spinner azul (procesando)
   - Luego a check verde (completado)
   - Y después de 3 segundos volver al normal

5. **Prueba múltiples prompts**:
   - Mientras está procesando, cambia el prompt.json
   - El ícono debería mantener el spinner
   - Cuando termine cada uno, mostrará el check

## Estados del ícono:

- **Normal** (🔵): Esperando nuevos prompts
- **Loading** (🔄): Procesando un prompt en ChatGPT
- **Success** (✅): Respuesta guardada exitosamente

## Logs útiles:

- **Background script**: `chrome://extensions/` > ChatGPT Auto Assistant > "service worker"
- **Servidor**: Terminal donde ejecutaste `node server.js`
