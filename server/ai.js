const PAUSE = 1200;
const LIMIT = 25000;
const REST = 60;
const PATIENCE = 5000;

const wait = (ms) => new Promise((res) => setTimeout(res, ms));

const closeObjects = (schema) => {
    if (schema.type === 'array') {
        return { ...schema, items: closeObjects(schema.items) };
    }
    if (schema.type !== 'object') {
        return schema;
    }
    const properties = {};
    Object.keys(schema.properties).forEach((key) => {
        properties[key] = closeObjects(schema.properties[key]);
    });
    return { ...schema, properties, required: Object.keys(properties), additionalProperties: false };
};

const gemini = {
    url: 'https://generativelanguage.googleapis.com/v1beta/interactions',
    headers: (key) => ({ 'x-goog-api-key': key }),
    makeBody: (model, { system, input, image, schema, tokens = 1500 }) => {
        const content = [{ type: 'text', text: input }];
        if (image) {
            content.push({ type: 'image', mime_type: 'image/png', data: image });
        }
        const body = {
            model,
            system_instruction: system,
            input: content,
            store: false,
            generation_config: { max_output_tokens: tokens + 4000, thinking_level: 'low' }
        };
        if (schema) {
            body.response_format = { type: 'text', mime_type: 'application/json', schema: closeObjects(schema) };
        }
        return body;
    },
    readText: ({ output_text: text, steps = [] }) => {
        if (text) {
            return text;
        }
        let ans = '';
        steps.forEach((step) => {
            if (step.type !== 'model_output') {
                return;
            }
            (step.content || []).forEach((ele) => {
                ans += ele.text || '';
            });
        });
        return ans;
    }
};

const groq = {
    url: 'https://api.groq.com/openai/v1/chat/completions',
    headers: (key) => ({ authorization: `Bearer ${key}` }),
    makeBody: (model, { system, input, schema, tokens = 1500, effort = 'medium' }) => {
        const body = {
            model,
            messages: [{ role: 'system', content: system }, { role: 'user', content: input }],
            max_completion_tokens: tokens,
            reasoning_effort: effort
        };
        if (model.startsWith('qwen')) {
            body.max_completion_tokens = 950;
            body.reasoning_effort = 'none';
        }
        if (schema) {
            body.response_format = { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: closeObjects(schema) } };
        }
        return body;
    },
    readText: ({ choices = [] }) => (choices[0] && choices[0].message.content) || ''
};

const JOBS = {
    figure: ['gemini-helium'],
    solve: ['gemini-helium', 'gemini-4-hydrogen', 'gemini-3.8-flash'],
    understand: ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'openai/gpt-oss-20b'],
    widen: ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'gemini-3.1-flash-lite'],
    talk: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'qwen/qwen3.8-27b'],
    check: ['openai/gpt-oss-120b', 'gemini-3.1-flash-lite', 'qwen/qwen3.8-27b']
};

const resting = new Map();

const findModels = (job) => {
    const { GEMINI_KEY, GROQ_KEY } = process.env;
    const models = [];
    JOBS[job].forEach((model) => {
        const isGemini = model.startsWith('gemini');
        const key = isGemini ? GEMINI_KEY : GROQ_KEY;
        if (key && (resting.get(model) || 0) < Date.now()) {
            models.push({ service: isGemini ? gemini : groq, key, model });
        }
    });
    return models;
};

const callModel = async ({ service, key, model }, request) => {
    try {
        const res = await fetch(service.url, {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...service.headers(key) },
            body: JSON.stringify(service.makeBody(model, request)),
            signal: AbortSignal.timeout(request.limit || LIMIT)
        });
        if (res.status === 429) {
            const seconds = Number(res.headers.get('retry-after')) || REST;
            resting.set(model, Date.now() + seconds * 1000);
            return { error: 'limit' };
        }
        if (!res.ok) {
            return { error: res.status === 503 ? 'busy' : `status ${res.status}` };
        }
        const text = service.readText(await res.json());
        return text === '' ? { error: 'empty' } : { text, model };
    } catch (err) {
        return { error: err.name === 'TimeoutError' ? 'slow' : 'offline' };
    }
};

const askModel = async (model, request) => {
    let ans = await callModel(model, request);
    if (['busy', 'status 400'].includes(ans.error)) {
        await wait(PAUSE);
        ans = await callModel(model, request);
    }
    if (!ans.error && request.schema) {
        try {
            ans.data = JSON.parse(ans.text);
        } catch (err) {
            ans = { error: 'bad form' };
        }
        if (ans.data && request.isGood && !request.isGood(ans.data)) {
            ans = { error: 'empty' };
        }
    }
    return ans.error ? { error: `${model.model}: ${ans.error}` } : ans;
};

const askAi = (request) => new Promise((res) => {
    const models = findModels(request.job);
    const errors = [];
    let next = 0;
    let running = 0;
    let timer = null;

    const finish = (ans) => {
        clearTimeout(timer);
        res(ans);
    };

    const start = async (model) => {
        running += 1;
        const ans = await askModel(model, request);
        running -= 1;

        if (!ans.error) {
            return finish(ans);
        }
        errors.push(ans.error);
        if (next < models.length) {
            next += 1;
            return start(models[next - 1]);
        }
        if (running === 0) {
            finish({ error: errors.join(', ') });
        }
    };

    if (models.length === 0) {
        return finish({ error: 'all models are resting' });
    }

    timer = setTimeout(() => {
        if (next < models.length) {
            start(models.pop());
        }
    }, request.patience || PATIENCE);

    next = 1;
    start(models[0]);
});

const askWith = (model, request) => {
    const isGemini = model.startsWith('gemini');
    const key = isGemini ? process.env.GEMINI_KEY : process.env.GROQ_KEY;
    return askModel({ service: isGemini ? gemini : groq, key, model }, request);
};

module.exports = { askAi, askWith, wait };
