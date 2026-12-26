const text = { type: 'string' };
const yesNo = { type: 'boolean' };
const oneOf = (...values) => ({ type: 'string', enum: values });
const listOf = (items) => ({ type: 'array', items });

const form = (properties) => ({
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false
});

module.exports = { text, yesNo, oneOf, listOf, form };
