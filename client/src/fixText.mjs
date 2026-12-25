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

export { fixText };
