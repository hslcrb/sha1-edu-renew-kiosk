import Document,{Html,Head,Main,NextScript} from 'next/document';
export default class ProjectDocument extends Document<{project?:string;bodyClass?:string}>{
 static async getInitialProps(ctx:any){const props=await Document.getInitialProps(ctx);const route=ctx.pathname;return {...props,project:route==='/kiosk-01'?'korail':route==='/'?'launcher':'harugyeol',bodyClass:route==='/kiosk-01'?'kiosk-page':route==='/'?'launcher-page':''}}
 render(){const launcher=this.props.project==='launcher';return <Html lang="ko" data-project={this.props.project} data-theme={launcher?'christmas':undefined}><Head>{launcher&&<script dangerouslySetInnerHTML={{__html:"try{var t=localStorage.getItem('ax-hanbom:launcher-theme:v2');if(['system','light','dark','christmas'].includes(t))document.documentElement.dataset.theme=t;}catch(e){}"}}/>}<style>{'#__next{display:contents}'}</style></Head><body className={this.props.bodyClass}><Main/><NextScript/></body></Html>}
}
