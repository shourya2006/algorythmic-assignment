const PER_MINUTE = 6;
const PER_DAY = 60;
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const visits = new Map();

const isAllowed = (who, now = Date.now()) => {
    const old = (visits.get(who) || []).filter((ele) => now - ele < DAY);
    const recent = old.filter((ele) => now - ele < MINUTE);
    if (recent.length >= PER_MINUTE || old.length >= PER_DAY) {
        visits.set(who, old);
        return false;
    }
    old.push(now);
    visits.set(who, old);
    return true;
};

module.exports = { isAllowed };
