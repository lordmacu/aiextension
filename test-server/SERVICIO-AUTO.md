# Servicio automático de ChatGPT Assistant

## Configuración

El servidor ahora usa el puerto **54321** (configurable via variable de entorno `PORT`).

## Instalación del servicio (para que se ejecute automáticamente)

### 1. Crear directorio de logs

```bash
mkdir -p /Users/cristian/aiextension/test-server/logs
```

### 2. Verificar ruta de Node.js

Primero, verifica dónde está instalado Node en tu sistema:

```bash
which node
```

Si la ruta es diferente a `/usr/local/bin/node`, edita el archivo `com.chatgpt.assistant.plist` y cambia la ruta en la línea:
```xml
<string>/usr/local/bin/node</string>
```

### 3. Copiar el archivo plist a LaunchAgents

```bash
cp /Users/cristian/aiextension/test-server/com.chatgpt.assistant.plist ~/Library/LaunchAgents/
```

### 4. Cargar el servicio

```bash
launchctl load ~/Library/LaunchAgents/com.chatgpt.assistant.plist
```

### 5. Verificar que está corriendo

```bash
launchctl list | grep chatgpt
```

Deberías ver algo como:
```
12345	0	com.chatgpt.assistant
```

También puedes verificar que el servidor responde:
```bash
curl http://localhost:54321/api/status
```

## Comandos útiles

### Detener el servicio
```bash
launchctl unload ~/Library/LaunchAgents/com.chatgpt.assistant.plist
```

### Reiniciar el servicio
```bash
launchctl unload ~/Library/LaunchAgents/com.chatgpt.assistant.plist
launchctl load ~/Library/LaunchAgents/com.chatgpt.assistant.plist
```

### Ver logs
```bash
# Ver salida normal
tail -f /Users/cristian/aiextension/test-server/logs/output.log

# Ver errores
tail -f /Users/cristian/aiextension/test-server/logs/error.log
```

### Eliminar el servicio
```bash
launchctl unload ~/Library/LaunchAgents/com.chatgpt.assistant.plist
rm ~/Library/LaunchAgents/com.chatgpt.assistant.plist
```

## Cambiar el puerto

Si quieres usar un puerto diferente, edita el archivo `~/Library/LaunchAgents/com.chatgpt.assistant.plist` y cambia:

```xml
<key>EnvironmentVariables</key>
<dict>
    <key>PORT</key>
    <string>54321</string>  <!-- Cambia esto -->
</dict>
```

Luego reinicia el servicio:
```bash
launchctl unload ~/Library/LaunchAgents/com.chatgpt.assistant.plist
launchctl load ~/Library/LaunchAgents/com.chatgpt.assistant.plist
```

## Notas

- El servicio se ejecutará automáticamente cada vez que inicies sesión en tu Mac
- Si el proceso se cierra por algún motivo, se reiniciará automáticamente (`KeepAlive`)
- Los logs se guardan en `/Users/cristian/aiextension/test-server/logs/`
- El puerto por defecto es **54321** (poco común para evitar conflictos)
