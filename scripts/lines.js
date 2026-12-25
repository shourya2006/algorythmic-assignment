const fixText = (text, font, width) => {
    if (font.includes('Expert')) {
        return text.replaceAll('↵', 'ff').replaceAll('\u0000', 'ffi');
    }
    if (font.includes('M-Syc')) {
        return text.replaceAll(',', '≠');
    }
    if (font.includes('M-Sy-')) {
        return text.replaceAll('\u0000', width > 0.64 ? '≥' : '-').replaceAll('0', '′');
    }
    return text;
};

const readParts = async (page) => {
    await page.getOperatorList();
    const { items } = await page.getTextContent();
    const parts = [];

    items.forEach(({ str, transform, height, width, fontName }) => {
        if (str === '') {
            return;
        }
        const font = page.commonObjs.get(fontName);
        const name = font.name.replace(/^[A-Z]+\+/, '');
        parts.push({
            text: fixText(str, name, width / height),
            x: transform[4],
            y: transform[5],
            width,
            size: Math.round(height * 10) / 10,
            font: name,
            isMono: font.isMonospace
        });
    });

    return parts;
};

const makeRows = (parts) => {
    const rows = [];

    parts.forEach((ele) => {
        const last = rows[rows.length - 1];
        if (last && Math.abs(last.y - ele.y) < 5) {
            last.parts.push(ele);
        } else {
            rows.push({ y: ele.y, parts: [ele] });
        }
    });

    const lines = [];
    rows.forEach((row) => {
        const solid = row.parts.filter((ele) => ele.text.trim() !== '');
        if (solid.length === 0) {
            return;
        }
        const text = row.parts.map((ele) => ele.text).join('').replace(/\s+/g, ' ').trim();
        const { x, y, size, font } = solid[0];
        lines.push({ parts: solid, x, y, size, font, text, isMono: solid.every((ele) => ele.isMono) });
    });
    return lines;
};

const mostCommon = (values) => {
    const count = {};
    let ans = null;
    values.forEach((ele) => {
        count[ele] = (count[ele] || 0) + 1;
        if (ans === null || count[ele] > count[ans]) {
            ans = ele;
        }
    });
    return ans;
};

const findStyle = (pages) => {
    const all = pages.flat();
    const size = mostCommon(all.map((ele) => ele.size));
    const body = all.filter((ele) => ele.size === size && !ele.isMono);
    const font = mostCommon(body.map((ele) => ele.font));
    const code = all.filter((ele) => ele.size === size && ele.isMono);
    const caption = all.find((ele) => /^Figure \d+\.\d+:/.test(ele.text));
    const heading = all.find((ele) => /^\d+\.\d+ /.test(ele.text) && ele.font !== font);
    const letter = code[0].parts[0];

    return {
        size,
        font,
        left: Math.min(...body.map((ele) => ele.x)),
        captionSize: caption.size,
        headingFont: heading.font,
        codeLeft: Math.min(...code.map((ele) => ele.x)),
        letter: letter.width / letter.text.length
    };
};

const makeCode = (parts, { codeLeft, letter }) => {
    let ans = '';
    parts.forEach((ele) => {
        const column = Math.round((ele.x - codeLeft) / letter);
        ans = ans.padEnd(column, ' ') + ele.text.trimEnd();
    });
    return ans;
};

const findKind = (line, style) => {
    const { text, size, x } = line;
    if (line.font === style.headingFont) return 'heading';
    if (/^(\([a-z]\) ?)+$/.test(text)) return 'label';
    if (size === style.captionSize) return 'caption';
    if (size !== style.size) return 'label';
    if (line.isMono && /^[A-Z]\w+$/.test(text) && x > style.codeLeft + 80) return 'frame';
    return line.isMono ? 'code' : 'text';
};

const makeLines = (rows, style) => {
    const last = rows[rows.length - 1];
    const number = Number(last.text);
    const lines = [];
    let top = null;

    rows.forEach((line, i) => {
        if (line === last) {
            return;
        }
        if (i === 0 && line.size === style.captionSize && !line.text.startsWith('Figure')) {
            top = line.y - 8;
            return;
        }
        line.kind = findKind(line, style);
        if (line.kind === 'code') {
            line.text = makeCode(line.parts, style);
        }
        lines.push(line);
    });

    return { page: number, lines, top: top || lines[0].y + 20 };
};

module.exports = { readParts, makeRows, findStyle, makeLines, fixText };
