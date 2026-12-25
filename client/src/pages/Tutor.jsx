import { useEffect, useRef, useState } from 'react';
import Box from '../doodle/Box';
import Line from '../doodle/Line';
import STARTERS from '../starters';
import Reply from './Reply';
import Book from './Book';
import Mic from './Mic';
import ask from '../ask';

const LONGEST = 1000;

const Tutor = ({ first, onFirst }) => {
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [error, setError] = useState('');
    const [isWaiting, setIsWaiting] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [turnOver, setTurnOver] = useState(0);
    const [open, setOpen] = useState(null);
    const [isShown, setIsShown] = useState(false);
    const end = useRef(null);
    const box = useRef(null);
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

    const showEnd = () => {
        if (end.current) {
            end.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    };

    useEffect(showEnd, [messages, isWaiting]);

    const startAgain = () => {
        turn.current += 1;
        setMessages([]);
        setIsWaiting(false);
        setError('');
        setText('');
        setOpen(null);
        setIsSpeaking(false);
        setTurnOver(turnOver + 1);
    };

    const addSpeech = (heard) => {
        setText((old) => `${old.trim()} ${heard}`.trim().slice(0, LONGEST));
        box.current.focus();
    };

    const show = (source) => {
        setOpen({ ...source });
        setIsShown(true);
    };

    const submit = (event) => {
        event.preventDefault();
        if (!isWaiting && !isSpeaking) {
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
            <Line />

            <main className="desk">
                <section className="chat" aria-label="Chat with the tutor">
                    <div className="talk" role="log">
                        {messages.length === 0 && !isWaiting && (
                            <div className="empty">
                                <p>Ask about anything in the chapter: a word, a diagram, a piece of code or an exercise you are stuck on.</p>
                                {STARTERS.map(({ text: starter }) => (
                                    <button key={starter} className="plain" onClick={() => send(starter, [])}>{starter}</button>
                                ))}
                            </div>
                        )}
                        {messages.map((ele, i) => (
                            ele.who === 'student'
                                ? <Box key={i} className="mine" seed={i + 2} color="var(--soft)" fill="var(--soft)">{ele.text}</Box>
                                : <Reply key={i} message={ele} open={open} onOpen={show} onGrow={i === messages.length - 1 ? showEnd : undefined} />
                        ))}
                        {isWaiting && <p className="waiting">Looking through the chapter<span>.</span><span>.</span><span>.</span></p>}
                        <div ref={end} />
                    </div>

                    <form onSubmit={submit}>
                        {error && <p className="error" role="alert">{error}</p>}
                        <Box className="write" seed={9}>
                            <textarea
                                ref={box}
                                value={text}
                                rows={2}
                                maxLength={LONGEST}
                                placeholder="What are you stuck on?"
                                aria-label="Your question"
                                onChange={(event) => setText(event.target.value)}
                                onKeyDown={watchKeys}
                            />
                            <Mic key={turnOver} onText={addSpeech} onError={setError} onBusy={setIsSpeaking} />
                            <Box as="button" type="submit" className="button" fill="var(--mint)" color="var(--green)" seed={3} disabled={isWaiting || isSpeaking}>Send</Box>
                        </Box>
                    </form>
                </section>

                <Line isTall />
                <Book open={open} isShown={isShown} onClose={() => setIsShown(false)} />
            </main>
        </div>
    );
};

export default Tutor;
