import Box from '../doodle/Box';
import Tree from '../doodle/Tree';

const STARTERS = [
    { text: 'Why does 8.5 end up under 8?', about: 'a diagram' },
    { text: 'What does splice(u) do, line by line?', about: 'some code' },
    { text: 'Just give me the answer to Exercise 6.13', about: 'nice try' }
];

const Landing = ({ onAsk }) => (
    <div className="landing">
        <header className="top">
            <span className="name">Chapter tutor</span>
            <a href="#/tests">See how it did in 20 tests</a>
        </header>

        <main>
            <section className="hero">
                <div>
                    <h1>It walks you there. The last step is yours.</h1>
                    <p>A tutor for one book chapter, Binary Trees. Ask about its text, code or diagrams and see the page it used. Ask for a solution and you get a hint.</p>
                    <Box as="button" className="button main" fill="var(--mint)" color="var(--green)" seed={4} onClick={() => onAsk('')}>Start learning</Box>
                </div>
                <Tree />
            </section>

            <section className="starters">
                <h2>Try asking</h2>
                {STARTERS.map(({ text, about }, i) => (
                    <Box as="button" key={text} className="starter" seed={i + 7} onClick={() => onAsk(text)}>
                        <span>{text}</span>
                        <small>{about}</small>
                    </Box>
                ))}
            </section>
        </main>

        <footer>
            The chapter comes from <a href="https://opendatastructures.org">Open Data Structures</a> by Pat Morin, used under <a href="https://creativecommons.org/licenses/by/2.5/ca/">CC BY</a>.
        </footer>
    </div>
);

export default Landing;
