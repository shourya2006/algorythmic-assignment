import { useEffect, useState } from 'react';
import Landing from './pages/Landing';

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

    return <Landing onAsk={ask} />;
};

export default App;
