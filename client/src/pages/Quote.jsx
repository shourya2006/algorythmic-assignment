const Quote = ({ quote, onRemove }) => (
    <div className="quote">
        <p className={quote.isCode ? 'code' : ''}>{quote.text}</p>
        {onRemove && <button type="button" className="plain" onClick={onRemove}>Remove</button>}
    </div>
);

export default Quote;
