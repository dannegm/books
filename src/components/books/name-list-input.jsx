import { InputGroup, InputGroupAddon, InputGroupInput } from '@/ui/input-group';
import { normalizeText } from '@/helpers/strings';

const splitNames = text => text.split(/[,;]/).map(name => name.trim());

// Comma-separated names (authors, translators) in one field: while typing the last name, matching entries of the
// catalog appear as chips; tapping one completes it. `value` stays the plain "A, B" string the form saves from.
export const NameListInput = ({ value, onChange, icon: Icon, entries = [], placeholder }) => {
    const token = normalizeText(splitNames(value).at(-1) ?? '').trim();
    const chosen = new Set(splitNames(value).map(name => normalizeText(name)));
    const suggestions = token
        ? entries
              .filter(item => !chosen.has(normalizeText(item.name)) && normalizeText(item.name).includes(token))
              .slice(0, 6)
        : [];

    const complete = name => onChange([...splitNames(value).slice(0, -1).filter(Boolean), name].join(', ') + ', ');

    return (
        <div className='flex flex-col gap-1.5'>
            <InputGroup>
                {Icon && (
                    <InputGroupAddon>
                        <Icon />
                    </InputGroupAddon>
                )}
                <InputGroupInput value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} />
            </InputGroup>
            {suggestions.length > 0 && (
                <div className='flex flex-wrap gap-1.5'>
                    {suggestions.map(item => (
                        <button key={item.id} type='button' onClick={() => complete(item.name)} className='rounded-full border border-border bg-background/60 px-2.5 py-0.5 text-xs transition-colors hover:bg-brand/5'>
                            {item.name}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};
