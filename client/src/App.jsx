import { useEffect, useState } from 'react';
import Landing from './pages/Landing';
import Tutor from './pages/Tutor';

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

    const [name, id] = place.split('/');
    if (name === 'tutor') {
        return <Tutor key={place} id={id} first={first} onFirst={() => setFirst('')} />;
    }
    return <Landing onAsk={ask} />;
};

export default App;
