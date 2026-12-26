const chats = require('./follow-ups.json');
const { answer } = require('../server/answer');

const TOGETHER = 2;

const check = async ({ first, reply, next, pages }) => {
    const history = [
        { who: 'student', text: first },
        { who: 'tutor', text: reply }
    ];
    const ans = await answer({ message: next, history });
    const shown = new Set();
    (ans.sources || []).forEach((ele) => {
        ele.boxes.forEach((box) => shown.add(box.page));
    });
    return { next, ans, isRight: pages.some((ele) => shown.has(ele)), shown: [...shown] };
};

const run = async () => {
    let count = 0;
    for (let i = 0; i < chats.length; i += TOGETHER) {
        const group = await Promise.all(chats.slice(i, i + TOGETHER).map(check));
        group.forEach(({ next, ans, isRight, shown }) => {
            if (isRight) {
                count += 1;
            }
            console.log(
                `${isRight ? 'right' : 'WRONG'} | ${next}\n   means: ${ans.meaning}\n   pages ${shown.join(', ')} | ${ans.reply || ans.error}\n`
            );
        });
    }
    console.log(`${count} of ${chats.length} follow-ups stayed on the right pages`);
};

run();
