import { useState } from 'react';
import { nanoid } from 'nanoid';
import { ArrowDownIcon, ArrowUpIcon, ClipboardTextIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Textarea } from '@/ui/textarea';

// "1. Título — Autor — 123"  /  "Título | Autor | 123"  (author and page optional)
export const parseContentsList = text =>
    text
        .split('\n')
        .map(line => line.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').trim())
        .filter(Boolean)
        .map(line => {
            const [title, author, page] = line.split(/\s+[—–|]\s+|\s*\|\s*/).map(part => part.trim());
            const pageNumber = Number((page ?? '').replace(/\D/g, ''));
            return { key: nanoid(6), title, author: author && !/^\d+$/.test(author) ? author : '', page_start: pageNumber || (/^\d+$/.test(author ?? '') ? Number(author) : ''), notes: '' };
        });

// Sub-books / contents of a book (stories of an anthology, volumes of an omnibus, essays…).
// Ordered list: title, optional author (when different), starting page and a short note.
export const ContentsEditor = ({ contents, onChange }) => {
    const [pasting, setPasting] = useState(false);
    const [text, setText] = useState('');

    const update = (key, patch) => onChange(contents.map(item => (item.key === key ? { ...item, ...patch } : item)));
    const move = (index, delta) => {
        const target = index + delta;
        if (target < 0 || target >= contents.length) return;
        const next = [...contents];
        [next[index], next[target]] = [next[target], next[index]];
        onChange(next);
    };
    const add = () => onChange([...contents, { key: nanoid(6), title: '', author: '', page_start: '', notes: '' }]);
    const importList = () => {
        onChange([...contents.filter(item => item.title.trim()), ...parseContentsList(text)]);
        setText('');
        setPasting(false);
    };

    return (
        <div data-block='ContentsEditor' className='flex flex-col gap-3'>
            <p className='text-xs text-muted-foreground'>Los cuentos de una antología, los tomos de un ómnibus, los ensayos de un compendio… Se guardan en orden y se pueden buscar desde el inicio.</p>

            {contents.map((content, index) => (
                <div key={content.key} className='flex gap-2 rounded-xl bg-muted/25 p-2'>
                    <div className='flex shrink-0 flex-col items-center gap-0.5'>
                        <Button type='button' variant='ghost' size='icon-sm' aria-label='Subir' disabled={index === 0} onClick={() => move(index, -1)}>
                            <ArrowUpIcon />
                        </Button>
                        <span className='font-merriweather text-xs text-brand'>{index + 1}</span>
                        <Button type='button' variant='ghost' size='icon-sm' aria-label='Bajar' disabled={index === contents.length - 1} onClick={() => move(index, 1)}>
                            <ArrowDownIcon />
                        </Button>
                    </div>
                    <div className='grid min-w-0 flex-1 gap-2'>
                        <Input placeholder='Título' value={content.title} onChange={event => update(content.key, { title: event.target.value })} />
                        <div className='grid grid-cols-[1fr_5rem] gap-2'>
                            <Input placeholder='Autor (si es distinto)' value={content.author ?? ''} onChange={event => update(content.key, { author: event.target.value })} />
                            <Input type='number' inputMode='numeric' placeholder='Pág.' value={content.page_start ?? ''} onChange={event => update(content.key, { page_start: event.target.value })} />
                        </div>
                        <Input placeholder='Nota (opcional)' value={content.notes ?? ''} onChange={event => update(content.key, { notes: event.target.value })} />
                    </div>
                    <Button type='button' variant='ghost' size='icon' aria-label='Quitar' onClick={() => onChange(contents.filter(item => item.key !== content.key))}>
                        <TrashIcon />
                    </Button>
                </div>
            ))}

            {pasting && (
                <div className='flex flex-col gap-2 rounded-xl border border-dashed p-3'>
                    <Textarea rows={6} value={text} onChange={event => setText(event.target.value)} placeholder={'Una por línea. Formato: Título — Autor — página\n1. El jardín de senderos que se bifurcan — Borges — 9\nEl Aleph\nLa muerte y la brújula | Borges | 142'} />
                    <div className='flex gap-2'>
                        <Button type='button' size='sm' disabled={!text.trim()} onClick={importList}>
                            Agregar a la lista
                        </Button>
                        <Button type='button' size='sm' variant='ghost' onClick={() => setPasting(false)}>
                            Cancelar
                        </Button>
                    </div>
                </div>
            )}

            <div className='flex flex-wrap gap-2'>
                <Button type='button' variant='outline' size='sm' onClick={add}>
                    <PlusIcon /> Agregar sub-libro
                </Button>
                {!pasting && (
                    <Button type='button' variant='outline' size='sm' onClick={() => setPasting(true)}>
                        <ClipboardTextIcon /> Pegar lista
                    </Button>
                )}
            </div>
        </div>
    );
};
