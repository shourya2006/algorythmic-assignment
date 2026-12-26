import Icon from '../doodle/Icon';

const Quote = ({ quote, onRemove }) => (
    <div className="quote">
        <p className={quote.isCode ? 'code' : ''}>{quote.text}</p>
        {onRemove && (
            <button type="button" className="round" onClick={onRemove} aria-label="Remove the quote">
                <Icon name="close" size={18} />
            </button>
        )}
    </div>
);

export default Quote;
