const LOUD = 0.012;
const ENOUGH = 3;
const STEP = 100;
const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];

const canRecord = () => Boolean(navigator.mediaDevices && window.MediaRecorder);

const findType = () => TYPES.find((ele) => MediaRecorder.isTypeSupported(ele));

const measure = (analyser, values) => {
    analyser.getFloatTimeDomainData(values);
    let sum = 0;
    values.forEach((ele) => {
        sum += ele * ele;
    });
    return Math.sqrt(sum / values.length);
};

const startRecording = async (onLevel) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeType = findType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
    const parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);

    const context = new AudioContext();
    await context.resume();
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const values = new Float32Array(analyser.fftSize);
    let loud = 0;

    const timer = setInterval(() => {
        const level = measure(analyser, values);
        if (level > LOUD) {
            loud += 1;
        }
        onLevel(level);
    }, STEP);

    recorder.start();

    const close = () => {
        clearInterval(timer);
        stream.getTracks().forEach((ele) => ele.stop());
        context.close();
    };

    const stop = () =>
        new Promise((res) => {
            recorder.onstop = () => {
                close();
                res({ audio: new Blob(parts, { type: recorder.mimeType }), wasQuiet: loud < ENOUGH });
            };
            recorder.stop();
        });

    const cancel = () => {
        recorder.onstop = null;
        if (recorder.state !== 'inactive') {
            recorder.stop();
        }
        close();
    };

    return { stop, cancel };
};

export { canRecord, startRecording };
