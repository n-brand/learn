import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRun, filterQuizzes, isRunValid, scoreRun, summarize, validateQuiz } from "../js/logic.js";

const root = new URL("../", import.meta.url);
const readJson = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const question = (id) => ({ id, topic: id, question: "?", options: [{ text: "a" }, { text: "b", correct: true }] });
const quiz = { id: "x", title: "Netz", module: "M1", description: "d", questions: ["q1", "q2", "q3"].map(question) };

test("jede Quiz-Datei ist gültig, eindeutig und eingetragen", () => {
    const files = readJson("quizzes/index.json");
    const onDisk = readdirSync(new URL("quizzes/", root)).filter((file) => file !== "index.json");
    assert.deepEqual([...files].sort(), onDisk.sort());
    const all = files.map((file) => readJson(`quizzes/${file}`));
    all.forEach((q, i) => assert.deepEqual(validateQuiz(q), [], files[i]));
    assert.equal(new Set(all.map((q) => q.id)).size, all.length);
});

test("alle Dateien im Service Worker existieren", () => {
    const sw = readFileSync(new URL("sw.js", root), "utf8");
    const shell = sw.match(/const SHELL = \[([\s\S]*?)\]/)[1].match(/"[^"]+"/g).map((s) => s.slice(1, -1));
    for (const file of shell) assert.ok(existsSync(new URL(file, root)), file);
});

test("Durchlauf enthält alle oder nur die gewünschten Fragen", () => {
    assert.deepEqual(createRun(quiz).steps.map((s) => s.id).sort(), ["q1", "q2", "q3"]);
    assert.deepEqual(createRun(quiz, ["q2"]).steps.map((s) => s.id), ["q2"]);
    assert.deepEqual([...createRun(quiz).steps[0].order].sort(), [0, 1]);
});

test("Punkte zählen nur richtige Antworten", () => {
    const run = createRun(quiz);
    run.steps[0].answer = 1;
    run.steps[1].answer = 0;
    assert.deepEqual(scoreRun(quiz, run), { correct: 1, total: 3 });
});

test("veralteter Durchlauf wird erkannt", () => {
    const run = createRun(quiz);
    assert.equal(isRunValid(quiz, run), true);
    assert.equal(isRunValid({ ...quiz, questions: [question("q1")] }, run), false);
    assert.equal(isRunValid(quiz, undefined), false);
});

test("Zusammenfassung ignoriert gelöschte Fragen", () => {
    assert.deepEqual(summarize(quiz, { q1: true, q2: false, alt: true }), { total: 3, known: 1, wrong: ["q2"], percent: 33 });
});

test("Suche und Filter", () => {
    assert.equal(filterQuizzes([quiz], { text: " netz " }).length, 1);
    assert.equal(filterQuizzes([quiz], { text: "q3" }).length, 1);
    assert.equal(filterQuizzes([quiz], { module: "M2" }).length, 0);
});

test("Prüfung meldet Fehler", () => {
    const broken = { ...quiz, questions: [{ id: "q1", question: "?", options: [{ text: "a" }, { text: "b" }] }] };
    assert.match(validateQuiz(broken)[0], /genau 1 richtige/);
});
