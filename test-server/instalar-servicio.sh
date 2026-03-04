#!/bin/bash

# Script para instalar el servicio de ChatGPT Assistant

echo "🚀 Instalando servicio ChatGPT Assistant..."
echo ""

# 1. Crear directorio de logs
echo "📁 Creando directorio de logs..."
mkdir -p /Users/cristian/aiextension/test-server/logs

# 2. Verificar Node.js
echo ""
echo "🔍 Verificando Node.js..."
NODE_PATH=$(which node)
echo "   Node encontrado en: $NODE_PATH"

# 3. Actualizar el plist con la ruta correcta de Node
echo ""
echo "📝 Actualizando archivo plist..."
PLIST_FILE="/Users/cristian/aiextension/test-server/com.chatgpt.assistant.plist"

# Reemplazar la ruta de node en el plist
if [[ "$OSTYPE" == "darwin"* ]]; then
  sed -i '' "s|/usr/local/bin/node|$NODE_PATH|g" "$PLIST_FILE"
else
  sed -i "s|/usr/local/bin/node|$NODE_PATH|g" "$PLIST_FILE"
fi

# 4. Copiar a LaunchAgents
echo ""
echo "📦 Copiando servicio a LaunchAgents..."
cp "$PLIST_FILE" ~/Library/LaunchAgents/

# 5. Cargar el servicio
echo ""
echo "▶️  Cargando servicio..."
launchctl unload ~/Library/LaunchAgents/com.chatgpt.assistant.plist 2>/dev/null
launchctl load ~/Library/LaunchAgents/com.chatgpt.assistant.plist

# 6. Esperar un momento
sleep 2

# 7. Verificar
echo ""
echo "✅ Verificando servicio..."
if launchctl list | grep -q "com.chatgpt.assistant"; then
  echo "   ✅ Servicio cargado correctamente"
else
  echo "   ❌ Error: El servicio no se cargó"
  exit 1
fi

# 8. Probar el servidor
echo ""
echo "🌐 Probando servidor en puerto 54321..."
sleep 2
if curl -s http://localhost:54321/api/status > /dev/null; then
  echo "   ✅ Servidor respondiendo correctamente"
else
  echo "   ⚠️  Servidor no responde aún (puede tardar unos segundos)"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✨ Instalación completada"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📊 Comandos útiles:"
echo ""
echo "  Ver logs:      tail -f ~/aiextension/test-server/logs/output.log"
echo "  Ver errores:   tail -f ~/aiextension/test-server/logs/error.log"
echo "  Detener:       launchctl unload ~/Library/LaunchAgents/com.chatgpt.assistant.plist"
echo "  Reiniciar:     launchctl unload ~/Library/LaunchAgents/com.chatgpt.assistant.plist && launchctl load ~/Library/LaunchAgents/com.chatgpt.assistant.plist"
echo ""
echo "🌐 El servidor está corriendo en: http://localhost:54321"
echo ""
