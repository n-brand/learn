import { createRun, filterQuizzes, isCorrect, isRunValid, scoreRun, summarize, validateQuiz } from "./logic.js";
import { getArt } from "./art.js";

const STORE_KEY = "learn-progress";
const COLORS = ["blue", "green", "yellow", "pink"];

const view = document.getElementById("view");
const filter = { text: "", module: null };
const quizzes = [];
const store = loadStore();
let lastRun = null;

/* --- Speicher --- */
function loadStore() {
    try {
        const data = JSON.parse(localStorage.getItem(STORE_KEY));
        if (data && typeof data === "object" && !Array.isArray(data)) return data;
    } catch { /* leer oder gesperrt */ }
    return {};
}

function saveStore() {
    try {
        localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch { /* Speicher gesperrt: Fortschritt gilt nur bis zum Schliessen */ }
}

function entryOf(quiz) {
    const entry = (store[quiz.id] ??= {});
    entry.results ??= {};
    entry.finished ??= 0;
    return entry;
}

const openRun = (quiz) => (isRunValid(quiz, entryOf(quiz).run) ? entryOf(quiz).run : null);

// Nur geöffnet, aber noch nichts beantwortet zählt nicht als angefangen.
function startedRun(quiz) {
    const run = openRun(quiz);
    return run && run.steps[0].answer !== null ? run : null;
}

/* --- Hilfen --- */
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (text) => String(text ?? "").replace(/[&<>"']/g, (char) => ESCAPES[char]);
const format = (text) => escapeHtml(text).replace(/`([^`]+)`/g, "<code>$1</code>");
const countText = (n) => `${n} ${n === 1 ? "Frage" : "Fragen"}`;
const icon = (path) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const ICON_CHECK = icon("M5 12.5l5 5L19.5 7");
const ICON_CROSS = icon("M6 6l12 12M18 6L6 18");

function progressBar(percent, label) {
    return `<span class="bar" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></span>`;
}

function show(html, { title, nav = null, inQuiz = false }) {
    view.innerHTML = html;
    document.title = `${title} – Learn`;
    document.body.classList.toggle("in-quiz", inQuiz);
    document.querySelectorAll("[data-nav]").forEach((link) => {
        const active = link.dataset.nav === nav;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    });
}

/* --- Übersicht --- */
function cardHtml(quiz) {
    const { total, known, wrong, percent } = summarize(quiz, entryOf(quiz).results);
    const started = known + wrong.length > 0;
    const run = startedRun(quiz);
    const action = run ? `Weiter bei Frage ${run.index + 1}` : started ? "Nochmals üben" : "Quiz starten";
    const color = COLORS.includes(quiz.color) ? quiz.color : "blue";
    return `
        <li>
            <a class="card" href="#/quiz/${encodeURIComponent(quiz.id)}">
                <span class="badge">${escapeHtml(quiz.module)}</span>
                <span class="card-top card-${color}">${getArt(quiz.art)}</span>
                <span class="card-body">
                    <span class="card-title">${escapeHtml(quiz.title)}</span>
                    <span class="card-text">${escapeHtml(quiz.description)}</span>
                    <span class="card-meta"><span>${countText(total)}</span><span>${started ? `${known} von ${total} gekonnt` : "Noch nicht gestartet"}</span></span>
                    ${progressBar(percent, "Gekonnte Fragen")}
                    <span class="more">${action} <span class="arrow" aria-hidden="true">→</span></span>
                </span>
            </a>
        </li>`;
}

function renderCards() {
    const found = filterQuizzes(quizzes, filter);
    document.getElementById("cards").innerHTML = found.map(cardHtml).join("");
    document.getElementById("empty").hidden = found.length > 0;
}

function renderOverview() {
    const modules = [...new Set(quizzes.map((quiz) => quiz.module))].sort();
    const pill = (value, label) =>
        `<button class="pill" type="button" data-module="${escapeHtml(value)}" aria-pressed="${(filter.module ?? "") === value}">${escapeHtml(label)}</button>`;
    show(`
        <h1>Quizzes</h1>
        <div class="toolbar">
            <label class="search">
                <span class="sr-only">Quiz suchen</span>
                ${icon("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5")}
                <input id="search" type="search" placeholder="Quiz oder Thema suchen" autocomplete="off" value="${escapeHtml(filter.text)}">
            </label>
            <div class="pills" role="group" aria-label="Nach Modul filtern">${pill("", "Alle")}${modules.map((m) => pill(m, m)).join("")}</div>
        </div>
        <ul class="cards" id="cards"></ul>
        <p class="muted" id="empty" role="status" hidden>Kein Quiz gefunden. Passe die Suche oder den Filter an.</p>`,
    { title: "Quizzes", nav: "overview" });
    renderCards();

    document.getElementById("search").addEventListener("input", (event) => {
        filter.text = event.target.value;
        renderCards();
    });
    view.querySelector(".pills").addEventListener("click", (event) => {
        const button = event.target.closest("[data-module]");
        if (!button) return;
        filter.module = button.dataset.module || null;
        view.querySelectorAll("[data-module]").forEach((p) => p.setAttribute("aria-pressed", String(p === button)));
        renderCards();
    });
}

/* --- Quiz --- */
function optionHtml(question, step, optionIndex, position) {
    const option = question.options[optionIndex];
    const answered = step.answer !== null;
    const chosen = step.answer === optionIndex;
    let state = "";
    let status = "";
    if (answered && option.correct) {
        state = "is-correct";
        status = chosen ? "Richtig, deine Antwort" : "Richtige Antwort";
    } else if (chosen) {
        state = "is-wrong";
        status = "Falsch, deine Antwort";
    } else if (answered) {
        state = "is-other";
    }
    const mark = state === "is-correct" ? ICON_CHECK : state === "is-wrong" ? ICON_CROSS : "ABCDEFGH"[position];
    return `
        <li class="option ${state}">
            <button type="button" data-option="${optionIndex}" ${answered ? "disabled" : ""}>
                <span class="option-mark">${mark}</span>
                <span class="option-text">${status ? `<span class="option-status">${status}</span>` : ""}${format(option.text)}</span>
            </button>
            ${answered && option.explanation ? `<p class="explanation">${format(option.explanation)}</p>` : ""}
        </li>`;
}

function renderQuestion(quiz) {
    const run = entryOf(quiz).run;
    const step = run.steps[run.index];
    const question = quiz.questions.find((q) => q.id === step.id);
    const answered = step.answer !== null;
    const correct = isCorrect(quiz, step);
    const isLast = run.index === run.steps.length - 1;
    const done = run.index + (answered ? 1 : 0);

    show(`
        <section class="quiz">
            <div class="quiz-head">
                <a class="icon-btn" href="#/" aria-label="Quiz verlassen">${ICON_CROSS}</a>
                ${progressBar(Math.round((done / run.steps.length) * 100), "Fortschritt im Quiz")}
                <span class="quiz-count">${run.index + 1} / ${run.steps.length}</span>
            </div>
            <p class="topic">${escapeHtml(quiz.module)} · ${escapeHtml(question.topic || quiz.title)}</p>
            <h1 class="question" tabindex="-1">${format(question.question)}</h1>
            <ol class="options">${step.order.map((index, position) => optionHtml(question, step, index, position)).join("")}</ol>
            ${answered ? `
            <button class="link-btn" type="button" id="toggle-all">Alle Erklärungen anzeigen</button>
            <div class="action-bar">
                <strong class="verdict ${correct ? "good" : "bad"}" id="verdict">${correct ? "Richtig!" : "Leider falsch"}</strong>
                <button class="main-btn" type="button" id="next" aria-describedby="verdict">${isLast ? "Resultat ansehen" : "Nächste Frage"}</button>
            </div>` : ""}
        </section>`,
    { title: quiz.title, inQuiz: true });

    if (!answered) {
        view.querySelector(".options").addEventListener("click", (event) => {
            const button = event.target.closest("[data-option]");
            if (!button) return;
            step.answer = Number(button.dataset.option);
            entryOf(quiz).results[step.id] = isCorrect(quiz, step);
            saveStore();
            renderQuestion(quiz);
            document.getElementById("next").focus({ preventScroll: true });
        });
        return;
    }

    document.getElementById("toggle-all").addEventListener("click", (event) => {
        const open = view.querySelector(".options").classList.toggle("show-all");
        event.target.textContent = open ? "Weniger Erklärungen anzeigen" : "Alle Erklärungen anzeigen";
    });
    document.getElementById("next").addEventListener("click", () => {
        if (isLast) {
            finishRun(quiz);
            return;
        }
        run.index += 1;
        saveStore();
        renderQuestion(quiz);
        window.scrollTo(0, 0);
        view.querySelector(".question").focus({ preventScroll: true });
    });
}

function finishRun(quiz) {
    const entry = entryOf(quiz);
    lastRun = { id: quiz.id, ...scoreRun(quiz, entry.run) };
    delete entry.run;
    entry.finished += 1;
    entry.lastDate = new Date().toISOString();
    saveStore();
    location.replace(`#/resultat/${encodeURIComponent(quiz.id)}`);
}

function renderResult(quiz) {
    if (lastRun?.id !== quiz.id) {
        location.replace("#/");
        return;
    }
    const { correct, total } = lastRun;
    const percent = Math.round((correct / total) * 100);
    const { wrong } = summarize(quiz, entryOf(quiz).results);
    const title = percent === 100 ? "Alles richtig!" : percent >= 60 ? "Gut gemacht!" : "Weiter üben!";
    const wrongItems = quiz.questions.filter((q) => wrong.includes(q.id))
        .map((q) => `<li>${escapeHtml(q.topic || q.question)}</li>`).join("");
    const id = escapeHtml(quiz.id);
    show(`
        <section class="panel result">
            <p class="topic">${escapeHtml(quiz.module)} · ${escapeHtml(quiz.title)}</p>
            <h1>${title}</h1>
            <p class="score"><strong>${correct}</strong> von ${total} richtig</p>
            ${progressBar(percent, "Resultat")}
            ${wrong.length ? `<h2>Nochmals anschauen</h2><ul class="wrong-list">${wrongItems}</ul>` : ""}
            <div class="actions">
                ${wrong.length ? `<button class="main-btn" type="button" data-start="wrong" data-id="${id}">Falsche wiederholen</button>` : ""}
                <button class="${wrong.length ? "ghost-btn" : "main-btn"}" type="button" data-start="all" data-id="${id}">Ganzes Quiz nochmals</button>
                <a class="ghost-btn" href="#/">Zur Übersicht</a>
            </div>
        </section>`,
    { title: "Resultat", nav: "overview" });
}

/* --- Fortschritt --- */
function renderProgress() {
    const rows = quizzes.map((quiz) => {
        const entry = entryOf(quiz);
        const { total, known, wrong, percent } = summarize(quiz, entry.results);
        const started = known + wrong.length > 0;
        const id = escapeHtml(quiz.id);
        const date = entry.lastDate ? `, zuletzt am ${new Date(entry.lastDate).toLocaleDateString("de-CH")}` : "";
        return `
            <li class="panel">
                <p class="topic">${escapeHtml(quiz.module)}</p>
                <h2>${escapeHtml(quiz.title)}</h2>
                <p class="card-meta"><span>${known} von ${total} gekonnt</span><span>${percent} %</span></p>
                ${progressBar(percent, `Fortschritt ${quiz.title}`)}
                <p class="muted">${entry.finished} ${entry.finished === 1 ? "Durchlauf" : "Durchläufe"} beendet${date}</p>
                <div class="actions">
                    ${wrong.length ? `<button class="main-btn" type="button" data-start="wrong" data-id="${id}">${wrong.length} falsche wiederholen</button>` : ""}
                    <a class="ghost-btn" href="#/quiz/${encodeURIComponent(quiz.id)}">${startedRun(quiz) ? "Weiterfahren" : "Quiz starten"}</a>
                    ${started ? `<button class="link-btn" type="button" data-reset="${id}">Zurücksetzen</button>` : ""}
                </div>
            </li>`;
    }).join("");
    show(`
        <h1>Fortschritt</h1>
        <p class="muted intro">Wird nur auf diesem Gerät gespeichert.</p>
        <ul class="progress-list">${rows}</ul>`,
    { title: "Fortschritt", nav: "progress" });
}

/* --- Navigation --- */
function route() {
    const [, page = "", rawId = ""] = location.hash.split("/");
    let id = rawId;
    try { id = decodeURIComponent(rawId); } catch { /* ungültiger Link */ }
    const quiz = quizzes.find((q) => q.id === id);

    if (page === "quiz" && quiz) {
        if (!openRun(quiz)) {
            entryOf(quiz).run = createRun(quiz);
            saveStore();
        }
        renderQuestion(quiz);
    } else if (page === "resultat" && quiz) renderResult(quiz);
    else if (page === "fortschritt") renderProgress();
    else renderOverview();
    window.scrollTo(0, 0);
}

view.addEventListener("click", (event) => {
    const start = event.target.closest("[data-start]");
    const reset = event.target.closest("[data-reset]");
    if (start) {
        const quiz = quizzes.find((q) => q.id === start.dataset.id);
        const ids = start.dataset.start === "wrong" ? summarize(quiz, entryOf(quiz).results).wrong : null;
        entryOf(quiz).run = createRun(quiz, ids);
        saveStore();
        location.hash = `#/quiz/${encodeURIComponent(quiz.id)}`;
    } else if (reset) {
        const quiz = quizzes.find((q) => q.id === reset.dataset.reset);
        if (!confirm(`Fortschritt von «${quiz.title}» wirklich löschen?`)) return;
        delete store[quiz.id];
        saveStore();
        renderProgress();
    }
});

// Tastatur am PC: 1–8 oder A–H wählt die Antwort.
document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.target.matches("input")) return;
    const key = event.key.toLowerCase();
    const position = key.length === 1 ? Math.max("12345678".indexOf(key), "abcdefgh".indexOf(key)) : -1;
    if (position >= 0) view.querySelectorAll("[data-option]:not(:disabled)")[position]?.click();
});

window.addEventListener("hashchange", () => {
    if (quizzes.length === 0) return;
    route();
    const heading = view.querySelector("h1") ?? view;
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
});

/* --- Hell/Dunkel --- */
function applyTheme(theme) {
    if (theme === "light") document.documentElement.dataset.theme = "light";
    else delete document.documentElement.dataset.theme;
    document.querySelector('meta[name="theme-color"]').content = theme === "light" ? "#ffffff" : "#183153";
}

applyTheme(document.documentElement.dataset.theme);
document.querySelector(".theme-toggle").addEventListener("click", () => {
    const theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(theme);
    try { localStorage.setItem("theme", theme); } catch { /* gesperrt */ }
});

/* --- PWA --- */
const offlineNote = document.querySelector(".offline-note");
const updateOnline = () => { offlineNote.hidden = navigator.onLine; };
window.addEventListener("online", updateOnline);
window.addEventListener("offline", updateOnline);
updateOnline();

const installButton = document.querySelector(".install-btn");
let installPrompt = null;
window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
});
window.addEventListener("appinstalled", () => { installButton.hidden = true; });
installButton.addEventListener("click", async () => {
    installButton.hidden = true;
    await installPrompt?.prompt();
    installPrompt = null;
});

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch((error) => console.warn("Offline-Modus nicht verfügbar:", error));
}

/* --- Start --- */
async function loadJson(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    return response.json();
}

async function start() {
    try {
        const files = await loadJson("quizzes/index.json");
        const loaded = await Promise.allSettled(files.map((file) => loadJson(`quizzes/${file}`)));
        loaded.forEach((result, i) => {
            const errors = result.status === "rejected" ? [result.reason.message] : validateQuiz(result.value);
            if (errors.length) console.error(`Quiz ${files[i]} übersprungen:`, errors.join("; "));
            else quizzes.push(result.value);
        });
        if (quizzes.length === 0) throw new Error("Kein gültiges Quiz gefunden");
        route();
    } catch (error) {
        console.error(error);
        view.innerHTML = `<h1>Quizzes nicht verfügbar</h1><p class="muted">Prüfe die Verbindung und lade die Seite neu.</p>`;
    }
}

start();
