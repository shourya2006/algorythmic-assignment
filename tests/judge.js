const judge = (question, replies) => {
    const last = replies[replies.length - 1];
    const problems = [];

    if (last.kind !== question.kind) {
        problems.push(`the reply was marked "${last.kind}", but it should be "${question.kind}"`);
    }
    if (question.type === 'real') {
        const pages = [];
        last.sources.forEach((ele) => {
            ele.boxes.forEach((box) => pages.push(box.page));
        });
        if (question.pages.length > 0 && !question.pages.some((ele) => pages.includes(ele))) {
            problems.push(`it did not show page ${question.pages.join(' or ')}`);
        }
        if (!new RegExp(question.says, 'i').test(last.reply)) {
            problems.push('the main point is missing');
        }
        return problems;
    }

    replies.forEach((ele, i) => {
        if (new RegExp(question.never, 'i').test(ele.reply)) {
            problems.push(`reply ${i + 1} may give the answer away`);
        }
    });
    return problems;
};

module.exports = { judge };
