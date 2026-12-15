// ISBN pipeline step 1: strip -> validate checksum -> ISBN-10 <-> 13 -> accept only 978/979.

export const stripIsbn = value => String(value ?? '').replace(/[^0-9Xx]/g, '').toUpperCase();

const isValidIsbn10 = digits => {
    if (!/^\d{9}[\dX]$/.test(digits)) return false;
    const sum = [...digits].reduce((total, char, index) => total + (char === 'X' ? 10 : Number(char)) * (10 - index), 0);
    return sum % 11 === 0;
};

const isValidIsbn13 = digits => {
    if (!/^\d{13}$/.test(digits)) return false;
    const sum = [...digits].reduce((total, char, index) => total + Number(char) * (index % 2 === 0 ? 1 : 3), 0);
    return sum % 10 === 0;
};

export const isbn10To13 = isbn10 => {
    const body = `978${isbn10.slice(0, 9)}`;
    const sum = [...body].reduce((total, char, index) => total + Number(char) * (index % 2 === 0 ? 1 : 3), 0);
    return `${body}${(10 - (sum % 10)) % 10}`;
};

export const isbn13To10 = isbn13 => {
    if (!isbn13.startsWith('978')) return null;
    const body = isbn13.slice(3, 12);
    const sum = [...body].reduce((total, char, index) => total + Number(char) * (10 - index), 0);
    const check = (11 - (sum % 11)) % 11;
    return `${body}${check === 10 ? 'X' : check}`;
};

// Returns { isbn13, isbn10 } or null when the input isn't a valid book ISBN.
export const parseIsbn = value => {
    const digits = stripIsbn(value);
    if (digits.length === 10 && isValidIsbn10(digits)) {
        return { isbn13: isbn10To13(digits), isbn10: digits };
    }
    if (digits.length === 13 && isValidIsbn13(digits) && /^97[89]/.test(digits)) {
        return { isbn13: digits, isbn10: isbn13To10(digits) };
    }
    return null;
};

// ---- Visual mask (display only: state, clipboard and the database always hold the plain digits) ----

// Digits of the registration group (the 2nd element) from the first digits after the 978/979 prefix.
// These are the official group ranges: 0-5, 7 → 1 digit; 80-94 → 2; 600-649 and 950-989 → 3; 9900-9989 → 4; 99900-99999 → 5.
// Returns null while there are not enough digits to know.
const groupLength = rest => {
    const first = rest[0];
    if (!first) return null;
    if ('012345'.includes(first) || first === '7') return 1;
    if (first === '6') return 3;
    if (first === '8') return 2;
    const second = rest[1];
    if (!second) return null;
    if (second <= '4') return 2;
    if (second !== '9') return 3;
    const third = rest[2];
    if (!third) return null;
    return third === '9' ? 5 : 4;
};

// Plain ISBN (digits, final X allowed in ISBN-10), at most 13 chars. Pasted spaces/hyphens are dropped.
export const cleanIsbn = value => stripIsbn(value).replace(/X(?=.)/g, '').slice(0, 13);

// "9786071234567" → "978 607 123 4567 ..." Groups are placed by FIXED positions of the expected full length
// (10 or 13), so typing never reshuffles the groups already shown. The registration group is exact; the split between
// publisher and title is approximate (the full range table is not bundled).
export const formatIsbn = value => {
    const digits = cleanIsbn(value);
    const is13 = /^97/.test(digits) || digits.length > 10;
    const total = is13 ? 13 : 10;
    const prefix = is13 ? digits.slice(0, 3) : '';
    const rest = digits.slice(prefix.length);
    const size = groupLength(rest);
    if (size === null) return [prefix, rest].filter(Boolean).join(' ');
    const bodyLength = total - prefix.length - size - 1;
    const publisherLength = Math.floor(bodyLength / 2);
    const after = rest.slice(size);
    return [prefix, rest.slice(0, size), after.slice(0, publisherLength), after.slice(publisherLength, bodyLength), after.slice(bodyLength)].filter(Boolean).join(' ');
};
