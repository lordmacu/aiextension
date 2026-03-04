# Control de Cierre de Popup

Sistema para controlar el cierre del popup de ChatGPT desde el servidor.

## 📋 Descripción

Este sistema permite que el servidor solicite el cierre del popup de ChatGPT en cualquier momento, útil para:
- Cerrar automáticamente cuando se completa una tarea
- Cerrar por timeout
- Cerrar por condiciones específicas del negocio
- Control remoto del estado de la ventana

## 🔄 Flujo de Funcionamiento

```
Servidor solicita cierre → Extensión consulta cada 2s → Detecta solicitud → Cierra popup → Confirma al servidor
```

## 🔌 Endpoints Disponibles

### 1. `GET /api/popup/should-close`

Consulta si se debe cerrar el popup.

**Respuesta:**
```json
{
  "shouldClose": false,
  "reason": null
}
```

o cuando se solicita cierre:

```json
{
  "shouldClose": true,
  "reason": "Task completed successfully"
}
```

**Ejemplo:**
```bash
curl http://localhost:54321/api/popup/should-close
```

---

### 2. `POST /api/popup/request-close`

Solicita el cierre del popup.

**Body (JSON):**
```json
{
  "reason": "Task completed successfully"
}
```

El campo `reason` es opcional.

**Respuesta:**
```json
{
  "success": true,
  "message": "Cierre de popup solicitado",
  "reason": "Task completed successfully"
}
```

**Ejemplo con curl:**
```bash
curl -X POST http://localhost:54321/api/popup/request-close \
  -H "Content-Type: application/json" \
  -d '{"reason": "Tarea completada"}'
```

**Ejemplo con JavaScript:**
```javascript
await fetch('http://localhost:54321/api/popup/request-close', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    reason: 'Tarea completada exitosamente'
  })
});
```

**Ejemplo con Python:**
```python
import requests

requests.post('http://localhost:54321/api/popup/request-close', 
  json={'reason': 'Conversación finalizada'})
```

---

### 3. `POST /api/popup/closed`

La extensión llama a este endpoint para confirmar que el popup se cerró.

**Uso interno:** La extensión lo llama automáticamente después de cerrar la ventana.

**Respuesta:**
```json
{
  "success": true,
  "message": "Cierre confirmado"
}
```

---

### 4. `POST /api/popup/reset-close`

Resetea el estado de cierre sin cerrar nada.

**Respuesta:**
```json
{
  "success": true,
  "message": "Estado de cierre reseteado"
}
```

**Ejemplo:**
```bash
curl -X POST http://localhost:54321/api/popup/reset-close
```

---

## 💡 Casos de Uso

### 1. Cerrar después de completar una tarea

```javascript
// Después de guardar la respuesta
await fetch('http://localhost:54321/api/save', {
  method: 'POST',
  body: JSON.stringify({ text: response })
});

// Solicitar cierre
await fetch('http://localhost:54321/api/popup/request-close', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ reason: 'Response saved successfully' })
});
```

### 2. Cerrar por timeout

```javascript
// Cerrar si ha pasado mucho tiempo
setTimeout(async () => {
  await fetch('http://localhost:54321/api/popup/request-close', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason: 'Session timeout' })
  });
}, 10 * 60 * 1000); // 10 minutos
```

### 3. Cerrar condicionalmente

```python
import requests
import json

# Procesar respuesta
conversation = requests.get('http://localhost:54321/api/conversations/mi_id').json()
last_message = conversation['messages'][-1]['text']

# Cerrar si se cumple una condición
if 'completado' in last_message.lower():
    requests.post('http://localhost:54321/api/popup/request-close',
        json={'reason': 'Tarea marcada como completada'})
```

### 4. Script de automatización completo

```python
import requests
import time

def procesar_con_cierre_automatico(prompt, id_tarea):
    # 1. Enviar prompt
    requests.post('http://localhost:54321/api/prompt/set', json={
        'prompt': prompt,
        'id': id_tarea,
        'newChat': True,
        'saveLastMessageOnly': True
    })
    
    print(f'Prompt enviado: {id_tarea}')
    
    # 2. Esperar a que se complete (polling)
    for _ in range(60):  # Máximo 2 minutos
        try:
            resp = requests.get(f'http://localhost:54321/api/conversations/{id_tarea}')
            if resp.status_code == 200:
                print(f'✅ Tarea completada: {id_tarea}')
                
                # 3. Solicitar cierre del popup
                requests.post('http://localhost:54321/api/popup/request-close',
                    json={'reason': f'Tarea {id_tarea} completada'})
                
                print('🔴 Cierre de popup solicitado')
                return resp.json()
        except:
            pass
        
        time.sleep(2)
    
    print('⏰ Timeout - solicitando cierre')
    requests.post('http://localhost:54321/api/popup/request-close',
        json={'reason': 'Timeout'})
    return None

# Uso
resultado = procesar_con_cierre_automatico(
    'Genera un resumen del texto...', 
    'resumen_001'
)
```

---

## ⚙️ Configuración de la Extensión

La extensión automáticamente:
1. ✅ Inicia verificación cuando abre un popup de ChatGPT
2. ✅ Consulta cada 2 segundos el endpoint `/api/popup/should-close`
3. ✅ Cierra la ventana cuando `shouldClose = true`
4. ✅ Confirma el cierre al servidor
5. ✅ Detiene la verificación después de cerrar

**No requiere configuración adicional.**

---

## 🔍 Debugging

### Ver logs del servidor
```bash
# Cuando solicitas cierre
🔴 Solicitado cierre de popup: Task completed successfully

# Cuando se confirma cierre
✅ Popup cerrado confirmado

# Cuando se resetea
🔄 Estado de cierre reseteado
```

### Ver logs de la extensión

1. Ve a `chrome://extensions/`
2. Encuentra la extensión
3. Haz clic en "service worker"
4. Busca logs:
```
[PopupCheck] Iniciando verificación de cierre cada 2 segundos...
[PopupCheck] 🔴 Servidor solicita cerrar popup: Task completed
[PopupCheck] Cerrando ventana de ChatGPT...
[PopupCheck] ✅ Popup cerrado exitosamente
```

---

## 🚨 Notas Importantes

1. **Verificación periódica:** La extensión consulta cada 2 segundos, no es instantáneo
2. **Confirmación automática:** La extensión confirma el cierre automáticamente
3. **Estado reseteado:** Después del cierre, el estado se resetea automáticamente
4. **Ventana inexistente:** Si no hay popup abierto, se confirma igual al servidor
5. **Solo cuando hay popup:** La verificación solo se activa cuando se abre un popup

---

## 📊 Diagrama de Estados

```
Estado Inicial
    ↓
[Servidor] shouldClose = false
    ↓
[Cliente] Abre popup → Inicia verificación cada 2s
    ↓
[Servidor] POST /api/popup/request-close → shouldClose = true
    ↓
[Cliente] Detecta shouldClose = true (máximo 2s de delay)
    ↓
[Cliente] Cierra ventana de ChatGPT
    ↓
[Cliente] POST /api/popup/closed → Confirma cierre
    ↓
[Servidor] shouldClose = false (reseteado)
    ↓
[Cliente] Detiene verificación
```

---

## 🧪 Testing

### Test 1: Cierre básico
```bash
# Terminal 1: Enviar prompt
curl -X POST http://localhost:54321/api/prompt/set \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Hola", "newChat": true}'

# Esperar a que se abra el popup...

# Terminal 2: Solicitar cierre
curl -X POST http://localhost:54321/api/popup/request-close \
  -H "Content-Type: application/json" \
  -d '{"reason": "Test manual"}'

# El popup debería cerrarse en menos de 2 segundos
```

### Test 2: Verificar estado
```bash
# Consultar estado actual
curl http://localhost:54321/api/popup/should-close

# Debería devolver shouldClose: false cuando no hay solicitud
```

### Test 3: Reset manual
```bash
# Si quedó en estado incorrecto
curl -X POST http://localhost:54321/api/popup/reset-close
```

---

**Versión:** 1.0  
**Última actualización:** 27 de enero de 2026
