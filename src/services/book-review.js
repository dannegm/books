import { generateObject } from 'ai';
import { z } from 'zod';
import { describeAIModel, getAIModel } from '@/services/ai';
import { lookupBookSources } from '@/services/book-lookup';

const part = label =>
    z.object({
        rating: z.number().int().min(1).max(5).nullable().describe(`Calificación sugerida de 1 a 5 para ${label}; null si no hay base suficiente.`),
        review: z.string().describe('Reseña breve (2 a 4 oraciones) en español neutro de Latinoamérica, concreta y honesta. Si no hay datos, dilo.'),
    });

const schema = z.object({
    translation: part('la calidad de la traducción (si el libro no es traducido, rating null y explícalo)'),
    edition: part('la calidad física/editorial de esta edición (impresión, papel, encuadernación, erratas, cuidado editorial)'),
    confidence: z.enum(['alta', 'media', 'baja']).describe('Qué tan confiable es esta reseña con la información disponible.'),
    basedOn: z.enum(['fuentes', 'conocimiento', 'ambos']).describe('fuentes = solo los datos entregados; conocimiento = lo que el modelo sabe del libro/editorial/traductor; ambos = las dos cosas.'),
    caveats: z.string().describe('Una frase con las limitaciones (datos que faltan, cosas que no pudiste verificar). Cadena vacía si no hay.'),
});

const show = value => (value == null || value === '' || (Array.isArray(value) && value.length === 0) ? '(no registrado)' : Array.isArray(value) ? value.join(', ') : String(value));

// Builds the "ficha" from the template the owner uses (ISBN, editorial, traductor, año, edición,
// páginas, idioma de la obra), looks the ISBN up in public APIs, and asks the model for a review
// of the translation and of the edition. Never writes anything: the caller decides what to keep.
export const generateEditionReview = async ({ book, translatorNames, web = false }) => {
    const sources = await lookupBookSources(book);

    const fiche = `ISBN: ${show([book.isbn13, book.isbn10].filter(Boolean))}
Título: ${show(book.title)}
Título original: ${show(book.original_title)}
Autor(es): ${show(book.authors)}
Editorial: ${show(book.publisher)}
Traductor(es): ${show(translatorNames)}
Año de publicación: ${show(book.edition_year ?? book.published_year)}
Edición: ${show(book.edition)}
Número de páginas: ${show(book.pages)}
Idioma de la obra (original): ${show(book.original_language)}
Idioma de esta edición: ${show(book.language)}`;

    const evidence = sources.length > 0 ? JSON.stringify(sources, null, 2) : 'Ninguna fuente pública devolvió datos para este ISBN.';

    const { object } = await generateObject({
        model: getAIModel({ web }),
        schema,
        prompt: `Eres un bibliotecario y corrector editorial. Evalúa, para quien posee este libro, (1) la calidad de la TRADUCCIÓN al idioma de la edición y (2) la calidad de la EDICIÓN física y editorial.

FICHA DEL LIBRO
${fiche}

DATOS DE FUENTES PÚBLICAS (Google Books / Open Library, por ISBN)
${evidence}

Reglas:
- Usa primero la ficha y las fuentes. Después, si ya conoces esta edición, la editorial o al traductor por tu entrenamiento${web ? ' o por la búsqueda web' : ''}, úsalo e indícalo en "basedOn".
- NO inventes: no cites reseñas, premios, erratas ni calificaciones que no puedas respaldar. Si no conoces la edición o al traductor, dilo y baja la confianza.
- Si la ficha está incompleta o contradice a las fuentes, menciónalo en "caveats".
- Si el idioma de la obra es el mismo que el de la edición (no es una traducción), pon rating null en la traducción y explícalo.
- Compara con lo que se sabe de otras traducciones o ediciones de la misma obra solo si lo conoces con certeza.`,
    });

    return {
        ...object,
        sources: sources.map(source => source.source),
        model: describeAIModel({ web }),
        web,
        generated_at: new Date().toISOString(),
    };
};
