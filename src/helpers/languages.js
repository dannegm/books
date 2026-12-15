// Common languages for books. Stored as the Spanish name; codes (ISO 639-1/-2, as Open Library
// returns them: "spa", "eng") and any casing/accent variant are normalized to it.
export const LANGUAGES = [
    { name: 'Español', codes: ['es', 'spa'] },
    { name: 'Inglés', codes: ['en', 'eng'] },
    { name: 'Francés', codes: ['fr', 'fre', 'fra'] },
    { name: 'Alemán', codes: ['de', 'ger', 'deu'] },
    { name: 'Italiano', codes: ['it', 'ita'] },
    { name: 'Portugués', codes: ['pt', 'por'] },
    { name: 'Catalán', codes: ['ca', 'cat'] },
    { name: 'Japonés', codes: ['ja', 'jpn'] },
    { name: 'Chino', codes: ['zh', 'chi', 'zho'] },
    { name: 'Coreano', codes: ['ko', 'kor'] },
    { name: 'Ruso', codes: ['ru', 'rus'] },
    { name: 'Latín', codes: ['la', 'lat'] },
    { name: 'Griego', codes: ['el', 'gre', 'ell'] },
    { name: 'Árabe', codes: ['ar', 'ara'] },
    { name: 'Hebreo', codes: ['he', 'heb'] },
    { name: 'Neerlandés', codes: ['nl', 'dut', 'nld'] },
    { name: 'Sueco', codes: ['sv', 'swe'] },
    { name: 'Polaco', codes: ['pl', 'pol'] },
    { name: 'Turco', codes: ['tr', 'tur'] },
    { name: 'Náhuatl', codes: ['nah'] },
];

const fold = value => String(value).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

// "spa" / "es" / "espanol" -> "Español"; unknown values are kept as typed (trimmed).
export const normalizeLanguage = value => {
    const text = String(value ?? '').trim();
    if (!text) return null;
    const key = fold(text);
    const hit = LANGUAGES.find(language => fold(language.name) === key || language.codes.includes(key));
    return hit?.name ?? text;
};
