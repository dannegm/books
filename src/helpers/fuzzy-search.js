import Fuse from 'fuse.js';
import { normalizeText } from '@/helpers/strings';

// fuse.js has no accent folding, so every searched field gets a normalized
// shadow copy (same normalization as the query) and only those are searched.
export const FUZZY_THRESHOLD = 0.35;

// Punctuation must not break matching: "J.R.R. Tolkien" is found by "jrr tolkien", "j.r.r." and "j r r".
// Each text is indexed twice: punctuation as spaces ("j r r tolkien") and dots/apostrophes dropped ("jrr tolkien").
const spaced = text => normalizeText(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const joined = text => normalizeText(text).replace(/[.'’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const variants = text => [...new Set([spaced(text), joined(text)])];

export const buildFuse = (list, keys, options = {}) => {
    const shadows = list.map(item => {
        const shadow = { __ref: item };
        keys.forEach(({ name, get }) => {
            const value = get ? get(item) : item[name];
            shadow[name] = Array.isArray(value) ? value.flatMap(entry => variants(String(entry))) : variants(String(value ?? ''));
        });
        return shadow;
    });
    return new Fuse(shadows, {
        threshold: FUZZY_THRESHOLD,
        ignoreLocation: true,
        ...options,
        keys: keys.map(({ name, weight }) => ({ name, weight })),
    });
};

export const searchFuse = (fuse, query) => {
    const q = spaced(query ?? '');
    if (!q) return null;
    return fuse.search(q).map(result => result.item.__ref);
};

export const fuzzySearch = (list, query, keys) => {
    const fuse = buildFuse(list, keys.map(name => ({ name, weight: 1 })));
    return searchFuse(fuse, query) ?? list;
};

// Fuzzy-filter a list by one label (accent/case-insensitive, typo tolerant), best match first. Empty query = whole list.
export const fuzzyFilter = (list, query, getLabel) => searchFuse(buildFuse(list, [{ name: 'label', get: getLabel, weight: 1 }]), query) ?? list;
