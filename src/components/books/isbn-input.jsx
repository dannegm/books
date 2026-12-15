import { useLayoutEffect, useRef } from 'react';
import { Input } from '@/ui/input';
import { cleanIsbn, formatIsbn } from '@/helpers/isbn';

// Position in `formatted` right after the n-th ISBN character.
const caretAfter = (formatted, count) => {
    if (count <= 0) return 0;
    let seen = 0;
    for (let index = 0; index < formatted.length; index++) {
        if (formatted[index] !== ' ') seen++;
        if (seen === count) return index + 1;
    }
    return formatted.length;
};

// ISBN field with a visual mask (groups separated by spaces). `value` and `onChange` always carry the PLAIN ISBN:
// typing, pasting (spaces/hyphens are filtered) and copying/cutting all work on the plain digits.
export const IsbnInput = ({ value, onChange, ...props }) => {
    const $input = useRef(null);
    const $caret = useRef(null);
    const formatted = formatIsbn(value);

    // Re-place the caret after the reformat so editing in the middle doesn't jump to the end.
    useLayoutEffect(() => {
        if ($caret.current !== null && $input.current && document.activeElement === $input.current) {
            const position = caretAfter(formatted, $caret.current);
            $input.current.setSelectionRange(position, position);
        }
        $caret.current = null;
    });

    const commit = (raw, caret) => {
        $caret.current = cleanIsbn(raw.slice(0, caret)).length;
        onChange(cleanIsbn(raw));
    };

    const handleCopy = event => {
        const { selectionStart, selectionEnd } = event.currentTarget;
        if (selectionStart === selectionEnd) return;
        event.clipboardData.setData('text/plain', cleanIsbn(event.currentTarget.value.slice(selectionStart, selectionEnd)));
        event.preventDefault();
    };

    const handleCut = event => {
        const { selectionStart, selectionEnd, value: shown } = event.currentTarget;
        if (selectionStart === selectionEnd) return;
        handleCopy(event);
        commit(shown.slice(0, selectionStart) + shown.slice(selectionEnd), selectionStart);
    };

    return (
        <Input
            ref={$input}
            inputMode='text'
            autoComplete='off'
            spellCheck={false}
            {...props}
            value={formatted}
            onChange={event => commit(event.target.value, event.target.selectionStart)}
            onCopy={handleCopy}
            onCut={handleCut}
        />
    );
};

// Read-only ISBN with the same mask; copying a selection of it gives the plain ISBN.
export const IsbnText = ({ value, className }) => {
    const handleCopy = event => {
        const selected = window.getSelection()?.toString() ?? '';
        if (!/^[\d\sXx-]+$/.test(selected)) return;
        event.clipboardData.setData('text/plain', cleanIsbn(selected));
        event.preventDefault();
    };
    return (
        <span className={className} onCopy={handleCopy}>
            {formatIsbn(value)}
        </span>
    );
};
