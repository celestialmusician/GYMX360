/** Shrinks a picked photo to a small square before it is stored or sent. */
export async function squarePhoto(file, size = 200) {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) throw new Error('Choose a PNG, JPG or WebP image.');
  const bmp = await createImageBitmap(file).catch(() => {
    throw new Error('That image could not be read. Try another file.');
  });
  const side = Math.min(bmp.width, bmp.height);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d').drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  bmp.close();
  return c.toDataURL('image/webp', 0.82);
}
