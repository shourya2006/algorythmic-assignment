import rough from 'roughjs';

const pen = rough.generator();

const Sketch = ({ shape, color, width }) =>
    pen
        .toPaths(shape)
        .map((ele, i) => (
            <path
                key={i}
                d={ele.d}
                style={{ stroke: color, strokeWidth: width, fill: ele.fill && ele.fill !== 'none' ? 'var(--paper)' : 'none' }}
            />
        ));

export { pen, Sketch };
