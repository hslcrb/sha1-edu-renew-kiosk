import {loadArticle,paths} from '../../src/documents/load';
export {Article as default} from '../../src/documents/reader';

export function getStaticPaths(){return paths('docs')}
export function getStaticProps({params}){return loadArticle('docs',params.slug)}
