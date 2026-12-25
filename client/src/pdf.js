import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import chapter from '../../chapter/binary-trees.pdf?url';
import { fixText } from './fixText.mjs';

let loading = null;

const load = async () => {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = worker;
    const pdf = await pdfjs.getDocument({ url: chapter, fontExtraProperties: true }).promise;
    return { pdfjs, pdf };
};

const openChapter = () => {
    if (!loading) {
        loading = load();
        loading.catch(() => {
            loading = null;
        });
    }
    return loading;
};

const readText = async (page) => {
    const content = await page.getTextContent();
    content.items.forEach((ele) => {
        if (ele.str) {
            const { name } = page.commonObjs.get(ele.fontName);
            ele.str = fixText(ele.str, name, ele.width / ele.height);
        }
    });
    return content;
};

const drawPage = async ({ index, canvas, layer, width, isOld }) => {
    const { pdfjs, pdf } = await openChapter();
    const page = await pdf.getPage(index);
    if (isOld()) {
        return false;
    }
    const scale = width / page.getViewport({ scale: 1 }).width;
    const viewport = page.getViewport({ scale });
    const sharp = page.getViewport({ scale: scale * Math.max(window.devicePixelRatio || 1, 1.5) });

    const paper = document.createElement('canvas');
    paper.width = Math.floor(sharp.width);
    paper.height = Math.floor(sharp.height);
    await page.render({ canvas: paper, viewport: sharp }).promise;
    const content = await readText(page);
    if (isOld()) {
        return false;
    }

    canvas.width = paper.width;
    canvas.height = paper.height;
    canvas.getContext('2d').drawImage(paper, 0, 0);

    layer.replaceChildren();
    layer.style.setProperty('--total-scale-factor', scale);
    const text = new pdfjs.TextLayer({ textContentSource: content, container: layer, viewport });
    await text.render();
    const end = document.createElement('div');
    end.className = 'endOfContent';
    layer.append(end);
    return true;
};

export default drawPage;
