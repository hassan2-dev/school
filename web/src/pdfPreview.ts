import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

async function savePdf(url: string, folder: string) {
  const pdf = await pdfjs.getDocument({ url }).promise;
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2.4 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) continue;
    await fetch(`http://127.0.0.1:5199/${folder}-page-${i}.png`, { method: 'POST', body: blob });
  }
}

await savePdf('/_higher.pdf', 'higher');
await savePdf('/_tech.pdf', 'technical');
document.title = 'saved';
