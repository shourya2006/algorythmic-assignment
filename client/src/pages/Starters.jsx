import Box from '../doodle/Box';
import Icon from '../doodle/Icon';
import STARTERS from '../starters';

const Starters = ({ onAsk }) => (
    <div className="starters">
        {STARTERS.map(({ text, about, icon }, i) => (
            <Box as="button" type="button" key={text} className="starter" seed={i + 7} onClick={() => onAsk(text)}>
                <span className="starter-about">
                    <Icon name={icon} size={20} />
                    {about}
                </span>
                <span className="starter-text">{text}</span>
            </Box>
        ))}
    </div>
);

export default Starters;
