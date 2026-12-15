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
