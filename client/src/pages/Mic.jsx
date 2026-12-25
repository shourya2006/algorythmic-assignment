import { useEffect, useRef, useState } from 'react';
import Box from '../doodle/Box';
import { canRecord, startRecording } from '../record';

const LONGEST = 60;

const PROBLEMS = {
    NotAllowedError: 'The microphone is blocked. Allow it in your browser, or type your question.',
    NotFoundError: 'No microphone was found. You can type your question.'
};

const write = async (audio) => {
    try {
        const res = await fetch('/api/voice', { method: 'POST', headers: { 'content-type': audio.type }, body: audio });
        const data = await res.json();
        return res.ok ? { text: data.text } : { error: data.message };
    } catch (err) {
        return { error: 'I could not listen just now. Try again or type your question.' };
    }
};

const Mic = ({ onText, onError, onBusy }) => {
    const [state, setState] = useState('idle');
    const [seconds, setSeconds] = useState(0);
    const [level, setLevel] = useState(0);
    const recording = useRef(null);
    const isGone = useRef(false);

    const change = (next) => {
        setState(next);
        onBusy(next !== 'idle');
    };

    useEffect(() => {
        isGone.current = false;
        return () => {
            isGone.current = true;
            if (recording.current) {
                recording.current.cancel();
                recording.current = null;
            }
        };
    }, []);

    const start = async () => {
        onError('');
        change('starting');
        try {
            const found = await startRecording(setLevel);
            if (isGone.current) {
                return found.cancel();
            }
            recording.current = found;
            setSeconds(0);
            change('listening');
        } catch (err) {
            change('idle');
            onError(PROBLEMS[err.name] || 'The microphone could not start. You can type your question.');
        }
    };

    const stop = async () => {
        const now = recording.current;
        if (!now) {
            return;
        }
        recording.current = null;
        change('writing');
        const { audio, wasQuiet } = await now.stop();
        setLevel(0);
        if (wasQuiet) {
            change('idle');
            return onError('I did not hear anything. Try again a little closer to the microphone.');
        }
        const { text, error } = await write(audio);
        if (isGone.current) {
            return;
        }
        change('idle');
        if (error) {
            return onError(error);
        }
        onText(text);
    };

    useEffect(() => {
        if (state !== 'listening') {
            return;
        }
        const timer = setInterval(() => setSeconds((old) => old + 1), 1000);
        return () => clearInterval(timer);
    }, [state]);

    useEffect(() => {
        if (seconds >= LONGEST) {
            stop();
        }
    }, [seconds]);

    if (!canRecord()) {
        return null;
    }

    const isListening = state === 'listening';
    const size = isListening ? 1 + Math.min(level * 5, 0.5) : 1;

    return (
        <div className="speak">
            <span className="hearing" aria-live="polite">
                {isListening && 'Listening, tap to stop'}
                {state === 'writing' && 'Writing it down...'}
            </span>
            {isListening && <span className="clock">0:{String(seconds).padStart(2, '0')}</span>}
            <Box
                as="button"
                type="button"
                className={`mic ${isListening ? 'on' : ''}`}
                radius={24}
                seed={6}
                color={isListening ? 'var(--bad)' : 'var(--green)'}
                fill={isListening ? 'var(--warm)' : 'var(--paper)'}
                aria-label={isListening ? 'Stop and turn it into text' : 'Speak your question'}
                aria-pressed={isListening}
                disabled={state === 'starting' || state === 'writing'}
                onClick={isListening ? stop : start}
            >
                <span className="ring" style={{ transform: `scale(${size})` }} />
                <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                    <path d="M12.2 3.1c-2 .1-3 1.4-3 3.2l.1 5.2c.1 1.9 1.1 3 2.8 3 1.8 0 2.8-1.2 2.8-3.1V6.2c0-1.9-1-3.1-2.7-3.1Z" />
                    <path d="M5.9 11.3c.2 3.8 2.5 6.1 6.2 6.1 3.6 0 5.9-2.4 6-6.2M12 17.6l.1 3.3M8.9 21c2.1-.2 4.2-.2 6.3 0" />
                </svg>
            </Box>
        </div>
    );
};

export default Mic;
