import {loadIndex} from '../../src/documents/load';
export {DocumentIndex as default} from '../../src/documents/reader';

export function getStaticProps(){return loadIndex('journal')}
