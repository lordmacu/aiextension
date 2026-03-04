#!/bin/bash

# Script para instalar comandos globales de ChatGPT Assistant

echo "🚀 Instalando comandos globales de ChatGPT Assistant..."
echo ""

PROJECT_DIR="/Users/cristian/aiextension/test-server"
SCRIPT_PATH="$PROJECT_DIR/chatgpt-ctl"

# 1. Crear symlink en /usr/local/bin
echo "📁 Creando comando global 'chatgpt-ctl'..."
if [ -L /usr/local/bin/chatgpt-ctl ]; then
  sudo rm /usr/local/bin/chatgpt-ctl
fi
sudo ln -s "$SCRIPT_PATH" /usr/local/bin/chatgpt-ctl

if [ -L /usr/local/bin/chatgpt-ctl ]; then
  echo "   ✅ Comando 'chatgpt-ctl' instalado"
else
  echo "   ❌ Error al instalar comando"
  exit 1
fi

# 2. Agregar aliases al .zshrc
echo ""
echo "📝 Agregando aliases a .zshrc..."

ZSHRC="$HOME/.zshrc"
ALIASES_MARKER="# ChatGPT Assistant Aliases"

# Eliminar aliases antiguos si existen
if grep -q "$ALIASES_MARKER" "$ZSHRC" 2>/dev/null; then
  echo "   ⚠️  Aliases existentes encontrados, actualizando..."
  # Crear backup
  cp "$ZSHRC" "${ZSHRC}.backup.$(date +%Y%m%d_%H%M%S)"
  # Eliminar bloque antiguo
  sed -i '' "/$ALIASES_MARKER/,/# End ChatGPT Assistant Aliases/d" "$ZSHRC"
fi

# Agregar nuevos aliases
cat >> "$ZSHRC" << 'EOF'

# ChatGPT Assistant Aliases
alias gpt-start='chatgpt-ctl start'
alias gpt-stop='chatgpt-ctl stop'
alias gpt-restart='chatgpt-ctl restart'
alias gpt-status='chatgpt-ctl status'
alias gpt-logs='chatgpt-ctl logs'
alias gpt-errors='chatgpt-ctl errors'
alias gpt-clear='chatgpt-ctl clear-logs'
alias gpt-test='chatgpt-ctl test'
alias gpt-url='chatgpt-ctl url'
alias gpt-open='chatgpt-ctl open'
alias gpt='chatgpt-ctl'
# End ChatGPT Assistant Aliases
EOF

echo "   ✅ Aliases agregados a .zshrc"

# 3. Recargar .zshrc
echo ""
echo "🔄 Para activar los comandos en esta sesión, ejecuta:"
echo "   source ~/.zshrc"
echo ""
echo "O abre una nueva terminal."
echo ""

# 4. Mostrar comandos disponibles
echo "✅ Instalación completada!"
echo ""
echo "═══════════════════════════════════════════════════════════"
echo "📋 COMANDOS DISPONIBLES:"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "Comando completo:"
echo "  chatgpt-ctl {start|stop|restart|status|logs|errors|clear-logs|test|url|open}"
echo ""
echo "Aliases cortos:"
echo "  gpt-start      - Iniciar servidor"
echo "  gpt-stop       - Detener servidor"
echo "  gpt-restart    - Reiniciar servidor"
echo "  gpt-status     - Ver estado"
echo "  gpt-logs       - Ver logs en tiempo real"
echo "  gpt-errors     - Ver solo errores"
echo "  gpt-clear      - Limpiar logs"
echo "  gpt-test       - Probar endpoints"
echo "  gpt-url        - Mostrar URL"
echo "  gpt-open       - Abrir en navegador"
echo "  gpt            - Alias de chatgpt-ctl"
echo ""
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "Ejemplos de uso:"
echo "  gpt-restart          # Reiniciar servidor"
echo "  gpt-logs             # Ver logs"
echo "  gpt status           # Ver estado"
echo "  chatgpt-ctl test     # Probar servidor"
echo ""
echo "═══════════════════════════════════════════════════════════"
