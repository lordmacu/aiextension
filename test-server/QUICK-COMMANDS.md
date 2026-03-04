# Quick Reference - ChatGPT Assistant Commands

## 🚀 Comandos Rápidos

```bash
# Los aliases se cargarán en la próxima terminal que abras
# Por ahora usa el comando completo:

chatgpt-ctl restart      # Reiniciar servidor
chatgpt-ctl status       # Ver estado
chatgpt-ctl logs         # Ver logs (Ctrl+C para salir)
chatgpt-ctl test         # Probar servidor
chatgpt-ctl clear-logs   # Limpiar logs
```

## 📋 Todos los Comandos

| Comando | Descripción |
|---------|-------------|
| `chatgpt-ctl start` | Iniciar servidor |
| `chatgpt-ctl stop` | Detener servidor |
| `chatgpt-ctl restart` | Reiniciar servidor |
| `chatgpt-ctl status` | Ver estado completo |
| `chatgpt-ctl logs` | Ver logs en tiempo real |
| `chatgpt-ctl errors` | Ver solo errores |
| `chatgpt-ctl clear-logs` | Limpiar logs |
| `chatgpt-ctl test` | Probar endpoints |
| `chatgpt-ctl url` | Mostrar URL |
| `chatgpt-ctl open` | Abrir en navegador |

## 🎯 Aliases (próxima terminal)

En tu próxima terminal nueva, también tendrás:

```bash
gpt-restart    # = chatgpt-ctl restart
gpt-status     # = chatgpt-ctl status
gpt-logs       # = chatgpt-ctl logs
gpt-test       # = chatgpt-ctl test
gpt            # = chatgpt-ctl
```

## 💡 Ejemplos Comunes

```bash
# Reiniciar después de cambios
chatgpt-ctl restart

# Ver si está funcionando
chatgpt-ctl status

# Debug problemas
chatgpt-ctl logs

# Limpiar logs viejos
chatgpt-ctl clear-logs
```

## 📁 Ubicación

- Comando: `/usr/local/bin/chatgpt-ctl`
- Logs: `/Users/cristian/aiextension/test-server/logs/`
- Proyecto: `/Users/cristian/aiextension/test-server/`

---

**Nota:** Los aliases cortos (gpt-*) se activarán en tu próxima terminal.  
Por ahora usa `chatgpt-ctl` que ya está disponible globalmente.
