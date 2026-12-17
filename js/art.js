// Flache Illustrationen für die Karten. In der Quiz-Datei über "art" gewählt.
const svg = (content) => `<svg class="card-art" viewBox="0 0 200 110" aria-hidden="true">${content}</svg>`;

const ART = {
    cloud: svg(`
        <path d="M58 72a22 22 0 0 1 3-44 32 32 0 0 1 61-5 25 25 0 0 1 20 49z" fill="#fff"/>
        <path d="M70 72v16M100 72v16M130 72v16" stroke="#183153" stroke-width="4"/>
        <rect x="56" y="86" width="28" height="18" rx="4" fill="#183153"/>
        <rect x="86" y="86" width="28" height="18" rx="4" fill="#183153"/>
        <rect x="116" y="86" width="28" height="18" rx="4" fill="#183153"/>
        <circle cx="64" cy="95" r="3" fill="#a9e34b"/><circle cx="94" cy="95" r="3" fill="#ffd43b"/><circle cx="124" cy="95" r="3" fill="#a9e34b"/>`),
    code: svg(`
        <rect x="40" y="12" width="120" height="86" rx="10" fill="#183153"/>
        <path d="M40 22a10 10 0 0 1 10-10h100a10 10 0 0 1 10 10v8H40z" fill="#fff"/>
        <circle cx="52" cy="21" r="3.5" fill="#ff8787"/><circle cx="64" cy="21" r="3.5" fill="#ffd43b"/><circle cx="76" cy="21" r="3.5" fill="#a9e34b"/>
        <path d="M74 50L60 64l14 14M126 50l14 14-14 14M108 46L92 82" fill="none" stroke="#ffd43b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`),
    book: svg(`
        <path d="M100 26c-16-12-38-12-58-8v72c20-4 42-4 58 8z" fill="#fff"/>
        <path d="M100 26c16-12 38-12 58-8v72c-20-4-42-4-58 8z" fill="#e7f5ff"/>
        <path d="M54 38c12-2 24-1 34 4M54 54c12-2 24-1 34 4M54 70c12-2 24-1 34 4M146 38c-12-2-24-1-34 4M146 54c-12-2-24-1-34 4" fill="none" stroke="#183153" stroke-width="4" stroke-linecap="round"/>
        <path d="M134 14h14v34l-7-6-7 6z" fill="#ff8787"/>`)
};

export const getArt = (name) => ART[name] ?? ART.book;
