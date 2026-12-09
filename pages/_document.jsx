import Document,{Html,Head,Main,NextScript} from 'next/document';
import catalog from '../src/generated-catalog.json';
export default class ProjectDocument extends Document {
 static async getInitialProps(ctx){
  const props=await Document.getInitialProps(ctx);
  const route=ctx.query?.route;
  const key=Array.isArray(route)?route.join('/'):typeof route==='string'?route:'';
  const bodyAttrs={...(catalog[key]?.bodyAttrs||{})};
  if('class' in bodyAttrs){bodyAttrs.className=bodyAttrs.class;delete bodyAttrs.class;}
  return {...props,bodyAttrs};
 }
 render(){return <Html lang="ko"><Head><style>{'#__next{display:contents}'}</style></Head><body {...this.props.bodyAttrs}><Main/><NextScript/></body></Html>;}
}
