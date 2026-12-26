import { useEffect, useRef, useState } from 'react';
import Box from '../doodle/Box';
import Icon from '../doodle/Icon';
import Line from '../doodle/Line';
import Starters from './Starters';
import Reply from './Reply';
import Thinking from './Thinking';
import Book from './Book';
import Mic from './Mic';
import Quote from './Quote';
import Chats from './Chats';
import ask from '../ask';
import { findChat, saveChat, makeId } from '../chats';

const LONGEST = 1000;
const NEAR = 160;

const findLast = (messages) => {
    const last = messages.findLast((ele) => ele.sources && ele.sources.length > 0);
    return last ? last.sources[0] : null;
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
    const [fresh, setFresh] = useState(-1);
    const end = useRef(null);
    const talk = useRef(null);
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

        const { error: problem, kind, reply, parts, sources } = await ask(question, before, part);
        const done = [...next, { who: 'tutor', text: reply, parts, kind, sources }];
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
        setFresh(done.length - 1);
        if (sources.length > 0) {
            setOpen(sources[0]);
        }
    };

    const showEnd = () => {
        if (end.current) {
            end.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    };

    const follow = () => {
        const { scrollHeight, scrollTop, clientHeight } = talk.current;
        if (scrollHeight - scrollTop - clientHeight < NEAR) {
            talk.current.scrollTop = scrollHeight;
        }
    };

    useEffect(showEnd, [messages, isWaiting]);

    const openChat = (next) => {
        const found = next ? findChat(next) : null;
        turn.current += 1;
        setPlace(found ? next : '');
        setMessages(found ? found.messages : []);
        setFresh(-1);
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
                <a className="name" href="#/">
                    <Icon name="logo" size={28} />
                    AITutor
                </a>
                <nav>
                    <button type="button" className="link open-book" onClick={() => setIsShown(true)}>
                        <Icon name="book" size={20} />
                        Book
                    </button>
                    <button
                        type="button"
                        className={`link ${isListed ? 'now' : ''}`}
                        aria-expanded={isListed}
                        onClick={() => setIsListed(!isListed)}
                    >
                        <Icon name="chats" size={20} />
                        Chats
                    </button>
                    <button type="button" className="link" onClick={() => openChat('')}>
                        <Icon name="plus" size={20} />
                        <span>
                            New<span className="wide"> chat</span>
                        </span>
                    </button>
                </nav>
            </header>
            <Line />

            <main className="desk">
                {isListed && <Chats now={chat.current} onOpen={openChat} onRemove={forget} onClose={() => setIsListed(false)} />}
                <section className="chat" aria-label="Chat with the tutor" hidden={isListed}>
                    <div ref={talk} className="talk" role="log">
                        {messages.length === 0 && !isWaiting && (
                            <div className="empty">
                                <h1>What are you stuck on?</h1>
                                <p>
                                    Ask about any word, diagram, code or exercise in the chapter. You can also select text in the book and
                                    quote it.
                                </p>
                                <Starters onAsk={(starter) => send(starter, [])} />
                            </div>
                        )}
                        {messages.map((ele, i) =>
                            ele.who === 'student' ? (
                                <Box key={i} className="mine" seed={i + 2} color="var(--mint)" fill="var(--mint)">
                                    {ele.quote && <Quote quote={ele.quote} />}
                                    {ele.text}
                                </Box>
                            ) : (
                                <Reply
                                    key={i}
                                    message={ele}
                                    isNew={i === fresh && i === messages.length - 1}
                                    open={open}
                                    onOpen={show}
                                    onGrow={i === messages.length - 1 ? follow : undefined}
                                    onPick={i === messages.length - 1 ? (text) => send(text, messages) : undefined}
                                />
                            )
                        )}
                        {isWaiting && <Thinking />}
                        <div ref={end} />
                    </div>

                    <form onSubmit={submit}>
                        {error && (
                            <p className="error" role="alert">
                                {error}
                            </p>
                        )}
                        {quote && <Quote quote={quote} onRemove={() => setQuote(null)} />}
                        <Box className="write" seed={9}>
                            <textarea
                                ref={box}
                                value={text}
                                rows={2}
                                maxLength={LONGEST}
                                placeholder={quote ? 'What do you want to know about it?' : 'Ask about the chapter'}
                                aria-label="Your question"
                                onChange={(event) => setText(event.target.value)}
                                onKeyDown={watchKeys}
                            />
                            <Mic key={turnOver} onText={addSpeech} onError={setError} onBusy={setIsSpeaking} />
                            <Box
                                as="button"
                                type="submit"
                                className="button"
                                radius={12}
                                fill="var(--green)"
                                color="var(--green)"
                                seed={3}
                                disabled={isWaiting || isSpeaking}
                            >
                                Send
                                <Icon name="send" size={20} />
                            </Box>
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
