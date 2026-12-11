// Comprime la imagen en el navegador (JPEG, máx 1280px) para conexiones lentas. Objetivo < 500 KB.
export async function compressImage(file, maxSide = 1024, targetBytes = 250_000) {
  const bitmap = await loadBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  let quality = 0.8
  let blob = await toBlob(canvas, quality)
  while (blob.size > targetBytes && quality > 0.35) {
    quality -= 0.1
    blob = await toBlob(canvas, quality)
  }
  return blob
}

function toBlob(canvas, q) {
  return new Promise((res) => canvas.toBlob(res, 'image/jpeg', q))
}

function loadBitmap(file) {
  if ('createImageBitmap' in window) {
    return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => loadImg(file))
  }
  return loadImg(file)
}

function loadImg(file) {
  return new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = rej
    img.src = URL.createObjectURL(file)
  })
}
