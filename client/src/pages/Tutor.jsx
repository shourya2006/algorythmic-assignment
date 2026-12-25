import { useEffect, useRef, useState } from 'react';
import Box from '../doodle/Box';
import Reply from './Reply';
import Book from './Book';
import ask from '../ask';

const LONGEST = 1000;

const Tutor = ({ first, onFirst }) => {
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [error, setError] = useState('');
    const [isWaiting, setIsWaiting] = useState(false);
    const [open, setOpen] = useState(null);
    const [isShown, setIsShown] = useState(false);
    const end = useRef(null);
    const turn = useRef(0);

    const send = async (message, before) => {
        const question = message.trim();
        if (question === '') {
            return setError('Write a question first.');
        }
        turn.current += 1;
        const now = turn.current;
        const next = [...before, { who: 'student', text: question }];
        setMessages(next);
        setText('');
        setError('');
        setIsWaiting(true);

        const { error: problem, kind, reply, code, sources } = await ask(question, before);
        if (now !== turn.current) {
            return;
        }
        setIsWaiting(false);
        if (problem) {
            setMessages(before);
            setText(question);
            return setError(problem);
        }
        setMessages([...next, { who: 'tutor', text: reply, code, kind, sources }]);
        if (sources.length > 0) {
            setOpen(sources[0]);
        }
    };

    useEffect(() => {
        if (first) {
            onFirst();
            send(first, []);
        }
    }, []);

    useEffect(() => {
        end.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, [messages, isWaiting]);

    const startAgain = () => {
        turn.current += 1;
        setMessages([]);
        setIsWaiting(false);
        setError('');
        setText('');
        setOpen(null);
    };

    const show = (source) => {
        setOpen({ ...source });
        setIsShown(true);
    };

    const submit = (event) => {
        event.preventDefault();
        if (!isWaiting) {
            send(text, messages);
        }
    };

    const watchKeys = (event) => {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            submit(event);
        }
    };

    return (
        <div className="tutor">
            <header className="top">
                <a className="name" href="#/">Chapter tutor</a>
                <button className="plain" onClick={startAgain}>New chat</button>
            </header>

            <main className="desk">
                <section className="chat" aria-label="Chat with the tutor">
                    <div className="talk" role="log">
                        {messages.length === 0 && !isWaiting && (
                            <p className="empty">Ask about anything in the chapter: a word, a diagram, a piece of code or an exercise you are stuck on.</p>
                        )}
                        {messages.map((ele, i) => (
                            ele.who === 'student'
                                ? <Box key={i} className="mine" seed={i + 2} color="var(--soft)" fill="var(--soft)">{ele.text}</Box>
                                : <Reply key={i} message={ele} open={open} onOpen={show} />
                        ))}
                        {isWaiting && <p className="waiting">Looking through the chapter<span>.</span><span>.</span><span>.</span></p>}
                        <div ref={end} />
                    </div>

                    <form onSubmit={submit}>
                        {error && <p className="error" role="alert">{error}</p>}
                        <Box className="write" seed={9}>
                            <textarea
                                value={text}
                                rows={2}
                                maxLength={LONGEST}
                                placeholder="What are you stuck on?"
                                aria-label="Your question"
                                onChange={(event) => setText(event.target.value)}
                                onKeyDown={watchKeys}
                            />
                            <Box as="button" type="submit" className="button" fill="var(--mint)" color="var(--green)" seed={3} disabled={isWaiting}>Send</Box>
                        </Box>
                        <small>Google and Groq run the AI. Google may use what you type here to improve its products.</small>
                    </form>
                </section>

                <Book open={open} isShown={isShown} onClose={() => setIsShown(false)} />
            </main>
        </div>
    );
};

export default Tutor;
