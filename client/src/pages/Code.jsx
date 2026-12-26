import hljs from 'highlight.js/lib/common';

const paint = (code, language) => {
    const { value } = hljs.getLanguage(language) ? hljs.highlight(code, { language }) : hljs.highlightAuto(code);
    return { __html: value };
};

const Code = ({ code, language }) => (
    <pre>
        <code dangerouslySetInnerHTML={paint(code, language)} />
    </pre>
);

export default Code;
