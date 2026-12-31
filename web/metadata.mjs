// Czytanie tagów w przeglądarce i na Androidzie (music-metadata, MIT) razem z funkcjami wspólnymi z komputerem.
export { parseBlob } from 'music-metadata';
import parse from '../desktop/parse.js';
export const { qualityOf, str, gainOf, decode, parseLrc } = parse;
