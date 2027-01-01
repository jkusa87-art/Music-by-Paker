// Czytanie tagów w przeglądarce i na Androidzie: te same pliki co w programie na komputer.
import Tagi from '../desktop/paker-tagi.js';
import parse from '../desktop/parse.js';
export const { READ, qualityOf, decode, parseLrc, lyricsOf, fill } = parse;
export const tags = Tagi.zPliku;
