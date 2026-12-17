// Reine Quiz-Logik ohne DOM, getestet in tests/.

export function shuffle(items, random = Math.random) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

export function createRun(quiz, questionIds = null, random = Math.random) {
    const questions = quiz.questions.filter((q) => !questionIds || questionIds.includes(q.id));
    return {
        index: 0,
        steps: shuffle(questions, random).map((q) => ({
            id: q.id,
            order: shuffle(q.options.map((_, i) => i), random),
            answer: null
        }))
    };
}

// Ein gespeicherter Durchlauf passt nicht mehr, wenn das Quiz inzwischen geändert wurde.
export function isRunValid(quiz, run) {
    if (!run || !Array.isArray(run.steps) || !run.steps[run.index]) return false;
    return run.steps.every((step) => {
        const question = quiz.questions.find((q) => q.id === step.id);
        return Boolean(question) && Array.isArray(step.order) && step.order.length === question.options.length;
    });
}

export function isCorrect(quiz, step) {
    const question = quiz.questions.find((q) => q.id === step.id);
    return Boolean(step.answer !== null && question.options[step.answer]?.correct);
}

export function scoreRun(quiz, run) {
    return {
        correct: run.steps.filter((step) => isCorrect(quiz, step)).length,
        total: run.steps.length
    };
}

// results: { Fragen-ID: true/false }, jeweils die letzte Antwort.
export function summarize(quiz, results = {}) {
    const ids = quiz.questions.map((q) => q.id);
    const known = ids.filter((id) => results[id] === true).length;
    const wrong = ids.filter((id) => results[id] === false);
    return { total: ids.length, known, wrong, percent: Math.round((known / ids.length) * 100) };
}

export function filterQuizzes(quizzes, { text = "", module = null } = {}) {
    const needle = text.trim().toLowerCase();
    return quizzes.filter((quiz) => {
        if (module && quiz.module !== module) return false;
        const haystack = [quiz.title, quiz.module, quiz.description, ...quiz.questions.map((q) => q.topic)];
        return haystack.join(" ").toLowerCase().includes(needle);
    });
}

export function validateQuiz(quiz) {
    const errors = [];
    for (const key of ["id", "title", "module", "description"]) {
        if (!quiz?.[key]) errors.push(`${key} fehlt`);
    }
    if (!Array.isArray(quiz?.questions) || quiz.questions.length === 0) return [...errors, "keine Fragen"];
    const ids = new Set();
    quiz.questions.forEach((q, i) => {
        const name = `Frage ${i + 1}`;
        if (!q.id || ids.has(q.id)) errors.push(`${name}: id fehlt oder ist doppelt`);
        ids.add(q.id);
        if (!q.question) errors.push(`${name}: question fehlt`);
        if (!Array.isArray(q.options) || q.options.length < 2) errors.push(`${name}: mindestens 2 Antworten nötig`);
        else if (q.options.filter((o) => o.correct === true).length !== 1) errors.push(`${name}: genau 1 richtige Antwort nötig`);
    });
    return errors;
}
