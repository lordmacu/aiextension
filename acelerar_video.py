from moviepy import VideoFileClip

# Cargar el video
print("Cargando video...")
video = VideoFileClip("grabacion.mov")

print(f"Duración original: {video.duration} segundos")
print(f"FPS: {video.fps}")

# Aumentar la velocidad a 4x
print("Acelerando a 4x velocidad...")
video_acelerado = video.with_speed_scaled(4.0)

print(f"Duración acelerada: {video_acelerado.duration} segundos")

# Guardar como MP4
print("Guardando como MP4...")
video_acelerado.write_videofile(
    "grabacion_4x.mp4",
    codec='libx264',
    audio_codec='aac',
    fps=video.fps,
    preset='medium',
    threads=4
)

# Cerrar los clips
video.close()
video_acelerado.close()

print("¡Listo! Video guardado como grabacion_4x.mp4")
