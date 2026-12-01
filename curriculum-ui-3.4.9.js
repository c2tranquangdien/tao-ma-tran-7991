/* V.3.8.1 – shared subject picker, semester TOC, bank trees and reviewed links. */
(function(){
'use strict';
const SUBJECTS=[['math','Toán'],['van','Ngữ văn'],['english','Tiếng Anh'],['khtn','Khoa học tự nhiên'],['lsdl','Lịch sử và Địa lí'],['tin','Tin học'],['cn','Công nghệ'],['gdcd','Giáo dục công dân']];
const $349=id=>document.getElementById(id), esc349=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid349=()=>`u349_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,7)}`;
const subjectRows349=()=>{const base=new Map(SUBJECTS.map(([id,name])=>[id,{id,name}]));if(typeof db!=='undefined'&&Array.isArray(db.subjects))db.subjects.forEach(s=>{if(s?.id){const canonical=base.get(s.id);const merged={...(canonical||{}),...s};merged.name=String(s.name||'').trim()||(canonical?.name||String(s.id));base.set(s.id,merged);}});return [...SUBJECTS.map(([id,name])=>({...base.get(id),name:String(base.get(id)?.name||'').trim()||name})),...[...base.values()].filter(s=>!SUBJECTS.some(([id])=>id===s.id))];};
const subject349=()=>subjectRows349().find(s=>s.id===(typeof db!=='undefined'?db.currentSubject:'math'))||subjectRows349()[0]||{id:'math',name:'Toán'};
const sid349=()=>subject349()?.id||'math';
const roman349=n=>{let x=Number(n),s='';for(const [v,k] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(x>=v){s+=k;x-=v;}return s;};
const romanChapter349=s=>String(s||'').replace(/\bChương\s+(\d+)\b/gi,(m,n)=>`Chương ${roman349(+n)}`);
const escapeAttr349=s=>esc349(s).replace(/`/g,'&#96;');
const sidByName349={'Toán':'math','Ngữ văn':'van','Tiếng Anh':'english','Khoa học tự nhiên':'khtn','Lịch sử và Địa lí':'lsdl','Tin học':'tin','Công nghệ':'cn','Giáo dục công dân':'gdcd'};
let selected349=null,installed349=false,subjectChangeInProgress349=false;
function setSubject349(id){
 const rows=subjectRows349();if(!rows.some(s=>s.id===id)||subjectChangeInProgress349)return;
 // If the workspace is still loading, remember the selection and apply it after boot.
 if(typeof db==='undefined'||!db){window.__MEP_PENDING_SUBJECT_370=id;return;}
 const previousSubject=db.currentSubject||'math';
 subjectChangeInProgress349=true;
 try{
  db.currentSubject=id;
  const hidden=$349('subjectSelect');
  if(hidden){ensureSubjectOption349(hidden,id);hidden.value=id;}
  // Let the established subject router refresh matrix, question-bank and exam state.
  if(window.MEP32?.selectSubjectEnhanced)window.MEP32.selectSubjectEnhanced();
  db.currentSubject=id;
  if(hidden)hidden.value=id;
  ['curSubject','ySubject','globalSubjectSelect','mxConfigSubject','examSubject'].forEach(key=>{const el=$349(key);if(el){ensureSubjectOption349(el,id);el.value=id;el.dataset.subjectPickerReady='1';updateSubjectPickerUI349(key);}});
  window.MEP345?.syncCoverageData?.(false);
  renderCurriculum349();renderYccd349();renderBankTree349();renderSourceInfo349();
  if(typeof saveDB==='function')saveDB();
 }catch(error){
  console.error('Không thể chuyển môn học:',error);
  db.currentSubject=previousSubject;
  // Restore the prior subject in both the workspace and every visible picker.
  ['curSubject','ySubject','subjectSelect','globalSubjectSelect','mxConfigSubject','examSubject'].forEach(key=>{const el=$349(key);if(el){ensureSubjectOption349(el,previousSubject);el.value=previousSubject;}});
  if(typeof toast==='function')toast('Không thể chuyển môn học: '+(error?.message||error));
 }finally{subjectChangeInProgress349=false;}
}
function ensureSubjectOption349(el,id){
 if(!el)return;
 let option=[...el.options].find(o=>o.value===id);
 if(!option){const row=subjectRows349().find(x=>x.id===id);option=document.createElement('option');option.value=id;option.textContent=row?.name||id;el.appendChild(option);}
 if(!String(option.textContent||option.label||'').trim()){
  const row=subjectRows349().find(x=>x.id===id);option.textContent=row?.name||id;
 }
}
function updateSubjectPickerUI349(id){
 const select=$349(id);if(!select)return;
 const rows=subjectRows349();
 const current=rows.find(x=>x.id===select.value)||rows.find(x=>x.id===sid349())||rows[0];
 // Native select is intentionally kept visible and accessible. The prior hidden-select
 // + custom-button implementation could leave an empty-looking control when a renderer
 // failed before inserting the custom widget. Keep one reliable control, not two.
 if(current&&select.value!==current.id)select.value=current.id;
 select.classList.remove('mep-subject-native-select');
 select.removeAttribute('aria-hidden');
 select.tabIndex=0;
}
function ensureSubjectPickerUI349(id){
 const select=$349(id);if(!select)return;
 const stale=$349(`${id}CustomPicker`);if(stale)stale.remove();
 select.classList.remove('mep-subject-native-select');
 select.removeAttribute('aria-hidden');
 select.tabIndex=0;
 select.disabled=false;
 select.style.setProperty('display','block','important');
 select.style.setProperty('visibility','visible','important');
 select.style.setProperty('position','static','important');
 select.style.setProperty('left','auto','important');
 select.style.setProperty('width',id==='globalSubjectSelect'?'205px':'100%','important');
 select.style.setProperty('height',id==='globalSubjectSelect'?'38px':'46px','important');
 select.style.setProperty('opacity','1','important');
 select.style.setProperty('pointer-events','auto','important');
 select.setAttribute('aria-label','Chọn môn học · 8 môn THCS');
 select.title='Chọn một trong 8 môn THCS';
 if(id==='globalSubjectSelect'){select.style.setProperty('flex','0 0 205px','important');select.style.setProperty('min-width','160px','important');}
}
function makeSubjectSelect349(id){
 const el=$349(id);if(!el)return;
 const coreValues=SUBJECTS.map(([sid])=>sid);
 const dbCurrent=(typeof db!=='undefined'&&db?.currentSubject)?String(db.currentSubject):'math';
 const current=coreValues.includes(dbCurrent)?dbCurrent:(coreValues.includes(el.value)?el.value:'math');
 const existing=[...el.options];
 const complete=coreValues.every(sid=>{const option=existing.find(o=>o.value===sid);return !!option&&String(option.textContent||option.label||'').trim().length>0;});
 if(!complete){
  const extras=existing.filter(o=>o.value&&!coreValues.includes(o.value)&&String(o.textContent||o.label||'').trim());
  el.replaceChildren();
  SUBJECTS.forEach(([sid,name])=>{const option=document.createElement('option');option.value=sid;option.textContent=name;option.label=name;el.appendChild(option);});
  extras.forEach(old=>{const option=document.createElement('option');option.value=old.value;option.textContent=old.textContent||old.label||old.value;option.label=option.textContent;el.appendChild(option);});
 }
 SUBJECTS.forEach(([sid,name])=>{
  const option=[...el.options].find(o=>o.value===sid);
  if(option){option.textContent=name;option.label=name;option.style.color='#17324e';option.style.backgroundColor='#ffffff';}
 });
 el.disabled=false;
 el.style.setProperty('display','block','important');
 el.style.setProperty('visibility','visible','important');
 el.style.setProperty('color','#17324e','important');
 el.style.setProperty('-webkit-text-fill-color','#17324e','important');
 el.style.setProperty('background-color','#ffffff','important');
 el.style.setProperty('opacity','1','important');
 el.style.setProperty('color-scheme','light');
 el.style.setProperty('appearance','auto');
 ensureSubjectOption349(el,current);
 el.value=current;
 if(el.selectedIndex<0){el.value='math';if(el.selectedIndex<0&&el.options.length)el.selectedIndex=0;}
 if(!el.dataset.boundSubjectPicker370){
  el.addEventListener('change',event=>{const selected=String(event.currentTarget.value||'').trim();if(selected)setSubject349(selected);});
  el.dataset.boundSubjectPicker370='1';
 }
 el.dataset.subjectPickerReady='1';
 el.dataset.subjectCount=String(coreValues.filter(v=>[...el.options].some(o=>o.value===v&&String(o.textContent||'').trim())).length);
 el.setAttribute('aria-label','Chọn môn học · 8 môn THCS');
 el.title='Chọn một trong 8 môn THCS';
 ensureSubjectPickerUI349(id);
}
function syncSelectors349(){
 const current=sid349();
 ['curSubject','ySubject','globalSubjectSelect','examSubject'].forEach(id=>{const e=$349(id);if(!e)return;makeSubjectSelect349(id);ensureSubjectOption349(e,current);e.value=current;e.disabled=false;updateSubjectPickerUI349(id);});
 const hidden=$349('subjectSelect');if(hidden){ensureSubjectOption349(hidden,current);hidden.value=current;}
 const mx=$349('mxConfigSubject');if(mx){ensureSubjectOption349(mx,current);mx.value=current;}
}

function installSubjectPickers349(){makeSubjectSelect349('curSubject');makeSubjectSelect349('ySubject');makeSubjectSelect349('globalSubjectSelect');makeSubjectSelect349('examSubject');syncSelectors349();}

function currentCatalog349(grade){const g=Number(grade||6);return db.subjectCatalog?.[`${sid349()}:${g}`]||null;}
function renderSourceInfo349(which='curriculum'){const targets=[['curriculumSourceInfo',which==='curriculum'?Number(val('curGrade')||6):Number(val('curGrade')||6)],['yccdSourceInfo',Number(val('yGrade')||6)]];targets.forEach(([id,g])=>{const el=$349(id);if(!el)return;const c=currentCatalog349(g);const series=c?.series||((sid349()==='math')?'Kết nối tri thức với cuộc sống':'Bộ sách theo nguồn mục lục');const books=(c?.books||[]).map(b=>b.bookName).join(' · ');const source=c?.sourceName||'Chưa ghi nhận tên tệp nguồn';const state=c?.tocStatusText||'Nguồn chương trình cần đối chiếu bản in SGK.';el.innerHTML=`<strong>${esc349(subject349().name)} · Khối ${g}</strong><span class="badge">${esc349(series)}</span>${books?`<span>${esc349(books)}</span>`:''}<span>${esc349(state)}</span><span class="small muted">Nguồn: ${esc349(source)}</span>`;});}
function mappingStats349(subjectId,grade){const name=subjectRows349().find(s=>s.id===subjectId)?.name||'';const L=db.lessons.filter(l=>(l.subjectId===subjectId||(!l.subjectId&&l.subject===name))&&Number(l.grade)===Number(grade)&&!l.systemSeedRetired);const mapped=L.filter(l=>(l.yccdLinks||[]).length>0||db.lessonYccdMappings?.some(m=>m.lessonId===l.id&&m.status!=='rejected')||db.yccds.some(y=>(y.subject||name)===name&&Number(y.grade)===Number(grade)&&lessonIdsForYccd349(y).includes(l.id)));return {total:L.length,mapped:mapped.length,unmapped:L.length-mapped.length};}
function yccdStats349(subjectId,grade){const name=subjectRows349().find(s=>s.id===subjectId)?.name||'';const Y=db.yccds.filter(y=>(y.subjectId===subjectId||(!y.subjectId&&y.subject===name))&&Number(y.grade)===Number(grade)&&!y.systemSeedRetired);const linked=Y.filter(y=>(y.lessonLinks||[]).length>0||(y.chapterLinks||[]).length>0||(y.programTopicLinks||[]).length>0||!!y.lessonLink||!!y.chapterLink);return {total:Y.length,linked:linked.length,unmapped:Y.length-linked.length};}
function ensureToolbar349(){document.querySelectorAll('button[onclick*=MEP32_addStrand]').forEach(b=>{b.style.display='none';});const tree=$349('yccdTree');if(!tree)return;let bar=$349('yccd349Toolbar');if(!bar){bar=document.createElement('div');bar.id='yccd349Toolbar';bar.className='toolbar yccd349-toolbar';bar.innerHTML='<button class="primary" type="button" onclick="MEP349_addRoot()">+ Thêm dòng</button><span class="small muted">Hướng dẫn: nhấp chuột phải vào mạch kiến thức, chủ đề hoặc nội dung để chọn dòng; chọn “Thêm dòng” để thêm cấp ngang hàng hoặc cấp con ngay bên dưới.</span>';tree.parentElement.insertBefore(bar,tree);}}
function currentYccd349(){return db.yccds.filter(y=>Number(y.grade)===Number(val('yGrade')||6)&&(y.subjectId===sid349()||(!y.subjectId&&y.subject===subject349().name))&&!y.systemSeedRetired);}
function topocOrder349(a,b){return Number(a.uiOrder??a.customOrder??a.topicNo??a.topicOrder??9999)-Number(b.uiOrder??b.customOrder??b.topicNo??b.topicOrder??9999)||String(a.topic||'').localeCompare(String(b.topic||''),'vi',{numeric:true});}
function topicRank349(rows,topic){return rows.filter(y=>topicForYccd349(y,rows)===topic).reduce((m,y)=>Math.min(m,Number(y.topicNo??y.uiOrder??y.customOrder??y.topicOrder??9999)),9999);}
function sourceLocatorOrder349(y,index){const m=String(y?.sourceLocator||'').match(/table\s*=\s*(\d+).*?row\s*=\s*(\d+)/i);return m?Number(m[1])*100000+Number(m[2]):index;}
function ensureYccdSerialNumbers349(){
 const rows=Array.isArray(db.yccds)?db.yccds:[];let changed=false;
 const nameToId=Object.fromEntries(subjectRows349().map(s=>[s.name,s.id]));
 const subjectKey=y=>y.subjectId||nameToId[y.subject||'']||(y.subject==='Toán'?'math':'');
 const groups=new Map();rows.forEach((y,i)=>{const sid=subjectKey(y),grade=Number(y.grade);if(!sid||!grade||y.systemSeedRetired)return;const key=`${sid}:${grade}`;if(!groups.has(key))groups.set(key,[]);groups.get(key).push({y,i});});
 const strandPriority=(sid,s)=>{const v=String(s||'').trim();if(!v)return 999;const maps={math:['Số và Đại số','Hình học và Đo lường','Thống kê và Xác suất'],khtn:['Vật lí','Hóa học','Sinh học'],lsdl:['A. Lịch sử','B. Địa lí','C. Chủ đề chung']};const a=maps[sid];return a?a.indexOf(v)>=0?a.indexOf(v):99:0;};
 for(const [key,items] of groups){
  const sid=key.split(':')[0];
  const strands=[...new Set(items.map(x=>String(x.y.strand||'').trim()).filter(Boolean))].sort((a,b)=>strandPriority(sid,a)-strandPriority(sid,b)||items.find(x=>x.y.strand===a).i-items.find(x=>x.y.strand===b).i);
  const strandNo=new Map(strands.map((v,i)=>[v,i+1]));
  for(const {y} of items){const no=strandNo.get(String(y.strand||'').trim())||0;if(Number(y.strandNo||0)!==no){y.strandNo=no;changed=true;}const strandDisplay=String(y.strand||'').trim()||'Mạch kiến thức chung';if(y.strandDisplay!==strandDisplay){y.strandDisplay=strandDisplay;changed=true;}}
  // Topic numbering is global within subject + grade because bank template 2 has no strand column.
  // Therefore identical topic labels under different strands are separate numbered topics.
  const topics=new Map();items.forEach(({y,i})=>{const strand=String(y.strand||'').trim();const topic=String(y.topic||'').trim()||'Chủ đề chung';const key2=`${strand}\u0000${topic}`;if(!topics.has(key2))topics.set(key2,{strand,topic,group:[]});topics.get(key2).group.push({y,i});});
  const topicMeta=[...topics.values()].map(meta=>({ ...meta, existing:Math.min(...meta.group.map(x=>Number(x.y.topicNo||0)).filter(n=>n>0),999999), order:Math.min(...meta.group.map(x=>Number(x.y.topicOrder||0)).filter(n=>n>0),999999), loc:Math.min(...meta.group.map(x=>sourceLocatorOrder349(x.y,x.i))), first:Math.min(...meta.group.map(x=>x.i)), strandOrder:strandNo.get(meta.strand)||0 }));
  topicMeta.sort((a,b)=>a.strandOrder-b.strandOrder||a.existing-b.existing||a.order-b.order||a.loc-b.loc||a.first-b.first||a.topic.localeCompare(b.topic,'vi',{numeric:true}));
  topicMeta.forEach((meta,idx)=>{const tNo=idx+1;for(const {y} of meta.group){if(Number(y.topicNo||0)!==tNo){y.topicNo=tNo;changed=true;}const topicDisplay=meta.topic==='Chủ đề chung'?'Chủ đề chung':`Chủ đề ${tNo}: ${meta.topic}`;if(y.topicDisplay!==topicDisplay){y.topicDisplay=topicDisplay;changed=true;}}
   // The bank import template requires one unambiguous unit number per topic.
   const ordered=[...meta.group].sort((a,b)=>Number(a.y.unitNo||a.y.unitOrder||a.y.uiOrder||a.y.customOrder||999999)-Number(b.y.unitNo||b.y.unitOrder||b.y.uiOrder||b.y.customOrder||999999)||sourceLocatorOrder349(a.y,a.i)-sourceLocatorOrder349(b.y,b.i)||a.i-b.i);
   ordered.forEach(({y},unitIndex)=>{const uNo=unitIndex+1;if(Number(y.unitNo||0)!==uNo){y.unitNo=uNo;changed=true;}const unit=String(y.unit||y.knowledgeContent||'Nội dung chung').trim();const unitDisplay=`Đơn vị kiến thức ${uNo}: ${unit}`;if(y.unitDisplay!==unitDisplay){y.unitDisplay=unitDisplay;changed=true;}});
  });
 }
 if(changed){try{saveDB();}catch(e){console.warn('Không lưu được số thứ tự YCCĐ:',e);}}
 return changed;
}
function renderComponents349(y){
 const tree=Array.isArray(y.unitComponentHierarchy)&&y.unitComponentHierarchy.length?y.unitComponentHierarchy:null;
 if(tree){const children=pid=>tree.filter(n=>(n.parentId||'')===(pid||'')).sort((a,b)=>(a.order||0)-(b.order||0));const walk=(pid,depth=0)=>children(pid).map(n=>`<details class="tree-unit yccd349-component"><summary data-y-node="component" data-y-id="${escapeAttr349(y.id)}" data-comp-id="${escapeAttr349(n.id)}"><span class="grow">${esc349(n.text)}</span><span class="small muted"></span></summary>${walk(n.id,depth+1)}</details>`).join('');return walk('');}
 return (y.unitComponents||[]).map((c,i)=>`<div class="treeitem yccd349-component" data-y-node="component" data-y-id="${escapeAttr349(y.id)}" data-comp-index="${i}"><span class="grow">${esc349(c)}</span><span class="small muted"></span></div>`).join('');
}
function cleanTopicDisplay349(value){return String(value||'').trim().replace(/^chủ\s*đề\s+(?:(?:[a-z]|[ivxlcdm]+|\d+)\s*[.):-]?\s*)/i,'').replace(/^chủ\s*đề\s+/i,'').trim()||'Chủ đề chung';}
function topicForYccd349(y,all=currentYccd349()){
 const explicit=String(y?.topic||'').trim();if(explicit)return cleanTopicDisplay349(explicit);
 // Infer a display-only topic for a blank topic when its chapter has exactly one
 // named sibling topic. Never write this inference back over teacher data.
 if((y?.subjectId||sid349())==='math'){
  const chapter=String(y?.chapterLink||chapterNamesForYccd349(y)[0]||'').trim();
  if(chapter){const names=[...new Set(all.filter(x=>x.id!==y.id&&String(x.chapterLink||chapterNamesForYccd349(x)[0]||'').trim()===chapter).map(x=>String(x.topic||'').trim()).filter(Boolean))];if(names.length===1)return names[0];}
 }
 return 'Chủ đề chung';
}
function lessonIdsForYccd349(y){
 const relations=(db.lessonYccdMappings||[]).filter(m=>m.yccdId===y?.id&&m.subject===(y?.subject||'Toán')&&Number(m.grade)===Number(y?.grade)),rejected=new Set(relations.filter(m=>m.status==='rejected').map(m=>m.lessonId));
 const ids=new Set([...(Array.isArray(y?.lessonLinks)?y.lessonLinks:[]),...(y?.lessonLink?[y.lessonLink]:[])].filter(id=>!rejected.has(id)));
 relations.filter(m=>m.status!=='rejected').forEach(m=>ids.add(m.lessonId));
 return [...ids].filter(id=>db.lessons.some(l=>l.id===id&&Number(l.grade)===Number(y.grade)&&(!l.subject||!y.subject||l.subject===y.subject)));
}
function relationForLesson349(l){
 const sub=l.subject||subject349().name,g=Number(l.grade),all=(db.lessonYccdMappings||[]).filter(m=>m.lessonId===l.id&&m.subject===sub&&Number(m.grade)===g),rels=all.filter(m=>m.status!=='rejected'),rejected=new Set(all.filter(m=>m.status==='rejected').map(m=>m.yccdId));
 const ids=new Set([...(l.yccdLinks||[]).filter(id=>!rejected.has(id)),...rels.map(m=>m.yccdId)]);
 db.yccds.filter(y=>(y.subject||'Toán')===sub&&Number(y.grade)===g&&lessonIdsForYccd349(y).includes(l.id)&&!rejected.has(y.id)).forEach(y=>ids.add(y.id));
 return [...ids].map(id=>({y:db.yccds.find(y=>y.id===id),status:rels.find(m=>m.yccdId===id)?.status|| (db.yccds.find(y=>y.id===id)?.mappingStatus==='teacher-approved'?'teacher-approved':'candidate-needs-review')})).filter(x=>x.y);
}
function linkedRequirementCountForLesson349(l){
 return relationForLesson349(l).reduce((total,{y})=>total+(Array.isArray(y?.requirements)?y.requirements.filter(x=>String(x||'').trim()).length:0),0);
}
function lessonMappingHTML349(l){
 const rows=relationForLesson349(l);
 if(!rows.length)return `<div class="curriculum-mapline"><span class="badge badge-unmapped">Chưa phân loại</span><span class="small muted">Chưa có liên kết đủ căn cứ với nội dung YCCĐ.</span></div>`;
 return `<div class="curriculum-yccd-linked-list">${rows.map(({y,status})=>{
  const approved=status==='teacher-approved';
  const requirements=Array.isArray(y.requirements)?y.requirements.filter(x=>String(x||'').trim()):[];
  const heading=[topicForYccd349(y),y.unit||y.knowledgeContent||''].filter(Boolean).join(' · ');
  const reason=String(y.mappingNote||'');
  const confidence=Number(y.mappingConfidence||0);
  const score=confidence?` · độ tin cậy gợi ý ${Math.round(confidence*100)}%`:'';
  const reqHTML=requirements.length?`<ol class="curriculum-yccd-requirements">${requirements.map((r,i)=>`<li><span class="yccd-requirement-text" role="button" tabindex="0" title="Mở YCCĐ tương ứng" onclick="event.stopPropagation();MEP33_viewYccd('${escapeAttr349(y.id)}',${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();MEP33_viewYccd('${escapeAttr349(y.id)}',${i})}">${esc349(String(r).replace(/^\s*[-–—•]\s*/,''))}</span></li>`).join('')}</ol>`:`<div class="small muted">Nhóm YCCĐ này chưa có nội dung yêu cầu chi tiết.</div>`;
  return `<section class="curriculum-yccd-linked-group"><div class="curriculum-mapline"><span class="badge ${approved?'badge-approved':'badge-pending'}" title="${escapeAttr349(reason)}${score}">${approved?'Đã giáo viên xác nhận':'Đề xuất · chờ duyệt'}</span><span class="maplabel">${esc349(heading)} · ${requirements.length} YCCĐ</span></div>${reqHTML}</section>`;
 }).join('')}</div>`;
}
function chapterNamesForYccd349(y){const sid=y.subjectId||sid349(),grade=Number(y.grade);const formalLessons=db.lessons.filter(l=>(l.subjectId===sid||(!l.subjectId&&l.subject===y.subject))&&Number(l.grade)===grade&&l.hasFormalChapter!==false&&String(l.chapter||'').trim()&&!/^học\s*k[ìi]/i.test(String(l.chapter||'')));if(!formalLessons.length)return [];const valid=new Set(formalLessons.map(l=>String(l.chapter||'').trim()));const fromField=Array.isArray(y.chapterLinks)?y.chapterLinks.filter(ch=>valid.has(String(ch).trim())):[];if(fromField.length)return [...new Set(fromField)];if(y.chapterLink&&valid.has(String(y.chapterLink).trim()))return [y.chapterLink];return [...new Set((y.lessonLinks||[]).map(id=>db.lessons.find(l=>l.id===id)?.chapter).filter(ch=>ch&&valid.has(String(ch).trim())))];}
function programTopicNamesForYccd349(y){const sid=y.subjectId||sid349(),grade=Number(y.grade);const lessons=db.lessons.filter(l=>(l.subjectId===sid||(!l.subjectId&&l.subject===y.subject))&&Number(l.grade)===grade);const valid=new Set(lessons.map(l=>String(l.programTopic||'').trim()).filter(Boolean));const values=[...(Array.isArray(y.programTopicLinks)?y.programTopicLinks:[]),...(y.programTopicLink?[y.programTopicLink]:[])].map(x=>String(x||'').trim()).filter(x=>valid.has(x));return [...new Set(values)];}
function yccdStatusHTML349(y){const ids=lessonIdsForYccd349(y);const chapters=chapterNamesForYccd349(y);if(!ids.length&&!chapters.length)return '<span class="badge badge-unmapped">Chưa gắn bài / chương</span>';const rels=(db.lessonYccdMappings||[]).filter(m=>m.yccdId===y.id&&m.status!=='rejected');const approved=rels.length&&rels.every(m=>m.status==='teacher-approved');const status=approved?'badge-approved':'badge-pending';const chapterPart=chapters.length?` · ${chapters.length} chương/chủ đề`:'';return `<span class="badge ${status}">${approved?'Đã xác nhận':'Chờ duyệt'} · ${ids.length} bài${chapterPart}</span>`;}
function renderUnit349(y,index,depth=0){
 const children=currentYccd349().filter(c=>c.parentYccdId===y.id).sort((a,b)=>(a.customOrder??9999)-(b.customOrder??9999));
 const req=(y.requirements||[]).map((r,i)=>`<div class="treeitem yccd349-requirement" data-y-node="requirement" data-y-id="${escapeAttr349(y.id)}" data-req-index="${i}"><span class="grow" title="Chuột phải để sửa, thêm hoặc xóa YCCĐ" onclick="event.stopPropagation();MEP33_viewYccd('${escapeAttr349(y.id)}',${i})">${esc349(/^\s*[-–—•]/.test(r)?r:'– '+r)}</span><span class="small muted">YCCĐ ${i+1}</span></div>`).join('');
 const comp=renderComponents349(y);
 const linked=lessonIdsForYccd349(y).map(id=>db.lessons.find(l=>l.id===id)).filter(Boolean);const chapterNames=chapterNamesForYccd349(y);
 const topicNames=programTopicNamesForYccd349(y);const chapterApplicable=db.lessons.some(l=>(l.subjectId===(y.subjectId||sid349())||(!l.subjectId&&l.subject===y.subject))&&Number(l.grade)===Number(y.grade)&&l.hasFormalChapter!==false&&String(l.chapter||'').trim()&&!/^học\s*k[ìi]/i.test(String(l.chapter||'')));const chapterHTML=chapterNames.length?`<div class="yccd-lesson-links"><span class="maplabel">Chương mục lục liên quan:</span>${chapterNames.map(ch=>`<span class="badge">${esc349(ch)}</span>`).join('')}</div>`:(topicNames.length?`<div class="yccd-lesson-links"><span class="maplabel">Chủ đề chương trình (đề xuất):</span>${topicNames.map(ch=>`<span class="badge">${esc349(ch)}</span>`).join('')}</div>`:(chapterApplicable?'<div class="yccd-lesson-links"><span class="badge badge-unmapped">Chưa có chương đủ căn cứ</span></div>':''));
 const linkedHTML=linked.length?`<div class="yccd-lesson-links"><span class="maplabel">Bài liên kết:</span>${linked.map(l=>`<span class="badge">${esc349(l.lesson||l.id)}</span>`).join('')}</div>`:'<div class="yccd-lesson-links"><span class="badge badge-unmapped">Chưa có bài liên kết</span></div>';
 const unitNo=Number(y.unitNo||y.unitOrder||index+1);const unitLabel=String(y.unit||y.knowledgeContent||'(Chưa đặt tên nội dung)');const unitDisplay=/^đơn vị\s+kiến\s+thức\s*\d+/i.test(unitLabel)?unitLabel:`Đơn vị kiến thức ${unitNo}: ${unitLabel}`;
 return `<details class="tree-unit yccd349-unit" open><summary data-y-node="unit" data-y-id="${escapeAttr349(y.id)}"><span class="grow">${esc349(unitDisplay)}</span><span class="badge">${(y.requirements||[]).length} YCCĐ</span>${yccdStatusHTML349(y)}</summary><div class="yccd349-children">${chapterHTML}${linkedHTML}${comp}${req}${children.map((c,i)=>renderUnit349(c,i,depth+1)).join('')}<div class="small muted yccd349-meta">${y.strand?`Mạch: ${esc349(y.strand)} · `:''}Chủ đề: ${esc349(topicForYccd349(y))} · Trạng thái chương/chủ đề: ${esc349(y.chapterMappingStatus||y.programTopicMappingStatus||'chưa xác định')}</div></div></details>`;
}
function renderYccd349(){
 ensureYccdSerialNumbers349();
 const tree=$349('yccdTree');if(!tree)return;window.MEP345?.syncCoverageData?.(false);ensureToolbar349();renderSourceInfo349('yccd');
 const all=currentYccd349();const q=String(val('ySearch')||'').trim().toLocaleLowerCase('vi');
 const matching=all.filter(y=>!q||[y.strand,y.topic,y.unit,y.unitVi,y.knowledgeContent,...(y.unitComponents||[]),...(y.requirements||[])].join(' ').toLocaleLowerCase('vi').includes(q));
 const sub=sid349(),g=Number(val('yGrade')||6);
 const hasStrand=matching.some(y=>String(y.strand||'').trim());
 const topicNames=[...new Set([...matching.map(y=>topicForYccd349(y,matching)),...(db.yccdTopics||[]).filter(t=>Number(t.grade)===g&&t.subject===subject349().name).map(t=>t.name)])].sort((a,b)=>topicRank349(matching,a)-topicRank349(matching,b)||a.localeCompare(b,'vi',{numeric:true}));
 let html='';
 if(hasStrand){
  const preferred=sub==='khtn'?['Vật lí','Hóa học','Sinh học','KHTN chung']:sub==='lsdl'?['A. Lịch sử','B. Địa lí','C. Chủ đề chung']:[];
  const strands=[...new Set(matching.map(y=>y.strand).filter(Boolean))].sort((a,b)=>{const ia=preferred.indexOf(a),ib=preferred.indexOf(b);if(ia>=0||ib>=0)return (ia<0?99:ia)-(ib<0?99:ib);const na=Math.min(...matching.filter(y=>y.strand===a).map(y=>Number(y.strandNo||999))),nb=Math.min(...matching.filter(y=>y.strand===b).map(y=>Number(y.strandNo||999)));return na-nb||a.localeCompare(b,'vi');});
  html=strands.map((strand,i)=>{const ys=matching.filter(y=>y.strand===strand);const topics=[...new Set(ys.map(y=>topicForYccd349(y,ys)))].sort((a,b)=>topicRank349(ys,a)-topicRank349(ys,b)||String(a).localeCompare(String(b),'vi',{numeric:true}));const inner=topics.map((topic,j)=>{const rows=ys.filter(y=>topicForYccd349(y,matching)===topic&&!y.parentYccdId).sort((a,b)=>Number(a.uiOrder??a.customOrder??a.unitNo??a.unitOrder??9999)-Number(b.uiOrder??b.customOrder??b.unitNo??b.unitOrder??9999));const key=`${strand}::${topic}`;return `<details open class="yccd349-topic"><summary data-y-node="topic" data-y-strand="${escapeAttr349(strand)}" data-y-topic="${escapeAttr349(topic)}"><b>${/^chủ đề chung$/i.test(topic)?'Chủ đề chung':`Chủ đề ${Number(ys.find(y=>topicForYccd349(y,ys)===topic)?.topicNo||j+1)}: ${esc349(topic)}`}</b><span class="badge">${rows.length} nội dung</span></summary>${rows.map((y,k)=>renderUnit349(y,k)).join('')||'<div class="small muted">Chưa có nội dung trong chủ đề.</div>'}</details>`;}).join('');const strandNo=Number(ys.find(y=>y.strand===strand)?.strandNo||i+1);const strandLabel=/^mạch kiến thức chung$/i.test(strand)?'Mạch kiến thức chung':`Mạch kiến thức ${strandNo}: ${strand}`;return `<details open class="tree-chapter yccd349-strand"><summary data-y-node="strand" data-y-strand="${escapeAttr349(strand)}"><b>${esc349(strandLabel)}</b><span class="badge">${topics.length} chủ đề</span></summary>${inner}</details>`;}).join('');
  const unclassified=matching.filter(y=>!String(y.strand||'').trim()&&!y.parentYccdId);if(sub==='khtn'&&unclassified.length){const byTopic=[...new Set(unclassified.map(y=>y.topic||'Nội dung chung'))];html+=`<details open class="tree-chapter yccd349-strand"><summary><b>Mạch kiến thức chung</b><span class="badge">${unclassified.length} nội dung</span></summary>${byTopic.map(topic=>`<details open class="yccd349-topic"><summary><b>${esc349(topic)}</b><span class="badge">${unclassified.filter(y=>(y.topic||'Nội dung chung')===topic).length} nội dung</span></summary>${unclassified.filter(y=>(y.topic||'Nội dung chung')===topic).sort((a,b)=>Number(a.uiOrder??a.unitOrder??9999)-Number(b.uiOrder??b.unitOrder??9999)).map((y,k)=>renderUnit349(y,k)).join('')}</details>`).join('')}</details>`;}
 }else{
  const topicHtml=topicNames.map((topic,j)=>{const rows=matching.filter(y=>topicForYccd349(y,matching)===topic&&!y.parentYccdId).sort((a,b)=>Number(a.unitNo??a.uiOrder??a.customOrder??a.unitOrder??9999)-Number(b.unitNo??b.uiOrder??b.customOrder??b.unitOrder??9999));return `<details open class="yccd349-topic"><summary data-y-node="topic" data-y-topic="${escapeAttr349(topic)}"><b>${/^chủ đề chung$/i.test(topic)?'Chủ đề chung':`Chủ đề ${Number(matching.find(y=>topicForYccd349(y,matching)===topic)?.topicNo||j+1)}: ${esc349(topic)}`}</b><span class="badge">${rows.length} nội dung</span></summary>${rows.map((y,k)=>renderUnit349(y,k)).join('')||'<div class="small muted">Chưa có nội dung trong chủ đề.</div>'}</details>`;}).join('');
  html=`<details open class="tree-chapter yccd349-strand"><summary><b>Mạch kiến thức chung</b><span class="badge">${matching.length} nội dung</span></summary>${topicHtml}</details>`;
 }
 tree.innerHTML=html||'<p class="muted">Không có YCCĐ cho môn/khối đang chọn.</p>';const st=$349('yccdStatusNote'),ys=yccdStats349(sub,g);if(st)st.textContent=`${ys.linked}/${ys.total} nhóm YCCĐ có bài hoặc chương/chủ đề liên quan; ${ys.unmapped} nhóm chưa có liên kết đủ căn cứ. Các quan hệ đề xuất chưa được xem là giáo viên phê duyệt.`;window.mathRender?.(tree);
}
function activeLessons349(){const sub=subject349().name,g=Number(val('curGrade')||6),term=val('curTerm')||'all';return db.lessons.filter(l=>Number(l.grade)===g&&(!l.subject||l.subject===sub)&&!l.systemSeedRetired&&(term==='all'||String(l.term||l.volume||1)===String(term))&&!(sub==='Tiếng Anh'&&/^review\b/i.test(`${l.lesson||''} ${l.chapter||''}`)));}
function isTermHeading349(s){return /^học\s*k[ìi]\s*[ivxlcdm\d]+$/i.test(String(s||'').trim());}
function renderLesson349(l,topLevel=false){const title=l.lesson||'(Chưa đặt tên bài)',linked=linkedRequirementCountForLesson349(l);return `<div class="treeitem toc349-lesson" data-lesson-id="${escapeAttr349(l.id)}" data-chapter="${escapeAttr349(l.chapter||'')}"><span class="grow">${esc349(title)}</span><span class="badge">${linked} YCCĐ</span><span class="muted small">${esc349(l.page||'')}</span></div>${lessonMappingHTML349(l)}`;}
function romanToNumber349(value){const map={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};let total=0,prev=0;for(const ch of String(value||'').toUpperCase().split('').reverse()){const n=map[ch]||0;total+=n<prev?-n:n;prev=Math.max(prev,n);}return total;}
function programTopicDisplay349(value,subjectId=sid349()){
 const raw=String(value||'').trim();if(!raw)return '';
 const m=raw.match(/^chủ\s*đề\s+([ivxlcdm]+|\d+|[a-z])\s*[.):-]?\s*(.*)$/i);
 if(!m)return raw.replace(/^chủ\s*đề\s+/i,'Chủ đề ');
 const token=m[1],tail=(m[2]||'').replace(/^chủ\s*đề\s+/i,'').trim();
 const no=/^\d+$/.test(token)?Number(token):/^[ivxlcdm]+$/i.test(token)?romanToNumber349(token):token.toUpperCase().charCodeAt(0)-64;
 return `Chủ đề ${no>0?no:token}: ${tail}`.trim();
}
function renderTopLevelLessonFolder349(l){const linked=linkedRequirementCountForLesson349(l);return `<details open class="tree-chapter toc349-top"><summary data-lesson-id="${escapeAttr349(l.id)}" data-chapter="${escapeAttr349(l.chapter||'')}"><b>${esc349(l.lesson||'Bài học')}</b><span class="badge">${linked} YCCĐ</span></summary>${l.programTopic?`<div class="small muted">${esc349(sid349()==='tin'?programTopicDisplay349(l.programTopic):l.programTopic)}</div>`:''}<div class="small muted">${esc349(l.page||'')}</div>${lessonMappingHTML349(l)}</details>`;}
function renderCN9Curriculum349(tree,rows){
 const books=[...new Set(rows.map(l=>l.book||'Sách/mô đun chưa xác định'))];
 const terms=[1,2].map(term=>({term,books:books.map(book=>({book,rows:rows.filter(l=>Number(l.term||1)===term&&String(l.book||'')===book)})).filter(x=>x.rows.length)})).filter(x=>x.books.length);
 tree.innerHTML=terms.map(({term,books:termBooks})=>`<details open class="tree-chapter toc349-semester"><summary><b>Chương trình học kỳ ${term===1?'I':'II'}</b><span class="badge">${termBooks.reduce((n,b)=>n+b.rows.length,0)} bài · ${termBooks.length} sách/mô đun</span></summary>${termBooks.map(({book,rows:bookRows})=>{
  const chapters=[...new Set(bookRows.filter(l=>l.hasFormalChapter!==false&&l.chapter).map(l=>l.chapter))];
  const inner=chapters.length?chapters.sort((a,b)=>String(a).localeCompare(String(b),'vi',{numeric:true})).map(ch=>{const ls=bookRows.filter(l=>l.chapter===ch);const linkedCount=ls.reduce((n,l)=>n+linkedRequirementCountForLesson349(l),0);return `<details open class="tree-chapter"><summary><b>${esc349(ch)}</b><span class="badge">${ls.length} bài · ${linkedCount} liên kết YCCĐ</span></summary>${ls.sort((a,b)=>(a.sequence||a.lessonNo||0)-(b.sequence||b.lessonNo||0)).map(l=>renderLesson349(l)).join('')}</details>`;}).join(''):bookRows.sort((a,b)=>(a.sequence||a.lessonNo||0)-(b.sequence||b.lessonNo||0)).map(l=>renderLesson349(l)).join('');
  return `<details open class="tree-chapter toc349-book"><summary><b>${esc349(book)}</b><span class="badge">${bookRows.length} bài${chapters.length?` · ${chapters.length} chương`:''}</span></summary>${inner}</details>`;
 }).join('')}</details>`).join('')||'<p class="muted">Chưa có sách/mô đun Công nghệ 9.</p>';
}
function renderCN9BankTree349(tree,sub,lessons,g){
 const books=[...new Set(lessons.map(l=>l.book||'Sách/mô đun chưa xác định'))];
 const terms=[1,2].map(term=>({term,books:books.map(book=>({book,rows:lessons.filter(l=>Number(l.term||1)===term&&String(l.book||'')===book)})).filter(x=>x.rows.length)})).filter(x=>x.books.length);
 tree.innerHTML=terms.map(({term,books:termBooks})=>`<details open class="tree-chapter"><summary><b>Chương trình học kỳ ${term===1?'I':'II'}</b><span class="badge">${termBooks.reduce((n,b)=>n+b.rows.length,0)} bài</span></summary>${termBooks.map(({book,rows})=>{
  const chapterGroups=[...new Set(rows.filter(l=>l.hasFormalChapter!==false&&l.chapter).map(l=>l.chapter))];
  const renderLesson=l=>{const count=db.bank.filter(q=>(q.lessonId===l.id||(!q.lessonId&&q.lesson===l.lesson))&&(!q.subject||q.subject===sub)).length;return `<div class="treeitem"><span class="grow">${esc349(l.lesson)}</span><span class="badge">${count} câu</span><span class="tree-actions"><button onclick="MEP32_importBank('${escapeAttr349(l.chapter||'')}','${escapeAttr349(l.id)}',9)">+ Nhập</button><button onclick="MEP32_addBankQuestionAtContext(${JSON.stringify({subject:sub,grade:9,chapter:l.chapter||'',lesson:l.lesson,lessonId:l.id,book}).replace(/"/g,'&quot;')})">+ Thêm câu</button><button onclick="MEP32_editBankForLesson('${escapeAttr349(l.id)}')">Sửa câu</button><button class="danger" onclick="MEP32_deleteBankForLesson('${escapeAttr349(l.id)}')">Xóa câu</button></span></div>`;};
  const inside=chapterGroups.length?chapterGroups.map(ch=>{const ls=rows.filter(l=>l.chapter===ch);const chapterCount=db.bank.filter(q=>q.chapter===ch&&(!q.subject||q.subject===sub)).length;return `<details open class="tree-chapter"><summary><b>${esc349(ch)}</b><span class="badge">${ls.length} bài · ${chapterCount} câu</span><span class="tree-actions"><button onclick="MEP32_addBankQuestionAtContext(${JSON.stringify({subject:sub,grade:9,chapter:ch,book,contextType:'chapter'}).replace(/"/g,'&quot;')})">+ Thêm câu</button><button onclick="MEP32_editBankForChapter('${escapeAttr349(ch)}',9,'${escapeAttr349(book)}')">Xem/sửa câu</button><button onclick="MEP32_importBank('${escapeAttr349(ch)}','',9)">+ Nhập</button></span></summary>${ls.sort((a,b)=>(a.sequence||a.lessonNo||0)-(b.sequence||b.lessonNo||0)).map(renderLesson).join('')}</details>`;}).join(''):rows.sort((a,b)=>(a.sequence||a.lessonNo||0)-(b.sequence||b.lessonNo||0)).map(renderLesson).join('');
  const count=rows.reduce((n,l)=>n+db.bank.filter(q=>(q.lessonId===l.id||(!q.lessonId&&q.lesson===l.lesson))&&(!q.subject||q.subject===sub)).length,0);
  return `<details open class="tree-chapter"><summary><b>${esc349(book)}</b><span class="badge">${rows.length} bài · ${count} câu</span><span class="tree-actions"></span></summary>${inside}</details>`;
 }).join('')}</details>`).join('')||'<p class="muted">Không có sách/mô đun cho khối 9.</p>';
}
function renderCurriculum349(){
 const tree=$349('curriculumTree');if(!tree)return;window.MEP345?.syncCoverageData?.(false);const sub=subject349().name,rows=activeLessons349();renderSourceInfo349();
 if(sid349()==='cn'&&Number(val('curGrade')||6)===9){renderCN9Curriculum349(tree,rows);const st=$349('curriculumStatusNote'),stats=mappingStats349(sid349(),9);if(st)st.textContent=`${rows.length} bài theo 4 sách/mô đun Công nghệ 9; ${stats.mapped} bài có tham chiếu YCCĐ; ${stats.unmapped} bài cần rà soát.`;window.mathRender?.(tree);return;}
 const forcedSemester=['van','english','gdcd','tin'].includes(sid349());
 const hasRealChapters=!forcedSemester&&rows.some(l=>l.hasFormalChapter!==false&&String(l.chapter||'').trim()&&!isTermHeading349(l.chapter)&&!/^chương trình học kỳ/i.test(String(l.chapter||'')));
 if(!hasRealChapters){
  const terms=[1,2].map(term=>({term,rows:rows.filter(l=>Number(l.term||l.volume||1)===term)})).filter(x=>x.rows.length);
  tree.innerHTML=terms.map(({term,rows:termRows})=>`<details open class="tree-chapter toc349-semester"><summary><b>Chương trình học kỳ ${term===1?'I':'II'}</b><span class="badge">${termRows.length} bài</span></summary>${termRows.sort((a,b)=>(a.sequence||a.lessonNo||0)-(b.sequence||b.lessonNo||0)).map(l=>renderTopLevelLessonFolder349(l)).join('')}</details>`).join('')||'<p class="muted">Chưa có bài học trong môn/khối này.</p>';
 }else{
  const direct=rows.filter(l=>isTermHeading349(l.chapter));const grouped=new Map();rows.filter(l=>!isTermHeading349(l.chapter)).forEach(l=>{let ch=l.chapter||'Chưa xếp chương';if(sub==='Tin học')ch=String(ch).replace(/\s*\(tiếp theo\)\s*$/i,'');if(['Khoa học tự nhiên','Lịch sử và Địa lí'].includes(sub)||sub==='Tin học')ch=romanChapter349(ch);if(!grouped.has(ch))grouped.set(ch,[]);grouped.get(ch).push(l);});
  const ordered=[...grouped.entries()].sort((a,b)=>{const n=s=>{const m=String(s).match(/(?:chương|chủ đề)\s+([ivxlcdm]+)/i);if(!m)return 999;const map={i:1,ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8,ix:9,x:10,xi:11,xii:12,xiii:13,xiv:14,xv:15};return map[m[1].toLowerCase()]||999;};return n(a[0])-n(b[0])||a[0].localeCompare(b[0],'vi',{numeric:true});});
  tree.innerHTML=ordered.map(([ch,ls])=>{const linked=ls.reduce((n,l)=>n+linkedRequirementCountForLesson349(l),0);return `<details open class="tree-chapter"><summary><b>${esc349(ch)}</b><span class="badge">${ls.length} bài · ${linked} liên kết YCCĐ</span></summary>${ls.sort((a,b)=>(a.sequence||0)-(b.sequence||0)).map(l=>renderLesson349(l)).join('')}</details>`;}).join('')+direct.map(l=>renderTopLevelLessonFolder349(l)).join('');
  if(!tree.innerHTML)tree.innerHTML='<p class="muted">Chưa có bài học trong môn/khối này.</p>';
 }
 const st=$349('curriculumStatusNote'),g=Number(val('curGrade')||6),stats=mappingStats349(sid349(),g);if(st)st.textContent=`${rows.length} bài trong khối ${g}; ${stats.mapped} bài có liên kết YCCĐ đề xuất/đã xác nhận; ${stats.unmapped} bài chưa phân loại. Các liên kết đề xuất cần giáo viên rà soát trước khi dùng chính thức.`;window.mathRender?.(tree);
}
function renderBankTreeTopicUnit349(tree,sub,g){
 const yrows=db.yccds.filter(y=>(y.subjectId===sid349()||(!y.subjectId&&y.subject===sub))&&(!g||Number(y.grade)===g)&&!y.systemSeedRetired);
 const groups=new Map();yrows.filter(y=>!y.parentYccdId).forEach((y,i)=>{const strand=String(y.strand||'').trim(),topic=topicForYccd349(y,yrows),key=`${strand}\u0000${topic}`;if(!groups.has(key))groups.set(key,{strand,topic,rows:[],first:i});groups.get(key).rows.push(y);});
 const topics=[...groups.values()].sort((a,b)=>Number(a.rows[0]?.topicNo||9999)-Number(b.rows[0]?.topicNo||9999)||a.first-b.first);
 tree.innerHTML=topics.map((group,ti)=>{
  const rows=group.rows.sort((a,b)=>Number(a.unitNo||a.unitOrder||a.uiOrder||a.customOrder||9999)-Number(b.unitNo||b.unitOrder||b.uiOrder||b.customOrder||9999));
  const topicNo=Number(rows.find(y=>Number(y.topicNo)>0)?.topicNo||ti+1);
  const cleanTopic=cleanTopicDisplay349(group.topic);const topicLabel=/^chủ đề chung$/i.test(cleanTopic)?'Chủ đề chung':`Chủ đề ${topicNo}: ${cleanTopic}`;
  const strandSuffix=group.strand?` <span class="small muted">(${esc349(/^mạch kiến thức chung$/i.test(group.strand)?'Mạch kiến thức chung':group.strand)})</span>`:'';
  return `<details open class="tree-chapter bank349-topic"><summary><b>${esc349(topicLabel)}</b>${strandSuffix}<span class="badge">${rows.length} đơn vị</span><span class="tree-actions"><button onclick="MEP32_addBankQuestionAtContext({subject:'${escapeAttr349(sub)}',grade:${Number(rows[0]?.grade)||g},topic:'${escapeAttr349(cleanTopic)}',topicNo:${topicNo},contextType:'topic'})">+ Thêm câu</button><button onclick="MEP349_viewBankTopic(${topicNo},${Number(rows[0]?.grade)||g},'${escapeAttr349(rows[0]?.book||'')}')">Xem/sửa câu</button></span></summary>${rows.map((y,ui)=>{
   const no=Number(y.unitNo||y.unitOrder||ui+1),label=String(y.unit||y.knowledgeContent||'(Chưa đặt tên đơn vị kiến thức)');
   const count=db.bank.filter(q=>q.yccdId===y.id&&(!q.subject||q.subject===sub)).length;
   return `<div class="treeitem"><span class="grow">${esc349(/^đơn vị\s+kiến\s+thức/i.test(label)?label:`Đơn vị kiến thức ${no}: ${label}`)}</span><span class="badge">${count} câu</span><span class="tree-actions"><button onclick="MEP349_importBankTopicUnit('${escapeAttr349(y.id)}','${topicNo}',${no},${Number(y.grade)||g})">+ Nhập</button><button onclick="MEP32_addBankQuestionAtContext({subject:'${escapeAttr349(sub)}',grade:${Number(y.grade)||g},topic:'${escapeAttr349(topicLabel)}',topicNo:${topicNo},unit:'${escapeAttr349(label)}',unitNo:${no},yccdId:'${escapeAttr349(y.id)}',contextType:'unit'})">+ Thêm câu</button><button onclick="MEP349_viewBankYccd('${escapeAttr349(y.id)}')">Xem câu</button></span></div>`;
  }).join('')||'<div class="small muted">Chưa có đơn vị kiến thức.</div>'}</details>`;
 }).join('')||'<p class="muted">Môn/khối này chưa có chủ đề và đơn vị kiến thức trong YCCĐ.</p>';
}
function renderBankTree349(){
 ensureYccdSerialNumbers349();
 const tree=$349('bankTree');if(!tree)return;
 const sub=subject349().name,g=val('bankGrade')==='all'?0:Number(val('bankGrade')||6);
 if(sid349()==='cn'&&g===9&&val('bankTreeMode')!=='topicUnit'){const h=$349('bankTreeHeading');if(h)h.textContent='Cây sách/mô đun Công nghệ 9: Học kỳ → Sách → Chương/Bài';renderCN9BankTree349(tree,sub,lessons,g);window.mathRender?.(tree);tree.querySelectorAll('details').forEach(d=>d.classList.add('folder-node'));return;}
 if(val('bankTreeMode')==='topicUnit'){const h=$349('bankTreeHeading');if(h)h.textContent='Cây YCCĐ: Chủ đề → Đơn vị kiến thức';renderBankTreeTopicUnit349(tree,sub,g);window.mathRender?.(tree);tree.querySelectorAll('details').forEach(d=>d.classList.add('folder-node'));return;}const heading=$349('bankTreeHeading');if(heading)heading.textContent='Cây chương trình: Chương → Bài học';
 const lessons=db.lessons.filter(l=>(!g||Number(l.grade)===g)&&(!l.subject||l.subject===sub)&&!l.systemSeedRetired&&!(sub==='Tiếng Anh'&&/^review\b/i.test(`${l.lesson||''} ${l.chapter||''}`)));
 const flat=(['van','english','gdcd','tin'].includes(sid349()))||!lessons.some(l=>l.hasFormalChapter!==false&&String(l.chapter||'').trim()&&!isTermHeading349(l.chapter)&&!/^chương trình học kỳ/i.test(String(l.chapter||'')));
 const lessonButtons=(l,ch='')=>{
  const count=db.bank.filter(q=>(q.lessonId===l.id||(!q.lessonId&&q.lesson===l.lesson))&&(!q.subject||q.subject===sub)).length;
  return `<span class="grow">${esc349(l.lesson)}</span><span class="badge">${count} câu</span><span class="tree-actions"><button onclick="MEP32_importBank('${escapeAttr349(ch)}','${escapeAttr349(l.id)}',${Number(l.grade)||g})">+ Nhập</button><button onclick="MEP32_editBankForLesson('${escapeAttr349(l.id)}')">Sửa câu</button><button class="danger" onclick="MEP32_deleteBankForLesson('${escapeAttr349(l.id)}')">Xóa câu</button></span>`;
 };
 if(flat){
  const byTerm=[1,2].map(term=>({term,rows:lessons.filter(l=>Number(l.term||l.volume||1)===term)})).filter(x=>x.rows.length);
  tree.innerHTML=byTerm.map(({term,rows})=>`<details open class="tree-chapter bank349-flat"><summary><b>Chương trình học kỳ ${term===1?'I':'II'}</b><span class="badge">${rows.length} bài</span></summary>${rows.map(l=>`<div class="treeitem"><span class="grow">${esc349(l.lesson)}</span><span class="badge">${db.bank.filter(q=>(q.lessonId===l.id||(!q.lessonId&&q.lesson===l.lesson))&&(!q.subject||q.subject===sub)).length} câu</span><span class="tree-actions"><button onclick="MEP32_importBank('','${escapeAttr349(l.id)}',${Number(l.grade)||g})">+ Nhập</button><button onclick="MEP32_editBankForLesson('${escapeAttr349(l.id)}')">Sửa câu</button><button class="danger" onclick="MEP32_deleteBankForLesson('${escapeAttr349(l.id)}')">Xóa câu</button></span></div>`).join('')}</details>`).join('')||'<p class="muted">Chưa có bài học trong môn/khối này.</p>';
 }else{
  const direct=lessons.filter(l=>isTermHeading349(l.chapter));
  const grouped=new Map();
  lessons.filter(l=>!isTermHeading349(l.chapter)).forEach(l=>{const ch=romanChapter349(sub==='Tin học'?String(l.chapter||'Chưa xếp chương').replace(/\s*\(tiếp theo\)\s*$/i,''):(l.chapter||'Chưa xếp chương'));if(!grouped.has(ch))grouped.set(ch,[]);grouped.get(ch).push(l);});
  const chRecords=(db.programChapters||[]).filter(c=>(!g||Number(c.grade)===g)&&(!c.subject||c.subject===sub)&&c.chapter&&!isTermHeading349(c.chapter));
  chRecords.forEach(c=>{const ch=romanChapter349(c.chapter);if(!grouped.has(ch))grouped.set(ch,[]);});
  const groupsHtml=[...grouped.entries()].sort((a,b)=>a[0].localeCompare(b[0],'vi',{numeric:true})).map(([ch,ls])=>{
   const n=db.bank.filter(q=>q.chapter===ch&&(!q.subject||q.subject===sub)).length;
   return `<details open class="tree-chapter"><summary><b>${esc349(ch)}</b><span class="badge">${ls.length} bài · ${n} câu</span><span class="tree-actions"><button ${!g?'disabled title="Chọn khối trước khi nhập tại Chương"':''} onclick="event.preventDefault();MEP32_importBank('${escapeAttr349(ch)}','',${g})">+ Nhập</button><button onclick="event.preventDefault();MEP32_addBankQuestionAtContext({subject:'${escapeAttr349(sub)}',grade:${g},chapter:'${escapeAttr349(ch)}',contextType:'chapter'})">+ Thêm câu</button><button onclick="event.preventDefault();MEP32_editBankForChapter('${escapeAttr349(ch)}',${g})">Xem / sửa</button><button class="danger" onclick="event.preventDefault();MEP32_deleteBankForChapter('${escapeAttr349(ch)}',${g})">Xóa câu</button></span></summary>${ls.map(l=>`<div class="treeitem">${lessonButtons(l,ch)}</div>`).join('')||'<div class="muted small">Chưa có bài học trong chương này.</div>'}</details>`;
  }).join('');
  const directHtml=direct.map(l=>`<div class="treeitem bank349-direct">${lessonButtons(l,'')}</div>`).join('');
  tree.innerHTML=groupsHtml+directHtml||'<p class="muted">Chưa có chương trình trong khối đã chọn.</p>';
 }
 window.mathRender?.(tree);tree.querySelectorAll('details').forEach(d=>d.classList.add('folder-node'));
}
function deleteYccd349(ids){const set=new Set(ids);db.yccds=db.yccds.filter(y=>!set.has(y.id));db.matrices.forEach(m=>{m.rows=(m.rows||[]).filter(r=>!set.has(r.yccdId));m.selectedYccd=(m.selectedYccd||[]).filter(id=>!set.has(id));m.selectedYccdItems=(m.selectedYccdItems||[]).filter(k=>!set.has(k.split('::')[0]));});}
function descendantYccdIds349(rootId){const rows=currentYccd349(),ids=new Set([rootId]);let changed=true;while(changed){changed=false;rows.forEach(y=>{if(y.parentYccdId&&ids.has(y.parentYccdId)&&!ids.has(y.id)){ids.add(y.id);changed=true;}});}return [...ids];}
function deleteLesson349(id){const l=db.lessons.find(x=>x.id===id);if(!l)return;if(!confirm(`Xóa bài “${l.lesson}”? Những YCCĐ liên kết với bài này sẽ được giữ lại và chuyển trạng thái cần rà soát.`))return;db.lessons=db.lessons.filter(x=>x.id!==id);db.yccds.forEach(y=>{const ids=[...(y.lessonLinks||[]),y.lessonLink].filter(Boolean).filter(x=>x!==id);y.lessonLinks=[...new Set(ids)];if(y.lessonLink===id)y.lessonLink=ids[0]||'';if(!(y.lessonLinks||[]).length&&y.mappingStatus!=='teacher-approved'){y.mappingStatus='unmapped-needs-teacher-review';y.reviewStatus='Bài học được liên kết đã bị xóa; cần giáo viên rà soát.';}});saveDB();renderCurriculum349();MEP32.renderMxTreeEnhanced();}
function selectedNode349(el){const t=el.closest('[data-y-node]');if(!t)return null;const kind=t.dataset.yNode;return {kind,strand:t.dataset.yStrand||'',topic:t.dataset.yTopic||'',id:t.dataset.yId||'',compId:t.dataset.compId||'',compIndex:t.dataset.compIndex==null?null:Number(t.dataset.compIndex),reqIndex:t.dataset.reqIndex==null?null:Number(t.dataset.reqIndex)};}
function showRowContext349(ev){if(!ev.target.closest('#yccdTree'))return;const node=selectedNode349(ev.target);ev.preventDefault();document.querySelector('.yccd349-context')?.remove();document.querySelectorAll('.yccd349-selected').forEach(x=>x.classList.remove('yccd349-selected'));selected349=node;const target=ev.target.closest('[data-y-node]');target?.classList.add('yccd349-selected');const box=document.createElement('div');box.className='yccd349-context';box.style.left=`${Math.min(ev.clientX,window.innerWidth-220)}px`;box.style.top=`${Math.min(ev.clientY,window.innerHeight-130)}px`;box.innerHTML=node?((node.kind==='unit'?'<button onclick="MEP345.openYccdMap(\''+node.id+'\')">Gắn / sửa liên kết bài học</button>':'')+'<button onclick="MEP349_editSelected()">Sửa dòng</button><button onclick="MEP349_addSelected()">+ Thêm dòng con/cùng cấp</button><button class="danger" onclick="MEP349_deleteSelected()">Xóa dòng…</button>'):'<button onclick="MEP349_addRoot()">+ Thêm thư mục gốc</button>';document.body.appendChild(box);setTimeout(()=>document.addEventListener('click',()=>box.remove(),{once:true}),0);} 
function editSelected349(){if(!selected349)return;const n=selected349;let y=n.id?db.yccds.find(x=>x.id===n.id):null;let current=n.kind==='strand'?n.strand:n.kind==='topic'?n.topic:n.kind==='unit'?(y?.unit||''):n.kind==='component'?(y?.unitComponentHierarchy?.find(x=>x.id===n.compId)?.text??y?.unitComponents?.[n.compIndex]??''):n.kind==='requirement'?(y?.requirements?.[n.reqIndex]||''):'';const isReq=n.kind==='requirement';openModal(isReq?'Sửa yêu cầu cần đạt':'Sửa dòng trong cây YCCĐ',`<div class="field"><label>${isReq?'Nội dung YCCĐ':'Tên dòng'}</label>${isReq?`<textarea id="y349EditName" rows="5">${esc349(current)}</textarea>`:`<input id="y349EditName" value="${escapeAttr349(current)}">`}</div><div class="field" id="y349EditReqWrap"><label>YCCĐ (mỗi ý một dòng; để trống nếu không chỉnh)</label><textarea id="y349EditReq" rows="4">${esc349((y?.requirements||[]).join('\n'))}</textarea></div><div class="toolbar"><button class="primary" onclick="MEP349_commitEdit()">Lưu thay đổi</button><button onclick="closeModal()">Hủy</button></div>`);if(n.kind!=='unit')$349('y349EditReqWrap').style.display='none';}
function commitEdit349(){const n=selected349;if(!n)return;const name=String(val('y349EditName')||'').trim();if(!name)return toast('Tên dòng không được để trống.');const grade=Number(val('yGrade')||6),sub=subject349().name;const rows=currentYccd349();
 if(n.kind==='strand'){rows.filter(y=>y.strand===n.strand).forEach(y=>y.strand=name);(db.yccdStrands||[]).filter(x=>x.grade===grade&&x.subject===sub&&x.name===n.strand).forEach(x=>x.name=name);(db.yccdTopics||[]).filter(x=>x.grade===grade&&x.subject===sub&&x.strand===n.strand).forEach(x=>x.strand=name);}
 else if(n.kind==='topic'){rows.filter(y=>(y.strand||'')===(n.strand||'')&&y.topic===n.topic).forEach(y=>y.topic=name);(db.yccdTopics||[]).filter(x=>x.grade===grade&&x.subject===sub&&(x.strand||'')===(n.strand||'')&&x.name===n.topic).forEach(x=>x.name=name);}
 else if(n.kind==='unit'){const y=db.yccds.find(x=>x.id===n.id);if(y){y.unit=name;const raw=String(val('y349EditReq')||'').split(/\r?\n/).map(x=>x.replace(/^\s*(?:[-–—•])\s*/, '').trim()).filter(Boolean);if($349('y349EditReq')?.value.trim()){y.requirements=raw;y.requirementCount=raw.length;y.exactText=raw.map(x=>'- '+x).join('\n');}}}
 else if(n.kind==='component'){const y=db.yccds.find(x=>x.id===n.id);if(y){if(Array.isArray(y.unitComponentHierarchy)){const z=y.unitComponentHierarchy.find(x=>x.id===n.compId);if(z)z.text=name;}else if(n.compIndex!=null&&y.unitComponents?.[n.compIndex]!==undefined)y.unitComponents[n.compIndex]=name;}}
 else if(n.kind==='requirement'){const y=db.yccds.find(x=>x.id===n.id);if(y&&n.reqIndex!=null&&y.requirements?.[n.reqIndex]!==undefined){y.requirements[n.reqIndex]=name;y.requirementCount=y.requirements.length;y.exactText=y.requirements.map(x=>'- '+x).join('\n');}}
 saveDB();closeModal();renderYccd349();MEP32.renderMxTreeEnhanced();if(typeof drawMatrix==='function')drawMatrix();if(typeof renderSpec==='function')renderSpec();}

function addModal349(){const n=selected349;let opts=[];if(!n)opts=sid349()==='khtn'||sid349()==='lsdl'?['strand','topic']:['topic'];else if(n.kind==='strand')opts=['strand','topic'];else if(n.kind==='topic')opts=['topic','unit'];else if(n.kind==='unit')opts=['unit','component','requirement'];else if(n.kind==='requirement')opts=['requirement'];else opts=['component'];const labels={strand:'Mạch kiến thức',topic:'Chủ đề',unit:'Nội dung / đơn vị kiến thức',component:'Nội dung thành phần',requirement:'Yêu cầu cần đạt'};const def=opts.includes('unit')?'unit':opts[0];openModal('Thêm dòng vào cây YCCĐ',`<div class="field"><label>Vị trí tạo</label><select id="y349AddPlacement"><option value="sibling">Tạo mục ngang cấp</option><option value="child" ${n?.kind==='topic'||n?.kind==='unit'?'selected':''}>Tạo thư mục / nội dung con</option></select></div><div class="field"><label>Chọn cấp độ dòng mới</label><select id="y349AddKind">${opts.map(x=>`<option value="${x}" ${x===def?'selected':''}>${labels[x]}</option>`).join('')}</select></div><div class="field" id="y349AddNameWrap"><label>Tên nội dung</label><input id="y349AddName" placeholder="Nhập tên dòng mới"></div><div class="field" id="y349ReqWrap"><label>YCCĐ (mỗi ý một dòng)</label><textarea id="y349AddReq" rows="4"></textarea></div><div class="toolbar"><button class="primary" onclick="MEP349_commitAdd()">Thêm nội dung</button><button onclick="closeModal()">Hủy</button></div>`);const sync=()=>{const k=$349('y349AddKind').value;$349('y349ReqWrap').style.display=['unit','requirement'].includes(k)?'':'none';$349('y349AddNameWrap').style.display=k==='requirement'?'none':'';};$349('y349AddKind').addEventListener('change',sync);sync();}
function commitAdd349(){const kind=$349('y349AddKind')?.value,name=String(val('y349AddName')||'').trim(),reqInput=String(val('y349AddReq')||'').trim();if(!kind||(kind!=='requirement'&&!name)||(kind==='requirement'&&!reqInput))return toast('Nhập đầy đủ nội dung trước khi thêm.');const n=selected349,g=Number(val('yGrade')||6),sub=subject349().name,sid=sid349(),rows=currentYccd349(),placement=val('y349AddPlacement')||'sibling';
 const siblingOrder=(list,field='uiOrder')=>{const sorted=list.slice().sort((a,b)=>Number(a[field]??a.customOrder??a.topicOrder??a.unitOrder??9999)-Number(b[field]??b.customOrder??b.topicOrder??b.unitOrder??9999));const idx=sorted.findIndex(x=>x.id===n?.id||(x.name===n?.topic&&n?.kind==='topic')||(x.name===n?.strand&&n?.kind==='strand'));sorted.forEach((x,i)=>{x[field]=i*10+(idx>=0&&i>idx?10:0);});return (idx<0?sorted.length*10:(idx+1)*10-5);};
 if(kind==='strand'){db.yccdStrands||=[];const list=db.yccdStrands.filter(x=>Number(x.grade)===g&&x.subject===sub);const order=siblingOrder(list,'uiOrder');db.yccdStrands.push({id:uid349(),grade:g,subject:sub,name,custom:true,uiOrder:order,order:Date.now()});}
 else if(kind==='topic'){const strand=n?.kind==='strand'?n.strand:(n?.strand||'');db.yccdTopics||=[];const list=db.yccdTopics.filter(x=>Number(x.grade)===g&&x.subject===sub&&(x.strand||'')===strand);const order=siblingOrder(list,'uiOrder');db.yccdTopics.push({id:uid349(),grade:g,subject:sub,strand,name,chapterLinks:[],custom:true,uiOrder:order,order:Date.now()});rows.filter(y=>(y.strand||'')===strand&&(Number(y.topicOrder||0)>0)).forEach(y=>{if(y.topic===n?.topic)y.topicOrder=Number(y.topicOrder)+0.1;});}
 else if(kind==='unit'){const strand=n?.strand||'',topic=n?.kind==='topic'?n.topic:(n?.topic||'Chủ đề 1');const siblings=rows.filter(y=>(y.strand||'')===strand&&(y.topic||'')===topic&&!y.parentYccdId);const order=siblingOrder(siblings,'uiOrder');const req=String(val('y349AddReq')||'').split(/\r?\n/).map(x=>x.replace(/^\s*(?:[-–—•])\s*/, '').trim()).filter(Boolean);const parentYccdId=n?.kind==='unit'&&placement==='child'?n.id:'';const rec={id:uid349(),subjectId:sid,subject:sub,grade,strand,topic,unit:name,parentYccdId,requirements:req,exactText:req.map(x=>'- '+x).join('\n'),unitComponents:[],lessonLinks:[],lessonLink:'',chapterLink:'',mappingStatus:'unmapped-needs-teacher-review',mappingType:'teacher-created',mappingReviewRequired:true,source:'Giáo viên tự bổ sung',sourceStatus:'teacher-created',reviewStatus:'Nội dung mới do giáo viên tạo; chưa có liên kết chính thức.',custom:true,uiOrder:order};db.yccds.push(rec);}
 else if(kind==='requirement'){const y=db.yccds.find(x=>x.id===n?.id);if(!y)return toast('Không tìm thấy nội dung cha của YCCĐ.');const list=String(val('y349AddReq')||'').split(/\r?\n/).map(x=>x.replace(/^\s*(?:[-–—•])\s*/, '').trim()).filter(Boolean);const value=String(val('y349AddName')||'').trim();const add=list.length?list:[value];y.requirements=[...(y.requirements||[]),...add];y.requirementCount=y.requirements.length;y.exactText=y.requirements.map(x=>'- '+x).join('\n');}
 else if(kind==='component'){const y=db.yccds.find(x=>x.id===n?.id);if(!y)return toast('Không tìm thấy nội dung cha.');y.unitComponentHierarchy||=(y.unitComponents||[]).map((text,i)=>({id:uid349(),parentId:'',text,order:i}));const parentId=n?.kind==='component'?n.compId:'';const siblings=y.unitComponentHierarchy.filter(x=>(x.parentId||'')===parentId).sort((a,b)=>(a.order||0)-(b.order||0));let insert=siblings.length;if(n?.kind==='component'){const ix=siblings.findIndex(x=>x.id===n.compId);if(ix>=0)insert=ix+1;}siblings.forEach((x,i)=>{x.order=i*10+(i>=insert?10:0);});y.unitComponentHierarchy.push({id:uid349(),parentId,text:name,order:insert*10-5});y.unitComponents=y.unitComponentHierarchy.filter(x=>!x.parentId).sort((a,b)=>a.order-b.order).map(x=>x.text);}
 saveDB();closeModal();renderYccd349();MEP32.renderMxTreeEnhanced();if(typeof drawMatrix==='function')drawMatrix();if(typeof renderSpec==='function')renderSpec();
}
function deleteSelected349(){if(!selected349)return;const n=selected349;let kind=n.kind;let id=n.id;let g=Number(val('yGrade')||6),sub=subject349().name;
 if(kind==='requirement'){const row=db.yccds.find(y=>y.id===id);if(!row||n.reqIndex==null)return;if(!confirm('Xóa riêng yêu cầu cần đạt này?'))return;row.requirements.splice(n.reqIndex,1);row.requirementCount=row.requirements.length;row.exactText=row.requirements.map(x=>'- '+x).join('\n');saveDB();renderYccd349();MEP32.renderMxTreeEnhanced();if(typeof drawMatrix==='function')drawMatrix();if(typeof renderSpec==='function')renderSpec();return;}
 const only=confirm('Chọn OK để xóa cả nhánh (kèm các mục con). Chọn Hủy để chỉ xóa dòng đang chọn và giữ/nâng các mục con.');
 if(kind==='strand'){
  const rows=currentYccd349().filter(y=>y.strand===n.strand);if(only)deleteYccd349(rows.map(y=>y.id));else rows.forEach(y=>y.strand='');db.yccdStrands=(db.yccdStrands||[]).filter(x=>!(x.grade===g&&x.subject===sub&&x.name===n.strand));if(only)db.yccdTopics=(db.yccdTopics||[]).filter(x=>!(x.grade===g&&x.subject===sub&&x.strand===n.strand));
 }else if(kind==='topic'){
  const rows=currentYccd349().filter(y=>(y.strand||'')===(n.strand||'')&&(y.topic||'')===n.topic);if(only)deleteYccd349(rows.map(y=>y.id));else rows.forEach(y=>y.topic='');db.yccdTopics=(db.yccdTopics||[]).filter(x=>!(x.grade===g&&x.subject===sub&&(x.strand||'')===(n.strand||'')&&x.name===n.topic));
 }else if(kind==='unit'){
  const row=db.yccds.find(y=>y.id===id);if(!row)return;const ids=descendantYccdIds349(id);if(only)deleteYccd349(ids);else {const oldParent=row.parentYccdId||'';currentYccd349().filter(y=>y.parentYccdId===id).forEach(y=>{if(oldParent)y.parentYccdId=oldParent;else delete y.parentYccdId;});deleteYccd349([id]);}
 }else if(kind==='component'){
  const row=db.yccds.find(y=>y.id===id);if(!row)return;if(Array.isArray(row.unitComponentHierarchy)&&row.unitComponentHierarchy.length){const list=row.unitComponentHierarchy;const remove=new Set([n.compId]);let changed=true;while(changed){changed=false;list.forEach(x=>{if(remove.has(x.parentId)&&!remove.has(x.id)){remove.add(x.id);changed=true;}});}row.unitComponentHierarchy=list.filter(x=>!remove.has(x.id));row.unitComponents=row.unitComponentHierarchy.filter(x=>!x.parentId).map(x=>x.text);}else if(n.compIndex!=null&&row.unitComponents?.[n.compIndex]!==undefined){row.unitComponents.splice(n.compIndex,1);}
 }
 saveDB();renderYccd349();MEP32.renderMxTreeEnhanced();if(typeof drawMatrix==='function')drawMatrix();if(typeof renderSpec==='function')renderSpec();
}
function showTocContext349(ev){
 if(!ev.target.closest('#curriculumTree'))return;const target=ev.target.closest('#curriculumTree .toc349-lesson, #curriculumTree details.tree-chapter > summary, #curriculumTree details.toc349-top > summary');
 ev.preventDefault();document.querySelector('.yccd349-context')?.remove();document.querySelectorAll('.yccd349-selected').forEach(x=>x.classList.remove('yccd349-selected'));if(target)target.classList.add('yccd349-selected');
 const lesson=target?.closest('.toc349-lesson'),summary=target?.matches('summary')?target:target?.closest('details.toc349-top')?.querySelector('summary'),details=target?.closest('details.tree-chapter');
 const id=lesson?.dataset.lessonId||summary?.dataset.lessonId||'',chapter=lesson?.dataset.chapter||summary?.dataset.chapter||details?.querySelector('summary b')?.textContent||'';
 window.__MEP349_TOC_CONTEXT__=target?{kind:id?'lesson':'chapter',id,chapter}:{kind:'root',id:'',chapter:''};
 const box=document.createElement('div');box.className='yccd349-context';box.style.left=`${Math.min(ev.clientX,window.innerWidth-210)}px`;box.style.top=`${Math.min(ev.clientY,window.innerHeight-120)}px`;
 box.innerHTML=target?(id?'<button onclick="MEP345.openLessonMap(\''+id+'\')">Gắn / sửa liên kết YCCĐ</button>':'')+'<button onclick="MEP349_tocEdit()">Sửa dòng</button><button onclick="MEP349_tocAdd()">+ Thêm bài/mục</button><button class="danger" onclick="MEP349_tocDelete()">Xóa dòng…</button>':'<button onclick="MEP349_tocAdd()">+ Thêm chương / thư mục gốc</button>';document.body.appendChild(box);setTimeout(()=>document.addEventListener('click',()=>box.remove(),{once:true}),0);
}
function tocContext349(){return window.__MEP349_TOC_CONTEXT__||null;}
function tocEdit349(){const n=tocContext349();if(!n)return;if(n.kind==='lesson')window.MEP32_editLesson?.(n.id);else window.MEP32_editChapter?.(n.chapter);}
function tocAdd349(){const n=tocContext349();if(!n)return;if(n.kind==='root'){openModal('Chọn mục cần tạo trong mục lục',`<div class="field"><label>Loại thư mục</label><select id="toc349RootKind"><option value="chapter">Tạo chương / chủ đề cấp cao</option><option value="lesson">Tạo bài học trong chương</option></select></div><div class="field" id="toc349RootChapterWrap"><label>Chọn chương cha</label><select id="toc349RootChapter">${[...new Set(activeLessons349().map(x=>x.chapter).filter(Boolean))].map(x=>`<option>${esc349(x)}</option>`).join('')}</select></div><div class="toolbar"><button class="primary" onclick="MEP349_tocAddConfirm()">Tiếp tục</button><button onclick="closeModal()">Hủy</button></div>`);$349('toc349RootKind').addEventListener('change',()=>{$349('toc349RootChapterWrap').classList.toggle('hidden',$349('toc349RootKind').value==='chapter');});$349('toc349RootKind').dispatchEvent(new Event('change'));return;}const current=n.kind==='lesson'?(db.lessons.find(x=>x.id===n.id)?.chapter||n.chapter):n.chapter;const chapters=[...new Set(activeLessons349().map(x=>x.chapter).filter(Boolean))];openModal('Chọn vị trí thêm trong mục lục',`<div class="field"><label>Chọn chương/thư mục cha</label><select id="toc349Parent">${chapters.map(x=>`<option value="${escapeAttr349(x)}" ${x===current?'selected':''}>${esc349(x)}</option>`).join('')}<option value="__new__">+ Tạo chương / chủ đề mới</option></select></div><div class="field"><label>Cách thêm</label><select id="toc349Placement"><option value="child">Tạo bài học trong thư mục đã chọn</option><option value="sibling">Tạo bài học cùng cấp trong thư mục cha</option></select></div><div class="toolbar"><button class="primary" onclick="MEP349_tocAddConfirm()">Tiếp tục nhập nội dung</button><button onclick="closeModal()">Hủy</button></div>`);}
function tocAddConfirm349(){const n=tocContext349();if(!n)return;const rootKind=$349('toc349RootKind')?.value;const parent=$349('toc349RootChapter')?.value||$349('toc349Parent')?.value||'';if(rootKind==='chapter'||parent==='__new__'){closeModal();window.MEP32_addChapter?.();return;}if(!parent)return toast('Chọn thư mục cha trước khi thêm bài.');closeModal();window.MEP32_addLesson?.(parent);}
function tocDelete349(){const n=tocContext349();if(!n)return;if(n.kind==='lesson'){deleteLesson349(n.id);return;}const rows=db.lessons.filter(l=>(l.subject||subject349().name)===subject349().name&&Number(l.grade)===Number(val('curGrade')||6)&&String(l.chapter||'')===n.chapter);if(!rows.length)return toast('Chương này không có bài học để xóa.');if(!confirm(`Xóa chương “${n.chapter}” cùng ${rows.length} bài học? Những YCCĐ liên kết sẽ được giữ và chuyển sang trạng thái cần rà soát.`))return;const ids=new Set(rows.map(l=>l.id));db.lessons=db.lessons.filter(l=>!ids.has(l.id));db.yccds.forEach(y=>{y.lessonLinks=(y.lessonLinks||[]).filter(id=>!ids.has(id));if(ids.has(y.lessonLink))y.lessonLink=y.lessonLinks[0]||'';});saveDB();renderCurriculum349();renderYccd349();}
async function aiLinkSuggestions349(){
 const g=Number(val('curGrade')||val('yGrade')||6),sub=subject349().name,directive=String(document.getElementById('mep349LinkPrompt')?.value||window.__MEP349_LINK_DIRECTIVE||'').trim();
 window.__MEP349_LINK_DIRECTIVE=directive;
 const lessons=db.lessons.filter(l=>Number(l.grade)===g&&(!l.subject||l.subject===sub)&&!l.systemSeedRetired);
 const yccds=db.yccds.filter(y=>Number(y.grade)===g&&(!y.subject||y.subject===sub)&&!y.systemSeedRetired);
 if(!lessons.length||!yccds.length)return toast('Không đủ dữ liệu chương trình/YCCĐ cho môn và khối đang chọn.');
 if(typeof window.callAI!=='function')return toast('Chức năng AI chưa sẵn sàng.');
 const button=document.getElementById('mep349AiLinkButton');if(button){button.disabled=true;button.textContent='AI đang phân tích…';}
 try{
  const compactLessons=lessons.map(l=>({id:l.id,chapter:l.chapter||'',lesson:l.lesson||'',lessonNo:l.lessonNo||l.sequence||null,notes:l.notes||''}));
  const compactYccds=yccds.map(y=>({id:y.id,strand:y.strand||'Mạch kiến thức chung',topic:y.topic||'Chủ đề chung',unit:y.unit||y.knowledgeContent||'',components:y.unitComponents||[],requirements:(y.requirements||[]).slice(0,12)}));
  const batchSize=18, proposals=[];
  for(let offset=0;offset<compactLessons.length;offset+=batchSize){
   const batch=compactLessons.slice(offset,offset+batchSize);
   const prompt=`Hãy đối sánh chính xác bài học mục lục với nhóm yêu cầu cần đạt của môn ${sub}, khối ${g}, theo Chương trình GDPT 2018. Chỉ sử dụng dữ liệu JSON được cung cấp. Đối sánh theo bản chất kiến thức/kỹ năng và mục tiêu bài học, không chỉ trùng từ khóa. Một bài có thể liên hệ nhiều nhóm YCCĐ; một nhóm YCCĐ có thể liên hệ nhiều bài khi có căn cứ. Không ép mọi bài phải có liên kết. Nếu không đủ căn cứ thì bỏ qua.
YÊU CẦU BỔ SUNG CỦA GIÁO VIÊN (nếu có): ${directive||'Không có yêu cầu bổ sung.'}
Trả lời DUY NHẤT JSON array, không Markdown, schema: [{"lessonId":"id bài trong danh sách","yccdIds":["id YCCĐ"],"confidence":0.0,"rationale":"lý do ngắn gọn, dựa vào dữ liệu"}]. Confidence trong khoảng 0..1. Không tự tạo id.
BÀI HỌC:
${JSON.stringify(batch)}
NHÓM YCCĐ:
${JSON.stringify(compactYccds)}`;
   const raw=await window.callAI(prompt,{webSearch:false});const match=String(raw||'').match(/\[[\s\S]*\]/);if(!match)throw new Error('AI không trả về JSON danh sách liên kết có thể đọc được.');
   const parsed=JSON.parse(match[0]);if(!Array.isArray(parsed))throw new Error('Cấu trúc kết quả AI không phải danh sách.');
   proposals.push(...parsed);
  }
  const ySet=new Set(yccds.map(y=>y.id)),lSet=new Set(lessons.map(l=>l.id));let saved=0;
  proposals.forEach(item=>{if(!lSet.has(item.lessonId)||!Array.isArray(item.yccdIds))return;const l=lessons.find(x=>x.id===item.lessonId);const score=Math.max(0,Math.min(1,Number(item.confidence)||0));const candidates=item.yccdIds.filter(id=>ySet.has(id)).slice(0,8).map(id=>({yccdId:id,score,reason:String(item.rationale||'AI đề xuất; giáo viên cần kiểm tra'),source:'AI-v3.8.0',status:'candidate-needs-review'}));if(!candidates.length)return;l.yccdCandidates=candidates;l.yccdCandidatesVersion='ai-v3.8.0';saved+=candidates.length;});
  if(typeof saveDB==='function')saveDB();if(button){button.disabled=false;button.textContent='Phân tích lại bằng AI';}
  toast(`AI đã đưa ra ${saved} liên kết đề xuất cho ${lessons.length} bài. Chưa có liên kết nào được tự động phê duyệt.`);openLinkReview349();
 }catch(error){if(button){button.disabled=false;button.textContent='Phân tích lại bằng AI';}console.error('AI linkage failed',error);toast('Không tạo được gợi ý liên kết AI: '+(error?.message||error));}
}
function openLinkReview349(){
 const g=Number(val('curGrade')||val('yGrade')||6),sub=subject349().name;const stats=window.MEP345?.syncCoverageData?.(false);
 const lessons=db.lessons.filter(l=>Number(l.grade)===g&&(!l.subject||l.subject===sub)&&!l.systemSeedRetired);
 const yccds=db.yccds.filter(y=>Number(y.grade)===g&&(!y.subject||y.subject===sub)&&!y.systemSeedRetired);
 const lessonRows=lessons.filter(l=>(l.yccdCandidates||[]).length).map(l=>`<tr><td>${esc349(l.chapter||'')}</td><td>${esc349(l.lesson||'')}</td><td>${(l.yccdCandidates||[]).map(c=>{const y=yccds.find(x=>x.id===c.yccdId);return y?`<label class="checkrow" style="display:flex;gap:7px;align-items:flex-start"><input type="checkbox" data-candidate-lesson="${escapeAttr349(l.id)}" data-candidate-yccd="${escapeAttr349(y.id)}" ${c.selectedForApproval?'checked':''}><span>${esc349(topicForYccd349(y,yccds))} · ${esc349(y.unit||'')} <span class="muted">(${Math.round(Number(c.score||0)*100)}% · ${esc349(c.reason||'')})</span><span class="badge badge-pending">Chờ duyệt</span><div class="row"><button type="button" onclick="MEP349_editCandidate('${escapeAttr349(l.id)}','${escapeAttr349(y.id)}')">Sửa gợi ý</button><button type="button" class="danger" onclick="MEP349_removeCandidate('${escapeAttr349(l.id)}','${escapeAttr349(y.id)}')">Xóa gợi ý</button></div></span></label>`:''}).join('')}</td><td><button onclick="MEP345.openLessonMap('${escapeAttr349(l.id)}')">Sửa / thêm liên kết</button></td></tr>`).join('');
 const yRows=yccds.filter(y=>!(y.lessonLinks||[]).length&&!y.lessonLink).slice(0,100).map(y=>`<tr><td>${esc349(y.strand||'Mạch kiến thức chung')}</td><td>${esc349(topicForYccd349(y,yccds))}</td><td>${esc349(y.unit||'')}</td><td><button onclick="MEP345.openYccdMap('${escapeAttr349(y.id)}')">Tìm bài cho YCCĐ</button></td></tr>`).join('');
 openModal('Rà soát liên kết hai chiều · '+sub+' '+g,`<div class="field"><label for="mep349LinkPrompt">Yêu cầu bổ sung cho AI khi phân tích liên kết</label><textarea id="mep349LinkPrompt" rows="3" placeholder="Ví dụ: ưu tiên mục tiêu kiến thức/kỹ năng của bài; chỉ gắn khi có căn cứ trong YCCĐ; không gắn theo từ khóa đơn thuần.">${esc349(window.__MEP349_LINK_DIRECTIVE||'')}</textarea></div><div class="toolbar"><button id="mep349AiLinkButton" class="primary" onclick="MEP349_aiLinkSuggestions()">Phân tích / gợi ý chỉnh sửa bằng AI</button><button type="button" onclick="MEP349_approveSelectedCandidates()">Tạo liên kết chính thức cho mục đã chọn</button><span class="small muted">Mọi kết quả AI ở trạng thái chờ duyệt; chỉ nút xác nhận của giáo viên mới tạo liên kết chính thức.</span></div><p><b>${lessons.length}</b> bài · <b>${yccds.length}</b> nhóm YCCĐ · ${stats?.teacherApprovedMappings||0} liên kết giáo viên đã duyệt.</p><p class="notice warn">AI chỉ đề xuất dựa trên chương trình, YCCĐ và chỉ dẫn bổ sung. Hãy kiểm tra từng liên kết trước khi duyệt. Không tự động duyệt tất cả.</p><h3>Bài học có ứng viên YCCĐ</h3><div class="tablewrap" style="max-height:34vh;overflow:auto"><table><thead><tr><th>Chương</th><th>Bài học</th><th>YCCĐ gợi ý</th><th></th></tr></thead><tbody>${lessonRows||'<tr><td colspan="4">Chưa có bài có ứng viên gợi ý cho khối này.</td></tr>'}</tbody></table></div><h3>Nhóm YCCĐ chưa gắn bài</h3><div class="tablewrap" style="max-height:28vh;overflow:auto"><table><thead><tr><th>Mạch</th><th>Chủ đề</th><th>Đơn vị kiến thức</th><th></th></tr></thead><tbody>${yRows||'<tr><td colspan="4">Không còn nhóm YCCĐ chưa gắn bài hoặc chưa có dữ liệu.</td></tr>'}</tbody></table></div>`);
}

function editCandidate349(lessonId,yccdId){
 const lesson=db.lessons.find(x=>x.id===lessonId),candidate=lesson?.yccdCandidates?.find(x=>x.yccdId===yccdId);if(!candidate)return;
 openModal('Chỉnh sửa gợi ý liên kết AI',`<div class="field"><label>Độ tin cậy (0–100%)</label><input id="mep349CandidateScore" type="number" min="0" max="100" value="${Math.round(Number(candidate.score||0)*100)}"></div><div class="field"><label>Căn cứ / giải thích của liên kết</label><textarea id="mep349CandidateReason" rows="4">${esc349(candidate.reason||'')}</textarea></div><div class="toolbar"><button class="primary" onclick="MEP349_saveCandidate('${escapeAttr349(lessonId)}','${escapeAttr349(yccdId)}')">Lưu gợi ý</button><button onclick="closeModal()">Hủy</button></div>`);
}
function saveCandidate349(lessonId,yccdId){const lesson=db.lessons.find(x=>x.id===lessonId),c=lesson?.yccdCandidates?.find(x=>x.yccdId===yccdId);if(!c)return;const score=Number(document.getElementById('mep349CandidateScore')?.value);c.score=Math.max(0,Math.min(1,(Number.isFinite(score)?score:0)/100));c.reason=String(document.getElementById('mep349CandidateReason')?.value||'').trim();c.status='candidate-needs-review';saveDB();closeModal();openLinkReview349();}
function removeCandidate349(lessonId,yccdId){const lesson=db.lessons.find(x=>x.id===lessonId);if(!lesson)return;if(!confirm('Xóa gợi ý AI này? Không ảnh hưởng liên kết đã được giáo viên xác nhận.'))return;lesson.yccdCandidates=(lesson.yccdCandidates||[]).filter(x=>x.yccdId!==yccdId);saveDB();openLinkReview349();}
function approveSelectedCandidates349(){
 const selected=[...document.querySelectorAll('[data-candidate-lesson]:checked')].map(el=>({lessonId:el.dataset.candidateLesson,yccdId:el.dataset.candidateYccd}));if(!selected.length)return toast('Chọn ít nhất một gợi ý đang chờ duyệt.');
 if(!confirm(`Xác nhận tạo ${selected.length} liên kết đã chọn? Các liên kết này sẽ được đánh dấu giáo viên xác nhận và dùng được trong cấu hình ma trận.`))return;
 db.lessonYccdMappings=db.lessonYccdMappings||[];const now=new Date().toISOString();let approved=0;
 selected.forEach(({lessonId,yccdId})=>{const l=db.lessons.find(x=>x.id===lessonId),y=db.yccds.find(x=>x.id===yccdId);if(!l||!y)return;let rel=db.lessonYccdMappings.find(x=>x.lessonId===lessonId&&x.yccdId===yccdId);if(!rel){rel={id:uid349(),subject:l.subject||y.subject,grade:Number(l.grade),lessonId,yccdId};db.lessonYccdMappings.push(rel);}const candidate=(l.yccdCandidates||[]).find(x=>x.yccdId===yccdId);Object.assign(rel,{status:'teacher-approved',relationType:'teacher-reviewed-ai-suggestion',reason:candidate?.reason||'Giáo viên xác nhận gợi ý AI.',source:'AI suggestion explicitly approved by teacher',updatedAt:now,approvedAt:now});l.yccdLinks=[...new Set([...(l.yccdLinks||[]),yccdId])];y.lessonLinks=[...new Set([...(y.lessonLinks||[]),lessonId])];y.lessonLink=y.lessonLinks[0]||'';if(candidate){candidate.status='teacher-approved';candidate.approved=true;candidate.approvedAt=now;}approved++;});
 db.lessons.forEach(l=>{const active=db.lessonYccdMappings.filter(m=>m.lessonId===l.id&&m.status!=='rejected');if(active.length)l.yccdLinks=[...new Set(active.map(m=>m.yccdId))];});
 db.yccds.forEach(y=>{const active=db.lessonYccdMappings.filter(m=>m.yccdId===y.id&&m.status!=='rejected');if(active.length){y.lessonLinks=[...new Set(active.map(m=>m.lessonId))];y.lessonLink=y.lessonLinks[0]||'';y.mappingStatus=active.every(m=>m.status==='teacher-approved')?'teacher-approved':'candidate-needs-review';y.mappingReviewRequired=y.mappingStatus!=='teacher-approved';}});
 saveDB();renderYccd349();renderCurriculum349();MEP32.renderMxTreeEnhanced();if(typeof drawMatrix==='function')drawMatrix();if(typeof renderSpec==='function')renderSpec();toast(`Đã xác nhận ${approved} liên kết. Các gợi ý chưa chọn vẫn ở trạng thái chờ duyệt.`);openLinkReview349();
}

function showMatrixContext349(ev){
 const row=ev.target.closest('#mxConfigTree .mx-tree-row');if(!row)return;
 const actions=[...row.querySelectorAll('.mx-row-actions button')];if(!actions.length)return;
 ev.preventDefault();document.querySelector('.yccd349-context')?.remove();document.querySelectorAll('.yccd349-selected').forEach(x=>x.classList.remove('yccd349-selected'));row.classList.add('yccd349-selected');
 const box=document.createElement('div');box.className='yccd349-context';box.style.left=`${Math.min(ev.clientX,window.innerWidth-210)}px`;box.style.top=`${Math.min(ev.clientY,window.innerHeight-140)}px`;
 const labels=actions.map(btn=>({btn,label:String(btn.textContent||'').trim()})).filter(x=>/^(thêm|sửa|xóa|gắn|sửa liên kết)/i.test(x.label));
 box.innerHTML=labels.map((x,i)=>`<button data-mx-action="${i}" class="${/^xóa/i.test(x.label)?'danger':''}">${esc349(x.label)}</button>`).join('');
 box.querySelectorAll('button[data-mx-action]').forEach((btn,i)=>btn.addEventListener('click',()=>{box.remove();labels[i].btn.click();}));document.body.appendChild(box);setTimeout(()=>document.addEventListener('click',()=>box.remove(),{once:true}),0);
}

function installContextMenu349(){const t=$349('yccdTree');if(t&&!t.dataset.context349){t.dataset.context349='1';t.addEventListener('contextmenu',showRowContext349);}const c=$349('curriculumTree');if(c&&!c.dataset.context349){c.dataset.context349='1';c.addEventListener('contextmenu',showTocContext349);}const m=$349('mxConfigTree');if(m&&!m.dataset.context349){m.dataset.context349='1';m.addEventListener('contextmenu',showMatrixContext349);}}
function install349(){
 installSubjectPickers349();ensureToolbar349();
 if(!installed349){
  installed349=true;installContextMenu349();
  ['mxConfigSubject'].forEach(id=>{const el=$349(id);if(el&&!el.dataset.boundSubjectMirror380){el.addEventListener('change',()=>{if(el.value&&el.value!==sid349())setSubject349(el.value);else syncSelectors349();});el.dataset.boundSubjectMirror380='1';}});
  ['subjectSelect'].forEach(id=>{const el=$349(id);if(el&&!el.dataset.boundSubjectMirror380){el.addEventListener('change',()=>syncSelectors349());el.dataset.boundSubjectMirror380='1';}});
  ['curGrade','curTerm','yGrade','ySearch'].forEach(id=>{const el=$349(id);if(el&&!el.dataset.bound371){el.addEventListener(id==='ySearch'?'input':'change',()=>{renderCurriculum349();renderYccd349();});el.dataset.bound371='1';}});
 }
 const rows=subjectRows349();if(!rows.some(s=>s.id===sid349())){db.currentSubject='math';}
 const pending=window.__MEP_PENDING_SUBJECT_370; if(pending&&rows.some(s=>s.id===pending)){db.currentSubject=pending;delete window.__MEP_PENDING_SUBJECT_370;}
 installSubjectPickers349();syncSelectors349();window.MEP345?.syncCoverageData?.(true);
 if(typeof db!=='undefined'&&Array.isArray(db.lessons)&&Array.isArray(db.yccds)){
  renderCurriculum349();renderYccd349();
  document.querySelectorAll('#curriculumTree details,#yccdTree details,#mxConfigTree details,#bankTree details').forEach(d=>d.classList.add('folder-node'));
 }
}
const oldInit=window.MEP32?.init?.bind(window.MEP32);if(oldInit){MEP32.init=function(){const r=oldInit();install349();return r;};}
const oldSelect=window.MEP32?.selectSubjectEnhanced?.bind(window.MEP32);if(oldSelect){MEP32.selectSubjectEnhanced=function(){const r=oldSelect();syncSelectors349();renderCurriculum349();renderYccd349();return r;};}
window.refreshCurriculumSelectors349=()=>{installSubjectPickers349();if(typeof db!=='undefined'&&db){const pending=window.__MEP_PENDING_SUBJECT_370;if(pending&&subjectRows349().some(s=>s.id===pending)){db.currentSubject=pending;delete window.__MEP_PENDING_SUBJECT_370;}syncSelectors349();}};window.MEP349={setSubject:setSubject349,refreshSubjectSelectors:window.refreshCurriculumSelectors349,subjectRows:subjectRows349,setSubject:setSubject349,verifySubjectPickers:()=>['curSubject','ySubject','globalSubjectSelect'].every(id=>{const e=$349(id);return !!e&&e.selectedIndex>=0&&!e.classList.contains('mep-subject-native-select')&&SUBJECTS.every(([sid,name])=>[...e.options].some(o=>o.value===sid&&String(o.textContent||'').trim()===name));})};
window.MEP349_setSubject=id=>setSubject349(String(id||'').trim());window.MEP349_addRoot=()=>{selected349=null;addModal349();};window.MEP349_addSelected=()=>addModal349();window.MEP349_commitAdd=commitAdd349;window.MEP349_editSelected=editSelected349;window.MEP349_commitEdit=commitEdit349;window.MEP349_deleteSelected=deleteSelected349;window.MEP349_deleteLesson=deleteLesson349;window.MEP349_tocEdit=tocEdit349;window.MEP349_tocAdd=tocAdd349;window.MEP349_tocAddConfirm=tocAddConfirm349;window.MEP349_tocDelete=tocDelete349;window.MEP349_openLinkReview=openLinkReview349;window.MEP349_aiLinkSuggestions=aiLinkSuggestions349;window.MEP349_editCandidate=editCandidate349;window.MEP349_saveCandidate=saveCandidate349;window.MEP349_removeCandidate=removeCandidate349;window.MEP349_approveSelectedCandidates=approveSelectedCandidates349;
window.MEP349_ensureYccdSerialNumbers=ensureYccdSerialNumbers349;window.MEP349_importBankTopicUnit=(yccdId,topicNo,unitNo,grade)=>window.MEP32?.importBank?.('','',Number(grade)||Number(val('bankGrade')||6),{yccdId:String(yccdId||''),topicNo:String(topicNo||''),unitNo:Number(unitNo)||0});
window.MEP349_importBankCurrentMode=()=>{if(val('bankTreeMode')==='topicUnit')return window.MEP32?.importBank?.('','',Number(val('bankGrade')||0),{global:true});return window.MEP32_importBank?.('','',Number(val('bankGrade')||0));};
window.MEP349_viewBankTopic=(topicNo,grade,book='')=>{const rows=(db.bank||[]).filter(q=>(!q.subject||q.subject===subject349().name)&&Number(q.grade)===Number(grade)&&Number(q.topicNo||0)===Number(topicNo)&&(!book||q.book===book));if(!rows.length)return toast('Chủ đề này chưa có câu hỏi.');openModal('Câu hỏi của Chủ đề '+topicNo,rows.map(q=>`<div class=\"question-card\"><b>${esc349(q.code)}</b> · ${esc349(q.type)} · ${esc349(q.level)}<p>${esc349(q.text)}</p><div class=\"toolbar\"><button onclick=\"MEP32_editQuestion('${escapeAttr349(q.id)}')\">Sửa</button><button class=\"danger\" onclick=\"MEP32_deleteQuestion('${escapeAttr349(q.id)}')\">Xóa</button></div></div>`).join(''));};
window.MEP349_viewBankYccd=(id)=>{const rows=(db.bank||[]).filter(q=>q.yccdId===id&&(!q.subject||q.subject===subject349().name));if(!rows.length)return toast('Đơn vị này chưa có câu hỏi.');openModal('Câu hỏi của đơn vị kiến thức',rows.map(q=>`<div class=\"question-card\"><b>${esc349(q.code)}</b> · ${esc349(q.type)} · ${esc349(q.level)}<p>${esc349(q.text)}</p><div class=\"toolbar\"><button onclick=\"MEP32_editQuestion('${escapeAttr349(q.id)}')\">Sửa</button><button class=\"danger\" onclick=\"MEP32_deleteQuestion('${escapeAttr349(q.id)}')\">Xóa</button></div></div>`).join(''));};
// Render functions are invoked by the legacy pages and all grade/subject selectors.
window.MEP32.renderCurriculumEnhanced=renderCurriculum349;window.MEP32.renderYccdEnhanced=renderYccd349;window.MEP32.renderBankTreeEnhanced=renderBankTree349;
window.renderCurriculum=renderCurriculum349;window.renderYccd=renderYccd349;window.renderBankTree=renderBankTree349;
function scheduleInstall349(){[0,80,350,900].forEach(ms=>setTimeout(()=>{try{installSubjectPickers349();if(typeof db!=='undefined'&&db){install349();}}catch(e){console.error('Curriculum selector init failed:',e);}} ,ms));}
window.addEventListener('math-exam:workspace-ready',scheduleInstall349);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scheduleInstall349,{once:true});else scheduleInstall349();
window.addEventListener('load',scheduleInstall349,{once:true});
})();
