import { useEffect, useRef, useState } from 'react';
import Box from '../doodle/Box';
import drawPage from '../pdf';

const LONGEST = 1200;
const PAUSE = 200;

const isMono = (node) => getComputedStyle(node.parentElement).fontFamily.includes('monospace');

const cleanText = (text, isCode) => {
    if (isCode) {
        return text;
    }
    return text.replace(/-\n(?=[a-z])/g, '').replace(/\s+/g, ' ');
};

const PdfPage = ({ page, first, onQuote, children }) => {
    const paper = useRef(null);
    const canvas = useRef(null);
    const layer = useRef(null);
    const [width, setWidth] = useState(0);
    const [ready, setReady] = useState(0);
    const [picked, setPicked] = useState(null);

    useEffect(() => {
        let timer = null;
        const watcher = new ResizeObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                if (paper.current && paper.current.clientWidth > 0) {
                    setWidth(paper.current.clientWidth);
                }
            }, PAUSE);
        });
        watcher.observe(paper.current);
        return () => {
            clearTimeout(timer);
            watcher.disconnect();
        };
    }, []);

    useEffect(() => {
        if (width === 0) {
            return;
        }
        let isOld = false;
        setPicked(null);
        layer.current.replaceChildren();
        const draw = async () => {
            try {
                const isDone = await drawPage({
                    index: page - first + 1,
                    canvas: canvas.current,
                    layer: layer.current,
                    width,
                    isOld: () => isOld
                });
                if (isDone) {
                    setReady(page);
                }
            } catch (err) {
                console.log('the page stays a picture:', err.message);
            }
        };
        draw();
        return () => {
            isOld = true;
        };
    }, [page, width]);

    useEffect(() => {
        let timer = null;
        const look = () => {
            const selection = window.getSelection();
            const text = selection.toString().trim();
            const isInside =
                selection.rangeCount > 0 && layer.current.contains(selection.anchorNode) && layer.current.contains(selection.focusNode);
            if (text === '' || !isInside) {
                return setPicked(null);
            }
            const isCode = isMono(selection.anchorNode) && isMono(selection.focusNode) && text.includes('\n');
            const box = selection.getRangeAt(0).getBoundingClientRect();
            const outer = paper.current.getBoundingClientRect();
            const left = Math.min(Math.max(box.left + box.width / 2 - outer.left, 60), outer.width - 60);
            const above = box.top - outer.top - 50;
            setPicked({
                text: cleanText(text, isCode).slice(0, LONGEST),
                isCode,
                left,
                top: above > 6 ? above : box.bottom - outer.top + 10
            });
        };
        const watch = () => {
            clearTimeout(timer);
            timer = setTimeout(look, PAUSE);
        };
        document.addEventListener('selectionchange', watch);
        return () => {
            clearTimeout(timer);
            document.removeEventListener('selectionchange', watch);
        };
    }, []);

    const quote = () => {
        onQuote({ text: picked.text, isCode: picked.isCode, page });
        window.getSelection().removeAllRanges();
        setPicked(null);
    };

    return (
        <div className="paper" ref={paper}>
            <img src={`/pages/${page}.webp`} alt="" width="950" height="1426" />
            <canvas
                ref={canvas}
                className={ready === page ? 'ready' : ''}
                role="img"
                aria-label={`Page ${page} of the chapter Binary Trees`}
            />
            {children}
            <div
                ref={layer}
                className="textLayer"
                onPointerDown={() => layer.current.classList.add('selecting')}
                onPointerUp={() => layer.current.classList.remove('selecting')}
                onPointerLeave={() => layer.current.classList.remove('selecting')}
            />
            {picked && (
                <Box
                    as="button"
                    type="button"
                    className="quote-button"
                    color="var(--green)"
                    fill="var(--green)"
                    seed={8}
                    style={{ left: picked.left, top: picked.top }}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={quote}
                >
                    Quote
                </Box>
            )}
        </div>
    );
};

export default PdfPage;
