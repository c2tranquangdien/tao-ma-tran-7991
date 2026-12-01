'use strict';

// DOCX reader focused on editable lower-secondary assessment content.
// It preserves Word text, paragraph structure, tables, embedded raster images,
// MathType preview graphics where present, and converts Word OMML to LaTeX.

const path = require('node:path');
const { ommlToLatex } = require('./omml-to-latex');

function xmlDecode(value='') {
  return String(value).replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'")
    .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
}
function htmlEscape(value='') { return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function localName(name='') { return String(name).split(':').pop(); }
function parseAttrs(source='') {
  const attrs={};
  String(source).replace(/([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,(_m,k,a,b)=>{attrs[k]=xmlDecode(a??b??'');return _m;});
  return attrs;
}
function parseXml(xml='') {
  const root={name:'#root',attrs:{},children:[]},stack=[root];
  const tokens=String(xml).match(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<![^>]*>|<[^>]+>|[^<]+/g)||[];
  for(const token of tokens){
    if(!token||token.startsWith('<!--')||token.startsWith('<?')||token.startsWith('<!'))continue;
    if(token.startsWith('</')){if(stack.length>1)stack.pop();continue;}
    if(token.startsWith('<')){
      const m=token.match(/^<\s*([^\s/>]+)([\s\S]*?)\/?\s*>$/);if(!m)continue;
      const node={name:m[1],attrs:parseAttrs(m[2]),children:[]};stack[stack.length-1].children.push(node);
      if(!/\/\s*>$/.test(token))stack.push(node);
    }else stack[stack.length-1].children.push({name:'#text',text:xmlDecode(token),children:[]});
  }
  return root;
}
const children=(node,name)=> (node?.children||[]).filter(x=>x.name!=='#text'&&(!name||localName(x.name)===name));
const first=(node,name)=>children(node,name)[0]||null;
function descendants(node,name,out=[]){if(!node)return out;if(node.name!=='#text'&&localName(node.name)===name)out.push(node);for(const c of node.children||[])if(c.name!=='#text')descendants(c,name,out);return out;}
function textOf(node){if(!node)return '';if(node.name==='#text')return node.text||'';return (node.children||[]).map(textOf).join('');}
function attrByLocal(node,name){const e=Object.entries(node?.attrs||{}).find(([k])=>localName(k)===name);return e?.[1]||'';}

function ommlNode(node){
  if(!node)return '';
  const n=localName(node.name);
  const content=(key)=>children(node,key).map(ommlNode).join('');
  if(n==='oMath'||n==='oMathPara'||n==='e'||n==='num'||n==='den'||n==='sub'||n==='sup'||n==='deg'||n==='lim'||n==='fName'||n==='arg'||n==='mr'||n==='box'||n==='borderBox'||n==='phant'||n==='groupChr'){
    if(n==='mr')return children(node,'e').map(ommlNode).join(' & ');
      if(n==='box'||n==='borderBox'||n==='phant'||n==='groupChr')return content('e')||content('groupChrPr');
    return (node.children||[]).map(c=>c.name==='#text'?'':ommlNode(c)).join('');
  }
  if(n==='r'){return textOf(first(node,'t'))||children(node,'t').map(textOf).join('');}
  if(n==='t')return textOf(node);
  if(n==='f')return `\\frac{${content('num')}}{${content('den')}}`;
  if(n==='sSup')return `{${content('e')}}^{${content('sup')}}`;
  if(n==='sSub')return `{${content('e')}}_{${content('sub')}}`;
  if(n==='sSubSup')return `{${content('e')}}_{${content('sub')}}^{${content('sup')}}`;
  if(n==='sPre')return `{}_{${content('sub')}}^{${content('sup')}}${content('e')}`;
  if(n==='rad'){
    const deg=content('deg'),base=content('e');
    return deg?`\\sqrt[${deg}]{${base}}`:`\\sqrt{${base}}`;
  }
  if(n==='d'){
    const pr=first(node,'dPr'),beg=attrByLocal(first(pr,'begChr'),'val')||'(',end=attrByLocal(first(pr,'endChr'),'val')||')';
    const body=content('e');
    return `\\left${beg==='{'?'\\{':beg} ${body} \\right${end==='}'?'\\}':end}`;
  }
  if(n==='acc'){
    const chr=attrByLocal(first(first(node,'accPr'),'chr'),'val')||'̂',base=content('e');
    const map={'̂':'\\widehat','⃗':'\\overrightarrow','̃':'\\widetilde','̇':'\\dot','̈':'\\ddot','̆':'\\breve','̌':'\\check','́':'\\acute','̀':'\\grave'};
    return `${map[chr]||'\\overset{'+chr+'}'}{${base}}`;
  }
  if(n==='bar'){
    const pos=attrByLocal(first(first(node,'barPr'),'pos'),'val')||'top',base=content('e');
    return pos==='bot'?`\\underline{${base}}`:`\\overline{${base}}`;
  }
  if(n==='nary'){
    const chr=attrByLocal(first(first(node,'naryPr'),'chr'),'val')||'∑';
    const latex=({'∑':'\\sum','∫':'\\int','∬':'\\iint','∭':'\\iiint','∮':'\\oint'}[chr]||chr);
    const sub=content('sub'),sup=content('sup'),base=content('e');
    return `${latex}${sub?`_{${sub}}`:''}${sup?`^{${sup}}`:''}${base?` ${base}`:''}`;
  }
  if(n==='func')return `${content('fName')}\\left(${content('e')}\\right)`;
  if(n==='limUpp')return `${content('e')}^{${content('lim')}}`;
  if(n==='limLow')return `${content('e')}_{${content('lim')}}`;
  if(n==='m'){
    const rows=children(node,'mr').map(row=>children(row,'e').map(ommlNode).join(' & '));
    return `\\begin{matrix}${rows.join(' \\\\ ')}\\end{matrix}`;
  }
  if(['oMathParaPr','rPr','ctrlPr','fPr','radPr','sSupPr','sSubPr','sSubSupPr','dPr','accPr','barPr','naryPr','mPr','mrPr','eqArrPr','funcPr','limUppPr','limLowPr','sty','chr','begChr','endChr','grow','degHide','baseJc','mcs','mc','mcPr','count','mcJc','pos'].includes(n))return '';
  return (node.children||[]).map(c=>c.name==='#text'?'':ommlNode(c)).join('');
}
function contentTypeFor(ext){return ({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',bmp:'image/bmp',svg:'image/svg+xml',tif:'image/tiff',tiff:'image/tiff'}[String(ext||'').toLowerCase()]||'application/octet-stream');}
function relTargetPath(target){let t=String(target||'').replace(/\\/g,'/');if(t.startsWith('/'))return t.slice(1);return path.posix.normalize(path.posix.join('word',t));}
function renderNode(node,ctx){
  if(!node)return '';
  if(node.name==='#text')return htmlEscape(node.text||'');
  const n=localName(node.name), kids=()=> (node.children||[]).map(c=>renderNode(c,ctx)).join('');
  if(n==='document'||n==='body'||n==='hdr'||n==='ftr'||n==='sdtContent'||n==='customXml'||n==='ins'||n==='del'||n==='hyperlink'||n==='smartTag'||n==='fldSimple')return kids();
  if(n==='p'){
    let body=kids();if(!body.trim())body='&nbsp;';
    const jc=attrByLocal(first(first(node,'pPr'),'jc'),'val');
    const align=({center:'center',right:'right',both:'justify',distribute:'justify'}[jc]||'left');
    return `<p style="text-align:${align}">${body}</p>`;
  }
  if(n==='r'){
    let body=kids();const pr=first(node,'rPr');
    if(children(pr,'b').length)body=`<strong>${body}</strong>`;
    if(children(pr,'i').length)body=`<em>${body}</em>`;
    if(children(pr,'u').length)body=`<u>${body}</u>`;
    const va=attrByLocal(first(pr,'vertAlign'),'val');if(va==='superscript')body=`<sup>${body}</sup>`;if(va==='subscript')body=`<sub>${body}</sub>`;
    return body;
  }
  if(n==='t'||n==='delText')return htmlEscape(textOf(node));
  if(n==='tab')return '&emsp;';
  if(n==='br'||n==='cr')return '<br>';
  if(n==='oMath'||n==='oMathPara'){
    const latex=ommlNode(node).trim();return latex?`<span class="word-math">\\(${htmlEscape(latex)}\\)</span>`:'';
  }
  if(n==='tbl')return `<table><tbody>${kids()}</tbody></table>`;
  if(n==='tr')return `<tr>${kids()}</tr>`;
  if(n==='tc'){
    const span=Number(attrByLocal(first(first(node,'tcPr'),'gridSpan'),'val'))||1;
    return `<td${span>1?` colspan="${span}"`:''}>${kids()}</td>`;
  }
  if(n==='drawing'||n==='pict'){
    const id=attrByLocal(descendants(node,'blip')[0]||descendants(node,'imagedata')[0],'embed')||attrByLocal(descendants(node,'imagedata')[0],'id');
    if(id&&ctx.mediaByRel[id])return `<img src="${ctx.mediaByRel[id]}" alt="Hình trong đề" style="max-width:100%;height:auto">`;
    return '';
  }
  if(n==='object'){
    const preview=descendants(node,'pict')[0]||descendants(node,'drawing')[0];
    const rendered=preview?renderNode(preview,ctx):'';
    return rendered||'<span class="ole-math-placeholder">[Đối tượng công thức nhúng – giữ trong tệp Word gốc]</span>';
  }
  if(['sectPr','pPr','rPr','tblPr','tblGrid','trPr','tcPr','proofErr','bookmarkStart','bookmarkEnd','commentRangeStart','commentRangeEnd','permStart','permEnd'].includes(n))return '';
  if(n==='noBreakHyphen')return '‑';if(n==='softHyphen')return '­';
  return kids();
}

async function readDocxRich(zip){
  const documentFile=zip.file('word/document.xml');if(!documentFile)throw new Error('DOCX không có word/document.xml.');
  const documentXml=await documentFile.async('string');
  let relXml='';const relFile=zip.file('word/_rels/document.xml.rels');if(relFile)relXml=await relFile.async('string');
  const relTree=parseXml(relXml),rels={};
  descendants(relTree,'Relationship').forEach(r=>{const id=r.attrs.Id,target=r.attrs.Target,type=r.attrs.Type||'';if(id&&target&&!/external/i.test(r.attrs.TargetMode||''))rels[id]={path:relTargetPath(target),type};});
  const mediaByRel={};
  for(const [id,rel] of Object.entries(rels)){
    if(!/image/i.test(rel.type||'')&&!/word\/media\//i.test(rel.path))continue;
    const file=zip.file(rel.path);if(!file)continue;
    const buffer=await file.async('nodebuffer');const ext=path.extname(rel.path).slice(1);const mime=contentTypeFor(ext);
    if(!mime.startsWith('image/'))continue;
    mediaByRel[id]=`data:${mime};base64,${buffer.toString('base64')}`;
  }
  const tree=parseXml(documentXml),body=first(first(tree,'document'),'body');
  const html=(body?.children||[]).map(n=>renderNode(n,{mediaByRel})).join('').replace(/(?:<p>\s*<\/p>)+/g,'');
  const mathNodes=descendants(tree,'oMath');
  const objectNodes=descendants(tree,'object');
  const oleNodes=descendants(tree,'OLEObject');
  const mathType=oleNodes.filter(n=>/Equation\.DSMT4|MathType|Design Science/i.test(JSON.stringify(n.attrs||{}))).length||objectNodes.length;
  const fallbackImages=Object.keys(mediaByRel).length;
  const text=html.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<\/(?:p|tr|table|div)>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n\n').trim();
  return {html,text,equations:{omml:mathNodes.length,mathType,mathml:(documentXml.match(/<math\b/gi)||[]).length,total:mathNodes.length+mathType},mathFallbackImages:fallbackImages,embeddedImages:fallbackImages,oleObjects:objectNodes.length};
}

module.exports={readDocxRich,parseXml,ommlNode,xmlDecode,htmlEscape};
