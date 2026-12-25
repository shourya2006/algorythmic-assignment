import { useEffect, useState } from 'react';
import Landing from './pages/Landing';
import Tutor from './pages/Tutor';
import Results from './pages/Results';

const readPlace = () => window.location.hash.replace('#/', '');

const App = () => {
    const [place, setPlace] = useState(readPlace());
    const [first, setFirst] = useState('');

    useEffect(() => {
        const move = () => {
            setPlace(readPlace());
            window.scrollTo(0, 0);
        };
        window.addEventListener('hashchange', move);
        return () => window.removeEventListener('hashchange', move);
    }, []);

    const ask = (text) => {
        setFirst(text);
        window.location.hash = '#/tutor';
    };

    if (place === 'tutor') {
        return <Tutor first={first} onFirst={() => setFirst('')} />;
    }
    if (place === 'tests') {
        return <Results />;
    }
    return <Landing onAsk={ask} />;
};

export default App;
