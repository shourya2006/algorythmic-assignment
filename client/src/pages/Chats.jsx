import { useEffect, useRef, useState } from 'react';
import Box from '../doodle/Box';
import Icon from '../doodle/Icon';
import { readChats, removeChat } from '../chats';

const showTime = (time) => new Date(time).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const countQuestions = (messages) => {
    const count = messages.filter((ele) => ele.who === 'student').length;
    return count === 1 ? '1 question' : `${count} questions`;
};

const Chats = ({ now, onOpen, onRemove, onClose }) => {
    const [chats, setChats] = useState(readChats);
    const [asked, setAsked] = useState('');
    const close = useRef(null);

    useEffect(() => {
        close.current.focus();
        const watch = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        document.addEventListener('keydown', watch);
        return () => document.removeEventListener('keydown', watch);
    }, []);

    const remove = (id) => {
        if (asked !== id) {
            return setAsked(id);
        }
        setChats(removeChat(id));
        setAsked('');
        onRemove(id);
    };

    return (
        <section className="chats" aria-label="Your chats">
            <div className="chats-top">
                <h2>Your chats</h2>
                <button type="button" className="round" ref={close} onClick={onClose} aria-label="Close the list">
                    <Icon name="close" size={22} />
                </button>
            </div>
            <p className="chats-note">
                {chats.length === 0
                    ? 'Nothing here yet. Your chats are saved after the first reply.'
                    : 'Saved only in this browser, on this device.'}
            </p>
            <ul>
                {chats.map(({ id, time, messages }, i) => (
                    <li key={id}>
                        <Box
                            as="button"
                            className="old-chat"
                            seed={i + 3}
                            color={id === now ? 'var(--green)' : 'var(--line)'}
                            fill={id === now ? 'var(--mint)' : 'var(--paper)'}
                            aria-current={id === now}
                            onClick={() => onOpen(id)}
                        >
                            <span>{messages[0].text}</span>
                            <small>
                                {showTime(time)}, {countQuestions(messages)}
                            </small>
                        </Box>
                        <button
                            type="button"
                            className={asked === id ? 'sure' : 'round'}
                            onClick={() => remove(id)}
                            onBlur={() => setAsked('')}
                            aria-label={`Delete the chat ${messages[0].text}`}
                        >
                            {asked === id ? 'Sure?' : <Icon name="bin" size={20} />}
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
};

export default Chats;
