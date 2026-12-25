import { useEffect, useRef, useState } from 'react';
import Box from '../doodle/Box';
import PdfPage from './PdfPage';

const FIRST = 133;
const LAST = 151;

const TITLE = 2.4;

const placeMark = (box, id) => {
    const isCode = id.startsWith('code') && box.top > 10;
    const top = box.top - (isCode ? TITLE : 0.6);
    return { top: `${top}%`, height: `${box.bottom - top + 0.9}%` };
};

const Book = ({ open, isShown, onClose, onQuote }) => {
    const [page, setPage] = useState(FIRST);
    const sheet = useRef(null);

    useEffect(() => {
        if (open) {
            setPage(open.page);
        }
    }, [open]);

    useEffect(() => {
        const box = open && open.boxes.find((ele) => ele.page === page);
        const top = box ? sheet.current.scrollHeight * box.top / 100 - 60 : 0;
        sheet.current.scrollTo({ top, behavior: 'smooth' });
    }, [open, page, isShown]);

    const marks = open ? open.boxes.filter((ele) => ele.page === page) : [];

    return (
        <aside className={`book ${isShown ? 'shown' : ''}`} aria-label="The book page">
            <div className="turn">
                <button disabled={page === FIRST} onClick={() => setPage(page - 1)} aria-label="Page before">&larr;</button>
                <span aria-live="polite">Page {page}</span>
                <button disabled={page === LAST} onClick={() => setPage(page + 1)} aria-label="Next page">&rarr;</button>
                <button className="close" onClick={onClose}>Back to the chat</button>
            </div>
            <div className="sheet" ref={sheet}>
                <PdfPage page={page} first={FIRST} onQuote={onQuote}>
                    {marks.map((ele) => (
                        <Box key={`${page}-${ele.top}`} className="mark" color="var(--green)" fill="rgba(127, 214, 164, 0.2)" radius={10} seed={5} style={placeMark(ele, open.id)} />
                    ))}
                </PdfPage>
            </div>
        </aside>
    );
};

export default Book;
