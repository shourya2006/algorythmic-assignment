import Box from '../doodle/Box';
import Icon from '../doodle/Icon';
import Tree from '../doodle/Tree';
import Starters from './Starters';

const Landing = ({ onAsk }) => (
    <div className="landing">
        <header className="top">
            <span className="name">
                <Icon name="logo" size={30} />
                AITutor
            </span>
        </header>

        <main>
            <section className="hero">
                <div>
                    <h1>
                        <span>It walks you there.</span> <span>The last step is yours.</span>
                    </h1>
                    <p>
                        A tutor for one book chapter, Binary Trees. Ask about its text, code or diagrams and see the page it used. Ask for a
                        solution and you get a hint.
                    </p>
                    <Box as="button" className="button main" fill="var(--green)" color="var(--green)" seed={4} onClick={() => onAsk('')}>
                        Start learning
                        <Icon name="right" />
                    </Box>
                </div>
                <Tree />
            </section>

            <section className="try">
                <h2>Try asking</h2>
                <Starters onAsk={onAsk} />
            </section>
        </main>

        <footer>
            The chapter comes from <a href="https://opendatastructures.org">Open Data Structures</a> by Pat Morin, used under{' '}
            <a href="https://creativecommons.org/licenses/by/2.5/ca/">CC BY</a>.
        </footer>
    </div>
);

export default Landing;
