import { getSpineFont } from '@/helpers/spine-design';

// Own cover design for books without a cover image. Stored in books.cover_design (jsonb), used only while
// cover_source = 'none': { bg, bg2?, text_color, accent_color, font, font_scale, align, valign, decor, show_author }.
export const COVER_DECORS = [
    { id: 'none', label: 'Sin adorno' },
    { id: 'frame', label: 'Marco' },
    { id: 'double', label: 'Doble marco' },
    { id: 'bands', label: 'Franjas' },
    { id: 'corner', label: 'Esquina' },
    { id: 'stripes', label: 'Rayas' },
    { id: 'dots', label: 'Puntos' },
    { id: 'vignette', label: 'Viñeta' },
];

export const COVER_ALIGNS = ['left', 'center', 'right'];
export const COVER_VALIGNS = ['top', 'center', 'bottom'];

export const normalizeCoverDesign = design => ({
    bg: design?.bg ?? '#5b4636',
    bg2: design?.bg2,
    text_color: design?.text_color ?? '#ffffff',
    accent_color: design?.accent_color ?? '#d4af37',
    font: design?.font ?? 'serif',
    font_scale: design?.font_scale ?? 1,
    align: COVER_ALIGNS.includes(design?.align) ? design.align : 'left',
    valign: COVER_VALIGNS.includes(design?.valign) ? design.valign : 'bottom',
    decor: design?.decor ?? 'none',
    show_author: design?.show_author !== false,
});

export const coverDesignBackground = design => (design.bg2 ? `linear-gradient(160deg, ${design.bg}, ${design.bg2})` : design.bg);

export const coverFont = design => getSpineFont(design.font);
