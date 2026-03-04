# ChatGPT Floating Assistant

Una extensión de Chrome que te permite usar ChatGPT desde cualquier página web con un widget flotante.

## 🚀 Instalación

1. **Convierte los iconos SVG a PNG** (opcional pero recomendado):
   - Usa cualquier herramienta online como [cloudconvert.com](https://cloudconvert.com/svg-to-png)
   - O simplemente renombra los archivos `.svg` a `.png` en la carpeta `icons/`

2. **Carga la extensión en Chrome**:
   - Abre Chrome y ve a `chrome://extensions/`
   - Activa el "Modo desarrollador" (esquina superior derecha)
   - Haz clic en "Cargar descomprimida"
   - Selecciona la carpeta `aiextension`

3. **Inicia sesión en ChatGPT**:
   - Ve a [chatgpt.com](https://chatgpt.com) e inicia sesión
   - ¡Listo! Ahora puedes usar el widget en cualquier página

## 📖 Uso

- **Abrir el widget**: Haz clic en el botón verde flotante (esquina inferior izquierda)
- **Escribir mensajes**: Escribe en el input y presiona Enter o el botón enviar
- **Adjuntar imágenes**: Haz clic en el icono de imagen o arrastra una imagen al input
- **Mover el widget**: Arrastra el header del widget
- **Nueva conversación**: Haz clic en el botón "+"
- **Toggle rápido**: Haz clic en el icono de la extensión en la barra de herramientas

## ⚠️ Notas importantes

- Debes estar logueado en chatgpt.com para que funcione
- La extensión usa tu sesión activa de ChatGPT
- Es para uso personal únicamente
- La API de ChatGPT puede cambiar, lo que podría romper la extensión

## 🔧 Solución de problemas

### "No estás logueado en ChatGPT"
- Ve a [chatgpt.com](https://chatgpt.com) e inicia sesión
- Refresca la página donde quieres usar el widget

### "Sesión expirada"
- Refresca la página de ChatGPT para renovar tu sesión
- Vuelve a intentar en el widget

### El widget no aparece
- Asegúrate de que la extensión está habilitada en `chrome://extensions/`
- Algunos sitios bloquean content scripts (bancos, sitios seguros)
- Refresca la página

## 📁 Estructura de archivos

```
aiextension/
├── manifest.json      # Configuración de la extensión
├── background.js      # Service worker (maneja API calls)
├── content.js         # Inyecta el widget en las páginas
├── styles.css         # Estilos del widget
├── icons/
│   ├── icon16.svg
│   ├── icon48.svg
│   └── icon128.svg
└── README.md
```

## 🎨 Personalización

Puedes modificar `styles.css` para cambiar:
- Colores del tema
- Posición del widget
- Tamaño del widget
- Animaciones

## 📄 Licencia

Uso personal únicamente. No redistribuir.
