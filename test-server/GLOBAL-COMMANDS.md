# Comandos Globales - ChatGPT Assistant

Sistema de comandos globales para gestionar el servidor ChatGPT Assistant desde cualquier lugar en tu Mac.

## 🚀 Instalación

```bash
cd /Users/cristian/aiextension/test-server
./install-global-commands.sh
```

Luego activa los comandos:
```bash
source ~/.zshrc
```

O simplemente abre una nueva terminal.

---

## 📋 Comandos Disponibles

### Comando Principal: `chatgpt-ctl`

```bash
chatgpt-ctl {start|stop|restart|status|logs|errors|clear-logs|test|url|open}
```

### Aliases Cortos

| Alias | Equivalente | Descripción |
|-------|-------------|-------------|
| `gpt-start` | `chatgpt-ctl start` | Iniciar el servidor |
| `gpt-stop` | `chatgpt-ctl stop` | Detener el servidor |
| `gpt-restart` | `chatgpt-ctl restart` | Reiniciar el servidor |
| `gpt-status` | `chatgpt-ctl status` | Ver estado del servidor |
| `gpt-logs` | `chatgpt-ctl logs` | Ver logs en tiempo real |
| `gpt-errors` | `chatgpt-ctl errors` | Ver solo errores en tiempo real |
| `gpt-clear` | `chatgpt-ctl clear-logs` | Limpiar archivos de logs |
| `gpt-test` | `chatgpt-ctl test` | Probar endpoints del servidor |
| `gpt-url` | `chatgpt-ctl url` | Mostrar URL del servidor |
| `gpt-open` | `chatgpt-ctl open` | Abrir servidor en navegador |
| `gpt` | `chatgpt-ctl` | Alias genérico |

---

## 💡 Ejemplos de Uso

### Gestión Básica

```bash
# Iniciar servidor
gpt-start

# Ver estado
gpt-status

# Reiniciar servidor
gpt-restart

# Detener servidor
gpt-stop
```

### Monitoreo de Logs

```bash
# Ver todos los logs en tiempo real
gpt-logs

# Ver solo errores
gpt-errors

# Limpiar logs viejos
gpt-clear
```

### Testing y Debug

```bash
# Probar que el servidor funciona
gpt-test

# Ver URL del servidor
gpt-url

# Abrir en navegador
gpt-open

# Ver estado detallado con JSON
gpt-status
```

### Workflow Típico

```bash
# 1. Reiniciar servidor después de cambios
gpt-restart

# 2. Verificar que está funcionando
gpt-test

# 3. Ver logs si hay problemas
gpt-logs
# Presiona Ctrl+C para salir

# 4. Ver solo errores si algo falla
gpt-errors
```

---

## 🎨 Salida con Colores

Los comandos usan colores para mejor legibilidad:

- 🟢 **Verde**: Operaciones exitosas
- 🔵 **Azul**: Información
- 🟡 **Amarillo**: Advertencias
- 🔴 **Rojo**: Errores

### Ejemplo de `gpt-status`:

```
📊 Estado del ChatGPT Assistant Server:

✅ Servicio activo

✅ Servidor respondiendo en http://localhost:54321

Estado actual:
{
  "isProcessing": false,
  "taskId": null,
  "available": true
}
```

---

## 🔧 Comandos Detallados

### `gpt-start`

Inicia el servidor como servicio de macOS.

```bash
gpt-start
```

**Salida:**
```
🚀 Iniciando ChatGPT Assistant Server...
✅ Servicio iniciado correctamente
📊 URL: http://localhost:54321
```

---

### `gpt-stop`

Detiene el servidor.

```bash
gpt-stop
```

**Salida:**
```
🛑 Deteniendo ChatGPT Assistant Server...
✅ Servicio detenido correctamente
```

---

### `gpt-restart`

Reinicia el servidor (útil después de cambios en código).

```bash
gpt-restart
```

**Salida:**
```
🔄 Reiniciando ChatGPT Assistant Server...
✅ Servicio reiniciado correctamente
📊 URL: http://localhost:54321
```

---

### `gpt-status`

Muestra el estado detallado del servidor.

```bash
gpt-status
```

**Salida cuando está activo:**
```
📊 Estado del ChatGPT Assistant Server:

✅ Servicio activo

✅ Servidor respondiendo en http://localhost:54321

Estado actual:
{
  "isProcessing": false,
  "taskId": null,
  "available": true
}
```

**Salida cuando está inactivo:**
```
📊 Estado del ChatGPT Assistant Server:

❌ Servicio inactivo
```

---

### `gpt-logs`

Muestra los logs en tiempo real (output + errors).

```bash
gpt-logs
```

**Salida:**
```
📋 Mostrando logs del servidor...
Presiona Ctrl+C para salir

🚀 Servidor corriendo en http://localhost:54321
📝 Prompt disponible en: http://localhost:54321/api/prompt
[AutoPolling] Check: currentPrompt: (vacío)
✅ Prompt limpiado y reseteado a valores por defecto
...
```

Presiona **Ctrl+C** para salir.

---

### `gpt-errors`

Muestra solo los errores en tiempo real.

```bash
gpt-errors
```

Útil cuando solo quieres monitorear problemas.

---

### `gpt-clear`

Limpia los archivos de logs.

```bash
gpt-clear
```

**Salida:**
```
🗑️  Limpiando logs...
✅ Logs limpiados
```

---

### `gpt-test`

Prueba que los endpoints del servidor funcionan.

```bash
gpt-test
```

**Salida:**
```
🧪 Probando servidor...

Test 1/3: GET /api/status ... ✅
Test 2/3: GET /api/prompt ... ✅
Test 3/3: GET /api/conversations ... ✅

✅ Tests completados
```

---

### `gpt-url`

Muestra la URL del servidor (útil para scripts).

```bash
gpt-url
```

**Salida:**
```
http://localhost:54321
```

**Ejemplo en script:**
```bash
URL=$(gpt-url)
curl $URL/api/status
```

---

### `gpt-open`

Abre el servidor en el navegador.

```bash
gpt-open
```

Abre `http://localhost:54321` en tu navegador predeterminado.

---

## 🔄 Uso con Otras Herramientas

### Con curl

```bash
# Obtener URL del servidor
URL=$(gpt-url)

# Hacer request
curl $URL/api/status
```

### Con scripts Python

```python
import subprocess
import requests

# Asegurar que el servidor está activo
subprocess.run(['gpt-start'], check=True)

# Hacer requests
url = subprocess.check_output(['gpt-url']).decode().strip()
response = requests.get(f'{url}/api/status')
print(response.json())
```

### Con scripts Bash

```bash
#!/bin/bash

# Reiniciar servidor
gpt-restart

# Esperar a que esté listo
sleep 2

# Verificar
if gpt-test &>/dev/null; then
  echo "✅ Servidor listo"
  # Hacer algo...
else
  echo "❌ Servidor no responde"
  gpt-logs
fi
```

---

## 🛠️ Troubleshooting

### Comando no encontrado

Si después de instalar los comandos no funcionan:

```bash
# Recargar configuración
source ~/.zshrc

# O abrir nueva terminal
```

### Verificar instalación

```bash
# Ver si el comando existe
which chatgpt-ctl

# Debería mostrar:
# /usr/local/bin/chatgpt-ctl

# Ver si el symlink es correcto
ls -l /usr/local/bin/chatgpt-ctl
```

### Reinstalar comandos

```bash
cd /Users/cristian/aiextension/test-server
./install-global-commands.sh
source ~/.zshrc
```

### Ver aliases configurados

```bash
# Ver todos los aliases de GPT
alias | grep gpt
```

---

## 📁 Ubicación de Archivos

- **Script principal:** `/Users/cristian/aiextension/test-server/chatgpt-ctl`
- **Symlink global:** `/usr/local/bin/chatgpt-ctl`
- **Aliases:** `~/.zshrc`
- **Logs:**
  - Output: `/Users/cristian/aiextension/test-server/logs/output.log`
  - Errors: `/Users/cristian/aiextension/test-server/logs/error.log`

---

## 🚀 Workflows Recomendados

### Desarrollo

```bash
# 1. Hacer cambios en código
vim server.js

# 2. Reiniciar servidor
gpt-restart

# 3. Ver logs
gpt-logs

# 4. Probar
gpt-test
```

### Debug

```bash
# 1. Ver estado
gpt-status

# 2. Si hay problemas, ver errores
gpt-errors

# 3. Si necesario, limpiar y reiniciar
gpt-clear
gpt-restart
```

### Producción

```bash
# Asegurar que está corriendo
gpt-start

# Verificar salud
gpt-test

# Monitorear
gpt-logs
```

---

## 🎯 Ventajas

✅ **Disponible desde cualquier directorio** - No necesitas estar en el proyecto  
✅ **Aliases cortos** - `gpt-restart` en lugar de comandos largos  
✅ **Colores** - Fácil de leer  
✅ **Múltiples opciones** - Testing, logs, estado, etc.  
✅ **Compatible con scripts** - Puedes usar en automatización  
✅ **Sin dependencias** - Solo bash estándar  

---

**Versión:** 1.0  
**Última actualización:** 27 de enero de 2026
