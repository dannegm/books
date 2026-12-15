import { FUZZY_THRESHOLD } from '@/helpers/fuzzy-search';
import { normalizeText } from '@/helpers/strings';

const WORD_PATTERN = /[\p{L}\p{N}@]+/gu;

const normalizeWithMap = text => {
    const map = [];
    let normalized = '';
    let index = 0;
    for (const char of text) {
        const piece = normalizeText(char);
        for (let i = 0; i < piece.length; i++) map.push(index);
        normalized += piece;
        index += char.length;
    }
    return { normalized, map };
};

const mergeRanges = ranges =>
    ranges
        .sort((a, b) => a.start - b.start)
        .reduce((merged, range) => {
            const last = merged.at(-1);
            if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
            else merged.push({ ...range });
            return merged;
        }, []);

// Fewest edits needed to find `pattern` anywhere inside `text` (Sellers' algorithm).
const approximateDistance = (pattern, text) => {
    let previous = Array.from({ length: text.length + 1 }, () => 0);
    for (let i = 1; i <= pattern.length; i++) {
        const current = [i];
        for (let j = 1; j <= text.length; j++) {
            const cost = pattern[i - 1] === text[j - 1] ? 0 : 1;
            current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
        }
        previous = current;
    }
    return Math.min(...previous);
};

const getMaxErrors = token => Math.floor(token.length * FUZZY_THRESHOLD);

const findExactRanges = (text, tokens) => {
    const { normalized, map } = normalizeWithMap(text);
    const ranges = [];
    tokens.forEach(token => {
        let at = normalized.indexOf(token);
        while (at !== -1) {
            ranges.push({ start: map[at], end: map[at + token.length - 1] + 1, exact: true });
            at = normalized.indexOf(token, at + token.length);
        }
    });
    return mergeRanges(ranges);
};

const findApproximateRanges = (text, tokens, exactRanges) => {
    const fuzzyTokens = tokens.filter(token => getMaxErrors(token) >= 1);
    if (fuzzyTokens.length === 0) return [];

    return [...text.matchAll(WORD_PATTERN)]
        .map(match => ({ start: match.index, end: match.index + match[0].length, word: normalizeText(match[0]) }))
        .filter(({ start, end }) => !exactRanges.some(range => range.start < end && range.end > start))
        .filter(({ word }) =>
            fuzzyTokens.some(token => approximateDistance(token, word) <= getMaxErrors(token)),
        )
        .map(({ start, end }) => ({ start, end, exact: false }));
};

export const findMatchRanges = (text, query) => {
    const tokens = normalizeText(query ?? '').split(/\s+/).filter(Boolean);
    if (!text || tokens.length === 0) return [];

    const exactRanges = findExactRanges(text, tokens);
    const approximateRanges = findApproximateRanges(text, tokens, exactRanges);
    return [...exactRanges, ...approximateRanges].sort((a, b) => a.start - b.start);
};
