import { useEffect, useRef, useState } from 'react';
import Box from '../doodle/Box';
import Icon from '../doodle/Icon';
import PdfPage from './PdfPage';

const FIRST = 133;
const LAST = 151;

const TITLE = 2.4;

const placeMark = (box, id) => {
    const isCode = id.startsWith('code');
    const top = box.top - (isCode && box.top > 10 ? TITLE : 0.6);
    const bottom = box.bottom + (isCode ? 0.9 : 0);
    return { top: `${top}%`, height: `${bottom - top}%` };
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
        const top = box ? (sheet.current.scrollHeight * box.top) / 100 - 60 : 0;
        sheet.current.scrollTo({ top, behavior: 'smooth' });
    }, [open, page, isShown]);

    const marks = open ? open.boxes.filter((ele) => ele.page === page) : [];

    return (
        <aside className={`book ${isShown ? 'shown' : ''}`} aria-label="The book page">
            <div className="turn">
                <button type="button" className="link close" onClick={onClose}>
                    <Icon name="chats" size={20} />
                    Chat
                </button>
                <span className="tip">Select text to quote it</span>
                <div className="pages">
                    <button
                        type="button"
                        className="round"
                        disabled={page === FIRST}
                        onClick={() => setPage(page - 1)}
                        aria-label="Page before"
                    >
                        <Icon name="left" size={20} />
                    </button>
                    <span aria-live="polite">Page {page}</span>
                    <button
                        type="button"
                        className="round"
                        disabled={page === LAST}
                        onClick={() => setPage(page + 1)}
                        aria-label="Next page"
                    >
                        <Icon name="right" size={20} />
                    </button>
                </div>
            </div>
            <div className="sheet" ref={sheet}>
                <PdfPage page={page} first={FIRST} onQuote={onQuote}>
                    {marks.map((ele) => (
                        <Box
                            key={`${page}-${ele.top}`}
                            className="mark"
                            color="var(--green)"
                            fill="rgba(127, 214, 164, 0.2)"
                            radius={10}
                            seed={5}
                            style={placeMark(ele, open.id)}
                        />
                    ))}
                </PdfPage>
            </div>
        </aside>
    );
};

export default Book;
