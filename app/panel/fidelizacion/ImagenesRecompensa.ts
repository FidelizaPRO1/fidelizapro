// Compresión compartida de imágenes de recompensas. Uso exclusivo en el navegador.
export async function comprimirImagenRecompensa(archivo: File): Promise<Blob> {
  if (!['image/jpeg','image/png','image/webp'].includes(archivo.type) || archivo.size > 15 * 1024 * 1024) throw new Error("Selecciona una imagen JPG, PNG o WebP de hasta 15 MB.");
  const bitmap = await createImageBitmap(archivo);
  try {
    const canvas = document.createElement("canvas");
    const contexto = canvas.getContext("2d");
    if (!contexto) throw new Error("No se pudo preparar la imagen.");
    for (const limite of [1000, 750, 500, 320]) {
      const escala = Math.min(1, limite / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * escala));
      canvas.height = Math.max(1, Math.round(bitmap.height * escala));
      contexto.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.8));
      if (blob && blob.type === "image/webp" && blob.size <= 1000000) return blob;
    }
    throw new Error("No se pudo comprimir la imagen al tamaño permitido.");
  } finally { bitmap.close(); }
}
