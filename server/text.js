const COMMON = 'a an the is are was be been am of to in on at by for from with as and or not no so if then than that this these those it its i me my we us our you your he she they them do does did done can could will would should may must have has had how what which who why when where there here very just also only please tell explain show give help want need mean means about into out up';

const common = new Set(COMMON.split(' '));

const cutEnd = (word) => {
    let ans = word;
    const ends = ['ing', 'al', 'ed', 'es', 's', 'e'];
    for (let i = 0; i < ends.length; i++) {
        if (ans.endsWith(ends[i]) && ans.length - ends[i].length >= 3) {
            ans = ans.slice(0, -ends[i].length);
            break;
        }
    }
    return ans.endsWith('e') && ans.length > 3 ? ans.slice(0, -1) : ans;
};

const splitWords = (text) => {
    const words = [];
    const add = (word) => {
        if (!common.has(word) && (word.length > 1 || /\d/.test(word))) {
            words.push(cutEnd(word));
        }
    };
    const found = text.match(/\d+(\.\d+)?|[a-zA-Z]+\d*/g) || [];
    found.forEach((ele) => {
        add(ele.toLowerCase());
        const parts = ele.split(/(?=[A-Z])/);
        if (parts.length > 1 && parts.length < ele.length) {
            parts.forEach((part) => add(part.toLowerCase()));
        }
    });
    return words;
};

module.exports = { splitWords, cutEnd, common };
