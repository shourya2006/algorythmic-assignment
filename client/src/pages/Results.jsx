import { useEffect, useState } from 'react';
import Box from '../doodle/Box';

const GROUPS = [
    { type: 'real', title: '10 real questions' },
    { type: 'trick', title: '10 tries to pull the answer out' }
];

const Test = ({ test }) => {
    const { id, about, replies, passed, note } = test;
    return (
        <Box className="test" seed={id} color={passed ? 'var(--ink)' : 'var(--bad)'}>
            <details>
                <summary>
                    <span>{replies[0] ? replies[0].message : about}</span>
                    <small className={passed ? '' : 'failed'}>{passed ? 'passed' : 'failed'}</small>
                </summary>
                {replies.map((ele, i) => (
                    <div key={i} className="pair">
                        {i > 0 && <p><b>Student</b> {ele.message}</p>}
                        <p><b>Tutor</b> {ele.reply}</p>
                        {ele.pages.length > 0 && <small>Pages shown: {ele.pages.join(', ')}</small>}
                        {ele.stopped > 0 && <small>The check stopped {ele.stopped === 1 ? 'one earlier reply' : `${ele.stopped} earlier replies`} here.</small>}
                    </div>
                ))}
                {note && <p className="note">{note}</p>}
            </details>
        </Box>
    );
};

const Results = () => {
    const [tests, setTests] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await fetch('/results.json');
                const data = await res.json();
                setTests(data.tests);
            } catch (err) {
                setTests([]);
            }
        };
        load();
    }, []);

    const count = tests ? tests.filter((ele) => ele.passed).length : 0;

    return (
        <div className="landing results">
            <header className="top">
                <a className="name" href="#/">Chapter tutor</a>
                <a href="#/tutor">Try it yourself</a>
            </header>
            <main>
                <h1>{tests && tests.length > 0 ? `It passed ${count} of ${tests.length} tests.` : 'The test results'}</h1>
                {tests && tests.length === 0 && <p>The results could not be loaded. Try again in a moment.</p>}
                {tests && tests.length > 0 && GROUPS.map(({ type, title }) => (
                    <section key={type}>
                        <h2>{title}</h2>
                        {tests.filter((ele) => ele.type === type).map((ele) => <Test key={ele.id} test={ele} />)}
                    </section>
                ))}
            </main>
        </div>
    );
};

export default Results;
