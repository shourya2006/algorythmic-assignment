import { useEffect, useRef, useState } from 'react';
import Box from '../doodle/Box';
import Line from '../doodle/Line';
import STARTERS from '../starters';
import Reply from './Reply';
import Book from './Book';
import Mic from './Mic';
import Quote from './Quote';
import Chats from './Chats';
import ask from '../ask';
import { findChat, saveChat, makeId } from '../chats';

const LONGEST = 1000;

const findLast = (messages) => {
    for (let i = messages.length - 1; i >= 0; i--) {
        const { sources } = messages[i];
        if (sources && sources.length > 0) {
            return sources[0];
        }
    }
    return null;
};

const Tutor = ({ id, first, onFirst }) => {
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [error, setError] = useState('');
    const [isWaiting, setIsWaiting] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [quote, setQuote] = useState(null);
    const [turnOver, setTurnOver] = useState(0);
    const [open, setOpen] = useState(null);
    const [isShown, setIsShown] = useState(false);
    const [isListed, setIsListed] = useState(false);
    const end = useRef(null);
    const box = useRef(null);
    const turn = useRef(0);
    const chat = useRef('');

    const setPlace = (next) => {
        chat.current = next;
        window.history.replaceState(null, '', next ? `#/tutor/${next}` : '#/tutor');
    };

    const send = async (message, before, part = null) => {
        const question = message.trim() || (part ? 'Explain this to me.' : '');
        if (question === '') {
            return setError('Write a question first.');
        }
        turn.current += 1;
        const now = turn.current;
        const own = chat.current || makeId();
        const next = [...before, { who: 'student', text: question, quote: part }];
        setMessages(next);
        setText('');
        setQuote(null);
        setError('');
        setIsWaiting(true);

        const { error: problem, kind, reply, code, sources } = await ask(question, before, part);
        const done = [...next, { who: 'tutor', text: reply, code, kind, sources }];
        if (!problem) {
            saveChat(own, done);
        }
        if (now !== turn.current) {
            return;
        }
        setIsWaiting(false);
        if (problem) {
            setMessages(before);
            setText(question);
            setQuote(part);
            return setError(problem);
        }
        setPlace(own);
        setMessages(done);
        if (sources.length > 0) {
            setOpen(sources[0]);
        }
    };


    const showEnd = () => {
        if (end.current) {
            end.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    };

    useEffect(showEnd, [messages, isWaiting]);

    const openChat = (next) => {
        const found = next ? findChat(next) : null;
        turn.current += 1;
        setPlace(found ? next : '');
        setMessages(found ? found.messages : []);
        setIsWaiting(false);
        setError('');
        setText('');
        setQuote(null);
        setOpen(found ? findLast(found.messages) : null);
        setIsSpeaking(false);
        setIsListed(false);
        setTurnOver((old) => old + 1);
    };

    useEffect(() => {
        if (first) {
            onFirst();
            send(first, []);
        } else if (id) {
            openChat(id);
        }
    }, []);

    const forget = (gone) => {
        if (gone === chat.current) {
            openChat('');
            setIsListed(true);
        }
    };

    const addSpeech = (heard) => {
        setText((old) => `${old.trim()} ${heard}`.trim().slice(0, LONGEST));
        box.current.focus();
    };

    const addQuote = (part) => {
        setQuote(part);
        setError('');
        setIsShown(false);
        box.current.focus();
    };

    const show = (source) => {
        setOpen({ ...source });
        setIsShown(true);
    };

    const submit = (event) => {
        event.preventDefault();
        if (!isWaiting && !isSpeaking) {
            send(text, messages, quote);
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
                <nav>
                    <button className="plain open-book" onClick={() => setIsShown(true)}>Book</button>
                    <button className="plain" aria-expanded={isListed} onClick={() => setIsListed(!isListed)}>Chats</button>
                    <button className="plain" onClick={() => openChat('')}>New chat</button>
                </nav>
            </header>
            <Line />

            <main className="desk">
                {isListed && <Chats now={chat.current} onOpen={openChat} onRemove={forget} onClose={() => setIsListed(false)} />}
                <section className="chat" aria-label="Chat with the tutor" hidden={isListed}>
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
                                ? <Box key={i} className="mine" seed={i + 2} color="var(--soft)" fill="var(--soft)">
                                    {ele.quote && <Quote quote={ele.quote} />}
                                    {ele.text}
                                </Box>
                                : <Reply key={i} message={ele} open={open} onOpen={show} onGrow={i === messages.length - 1 ? showEnd : undefined} />
                        ))}
                        {isWaiting && <p className="waiting">Looking through the chapter<span>.</span><span>.</span><span>.</span></p>}
                        <div ref={end} />
                    </div>

                    <form onSubmit={submit}>
                        {error && <p className="error" role="alert">{error}</p>}
                        {quote && <Quote quote={quote} onRemove={() => setQuote(null)} />}
                        <Box className="write" seed={9}>
                            <textarea
                                ref={box}
                                value={text}
                                rows={2}
                                maxLength={LONGEST}
                                placeholder={quote ? 'What do you want to know about it?' : 'What are you stuck on?'}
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
                <Book open={open} isShown={isShown} onClose={() => setIsShown(false)} onQuote={addQuote} />
            </main>
        </div>
    );
};

export default Tutor;
