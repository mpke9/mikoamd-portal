import { PDFDocument } from 'pdf-lib';

export async function mergePdfFiles(files: File[]): Promise<Uint8Array> {
  if (files.length < 2) {
    throw new Error('Unggah minimal 2 file PDF untuk digabungkan.');
  }
  const mergedPdf = await PDFDocument.create();

  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const donorPdf = await PDFDocument.load(buffer);
    const copiedPages = await mergedPdf.copyPages(donorPdf, donorPdf.getPageIndices());
    copiedPages.forEach((page) => mergedPdf.addPage(page));
  }

  return mergedPdf.save();
}

export async function imagesToPdf(files: File[]): Promise<Uint8Array> {
  if (files.length === 0) {
    throw new Error('Pilih minimal 1 gambar JPG atau PNG.');
  }
  const pdfDoc = await PDFDocument.create();

  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const isPng = file.type === 'image/png';
    const image = isPng ? await pdfDoc.embedPng(buffer) : await pdfDoc.embedJpg(buffer);

    const page = pdfDoc.addPage([image.width, image.height]);
    page.drawImage(image, {
      x: 0,
      y: 0,
      width: image.width,
      height: image.height,
    });
  }

  return pdfDoc.save();
}
