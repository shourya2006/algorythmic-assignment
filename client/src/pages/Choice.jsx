import Box from '../doodle/Box';
import Icon from '../doodle/Icon';

const CHOICES = [
    { text: 'Give me another hint', name: 'Another hint', icon: 'pencil' },
    { text: 'Show me the answer', name: 'Show me the answer', icon: 'logo' }
];

const Choice = ({ onPick }) => (
    <div className="choices">
        {CHOICES.map(({ text, name, icon }, i) => (
            <Box
                as="button"
                type="button"
                key={name}
                className="choice"
                radius={12}
                seed={i + 5}
                color="var(--green)"
                fill="var(--paper)"
                onClick={() => onPick(text)}
            >
                <Icon name={icon} size={20} />
                {name}
            </Box>
        ))}
    </div>
);

export default Choice;
