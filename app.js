const $=id=>document.getElementById(id);const val=id=>$(id)?.value??'';const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);const formatPointVi=n=>Number(n||0).toLocaleString('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:3});const parsePointVi=v=>{let s=String(v??'').trim().replace(/\s|đ|điểm/gi,'');if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return Number(s)};const questionTypeShort=t=>{const raw=String(t||'').trim();const n=raw.replace(/[đĐ]/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[–—]/g,'-').replace(/\s+/g,' ');if(/^(ds|tnds|tnđs|dung sai|dung - sai|trac nghiem dung sai|trac nghiem dung - sai)$/.test(n)||/dung.*sai/.test(n))return 'ĐS';if(/^(tln|tntln|tra loi ngan|trac nghiem tra loi ngan)$/.test(n)||/tra loi ngan/.test(n))return 'TLN';if(/^(gc|tngc|ghep cot|ghep doi|trac nghiem ghep cot|trac nghiem ghep doi)$/.test(n)||/ghep/.test(n))return 'GC';if(/^(sx|tnsx|sap xep|trac nghiem sap xep)$/.test(n)||/sap xep/.test(n))return 'SX';if(/^(tl|tu luan)$/.test(n)||/tu luan/.test(n))return 'TL';return 'TN4'};const questionLevelShort=l=>{const n=String(l||'').toLocaleLowerCase('vi').trim();return n==='biết'||n==='b'?'B':n==='hiểu'||n==='h'?'H':n==='vận dụng'||n==='vc'||n==='vd'||n==='van dung'?'VC':''};function makeAutoQuestionCode(type,grade,chapter,lesson,extra=[]){const ch=chapterRomanOnly(chapter),le=lessonNumberOnly(lesson);if(!ch||!/^\d+$/.test(le))throw new Error('Không thể tự tạo mã câu: cần xác định đúng Chương (La Mã) và Bài học (số thứ tự).');const prefix=`${questionTypeShort(type)}-${Number(grade)}-${ch}-${le}`;const used=new Set([...(db?.bank||[]),...(extra||[])].map(q=>String(q.code||'').trim().toLocaleUpperCase('vi')).filter(Boolean));let serial=1;while(used.has(`${prefix}-${String(serial).padStart(3,'0')}`.toLocaleUpperCase('vi')))serial++;return `${prefix}-${String(serial).padStart(3,'0')}`;}const romanFromNumber=n=>{let x=Number(n);if(!Number.isInteger(x)||x<1||x>3999)return '';const vals=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let out='';for(const [v,k] of vals)while(x>=v){out+=k;x-=v;}return out};const chapterRomanOnly=s=>{const raw=String(s||'').trim();if(!raw)return '';const labelled=raw.match(/(?:chương|chuong|học\s*k[iì]|hoc\s*ki|unit)\s*([ivxlcdm]+|\d+)/i);const loose=labelled||raw.match(/^\s*([ivxlcdm]+|\d+)\s*(?:[.:-]|$)/i);if(!loose)return '';const token=loose[1];return /^\d+$/.test(token)?romanFromNumber(token):token.toUpperCase()};const lessonNumberOnly=s=>{const m=String(s||'').match(/(?:bài\s*)?(\d+)\b/i);return m?m[1]:String(s||'').trim()};const expandTrueFalseAnswer=s=>{const raw=String(s||'').trim().toUpperCase().replace(/\s+/g,'');if(/^[ĐS]{4}$/.test(raw))return [...raw].map((x,i)=>`${'abcd'[i]}) ${x==='Đ'?'Đúng':'Sai'}`).join('; ');return raw};const compactTrueFalseAnswer=s=>{const raw=String(s||'').trim().toUpperCase().replace(/\s+/g,'');if(/^[ĐS]{4}$/.test(raw))return raw;const values=[...raw.matchAll(/(?:[ABCD]|[ABCD]\))?[:.)-]?\s*(ĐÚNG|SAI|DUNG|SAI)/g)].map(x=>/^Đ|^DUNG/.test(x[1])?'Đ':'S');if(values.length===4)return values.join('');const labels=[...String(s||'').matchAll(/[ABCD]\s*[).:]\s*(Đúng|Sai|True|False)/gi)];if(labels.length===4)return labels.map(x=>/^(Đúng|True)$/i.test(x[1])?'Đ':'S').join('');return String(s||'')};const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DEFAULT_TYPES=['Trắc nghiệm nhiều lựa chọn','Trắc nghiệm đúng / sai','Trắc nghiệm trả lời ngắn','Trắc nghiệm ghép cột','Trắc nghiệm sắp xếp','Tự luận'];
const DEFAULT_LEVELS=[{code:'B',name:'Biết',note:'Nhận biết, nêu, chỉ ra, xác định, đọc hoặc nhận dạng khái niệm, dữ kiện, sự kiện và đối tượng thuộc môn học.'},{code:'H',name:'Hiểu',note:'Giải thích, mô tả, phân loại, so sánh, phân tích hoặc thực hiện quy trình quen thuộc theo yêu cầu của môn học.'},{code:'VD',name:'Vận dụng',note:'Vận dụng kiến thức, kết hợp nhiều bước để giải quyết nhiệm vụ mới hoặc tình huống thực tiễn phù hợp môn học.'}];
let seed=null,subjectSeed=null,db=null,currentMatrixId=null,currentExamPreview=null,currentOutlinePreview=null,examTemplateHtml='',importMode='';
let selectedExamLibraryExamId='',selectedExamLibraryFolder='NganHangDe',examLibrarySnapshot={files:[],folders:[]};
const APP_VERSION='4.2.0';
const SYSTEM_BUNDLE_REVISION='2026.12.01.1';
const curriculumSync=window.MathExamCurriculumSync;
const SUBJECT_CATALOG_DEFAULT=[['math','Toán'],['khtn','Khoa học tự nhiên'],['van','Ngữ văn'],['english','Tiếng Anh'],['lsdl','Lịch sử và Địa lí'],['tin','Tin học'],['cn','Công nghệ'],['gdcd','Giáo dục công dân']];
function makeSubject(id,name){return {id,name,types:DEFAULT_TYPES.map((type,i)=>({id:'t'+i,name:type,enabled:i===0||i===1||i===2||i===5})),levels:DEFAULT_LEVELS.map(x=>({...x})),distribution:[30,20,20,30]};}
const DEFAULT_SUBJECTS=SUBJECT_CATALOG_DEFAULT.map(([id,name])=>makeSubject(id,name));
const defaults={version:APP_VERSION,subjects:cloneSafeSubjects(),currentSubject:'math',lessons:[],yccds:[],matrices:[],bank:[],exams:[],outlines:[],settings:{},examTemplates:[],shuffleCodes:[],subjectCatalog:{}};
function cloneSafeSubjects(){return JSON.parse(JSON.stringify(DEFAULT_SUBJECTS));}
function normalizeSubjectRegistry(){
 db.subjects=Array.isArray(db.subjects)?db.subjects:[];
 const original=db.subjects.slice(),consumed=new Set(),idRemap={};let changed=false;
 const normalizeName=v=>String(v||'').normalize('NFC').trim().toLocaleLowerCase('vi');
 const canonicalNames=new Set(DEFAULT_SUBJECTS.map(x=>normalizeName(x.name)));
 const output=[];
 for(const def of DEFAULT_SUBJECTS){
  let found=original.find(x=>!consumed.has(x)&&String(x?.id||'')===def.id);
  if(!found)found=original.find(x=>!consumed.has(x)&&normalizeName(x?.name)===normalizeName(def.name));
  if(!found){output.push(clone(def));changed=true;continue;}
  consumed.add(found);
  const oldId=String(found.id||'');
  if(oldId&&oldId!==def.id)idRemap[oldId]=def.id;
  if(oldId!==def.id){found.id=def.id;changed=true;}
  if(!String(found.name||'').trim()){found.name=def.name;changed=true;}
  if(!Array.isArray(found.types)||!found.types.length){found.types=clone(def.types);changed=true;}
  if(!Array.isArray(found.levels)||!found.levels.length){found.levels=clone(def.levels);changed=true;}
  if(!Array.isArray(found.distribution)){found.distribution=clone(def.distribution);changed=true;}
  const oldName=String(found.name||'').trim();
  if(oldId!==def.id||!oldId){['lessons','yccds','programChapters','yccdStrands','yccdTopics'].forEach(key=>(db[key]||[]).forEach(row=>{if(!row.subjectId&&String(row.subject||'').trim()===oldName)row.subjectId=def.id;}));}
  output.push(found);
 }
 // Retain genuinely custom subjects, but collapse legacy duplicate rows that only differ by an old ID.
 const extraNames=new Set(output.map(x=>normalizeName(x.name)));
 for(const row of original){
  if(consumed.has(row))continue;
  const name=normalizeName(row?.name);
  if(name&&canonicalNames.has(name)){const target=output.find(x=>normalizeName(x.name)===name);if(row.id&&target?.id&&row.id!==target.id)idRemap[String(row.id)]=target.id;continue;}
  if(row&&row.id&&!output.some(x=>x.id===row.id))output.push(row);
 }
 db.subjects=output;
 for(const [oldId,newId] of Object.entries(idRemap)){
  ['lessons','yccds','programChapters','yccdStrands','yccdTopics'].forEach(key=>(db[key]||[]).forEach(row=>{if(row.subjectId===oldId)row.subjectId=newId;}));
  if(db.subjectCompetencies?.[oldId]&&!db.subjectCompetencies[newId])db.subjectCompetencies[newId]=db.subjectCompetencies[oldId];
  if(db.subjectCompetencies)delete db.subjectCompetencies[oldId];
  if(db.subjectCatalog){for(const [key,value] of Object.entries({...db.subjectCatalog})){if(key.startsWith(oldId+':')){const next=newId+key.slice(oldId.length);if(!db.subjectCatalog[next])db.subjectCatalog[next]=value;delete db.subjectCatalog[key];}}}
  if(db.currentSubject===oldId)db.currentSubject=newId;
 }
 const selected=db.subjects.find(x=>x.id===db.currentSubject&&String(x.name||'').trim());
 if(!selected)db.currentSubject='math';
 return changed||Object.keys(idRemap).length>0;
}
function clone(x){return JSON.parse(JSON.stringify(x))}function subject(){return db.subjects.find(s=>s.id===db.currentSubject)||db.subjects[0]}
function examSubjectName(){const id=String(val('examSubject')||db.currentSubject||'');return db.subjects.find(s=>s.id===id)?.name||db.subjects.find(s=>s.name===id)?.name||subject().name;}
function syncExamSubjectPicker(){const el=$('examSubject');if(!el)return;const opts=(db.subjects||[]).map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');let select=el;if(el.tagName!=='SELECT'){select=document.createElement('select');select.id='examSubject';select.className=el.className;select.setAttribute('aria-label','Môn lập đề kiểm tra · đồng bộ Môn học & cấu hình');el.replaceWith(select);}const values=(db.subjects||[]).map(s=>s.id);if(select.options.length!==values.length||values.some(id=>![...select.options].some(o=>o.value===id)))select.innerHTML=opts;select.value=db.currentSubject||'math';select.disabled=false;select.style.setProperty('display','block','important');select.style.setProperty('visibility','visible','important');select.style.setProperty('pointer-events','auto','important');select.setAttribute('aria-label','Môn lập đề kiểm tra · đồng bộ Môn học & cấu hình');}
function generateExamFromSelectedMatrix(matrixId){const m=db.matrices.find(x=>x.id===matrixId)||currentMatrix();if(!m)return toast('Chưa có ma trận để tạo đề.');const target=db.subjects.find(s=>s.name===m.subject);if(target){db.currentSubject=target.id;window.MEP349?.setSubject?.(target.id);}const ex=$('examSubject');if(ex)ex.value=db.currentSubject;const g=$('examGrade');if(g)g.value=String(m.grade);const mx=$('examMatrix');if(mx){fillMatrixSelects();mx.value=m.id;}document.querySelector('.navbtn[data-page="exam"]')?.click();generateExamFromBank(m.id);}
// Debounce/coalesce full-workspace persistence. Keep at most one IPC write in flight
// and one latest pending snapshot so prolonged editing cannot build an unbounded save queue.
// In-place matrix/spec updates avoid destroying focused controls while the workspace saves.
let workspaceSaveTimer=null,workspaceSaveInFlight=false,workspaceSavePending=null,workspaceSaveRevision=0;
function drainWorkspaceSave(){
 if(!window.mathExamDesktop||workspaceSaveInFlight||!workspaceSavePending)return;
 const job=workspaceSavePending;workspaceSavePending=null;workspaceSaveInFlight=true;
 Promise.resolve(window.mathExamDesktop.saveWorkspace(job.payload)).catch(e=>console.error('Workspace save failed:',e)).finally(()=>{
  workspaceSaveInFlight=false;
  if(workspaceSavePending)drainWorkspaceSave();
 });
}
function saveDB(){
 db.version=APP_VERSION;renderKPIs();
 if(window.mathExamDesktop){
  clearTimeout(workspaceSaveTimer);const revision=++workspaceSaveRevision;
  workspaceSaveTimer=setTimeout(()=>{
   workspaceSaveTimer=null;const snapshot=clone(db);snapshot.__workspaceRevision=revision;
   workspaceSavePending={revision,payload:snapshot};drainWorkspaceSave();
  },1000);
 }else localStorage.setItem('mep3',JSON.stringify(db));
}
function flushWorkspaceOnClose(){
 if(!window.mathExamDesktop)return {saved:true,localOnly:true};
 clearTimeout(workspaceSaveTimer);workspaceSaveTimer=null;workspaceSavePending=null;
 try{
  if(!window.mathExamDesktop.saveWorkspaceSync)return {saved:false,error:'Không có kênh lưu đồng bộ workspace.'};
  const snapshot=clone(db);snapshot.__workspaceRevision=++workspaceSaveRevision;
  const result=window.mathExamDesktop.saveWorkspaceSync(snapshot);
  if(result?.error){console.error('Final workspace flush failed:',result.error);return {saved:false,error:result.error};}
  if(result?.stale)return {saved:false,error:'Snapshot mới nhất không được ghi do revision cũ.'};
  return result||{saved:true};
 }catch(e){console.error('Final workspace flush failed:',e);return {saved:false,error:e.message||String(e)};}
}
window.addEventListener('beforeunload',flushWorkspaceOnClose);
let appRestartRequested=false;
async function refreshApplication(){
 if(appRestartRequested)return;
 const ok=confirm('Phần mềm sẽ lưu dữ liệu đang có trong workspace và khởi động lại toàn bộ ứng dụng. Hãy lưu các nội dung đang chỉnh sửa trong hộp thoại trước khi tiếp tục. Bạn có muốn làm mới ngay không?');
 if(!ok)return;
 appRestartRequested=true;
 const buttons=[...document.querySelectorAll('.refresh-app-btn')];buttons.forEach(b=>{b.disabled=true;b.textContent='Đang khởi động lại…';});
 try{
  // Flush the latest in-memory snapshot synchronously before the main process relaunches Electron.
  const flushed=flushWorkspaceOnClose();
  if(flushed?.saved===false)throw new Error('Không thể lưu snapshot trước khi khởi động lại: '+flushed.error);
  if(window.mathExamDesktop?.restartApp){await window.mathExamDesktop.restartApp();}
  else window.location.reload();
 }catch(e){appRestartRequested=false;buttons.forEach(b=>{b.disabled=false;b.textContent='↻ Làm mới';});toast('Không thể khởi động lại an toàn: '+e.message);}
}
window.refreshApplication=refreshApplication;
async function refreshAIModels(provider){
 const select=$(provider==='gemini'?'geminiModel':'openaiModel');if(!select)return;
 const status=$(provider==='gemini'?'geminiApiTestStatus':'openaiApiTestStatus');
 try{
  if(status)status.textContent='Đang tải danh sách mô hình từ nhà cung cấp…';
  const result=await window.mathExamDesktop.listAIModels(provider==='openai'?{provider,authMode:db.settings.openaiAuthMode||'chatgpt-plan'}:provider);
  const models=(result.models||[]).filter(x=>x.id);
  if(!models.length)throw new Error('Nhà cung cấp không trả về mô hình có thể sử dụng.');
  const old=select.value;select.innerHTML=models.map(m=>`<option value="${esc(m.id)}">${esc(m.displayName||m.id)} (${esc(m.id)})</option>`).join('');
  if(models.some(m=>m.id===old))select.value=old;else saveAIModel(provider,select.value);
  if(status)status.textContent=`Đã tải ${models.length} mô hình từ ${provider==='gemini'?'Gemini':'OpenAI'}.`;
 }catch(e){if(status)status.textContent='Không tải được danh sách model: '+e.message;}
}
window.refreshAIModels=refreshAIModels;
function setMathPreview(id,text){
 const el=$(id);if(!el)return;
 const source=String(text??'');
 const renderer=window.MathExamMarkdown?.renderMarkdownPreview;
 el.innerHTML=renderer?renderer(source):esc(source).replace(/\r?\n/g,'<br>');
 if(window.MathJax?.typesetClear)window.MathJax.typesetClear([el]);
 window.MathJax?.typesetPromise?.([el]).catch(err=>console.warn('MathJax preview render failed:',err));
}
function toast(msg){const m=$('modal');$('modalTitle').textContent='Thông báo';$('modalBody').innerHTML=`<p>${esc(msg)}</p><div class="toolbar"><button class="primary" onclick="closeModal()">Đóng</button></div>`;m.classList.add('open')}
function openModal(title,html){$('modalTitle').textContent=title;$('modalBody').innerHTML=html;$('modal').classList.add('open')}function closeModal(){$('modal').classList.remove('open')}
function nav(){document.querySelectorAll('.navbtn').forEach(b=>b.onclick=()=>{document.querySelectorAll('.navbtn').forEach(x=>x.classList.remove('active'));b.classList.add('active');document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===b.dataset.page));if(b.dataset.page==='matrix')renderMatrices();if(b.dataset.page==='bank')renderBank();if(b.dataset.page==='exam')fillMatrixSelects();if(b.dataset.page==='outline')fillOutlineRefs();if(b.dataset.page==='shuffle')fillShuffleSelects();if(b.dataset.page==='publish')window.MEPStudentPortal?.refresh();});document.querySelectorAll('.tabs').forEach(t=>t.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{t.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));const root=t.parentElement;root.querySelectorAll(':scope > .subtab').forEach(s=>s.classList.toggle('hidden',s.id!==b.dataset.tab));if(b.dataset.tab==='mxexamlib')refreshExamLibrary().catch(e=>toast('Không tải được ngân hàng đề: '+e.message));}));}
function applyMathMappingDirectives370(){
 const result=window.MEP_MathMappingDirectives?.apply?.(db);
 if(result?.missing?.length)console.warn('Thiếu nhóm YCCĐ Toán khi áp dụng chỉ định giáo viên:',result.missing);
 return !!result?.changed;
}
function restoreMathSeedBaseline(seedData){
 if(!seedData)return false;
 const userFields=['teacherApproved','approvedByTeacher','teacherReviewedAt','teacherNote','userNote','customMapping','customCompetencyCodes','customLevel','userOverrides','teacherEdited','teacherEditedAt','teacherEditedFields','customTitle','customDescription','custom','userCreated','userCreatedAt'];
 const approvedMappingFields=['lessonLink','lessonLinks','chapterLink','chapterLinks','mappingStatus','mappingType','mappingNote','mappingCandidates','requirementLevels','requirementCompetencies','competencyCodes','teacherApprovedMapping','teacherApprovedMappingAt'];
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
 const restore=(base,old,kind)=>{
  const out={...(old||{}),...clone(base),subjectId:'math',subject:'Toán',systemSeedManaged:true,systemSeedVersion:'math-baseline-3.0.2'};
  if(old){
   userFields.forEach(k=>{if(has(old,k))out[k]=clone(old[k]);});
   // Apply only explicitly teacher-edited fields over the bundled baseline.
   const edited=old.teacherEditedFields;
   if(Array.isArray(edited))edited.forEach(k=>{if(typeof k==='string'&&has(old,k))out[k]=clone(old[k]);});
   else if(edited&&typeof edited==='object')Object.keys(edited).forEach(k=>{if(has(old,k))out[k]=clone(old[k]);});
   const approved=old.teacherApproved===true||old.approvedByTeacher===true||old.teacherApprovedMapping===true||old.mappingStatus==='teacher-approved';
   if(approved){approvedMappingFields.forEach(k=>{if(has(old,k))out[k]=clone(old[k]);});out.mappingStatus='teacher-approved';out.mappingReviewRequired=false;}
   if(old.userOverrides&&typeof old.userOverrides==='object')out.userOverrides={...(base.userOverrides||{}),...clone(old.userOverrides)};
  }
  delete out.systemSeedRetired;delete out.retiredBySeedVersion;
  return out;
 };
 let changed=false;
 for(const [kind,field] of [['lessons','lessons'],['yccds','yccds']]){
  const current=Array.isArray(db[field])?db[field]:[];
  const byId=new Map(current.map((r,i)=>[String(r.id),{r,i}]));
  const output=current.slice();
  for(const base of (seedData[kind]||[])){
   const found=byId.get(String(base.id));
   const next=restore(base,found?.r,kind);
   if(found){if(JSON.stringify(found.r)!==JSON.stringify(next)){output[found.i]=next;changed=true;}}
   else{output.push(next);changed=true;}
  }
  db[field]=output;
 }
 db.subjectCatalog=db.subjectCatalog||{};
 const mathLessons=seedData.lessons||[];
 for(let grade=6;grade<=9;grade++){
  const rows=mathLessons.filter(x=>Number(x.grade)===grade);
  const volumes=[...new Set(rows.map(x=>Number(x.volume||1)))].sort((a,b)=>a-b);
  const chapters=[...new Set(rows.map(x=>String(x.chapter||'').trim()).filter(Boolean))];
  const key=`math:${grade}`,old=db.subjectCatalog[key]||{};
  const books=volumes.map(volume=>({volume,bookName:`Toán ${grade}${volumes.length>1?`, tập ${volume}`:''}`,sourceName:'assets/seed-data.json'}));
  const next={...clone(old),subjectId:'math',subjectName:'Toán',grade,book:`Toán ${grade}`,books,series:'Kết nối tri thức với cuộc sống',sourceName:'assets/seed-data.json (bộ dữ liệu Toán đã chuẩn hóa)',sourceStatus:'bundled-standardized-math-seed',tocStatus:'extracted-awaiting-SGK-page-review',officialPagesProvided:false,lessonCount:rows.length,chapterCount:chapters.length,volumes,treeDisplayMode:'formal-chapters',tocStatusText:'Mục lục Toán được khôi phục từ seed chuẩn hóa; số trang in cần đối chiếu bản SGK.'};
  if(JSON.stringify(old)!==JSON.stringify(next)){db.subjectCatalog[key]=next;changed=true;}
 }
 db.seedImportedVersion='3.0.2';
 db.seedMeta={...(db.seedMeta||{}),updatedTo:'3.0.2',restoredAt:new Date().toISOString(),lessonCount:(seedData.lessons||[]).length,yccdCount:(seedData.yccds||[]).length};
 return changed;
}

async function boot(){
 nav();
 let saved=null,changed=false;
 try{
  if(window.mathExamDesktop){
   seed=await window.mathExamDesktop.loadSeed();
   subjectSeed=await window.mathExamDesktop.loadSubjectSeed();
   saved=await window.mathExamDesktop.loadWorkspace();
  }else{
   seed=await (await fetch('../assets/seed-data.json')).json().catch(()=>null);
   subjectSeed=await (await fetch('../assets/subject-curriculum.json')).json().catch(()=>null);
   saved=JSON.parse(localStorage.getItem('mep3')||'null');
  }
  db=saved?{...clone(defaults),...saved}:clone(defaults);
 }catch(e){
  console.error(e);db=clone(defaults);applySeed();
  toast('Không tải được dữ liệu khởi tạo: '+e.message);
 }
 if(!db)db=clone(defaults);
 workspaceSaveRevision=Number(db.__workspaceRevision)||0;
 db.subjects=Array.isArray(db.subjects)?db.subjects:[];
 if(!db.subjects.length)db.subjects=cloneSafeSubjects();
 if(normalizeSubjectRegistry())changed=true;
 if(!Array.isArray(db.lessons))db.lessons=[];
 if(!Array.isArray(db.yccds))db.yccds=[];
 if(!Array.isArray(db.examLibraryFolders))db.examLibraryFolders=[];
 if(!Array.isArray(db.examPublishing))db.examPublishing=[];
 // Restore the complete standardized Math seed, including IDs that may have been
 // marked systemSeedRetired by an earlier incomplete catalog merge. Teacher edits and
 // explicitly approved mappings are preserved by stable ID.
 if(seed&&restoreMathSeedBaseline(seed))changed=true;
 // System curriculum is bundled inside the installer. Sync it automatically on first install
 // and whenever the bundled revision changes; never ask teachers to import the JSON manually.
 // Updates merge by stable IDs, preserve approved teacher mappings/overrides, and never delete
 // user-authored or retired rows when the new system bundle changes.
 if(subjectSeed && curriculumSync){
  const bundledLessonIds=new Set((subjectSeed.lessons||[]).filter(x=>x.subjectId!=='math'&&x.subject!=='Toán').map(x=>String(x.id)));
  const bundledYccdIds=new Set((subjectSeed.yccds||[]).filter(x=>x.subjectId!=='math'&&x.subject!=='Toán').map(x=>String(x.id)));
  const missingBundled=[...bundledLessonIds].some(id=>!db.lessons.some(x=>String(x.id)===id)) || [...bundledYccdIds].some(id=>!db.yccds.some(x=>String(x.id)===id));
  const needsSystemSync=db.systemBundleRevision!==SYSTEM_BUNDLE_REVISION || db.subjectSeedImportedVersion!==subjectSeed.version || missingBundled;
  if(needsSystemSync){
   const incomingLessons=(subjectSeed.lessons||[]).filter(x=>x.subjectId!=='math'&&x.subject!=='Toán');
   const incomingYccds=(subjectSeed.yccds||[]).filter(x=>x.subjectId!=='math'&&x.subject!=='Toán');
   db.lessons=curriculumSync.mergeSeedRows(db.lessons,incomingLessons,subjectSeed.version);
   db.yccds=curriculumSync.mergeSeedRows(db.yccds,incomingYccds,subjectSeed.version);
   db.subjectCatalog=db.subjectCatalog||{};
   for(const [key,row] of Object.entries(subjectSeed.catalog||{})){
    if(row?.subjectId==='math'||row?.subjectName==='Toán')continue;
    const old=db.subjectCatalog[key]||{};
    db.subjectCatalog[key]={...clone(old),...clone(row),systemSeedManaged:true,systemSeedVersion:subjectSeed.version,
      ...(old.userOverrides?{userOverrides:clone(old.userOverrides)}:{}),
      ...(old.teacherApproved===true?{teacherApproved:true,teacherNote:old.teacherNote||'',tocStatusText:old.tocStatusText||row.tocStatusText}: {})};
   }
   db.subjectCompetencies=db.subjectCompetencies||{};
   for(const [sid,rows] of Object.entries(subjectSeed.subjectCompetencies||{})){
    if(sid==='math')continue;
    const target=db.subjects.find(x=>x.id===sid);
    if(!target)continue;
    const oldRows=Array.isArray(target.competencies)?target.competencies:[];
    const byCode=new Map(oldRows.map(x=>[x.code||x.shortCode,x]));
    const incomingCodes=new Set((rows||[]).map(x=>x.code||x.shortCode));
    const merged=(rows||[]).map(x=>({...clone(x),...(byCode.get(x.code||x.shortCode)||{}),systemSeedManaged:true,systemSeedVersion:subjectSeed.version}));
    for(const old of oldRows)if(!incomingCodes.has(old.code||old.shortCode))merged.push(old);
    target.competencies=merged;db.subjectCompetencies[sid]=merged;
   }
   // The Mathematics curriculum/competencies are the established user-approved baseline.
   db.cognitiveDescriptors={...(db.cognitiveDescriptors||{}),...(subjectSeed.cognitiveDescriptors||{})};
   db.subjectSeedMeta={version:subjectSeed.version,schemaVersion:subjectSeed.schemaVersion||subjectSeed.version,importedAt:new Date().toISOString(),source:subjectSeed.source||'',sourceFiles:subjectSeed.dataIntegrityReport?.sourceFiles||{},lessonCount:incomingLessons.length,yccdCount:incomingYccds.length,competencySubjects:Object.keys(subjectSeed.subjectCompetencies||{})};
   db.dataIntegrityReport=subjectSeed.dataIntegrityReport||db.dataIntegrityReport||{};
   db.subjectSeedImportedVersion=subjectSeed.version;
   db.systemBundleRevision=SYSTEM_BUNDLE_REVISION;
   changed=true;
  }
 }
 // Ensure subject competency dictionaries are available to matrix/specification UI.
 db.subjects.forEach(sub=>{if(!Array.isArray(sub.competencies))sub.competencies=clone((db.subjectCompetencies||{})[sub.id]||[]);});
 db.subjects.forEach(s=>{
  if(!s.types)s.types=clone(DEFAULT_TYPES.map((name,i)=>({id:'t'+i,name,enabled:i===0||i===1||i===2||i===5})));
  if(!s.levels)s.levels=clone(DEFAULT_LEVELS);
  if(!s.distribution)s.distribution=[30,20,20,30];
 });
 db.lessons=db.lessons.map(x=>({...x,subject:x.subject||'Toán'}));
 db.yccds=db.yccds.map(x=>({...x,subject:x.subject||'Toán'}));
 db.matrices=(db.matrices||[]).map(x=>({...x,subject:x.subject||'Toán'}));
 db.matrices.forEach(m=>{
  m.rows=m.rows||[];
  m.rows.forEach(r=>{const y=db.yccds.find(x=>x.id===r.yccdId);if(y){const l=db.lessons.find(x=>x.id===y.lessonLink);r.chapter=l?.chapter||y.chapterLink||r.chapter||y.topic||'';r.strand=r.strand||y.strand||'';r.topic=r.topic||y.topic||'';r.unit=r.unit||y.unit||l?.lesson||'';r.lessonId=r.lessonId||y.lessonLink||'';}});
  if(!m.selectedYccd?.length)m.selectedYccd=[...new Set(m.rows.map(r=>r.yccdId).filter(Boolean))];
  sortMatrixRowsByChapter(m);
 });
 db.bank=db.bank||[];
 if(db.bankFormatVersion!=='3.3.4'){
  db.bank=db.bank.map(q=>{const type=normalizeQuestionType(q.type||q.typeShort||q.codeShort||'');const level=normalizeQuestionLevel(q.level||q.levelShort||'');const isTf=type==='Trắc nghiệm đúng / sai';return {...q,type:type||q.type,typeShort:questionTypeShort(type||q.type),level:level||q.level,levelShort:questionLevelShort(level||q.level),chapterShort:chapterRomanOnly(q.chapterShort||q.chapter||''),lessonShort:lessonNumberOnly(q.lessonShort||q.lesson||''),answer:isTf?expandTrueFalseAnswer(q.answer):q.answer};});
  db.bankFormatVersion='3.3.4';changed=true;
 }
 db.exams=db.exams||[];db.outlines=db.outlines||[];db.settings=db.settings||{};if(!db.settings.aiProvider)db.settings.aiProvider='openai';if(!db.settings.openaiAuthMode)db.settings.openaiAuthMode='chatgpt-plan';
 if(!['gemini-3.8-flash','gemini-3.5-flash-lite','gemini-3.1-pro-preview'].includes(db.settings.geminiModel))db.settings.geminiModel='gemini-3.8-flash';
 if(!['low','medium','high'].includes(db.settings.geminiThinkingLevel))db.settings.geminiThinkingLevel='low';
 if(!['gpt-6.2-sol','gpt-6.2-astra','gpt-6.1-terra','gpt-6-luna'].includes(db.settings.openaiModel))db.settings.openaiModel='gpt-6.2-sol';
 if(!['low','medium','high','xhigh','max'].includes(db.settings.openaiReasoningLevel))db.settings.openaiReasoningLevel='medium';
 if(typeof db.settings.aiWebSearchEnabled!=='boolean')db.settings.aiWebSearchEnabled=false;
 db.currentSubject=db.currentSubject||'math';
 if(!db.subjects.some(s=>s.id===db.currentSubject))db.currentSubject=db.subjects[0].id;
 if(applyMathMappingDirectives370())changed=true;
 currentMatrixId=db.lastOpenedMatrixId||db.matrices[0]?.id||null;
 fillAll();renderAll();window.dispatchEvent(new CustomEvent('math-exam:workspace-ready',{detail:{version:APP_VERSION,subject:db.currentSubject,get db(){return db;},saveDB,flushDB:flushWorkspaceOnClose}}));
 if(currentMatrixId&&db.matrices.some(m=>m.id===currentMatrixId)){loadMatrix(currentMatrixId);renderSavedMatrices();}
 if($('aiProvider'))$('aiProvider').value=db.settings.aiProvider||'openai';
 if($('geminiModel'))$('geminiModel').value=db.settings.geminiModel||'gemini-3.8-flash';
 if($('geminiThinkingLevel'))$('geminiThinkingLevel').value=db.settings.geminiThinkingLevel||'low';
 if($('openaiModel'))$('openaiModel').value=db.settings.openaiModel||'gpt-6.2-sol';
 if($('openaiReasoningLevel'))$('openaiReasoningLevel').value=db.settings.openaiReasoningLevel||'medium';
 if($('aiWebSearchEnabled'))$('aiWebSearchEnabled').checked=!!db.settings.aiWebSearchEnabled;
 if($('bankExportFolder'))$('bankExportFolder').value=db.settings.bankExportFolder||'';
 if(window.mathExamDesktop){
  const info=await window.mathExamDesktop.info();
  $('desktopInfo').textContent=`Phiên bản ${info.version} · App ID: ${info.appId} · Dữ liệu người dùng: ${info.dataPath}`;
  $('settingsInfo').textContent=`CSDL SQLite: ${info.dbPath}`;
 }
 await refreshAIKeyStatus();
 await refreshChatGPTStatus().catch(e=>console.warn('ChatGPT profile status unavailable:',e));
 if($('openaiAuthMode'))$('openaiAuthMode').value=db.settings.openaiAuthMode||'chatgpt-plan';
 const sourced=(subjectSeed?.lessons||[]).length,newYccd=(subjectSeed?.yccds||[]).filter(y=>y.subjectId).length;
 $('seedStatus').textContent=`${db.lessons.length} bài/chủ đề · ${db.yccds.length} nhóm YCCĐ · ${Object.keys(subjectSeed?.subjectCompetencies||{}).length||Object.keys(db.subjectCompetencies||{}).length} bộ năng lực`;
 $('seedWarning').textContent=`Dữ liệu chương trình 8 môn đã được tích hợp sẵn trong bộ cài và tự đồng bộ khi cài mới/cập nhật; không cần nạp file JSON riêng. Đã đóng gói ${sourced} mục lục tham chiếu và ${newYccd} nhóm YCCĐ cho 7 môn; dữ liệu Toán được bảo toàn. Các liên kết, mức độ và mã năng lực chưa được giáo viên duyệt vẫn được đánh dấu cần rà soát. Số trang SGK chưa có trong file mục lục; Tin học 8–9 có nhánh A/B và Công nghệ 9 còn thiếu chi tiết một số mô-đun lựa chọn.`;
 if(changed){if(window.mathExamDesktop)await window.mathExamDesktop.saveWorkspace(db);else localStorage.setItem('mep3',JSON.stringify(db));}
}
function applySeed(){if(!seed)return;db.lessons=clone(seed.lessons||[]);db.yccds=clone(seed.yccds||[]);db.yccds.forEach(y=>{y.strand=inferYccdStrand(y)});db.seedMeta={curriculum:seed.curriculumMeta,yccd:seed.yccdMeta,loadedAt:new Date().toISOString()};db.seedImportedVersion='3.0.2';}
function inferYccdStrand(y){const existing=(y.strand||'').trim();if(existing){const e=existing.toLowerCase();if(e.includes('số và đại số'))return 'Số và Đại số';if(e.includes('hình học')||e.includes('đo lường'))return 'Hình học và Đo lường';if(e.includes('thống kê')||e.includes('xác suất'))return 'Thống kê và Xác suất';if(e!=='chưa phân mạch')return existing;}/* Non-Mathematics subjects have optional, subject-specific strands. Never synthesize a fake strand. */if((y.subject||'Toán')!=='Toán')return '';const t=(' '+(y.topic||'')+' '+(y.unit||'')+' ').toLowerCase();if(['dữ liệu','thống kê','xác suất','biểu đồ','biến cố','tần số'].some(k=>t.includes(k)))return 'Thống kê và Xác suất';if(['hình','tam giác','tứ giác','đường tròn','góc','đoạn thẳng','đường thẳng','đường vuông góc','đường xiên','thể tích','diện tích','chu vi','lăng trụ','hình chóp','hình cầu','hình nón','hình trụ'].some(k=>t.includes(k)))return 'Hình học và Đo lường';return 'Số và Đại số';}
function applySeed(){if(!seed)return;db.lessons=clone(seed.lessons||[]);db.yccds=clone(seed.yccds||[]);db.yccds.forEach(y=>{y.strand=inferYccdStrand(y)});db.seedMeta={curriculum:seed.curriculumMeta,yccd:seed.yccdMeta,loadedAt:new Date().toISOString()};db.seedImportedVersion='3.0.2';}
function fillAll(){syncExamSubjectPicker();db.yccds.forEach(y=>{if(!y.strand||y.strand==='Chưa phân mạch')y.strand=inferYccdStrand(y)});fillSubjectSelect();window.refreshCurriculumSelectors349?.();renderSubject();renderCurriculum();renderYccd();renderMxConfigTree();fillQuestionSelectors();fillMatrixSelects();fillOutlineRefs();fillShuffleSelects();renderKPIs();}
function renderAll(){renderSubject();renderCurriculum();renderYccd();renderMatrices();renderBank();renderExamLibrary();renderKPIs();}
function renderKPIs(){$('kpiSubjects').textContent=db.subjects.length;$('kpiLessons').textContent=db.lessons.length;$('kpiYccd').textContent=db.yccds.length;$('kpiBank').textContent=db.bank.length;}
// SUBJECT CONFIG
function fillSubjectSelect(){
 const el=$('subjectSelect');if(!el)return;
 const canonical=new Map(DEFAULT_SUBJECTS.map(s=>[s.id,s.name]));
 const rows=(db.subjects||[]).filter(s=>s&&s.id).map(s=>({...s,name:String(s.name||'').trim()||canonical.get(s.id)||String(s.id)}));
 if(!rows.some(s=>s.id===db.currentSubject))db.currentSubject='math';
 el.innerHTML=rows.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
 el.value=db.currentSubject;
 if(el.value!==db.currentSubject&&rows.length){db.currentSubject=rows[0].id;el.value=db.currentSubject;}
}
function selectSubject(){db.currentSubject=val('subjectSelect');currentMatrixId=db.matrices.find(m=>(m.subject||'Toán')===subject().name)?.id||null;renderSubject();renderCurriculum();renderYccd();renderMxConfigTree();fillQuestionSelectors();fillMatrixSelects();fillOutlineRefs();fillShuffleSelects();renderMatrices();renderBank();syncExamSubjectPicker();if($('examSubject'))$('examSubject').value=subject().id;saveDB()}
function newSubject(){const name=prompt('Nhập tên môn học mới:');if(!name?.trim())return;const s=makeSubject(uid(),name.trim());db.subjects.push(s);db.currentSubject=s.id;fillSubjectSelect();renderSubject();selectSubject();saveDB()}
function renameSubject(){const s=subject();const name=prompt('Tên môn học:',s.name);if(name?.trim()){s.name=name.trim();fillSubjectSelect();saveDB()}}
function deleteSubject(){if(db.subjects.length===1)return toast('Phải giữ ít nhất một môn học.');const s=subject();if(!confirm('Xóa cấu hình môn '+s.name+'? Dữ liệu bài học/ma trận cũ không tự động bị xóa.'))return;db.subjects=db.subjects.filter(x=>x.id!==s.id);db.currentSubject=db.subjects[0].id;fillSubjectSelect();renderSubject();saveDB()}
function renderSubject(){const s=subject();$('typeList').innerHTML=s.types.map((t,i)=>`<div class="row between" style="padding:6px 0;border-bottom:1px solid #eef2f6"><label class="checkrow" style="margin:0"><input type="checkbox" ${t.enabled?'checked':''} onchange="toggleType('${t.id}',this.checked)"><span>${esc(t.name)}</span></label><button class="small danger" onclick="removeType('${t.id}')">Xóa</button></div>`).join('');$('levelRows').innerHTML=s.levels.map((l,i)=>`<tr><td><input value="${esc(l.code)}" onchange="editLevel(${i},'code',this.value)"></td><td><input value="${esc(l.name)}" onchange="editLevel(${i},'name',this.value)"></td><td><input value="${esc(l.note)}" onchange="editLevel(${i},'note',this.value)"></td><td><button class="danger" onclick="removeLevel(${i})">Xóa</button></td></tr>`).join('');s.distribution=s.distribution||[30,20,20,30];s.distribution.forEach((v,i)=>{if($('pct'+i))$('pct'+i).value=v;});}
function toggleType(id,v){const t=subject().types.find(x=>x.id===id);if(t)t.enabled=v;saveDB()}
function removeType(id){subject().types=subject().types.filter(x=>x.id!==id);renderSubject();saveDB()}
function addQuestionType(){const name=val('newType').trim();if(!name)return;subject().types.push({id:uid(),name,enabled:true});$('newType').value='';renderSubject();saveDB()}
function editLevel(i,k,v){subject().levels[i][k]=v;saveDB()}
function addLevel(){const s=subject();if(s.levels.length>=32)return toast('Đã đạt giới hạn 32 mức độ.');const code=val('levelCode').trim(),name=val('levelName').trim();if(!code||!name)return toast('Nhập mã và tên mức độ.');s.levels.push({code,name,note:val('levelNote')});['levelCode','levelName','levelNote'].forEach(x=>$(x).value='');renderSubject();saveDB()}
function removeLevel(i){if(subject().levels.length<=1)return toast('Phải có ít nhất một mức độ.');subject().levels.splice(i,1);renderSubject();saveDB()}
function saveSubjectConfig(){const dist=[0,1,2,3].map(i=>Number(val('pct'+i)||0));if(dist.reduce((a,b)=>a+b,0)!==100)return toast('Tổng tỉ lệ dạng câu hỏi phải bằng 100%.');subject().distribution=dist;saveDB();toast('Đã lưu cấu hình riêng cho môn '+subject().name+'.')}
// CURRICULUM TREE
function chaptersFor(grade,term){const rows=db.lessons.filter(x=>Number(x.grade)===Number(grade)&&(!x.subject||x.subject===subject().name)&&(term==='all'||String(x.term||x.volume)===String(term)));const map=new Map();rows.forEach(l=>{if(!map.has(l.chapter))map.set(l.chapter,[]);map.get(l.chapter).push(l)});return [...map.entries()]}
function renderCurriculum(){const g=val('curGrade')||'6',t=val('curTerm')||'all';const rows=chaptersFor(g,t);$('curriculumTree').innerHTML=rows.map(([ch,ls])=>`<details open><summary>${esc(ch)} <span class="badge">${ls.length} bài</span> <button onclick="event.preventDefault();editChapter('${encodeURIComponent(ch)}','${g}','${ls[0]?.volume||ls[0]?.term||1}')">Sửa chương</button></summary>${ls.map(l=>`<div class="treeitem"><span class="grow" onclick="editLesson('${l.id}')">${esc(l.lesson)}</span><span class="muted small">${esc(l.page||'')}${l.sourceStatus==='secondary-reference'?' · tham chiếu':''}</span><button onclick="editLesson('${l.id}')">Sửa</button><button class="danger" onclick="removeLesson('${l.id}')">Xóa</button></div>`).join('')}</details>`).join('')||'<p class="muted">Chưa có bài học ở khối/tập này. Nạp mục lục SGK hoặc chọn môn/khối khác.</p>';const info=db.subjectCatalog?.[subject().id+':'+g];if($('curriculumStatusNote')){$('curriculumStatusNote').innerHTML=`${esc(info?.tocStatusText||`${subject().name} ${g}: dữ liệu do giáo viên nhập hoặc chưa có mục lục tham chiếu được nạp.`)}${info?.sourceUrl?`<br><a href=\"${esc(info.sourceUrl)}\" target=\"_blank\" rel=\"noopener\">Mở mục lục sách tham chiếu</a>`:''}`;}}
function clearCurForm(){$('curEditId').value='';$('curKind').value='lesson';$('curChapter').value='';$('curLesson').value='';$('curSeq').value='';$('curPage').value='';$('curNotes').value='';$('curEditorTitle').textContent='Thêm / chỉnh sửa chương, bài'}
function editLesson(id){const l=db.lessons.find(x=>x.id===id);if(!l)return;$('curEditId').value=id;$('curKind').value='lesson';$('curEditTerm').value=l.term||l.volume||1;$('curChapter').value=l.chapter;$('curLesson').value=l.lesson;$('curSeq').value=l.sequence||'';$('curPage').value=l.page||'';$('curNotes').value=l.notes||'';$('curEditorTitle').textContent='Chỉnh sửa bài học';}
function editChapter(encoded,g,term){const old=decodeURIComponent(encoded);$('curEditId').value='chapter:'+encodeURIComponent(old);$('curKind').value='chapter';$('curEditTerm').value=term;$('curChapter').value=old;$('curLesson').value='';$('curSeq').value='';$('curPage').value='';$('curNotes').value='';$('curEditorTitle').textContent='Chỉnh sửa tên chương (áp dụng cho các bài trong chương)';}
function saveCurriculumItem(){const id=val('curEditId'),g=Number(val('curGrade')),term=Number(val('curEditTerm')),chapter=val('curChapter').trim(),lesson=val('curLesson').trim();if(!chapter)return toast('Nhập tên chương.');if(val('curKind')==='chapter'){const old=id.startsWith('chapter:')?decodeURIComponent(id.slice(8)):'';if(old){db.lessons.filter(x=>Number(x.grade)===g&&String(x.term||x.volume)===String(term)&&x.chapter===old).forEach(x=>x.chapter=chapter);saveDB();renderCurriculum();toast('Đã đổi tên chương trong toàn bộ bài học liên quan.');}else{const name=prompt('Nhập tên bài đầu tiên để tạo chương mới (hoặc để trống để hủy):');if(name?.trim()){db.lessons.push({id:uid(),grade:g,subject:subject().name,book:'Kết nối tri thức với cuộc sống',volume:term,term,chapter,lesson:name.trim(),sequence:1,page:'',notes:'Chương mới tạo',source:'Giáo viên tạo'});saveDB();renderCurriculum();}}return;}if(!lesson)return toast('Nhập tên bài học.');const obj={id:id||uid(),grade:g,subject:subject().name,book:'Kết nối tri thức với cuộc sống',volume:term,term,chapter,lesson,sequence:Number(val('curSeq'))||0,page:val('curPage'),notes:val('curNotes'),source:'Giáo viên cập nhật'};if(id){const i=db.lessons.findIndex(x=>x.id===id);if(i>=0)db.lessons[i]=obj;}else db.lessons.push(obj);saveDB();renderCurriculum();clearCurForm();}
function removeLesson(id){if(!confirm('Xóa bài học này? YCCĐ đã liên kết cần được kiểm tra lại.'))return;db.lessons=db.lessons.filter(x=>x.id!==id);saveDB();renderCurriculum()}
function deleteCurriculumItem(){const id=val('curEditId');if(id.startsWith('chapter:')){const old=decodeURIComponent(id.slice(8));if(!confirm('Xóa toàn bộ các bài thuộc chương '+old+'?'))return;db.lessons=db.lessons.filter(x=>!(Number(x.grade)===Number(val('curGrade'))&&String(x.term||x.volume)===String(val('curEditTerm'))&&x.chapter===old));saveDB();renderCurriculum();clearCurForm();}else if(id)removeLesson(id);else toast('Chọn chương hoặc bài học cần xóa.')}
// YCCD
function renderYccd(){
 const g=Number(val('yGrade')||6),q=(val('ySearch')||'').toLowerCase();
 const rows=db.yccds.filter(y=>Number(y.grade)===g&&(!y.subject||y.subject===subject().name)&&(!q||[y.strand,y.topic,y.unit,...(y.requirements||[])].join(' ').toLowerCase().includes(q)));
 const info=db.subjectCatalog?.[subject().id+':'+g];
 if($('yccdStatusNote')){const note=info?.officialYccdProgramStatusText||info?.yccdStatusText||`Chưa có YCCĐ đã xác minh cho ${subject().name} lớp ${g}.`;const links=[info?.officialYccdProgramUrl?`<a href=\"${esc(info.officialYccdProgramUrl)}\" target=\"_blank\" rel=\"noopener\">Mở chương trình môn học (TT32/2018)</a>`:'',info?.officialAmendmentUrl?`<a href=\"${esc(info.officialAmendmentUrl)}\" target=\"_blank\" rel=\"noopener\">Mở văn bản sửa đổi TT17/2025</a>`:''].filter(Boolean).join(' · ');$('yccdStatusNote').innerHTML=`${esc(note)}${links?`<br>${links}`:''}${rows.length?`<br>Hiện có ${rows.length} dòng YCCĐ trong dữ liệu; vui lòng đối chiếu nguồn trước khi lập ma trận.`:''}`;}
 rows.forEach(y=>{y.strand=inferYccdStrand(y)});
 const strands=[...new Set(rows.map(y=>y.strand||'Chưa phân mạch'))].sort((a,b)=>subject().name==='Toán'?['Số và Đại số','Hình học và Đo lường','Thống kê và Xác suất','Chưa phân mạch'].indexOf(a)-['Số và Đại số','Hình học và Đo lường','Thống kê và Xác suất','Chưa phân mạch'].indexOf(b):a.localeCompare(b,'vi'));
 $('yccdTree').innerHTML=strands.map(s=>`<details open><summary><b>${esc(s)}</b> <span class="badge">${rows.filter(y=>y.strand===s).length} đơn vị</span> <button type="button" onclick="event.preventDefault();editYccdStrand('${esc(s)}')">Sửa mạch</button> <button type="button" onclick="event.preventDefault();addYccdTopicFor('','${esc(s)}')">+ Chủ đề</button></summary>
 ${[...new Set(rows.filter(y=>y.strand===s).map(y=>y.topic||'Chưa phân chủ đề'))].sort((a,b)=>a.localeCompare(b,'vi')).map(t=>`<details open><summary>${esc(t)} <button type="button" onclick="event.preventDefault();editYccdTopicBranch('${esc(t)}','${esc(s)}')">Sửa</button> <button class="danger" type="button" onclick="event.preventDefault();deleteYccdTopicBranch('${esc(t)}','${esc(s)}')">Xóa</button> <button type="button" onclick="event.preventDefault();addYccdUnitFor('${esc(rows.find(y=>y.strand===s&&y.topic===t)?.chapterLink||'')}','${esc(t)}','${esc(s)}')">+ Đơn vị</button></summary>
 ${rows.filter(y=>y.strand===s&&y.topic===t).map(y=>`<details class="treeitem"><summary class="grow">${esc(y.unit)} <span class="badge">${(y.requirements||[]).length} YCCĐ</span> <button type="button" onclick="event.preventDefault();editYccd('${y.id}')">Sửa</button> <button class="danger" type="button" onclick="event.preventDefault();removeYccd('${y.id}')">Xóa</button></summary>
 <div class="small" style="padding:6px 8px;border-top:1px solid #edf1f5"><div class="grid g2"><div><label>Mạch kiến thức</label><input value="${esc(y.strand)}" onchange="updateYccdField('${y.id}','strand',this.value)"></div><div><label>Chủ đề</label><input value="${esc(y.topic||'')}" onchange="updateYccdField('${y.id}','topic',this.value)"></div></div>
 ${(y.requirements||[]).map((r,i)=>`<div class="row" style="gap:6px;padding:4px 0;border-top:1px solid #edf1f5"><span class="muted">${i+1}.</span><input class="grow" value="${esc(r)}" id="yb_${y.id}_${i}"><button onclick="updateYccdBullet('${y.id}',${i},$('yb_${y.id}_${i}').value)">Lưu dòng</button><button class="danger" onclick="deleteYccdBullet('${y.id}',${i})">Xóa</button></div>`).join('')}
 <button onclick="addYccdBullet('${y.id}')">+ Thêm gạch đầu dòng</button></div></details>`).join('')}</details>`).join('')}</details>`).join('')||'<p class="muted">Không có kết quả.</p>';
}

function updateYccdField(id,field,value){const y=db.yccds.find(x=>x.id===id);if(!y)return;if(!value.trim())return toast('Nội dung không được để trống.');const old=y[field];if(field==='strand'){db.yccds.filter(x=>Number(x.grade)===Number(y.grade)&&x.strand===old&&(!x.subject||x.subject===subject().name)).forEach(x=>x.strand=value.trim());}else if(field==='topic'){db.yccds.filter(x=>Number(x.grade)===Number(y.grade)&&x.strand===y.strand&&x.topic===old&&(!x.subject||x.subject===subject().name)).forEach(x=>x.topic=value.trim());db.matrices.forEach(m=>(m.rows||[]).forEach(r=>{if(r.yccdId===id)r.topic=value.trim();}));}else y[field]=value.trim();saveDB();renderYccd();renderMxConfigTree();renderMatrices();toast('Đã cập nhật '+(field==='strand'?'mạch kiến thức':'chủ đề')+' cho nhánh liên quan.');}
function updateYccdBullet(id,i,value){const y=db.yccds.find(x=>x.id===id);if(!y||!value.trim())return toast('YCCĐ không được để trống.');const old=y.requirements[i];y.requirements[i]=value.trim();db.matrices.forEach(m=>(m.rows||[]).forEach(r=>{if(r.yccdId===id&&r.yccd===old)r.yccd=value.trim();}));saveDB();renderYccd();renderMxConfigTree();renderMatrices();toast('Đã lưu YCCĐ và đồng bộ dòng ma trận liên kết.');}
function editYccdTopic(id){editYccd(id);$('yTopic').focus();$('yTopic').scrollIntoView({behavior:'smooth',block:'center'});toast('Sửa tên chủ đề ở khung bên phải rồi bấm Lưu YCCĐ.');}

function editYccdBullet(id,i){const y=db.yccds.find(x=>x.id===id);if(!y)return;renderYccd();const el=$('yb_'+id+'_'+i);if(el){el.focus();el.select();toast('Sửa trực tiếp nội dung dòng rồi bấm Lưu dòng.');}}
function deleteYccdBullet(id,i){const y=db.yccds.find(x=>x.id===id);if(!y||!confirm('Xóa gạch đầu dòng YCCĐ này?'))return;y.requirements.splice(i,1);saveDB();renderYccd();editYccd(id)}
function addYccdBullet(id){const y=db.yccds.find(x=>x.id===id);if(!y)return;y.requirements.push('Yêu cầu cần đạt mới');saveDB();renderYccd();const i=y.requirements.length-1;const el=$('yb_'+id+'_'+i);if(el){el.focus();el.select();}toast('Đã thêm dòng; chỉnh sửa nội dung rồi bấm Lưu dòng.');}
function fillYLinks(){const g=Number(val('yGrade')||6);const chapters=[...new Set(db.lessons.filter(l=>Number(l.grade)===g&&(!l.subject||l.subject===subject().name)).map(l=>l.chapter))];$('yChapterLink').innerHTML='<option value="">Chưa liên kết</option>'+chapters.map(c=>`<option>${esc(c)}</option>`).join('');fillYLessonLinks();}
function fillYLessonLinks(){const ch=val('yChapterLink'),g=Number(val('yGrade')||6);$('yLessonLink').innerHTML='<option value="">Chưa liên kết</option>'+db.lessons.filter(l=>Number(l.grade)===g&&(!l.subject||l.subject===subject().name)&&(!ch||l.chapter===ch)).map(l=>`<option value="${l.id}">${esc(l.lesson)}</option>`).join('')}
function addYccdStrand(){const strand=prompt('Tên mạch kiến thức mới:',subject().name==='Toán'?'Số và Đại số':'Chưa phân mạch');if(!strand?.trim())return;$('yStrand').value=strand.trim();$('yTopic').value='';$('yUnit').value='';$('yRequirements').value='';$('yEditId').value='';toast('Nhập chủ đề, đơn vị kiến thức và YCCĐ rồi bấm Lưu YCCĐ.');}
function addYccdTopicFor(chapter,strand){if($('yGrade')&&$('mxGrade'))$('yGrade').value=$('mxGrade').value;const inferred=strand||db.yccds.find(y=>chapter&&chapterForYccd(y)===chapter&&(!y.subject||y.subject===subject().name))?.strand||(subject().name==='Toán'?'Số và Đại số':'Chưa phân mạch');const topic=prompt('Tên chủ đề mới:');if(!topic?.trim())return;$('yEditId').value='';$('yStrand').value=inferred;$('yTopic').value=topic.trim();$('yUnit').value='';$('yRequirements').value='';fillYLinks();$('yChapterLink').value=chapter||'';toast('Nhập đơn vị kiến thức và YCCĐ ở khung bên phải.');}
function addYccdUnitFor(chapter,topic,strand){if($('yGrade')&&$('mxGrade'))$('yGrade').value=$('mxGrade').value;const inferred=strand||db.yccds.find(y=>(y.topic||'')===topic&&(y.chapterLink===chapter||chapterForYccd(y)===chapter)&&(!y.subject||y.subject===subject().name))?.strand||(subject().name==='Toán'?'Số và Đại số':'Chưa phân mạch');$('yEditId').value='';$('yStrand').value=inferred;$('yTopic').value=topic||'';$('yUnit').value='';$('yRequirements').value='';fillYLinks();$('yChapterLink').value=chapter||'';fillYLessonLinks();toast('Nhập tên đơn vị, chọn bài học liên kết và nhập YCCĐ.');}
function addYccdUnit(){const strand=prompt('Mạch kiến thức:',subject().name==='Toán'?'Số và Đại số':'Chưa phân mạch');if(!strand?.trim())return;const topic=prompt('Chủ đề:');if(!topic?.trim())return;$('yEditId').value='';$('yStrand').value=strand.trim();$('yTopic').value=topic.trim();$('yUnit').value='';$('yRequirements').value='';fillYLinks();toast('Nhập đơn vị kiến thức, liên kết chương/bài và YCCĐ rồi bấm Lưu.');}
function editYccdStrand(oldName){const name=prompt('Sửa tên mạch kiến thức:',oldName);if(!name?.trim()||name.trim()===oldName)return;db.yccds.filter(y=>Number(y.grade)===Number(val('yGrade'))&&y.strand===oldName&&(!y.subject||y.subject===subject().name)).forEach(y=>y.strand=name.trim());saveDB();renderYccd();renderMxConfigTree();toast('Đã đổi tên mạch và cập nhật toàn bộ đơn vị thuộc mạch.');}
function editYccdTopicBranch(oldName,strand){const name=prompt('Sửa tên chủ đề:',oldName);if(!name?.trim()||name.trim()===oldName)return;db.yccds.filter(y=>Number(y.grade)===Number(val('yGrade'))&&y.strand===strand&&y.topic===oldName&&(!y.subject||y.subject===subject().name)).forEach(y=>y.topic=name.trim());saveDB();renderYccd();renderMxConfigTree();toast('Đã đổi tên chủ đề và cập nhật các đơn vị liên quan.');}
function deleteYccdTopicBranch(oldName,strand){if(!confirm('Xóa chủ đề và toàn bộ đơn vị/YCCĐ thuộc chủ đề này?'))return;const ids=db.yccds.filter(y=>Number(y.grade)===Number(val('yGrade'))&&y.strand===strand&&y.topic===oldName&&(!y.subject||y.subject===subject().name)).map(y=>y.id);db.yccds=db.yccds.filter(y=>!ids.includes(y.id));db.matrices.forEach(m=>{m.rows=(m.rows||[]).filter(r=>!ids.includes(r.yccdId));m.selectedYccd=(m.selectedYccd||[]).filter(x=>!ids.includes(x))});saveDB();renderYccd();renderMxConfigTree();toast('Đã xóa chủ đề và các đơn vị liên quan.');}
function editYccd(id){const y=db.yccds.find(x=>x.id===id);if(!y)return;$('yEditId').value=id;$('yStrand').value=y.strand||'';$('yTopic').value=y.topic||'';$('yUnit').value=y.unit||'';$('ySource').value=y.source||'';$('yRequirements').value=(y.requirements||[]).map(x=>'– '+x).join('\n');fillYLinks();$('yChapterLink').value=y.chapterLink||'';fillYLessonLinks();$('yLessonLink').value=y.lessonLink||'';}
function clearYForm(){['yEditId','yStrand','yTopic','yUnit','ySource','yRequirements'].forEach(x=>$(x).value='');fillYLinks()}
function saveYccd(){const id=val('yEditId'),g=Number(val('yGrade')),req=val('yRequirements').split(/\r?\n/).map(x=>x.replace(/^\s*[–-]\s*/, '').trim()).filter(Boolean);if(!val('yUnit').trim()||!req.length)return toast('Cần nhập đơn vị kiến thức và ít nhất một YCCĐ.');const y={id:id||uid(),subject:subject().name,grade:g,strand:val('yStrand'),topic:val('yTopic'),unit:val('yUnit'),requirements:req,source:val('ySource'),chapterLink:val('yChapterLink'),lessonLink:val('yLessonLink'),reviewStatus:'Giáo viên đã cập nhật'};const i=db.yccds.findIndex(x=>x.id===id);if(i>=0)db.yccds[i]=y;else db.yccds.push(y);saveDB();renderYccd();renderMxConfigTree();clearYForm()}
function removeYccd(id){if(!confirm('Xóa đơn vị YCCĐ?'))return;db.yccds=db.yccds.filter(x=>x.id!==id);db.matrices.forEach(m=>{m.rows=(m.rows||[]).filter(r=>r.yccdId!==id);m.selectedYccd=(m.selectedYccd||[]).filter(x=>x!==id)});saveDB();renderYccd();renderMxConfigTree()}
function deleteYccd(){const id=val('yEditId');if(id)removeYccd(id);else toast('Chọn đơn vị YCCĐ cần xóa.')}
// MATRIX CONFIG / BUILDER
function renderMxConfigTree(){
 const g=Number(val('mxGrade')||6), rows=db.yccds.filter(y=>Number(y.grade)===g&&(!y.subject||y.subject===subject().name));
 const selected=new Set((db.matrices.find(m=>m.id===currentMatrixId&&Number(m.grade)===g)?.selectedYccd)||[]);
 const chapters=sortedChapterNames(rows.map(chapterForYccd));
 $('mxConfigTree').innerHTML=chapters.map(ch=>{
  const cr=rows.filter(y=>chapterForYccd(y)===ch);
  const topics=[...new Set(cr.map(y=>y.topic||'Chưa phân chủ đề'))].sort((a,b)=>a.localeCompare(b,'vi'));
  const topicHtml=topics.map(topic=>{
   const tr=cr.filter(y=>(y.topic||'Chưa phân chủ đề')===topic);
   return `<details open class="tree-branch"><summary><label class="checkrow"><input type="checkbox" onchange="toggleMxBranch('${esc(ch)}','${esc(topic)}',this.checked)"><b>${esc(topic)}</b></label><span class="badge">${tr.length} đơn vị</span><button type="button" onclick="event.preventDefault();addYccdUnitFor('${esc(ch)}','${esc(topic)}')">+ Đơn vị</button></summary>
   ${tr.map(y=>`<div class="treeitem"><label class="checkrow grow"><input type="checkbox" class="mxPick" value="${esc(y.id)}" data-chapter="${esc(ch)}" data-topic="${esc(topic)}" ${selected.has(y.id)?'checked':''}>${esc(y.unit)}</label><span class="muted small">${(y.requirements||[]).length} YCCĐ</span></div>`).join('')}</details>`;
  }).join('');
  return `<details open><summary><label class="checkrow"><input type="checkbox" onchange="toggleMxChapter('${esc(ch)}',this.checked)"><b>${esc(ch)}</b></label><span class="badge">${cr.length} đơn vị</span><button type="button" onclick="event.preventDefault();addYccdTopicFor('${esc(ch)}')">+ Chủ đề</button></summary>${topicHtml}</details>`;
 }).join('')||'<p class="muted">Chưa có YCCĐ cho khối này. Hãy thêm YCCĐ hoặc kiểm tra khối/môn học.</p>';
}
function toggleMxChapter(ch,v){document.querySelectorAll('.mxPick').forEach(x=>{if(x.dataset.chapter===ch)x.checked=v})}
function toggleMxBranch(ch,topic,v){document.querySelectorAll('.mxPick').forEach(x=>{if(x.dataset.chapter===ch&&x.dataset.topic===topic)x.checked=v})}
function toggleChapterGroup(ch,v){toggleMxChapter(ch,v)}

function createMatrixConfig(){
 const name=val('mxName').trim();if(!name)return toast('Nhập tên ma trận.');
 const g=Number(val('mxGrade'));
 const picked=[...document.querySelectorAll('.mxPick:checked')].map(x=>x.value);
 if(!picked.length)return toast('Chọn ít nhất một đơn vị YCCĐ trong cây chương/chủ đề.');
 const dist=[0,1,2,3].map(i=>Number(val('mxPct'+i)||0));
 if(dist.reduce((a,b)=>a+b,0)!==100)return toast('Tổng tỉ lệ 4 phần phải bằng 100%.');
 const enabledTypes=subject().types.filter(t=>t.enabled),coreOrder=['Trắc nghiệm nhiều lựa chọn','Trắc nghiệm đúng / sai','Trắc nghiệm trả lời ngắn','Tự luận'];
 const typeDefs=[...coreOrder.filter(n=>enabledTypes.some(t=>t.name===n)),...enabledTypes.map(t=>t.name).filter(n=>!coreOrder.includes(n))];
 if(!typeDefs.length)return toast('Hãy bật ít nhất một dạng câu hỏi trong cấu hình môn.');
 const existing=db.matrices.find(x=>x.name===name&&Number(x.grade)===g&&(!x.subject||x.subject===subject().name));
 let rows=[];
 picked.forEach(id=>{
  const y=db.yccds.find(x=>x.id===id);if(!y)return;
  const linkedLesson=lessonForYccd(y),chapter=chapterForYccd(y);
  (y.requirements||[]).forEach(req=>['Biết','Hiểu','Vận dụng'].forEach(level=>{
   rows.push({id:uid(),yccdId:y.id,chapter,topic:y.topic||'',unit:y.unit||linkedLesson?.lesson||'',lessonId:y.lessonLink||'',yccd:req,level,types:typeDefs.map(()=>({count:0,items:0,score:0})),competency:subject().id==='math'?'TD':''});
  }));
 });
 let m;
 if(existing&&confirm('Đã có ma trận cùng tên. OK: cập nhật cấu hình và YCCĐ, đồng thời giữ phân bổ số câu/điểm của các dòng khớp. Cancel: tạo ma trận mới.')){
  const oldRows=existing.rows||[];
  rows=rows.map(nr=>{const old=oldRows.find(or=>or.yccdId===nr.yccdId&&or.yccd===nr.yccd&&or.level===nr.level);return old?{...nr,id:old.id,types:typeDefs.map(t=>{const oi=(existing.typeDefs||[]).indexOf(t);return oi>=0&&old.types?.[oi]?{...old.types[oi]}:{count:0,items:0,score:0}}),competency:old.competency||(subject().id==='math'?'TD':'')}:nr;});
  m=existing;m.rows=rows;m.typeDefs=typeDefs;m.selectedYccd=picked;m.distribution=dist;m.updated=new Date().toISOString();
 }else{
  const finalName=existing?name+' – Bản '+new Date().toLocaleString('vi-VN'):name;
  m={id:uid(),subject:subject().name,name:finalName,grade:g,type:val('mxType'),time:Number(val('mxTime')||90),total:Number(val('mxTotal')||10),topicDisplay:val('mxTopicDisplay'),unitDisplay:val('mxUnitDisplay'),template:val('mxTemplate'),distribution:dist,typeDefs,selectedYccd:picked,rows,created:new Date().toISOString(),updated:new Date().toISOString()};
  db.matrices.push(m);
 }
 currentMatrixId=m.id;db.lastOpenedMatrixId=m.id;saveDB();fillMatrixSelects();loadMatrix(m.id);renderSavedMatrices();toast('Đã tạo/cập nhật ma trận. YCCĐ đã liên kết với chương, chủ đề và bài học.');
}

function loadMatrix(id){const m=db.matrices.find(x=>x.id===id);if(!m)return;currentMatrixId=id;db.lastOpenedMatrixId=id;$('mxName').value=m.name;$('mxGrade').value=m.grade;$('mxType').value=m.type;$('mxTime').value=m.time;$('mxTotal').value=m.total;$('mxTopicDisplay').value=m.topicDisplay||'chapter';$('mxUnitDisplay').value=m.unitDisplay||'unit';$('mxTemplate').value=m.template||'CV 7991 – ma trận';$('matrixBuildTitle').textContent=m.name+' · '+(m.subject||subject().name)+' '+m.grade;drawMatrix();renderSpec();document.querySelector('[data-tab="mxbuild"]').click();}
function currentMatrix(){return db.matrices.find(m=>m.id===currentMatrixId&&(!m.subject||m.subject===subject().name))||db.matrices.find(m=>m.id===db.lastOpenedMatrixId&&(!m.subject||m.subject===subject().name))||db.matrices.find(m=>(m.subject||'Toán')===subject().name)||null}
function drawMatrix(){const m=currentMatrix();if(!m)return;sortMatrixRowsByChapter(m);m.typeDefs=m.typeDefs||['Trắc nghiệm nhiều lựa chọn','Trắc nghiệm đúng / sai','Trắc nghiệm trả lời ngắn','Tự luận'];m.rows.forEach(r=>{if(!Array.isArray(r.types)){r.types=m.typeDefs.map(()=>({count:0,items:0,score:0}));const idx=m.typeDefs.findIndex(t=>t.toLowerCase().includes(String(r.kind||'').toLowerCase())||String(r.kind||'').toLowerCase().includes(t.toLowerCase()));r.types[Math.max(0,idx)]={count:Number(r.q||0),items:Number(r.i||0),score:Number(r.score||0)};}while(r.types.length<m.typeDefs.length)r.types.push({count:0,items:0,score:0});});$('matrixHead').innerHTML='<tr><th>Chủ đề / Chương</th><th>Đơn vị kiến thức & YCCĐ</th><th>Mức độ</th>'+m.typeDefs.map(t=>`<th>${esc(t)}<br>Số câu / điểm${t.toLowerCase().includes('đúng')?'/ số ý':''}</th>`).join('')+'<th>Tổng điểm</th><th></th></tr>';$('matrixBody').innerHTML=m.rows.map((r,i)=>`<tr><td>${esc(m.topicDisplay==='topic'?r.topic:r.chapter)}</td><td><b>${esc(m.unitDisplay==='lesson'?(db.lessons.find(l=>l.id===db.yccds.find(y=>y.id===r.yccdId)?.lessonLink)?.lesson||r.unit):r.unit)}</b><br><span class="small">${esc(r.yccd)}</span></td><td><select onchange="setMatrixLevel('${r.id}',this.value)">${subject().levels.map(l=>`<option ${l.name===r.level?'selected':''}>${esc(l.name)}</option>`).join('')}</select></td>${m.typeDefs.map((t,ti)=>`<td><div class="row"><input type="number" min="0" step="1" style="width:62px" value="${r.types[ti].count||0}" onchange="setMatrixType('${r.id}',${ti},'count',this.value)" title="Số câu"><input type="number" min="0" step="0.25" style="width:72px" value="${r.types[ti].score||0}" onchange="setMatrixType('${r.id}',${ti},'score',this.value)" title="Điểm"></div>${t.toLowerCase().includes('đúng')?`<label class="small">Số ý</label><input type="number" style="width:62px" value="${r.types[ti].items||0}" onchange="setMatrixType('${r.id}',${ti},'items',this.value)">`:''}</td>`).join('')}<td>${formatPointVi(rowScore(r))}</td><td><button class="danger" onclick="deleteMatrixRow('${r.id}')">Xóa</button></td></tr>`).join('');calcMatrixTotals();}
function normalizeQuestionType(value){
 const raw=String(value||'').trim();
 const key=raw.replace(/[đĐ]/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[–—]/g,'-').replace(/\s+/g,' ');
 if(/^(tn4|tnnlc|nhieu lua chon|nhieu phuong an|trac nghiem nhieu lua chon|trac nghiem nhieu phuong an)$/.test(key))return 'Trắc nghiệm nhiều lựa chọn';
 if(/^(ds|tnds|dung sai|dung - sai|trac nghiem dung sai|trac nghiem dung - sai)$/.test(key))return 'Trắc nghiệm đúng / sai';
 if(/^(tln|tntln|tra loi ngan|trac nghiem tra loi ngan)$/.test(key))return 'Trắc nghiệm trả lời ngắn';
 if(/^(gc|tngc|ghep cot|ghep doi|trac nghiem ghep cot|trac nghiem ghep doi)$/.test(key))return 'Trắc nghiệm ghép cột';
 if(/^(sx|tnsx|sap xep|trac nghiem sap xep)$/.test(key))return 'Trắc nghiệm sắp xếp';
 if(/^(tl|tu luan)$/.test(key))return 'Tự luận';
 if(/dung.*sai/.test(key))return 'Trắc nghiệm đúng / sai';
 if(/tra loi ngan/.test(key))return 'Trắc nghiệm trả lời ngắn';
 if(/ghep/.test(key))return 'Trắc nghiệm ghép cột';
 if(/sap xep/.test(key))return 'Trắc nghiệm sắp xếp';
 if(/tu luan/.test(key))return 'Tự luận';
 if(/nhieu lua chon|nhieu phuong an/.test(key))return 'Trắc nghiệm nhiều lựa chọn';
 return raw;
}
function normalizeQuestionLevel(value){
 const k=String(value||'').replace(/[đĐ]/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 if(/^(b|biet|nhan biet)$/.test(k))return 'Biết';
 if(/^(h|hieu|thong hieu)$/.test(k))return 'Hiểu';
 if(/^(vc|vd|van dung|ap dung)$/.test(k))return 'Vận dụng';
 return String(value||'').trim();
}
function matrixQuestionPoint(row,typeIndex,questionIndex,typeName){
 const target=row?.types?.[typeIndex]||{};const count=Math.max(1,Number(target.count||1));
 if(normalizeQuestionType(typeName)==='Tự luận'&&Array.isArray(target.questionPoints))return Number(target.questionPoints[questionIndex]??(target.score/count));
 return Number(target.score||0)/count;
}
function rowScore(r){return (r.types||[]).reduce((a,t)=>a+Number(t.score||0),0)}
function setMatrixLevel(id,v){const r=currentMatrix().rows.find(x=>x.id===id);r.level=v;saveDB();}
function setMatrixType(id,t,k,v){const r=currentMatrix().rows.find(x=>x.id===id);r.types[t][k]=Number(v)||0;calcMatrixTotals();saveDB();}
function deleteMatrixRow(id){currentMatrix().rows=currentMatrix().rows.filter(x=>x.id!==id);drawMatrix();saveDB()}
function addMatrixRow(){const m=currentMatrix();if(!m)return toast('Chọn ma trận trước.');const y=db.yccds.find(x=>Number(x.grade)===Number(m.grade)&&(!x.subject||x.subject===subject().name));if(!y)return;const req=prompt('Nhập YCCĐ mới:');if(!req)return;m.rows.push({id:uid(),yccdId:y.id,chapter:y.chapterLink||y.topic,topic:y.topic,unit:y.unit,yccd:req,level:subject().levels[0].name,types:(m.typeDefs||subject().types.filter(t=>t.enabled).map(t=>t.name)).map(()=>({count:0,items:0,score:0})),competency:subject().id==='math'?'TD':''});drawMatrix();saveDB()}
function calcMatrixTotals(){const m=currentMatrix();if(!m)return;const totals=(m.typeDefs||[]).map((_,t)=>m.rows.reduce((a,r)=>a+Number(r.types[t]?.score||0),0));const total=totals.reduce((a,b)=>a+b,0);const q=m.rows.reduce((a,r)=>a+r.types.reduce((x,t)=>x+Number(t.count||0),0),0);const pct=totals.map(x=>total?x/total*100:0);const levelTotals=['Biết','Hiểu','Vận dụng'].map(lv=>{const rs=m.rows.filter(r=>r.level===lv);return `${lv}: ${rs.reduce((a,r)=>a+r.types.reduce((z,t)=>z+Number(t.count||0),0),0)} câu / ${formatPointVi(rs.reduce((a,r)=>a+rowScore(r),0))} điểm`;});$('matrixTotals').innerHTML=`<b>Tổng số câu:</b> ${q} &nbsp; <b>Tổng điểm phân bổ:</b> ${formatPointVi(total)} / ${m.total} &nbsp; <b>Tỉ lệ thang điểm:</b> ${m.total?((total/m.total)*100).toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1}):'0,0'}%<br>${m.typeDefs.map((n,i)=>`${esc(n)}: ${formatPointVi(totals[i])} điểm (${pct[i].toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1})}%)`).join(' · ')}<br>${levelTotals.join(' · ')}<br><span class="${Math.abs(total-m.total)<.001?'good':'bad'}">${Math.abs(total-m.total)<.001?'Đạt tổng điểm.':'Chưa khớp thang điểm; cần điều chỉnh.'}</span>`;}

function romanValue(s){const m=String(s||'').match(/(?:Chương|CHƯƠNG)\s+([IVXLCDM]+)/i);if(!m)return 999;const map={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};let total=0,prev=0;for(const c of m[1].toUpperCase().split('').reverse()){const v=map[c]||0;total+=v<prev?-v:v;prev=Math.max(prev,v);}return total;}
function lessonsForYccd(y){const ids=[...(Array.isArray(y?.lessonLinks)?y.lessonLinks:[]),y?.lessonLink].filter(Boolean),seen=new Set();return ids.map(id=>db.lessons.find(l=>l.id===id)).filter(l=>l&&Number(l.grade)===Number(y.grade)&&!seen.has(l.id)&&seen.add(l.id));}
function lessonForYccd(y){return lessonsForYccd(y)[0]||null;}
function isFormalChapterLesson(l){if(!l)return false;if(l.hasFormalChapter===true)return true;if(l.hasFormalChapter===false)return false;return /^\s*chương\s+(?:[ivxlcdm]+|\d+)\b/i.test(String(l.chapter||''));}
function formalChapterNamesForYccd(y){const subjectName=y?.subject||db.subjects.find(x=>x.id===y?.subjectId)?.name||subject().name;const subjectId=y?.subjectId||db.subjects.find(x=>x.name===subjectName)?.id;const lessons=(db.lessons||[]).filter(l=>(l.subjectId===subjectId||(!l.subjectId&&l.subject===subjectName))&&Number(l.grade)===Number(y?.grade)&&isFormalChapterLesson(l));return [...new Set(lessons.map(l=>String(l.chapter||'').trim()).filter(Boolean))];}
function hasFormalChaptersForYccd(y){return formalChapterNamesForYccd(y).length>0;}
function chapterForYccd(y){const valid=new Set(formalChapterNamesForYccd(y));if(!valid.size)return 'Chưa liên kết chương';const linked=lessonsForYccd(y).map(l=>String(l.chapter||'').trim()).find(ch=>valid.has(ch));if(linked)return linked;const explicit=[...(Array.isArray(y?.chapterLinks)?y.chapterLinks:[]),y?.chapterLink].map(x=>String(x||'').trim()).find(ch=>valid.has(ch));return explicit||'Chưa liên kết chương';}
function sortedChapterNames(names){return [...new Set(names)].sort((a,b)=>romanValue(a)-romanValue(b)||String(a).localeCompare(String(b),'vi',{numeric:true,sensitivity:'base'}));}
function chapterRomanOrder(text){return romanValue(text);}
function sortMatrixRowsByChapter(m){if(!m||!Array.isArray(m.rows))return;m.rows.sort((a,b)=>romanValue(a.chapter)-romanValue(b.chapter)||String(a.chapter||'').localeCompare(String(b.chapter||''),'vi',{numeric:true,sensitivity:'base'})||String(a.topic||'').localeCompare(String(b.topic||''),'vi')||String(a.unit||'').localeCompare(String(b.unit||''),'vi')||['Biết','Hiểu','Vận dụng'].indexOf(a.level)-['Biết','Hiểu','Vận dụng'].indexOf(b.level));}
function saveMatrix(){const m=currentMatrix();if(!m)return toast('Chưa có ma trận.');sortMatrixRowsByChapter(m);const total=m.rows.reduce((a,r)=>a+rowScore(r),0);if(Math.abs(total-m.total)>.001&&!confirm(`Tổng điểm hiện ${formatPointVi(total)} khác thang ${m.total}. Vẫn lưu bản nháp?`))return;const actual=(m.typeDefs||[]).map((_,i)=>m.rows.reduce((a,r)=>a+Number(r.types[i]?.score||0),0));const totalPts=actual.reduce((a,b)=>a+b,0);const expected=m.distribution||[];const mismatch=actual.some((v,i)=>expected[i]!=null&&Math.abs((totalPts?v/totalPts*100:0)-expected[i])>1);if(mismatch&&!confirm('Tỉ lệ điểm thực tế theo dạng câu chưa khớp tỉ lệ cấu hình. Vẫn lưu?'))return;m.name=val('mxName')||m.name;m.type=val('mxType');m.time=Number(val('mxTime'));m.updated=new Date().toISOString();saveDB();renderSavedMatrices();toast('Đã lưu ma trận. Bản đặc tả được đồng bộ theo dữ liệu hiện tại.');}
function saveMatrixAsNew(){const m=currentMatrix();if(!m)return toast('Chưa có ma trận.');const name=prompt('Nhập tên ma trận mới:',m.name+' – Bản mới');if(!name?.trim())return;const copy=clone(m);copy.id=uid();copy.name=name.trim();copy.created=new Date().toISOString();copy.updated=copy.created;db.matrices.push(copy);currentMatrixId=copy.id;saveDB();renderMatrices();loadMatrix(copy.id);toast('Đã lưu thành một ma trận mới độc lập.')}
function renderMatrices(){renderSavedMatrices();renderSpec();fillMatrixSelects();}
function renderSavedMatrices(){$('savedMatrices').innerHTML=db.matrices.filter(m=>!m.subject||m.subject===subject().name).map(m=>`<tr><td>${esc(m.name)}</td><td>${m.grade}</td><td>${esc(m.type)}</td><td>${formatPointVi(m.rows.reduce((a,r)=>a+rowScore(r),0))} / ${m.total}</td><td>${new Date(m.updated||m.created).toLocaleString('vi-VN')}</td><td><button onclick="loadMatrix('${m.id}')">Mở</button><button class="danger" onclick="deleteMatrix('${m.id}')">Xóa</button></td></tr>`).join('')||'<tr><td colspan="6">Chưa có ma trận.</td></tr>'}
function deleteMatrix(id){if(!confirm('Xóa ma trận?'))return;db.matrices=db.matrices.filter(m=>m.id!==id);if(currentMatrixId===id)currentMatrixId=null;saveDB();renderMatrices()}
function fillMatrixSelects(){const opts=db.matrices.filter(m=>!m.subject||m.subject===subject().name).map(m=>`<option value="${m.id}">${esc(m.name)} · ${esc(m.subject||subject().name)} ${m.grade}</option>`).join('');['specMatrix','bankMatrix','examMatrix','shuffleMatrix','bankGenMatrix'].forEach(id=>{if($(id))$(id).innerHTML=opts||'<option value="">Chưa có ma trận</option>'});syncExamSubjectPicker();if($('examSubject'))$('examSubject').value=db.currentSubject||'math';}
function makeQuestionCodeList(row,typeName,startNo){const count=Math.max(0,Number(row.types?.[0]?.count||0));return count;}
function renderSpec(){const m=db.matrices.find(x=>x.id===val('specMatrix'))||currentMatrix();if(!m){$('specRows').innerHTML='';return;}sortMatrixRowsByChapter(m);m.typeDefs=m.typeDefs||['Trắc nghiệm nhiều lựa chọn','Trắc nghiệm đúng / sai','Trắc nghiệm trả lời ngắn','Tự luận'];const rows=[];let codeNo=1;m.rows.forEach(r=>{const codes=[];r.types.forEach((t,ti)=>{const count=Math.max(0,Number(t.count||0));if(!count)return;const type=(m.typeDefs[ti]||'').toLowerCase();for(let n=0;n<count;n++){const code=`C${codeNo++}`;if(type.includes('đúng'))codes.push(code+'a,b,c,d');else if(type.includes('tự luận'))codes.push(code+(Number(t.items||0)>1?'a,b':''));else codes.push(code);}});rows.push(`<tr><td>${rows.length+1}</td><td>${esc(r.chapter)}</td><td>${esc(r.unit)}</td><td>${esc(r.level)}: ${esc(r.yccd)}</td><td>${esc(codes.join('; ')||'—')}</td><td><input style="width:90px" value="${esc(r.competency||'')}" onchange="setCompetency('${r.id}',this.value)"></td><td>${formatPointVi(rowScore(r))}</td></tr>`);});$('specRows').innerHTML=rows.join('');}
function setCompetency(id,v){const m=db.matrices.find(x=>x.id===val('specMatrix'))||currentMatrix();const r=m?.rows.find(x=>x.id===id);if(r){r.competency=v;saveDB()}}
async function saveSpec(){
 const m=db.matrices.find(x=>x.id===val('specMatrix'))||currentMatrix();if(!m)return toast('Chọn ma trận.');
 m.specUpdated=new Date().toISOString();m.updated=m.specUpdated;db.lastOpenedMatrixId=m.id;saveDB();
 const subjectRow=db.subjects.find(x=>x.name===m.subject)||subject();
 const configuration={name:m.name,subjectId:subjectRow.id,subjectName:m.subject||subjectRow.name,grade:m.grade,type:m.type,time:m.time,total:m.total,typeDefs:clone(m.typeDefs||[]),topicDisplay:m.topicDisplay||'chapter',unitDisplay:m.unitDisplay||'unit',template:m.template||'CV 7991',rowsCount:(m.rows||[]).length,created:m.created||'',updated:m.updated};
 const payload={format:'math-exam-pro-assessment-project',schemaVersion:1,createdAt:new Date().toISOString(),name:m.name,subject:{id:subjectRow.id,name:m.subject||subjectRow.name},grade:m.grade,configuration,matrix:clone(m),specification:{matrixId:m.id,updatedAt:m.specUpdated,topicDisplay:m.topicDisplay||'chapter',unitDisplay:m.unitDisplay||'unit',rows:clone(m.rows||[]),typeDefs:clone(m.typeDefs||[]),total:m.total}};
 try{const result=await window.mathExamDesktop.saveAssessmentProject(payload);if(!result?.canceled)toast(`Đã lưu cấu hình, ma trận và bản đặc tả chung trong tệp: ${result.filePath||result.name||m.name+'.mepx'}`);}
 catch(e){toast('Không lưu được tệp dự án ma trận: '+e.message);}
}
async function saveSpecAsNew(){const m=db.matrices.find(x=>x.id===val('specMatrix'))||currentMatrix();if(!m)return toast('Chọn ma trận.');const name=prompt('Tên dự án cấu hình + ma trận + đặc tả:',m.name+' – Bản mới');if(!name?.trim())return;const copy=clone(m);copy.id=uid();copy.name=name.trim();copy.created=new Date().toISOString();copy.updated=copy.created;copy.specUpdated=copy.updated;db.matrices.push(copy);currentMatrixId=copy.id;db.lastOpenedMatrixId=copy.id;saveDB();fillMatrixSelects();$('specMatrix').value=copy.id;renderSpec();await saveSpec();}
function matrixDocPayload(m,kind){
 sortMatrixRowsByChapter(m);
 const typeNames=m.typeDefs||['Trắc nghiệm nhiều lựa chọn','Trắc nghiệm đúng / sai','Trắc nghiệm trả lời ngắn','Tự luận'];
 const levels=['Biết','Hiểu','Vận dụng'];
 const typeCount=Math.min(4,typeNames.length);
 const totalCount=rows=>rows.reduce((a,r)=>a+(r.types||[]).reduce((z,t)=>z+Number(t.count||0),0),0);
 const totalScore=rows=>rows.reduce((a,r)=>a+rowScore(r),0);
 const pct=v=>`${(m.total?(v/m.total*100):0).toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1})}%`; 
 const matrixHeaders=[
  ['TT','Chương/Chủ đề','Nội dung/đơn vị kiến thức',...Array(12).fill('MỨC ĐỘ ĐÁNH GIÁ'),'Tổng Biết','Tổng Hiểu','Tổng Vận dụng','Tổng số câu','Tổng điểm','Tỉ lệ % điểm'],
  ['TT','Chương/Chủ đề','Nội dung/đơn vị kiến thức',...Array(9).fill('TNKQ'),...Array(3).fill('Tự luận'),'Tổng','Tổng','Tổng','Tổng','Tổng','Tỉ lệ % điểm'],
  ['TT','Chương/Chủ đề','Nội dung/đơn vị kiến thức',...typeNames.slice(0,3).flatMap(n=>[n,n,n]),...Array(3).fill(typeNames[3]||'Tự luận'),'Biết','Hiểu','Vận dụng','Số câu','Điểm',''],
  ['TT','Chương/Chủ đề','Nội dung/đơn vị kiến thức',...Array.from({length:4},()=>levels).flat(),'Biết','Hiểu','Vận dụng','Tổng số câu','Tổng điểm','']
 ];
 const specHeaders=[
  ['TT','Chương/Chủ đề','Nội dung/đơn vị kiến thức','Yêu cầu cần đạt / mức độ',...Array(12).fill('SỐ CÂU HỎI Ở CÁC MỨC ĐỘ ĐÁNH GIÁ')],
  ['TT','Chương/Chủ đề','Nội dung/đơn vị kiến thức','Mức độ đánh giá',...Array(9).fill('TNKQ'),...Array(3).fill('Tự luận')],
  ['TT','Chương/Chủ đề','Nội dung/đơn vị kiến thức','Mức độ đánh giá',...typeNames.slice(0,3).flatMap(n=>[n,n,n]),...Array(3).fill(typeNames[3]||'Tự luận')],
  ['TT','Chương/Chủ đề','Nội dung/đơn vị kiến thức','Mức độ đánh giá',...Array.from({length:4},()=>levels).flat()]
 ];
 const cellVals=(r)=>{const vals=[];for(let ti=0;ti<4;ti++)for(let li=0;li<3;li++){const t=r.types?.[ti]||{};vals.push(r.level===levels[li]&&Number(t.count||0)?`${t.count} / ${formatPointVi(t.score)}`:'');}return vals;};
 const grouped=sortedChapterNames(m.rows.map(r=>r.chapter||r.topic||'Chưa phân chương'));
 if(kind==='matrix'){
  const rawRows=[...matrixHeaders];let stt=1;
  grouped.forEach(ch=>{
   const group=m.rows.filter(r=>(r.chapter||r.topic||'Chưa phân chương')===ch);
   group.forEach(r=>{
    const counts=levels.map(lv=>totalCount([r])&&r.level===lv?totalCount([r]):0);
    const scores=levels.map(lv=>r.level===lv?rowScore(r):0);
    const q=totalCount([r]),sc=rowScore(r);
    rawRows.push([String(stt++),m.topicDisplay==='topic'?(r.topic||ch):ch,m.unitDisplay==='lesson'?(db.lessons.find(l=>l.id===r.lessonId)?.lesson||r.unit):r.unit,...cellVals(r),...scores.map(x=>formatPointVi(x)),String(q),formatPointVi(sc),pct(sc)]);
   });
   const q=totalCount(group),sc=totalScore(group);
   const byLevel=levels.map(lv=>group.filter(r=>r.level===lv).reduce((a,r)=>a+rowScore(r),0));
   const typeTotals=[];for(let ti=0;ti<4;ti++)for(let li=0;li<3;li++){const rs=group.filter(r=>r.level===levels[li]);const n=rs.reduce((a,r)=>a+Number(r.types?.[ti]?.count||0),0),p=rs.reduce((a,r)=>a+Number(r.types?.[ti]?.score||0),0);typeTotals.push(n?`${n} / ${formatPointVi(p)}`:'');}
   rawRows.push(['',`TỔNG ${ch}`,'',...typeTotals,...byLevel.map(x=>formatPointVi(x)),String(q),formatPointVi(sc),pct(sc)]);
  });
  const q=totalCount(m.rows),sc=totalScore(m.rows),byLevel=levels.map(lv=>m.rows.filter(r=>r.level===lv).reduce((a,r)=>a+rowScore(r),0));
  const typeTotals=[];for(let ti=0;ti<4;ti++)for(let li=0;li<3;li++){const rs=m.rows.filter(r=>r.level===levels[li]);const n=rs.reduce((a,r)=>a+Number(r.types?.[ti]?.count||0),0),p=rs.reduce((a,r)=>a+Number(r.types?.[ti]?.score||0),0);typeTotals.push(n?`${n} / ${formatPointVi(p)}`:'');}
  rawRows.push(['','TỔNG CỘNG','',...typeTotals,...byLevel.map(x=>formatPointVi(x)),String(q),formatPointVi(sc),pct(sc)]);
  return {landscape:true,title:'MA TRẬN ĐỀ KIỂM TRA – '+m.name,paragraphs:[{text:`Môn ${subject().name} ${m.grade} · ${m.type} · ${m.time} phút · Thang điểm ${m.total}`},{text:'Bảng được xuất theo cấu trúc nhiều tầng tiêu đề của mẫu ma trận tham khảo thầy cung cấp; các ô nhóm được thể hiện bằng tiêu đề lặp do bộ dựng DOCX hiện chưa tái tạo đầy đủ gộp ô Word.'}],tables:[{title:'PHẦN I. MA TRẬN ĐỀ KIỂM TRA',headers:matrixHeaders[0],rawRows}]};
 }
 const rawRows=[...specHeaders];let codeNo=1,stt=1;
 grouped.forEach(ch=>{
  const group=m.rows.filter(r=>(r.chapter||r.topic||'Chưa phân chương')===ch);
  group.forEach(r=>{
   const vals=[];
   for(let ti=0;ti<4;ti++)for(let li=0;li<3;li++){
    const t=r.types?.[ti]||{};
    if(r.level!==levels[li]||!Number(t.count||0)){vals.push('');continue;}
    const codes=[];
    for(let n=0;n<Number(t.count||0);n++){
     const code=`C${codeNo++}`;
     const tn=(typeNames[ti]||'').toLowerCase();
     codes.push(tn.includes('đúng')?code+'a,b,c,d':tn.includes('tự luận')&&Number(t.items||0)>1?code+'a,b':code);
    }
    vals.push(`${codes.join(', ')} / ${r.competency||'Chưa gán'} / ${formatPointVi(t.score)} điểm`);
   }
   rawRows.push([String(stt++),r.chapter||ch,r.unit,`${r.level}: ${r.yccd}`,...vals]);
  });
 });
 const totals=typeNames.slice(0,4).map((name,i)=>{const q=m.rows.reduce((a,r)=>a+Number(r.types?.[i]?.count||0),0),p=m.rows.reduce((a,r)=>a+Number(r.types?.[i]?.score||0),0);return `${name}: ${q} câu · ${formatPointVi(p)} điểm · ${pct(p)}`;});
 return {landscape:true,title:'BẢN ĐẶC TẢ ĐỀ KIỂM TRA – '+m.name,paragraphs:[{text:`Môn ${subject().name} ${m.grade} · ${m.type} · ${m.time} phút · Thang điểm ${m.total}`}],tables:[{title:'PHẦN II. BẢNG ĐẶC TẢ ĐỀ KIỂM TRA',headers:specHeaders[0],rawRows},{title:'TỔNG HỢP SỐ CÂU, ĐIỂM VÀ TỈ LỆ',headers:['Dạng câu hỏi','Thông tin tổng hợp'],rows:totals.map(x=>[x.split(':')[0],x.split(':').slice(1).join(':').trim()])}]};
}

async function exportMatrix(){const m=currentMatrix();if(!m)return toast('Chưa có ma trận.');const r=await window.mathExamDesktop.exportDocx(matrixDocPayload(m,'matrix'));if(!r.canceled)toast('Đã xuất ma trận: '+r.filePath)}
async function exportSpec(){const m=db.matrices.find(x=>x.id===val('specMatrix'))||currentMatrix();if(!m)return toast('Chọn ma trận.');const r=await window.mathExamDesktop.exportDocx(matrixDocPayload(m,'spec'));if(!r.canceled)toast('Đã xuất bản đặc tả: '+r.filePath)}
async function exportMatrixAndSpec(){
 const m=currentMatrix()||db.matrices.find(x=>x.id===val('specMatrix'));if(!m)return toast('Chưa có ma trận để xuất.');
 const matrix=matrixDocPayload(m,'matrix'),spec=matrixDocPayload(m,'spec');
 const tables=[...(matrix.tables||[]),...(spec.tables||[]).map((t,i)=>({...t,pageBreakBefore:i===0}))];
 const payload={title:'MA TRAN VA BAN DAC TA – '+m.name,landscape:true,paragraphs:[{text:`Môn ${m.subject||subject().name} · Khối ${m.grade} · ${m.type} · ${m.time} phút · Thang điểm ${m.total}`,bold:true}],tables};
 const r=await window.mathExamDesktop.exportDocx(payload);if(!r.canceled)toast('Đã xuất chung Phần I. Ma trận và Phần II. Bản đặc tả: '+r.filePath);
}
function allYccdRowsForSelectedSubject(){
 const sub=subject().name;
 return (db.yccds||[]).filter(y=>(!y.subject||y.subject===sub)&&!y.systemSeedRetired&&(!y.grade||[6,7,8,9].includes(Number(y.grade))))
  .sort((a,b)=>Number(a.grade||0)-Number(b.grade||0)||String(a.strand||'').localeCompare(String(b.strand||''),'vi')||String(a.topic||'').localeCompare(String(b.topic||''),'vi',{numeric:true})||Number(a.unitNo||a.uiOrder||0)-Number(b.unitNo||b.uiOrder||0));
}
async function exportAllYccdDocx(){
 const rows=allYccdRowsForSelectedSubject();if(!rows.length)return toast('Môn đang chọn chưa có dữ liệu YCCĐ.');
 const rawRows=rows.map((y,i)=>[String(i+1),String(y.grade||''),String(y.strand||'Mạch kiến thức chung'),String(y.topic||'Chủ đề chung'),String(y.unit||y.knowledgeContent||''),(y.requirements||[]).map((r,j)=>`${j+1}. ${r}`).join('\n'),String(y.notes||y.note||'')]);
 const grades=[...new Set(rows.map(y=>Number(y.grade)).filter(g=>g>=6&&g<=9))].sort((a,b)=>a-b);
 const r=await window.mathExamDesktop.exportDocx({title:`YCCD_${subject().name}_Khoi_6-9`,landscape:true,paragraphs:[{text:`MÔN ${subject().name.toLocaleUpperCase('vi-VN')} · TOÀN BỘ KHỐI 6–9`,bold:true,align:'center'},{text:`Khối có dữ liệu: ${grades.join(', ')||'Chưa xác định'} · Tổng số nhóm YCCĐ: ${rows.length}`}],tables:[{title:'DANH SÁCH TOÀN BỘ YÊU CẦU CẦN ĐẠT',headers:['STT','Khối','Mạch kiến thức','Chủ đề','Nội dung/đơn vị kiến thức','Yêu cầu cần đạt','Ghi chú'],rawRows}]});
 if(!r.canceled)toast(`Đã xuất toàn bộ ${rows.length} nhóm YCCĐ các khối 6–9 của môn ${subject().name}: ${r.filePath}`);
}
function lessonYccdLinksForExport(lesson){
 const ids=new Set([...(lesson.yccdLinks||[]),...(lesson.yccdIds||[])]);
 (db.yccds||[]).forEach(y=>{if(y.lessonLink===lesson.id||(y.lessonLinks||[]).includes(lesson.id))ids.add(y.id);});
 (db.lessonYccdMappings||[]).forEach(m=>{if(m.lessonId===lesson.id&&(m.status==='teacher-approved'||m.approved===true))ids.add(m.yccdId);});
 return (db.yccds||[]).filter(y=>ids.has(y.id));
}
async function exportCurriculumDocx(){
 const sub=subject().name,grade=Number(val('curGrade')||6),term=val('curTerm')||'all';
 const rows=(db.lessons||[]).filter(l=>Number(l.grade)===grade&&(!l.subject||l.subject===sub)&&!l.systemSeedRetired&&(term==='all'||String(l.term||l.volume||1)===String(term))).sort((a,b)=>Number(a.term||a.volume||1)-Number(b.term||b.volume||1)||String(a.chapter||'').localeCompare(String(b.chapter||''),'vi',{numeric:true})||Number(a.sequence||a.lessonNo||0)-Number(b.sequence||b.lessonNo||0));
 if(!rows.length)return toast('Môn/khối/học kỳ đang chọn chưa có mục lục để xuất.');
 const rawRows=rows.map((l,i)=>{const linked=lessonYccdLinksForExport(l);const statements=linked.flatMap(y=>(y.requirements||[]).map((r,j)=>`${y.topic||''}${y.unit?' · '+y.unit:''} · YCCĐ ${j+1}: ${String(r||'').replace(/^\s*[-–—•]\s*/, '')}`));return [String(i+1),String(l.term||l.volume||''),String(l.book||''),String(l.chapter||l.programTopic||''),String(l.lesson||''),String(l.page||''),String(statements.length),statements.join('\n')];});
 const termLabel=term==='all'?'Tat_ca_hoc_ky':`Hoc_ky_${term}`;
 const r=await window.mathExamDesktop.exportDocx({title:`MUC_LUC_${sub}_Khoi_${grade}_${termLabel}`,landscape:true,paragraphs:[{text:`MỤC LỤC CHƯƠNG TRÌNH · ${sub.toLocaleUpperCase('vi-VN')} · KHỐI ${grade}`,bold:true,align:'center'},{text:`Học kỳ: ${term==='all'?'Tất cả':term==='1'?'I':'II'} · Tổng số bài: ${rows.length}`}],tables:[{title:'DANH SÁCH MỤC LỤC VÀ LIÊN KẾT YCCĐ ĐÃ DUYỆT',headers:['STT','Học kỳ','Sách/mô đun','Chương/chủ đề','Bài học','Trang','Số YCCĐ','YCCĐ đã liên kết'],rawRows}]});
 if(!r.canceled)toast(`Đã xuất mục lục ${rows.length} bài: ${r.filePath}`);
}
function showMatrixStatistics(matrixId=currentMatrixId){
 const m=db.matrices.find(x=>x.id===matrixId);if(!m)return toast('Chọn ma trận cần thống kê.');
 const rows=m.rows||[],groups=new Map();rows.forEach(r=>{const k=`${r.chapter||r.topic||'Chưa phân chương'}|||${r.unit||'Chưa phân đơn vị'}`;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);});
 const data=[...groups.entries()].map(([key,list])=>{const [chapter,unit]=key.split('|||');const q=list.reduce((n,r)=>n+(r.types||[]).reduce((z,t)=>z+Number(t.count||0),0),0),score=list.reduce((n,r)=>n+rowScore(r),0);return `<tr><td>${esc(chapter)}</td><td>${esc(unit)}</td><td>${list.length}</td><td>${q}</td><td>${formatPointVi(score)}</td><td>${list.map(r=>`${esc(r.level||'')}: ${esc(r.yccd||'')}`).join('<br>')}</td></tr>`;}).join('');
 const typeNames=m.typeDefs||[];const totals=typeNames.map((name,i)=>{const q=rows.reduce((n,r)=>n+Number(r.types?.[i]?.count||0),0),score=rows.reduce((n,r)=>n+Number(r.types?.[i]?.score||0),0);return `<tr><td>${esc(name)}</td><td>${q}</td><td>${formatPointVi(score)}</td></tr>`;}).join('');
 openModal('Thống kê ma trận · '+m.name,`<p><b>${esc(m.subject||subject().name)} ${m.grade}</b> · ${esc(m.type)} · ${rows.length} dòng YCCĐ.</p><h3>Theo dạng câu hỏi</h3><div class="tablewrap"><table><thead><tr><th>Dạng câu</th><th>Số câu</th><th>Điểm</th></tr></thead><tbody>${totals}</tbody></table></div><h3>Chi tiết chương/đơn vị/YCCĐ</h3><div class="tablewrap" style="max-height:48vh;overflow:auto"><table><thead><tr><th>Chương/chủ đề</th><th>Đơn vị/bài</th><th>Nhóm YCCĐ</th><th>Số câu</th><th>Điểm</th><th>YCCĐ chi tiết</th></tr></thead><tbody>${data}</tbody></table></div>`);
}

// DOCX IMPORT / TEMPLATES
async function downloadTemplate(kind){try{const r=await window.mathExamDesktop.saveTemplateDocx(kind);if(r.canceled)return;const note=r.openError?` (không tự mở được file: ${r.openError})`:'';toast('Đã lưu và kiểm tra mẫu Word: '+r.filePath+note);}catch(e){toast('Không tạo được mẫu: '+e.message)}}
function expandWordTable(table){
 const grid=[];const rows=[...table.querySelectorAll('tr')];
 rows.forEach((tr,ri)=>{grid[ri] ||= [];let ci=0;const cells=[...tr.querySelectorAll(':scope > th, :scope > td')];
  cells.forEach(cell=>{while(grid[ri][ci]!==undefined)ci++;const cs=Math.max(1,Number(cell.getAttribute('colspan')||1)),rs=Math.max(1,Number(cell.getAttribute('rowspan')||1));const value=(cell.innerText||cell.textContent||'').trim();
   for(let rr=0;rr<rs;rr++){grid[ri+rr] ||= [];for(let cc=0;cc<cs;cc++)if(grid[ri+rr][ci+cc]===undefined)grid[ri+rr][ci+cc]=value;}
   ci+=cs;
  });
 });
 const width=Math.max(0,...grid.map(r=>r.length));return grid.map(r=>Array.from({length:width},(_,i)=>r[i]??''));
}
function parseCountAndPoint(raw){
 const s=String(raw||'').replace(/\u00a0/g,' ').trim();if(!s)return null;
 const lines=s.split(/[\r\n|]+/).map(x=>x.trim()).filter(Boolean);let count=0,score=0;
 const first=lines[0]||s;const cm=first.match(/^\s*(\d+)/)||first.match(/(?:^|\s)(\d+)\s*(?:câu|$)/i);if(cm)count=Number(cm[1]);
 const candidates=[...s.matchAll(/(\d+(?:[.,]\d+)?)/g)].map(x=>x[1]);if(candidates.length>1)score=Number(candidates[candidates.length-1].replace(',','.'))||0;
 if(!count){const range=s.match(/C\s*\d+\s*[-–]\s*(?:C)?\s*(\d+)/i);if(range){const begin=Number((s.match(/C\s*(\d+)/i)||[])[1]||0);count=Math.max(0,Number(range[1])-begin+1);}else if(/\bC\s*\d+\b/i.test(s))count=1;}
 return count>0?{count,score}:null;
}
async function importDocx(kind){try{
 const r=await window.mathExamDesktop.importDocx();if(r.canceled)return;
 const doc=new DOMParser().parseFromString(r.html,'text/html');const tables=[...doc.querySelectorAll('table')];if(!tables.length)return toast('Không tìm thấy bảng dữ liệu trong file Word. Hãy dùng file mẫu của phần mềm.');
 let table=tables[0];if(kind==='matrix'&&tables.length>1){const labels=tables.map((t,i)=>{const g=expandWordTable(t),h=g.slice(0,4).flat().join(' ').toLowerCase();return `${i+1}: ${g[0]?.length||0} cột · ${h.includes('số câu hỏi')?'Bảng đặc tả':(g[0]?.length>=20?'Ma trận':'Bảng khác')}`;}).join('\n');const pick=Number(prompt(`Tài liệu có ${tables.length} bảng. Chọn bảng cần nhập:\n${labels}`,'1'))||1;table=tables[Math.max(0,Math.min(tables.length-1,pick-1))];}
 const rows=expandWordTable(table);const maxCols=Math.max(...rows.map(x=>x.length));if(rows.length<2)return toast('Bảng Word chưa có dữ liệu.');
 const headers=rows[0].map(x=>x.toLowerCase());
 if(kind==='curriculum'){
  const g=Number(val('curGrade'));const term=val('curTerm')==='all'?Number(prompt('File chương trình này thuộc học kỳ nào? Nhập 1 hoặc 2:','1')):Number(val('curTerm'));if(![1,2].includes(term))return toast('Học kỳ không hợp lệ.');
  const replace=confirm(`OK: thay thế chương trình ${subject().name} khối ${g}, học kỳ ${term}. Cancel: thêm vào chương trình hiện tại.`);if(replace)db.lessons=db.lessons.filter(l=>!(Number(l.grade)===g&&Number(l.term||l.volume||1)===term&&(!l.subject||l.subject===subject().name)));
  const ix=k=>headers.findIndex(h=>h.includes(k));const get=(row,key,idx)=>row[ix(key)>=0?ix(key):idx]||'';let imported=0;
  rows.slice(1).forEach((row,i)=>{if(!row.some(Boolean))return;const stt=Number(get(row,'stt',0))||i+1;const chapter=String(get(row,'chương',1)||'').trim();const lesson=String(get(row,'bài',2)||'').trim();if(!lesson)return;
   const numberMatch=lesson.match(/(?:bài|lesson|unit)\s*(\d+)/i);const lessonNo=numberMatch?Number(numberMatch[1]):stt;
   const chapterName=chapter||`Học kỳ ${term===1?'I':'II'}`;
   const isFormalChapter=/^chương\s+[ivxlcdm\d]+\b/i.test(chapter);const isSemesterHeading=/^học\s*k[ìi]\s*(?:i{1,3}|iv|v|\d+)$/i.test(chapter);const programTopic=chapter&&!isFormalChapter&&!isSemesterHeading?chapter:'';db.lessons.push({id:uid(),grade:g,subject:subject().name,book:'Import DOCX',term,chapter:isFormalChapter?chapter:(isSemesterHeading?chapterName:''),hasFormalChapter:isFormalChapter,tocStructure:isFormalChapter?'chapter':'semester',programTopic,lesson,lessonNo,sequence:stt,chapterRoman:isFormalChapter?chapterRomanOnly(chapter):'',page:'',notes:'',sourceFile:r.name,source:'Import từ mẫu mục lục chương trình của giáo viên',tocLinkYccdRaw:String(get(row,'liên kết yêu cầu cần đạt',3)||''),tocLinkTopicRaw:String(get(row,'liên kết chủ đề',4)||''),mappingStatus:'candidate-needs-review'});imported++;
  });if(!imported)return toast('Không có dòng Bài hợp lệ. Hãy kiểm tra cột Bài trong mẫu mục lục.');saveDB();renderCurriculum();window.MEP345?.syncCoverageData?.(false);toast(`Đã import ${imported} bài từ ${r.name}. Hai cột liên kết trong mẫu chỉ được lưu để đối chiếu, chưa tự động phê duyệt.`);
 }else if(kind==='yccd'){
  const g=Number(val('yGrade'));const replace=confirm(`OK: thay thế YCCĐ môn ${subject().name}, khối ${g}. Cancel: thêm dữ liệu.`);if(replace)db.yccds=db.yccds.filter(y=>!(Number(y.grade)===g&&(!y.subject||y.subject===subject().name)));
  const ix=k=>headers.findIndex(h=>h.includes(k));const get=(row,key,idx)=>row[ix(key)>=0?ix(key):idx]||'';let imported=0;
  const stripPrefix=(v,re)=>String(v||'').replace(re,'').trim();
  rows.slice(1).forEach((row,i)=>{if(!row.some(Boolean))return;const grade=Number(get(row,'khối',0)||g);if(![6,7,8,9].includes(grade))return;
   const strandRaw=get(row,'mạch kiến thức',1)||'Mạch kiến thức chung';const topicRaw=get(row,'chủ đề',2)||'Chủ đề chung';
   const strandNo=Number((strandRaw.match(/mạch\s*kiến\s*thức\s*(\d+)/i)||[])[1]||0);const topicNo=Number((topicRaw.match(/chủ đề\s*(\d+)/i)||[])[1]||0);
   const strand=stripPrefix(strandRaw,/^mạch\s*kiến\s*thức\s*\d*\s*[:.\-–]?\s*/i)||'Mạch kiến thức chung';
   const topic=stripPrefix(topicRaw,/^chủ đề\s*\d*\s*[:.\-–]?\s*/i)||'Chủ đề chung';
   const rawUnit=get(row,'nội dung và đơn vị kiến thức',3)||get(row,'đơn vị kiến thức',3);const lines=String(rawUnit||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
   const first=lines.find(x=>!/^[-–—•]/.test(x))||'';const unitNo=Number((first.match(/đơn vị\s*kiến\s*thức\s*(\d+)/i)||[])[1]||0);
   const unit=first.replace(/^[-–—•]\s*/,'').replace(/^đơn vị\s*kiến\s*thức\s*\d+\s*[:.\-–]?\s*/i,'').trim();const components=lines.filter(x=>/^[-–—•]/.test(x)).map(x=>x.replace(/^[-–—•]\s*/,'').trim()).filter(Boolean);
   const reqRaw=get(row,'yêu cầu cần đạt',4);const requirements=String(reqRaw||'').split(/\r?\n/).map(x=>x.replace(/^\s*[-–—•]\s*/,'').trim()).filter(Boolean);
   if(!unit||!requirements.length)return;
   db.yccds.push({id:uid(),subject:subject().name,subjectId:subject().id,grade,strand,strandNo,topic,topicNo,unit,unitNo,knowledgeContent:rawUnit,unitComponents:components,requirements,chapterLinks:[],chapterLink:'',lessonLinks:[],lessonLink:'',sourceFile:r.name,source:`${r.name} · dòng ${i+2}`,sourceRow:i+2,mappingStatus:'unmapped-needs-review',reviewStatus:'Import YCCĐ – cần AI/gợi ý liên kết và giáo viên duyệt'});imported++;
  });if(!imported)return toast('Không có dòng YCCĐ hợp lệ. Cần có Khối, Nội dung và đơn vị kiến thức, và ít nhất một YCCĐ.');saveDB();renderYccd();window.MEP345?.syncCoverageData?.(false);toast(`Đã import ${imported} nhóm YCCĐ. Không yêu cầu nhập liên kết thủ công; các quan hệ sẽ được đề xuất và chờ giáo viên duyệt.`);
 }else if(kind==='bank'){
  rows.slice(1).forEach(row=>{if(!row.some(Boolean))return;const ix=k=>headers.findIndex(h=>h.includes(k));const get=(k,alt)=>row[ix(k)>=0?ix(k):alt]||'';db.bank.push({id:uid(),subject:subject().name,matrixId:val('bankMatrix'),yccdId:'',code:get('mã câu',1)||'Q-'+uid(),grade:Number(get('khối',2)||val('bankGrade')||6),lesson:get('bài học',3),type:get('dạng câu',4),level:get('mức độ',5),text:get('nội dung',6),options:[get('a',7),get('b',8),get('c',9),get('d',10)],answer:get('đáp án',11),solution:get('lời giải',12),score:Number(String(get('điểm',13)||.25).replace(',','.')),created:new Date().toISOString()});});saveDB();renderBank();toast('Đã import câu hỏi ngân hàng.');
 }else if(kind==='matrix'){
  const base=db.matrices.find(x=>x.id===val('specMatrix'))||currentMatrix();if(!base)return toast('Hãy tạo hoặc chọn ma trận trước khi import.');
  let m=base;const makeNew=confirm('OK: nhập thành ma trận có tên mới. Cancel: nhập vào ma trận đang chọn.');if(makeNew){const name=prompt('Tên ma trận mới:',base.name+' – Import');if(!name?.trim())return;m=clone(base);m.id=uid();m.name=name.trim();m.created=new Date().toISOString();m.updated=m.created;db.matrices.push(m);currentMatrixId=m.id;}
  const replace=confirm('OK: thay các dòng ma trận hiện tại. Cancel: thêm các dòng import vào ma trận.');if(replace)m.rows=[];
  const sourceRows=maxCols>=16&&rows.length>5?rows.slice(4):rows.slice(1);
  if(maxCols>=20){const sourceGroups=[{test:/nhiều lựa chọn/i,offset:3},{test:/đúng\s*[-–/]?\s*sai/i,offset:6},{test:/trả lời ngắn/i,offset:9},{test:/tự luận/i,offset:12}];const targetIndexes=sourceGroups.map(g=>(m.typeDefs||[]).findIndex(t=>g.test.test(t)));sourceRows.forEach(row=>{if(!row.some(Boolean)||/^(tổng|tỉ lệ)/i.test(String(row[0]||'')))return;const chapter=row[1]||'',unit=row[2]||'';if(!chapter&&!unit)return;for(let li=0;li<3;li++){const types=(m.typeDefs||[]).map(()=>({count:0,items:0,score:0}));let any=false;sourceGroups.forEach((group,si)=>{const target=targetIndexes[si];if(target<0)return;const parsed=parseCountAndPoint(row[group.offset+li]);if(parsed){types[target]={count:parsed.count,items:si===1?parsed.count*4:0,score:parsed.score||parsed.count*(subject().types.find(t=>t.name===(m.typeDefs||[])[target])?.scoring?.points||0)};any=true;}});if(any)m.rows.push({id:uid(),yccdId:'',chapter,topic:chapter,unit,yccd:'',level:['Biết','Hiểu','Vận dụng'][li],types,competency:subject().id==='math'?'TD':''});}});}else if(maxCols>=16){const sourceGroups=[{test:/nhiều lựa chọn/i,offset:4},{test:/đúng\s*[-–/]?\s*sai/i,offset:7},{test:/trả lời ngắn/i,offset:10},{test:/tự luận/i,offset:13}];const targetIndexes=sourceGroups.map(g=>(m.typeDefs||[]).findIndex(t=>g.test.test(t)));sourceRows.forEach(row=>{if(!row.some(Boolean)||/^(tổng|tỉ lệ)/i.test(String(row[0]||'')))return;const chapter=row[1]||'',unit=row[2]||'',yccdText=row[3]||'';if(!chapter&&!unit&&!yccdText)return;let levelsFound=[{level:'Biết',text:yccdText},{level:'Hiểu',text:yccdText},{level:'Vận dụng',text:yccdText}];for(let li=0;li<3;li++){const types=(m.typeDefs||[]).map(()=>({count:0,items:0,score:0}));let any=false;sourceGroups.forEach((group,si)=>{const target=targetIndexes[si];if(target<0)return;const parsed=parseCountAndPoint(row[group.offset+li]);if(parsed){types[target]={count:parsed.count,items:si===1?parsed.count*4:0,score:parsed.score};any=true;}});if(any)m.rows.push({id:uid(),yccdId:'',chapter,topic:chapter,unit,yccd:yccdText,level:['Biết','Hiểu','Vận dụng'][li],types,competency:subject().id==='math'?'TD':''});}});}else{sourceRows.forEach(row=>{if(!row.some(Boolean))return;const types=(m.typeDefs||[]).map(()=>({count:0,items:0,score:0}));const ix=k=>headers.findIndex(h=>h.includes(k));const get=(k,idx)=>row[ix(k)>=0?ix(k):idx]||'';let ti=(m.typeDefs||[]).findIndex(t=>t.toLowerCase()===String(get('dạng câu',3)).toLowerCase());if(ti<0)ti=0;types[ti]={count:Number(get('số câu',5)||0),items:Number(get('số ý',6)||0),score:Number(String(get('điểm',7)||0).replace(',','.'))||0};m.rows.push({id:uid(),yccdId:'',chapter:get('chủ đề',1)||get('chương',1),topic:get('chủ đề',1),unit:get('đơn vị',2),yccd:get('yêu cầu',3),level:get('mức độ',4)||'Biết',types,competency:subject().id==='math'?'TD':''});});}m.updated=new Date().toISOString();saveDB();currentMatrixId=m.id;renderMatrices();loadMatrix(m.id);toast('Đã nhập ma trận vào '+m.name+'. Hãy kiểm tra lại tổng điểm, tổng tỉ lệ và mức độ.');
 }
 }catch(e){toast('Import DOCX thất bại: '+e.message)}}
// BANK
function fillQuestionSelectors(){const s=subject();$('qType').innerHTML=s.types.filter(t=>t.enabled).map(t=>`<option>${esc(t.name)}</option>`).join('');$('bankTypeFilter').innerHTML='<option value="all">Tất cả</option>'+s.types.map(t=>`<option>${esc(t.name)}</option>`).join('');$('qLevel').innerHTML=s.levels.map(l=>`<option>${esc(l.name)}</option>`).join('');fillLessonSelect();fillBankYccdSelect()}
function fillLessonSelect(){const g=Number(val('qGrade')||6);$('qLesson').innerHTML=db.lessons.filter(l=>Number(l.grade)===g&&(!l.subject||l.subject===subject().name)).map(l=>`<option value="${l.id}">${esc(l.chapter)} · ${esc(l.lesson)}</option>`).join('')}
function renderBankTree(){const m=db.matrices.find(x=>x.id===val('bankMatrix'));$('bankTree').innerHTML=m?m.rows.map(r=>`<div class="treeitem"><label class="checkrow grow"><input type="radio" name="bankYPick" onchange="selectBankYccd('${r.yccdId}')">${esc(r.chapter)} / ${esc(r.unit)}</label><span class="badge">${esc(r.level)}</span></div>`).join(''):'Chọn ma trận để xem cây chủ đề.';fillBankYccdSelect()}
function fillBankYccdSelect(){const m=db.matrices.find(x=>x.id===val('bankMatrix'));$('qYccd').innerHTML='<option value="">Chưa liên kết đơn vị</option>'+(m?.rows||[]).map(r=>`<option value="${r.yccdId}">${esc(r.chapter)} · ${esc(r.unit)} · ${esc(r.level)}</option>`).join('')}
function selectBankYccd(id){$('qYccd').value=id}
function renderBank(){if(!$('bankRows'))return;richEditorSetup();const g=val('bankGrade')||'all',t=val('bankTypeFilter')||'all',q=(val('bankSearch')||'').toLowerCase();const rows=db.bank.filter(x=>(!x.subject||x.subject===subject().name)&&(g==='all'||String(x.grade)===g)&&(t==='all'||x.type===t)&&(!q||[x.code,x.text,x.lesson].join(' ').toLowerCase().includes(q)));$('bankCount').textContent=rows.length+' câu';$('bankRows').innerHTML=rows.map(x=>`<tr><td>${esc(x.code)}</td><td>${x.grade}</td><td>${esc(x.chapter||'')}</td><td>${esc(x.lesson)}</td><td>${esc(x.typeShort||questionTypeShort(x.type))}</td><td>${esc(x.level)}</td><td>${esc(x.text).slice(0,180)}</td><td>${formatPointVi(x.score)}</td><td><button onclick="showBankStatistics('${x.id}')">Chi tiết</button><button onclick="editQuestion('${x.id}')">Sửa</button><button class="danger" onclick="deleteQuestion('${x.id}')">Xóa</button></td></tr>`).join('')||'<tr><td colspan="9">Chưa có câu hỏi phù hợp.</td></tr>';renderBankTree()}
function showBankStatistics(questionId=''){
 const name=subject().name,grade=val('bankGrade')||'all';
 const rows=(db.bank||[]).filter(q=>(!q.subject||q.subject===name)&&(grade==='all'||String(q.grade)===String(grade)));
 if(questionId){const q=rows.find(x=>x.id===questionId);if(!q)return toast('Không tìm thấy câu hỏi trong môn/khối đang lọc.');const opts=(q.options||[]).filter(Boolean);openModal('Chi tiết câu hỏi · '+(q.code||''),`<p><b>${esc(q.subject||name)} · Khối ${q.grade}</b> · ${esc(q.type)} · ${esc(q.level)} · ${formatPointVi(q.score)} điểm</p><div class="question-card"><div>${q.text||''}</div>${opts.map((x,i)=>`<p>${String.fromCharCode(65+i)}. ${x}</p>`).join('')}<hr><p><b>Đáp án:</b> ${q.answer||'Chưa nhập'}</p><p><b>Lời giải:</b> ${q.solution||'Chưa nhập'}</p><p><b>Ghi chú:</b> ${q.note||'Không có'}</p></div><p class="small muted">Mã câu: ${esc(q.code||'')} · Bài: ${esc(q.lesson||'')} · YCCĐ: ${esc((db.yccds.find(y=>y.id===q.yccdId)?.unit)||'Chưa gắn')}</p>`);return;}
 const count=rows.length,byType=new Map(),byGrade=new Map(),byLevel=new Map(),byUnit=new Map();
 rows.forEach(q=>{const type=q.type||'Chưa phân loại';byType.set(type,(byType.get(type)||0)+1);const g=String(q.grade||'?');byGrade.set(g,(byGrade.get(g)||0)+1);const level=q.level||'Chưa phân mức';byLevel.set(level,(byLevel.get(level)||0)+1);const unit=q.yccdId?(db.yccds.find(y=>y.id===q.yccdId)?.unit||'YCCĐ không còn trong danh mục'):(q.lesson||'Chưa gắn YCCĐ/bài');byUnit.set(unit,(byUnit.get(unit)||0)+1);});
 const table=(map,first,second)=>[...map.entries()].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0]),'vi')).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${v}</td><td>${count?((v/count)*100).toFixed(1).replace('.',',')+'%':'0%'}</td></tr>`).join('');
 openModal('Thống kê ngân hàng câu hỏi',`<div class="grid g4"><div class="notice"><b>${count}</b><br><span class="small">Tổng số câu</span></div><div class="notice"><b>${byType.size}</b><br><span class="small">Dạng câu</span></div><div class="notice"><b>${byGrade.size}</b><br><span class="small">Khối lớp</span></div><div class="notice"><b>${byUnit.size}</b><br><span class="small">Bài/đơn vị có câu</span></div></div><p class="small muted">Phạm vi: ${esc(name)} · ${grade==='all'?'Tất cả khối':'Khối '+grade}. Dùng bộ lọc trên trang Ngân hàng câu hỏi để đổi phạm vi.</p><h3>Phân bố theo dạng câu</h3><div class="tablewrap"><table><thead><tr><th>Dạng câu</th><th>Số câu</th><th>Tỷ lệ</th></tr></thead><tbody>${table(byType)}</tbody></table></div><h3>Phân bố theo khối</h3><div class="tablewrap"><table><thead><tr><th>Khối</th><th>Số câu</th><th>Tỷ lệ</th></tr></thead><tbody>${table(byGrade)}</tbody></table></div><h3>Phân bố theo mức độ</h3><div class="tablewrap"><table><thead><tr><th>Mức độ</th><th>Số câu</th><th>Tỷ lệ</th></tr></thead><tbody>${table(byLevel)}</tbody></table></div><h3>Bài học / đơn vị kiến thức</h3><div class="tablewrap" style="max-height:34vh;overflow:auto"><table><thead><tr><th>Bài / đơn vị</th><th>Số câu</th><th>Tỷ lệ</th></tr></thead><tbody>${table(byUnit)}</tbody></table></div>`);
}
function plainFromRichHtml(html){const box=document.createElement('div');box.innerHTML=String(html||'');return (box.innerText||box.textContent||'').replace(/\u00a0/g,' ').trim();}
function safeRichHtml(html){return window.MEPStudentPortal?.normalizeHtml?.(String(html||''))??String(html||'');}
function setRichEditor(id,html,text=''){const el=$(id);if(!el)return;el.innerHTML=safeRichHtml(html)||`<p>${esc(text).replace(/\r?\n/g,'<br>')}</p>`;}
function richEditorSetup(){['qText','qA','qB','qC','qD','qAnswer','qSolution','qNote'].forEach(id=>{const root=$(id+'Tools');if(root&&window.MEPStudentPortal?.richToolbar)root.innerHTML=window.MEPStudentPortal.richToolbar(id);});}
function clearQuestion(){['qId','qCode'].forEach(x=>{const el=$(x);if(el)el.value='';});['qText','qA','qB','qC','qD','qAnswer','qSolution','qNote'].forEach(x=>{const el=$(x);if(el)el.innerHTML='';});$('qScore').value='.25';}
function saveQuestion(){
 const id=val('qId'),grade=Number(val('qGrade')),type=normalizeQuestionType(val('qType')),level=normalizeQuestionLevel(val('qLevel'));
 const questionHtml=safeRichHtml($('qText')?.innerHTML||''),text=plainFromRichHtml(questionHtml);if(!text&&!questionHtml)return toast('Nhập nội dung câu hỏi.');
 const optionsHtmls=['qA','qB','qC','qD'].map(x=>safeRichHtml($(x)?.innerHTML||'')),options=optionsHtmls.map(plainFromRichHtml);
 const answerHtml=safeRichHtml($('qAnswer')?.innerHTML||''),solutionHtml=safeRichHtml($('qSolution')?.innerHTML||''),noteHtml=safeRichHtml($('qNote')?.innerHTML||'');
 const answer=plainFromRichHtml(answerHtml),solution=plainFromRichHtml(solutionHtml),note=plainFromRichHtml(noteHtml);
 const lessonRecord=db.lessons.find(l=>l.id===val('qLesson'));if(!lessonRecord)return toast('Chọn bài học để xác định mã câu theo cấu trúc Khối–Chương–Bài.');
 let code=val('qCode').trim();try{if(!code)code=makeAutoQuestionCode(type,grade,lessonRecord.chapterRoman||lessonRecord.chapter,lessonRecord.lessonNo||lessonRecord.lesson,db.bank.filter(q=>q.id!==id));}catch(e){return toast(e.message)}
 if(db.bank.some(q=>q.id!==id&&String(q.code||'').trim().toLocaleUpperCase('vi')===code.trim().toLocaleUpperCase('vi')))return toast('Mã câu đã tồn tại. Hãy nhập mã khác hoặc để trống để hệ thống tự tạo mã duy nhất.');
 const obj={id:id||uid(),subject:subject().name,code,codeShort:questionTypeShort(type),matrixId:val('bankMatrix'),yccdId:val('qYccd'),grade,chapter:lessonRecord.chapter,chapterShort:lessonRecord.chapterRoman||chapterRomanOnly(lessonRecord.chapter),lesson:lessonRecord.lesson,lessonShort:String(lessonRecord.lessonNo||lessonNumberOnly(lessonRecord.lesson)),lessonId:lessonRecord.id,type,typeShort:questionTypeShort(type),level,levelShort:questionLevelShort(level),text,questionHtml,options,optionHtmls,answer,answerHtml,solution,solutionHtml,note,noteHtml,markingGuide:note,score:Number(val('qScore')||.25),created:new Date().toISOString()};
 const i=db.bank.findIndex(x=>x.id===id);if(i>=0)db.bank[i]=obj;else db.bank.push(obj);saveDB();renderBank();clearQuestion();toast('Đã lưu câu hỏi '+obj.code);
}
function editQuestion(id){const x=db.bank.find(q=>q.id===id);if(!x)return;$('qId').value=x.id;$('qCode').value=x.code;$('qGrade').value=x.grade;if(x.matrixId)$('bankMatrix').value=x.matrixId;renderBankTree();fillLessonSelect();$('qLesson').value=x.lessonId||'';$('qYccd').value=x.yccdId||'';$('qType').value=x.type;$('qLevel').value=x.level;setRichEditor('qText',x.questionHtml,x.text);['A','B','C','D'].forEach((label,j)=>setRichEditor('q'+label,x.optionHtmls?.[j],x.options?.[j]||''));setRichEditor('qAnswer',x.answerHtml,x.answer);setRichEditor('qSolution',x.solutionHtml,x.solution);setRichEditor('qNote',x.noteHtml,x.note||x.markingGuide||'');$('qScore').value=x.score;richEditorSetup();}

function deleteQuestion(id){if(!confirm('Xóa câu hỏi khỏi ngân hàng?'))return;db.bank=db.bank.filter(x=>x.id!==id);saveDB();renderBank()}
// AI, EXAM, OUTLINE
function matrixContext(id){
 const m=db.matrices.find(x=>x.id===id);if(!m)return '';
 const sub=db.subjects.find(x=>x.name===m.subject)||subject();
 const rows=(m.rows||[]).map(r=>{
  const y=db.yccds.find(x=>x.id===r.yccdId)||{};
  const linkedLesson=db.lessons.find(x=>x.id===(r.lessonId||y.lessonLink))||{};
  const codes=Array.isArray(r.competencyCodes)?r.competencyCodes:String(r.competency||'').split(/[,;\s]+/).filter(Boolean);
  const competences=(sub.competencies||[]).filter(x=>codes.includes(x.code||x.shortCode));
  return {
   rowId:r.id,chapter:r.chapter,topic:r.topic,unit:r.unit,lessonId:r.lessonId||y.lessonLink||null,
   lessonName:linkedLesson.lesson||r.lesson||null,yccdId:r.yccdId||y.id||null,
   yccdExact:r.yccd||y.text||y.exactText||'',yccdSource:y.source||y.sourceFile||null,yccdPage:y.page||null,
   level:r.level,competencyCodes:codes,competencyNames:competences.map(x=>x.componentName||x.displayName||x.fullName||x.name||x.code),
   competenceDescriptions:competences.map(x=>x.description||x.components||''),
   types:(r.types||[]).map((t,i)=>({name:m.typeDefs?.[i]||sub.types?.[i]?.name||'',count:Number(t.count||0),items:Number(t.items||0),score:Number(t.score||0),questionPoints:Array.isArray(t.questionPoints)?t.questionPoints:undefined}))
  };
 });
 return JSON.stringify({
  matrixId:m.id,name:m.name,subject:m.subject||sub.name,grade:m.grade,type:m.type,time:m.time,total:m.total,
  matrixSavedAt:m.updated||m.created||null,specificationSavedAt:m.specUpdated||null,
  questionTypes:(m.typeDefs||[]).map(name=>{const t=sub.types.find(x=>x.name===name)||{};return {name,scoring:t.scoring||{points:1},enabled:t.enabled};}),
  rows,specialInstructions:'Không thay đổi các dòng YCCĐ, số lượng, điểm, mức độ, năng lực và dạng câu đã lưu. Nếu thiếu dữ liệu nguồn, ghi rõ; không tự bổ sung.'
 },null,2);
}
function formatAIWebSources(result){
 const citations=Array.isArray(result?.citations)?result.citations:[];
 if(citations.length){
  const lines=citations.map(c=>{const title=String(c.title||c.url||'Nguồn web').replace(/[\[\]\r\n]/g,' ').trim();const url=String(c.url||'').trim();return /^https?:\/\//i.test(url)?`- [${title}](${url})`:'';}).filter(Boolean);
  if(lines.length)return `\n\n### Nguồn tham khảo trên Internet\n${lines.join('\n')}`;
 }
 return result?.searched?'\n\n> Lưu ý: Công cụ tìm kiếm đã chạy nhưng nhà cung cấp không trả về URL trích dẫn có thể xác minh trong phản hồi này. Hãy kiểm tra trực tiếp trước khi sử dụng.':'';
}
async function callAI(prompt,options={}){
 if(!window.mathExamDesktop)return 'AI chỉ hoạt động trong bản desktop.';
 const provider=db.settings.aiProvider||'openai';
 const model=provider==='gemini'?db.settings.geminiModel||'gemini-3.8-flash':db.settings.openaiModel||'gpt-6.2-sol';
 const thinkingLevel=provider==='gemini'?(db.settings.geminiThinkingLevel||'low'):(db.settings.geminiThinkingLevel||'low');
 const reasoningEffort=db.settings.openaiReasoningLevel||'medium';
 const webSearch=typeof options.webSearch==='boolean'?options.webSearch:!!db.settings.aiWebSearchEnabled;
 const result=await window.mathExamDesktop.generateAI({provider,openaiAuthMode:provider==='openai'?(db.settings.openaiAuthMode||'chatgpt-plan'):'api-key',model,thinkingLevel,reasoningEffort,webSearch,timeoutMs:300000,maxOutputTokens:16000,prompt,system:`Bạn là chuyên gia đầu ngành về môn ${subject().name} cấp THCS Việt Nam, có năng lực chuyên môn tương đương giáo viên cốt cán/nhà biên soạn trên 20 năm kinh nghiệm. Am hiểu Chương trình GDPT 2018, bộ sách Kết nối tri thức với cuộc sống, YCCĐ, đánh giá phẩm chất và năng lực, ma trận–bản đặc tả–đề kiểm tra theo Công văn 7991 và quy trình phản biện đề. Tư duy theo đặc thù môn; không áp cấu trúc của môn khác. Bám sát ma trận, bản đặc tả, YCCĐ, sách/khối và nguồn được cung cấp. Không bịa căn cứ, không tự đổi điểm, số câu, tỉ lệ, hình thức hoặc mức độ. Nếu dữ liệu thiếu/mâu thuẫn phải nêu rõ để giáo viên quyết định. Tự rà soát độ chính xác, tính phân hóa, độ rõ câu lệnh, một đáp án đúng, độ bao phủ YCCĐ và tránh trùng lặp. Công thức, thuật ngữ, bản đồ, bảng biểu và hình minh họa phải chuẩn xác. Trình bày tiếng Việt sư phạm, minh bạch giả định và không tự nhận đề đã được phê duyệt.`});
 return String(result?.text||'')+formatAIWebSources(result);
}
let examAttempts=0;
async function generateExamAI(){
 const m=db.matrices.find(x=>x.id===val('examMatrix'));
 if(!m)return toast('Hãy chọn ma trận.');
 const btn=document.querySelector('button[onclick="generateExamAI()"]');
 if(btn?.disabled)return;
 const prompt=`TẠO ĐỀ KIỂM TRA VÀ ĐÁP ÁN MÔN ${m.subject||subject().name} THEO MA TRẬN SAU. Không dùng kiến thức ngoài phạm vi môn học.
MA TRẬN JSON:
${matrixContext(m.id)}
YÊU CẦU ĐỀ:
${val('examPrompt')}
YÊU CẦU ĐÁP ÁN:
${val('answerPrompt')}
YÊU CẦU ĐỊNH DẠNG BẮT BUỘC:
- Trả kết quả thành đúng hai phần [ĐỀ KIỂM TRA] và [ĐÁP ÁN - HƯỚNG DẪN CHẤM].
- Phần đáp án phải có đáp án từng câu, thang điểm và hướng dẫn chấm chi tiết. Riêng Phần IV Tự luận bắt buộc tạo bảng Markdown có đúng 4 cột: Câu | Lời giải | Hướng dẫn chấm | Điểm; mỗi bước/chỉ báo chấm là một dòng riêng, ưu tiên chia điểm theo bước với độ chi tiết 0,25 điểm (0,25; 0,50; 0,75; ... khi phù hợp), tổng các bước phải bằng điểm câu; không tự tạo tiêu chí hoặc mức điểm không có căn cứ. Nếu đề có câu a/b thì ghi nhãn Câu 1a, Câu 1b.
- Dùng Markdown chuẩn cho tiêu đề, chữ đậm/nghiêng và danh sách; bảng Markdown phải có hàng phân cách hợp lệ; không lồng dấu Markdown sai cú pháp.
- Mọi biểu thức Toán phải viết LaTeX đầy đủ, đặt trong \u0024{...} hoặc \\( ... \\). Không để lệnh LaTeX trơ ngoài dấu phân định, nhất là \\begin{cases}...\\end{cases}.
- Hệ phương trình dùng \\begin{cases}...\\\\...\\end{cases} bên trong một công thức LaTeX; góc dùng \\widehat{ABC}; căn dùng \\sqrt{...}; song song \\parallel; vuông góc \\perp; đồng dạng \\sim; cung dùng \\overset{\\frown}{AB}.
- Mỗi câu phải có dạng câu hỏi, số câu, số điểm và phần tương ứng. Phương án A–D nên đặt mỗi phương án trên một dòng riêng.
- Khi câu Toán cần hình hình học, hãy tự dựng hình SVG chính xác bằng khối mã \`\`\`svg...\`\`\`; hình phải tự chứa, có viewBox, nhãn đỉnh/điểm, đoạn thẳng, góc, trục, đơn vị và tỉ lệ nhất quán; không dùng ảnh giả, placeholder hoặc URL bên ngoài. Không vẽ thêm quan hệ không có trong giả thiết.
- Khi câu cần đồ thị hàm số, biểu đồ, sơ đồ tình huống thực tế, hãy dựng SVG có trục, mốc chia, nhãn và dữ liệu đúng; nếu là bảng tần số, bảng giá trị, bảng thống kê hoặc dữ liệu so sánh thì bắt buộc dùng bảng Markdown có hàng tiêu đề và hàng phân cách hợp lệ, không căn bằng dấu cách.
- Nếu không cần hình/bảng thì không tạo; nếu dữ kiện không đủ để vẽ chính xác, báo rõ phần còn thiếu thay vì tự bịa.
- Đề và đáp án phải khớp số câu, không bỏ câu hoặc lặp câu.
- Kiểm tra tổng điểm đúng bằng ${m.total}; không tự đổi số câu, số ý, điểm, YCCĐ, năng lực hoặc mức độ đã lưu.
Với phần TỰ LUẬN, nếu ma trận cung cấp questionPoints thì bắt buộc gán đúng điểm riêng cho từng câu theo đúng thứ tự. ĐỐI VỚI TRẮC NGHIỆM ĐÚNG/SAI: tuân thủ cấu hình scoring trong questionTypes. Nếu scoringMode là perQuestion thì points là điểm tối đa mỗi câu, chia đều cho 4 ý. Nếu scoringMode là cumulative thì rubric[1], rubric[2], rubric[3], rubric[4] lần lượt là điểm khi đúng 1, 2, 3 hoặc cả 4 ý; tuyệt đối không tự thay mức điểm cấu hình.`;
 $('examPreview').textContent='Đang gửi yêu cầu đến AI…';
 if(btn){btn.disabled=true;btn.textContent='Đang tạo đề…';}
 const started=Date.now();
 try{
  const text=await callAI(prompt);
  const questionItems=parseExamTextToItems(text);
  currentExamPreview={title:val('examTitle'),grade:m.grade,subject:examSubjectName(),time:val('examTime'),matrixId:m.id,text,questionItems,created:new Date().toISOString()};
  setMathPreview('examPreview',text);
  examAttempts++;
  const seconds=((Date.now()-started)/1000).toFixed(1);
  $('examAttempts').textContent=`AI hoàn tất sau ${seconds} giây · Đã tách ${questionItems.length} câu để xuất DOCX. Hãy rà soát đề, đáp án, công thức và tổng điểm trước khi lưu.`;
  if(!questionItems.length){$('examAttempts').textContent+=` Cảnh báo: chưa nhận diện được cấu trúc câu hỏi; kiểm tra lại tiêu đề “Câu 1”, “PHẦN I” và dấu phân cách trước khi xuất.`;}
 }catch(e){
  $('examPreview').textContent='Lỗi AI: '+e.message+'\n\nNếu đã kết nối nhưng yêu cầu hết thời gian, hãy thử giảm số câu/độ dài đề hoặc chọn mô hình nhanh hơn. Chi tiết lỗi được giữ lại để hỗ trợ xử lý.';
  $('examAttempts').textContent='Tạo đề chưa thành công. Không xóa ma trận hoặc dữ liệu đã lưu.';
 }finally{
  if(btn){btn.disabled=false;btn.textContent='✧ Tạo bằng AI';}
 }
}
function generateExamFromBank(matrixId=null){
 const m=db.matrices.find(x=>x.id===(matrixId||val('examMatrix')))||db.matrices.find(x=>x.id===val('examMatrix'));
 if(!m)return toast('Chọn ma trận.');
 const selected=selectQuestionsForMatrix(m);
 if(selected.shortages.length)return toast('Chưa thể tạo đề vì ngân hàng thiếu câu hỏi phù hợp:\n'+selected.shortages.slice(0,12).join('\n')+(selected.shortages.length>12?'\n…':'')+'\nHãy nhập bổ sung câu hỏi đúng chủ đề/đơn vị, dạng và mức độ.');
 const planned=selected.planned,chosen=selected.chosen;
 if(!planned||chosen.length!==planned)return toast(`Số câu lấy được (${chosen.length}) chưa khớp ma trận (${planned}).`);
 const actualScore=chosen.reduce((a,q)=>a+Number(q.score||0),0),plannedScore=m.rows.reduce((a,r)=>a+rowScore(r),0);
 if(Math.abs(actualScore-plannedScore)>0.01&&!confirm(`Tổng điểm câu trong ngân hàng là ${formatPointVi(actualScore)}, khác điểm ma trận ${formatPointVi(plannedScore)}. Vẫn tạo bản nháp để rà soát?`))return;
 const order=[...new Set(chosen.map(q=>q._type||q.type))];
 const body=order.map((type,pi)=>{const qs=chosen.filter(q=>(q._type||q.type)===type);return `PHẦN ${['I','II','III','IV','V','VI'][pi]||pi+1}. ${type.toUpperCase()}\n`+qs.map((q,i)=>`Câu ${i+1}. (${formatPointVi(q.score)} điểm) ${q.text}\n${q.options?.filter(Boolean).map((o,j)=>String.fromCharCode(65+j)+'. '+o).join('    ')||''}`).join('\n\n');}).join('\n\n');
 const ans=chosen.map((q,i)=>`Câu ${i+1}: ${q.answer||'Chưa nhập đáp án'}\nLời giải: ${q.solution||'Chưa nhập lời giải'}`).join('\n\n');
 currentExamPreview={title:val('examTitle'),grade:m.grade,subject:m.subject||examSubjectName(),time:val('examTime'),matrixId:m.id,text:`[ĐỀ KIỂM TRA]\n${body}\n\n[ĐÁP ÁN - HƯỚNG DẪN CHẤM]\n${ans}`,created:new Date().toISOString(),source:'bank',questionIds:chosen.map(q=>q.id),questionItems:chosen.map(q=>({...q,_type:q._type||q.type}))};
 setMathPreview('examPreview',currentExamPreview.text);
 $('examAttempts').textContent=`Đã chọn ngẫu nhiên đủ ${chosen.length}/${planned} câu theo ma trận. Tổng điểm: ${formatPointVi(actualScore)} / ${formatPointVi(plannedScore)}. Hãy rà soát trước khi xuất DOCX.`;
}
function generateExamFromMatrixTab(){
 const matrixId=val('bankGenMatrix'),m=db.matrices.find(x=>x.id===matrixId);
 if(!m)return toast('Hãy chọn ma trận đã lưu trước khi tạo đề.');
 const matchingSubject=db.subjects.find(x=>x.name===m.subject)||db.subjects.find(x=>x.id===db.currentSubject);
 if(matchingSubject){db.currentSubject=matchingSubject.id;syncExamSubjectPicker();if($('examSubject'))$('examSubject').value=matchingSubject.id;}
 if($('examMatrix'))$('examMatrix').value=m.id;
 if($('examGrade'))$('examGrade').value=String(m.grade||6);
 if($('examTime'))$('examTime').value=Number(m.time||90);
 if($('examTitle'))$('examTitle').value=(val('bankGenTitle')||m.name||'ĐỀ KIỂM TRA').trim();
 if($('examCode'))$('examCode').value=(val('bankGenCode')||'T9001').trim();
 generateExamFromBank(m.id);
 if(!currentExamPreview)return;
 currentExamPreview={...currentExamPreview,title:val('examTitle'),grade:Number(m.grade||6),subject:m.subject||matchingSubject?.name||subject().name,time:Number(m.time||90),code:val('examCode'),matrixId:m.id};
 setMathPreview('bankGenPreview',currentExamPreview.text);
 const status=$('bankGenStatus');if(status)status.textContent=$('examAttempts')?.textContent||'Đề đã được tạo. Hãy xem trước và rà soát trước khi lưu.';
 window.mathRender?.($('bankGenPreview'));
 saveDB();
}
function stripExamMarkdownLine(value){
 const fn=window.MathExamMarkdown?.stripMarkdownForStructure;
 return fn?fn(String(value??'')):String(value??'').replace(/^\s{0,3}#{1,6}\s+/,'').replace(/\*\*(.*?)\*\*/g,'$1').replace(/(?<!\*)\*([^*]+)\*(?!\*)/g,'$1').trim();
}
function parseExamQuestionHeader(value){
 const clean=stripExamMarkdownLine(value).trim();
 const match=clean.match(/^Câu\s*(\d+)\s*(.*)$/i);
 if(!match)return null;
 let rest=match[2]||'';
 const scoreMatch=rest.match(/\((\d+(?:[.,]\d+)?)\s*điểm\)/i);
 const score=scoreMatch?Number(scoreMatch[1].replace(',','.')):0;
 rest=rest.replace(/\(\d+(?:[.,]\d+)?\s*điểm\)/i,'').replace(/^\s*[:.)-]\s*/,'').trim();
 return {number:Number(match[1]),score,stem:rest};
}
function parseAnswerMarkingRows(answerText){
 const lines=String(answerText||'').split(/\r?\n/);const found=[];
 const parseRow=line=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(x=>x.trim());
 for(let i=0;i<lines.length;i++){
  const line=lines[i].trim();if(!line.startsWith('|')||i+1>=lines.length||!lines[i+1].trim().startsWith('|'))continue;
  const head=parseRow(line).map(x=>stripExamMarkdownLine(x).toLocaleLowerCase('vi'));
  const ix=(...aliases)=>head.findIndex(h=>aliases.some(a=>h.includes(a)));
  const ci=ix('câu'),si=ix('lời giải','lược giải','giải chi tiết'),mi=ix('hướng dẫn chấm','ghi chú'),pi=ix('điểm');
  if(ci<0||si<0||mi<0||pi<0)continue;
  i++;
  while(i+1<lines.length&&/^\s*\|\s*:?-{2,}/.test(lines[i+1]))i++;
  for(i++;i<lines.length&&lines[i].trim().startsWith('|');i++){
   const row=parseRow(lines[i]);const label=stripExamMarkdownLine(row[ci]||'').trim();if(!label)continue;
   const num=Number((label.match(/(\d+)/)||[])[1]||0);const rawScore=String(row[pi]||'').replace(/[^\d,.-]/g,'').replace(',','.');const score=Number(rawScore)||0;
   found.push({questionNumber:num,label,solution:row[si]||'',markingGuide:row[mi]||'',score});
  }
  i--;
 }
 return found;
}
function parseExamTextToItems(source){
 const parts=splitExamText(String(source||''));
 const lines=parts.exam.split(/\r?\n/);
 let type='Tự luận',buf=null,items=[];
 const typeOf=h=>/nhiều lựa chọn|nhiều phương án/i.test(h)?'Trắc nghiệm nhiều lựa chọn':/đúng\s*[-–/]?\s*sai/i.test(h)?'Trắc nghiệm đúng / sai':/trả lời ngắn/i.test(h)?'Trắc nghiệm trả lời ngắn':/ghép cột/i.test(h)?'Trắc nghiệm ghép cột':/sắp xếp/i.test(h)?'Trắc nghiệm sắp xếp':'Tự luận';
 const flush=()=>{
  if(!buf)return;
  const raw=buf.lines.join('\n').trim();
  if(!raw){buf=null;return;}
  const svgBlocks=[];
  const textWithoutSvg=raw.replace(/```\s*svg\s*\n([\s\S]*?)\n```/gi,(_match,svgSource)=>{
   const clean=window.MathExamMarkdown?.sanitizeSvgPreview?.(svgSource)||'';
   if(clean){const encoded=btoa(unescape(encodeURIComponent(clean)));svgBlocks.push(`<p><img src=\"data:image/svg+xml;base64,${encoded}\" /></p>`);}
   return '';
  }).trim();
  const opts={};const remain=[];
  for(const line of textWithoutSvg.split(/\r?\n/)){
   const normalized=stripExamMarkdownLine(line);
   const option=normalized.match(/^\s*([A-D])[.、)]\s*(.*)$/i);
   if(option)opts[option[1].toUpperCase()]=option[2];else remain.push(line);
  }
  items.push({id:uid(),number:buf.number,type,level:'',text:remain.join('\n'),options:['A','B','C','D'].map(k=>opts[k]||''),questionHtml:svgBlocks.join(''),score:buf.score,answer:'',solution:'',source:'AI'});
  buf=null;
 };
 for(const line of lines){
  const clean=stripExamMarkdownLine(line).trim();
  const section=clean.match(/^PHẦN\s+[IVX0-9]+\s*[.:–-]?\s*(.*)$/i);
  if(section){flush();type=typeOf(section[1]);continue;}
  const question=parseExamQuestionHeader(line);
  if(question){flush();buf={number:question.number,score:question.score,lines:question.stem?[question.stem]:[]};continue;}
  if(buf)buf.lines.push(line);
 }
 flush();
 const answerLines=parts.answer.split(/\r?\n/);
 const answerStarts=[];
 answerLines.forEach((line,index)=>{
  const clean=stripExamMarkdownLine(line).trim();
  if(parseExamQuestionHeader(line)||/^(?:Đáp án\s*)?Câu\s*\d+\b/i.test(clean))answerStarts.push(index);
 });
 for(let index=0;index<items.length;index++){
  const item=items[index],start=answerStarts[index];
  if(start===undefined)continue;
  const first=stripExamMarkdownLine(answerLines[start])
   .replace(/^(?:Đáp án\s*)?Câu\s*\d+\s*/i,'')
   .replace(/^\(\d+(?:[.,]\d+)?\s*điểm\)\s*/i,'')
   .replace(/^[:.)-]\s*/,'').trim();
  const solution=[first];
  const nextStart=answerStarts[index+1]??answerLines.length;
  for(let i=start+1;i<nextStart;i++)solution.push(answerLines[i]);
  item.answer=first;
  item.solution=solution.filter(Boolean).join('\n').trim();
 }
 const markingRows=parseAnswerMarkingRows(parts.answer);
 markingRows.forEach(step=>{const target=items.find((x,i)=>Number(x.number||i+1)===step.questionNumber&&x.type==='Tự luận');if(target){target.markingSteps=target.markingSteps||[];target.markingSteps.push(step);}});
 items.forEach(item=>{if(item.markingSteps?.length){item.solution=item.markingSteps.map(x=>x.solution).filter(Boolean).join('\n');item.markingGuide=item.markingSteps.map(x=>x.markingGuide).filter(Boolean).join('\n');const sum=item.markingSteps.reduce((a,x)=>a+Number(x.score||0),0);if(sum>0)item.score=+sum.toFixed(3);}});
 return items;
}
function parseExamDocxPlainToItems(source,html){
 const text=String(source||'');
 const answerMarker=/(?:^|\n)\s*BẢNG\s*ĐÁP\s*ÁN[\s,\-–]*/i.exec(text);
 // Remove misplaced or duplicated end markers but retain every question before the answer-key heading.
 let body=answerMarker?text.slice(0,answerMarker.index):splitExamText(text).exam;
 body=body.replace(/^\s*---\s*HẾT\s*---\s*$/gim,'').trim();
 const lines=body.split(/\r?\n/);let type='Tự luận',buf=null,number=0,items=[];
 const typeOf=h=>/nhiều lựa chọn|nhiều phương án/i.test(h)?'Trắc nghiệm nhiều lựa chọn':/đúng\s*[-–/]?\s*sai/i.test(h)?'Trắc nghiệm đúng / sai':/trả lời ngắn/i.test(h)?'Trắc nghiệm trả lời ngắn':/ghép cột/i.test(h)?'Trắc nghiệm ghép cột':/sắp xếp/i.test(h)?'Trắc nghiệm sắp xếp':'Tự luận';
 const parseOptions=raw=>{
  const opts={A:'',B:'',C:'',D:''};let cleaned=[];
  for(const line of String(raw||'').split(/\r?\n/)){
   const re=/(?:^|\t|\s{2,})([A-D])[.、)]\s*([\s\S]*?)(?=(?:\t|\s{2,})[A-D][.、)]\s*|$)/gi;let matches=[...line.matchAll(re)];
   if(matches.length>=2){for(const m of matches)opts[m[1].toUpperCase()]=m[2].trim();continue;}
   const one=line.match(/^\s*([A-D])[.、)]\s*(.*)$/i);if(one){opts[one[1].toUpperCase()]=one[2].trim();continue;}
   cleaned.push(line);
  }
  return {options:['A','B','C','D'].map(k=>opts[k]),text:cleaned.join('\n').trim()};
 };
 const flush=()=>{if(!buf)return;const parsed=parseOptions(buf.raw);const score=Number((buf.raw.match(/\(([\d,.]+)\s*điểm\)/i)||[])[1]?.replace(',','.')||0);const stem=parsed.text.replace(/^\s*\([\d,.]+\s*điểm\)\s*/i,'').trim();const optionsHtml=parsed.options.map((v,i)=>v?`<p>${'ABCD'[i]}. ${esc(v)}</p>`:'').join('');items.push({id:uid(),type:buf.type,section:buf.section,questionNumber:buf.number,level:'',text:stem,options:parsed.options,questionHtml:`<p>${esc(stem).replace(/\n/g,'<br>')}</p>${optionsHtml}`,score,answer:'',solution:'',source:'DOCX'});buf=null;};
 let section='';
 for(const line of lines){
  const h=line.match(/^\s*PHẦN\s+[IVXLCDM]+\s*[.:–-]\s*(.+)/i);
  if(h){flush();section=h[1].trim();type=typeOf(section);continue;}
  const q=line.match(/^\s*Câu\s*(\d+)\s*[.:)]\s*(.*)$/i);
  if(q){flush();number=Number(q[1]);buf={type,section,number,raw:q[2]||''};continue;}
  if(buf)buf.raw+=(buf.raw?'\n':'')+line;
 }
 flush();
 // Read answer/marking tables from Mammoth HTML. Keep the original DOCX alongside each converted record.
 if(html&&typeof DOMParser!=='undefined'){
  try{
   const doc=new DOMParser().parseFromString(String(html),'text/html');
   const tables=[...doc.querySelectorAll('table')].map(table=>[...table.querySelectorAll('tr')].map(tr=>[...tr.querySelectorAll('th,td')].map(c=>(c.innerText||c.textContent||'').replace(/\u00a0/g,' ').trim()))).filter(rows=>rows.length>1);
   const findByType=regex=>items.filter(q=>regex.test(q.type));
   for(const rows of tables){
    const head=(rows[0]||[]).map(x=>x.toLocaleLowerCase('vi'));
    if(head.some(x=>x.includes('lược giải')||x.includes('lời giải'))||head.some(x=>x.includes('hướng dẫn chấm'))){
      const essays=findByType(/tự\s*luận/i);const byNo=new Map();
      for(const row of rows.slice(1)){const label=String(row[0]||'').trim();const m=label.match(/(?:câu\s*)?(\d+)/i);if(!m)continue;const no=Number(m[1]);if(!byNo.has(no))byNo.set(no,{solution:[],rubric:[],steps:[],score:0});const entry=byNo.get(no);const nums=String(row[3]||'').match(/\d+(?:[,.]\d+)?/g)||[];const stepScore=nums.reduce((a,v)=>a+Number(v.replace(',','.')),0);if(row[1])entry.solution.push(String(row[1]).trim());if(row[2])entry.rubric.push(String(row[2]).trim());entry.steps.push({label,solution:String(row[1]||''),markingGuide:String(row[2]||''),score:stepScore});entry.score+=stepScore;}
      essays.forEach(q=>{const e=byNo.get(Number(q.questionNumber));if(e){q.solution=e.solution.join('\n');q.markingGuide=e.rubric.join('\n');q.note=q.markingGuide;q.markingSteps=e.steps;if(e.score>0)q.score=+e.score.toFixed(3);}});continue;
    }
    if(head[0]?.includes('câu')&&head.slice(1).some(x=>['a','b','c','d'].includes(x))){
      const tf=findByType(/đúng\s*[-–/]?\s*sai/i);for(const row of rows.slice(1)){const no=Number(row[0]);const q=tf.find(x=>Number(x.questionNumber)===no);if(q)q.answer=['a','b','c','d'].map((l,i)=>row[i+1]?`${l}) ${row[i+1]}`:'').filter(Boolean).join('; ');}continue;
    }
    if(head[0]?.includes('câu')&&rows[1]?.[0]?.toLocaleLowerCase('vi').includes('đáp án')){
      const answerRow=rows[1];const isMC=head.length>=5;const qs=findByType(isMC?/nhiều lựa chọn/i:/trả lời ngắn/i);
      head.slice(1).forEach((label,i)=>{const q=qs.find(x=>Number(x.questionNumber)===Number(label))||qs[i];if(q)q.answer=answerRow[i+1]||'';});continue;
    }
   }
  }catch(err){console.warn('DOCX answer-table parse failed',err);}
 }
 return items;
}

function stripRichPrefix(node,count){
 const clone=node.cloneNode(true),walker=document.createTreeWalker(clone,NodeFilter.SHOW_TEXT);let remaining=count,textNode;
 while(remaining>0&&(textNode=walker.nextNode())){const value=textNode.nodeValue||'',take=Math.min(value.length,remaining);textNode.nodeValue=value.slice(take);remaining-=take;}
 return clone.innerHTML;
}
function parseExamDocxRichHtml(html){
 if(typeof DOMParser==='undefined'||!String(html||'').trim())return [];
 const doc=new DOMParser().parseFromString(String(html),'text/html'),blocks=[...doc.body.children];
 if(!blocks.length)return [];
 const items=[];let section='',kind='Tự luận',current=null;
 const inferType=value=>/nhiều lựa chọn|nhiều phương án/i.test(value)?'Trắc nghiệm nhiều lựa chọn':/đúng\s*[-–/]?\s*sai/i.test(value)?'Trắc nghiệm đúng / sai':/trả lời ngắn/i.test(value)?'Trắc nghiệm trả lời ngắn':/ghép cột/i.test(value)?'Trắc nghiệm ghép cột':/sắp xếp/i.test(value)?'Trắc nghiệm sắp xếp':'Tự luận';
 const plain=node=>String(node?.innerText||node?.textContent||'').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
 const flush=()=>{if(!current)return;const body=current.questionHtml.join('');current.questionHtml=body||'<p></p>';current.text=plainFromRichHtml(current.questionHtml);current.options=current.optionHtmls.map(plainFromRichHtml);if(current.type==='Tự luận'&&current.optionHtmls.filter(Boolean).length>=2)current.type='Trắc nghiệm nhiều lựa chọn';current._type=current.type;items.push(current);current=null;};
 for(const block of blocks){
  const text=plain(block);if(!text)continue;
  if(/^(?:BẢNG\s*)?ĐÁP\s*ÁN/i.test(text)||/^HƯỚNG\s*DẪN\s*CHẤM/i.test(text)){flush();break;}
  const part=text.match(/^PHẦN\s+[IVXLCDM0-9]+\s*[.:–-]\s*(.+)$/i)||text.match(/^(?:[IVXLCDM]+|[1-9])\s*[.)、:-]\s*((?:TRẮC NGHIỆM|TỰ LUẬN|ĐÚNG\s*[-–/]?\s*SAI|TRẢ LỜI NGẮN|GHÉP CỘT|SẮP XẾP).*)$/i);if(part){flush();section=part[1].trim();kind=inferType(section);continue;}
  const qmatch=text.match(/^Câu\s*(\d+)\s*[.:)]\s*/i);
  if(qmatch){flush();const scoreMatch=text.match(/\(([\d,.]+)\s*điểm\)/i);current={id:uid(),type:kind,section,questionNumber:Number(qmatch[1]),text:'',questionHtml:[],options:['','','',''],optionHtmls:['','','',''],answer:'',solution:'',score:Number(scoreMatch?.[1]?.replace(',','.')||0),source:'DOCX-rich'};const rest=stripRichPrefix(block,qmatch[0].length);current.questionHtml.push(rest?`<div>${rest}</div>`:'<p></p>');continue;}
  const opt=text.match(/^([A-D])\s*[.)、:]\s*/i);
  if(opt&&current){const index='ABCD'.indexOf(opt[1].toUpperCase()),htmlPart=stripRichPrefix(block,opt[0].length);if(index>=0){current.optionHtmls[index]=htmlPart?`<div>${htmlPart}</div>`:'<p></p>';continue;}}
  if(current)current.questionHtml.push(block.outerHTML);
 }
 flush();return items;
}
function parseExamDocxToItems(source,html){
 const plain=parseExamDocxPlainToItems(source,html);const rich=parseExamDocxRichHtml(html);if(!rich.length)return plain;
 return rich.map(item=>{const old=plain.find(x=>Number(x.questionNumber||x.number)===Number(item.questionNumber));return {...(old||{}),...item,answer:old?.answer||item.answer||'',solution:old?.solution||item.solution||'',markingGuide:old?.markingGuide||item.markingGuide||'',score:Number(item.score||old?.score||0)};});
}
function docxCellTextLines(cell){
 if(!cell)return '';
 const lines=[];let current='';
 const flush=()=>{const value=current.replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').trim();if(value||lines.length)lines.push(value);current='';};
 const walk=node=>{
  if(node.nodeType===3){current+=node.nodeValue||'';return;}
  if(node.nodeType!==1)return;
  const tag=node.tagName?.toUpperCase();
  if(tag==='BR'){flush();return;}
  const block=['P','DIV','LI','TR'].includes(tag);
  if(block&&current.trim())flush();
  [...node.childNodes].forEach(walk);
  if(block)flush();
 };
 [...cell.childNodes].forEach(walk);if(current.trim())flush();
 return lines.filter((x,i)=>x||i<lines.length-1).join('\n').trim();
}
function strictBankTypeCode(raw){
 const s=String(raw||'').trim().toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
 if(['tn4','trac nghiem nhieu lua chon','trac nghiem nhieu phuong an'].includes(s))return 'TN4';
 if(['ds','tnds','trac nghiem dung sai','dung sai'].includes(s))return 'ĐS';
 if(['tln','tntln','trac nghiem tra loi ngan','tra loi ngan'].includes(s))return 'TLN';
 if(['tl','tu luan'].includes(s))return 'TL';
 if(['gc','tngc','ghep cot','trac nghiem ghep cot'].includes(s))return 'GC';
 if(['sx','tnsx','sap xep','trac nghiem sap xep'].includes(s))return 'SX';
 return '';
}
function strictBankLevelCode(raw){const s=String(raw||'').trim().toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');if(s==='b'||s==='biet')return 'B';if(s==='h'||s==='hieu')return 'H';if(s==='vc'||s==='van dung')return 'VC';return '';}
function expandTfHtml(answer){const compact=compactTrueFalseAnswer(answer);if(!/^[ĐS]{4}$/.test(compact))return `<p>${esc(String(answer||''))}</p>`;return ['a','b','c','d'].map((l,i)=>`<p>${l}) ${compact[i]==='Đ'?'Đúng':'Sai'}</p>`).join('');}
function storeImportedDocx(r,kind='source'){
 db.importedDocuments ||= [];const id=uid();const record={id,name:r.name||'Tài liệu.docx',kind,data:r.data||'',html:r.html||'',text:r.text||'',equations:r.equations||{},importedAt:new Date().toISOString()};db.importedDocuments.push(record);return id;
}
function equationImportDecision(r,options={}){
 const keepMathType=typeof options==='boolean'?options:options.keepMathType!==false;
 const keepEquation=typeof options==='boolean'?options:options.keepEquation!==false;
 const hasMathType=Number(r?.equations?.mathType||0)>0,hasEquation=Number(r?.equations?.omml||0)>0;
 r.mathHandling={keepMathType,keepEquation,mathFallbackImages:Number(r?.mathFallbackImages||0)};
 if(!hasMathType&&!hasEquation)return true;
 const unsupported=[];
 if(hasMathType&&!keepMathType&&Number(r?.mathFallbackImages||0)<Number(r?.equations?.mathType||0))unsupported.push('MathType (không đủ ảnh dự phòng trong DOCX)');
 if(hasEquation&&!keepEquation&&Number(r?.mathFallbackImages||0)<Number(r?.equations?.omml||0))unsupported.push('Word Equation (chưa trích xuất đủ ảnh dự phòng)');
 if(unsupported.length){
  const choice=confirm(`Tệp có ${r.equations.omml||0} Word Equation và ${r.equations.mathType||0} MathType.\n\nKhông thể bảo đảm chuyển ${unsupported.join(', ')} thành ảnh vì file nguồn không cung cấp đủ ảnh fallback.\n\nOK: giữ lại các đối tượng trong DOCX gốc để bảo toàn chính xác.\nCancel: hủy nhập, chuyển công thức thành ảnh trong Word rồi nạp lại.`);
  if(!choice)return false;
  r.mathHandling.keepMathType=true;r.mathHandling.keepEquation=true;
 }
 return true;
}

async function saveExamDraft(){
 if(!currentExamPreview)return toast('Chưa có bản xem trước.');
 if(!currentExamPreview.questionItems?.length)currentExamPreview.questionItems=parseExamTextToItems(currentExamPreview.text);
 const x={id:uid(),subject:subject().name,...currentExamPreview,saved:new Date().toISOString()};
 const grade=Number(x.grade||val('examGrade')||6),sid=db.currentSubject||'math';
 db.exams.push(x);db.examPublishing=db.examPublishing||[];
 const cfg=window.MEPExamCore.normalizePublishConfig({examId:x.id,subjectId:sid,subject:x.subject,grade,category:'periodic_final',deliveryMode:'none',durationMinutes:Number(x.time||90),attemptLimit:1,saveResults:true,allowReview:false,essayPolicy:'retain'},x);
 cfg.storagePath=window.MEPExamCore.storagePath(cfg,x);db.examPublishing.push(cfg);saveDB();
 try{const r=await window.mathExamDesktop?.syncExamLibrary?.({exam:x,config:cfg});if(r?.relativePath)cfg.storagePath=r.relativePath;saveDB();}catch(e){console.warn('Không đồng bộ được bản sao thư viện đề:',e);toast('Đề đã lưu trong cơ sở dữ liệu, nhưng chưa đồng bộ được tệp thư viện: '+e.message);}
 toast('Đã lưu đề vào ngân hàng đề. Trạng thái mặc định: Không thi.');fillOutlineRefs();fillShuffleSelects();window.MEPStudentPortal?.refresh?.();renderExamLibrary();
}
function splitExamText(text){const parts=text.split(/\[(ĐỀ KIỂM TRA|ĐÁP ÁN[^\]]*)\]/i);let exam='',answer='';for(let i=1;i<parts.length;i+=2){if(parts[i].toUpperCase().includes('ĐỀ'))exam=parts[i+1]||'';else answer=parts[i+1]||'';}if(!exam&&!answer){exam=text;answer='Chưa có phần đáp án tách riêng.'}return {exam:exam.trim(),answer:answer.trim()}}
function linesToSections(text){const lines=String(text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const sections=[];let cur={heading:'NỘI DUNG',items:[]};for(const line of lines){const clean=stripExamMarkdownLine(line);if(/^PHẦN\s+[IVX0-9]/i.test(clean)||/^I{1,3}\.\s/.test(clean)){if(cur.items.length)sections.push(cur);cur={heading:line,items:[]}}else cur.items.push(line)}if(cur.items.length)sections.push(cur);return sections;}
function markdownToWordBlocks(text){const lines=String(text||'').split(/\r?\n/);const paragraphs=[];const tables=[];let i=0;while(i<lines.length){let line=lines[i].trim();if(line.startsWith('|')&&i+1<lines.length&&/^\s*\|?\s*:?-{2,}/.test(lines[i+1])){const parse=x=>x.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(c=>c.trim());const headers=parse(lines[i]);i+=2;const rows=[];while(i<lines.length&&lines[i].trim().startsWith('|')){rows.push(parse(lines[i]));i++;}tables.push({headers,rows});continue;}if(line){line=line.replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g,'$1 – $2');paragraphs.push({text:line});}i++;}return {paragraphs,tables};}
async function exportExamDocs(){if(!currentExamPreview)return toast('Chưa có đề để xuất.');const {exam,answer}=splitExamText(currentExamPreview.text);const parsed=markdownToWordBlocks(answer);const answerContent=parsed.paragraphs.length||parsed.tables.length?{paragraphs:parsed.paragraphs,tables:parsed.tables}:null;const answerItems=(currentExamPreview.questionItems||[]).map((q,i)=>({...q,questionNumber:q.questionNumber??q.number??(i+1)}));const typeScoring=Object.fromEntries(subject().types.map(t=>[t.name,clone(t.scoring||{})]));const r=await window.mathExamDesktop.exportDocx({kind:'exam',title:currentExamPreview.title,org:val('examOrg')||'UBND PHƯỜNG TỊNH BIÊN',school:val('examSchool')||'TRƯỜNG THCS TỊNH BIÊN',examTitle:currentExamPreview.title,year:val('examYear'),subject:currentExamPreview.subject,time:currentExamPreview.time,code:val('examCode')||'T9001',sections:linesToSections(exam),questionItems:currentExamPreview.questionItems||null,answerItems:answerItems.length?answerItems:null,answerContent,typeScoring,templateName:'MẪU ĐỀ THI.docx',landscape:false});if(!r.canceled)toast('Đã xuất một tệp DOCX gồm đề kiểm tra và phần đáp án/lược giải ở trang sau. Hãy rà lại công thức, hình và tổng điểm trước khi in.');}
function fillOutlineRefs(){const src=val('outlineSource')||'matrix';$('outlineRef').innerHTML=src==='matrix'?db.matrices.filter(m=>!m.subject||m.subject===subject().name).map(m=>`<option value="${m.id}">${esc(m.name)} · ${esc(m.subject||subject().name)} ${m.grade}</option>`).join(''):db.exams.filter(e=>!e.subject||e.subject===subject().name).map(e=>`<option value="${e.id}">${esc(e.title)} · ${esc(e.subject||subject().name)} ${e.grade}</option>`).join('')||'<option value="">Chưa có đề lưu</option>';}
$('outlineSource')?.addEventListener('change',fillOutlineRefs);
function toggleTheory(){$('outlineTheoryBox').classList.toggle('hidden',!$('outlineTheory').checked)}
async function generateOutlineAI(){
 const source=val('outlineSource'),ref=val('outlineRef');let context='';
 if(source==='matrix')context=matrixContext(ref);else{const e=db.exams.find(x=>x.id===ref);context=e?.text||'';}
 if(!context)return toast('Chọn ma trận hoặc đề đã lưu làm nguồn trước.');
 const btn=document.querySelector('button[onclick="generateOutlineAI()"]');if(btn?.disabled)return;
 const prompt=`Hãy tạo ĐỀ CƯƠNG ÔN TẬP ${subject().name.toLocaleUpperCase('vi')} ${val('outlineGrade')} CHỈ DỰA TRÊN NGUỒN ĐÃ LƯU DƯỚI ĐÂY.
NGUỒN MA TRẬN/BẢN ĐẶC TẢ/ĐỀ ĐÃ LƯU (JSON hoặc văn bản):
${context}

${$('outlineTheory').checked?'KIẾN THỨC TRỌNG TÂM: '+val('outlineTheoryPrompt'):'Không tạo phần lý thuyết.'}
BÀI TẬP: ${val('outlineExercisePrompt')}
ĐÁP ÁN: ${val('outlineAnswerPrompt')}

YÊU CẦU BẮT BUỘC:
- Phân bố chủ đề, số lượng bài tập và mức độ theo đúng ma trận/bản đặc tả đã lưu; không bỏ sót hoặc tự thêm YCCĐ, bài học, năng lực hay điểm.
- Bài tập phải bao phủ những YCCĐ/đơn vị kiến thức có trong nguồn; mỗi bài tập phải ghi rõ dạng và mức độ phù hợp.
- Đáp án/hướng dẫn giải phải khớp từng bài tập, giải thích đủ bước hoặc nêu rõ tiêu chí thực hiện/chấm theo đặc thù môn.
- Trả đúng hai phần [ĐỀ CƯƠNG] và [ĐÁP ÁN - HƯỚNG DẪN GIẢI]. Dùng Markdown chuẩn cho tiêu đề, chữ đậm/nghiêng và danh sách.
- Nếu có Toán, mọi biểu thức phải ở dạng LaTeX được bao trong \u0024{...} hoặc \\( ... \\). Không để lệnh LaTeX trơ. Dùng \\widehat{ABC} cho góc, \\sqrt{...} cho căn, \\parallel, \\perp, \\sim và \\overset{\\frown}{AB} đúng ngữ cảnh; hệ phương trình dùng \\begin{cases}...\\\\...\\end{cases} bên trong delimiter LaTeX.
- Nếu nguồn không đủ thông tin để tạo một phần chính xác, ghi rõ giới hạn thay vì tự bịa.`;
 $('outlinePreview').textContent='Đang gửi yêu cầu tạo đề cương đến AI…';if(btn){btn.disabled=true;btn.textContent='Đang tạo đề cương…';}
 const started=Date.now();
 try{
  const text=await callAI(prompt);
  currentOutlinePreview={title:'ĐỀ CƯƠNG ÔN TẬP '+subject().name.toLocaleUpperCase('vi')+' '+val('outlineGrade'),grade:val('outlineGrade'),text,source,ref,created:new Date().toISOString()};
  setMathPreview('outlinePreview',text);
  const seconds=((Date.now()-started)/1000).toFixed(1);$('outlinePreview').dataset.elapsed=seconds;
  if($('outlineAttempts'))$('outlineAttempts').textContent=`AI hoàn tất sau ${seconds} giây. Hãy rà soát độ bao phủ ma trận, đáp án và công thức trước khi lưu.`;
 }catch(e){$('outlinePreview').textContent='Lỗi AI: '+e.message;if($('outlineAttempts'))$('outlineAttempts').textContent='Tạo đề cương chưa thành công; không thay đổi ma trận hoặc dữ liệu đã lưu.';}
 finally{if(btn){btn.disabled=false;btn.textContent='✧ Tạo đề cương bằng AI';}}
}
function saveOutlineDraft(){if(!currentOutlinePreview)return toast('Chưa có bản xem trước.');db.outlines.push({id:uid(),subject:subject().name,...currentOutlinePreview,saved:new Date().toISOString()});saveDB();toast('Đã lưu đề cương.');}
async function exportOutlineDocs(){if(!currentOutlinePreview)return toast('Chưa có đề cương.');const normalized=currentOutlinePreview.text.replace('[ĐỀ CƯƠNG]','[ĐỀ KIỂM TRA]');const [main,ans]=splitExamText(normalized);const mainBlocks=markdownToWordBlocks(main),answerBlocks=markdownToWordBlocks(ans);const r=await window.mathExamDesktop.exportDocx({title:currentOutlinePreview.title,paragraphs:mainBlocks.paragraphs,tables:mainBlocks.tables,landscape:false});if(r.canceled)return;const a=await window.mathExamDesktop.exportDocx({title:'Dap_an_'+currentOutlinePreview.title,paragraphs:answerBlocks.paragraphs,tables:answerBlocks.tables,landscape:false});if(!a.canceled)toast('Đã xuất đề cương và đáp án DOCX theo trang đứng, Times New Roman 13 và giãn dòng 1,15.');}
// SHUFFLE
async function chooseOutputFolder(){const r=await window.mathExamDesktop.chooseFolder();if(!r.canceled)$('shFolder').value=r.path}
function generateCodes(){if(typeof window.MEP32_generateCodes==='function'){window.MEP32_generateCodes();return;}toast('Chưa khởi tạo bộ sinh mã đề.');}

function renderCodes(){$('codeInputs').innerHTML=(db.shuffleCodes||[]).map((c,i)=>`<div class="field"><label>Mã đề ${i+1}</label><input value="${esc(c)}" onchange="db.shuffleCodes[${i}]=this.value;saveDB()"></div>`).join('')}
function pasteCodes(){const t=prompt('Dán danh sách mã đề, mỗi mã một dòng:');if(t){const a=t.split(/[\s,;]+/).filter(Boolean);if(new Set(a).size!==a.length)return toast('Danh sách có mã trùng. Hãy kiểm tra lại.');db.shuffleCodes=a;db.shuffleCodesFresh=true;renderCodes();saveDB()}}
function fillShuffleSelects(){$('shuffleExam').innerHTML=db.exams.filter(e=>!e.subject||e.subject===subject().name).map(e=>`<option value="${e.id}">${esc(e.title)} · ${e.grade}</option>`).join('')||'<option value="">Chưa có đề đã lưu</option>';fillMatrixSelects();if(!db.shuffleCodes?.length)generateCodes();else renderCodes()}
function shuffleOptions(q){
 if(!Array.isArray(q.options)||q.options.filter(Boolean).length<2||!String(q.type||'').toLowerCase().includes('nhiều lựa chọn'))return q;
 const old=q.options.slice(),answer=String(q.answer||'').trim();const correctIndex=/^[A-D]$/i.test(answer)?answer.toUpperCase().charCodeAt(0)-65:old.findIndex(x=>String(x).trim()===answer);
 const order=old.map((x,i)=>x?i:-1).filter(i=>i>=0);for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 if(q.questionHtml){
  const doc=new DOMParser().parseFromString(`<div id="mepShuffleRoot">${q.questionHtml}</div>`,'text/html'),root=doc.getElementById('mepShuffleRoot');
  const optionNodes=[...root.querySelectorAll('p,li')].filter(el=>/^\s*[A-D][.、)]\s*/i.test(el.textContent||''));
  const byLetter={};optionNodes.forEach(el=>{const l=(el.textContent.match(/^\s*([A-D])[.、)]/i)||[])[1]?.toUpperCase();if(l)byLetter[l]=el;});
  const required=order.map(i=>'ABCD'[i]);if(!required.every(l=>byLetter[l])||new Set(optionNodes.map(x=>x.parentNode)).size!==1)return q;
  const parent=optionNodes[0].parentNode;optionNodes.forEach(x=>x.remove());
  const moveLabel=(el,label)=>{const w=doc.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(/^\s*[A-D][.、)]\s*/i.test(n.nodeValue||'')){n.nodeValue=n.nodeValue.replace(/^\s*[A-D][.、)]\s*/i,label+'. ');return true;}}return false;};
  order.forEach((oldIndex,newIndex)=>{const el=byLetter['ABCD'[oldIndex]];moveLabel(el,'ABCD'[newIndex]);parent.appendChild(el);});
  q.questionHtml=root.innerHTML;
 }
 q.options=order.map(i=>old[i]);if(correctIndex>=0){const next=order.indexOf(correctIndex);if(next>=0)q.answer=String.fromCharCode(65+next);}return q;
}
function selectQuestionsForMatrix(m){
 const mSubject=m.subject||subject().name;
 const pool=db.bank.filter(q=>Number(q.grade)===Number(m.grade)&&(!q.subject||q.subject===mSubject));
 const used=new Set(),chosen=[],shortages=[];
 const randomTake=arr=>{const copy=arr.slice();for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;};
 for(const r of m.rows||[]){
  const y=db.yccds.find(x=>x.id===r.yccdId),lessonIds=new Set([...(r.lessonIds||[]),r.lessonId,...(y?.lessonLinks||[]),y?.lessonLink].filter(Boolean));
  const topicNo=Number(y?.topicNo||r.topicNo||0),unitNo=Number(y?.unitNo||r.unitNo||0);
  const topic=String(r.topic||y?.topic||'').trim(),unit=String(r.unit||y?.unit||'').trim(),chapter=String(r.chapter||r.chapterShort||'').trim();
  for(let ti=0;ti<(m.typeDefs||[]).length;ti++){
   const need=Math.max(0,Number(r.types?.[ti]?.count||0));if(!need)continue;const type=m.typeDefs[ti],level=normalizeQuestionLevel(r.level);
   const base=pool.filter(q=>!used.has(q.id)&&normalizeQuestionType(q.type)===normalizeQuestionType(type)&&normalizeQuestionLevel(q.level)===level);
   const exact=base.filter(q=>q.yccdId===r.yccdId);
   const lesson=base.filter(q=>q.lessonId&&lessonIds.has(q.lessonId));
   const sameUnit=base.filter(q=>q.topicNo!=null&&topicNo&&Number(q.topicNo)===topicNo&&(!unitNo||Number(q.unitNo||0)===unitNo));
   const sameTopic=base.filter(q=>q.topicNo!=null&&topicNo&&Number(q.topicNo)===topicNo&&(!q.unitNo||!unitNo));
   const sameChapter=base.filter(q=>chapter&&String(q.chapter||q.chapterShort||'').trim()===chapter);
   const general=base.filter(q=>!q.yccdId&&!q.lessonId&&!q.topicNo&&!q.chapter);
   const ranked=[...new Map([...exact,...lesson,...sameUnit,...sameTopic,...sameChapter,...general].map(q=>[q.id,q])).values()];
   const remaining=ranked.length?ranked:base.filter(q=>!q.yccdId&&!q.lessonId&&!q.topicNo);
   const candidates=randomTake(remaining);
   let supplied=0;
   for(let n=0;n<need;n++){
    const q=candidates.shift();
    if(!q)break;
    supplied++;used.add(q.id);const plannedPoint=matrixQuestionPoint(r,ti,n,type);
    chosen.push({...q,type:normalizeQuestionType(q.type),level:normalizeQuestionLevel(q.level),score:plannedPoint,_matrixTypeIndex:ti,_matrixQuestionIndex:n,_type:normalizeQuestionType(type),_level:r.level,_row:r.id});
   }
   if(supplied<need){
    const label=[topicNo?`Chủ đề ${topicNo}`:topic,unitNo?`Đơn vị ${unitNo}`:unit,unit||r.yccd].filter(Boolean).join(' · ');
    shortages.push(`${label||chapter||'YCCĐ '+r.yccdId} | ${type} | ${level}: cần ${need}, có ${supplied}, thiếu ${need-supplied}`);
   }
  }
 }
 const planned=(m.rows||[]).reduce((a,r)=>a+(r.types||[]).reduce((z,t)=>z+Number(t.count||0),0),0);
 return {chosen,shortages,planned};
}
function shuffleFromBank(){
 const m=db.matrices.find(x=>x.id===val('shuffleMatrix'));if(!m)return toast('Chọn ma trận để trộn đề.');
 const n=Math.max(1,Math.min(50,Number(val('shCount')||4)));if(!db.shuffleCodes?.length||db.shuffleCodes.length!==n)generateCodes();if(db.shuffleCodes.length!==n)return;
 if(new Set(db.shuffleCodes).size!==db.shuffleCodes.length)return toast('Mã đề đang bị trùng. Hãy tạo lại hoặc sửa mã.');
 const variants=[];
 for(let i=0;i<n;i++){const selected=selectQuestionsForMatrix(m);if(selected.shortages.length)return toast('Không đủ câu hỏi để tạo đề theo ma trận:\n'+selected.shortages.slice(0,8).join('\n'));if(selected.chosen.length!==selected.planned)return toast('Số câu ngân hàng không khớp ma trận.');let questions=selected.chosen.map(q=>shuffleOptions({...q,options:[...(q.options||[])]}));for(let j=questions.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[questions[j],questions[k]]=[questions[k],questions[j]];}variants.push({code:db.shuffleCodes[i],questions,matrixId:m.id,batchId:db.lastShuffleBatchId||(db.lastShuffleBatchId=uid())});}
 db.lastShuffle=variants;saveDB();$('shufflePreview').textContent=variants.map(v=>`MÃ ĐỀ ${v.code}\n`+v.questions.map((q,j)=>`Câu ${j+1}. (${q.score} điểm) ${q.text}\n${q.options?.filter(Boolean).map((o,k)=>String.fromCharCode(65+k)+'. '+o).join('    ')}`).join('\n')).join('\n\n----------------\n\n');
}
async function exportShuffled(){
 const variants=db.lastShuffle||[];if(!variants.length)return toast('Chưa trộn đề.');
 const toItems=v=>v.questions.map(q=>({...q,_type:q._type||q.type,_level:q._level||q.level}));
 const payloadFor=(v,title)=>({kind:'exam',title,org:val('shOrg')||'UBND PHƯỜNG TỊNH BIÊN',school:val('shSchool')||'TRƯỜNG THCS TỊNH BIÊN',examTitle:val('shExamTitle')||'ĐỀ KIỂM TRA',year:val('examYear'),subject:val('shSubject')||subject().name,time:val('shTime')||90,code:v.code,questionItems:toItems(v),answerItems:$('shAnswerTable').checked?toItems(v):null,answerContent:null,outputFolder:val('shFolder'),typeScoring:Object.fromEntries(subject().types.map(t=>[t.name,clone(t.scoring||{})])),landscape:false});
 if($('shOneFile').checked){const {filePath}=await window.mathExamDesktop.exportDocx({kind:'multi-exam',title:'CAC_MA_DE_'+val('shSubject'),variants:variants.map(v=>payloadFor(v,'MÃ ĐỀ '+v.code)),landscape:false});if(filePath)toast('Đã xuất một file DOCX gồm '+variants.length+' mã đề.');}
 else {for(const v of variants){const r=await window.mathExamDesktop.exportDocx(payloadFor(v,`${val('shSubject')}_MA_DE_${v.code}`));if(r.canceled)break;}toast('Đã gửi yêu cầu xuất các file DOCX theo từng mã đề.');}
}
async function importExamTemplate(){try{const r=await window.mathExamDesktop.importDocx();if(r.canceled)return;if(!equationImportDecision(r,{keepMathType:true,keepEquation:true}))return;examTemplateHtml=r.html;const sourceDocxId=storeImportedDocx(r,'exam-template');db.examTemplates=db.examTemplates||[];db.examTemplates.push({id:uid(),sourceDocxId,name:r.name,html:r.html,text:r.text,data:r.data||'',subject:subject().name,importedAt:new Date().toISOString()});const txt=r.text||'';const org=txt.match(/UBND[^\n]*/i)?.[0],school=txt.match(/TRƯỜNG[^\n]*/i)?.[0],title=txt.match(/KIỂM TRA[^\n]*/i)?.[0],year=txt.match(/NĂM HỌC[^\n]*/i)?.[0],subjectLine=txt.match(/MÔN:\s*[^\n]*/i)?.[0],time=txt.match(/Thời gian làm bài:\s*[^\n]*/i)?.[0],code=txt.match(/Mã đề:\s*[^\n]*/i)?.[0];if(org)$('examOrg').value=org.trim();if(school)$('examSchool').value=school.trim();if(title)$('examTitle').value=title.trim();if(year)$('examYear').value=year.replace(/NĂM HỌC:?/i,'').trim();if(subjectLine){const detected=subjectLine.replace(/MÔN:/i,'').trim();const match=db.subjects.find(s=>s.name.toLocaleLowerCase('vi')===detected.toLocaleLowerCase('vi'));if(match){db.currentSubject=match.id;$('examSubject').value=match.id;window.MEP349?.setSubject?.(match.id);}else toast('Không xác định được môn trong mẫu Word: '+detected);}if(time)$('examTime').value=(time.match(/\d+/)||['90'])[0];if(code)$('examCode').value=code.replace(/Mã đề:/i,'').trim();saveDB();$('examTemplateName').textContent='Đã nạp mẫu: '+r.name+' (đã nhận dạng thông tin đầu trang; bố cục xuất được tái tạo theo mẫu).';toast('Đã nạp mẫu Word và nhận dạng các trường tiêu đề.');}catch(e){toast('Không nạp được mẫu: '+e.message)}}
async function chooseBankExportFolder(){try{const r=await window.mathExamDesktop.chooseFolder();if(r.canceled)return;db.settings=db.settings||{};db.settings.bankExportFolder=r.path;saveDB();if($('bankExportFolder'))$('bankExportFolder').value=r.path;toast('Đã lưu thư mục xuất ngân hàng: '+r.path);}catch(e){toast('Không chọn được thư mục: '+e.message)}}
async function convertExamToBank(){try{
 const r=await window.mathExamDesktop.importDocx();if(r.canceled)return;
 if(!equationImportDecision(r,{keepMathType:$('bankKeepMathType')?.checked!==false,keepEquation:$('bankKeepEquation')?.checked!==false}))return;
 const items=parseExamDocxToItems(r.text||'',r.html||'');if(!items.length)return toast('Không tìm thấy câu hỏi có thể nhận dạng. Kiểm tra tiêu đề “PHẦN…” và dòng “Câu n.”; nội dung gốc vẫn được giữ để đối chiếu.');
 let folderPath=String(db.settings?.bankExportFolder||'').trim();
 if(!folderPath){const folder=await window.mathExamDesktop.chooseFolder();if(folder.canceled)return;folderPath=folder.path;db.settings.bankExportFolder=folderPath;saveDB();if($('bankExportFolder'))$('bankExportFolder').value=folderPath;}
 const detectedGrade=Number((r.text||'').match(/TOÁN\s*([6-9])\b/i)?.[1]||val('bankGrade')||9);
 const defaultName=`NGAN_HANG_TOAN_${detectedGrade}_${new Date().toISOString().slice(0,10).replace(/-/g,'')}.docx`;
 const output=await window.mathExamDesktop.chooseBankExportFile({folder:folderPath,defaultName});if(output.canceled)return;
 const sourceDocxId=storeImportedDocx(r,'exam-to-bank');
 const pending=items.map((q,i)=>({...q,id:uid(),code:'',grade:detectedGrade,subject:subject().name,lessonId:'',chapter:'',lesson:'',level:'',typeShort:questionTypeShort(q.type),answer:q.type==='Tự luận'?'':(q.answer||''),solution:q.type==='Tự luận'?(q.solution||''):'',note:q.markingGuide||q.note||'',score:Number(q.score||0),sourceDocxId,sourceFile:r.name,options:q.options||['','','',''],optionHtmls:q.optionHtmls||['','','','']}));
 window.__bankConvertPending=pending;window.__bankConvertMeta={filePath:output.filePath,folder:folderPath,sourceName:r.name,equations:r.equations||{},sourceData:r.data||''};
 const typeOptions=[['Trắc nghiệm nhiều lựa chọn','TN4'],['Trắc nghiệm đúng / sai','ĐS'],['Trắc nghiệm trả lời ngắn','TLN'],['Trắc nghiệm ghép cột','GC'],['Trắc nghiệm sắp xếp','SX'],['Tự luận','TL']];
 const tool=id=>window.MEPStudentPortal?.richToolbar?.(id)||'';
 openModal('Rà soát và chỉnh sửa câu hỏi trước khi lưu ngân hàng',`<div class="notice"><b>Đề nguồn:</b> ${esc(r.name)}<br><b>Thư mục đầu ra:</b> ${esc(folderPath)}<br><b>Tệp DOCX dự kiến:</b> ${esc(output.filePath)}<br><b>Nhận dạng:</b> ${Number(r.equations?.omml||0)} Word Equation · ${Number(r.equations?.mathType||0)} đối tượng MathType/OLE · ${Number(r.mathFallbackImages||0)} ảnh nhúng.<br>${r.equations?.mathType?'MathType/OLE sẽ giữ ảnh xem trước nếu DOCX có ảnh preview; đối tượng gốc được giữ kèm. Chỉ công thức Word OMML mới chuyển tự động sang LaTeX; MathType OLE không có preview/chuyển đổi chuẩn phải được giáo viên rà soát trong Word.':''}</div><p class="small muted">Mỗi câu có trình soạn thảo văn bản, công thức, bảng và ảnh. Nội dung được xem trước và chỉnh sửa trước khi ghi vào ngân hàng.</p><div class="tablewrap" style="max-height:68vh;overflow:auto"><table><thead><tr><th>STT / Loại</th><th>Mã / Mức độ / Chương / Bài</th><th>Nội dung câu hỏi</th><th>Phương án A–D (rich)</th><th>Đáp án / Lời giải / Điểm / Ghi chú</th></tr></thead><tbody>${pending.map((q,i)=>`<tr><td>${i+1}<br><select id="bcType${i}">${typeOptions.map(([v,code])=>`<option value="${v}" ${normalizeQuestionType(q.type)===v?'selected':''}>${code}</option>`).join('')}</select></td><td><input id="bcCode${i}" value="${esc(q.code||'')}" placeholder="Tự sinh" style="width:120px"><select id="bcLevel${i}"><option value="">Chưa phân loại</option><option value="B">B – Biết</option><option value="H">H – Hiểu</option><option value="VC">VC – Vận dụng</option></select><input id="bcChapter${i}" value="${esc(chapterRomanOnly(q.chapter||''))}" placeholder="Chương I, II…"><input id="bcLesson${i}" value="${esc(lessonNumberOnly(q.lesson||''))}" placeholder="Bài 1, 2…"></td><td style="min-width:360px">${tool(`bcText${i}`)}<div id="bcText${i}" class="student-rich-editor bank-rich-editor" contenteditable="true">${safeRichHtml(q.questionHtml)||`<p>${esc(q.text||'')}</p>`}</div></td><td style="min-width:320px">${['A','B','C','D'].map((a,j)=>`<div><b>${a}.</b>${tool(`bcOpt${i}_${j}`)}<div id="bcOpt${i}_${j}" class="student-rich-editor bank-rich-editor" contenteditable="true">${safeRichHtml(q.optionHtmls?.[j])||`<p>${esc(q.options?.[j]||'')}</p>`}</div></div>`).join('')}</td><td style="min-width:280px"><label>Đáp án</label><input id="bcAnswer${i}" value="${esc(q.answer||'')}" ${q.type==='Tự luận'?'disabled':''}><label>Lời giải tự luận</label>${tool(`bcSolution${i}`)}<div id="bcSolution${i}" class="student-rich-editor bank-rich-editor" contenteditable="true">${safeRichHtml(q.solutionHtml)||`<p>${esc(q.solution||'')}</p>`}</div><label>Điểm</label><input id="bcScore${i}" type="text" inputmode="decimal" value="${Number(q.score||0)>0?formatPointVi(q.score):''}"><label>Ghi chú / hướng dẫn chấm</label>${tool(`bcNote${i}`)}<div id="bcNote${i}" class="student-rich-editor bank-rich-editor" contenteditable="true">${safeRichHtml(q.noteHtml)||`<p>${esc(q.note||'')}</p>`}</div><select id="bcTfMode${i}" style="${normalizeQuestionType(q.type)==='Trắc nghiệm đúng / sai'?'':'display:none'}"><option value="">Chọn cách chấm Đ/S</option><option value="perQuestion">Điểm theo câu</option><option value="cumulative">Điểm theo lũy kế</option></select></td></tr>`).join('')}</tbody></table></div><div class="toolbar"><button class="primary" onclick="confirmConvertExamBank()">Lưu ngân hàng và xuất DOCX</button><button onclick="closeModal()">Hủy</button></div>`);
 pending.forEach((q,i)=>{const t=$('bcType'+i);t?.addEventListener('change',()=>{const essay=t.value==='Tự luận',tf=t.value==='Trắc nghiệm đúng / sai';$('bcAnswer'+i).disabled=essay;$('bcTfMode'+i).style.display=tf?'':'none';if(essay)$('bcAnswer'+i).value='';});});
 if(r.equations?.total||r.oleObjects){toast(`Đã chuyển DOCX sang bước rà soát: ${r.equations?.omml||0} OMML, ${r.equations?.mathType||0} MathType/OLE, ${r.embeddedImages||r.mathFallbackImages||0} ảnh. Công thức OLE không có ảnh xem trước cần giáo viên kiểm tra ở bản Word gốc.`);}
 }catch(e){toast('Chuyển đổi không thành công: '+e.message)}
}
async function confirmConvertExamBank(){
 const arr=window.__bankConvertPending||[],meta=window.__bankConvertMeta;
 if(!arr.length||!meta?.filePath)return toast('Thiếu dữ liệu hoặc chưa chọn tệp đầu ra. Hãy thực hiện lại thao tác chuyển đổi.');
 const records=[],taken=new Set((db.bank||[]).map(x=>String(x.code||'').trim().toLocaleUpperCase('vi')).filter(Boolean));
 try{
  for(let i=0;i<arr.length;i++){
   const q=arr[i],type=normalizeQuestionType($('bcType'+i)?.value||q.type),typeShort=questionTypeShort(type);
   const level=normalizeQuestionLevel($('bcLevel'+i)?.value||''),levelShort=questionLevelShort(level);
   const grade=Number(q.grade||val('bankGrade')||6),chapterInput=chapterRomanOnly($('bcChapter'+i)?.value||''),lessonInput=lessonNumberOnly($('bcLesson'+i)?.value||'');
   if(!Number.isInteger(grade)||grade<6||grade>9)throw new Error(`Dòng ${i+1}: khối phải là 6, 7, 8 hoặc 9.`);
   if(!chapterInput||!/^[IVXLCDM]+$/.test(chapterInput)||!/^\d+$/.test(lessonInput))throw new Error(`Dòng ${i+1}: cần xác định Chương La Mã và số thứ tự Bài trước khi chuyển vào ngân hàng.`);
   const match=db.lessons.find(l=>Number(l.grade)===grade&&(!l.subject||l.subject===subject().name)&&chapterRomanOnly(l.chapter)===chapterInput&&lessonNumberOnly(l.lesson)===lessonInput);
   if(!match)throw new Error(`Dòng ${i+1}: không tìm thấy bài ${lessonInput}, Chương ${chapterInput}, khối ${grade} trong cây chương trình môn ${subject().name}. Hãy chọn lại Chương/Bài.`);
   const questionHtml=safeRichHtml($('bcText'+i)?.innerHTML||''),questionText=plainFromRichHtml(questionHtml);if(!questionText&&!questionHtml)throw new Error(`Dòng ${i+1}: thiếu nội dung câu hỏi.`);const optionHtmls=[0,1,2,3].map(j=>safeRichHtml($(`bcOpt${i}_${j}`)?.innerHTML||'')),options=optionHtmls.map(plainFromRichHtml);
   const entered=parsePointVi($('bcScore'+i)?.value),score=Number.isFinite(entered)&&entered>=0?entered:Number(q.score||0);
   if(!Number.isFinite(score)||score<0)throw new Error(`Dòng ${i+1}: điểm không hợp lệ.`);
   const manual=String($('bcCode'+i)?.value||'').trim();
   if(manual&&taken.has(manual.toLocaleUpperCase('vi')))throw new Error(`Dòng ${i+1}: mã câu “${manual}” đã tồn tại. Hãy nhập mã khác hoặc để trống để tự sinh.`);
   const isEssay=type==='Tự luận',isTF=type==='Trắc nghiệm đúng / sai';
   const answerRaw=isEssay?'':String($('bcAnswer'+i)?.value||q.answer||'').trim();
   const answer=isTF?compactTrueFalseAnswer(answerRaw):answerRaw;
   if(isTF&&!/^[ĐS]{4}$/.test(answer))throw new Error(`Dòng ${i+1}: đáp án đúng/sai phải có đủ 4 ký tự Đ/S theo thứ tự a, b, c, d.`);
   const noteHtml=safeRichHtml($('bcNote'+i)?.innerHTML||''),noteRaw=plainFromRichHtml(noteHtml)||String(q.note||q.markingGuide||'').trim();
   let scoringMode='';
   if(isTF){scoringMode=$('bcTfMode'+i)?.value||(/lũy\s*kế|luy\s*ke/i.test(noteRaw)?'cumulative':/điểm\s*theo\s*câu|diem\s*theo\s*cau/i.test(noteRaw)?'perQuestion':'');if(!scoringMode)throw new Error(`Dòng ${i+1}: chọn “Điểm theo câu” hoặc “Điểm theo lũy kế” cho câu đúng/sai.`);}
   if(isEssay&&!noteRaw)throw new Error(`Dòng ${i+1}: câu tự luận cần ghi hướng dẫn chấm ở cột Ghi chú.`);
   const note=isTF?`${noteRaw.replace(/cho\s*điểm\s*theo\s*(câu|lũy\s*kế)/ig,'').trim()} ${scoringMode==='cumulative'?'Cho điểm theo lũy kế':'Cho điểm theo câu'}`.trim():noteRaw;
   const code=manual||makeAutoQuestionCode(type,grade,match.chapter,match.lesson,records);
   if(taken.has(code.toLocaleUpperCase('vi')))throw new Error(`Dòng ${i+1}: mã câu “${code}” bị trùng.`);taken.add(code.toLocaleUpperCase('vi'));
   const solutionHtml=isEssay?safeRichHtml($('bcSolution'+i)?.innerHTML||''):'';const solution=isEssay?plainFromRichHtml(solutionHtml):'';
   records.push({...q,code,codeShort:typeShort,grade,chapter:match.chapter,chapterShort:chapterInput,lesson:match.lesson,lessonShort:lessonInput,lessonId:match.id,type,typeShort,level,levelShort,text:questionText,questionHtml,options,optionHtmls,answer,solution,solutionHtml,note,noteHtml,markingGuide:note,scoringMode,score,created:new Date().toISOString()});
  }
  const exportRows=records.map((q,i)=>{const choices=(q.type==='Trắc nghiệm nhiều lựa chọn'||q.typeShort==='TN4')?(q.optionHtmls||[]).map((h,j)=>h?`<p><b>${'ABCD'[j]}.</b> ${h}</p>`:'').join(''):'';const tf=q.type==='Trắc nghiệm đúng / sai'||q.typeShort==='ĐS';return {stt:i+1,code:q.code,grade:q.grade,chapterNo:chapterRomanOnly(q.chapter),lessonNo:lessonNumberOnly(q.lesson),typeCode:q.typeShort,levelCode:q.levelShort,questionHtml:[q.questionHtml||`<p>${esc(q.text||'')}</p>`,choices].filter(Boolean).join(''),text:q.text,answerTN:tf?compactTrueFalseAnswer(q.answer):String(q.answer||''),solutionTL:q.solutionHtml||q.solution,note:q.noteHtml||q.note,score:q.score,type:q.type};});
  const exported=await window.mathExamDesktop.exportConvertedBankDocx({filePath:meta.filePath,items:exportRows,meta:{subject:subject().name}});
  if(exported.canceled)return;
  if(!exported.fileExists||!exported.filePath||Number(exported.sizeBytes||0)<1000)throw new Error('DOCX chưa được xác minh tồn tại hoặc kích thước không hợp lệ; ngân hàng chưa lưu bất kỳ câu nào.');
  db.bank.push(...records);saveDB();window.__bankConvertPending=null;window.__bankConvertMeta=null;closeModal();renderBank();renderBankTree();
  const openNote=exported.openError?` Không mở tự động được (${exported.openError}); file đã lưu tại ${exported.filePath}.`:'';
  toast(`Đã chuyển ${records.length} câu vào ngân hàng. DOCX đã xác minh: ${exported.filePath} · ${exported.sizeBytes} bytes.${openNote}`);
 }catch(e){toast('Không thể chuyển đề vào ngân hàng: '+e.message+' Dữ liệu chưa được lưu.');}
}
function shuffleSavedExam(){const src=db.exams.find(x=>x.id===val('shuffleExam'));if(!src)return toast('Chọn một đề đã lưu làm nguồn.');let items=clone(src.questionItems||parseExamTextToItems(src.text||''));if(!items.length)return toast('Đề nguồn chưa có cấu trúc câu hỏi để trộn. Hãy lưu lại đề bằng phiên bản mới hoặc nạp DOCX để phân tích.');for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}items=items.map((q,i)=>({...q,_type:q._type||q.type}));db.lastShuffleBatchId=uid();db.lastShuffle=[{code:val('examCode')||'T9001',questions:items,sourceExamId:src.id,batchId:db.lastShuffleBatchId}];saveDB();$('shufflePreview').textContent='ĐỀ NGUỒN: '+src.title+'\n'+items.map((q,i)=>`Câu ${i+1}. ${q.text||''}\n${(q.options||[]).filter(Boolean).map((o,j)=>'ABCD'[j]+'. '+o).join('    ')}`).join('\n\n');toast('Đã trộn thứ tự câu hỏi từ đề đã lưu. Đáp án được giữ theo từng câu; rà soát lại trước khi xuất.');}
function saveShuffledExamToLibrary(){
 const variants=db.lastShuffle||[];if(!variants.length)return toast('Chưa có đề đã trộn để lưu.');
 const batch=variants[0].batchId||db.lastShuffleBatchId||uid();let added=0;
 variants.forEach(v=>{const existing=db.exams.find(e=>e.shuffleBatchId===batch&&e.shuffleCode===v.code);if(existing)return;
  const questions=(v.questions||[]).map(q=>({...q,_type:q._type||q.type}));
  const body=questions.map((q,i)=>`Câu ${i+1}. (${Number(q.score||0).toLocaleString('vi-VN',{maximumFractionDigits:3})} điểm) ${q.text||''}\n${(q.options||[]).filter(Boolean).map((o,j)=>'ABCD'[j]+'. '+o).join('    ')}`).join('\n\n');
  const answers=questions.map((q,i)=>`Câu ${i+1}: ${q.answer||'Chưa nhập đáp án'}\nLời giải: ${q.solution||'Chưa nhập lời giải'}`).join('\n\n');
  const matrix=db.matrices.find(m=>m.id===v.matrixId);const record={id:uid(),title:`${val('shExamTitle')||'ĐỀ KIỂM TRA'} – Mã ${v.code}`,code:v.code,grade:Number(matrix?.grade||val('examGrade')||9),subject:subject().name,time:Number(val('shTime')||matrix?.time||90),matrixId:v.matrixId||'',sourceExamId:v.sourceExamId||'',source:'shuffle',shuffleBatchId:batch,shuffleCode:v.code,questionItems:questions,text:`[ĐỀ KIỂM TRA]\n${body}\n\n[ĐÁP ÁN - HƯỚNG DẪN CHẤM]\n${answers}`,saved:new Date().toISOString()};db.exams.push(record);added++;
 });
 if(!added)return toast('Các mã đề trong đợt này đã được lưu trước đó.');saveDB();fillShuffleSelects();toast(`Đã lưu ${added} mã đề vào danh sách đề kiểm tra. Thầy có thể chọn lại tại mục “Chọn đề nguồn đã lưu”.`);
}
async function importShuffleExam(){try{const r=await window.mathExamDesktop.importDocx();if(r.canceled)return;if(!equationImportDecision(r,$('shDetectMath')?.checked))return;const sourceDocxId=storeImportedDocx(r,'shuffle-source');const exam={id:uid(),title:r.name.replace(/\.docx$/i,''),grade:Number((r.text||'').match(/TOÁN\s*([6-9])\b/i)?.[1]||val('examGrade')||9),subject:subject().name,text:r.text||'',html:r.html||'',sourceDocx:r.data||'',sourceDocxId,sourceName:r.name,questionItems:parseExamDocxToItems(r.text||'',r.html||''),saved:new Date().toISOString(),fromUpload:true};db.exams.push(exam);saveDB();fillShuffleSelects();$('shufflePreview').textContent=`Đã nạp đề ${r.name}. Nhận diện sơ bộ ${exam.questionItems.length} câu. Kiểm tra lại cấu trúc câu, phương án và đáp án trước khi trộn.`;if($('shDetectMath')?.checked&&r.equations?.total){toast(`DOCX có ${r.equations.omml||0} công thức Word và ${r.equations.mathType||0} đối tượng MathType. Bản gốc đã được lưu kèm đề. Chọn giữ nguyên đối tượng; chuyển MathType sang ảnh cần xử lý trong Word nếu định dạng nhúng không được bộ đọc hỗ trợ.`);}else toast('Đã nạp đề DOCX và lưu vào danh sách đề nguồn.');}catch(e){toast('Không nạp được đề: '+e.message)}}
// EXAM LIBRARY · shared three-level tree, DOCX intake, safe path actions
const EXAM_LIBRARY_CATEGORY_ORDER=['regular','periodic_mid','periodic_final','admission','gifted'];
function examLibrarySubject(id){return (db.subjects||[]).find(x=>x.id===id)||window.MEPExamCore?.SUBJECTS?.find(x=>x.id===id)||{id,name:'Khác'};}
function examLibraryConfig(exam){
 db.examPublishing=Array.isArray(db.examPublishing)?db.examPublishing:[];
 let cfg=db.examPublishing.find(x=>x.examId===exam.id);
 if(!cfg){const sid=examLibrarySubject((db.subjects||[]).find(x=>x.name===exam.subject)?.id||'math').id;cfg=window.MEPExamCore?.normalizePublishConfig({examId:exam.id,subjectId:sid,subject:exam.subject,grade:exam.grade||6,category:exam.examCategory||'periodic_final',deliveryMode:'none',durationMinutes:window.MEPExamCore?.durationDefault(exam.examCategory||'periodic_final',exam.time)||90,attemptLimit:1,saveResults:true},exam)||{examId:exam.id,subjectId:sid,subject:exam.subject,grade:exam.grade||6,category:'periodic_final',deliveryMode:'none',durationMinutes:Number(exam.time||90),attemptLimit:1,saveResults:true};db.examPublishing.push(cfg);}
 return cfg;
}
function examLibraryCategoryLabel(id){return window.MEPExamCore?.CATEGORIES?.[id]?.label||({regular:'Kiểm tra thường xuyên',periodic_mid:'Kiểm tra giữa kỳ',periodic_final:'Kiểm tra cuối kỳ',admission:'Tuyển sinh',gifted:'Thi học sinh giỏi'}[id]||'Khác');}
function examLibraryCategoryFolder(id){return window.MEPExamCore?.CATEGORIES?.[id]?.folder||({regular:'Kiem_tra_thuong_xuyen',periodic_mid:'Kiem_tra_giua_ky',periodic_final:'Kiem_tra_cuoi_ky',admission:'Tuyen_sinh',gifted:'Thi_HSG'}[id]||'Khac');}
function examLibraryCanonicalSubjectPath(id){return 'NganHangDe/'+(examLibrarySubject(id).name||'Khac').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_');}
function examLibraryCanonicalPathForRename(currentPath){const aliases=db.examLibraryFolderAliases||{};let best=null;for(const [canonical,actual] of Object.entries(aliases)){if(currentPath===actual||currentPath.startsWith(actual+'/'))if(!best||actual.length>best.actual.length)best={canonical,actual};}return best?best.canonical+currentPath.slice(best.actual.length):currentPath;}
function examLibraryAliasPath(canonicalPath){const aliases=db.examLibraryFolderAliases||{};let best=null;for(const [canonical,actual] of Object.entries(aliases)){if(canonicalPath===canonical||canonicalPath.startsWith(canonical+'/'))if(!best||canonical.length>best.canonical.length)best={canonical,actual};}return best?best.actual+canonicalPath.slice(best.canonical.length):canonicalPath;}
function examLibrarySubjectPath(id){return examLibraryAliasPath(examLibraryCanonicalSubjectPath(id));}
function examLibraryCategoryPath(id,category){return examLibraryAliasPath(examLibraryCanonicalSubjectPath(id)+'/'+examLibraryCategoryFolder(category));}
function examLibraryDefaultPath(exam,cfg){const id=(db.subjects||[]).find(s=>s.name===(cfg.subject||exam.subject))?.id||cfg.subjectId||'math';return examLibraryCategoryPath(id,cfg.category);}
function examLibraryItems(){
 const grade=val('examLibGrade')||'all',sid=val('examLibSubject')||'all',cat=val('examLibCategory')||'all',query=(val('examLibSearch')||'').normalize('NFC').toLocaleLowerCase('vi').trim();
 return (db.exams||[]).map(exam=>({exam,cfg:examLibraryConfig(exam)})).filter(({exam,cfg})=>{
  const id=(db.subjects||[]).find(s=>s.name===cfg.subject||s.name===exam.subject)?.id||cfg.subjectId;
  return (sid==='all'||id===sid)&&(grade==='all'||String(cfg.grade||exam.grade)===grade)&&(cat==='all'||cfg.category===cat)&&(!query||[exam.title,exam.code,exam.subject,cfg.category].join(' ').toLocaleLowerCase('vi').includes(query));
 });
}
function examLibraryFilePath(exam,cfg){return String(cfg.storagePath||window.MEPExamCore?.storagePath(cfg,exam)||`${examLibraryDefaultPath(exam,cfg)}/${(exam.title||'De_kiem_tra').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_')}.json`).replace(/\\/g,'/');}
function renderExamLibrary(){
 const root=$('examLibraryTree');if(!root||!db)return;
 const items=examLibraryItems(),fileRows=items.map(({exam,cfg})=>({exam,cfg,relativePath:examLibraryFilePath(exam,cfg)}));
 const selectedSid=val('examLibSubject')||'all',selectedCat=val('examLibCategory')||'all';
 const subjectIds=selectedSid==='all'?['math','van','english','khtn','lsdl','tin','cn','gdcd']:[selectedSid];
 const folders=new Set(['NganHangDe']);
 // Always render canonical subject/category folders so teachers can right-click empty destinations.
 for(const sid of subjectIds){const subjectPath=examLibrarySubjectPath(sid);folders.add(subjectPath);for(const cat of EXAM_LIBRARY_CATEGORY_ORDER){if(selectedCat==='all'||selectedCat===cat)folders.add(examLibraryCategoryPath(sid,cat));}}
 (db.examLibraryFolders||[]).forEach(f=>{if(f.path)folders.add(String(f.path));});
 (examLibrarySnapshot?.folders||[]).forEach(f=>folders.add(String(f)));
 fileRows.forEach(f=>{const parts=f.relativePath.split('/');for(let i=1;i<parts.length;i++)folders.add(parts.slice(0,i).join('/'));});
 const directChildren=parent=>[...folders].filter(p=>p!==parent&&p.substring(0,p.lastIndexOf('/'))===parent).sort((a,b)=>{
  const depth=parent.split('/').length,ai=a.split('/').pop(),bi=b.split('/').pop();
  if(depth===1){const order=['Toán','Ngữ văn','Tiếng Anh','Khoa học tự nhiên','Lịch sử và Địa lí','Tin học','Công nghệ','Giáo dục công dân'];const ia=order.indexOf(ai),ib=order.indexOf(bi);if(ia>=0||ib>=0)return (ia<0?999:ia)-(ib<0?999:ib);}
  if(depth===2){const order=EXAM_LIBRARY_CATEGORY_ORDER.map(id=>examLibraryCategoryFolder(id));const ia=order.indexOf(ai),ib=order.indexOf(bi);if(ia>=0||ib>=0)return (ia<0?999:ia)-(ib<0?999:ib);}
  return ai.localeCompare(bi,'vi',{numeric:true,sensitivity:'base'});
 });
 const directFiles=folder=>fileRows.filter(f=>f.relativePath.substring(0,f.relativePath.lastIndexOf('/'))===folder);
 const fileCount=folder=>fileRows.filter(f=>f.relativePath.startsWith(folder+'/')).length;
 const folderLabel=folder=>{const leaf=folder.split('/').pop();const parts=folder.split('/');if(parts.length===3){const found=EXAM_LIBRARY_CATEGORY_ORDER.find(id=>examLibraryCategoryFolder(id)===leaf);if(found)return examLibraryCategoryLabel(found);}return leaf;};
 const renderFolder=(folder,depth=1)=>{
  const children=directChildren(folder),files=directFiles(folder),custom=children.map(child=>renderFolder(child,depth+1)).join('');
  const fileHtml=files.map(f=>`<div class="exam-lib-row ${selectedExamLibraryExamId===f.exam.id?'selected':''}" role="button" tabindex="0" data-lib-kind="file" data-lib-id="${esc(f.exam.id)}" data-lib-path="${esc(f.relativePath)}">📄 <span class="grow">${esc(f.exam.title||'Đề chưa đặt tên')}</span><span class="muted small">Khối ${Number(f.exam.grade||f.cfg.grade||6)} · ${esc(f.exam.code||'')}</span></div>`).join('');
  const count=fileCount(folder),label=folderLabel(folder);
  return `<details class="exam-lib-folder" open><summary data-lib-kind="folder" data-lib-path="${esc(folder)}"><span>📁 ${esc(label)}</span><span class="badge">${count} đề</span></summary><div class="exam-lib-children">${custom}${fileHtml||(!custom?'<div class="small muted">Thư mục trống.</div>':'')}<button class="small" data-add-folder="${esc(folder)}">+ Tạo thư mục con</button></div></details>`;
 };
 const top=directChildren('NganHangDe');
 root.innerHTML=`<div class="exam-lib-root-row" role="button" tabindex="0" data-lib-kind="folder" data-lib-path="NganHangDe">📁 Ngân hàng đề <span class="badge">${items.length} đề đang lọc</span></div>${top.map(folder=>renderFolder(folder,2)).join('')||'<p class="muted">Không có đề phù hợp bộ lọc.</p>'}`;
 root.onclick=async e=>{const add=e.target.closest('[data-add-folder]');if(add){e.stopPropagation();addExamLibraryFolder(add.dataset.addFolder);return;}const file=e.target.closest('[data-lib-kind="file"]');if(file){selectedExamLibraryExamId=file.dataset.libId;selectedExamLibraryFolder=file.dataset.libPath.substring(0,file.dataset.libPath.lastIndexOf('/'));renderExamLibrary();renderExamLibraryDetail();return;}const folder=e.target.closest('[data-lib-kind="folder"]');if(folder){selectedExamLibraryFolder=folder.dataset.libPath;selectedExamLibraryExamId='';renderExamLibraryDetail();}};
 root.oncontextmenu=e=>{const node=e.target.closest('[data-lib-kind]');if(!node)return;e.preventDefault();e.stopPropagation();const kind=node.dataset.libKind,path=node.dataset.libPath,id=node.dataset.libId;if(kind==='file')examLibraryFileContextMenu(id,path);else examLibraryFolderContextMenu(path);};
 renderExamLibraryDetail();
}
function renderExamLibraryDetail(){
 const box=$('examLibraryDetail'),preview=$('examLibraryPreview');if(!box)return;const exam=db.exams.find(x=>x.id===selectedExamLibraryExamId);
 if(!exam){box.innerHTML=`<b>Thư mục đang chọn</b><div>${esc(selectedExamLibraryFolder||'NganHangDe')}</div><p class="small muted">Nhấp chuột phải để tạo thư mục con, đổi tên hoặc xóa thư mục tự tạo. Nhấp “Tải đề DOCX lên” để đưa đề vào vị trí này.</p>`;if(preview)preview.innerHTML='Chọn một đề để xem trước nội dung.';return;}
 const cfg=examLibraryConfig(exam),path=examLibraryFilePath(exam,cfg);box.innerHTML=`<b>${esc(exam.title||'Đề chưa đặt tên')}</b><p>${esc(exam.subject||cfg.subject||'')} · Khối ${Number(exam.grade||cfg.grade||6)} · ${esc(examLibraryCategoryLabel(cfg.category))}</p><p class="small">Chế độ: ${esc(window.MEPExamCore?.MODES?.[cfg.deliveryMode]||'Không thi')} · ${Number(cfg.durationMinutes||90)} phút · ${esc(path)}</p><p class="small">${(exam.questionItems||exam.onlineQuestionItems||[]).length} câu đã nhận dạng.</p>`;
 if(preview){const items=exam.onlineQuestionItems?.length?exam.onlineQuestionItems:(exam.questionItems||[]);preview.innerHTML=items.length?items.map((q,i)=>`<article class="exam-lib-preview-question"><b>Câu ${i+1}</b><div>${window.MEPStudentPortal?.normalizeHtml?.(q.questionHtml||q.html||'')||esc(q.text||'')}</div>${(q.options||[]).map((o,j)=>o?`<div><b>${'ABCD'[j]}.</b> ${window.MEPStudentPortal?.normalizeHtml?.(q.optionHtmls?.[j]||'')||esc(o)}</div>`:'').join('')}</article>`).join(''):'Đề chưa được tách câu; có thể xem bản gốc bằng nút Sửa đề.';window.mathRender?.(preview);}
}
async function refreshExamLibrary(){
 if(!db)return;try{if(window.mathExamDesktop?.listExamLibrary){examLibrarySnapshot=await window.mathExamDesktop.listExamLibrary();db.examLibraryFolders=db.examLibraryFolders||[];for(const path of examLibrarySnapshot.folders||[]){const leaf=String(path).split('/').pop();if(String(path).split('/').length>=4&&!db.examLibraryFolders.some(x=>x.path===path))db.examLibraryFolders.push({path,name:leaf,fromDisk:true});}for(const f of examLibrarySnapshot.files||[]){if(!f.id||db.exams.some(x=>x.id===f.id))continue;try{const data=await window.mathExamDesktop.readExamLibrary(f.relativePath);db.exams.push(data.exam);db.examPublishing.push(data.config);}catch(error){console.warn('Bỏ qua tệp đề không đọc được:',f.relativePath,error);}}}
  renderExamLibrary();saveDB();
 }catch(e){renderExamLibrary();throw e;}
}
async function addExamLibraryFolder(parentPath){const name=prompt('Tên thư mục con mới:');if(!name?.trim())return;const safeName=name.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,'_');const path=parentPath+'/'+safeName;if((db.examLibraryFolders||[]).some(x=>x.path===path))return toast('Thư mục đã tồn tại.');try{await window.mathExamDesktop.manageExamLibrary({operation:'mkdir',path});db.examLibraryFolders=db.examLibraryFolders||[];db.examLibraryFolders.push({path,name:safeName,createdAt:new Date().toISOString()});selectedExamLibraryFolder=path;saveDB();await refreshExamLibrary();toast('Đã tạo thư mục '+safeName);}catch(e){toast('Không tạo được thư mục: '+e.message);}}
function examLibraryFolderContextMenu(path){const isRoot=path==='NganHangDe',choices=isRoot?['Tạo thư mục môn']:['Tạo thư mục con','Đổi tên thư mục','Xóa thư mục'];const action=prompt(`Thư mục: ${path}\nNhập số thao tác:\n${choices.map((x,i)=>`${i+1}. ${x}`).join('\n')}`);const n=Number(action);if(!n||n>choices.length)return;if(n===1){addExamLibraryFolder(path);return;}if(choices[n-1]==='Đổi tên thư mục'){const old=path.split('/').pop(),name=prompt('Tên mới:',old);if(!name?.trim())return;const next=path.slice(0,path.lastIndexOf('/')+1)+name.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,'_');renameExamLibraryFolder(path,next);}else if(choices[n-1]==='Xóa thư mục')deleteExamLibraryFolder(path);}
async function renameExamLibraryFolder(path,next){try{await window.mathExamDesktop.manageExamLibrary({operation:'rename',path,newPath:next});const aliases=db.examLibraryFolderAliases=db.examLibraryFolderAliases||{},canonical=examLibraryCanonicalPathForRename(path);for(const [key,value] of Object.entries(aliases)){if(value===path||value.startsWith(path+'/'))aliases[key]=next+value.slice(path.length);}aliases[canonical]=next;db.examLibraryFolders=(db.examLibraryFolders||[]).map(x=>x.path===path||x.path.startsWith(path+'/')?({...x,path:next+x.path.slice(path.length)}):x);(db.examPublishing||[]).forEach(c=>{if(String(c.storagePath||'')===path||String(c.storagePath||'').startsWith(path+'/'))c.storagePath=next+c.storagePath.slice(path.length);});if(selectedExamLibraryFolder===path||String(selectedExamLibraryFolder||'').startsWith(path+'/'))selectedExamLibraryFolder=next+String(selectedExamLibraryFolder).slice(path.length);saveDB();await refreshExamLibrary();}catch(e){toast('Không đổi tên được thư mục: '+e.message);}}
async function deleteExamLibraryFolder(path){const files=(examLibrarySnapshot.files||[]).filter(f=>f.relativePath===path||f.relativePath.startsWith(path+'/'));if(!confirm(`Xóa thư mục ${path} và ${files.length} tệp đề bên trong? Thao tác này không thể hoàn tác.`))return;try{await window.mathExamDesktop.manageExamLibrary({operation:'delete',path,recursive:true});const ids=new Set(files.map(x=>x.id).filter(Boolean));db.exams=db.exams.filter(x=>!ids.has(x.id));db.examPublishing=(db.examPublishing||[]).filter(x=>!ids.has(x.examId));db.examLibraryFolders=(db.examLibraryFolders||[]).filter(x=>x.path!==path&&!x.path.startsWith(path+'/'));saveDB();selectedExamLibraryExamId='';await refreshExamLibrary();}catch(e){toast('Không xóa được thư mục: '+e.message);}}
function examLibraryFileContextMenu(id,path){selectedExamLibraryExamId=id;const action=prompt(`Tệp đề: ${path}\n1. Xem trước / PDF\n2. Sửa đề\n3. Thi thử giáo viên\n4. Trộn đề\n5. Đổi tên\n6. Xóa đề`);if(action==='1')previewSelectedLibraryExam();else if(action==='2')editSelectedLibraryExam();else if(action==='3')teacherTrySelectedLibraryExam();else if(action==='4')shuffleSelectedLibraryExam();else if(action==='5')renameExamLibraryExam(id,path);else if(action==='6')deleteExamLibraryExam(id);}
async function renameExamLibraryExam(id,path){const exam=db.exams.find(x=>x.id===id);if(!exam)return;const title=prompt('Tên đề mới:',exam.title||'');if(!title?.trim())return;const ext=path.toLowerCase().endsWith('.json')?'.json':'';const safeTitle=title.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,'_');const next=path.slice(0,path.lastIndexOf('/')+1)+safeTitle+ext;try{await window.mathExamDesktop.manageExamLibrary({operation:'rename',path,newPath:next});exam.title=title.trim();const cfg=examLibraryConfig(exam);cfg.storagePath=next;const synced=await window.mathExamDesktop.syncExamLibrary({exam,config:cfg});if(synced?.relativePath)cfg.storagePath=synced.relativePath;saveDB();await refreshExamLibrary();}catch(e){toast('Không đổi tên được tệp: '+e.message);}}
async function deleteExamLibraryExam(id){const exam=db.exams.find(x=>x.id===id);if(!exam||!confirm(`Xóa đề “${exam.title}” khỏi ngân hàng đề?`))return;const cfg=examLibraryConfig(exam),path=examLibraryFilePath(exam,cfg);try{await window.mathExamDesktop.manageExamLibrary({operation:'delete',path});db.exams=db.exams.filter(x=>x.id!==id);db.examPublishing=(db.examPublishing||[]).filter(x=>x.examId!==id);selectedExamLibraryExamId='';saveDB();await refreshExamLibrary();toast('Đã xóa đề khỏi ngân hàng.');}catch(e){toast('Không xóa được đề: '+e.message);}}
async function uploadExamToLibrary(){
 if(!window.mathExamDesktop?.importDocx)return toast('Không tìm thấy chức năng nhập DOCX.');
 try{
  const result=await window.mathExamDesktop.importDocx();if(result.canceled)return;
  if(!equationImportDecision(result,true))return;
  const subjectId=val('examLibSubject')!=='all'?val('examLibSubject'):db.currentSubject||'math',sub=examLibrarySubject(subjectId);
  let category=val('examLibCategory');if(category==='all'){const answer=prompt('Chọn loại đề: 1. Thường xuyên  2. Giữa kỳ  3. Cuối kỳ  4. Tuyển sinh  5. HSG','3');category=({1:'regular',2:'periodic_mid',3:'periodic_final',4:'admission',5:'gifted'})[answer];}if(!category||!window.MEPExamCore?.CATEGORIES?.[category])return toast('Chưa chọn loại đề hợp lệ.');
  let grade=val('examLibGrade')==='all'?Number((result.text||'').match(/(?:lớp|khối)\s*([6-9])/i)?.[1]||6):Number(val('examLibGrade'));
  const importedTitle=String(result.name||'Đề mới').replace(/\.docx$/i,'');let title=importedTitle;let normalized=title.toLocaleLowerCase('vi');const isDuplicate=()=>db.exams.some(x=>String(x.title||'').toLocaleLowerCase('vi')===normalized&&x.subject===sub.name&&(db.examPublishing.find(c=>c.examId===x.id)?.category||x.examCategory||'periodic_final')===category);if(isDuplicate()){let n=2;while(db.exams.some(x=>String(x.title||'').toLocaleLowerCase('vi')===`${normalized} (${n})`&&x.subject===sub.name))n++;const suggestion=`${title} (${n})`;const renamed=prompt('Đề cùng môn và loại đã có tên này. Nhập tên mới trước khi lưu:',suggestion);if(!renamed?.trim())return;title=renamed.trim();normalized=title.toLocaleLowerCase('vi');if(isDuplicate())return toast('Tên đề vẫn bị trùng. Hãy chọn tên khác.');}
  const rich=String(result.html||'');let items=parseExamDocxToItems(result.text||'',rich);
  if(!items.length&&(result.text||rich)){items=[{id:uid(),type:'Tự luận',_type:'Tự luận',text:result.text||'Nội dung đề chưa tách được câu',questionHtml:rich||`<p>${esc(result.text||'')}</p>`,options:[],score:0,section:'NỘI DUNG CHUNG'}];}
  const id=uid(),sourceDocxId=storeImportedDocx(result,'exam-library-source');const exam={id,title,code:'',subject:sub.name,grade,time:window.MEPExamCore.durationDefault(category,''),text:result.text||'',html:rich,sourceDocx:result.data||'',sourceDocxId,sourceName:result.name,questionItems:items,saved:new Date().toISOString(),fromUpload:true};
  const cfg=window.MEPExamCore.normalizePublishConfig({examId:id,subjectId,subject:sub.name,grade,category,deliveryMode:'none',durationMinutes:window.MEPExamCore.durationDefault(category,''),attemptLimit:1,saveResults:true,allowReview:false},exam);
  const selectedParts=String(selectedExamLibraryFolder||'').split('/').filter(Boolean);const parent=selectedParts.length>=3&&selectedParts[0]==='NganHangDe'?selectedExamLibraryFolder:examLibraryDefaultPath(exam,cfg);
  let fileName=(title+'_'+(exam.code||'')).replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').replace(/_$/,'')+'.json';let targetPath=parent+'/'+fileName;const physical=new Set((examLibrarySnapshot.files||[]).map(f=>String(f.relativePath||'')));if(physical.has(targetPath)){const stem=fileName.replace(/\.json$/i,'');let n=2,suggestion=`${stem} (${n}).json`;while(physical.has(parent+'/'+suggestion))suggestion=`${stem} (${++n}).json`;const chosen=prompt('Tệp đề đã tồn tại trong thư mục. Nhập tên mới (không cần .json):',suggestion.replace(/\.json$/i,''));if(!chosen?.trim())return;fileName=chosen.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').replace(/\.json$/i,'')+'.json';targetPath=parent+'/'+fileName;if(physical.has(targetPath))return toast('Tên tệp vẫn bị trùng. Hãy chọn tên khác.');}cfg.storagePath=targetPath;
  db.exams.push(exam);db.examPublishing.push(cfg);saveDB();
  const saved=await window.mathExamDesktop.syncExamLibrary({exam,config:cfg});if(saved?.relativePath)cfg.storagePath=saved.relativePath;
  saveDB();selectedExamLibraryExamId=id;selectedExamLibraryFolder=parent;await refreshExamLibrary();renderExamLibraryDetail();
  const stats=result.equations||{};toast(`Đã nhập đề vào Ngân hàng đề và mở được cấu trúc xem trước. ${items.length} câu; ${stats.omml||0} Word Equation, ${stats.mathType||0} đối tượng MathType, ${result.embeddedImages||0} ảnh. Đề gốc được giữ kèm để đối chiếu.`);
 }catch(e){toast('Không tải được đề vào ngân hàng: '+e.message);}
}
function selectedLibraryExam(){return db.exams.find(x=>x.id===selectedExamLibraryExamId)||null;}
function previewSelectedLibraryExam(){const exam=selectedLibraryExam();if(!exam)return toast('Chọn một đề trong cây ngân hàng.');window.MEPStudentPortal?.previewPublishedExam(exam.id);}
function editSelectedLibraryExam(){const exam=selectedLibraryExam();if(!exam)return toast('Chọn một đề trong cây ngân hàng.');window.MEPStudentPortal?.editPublishedExam(exam.id);}
function teacherTrySelectedLibraryExam(){const exam=selectedLibraryExam();if(!exam)return toast('Chọn một đề trong cây ngân hàng.');const cfg=examLibraryConfig(exam);if(!cfg.deliveryMode||cfg.deliveryMode==='none'){if(!confirm('Đề này đang ở chế độ Không thi. Mở chế độ xem thử nội bộ cho giáo viên mà không phát hành cho học sinh?'))return;}window.MEPStudentPortal?.teacherPreviewPublishedExam(exam.id);}
function shuffleSelectedLibraryExam(){const exam=selectedLibraryExam();if(!exam)return toast('Chọn một đề trong cây ngân hàng.');const cfg=examLibraryConfig(exam),source=Array.isArray(exam.onlineQuestionItems)&&exam.onlineQuestionItems.length?exam.onlineQuestionItems:(exam.questionItems||[]);if(!source.length)return toast('Đề chưa có cấu trúc câu hỏi để trộn.');const questions=window.MEPExamCore.shuffledExam(source,{shuffleQuestions:true,shuffleOptions:true,shuffleSections:true});const copy={...clone(exam),id:uid(),title:(exam.title||'Đề kiểm tra')+' – Bản trộn',code:'',questionItems:questions,onlineQuestionItems:[],source:'shuffle',sourceExamId:exam.id,saved:new Date().toISOString()};const nextCfg=window.MEPExamCore.normalizePublishConfig({...cfg,examId:copy.id,deliveryMode:'none',storagePath:''},copy);nextCfg.storagePath=window.MEPExamCore.storagePath(nextCfg,copy);db.exams.push(copy);db.examPublishing.push(nextCfg);saveDB();window.mathExamDesktop?.syncExamLibrary?.({exam:copy,config:nextCfg}).then(r=>{if(r?.relativePath)nextCfg.storagePath=r.relativePath;saveDB();return refreshExamLibrary();}).catch(e=>toast('Không lưu được bản trộn: '+e.message));selectedExamLibraryExamId=copy.id;toast('Đã trộn câu hỏi và phương án, lưu thành một đề mới ở trạng thái Không thi.');}

// AI WEB/API
async function openAIWeb(provider){try{await window.mathExamDesktop.openAIWeb(provider);toast('Đã mở trang '+(provider==='gemini'?'Gemini':'ChatGPT')+' trong trình duyệt mặc định. Phiên đăng nhập web không tự cấp quyền gọi API trong ứng dụng.')}catch(e){toast(e.message)}}
function setAIProvider(provider){db.settings.aiProvider=provider;saveDB();toast('Đã chọn '+provider+' làm AI mặc định.')}
function saveAIModel(provider,model){db.settings=db.settings||{};db.settings[provider+'Model']=String(model||'').trim();saveDB();}
function saveGeminiThinkingLevel(level){db.settings=db.settings||{};db.settings.geminiThinkingLevel=['low','medium','high'].includes(level)?level:'low';saveDB();}
function saveOpenAIReasoningLevel(level){db.settings=db.settings||{};db.settings.openaiReasoningLevel=['low','medium','high','xhigh','max'].includes(level)?level:'medium';saveDB();}
window.saveOpenAIReasoningLevel=saveOpenAIReasoningLevel;
function setAIWebSearchEnabled(enabled){db.settings=db.settings||{};db.settings.aiWebSearchEnabled=!!enabled;saveDB();const status=$('aiWebSearchModeStatus');if(status)status.textContent=enabled?'Đã bật: các lượt AI tạo đề/đề cương sẽ yêu cầu tìm kiếm web và bổ sung nguồn tham khảo.':'Đã tắt: AI chỉ dùng ngữ cảnh và kiến thức đã có, không gọi công cụ tìm kiếm web.';}
async function runAIWebResearch(){
 const prompt=String(val('aiWebResearchPrompt')||'').trim();
 if(!prompt)return toast('Nhập nội dung cần tra cứu trên Internet.');
 const provider=db.settings.aiProvider||'openai';
 const model=provider==='gemini'?db.settings.geminiModel||'gemini-3.8-flash':db.settings.openaiModel||'gpt-6.2-sol';
 const status=$('aiWebResearchStatus'),output=$('aiWebResearchOutput'),btn=$('aiWebResearchButton');
 if(btn){btn.disabled=true;btn.textContent='Đang tìm kiếm…';}
 if(status){status.textContent='Đang gửi yêu cầu và chờ kết quả tìm kiếm web…';status.className='small muted';}
 if(output)output.innerHTML='<p class="muted">Đang tìm kiếm Internet và tổng hợp nguồn…</p>';
 try{
  const result=await window.mathExamDesktop.generateAI({provider,openaiAuthMode:provider==='openai'?(db.settings.openaiAuthMode||'chatgpt-plan'):'api-key',model,thinkingLevel:db.settings.geminiThinkingLevel||'low',reasoningEffort:db.settings.openaiReasoningLevel||'medium',webSearch:true,timeoutMs:180000,maxOutputTokens:10000,prompt:`Hãy nghiên cứu nội dung sau bằng tra cứu Internet. Trả lời tiếng Việt, phân biệt thông tin đã xác minh và nhận định, nêu rõ mốc thời gian nếu liên quan, ưu tiên nguồn chính thức và có danh sách trích dẫn URL. Nếu công cụ tìm kiếm tích hợp không khả dụng, hãy dùng nguồn Internet dự phòng đính kèm. Không bịa nguồn.

YÊU CẦU NGHIÊN CỨU:
${prompt}`,system:'Bạn là trợ lý nghiên cứu học thuật và giáo dục. Ưu tiên văn bản gốc, cơ quan nhà nước, nhà xuất bản, trường đại học và nguồn chuyên môn. Chỉ trích dẫn URL được cung cấp trong nguồn tìm kiếm; không tạo nguồn mới. Nêu rõ nếu thông tin chưa xác minh được.'});
  const citations=Array.isArray(result.citations)?result.citations:[];
  const sourceBlock=citations.length?'\n\n### Nguồn tham khảo trên Internet\n'+citations.map(c=>`- [${String(c.title||c.url||'Nguồn').replace(/[\[\]\r\n]/g,' ')}](${c.url})`).join('\n'):'';
  if(output){const renderer=window.MathExamMarkdown?.renderMarkdownPreview;output.innerHTML=renderer?renderer(String(result.text||'')+sourceBlock):esc(String(result.text||'')+sourceBlock).replace(/\n/g,'<br>');}
  if(status){status.textContent=`Hoàn tất · ${provider} · ${result.searched?'Đã tra cứu Internet':'Chưa có nguồn web'}${result.searchProvider?' · '+result.searchProvider:''} · ${citations.length} nguồn trích dẫn${result.queries?.length?' · '+result.queries.length+' truy vấn':''}.`;status.className='small '+(result.searched?'good':'warn');}
  if(!result.searched)toast('AI đã trả lời nhưng không xác nhận được công cụ tìm kiếm đã chạy. Không dùng kết quả như thông tin web đã kiểm chứng.');
  else toast(`Đã hoàn tất tra cứu Internet với ${citations.length} nguồn trích dẫn${result.searchFallback?' (công cụ dự phòng)':''}.`);
 }catch(e){if(output)output.innerHTML=`<p class="warn">Không thể tra cứu web: ${esc(e.message)}</p>`;if(status){status.textContent='Tra cứu thất bại: '+e.message;status.className='small warn';}toast('Tra cứu web thất bại: '+e.message);}
 finally{if(btn){btn.disabled=false;btn.textContent='⌕ Tìm kiếm và tổng hợp';}}
}
async function refreshChatGPTStatus(){
 if(!window.mathExamDesktop?.siwcStatus)return null;
 const status=await window.mathExamDesktop.siwcStatus();
 if(status?.canUsePlan&&db?.settings&&!db.settings.aiProvider){db.settings.aiProvider='openai';db.settings.openaiAuthMode='chatgpt-plan';if($('aiProvider'))$('aiProvider').value='openai';saveDB();}
 if(db?.settings?.openaiAuthMode==='chatgpt-plan'&&!status?.canUsePlan){try{const key=await window.mathExamDesktop?.getSetting?.('openaiKey');if(key){db.settings.openaiAuthMode='api-key';saveDB();if($('openaiAuthMode'))$('openaiAuthMode').value='api-key';}}catch(error){console.warn('OpenAI API key fallback status unavailable:',error);}}
 const el=$('siwcStatus');
 if(el){
  if(!status?.signedIn)el.innerHTML='<span class="warn">Chưa kết nối tài khoản ChatGPT.</span> Bấm “Tiếp tục với ChatGPT”; tại trang đăng nhập, chọn “Continue with Google” nếu tài khoản ChatGPT của thầy liên kết Google.';
  else if(status.canUsePlan)el.innerHTML=`<span class="good">Đã kết nối ChatGPT plan</span> · ${esc(status.name||status.email||'Tài khoản đã kết nối')} · quyền sử dụng gói ChatGPT đã được cấp.`;
  else el.innerHTML=`<span class="good">Đã xác thực danh tính ChatGPT</span> · ${esc(status.name||status.email||'Tài khoản đã kết nối')} · <span class="warn">Chưa cấp quyền dùng gói ChatGPT.</span> Kết nối lại và chấp thuận quyền này hoặc chọn OpenAI API key.`;
 }
 const connect=$('siwcConnectButton'),disconnect=$('siwcDisconnectButton'),manage=$('siwcManageUsageButton');
 if(connect){connect.textContent=status?.signedIn?'Kết nối lại / cấp quyền':'Tiếp tục với ChatGPT';connect.disabled=false;}
 if(disconnect)disconnect.disabled=!status?.signedIn;
 if(manage)manage.disabled=!status?.signedIn;
 if($('openaiAuthMode'))$('openaiAuthMode').value=(status?.canUsePlan&&db.settings.openaiAuthMode==='chatgpt-plan')?'chatgpt-plan':(db.settings.openaiAuthMode||'chatgpt-plan');
 return status;
}
async function connectChatGPT(){
 if(!$('siwcPrivacyConsent')?.checked){toast('Thầy vui lòng đọc và xác nhận thông báo quyền riêng tư trước khi kết nối tài khoản ChatGPT.');return;}
 const btn=$('siwcConnectButton');if(btn){btn.disabled=true;btn.textContent='Đang mở đăng nhập…';}
 try{
  const status=await window.mathExamDesktop.siwcSignIn();
  if(status?.canUsePlan){db.settings.openaiAuthMode='chatgpt-plan';db.settings.aiProvider='openai';if($('aiProvider'))$('aiProvider').value='openai';saveDB();toast('Đã kết nối ChatGPT plan. AI mặc định đã chuyển sang ChatGPT; nếu web_search không khả dụng, phần mềm sẽ dùng tìm kiếm Internet dự phòng và gắn URL nguồn.');}
  else {db.settings.openaiAuthMode='api-key';saveDB();toast('Đã xác thực tài khoản ChatGPT nhưng chưa cấp quyền sử dụng gói. Có thể bấm Kết nối lại để chấp thuận quyền hoặc dùng API key.');}
  await refreshChatGPTStatus();await refreshAIModels('openai').catch(()=>{});
 }catch(e){toast('Không kết nối được ChatGPT: '+e.message);await refreshChatGPTStatus().catch(()=>{});}
 finally{if(btn){btn.disabled=false;}}
}
async function disconnectChatGPT(){
 const status=await window.mathExamDesktop.siwcStatus();if(!status?.signedIn)return;
 if(!confirm('Ngắt kết nối tài khoản ChatGPT khỏi phần mềm? Phiên token cục bộ sẽ bị xóa; phần mềm sẽ thử thu hồi refresh token tại OpenAI.'))return;
 try{const r=await window.mathExamDesktop.siwcSignOut();db.settings.openaiAuthMode='api-key';saveDB();await refreshChatGPTStatus();toast(r?.remoteRevoked?'Đã ngắt kết nối và gửi yêu cầu thu hồi phiên ChatGPT.':'Đã xóa thông tin kết nối cục bộ; OpenAI chưa xác nhận thu hồi từ xa.');}
 catch(e){toast('Không thể ngắt kết nối: '+e.message);}
}
async function manageChatGPTUsage(){try{await window.mathExamDesktop.siwcManageUsage();}catch(e){toast(e.message);}}
function setOpenAIAuthMode(mode){
 const next=mode==='chatgpt-plan'?'chatgpt-plan':'api-key';
 if(next==='chatgpt-plan'){
  window.mathExamDesktop.siwcStatus().then(status=>{if(!status?.canUsePlan){db.settings.openaiAuthMode='api-key';if($('openaiAuthMode'))$('openaiAuthMode').value='api-key';toast('Tài khoản chưa được cấp quyền dùng gói ChatGPT. Hãy kết nối và chấp thuận quyền trước.');return;}db.settings.openaiAuthMode=next;db.settings.aiProvider='openai';if($('aiProvider'))$('aiProvider').value='openai';saveDB();refreshAIModels('openai').catch(()=>{});toast('AI mặc định sẽ sử dụng ChatGPT plan đã kết nối.');});
 }else{db.settings.openaiAuthMode='api-key';db.settings.aiProvider='openai';if($('aiProvider'))$('aiProvider').value='openai';saveDB();refreshAIModels('openai').catch(()=>{});toast('AI OpenAI chuyển về chế độ API key.');}
}
window.connectChatGPT=connectChatGPT;window.disconnectChatGPT=disconnectChatGPT;window.manageChatGPTUsage=manageChatGPTUsage;window.setOpenAIAuthMode=setOpenAIAuthMode;window.refreshChatGPTStatus=refreshChatGPTStatus;
async function refreshAIKeyStatus(){if(!window.mathExamDesktop)return;for(const p of ['gemini','openai']){const ok=await window.mathExamDesktop.getSetting(p+'Key');const el=$(p+'KeyStatus');if(el){el.textContent=ok?'✓ API key đã được lưu và đọc lại từ kho bảo mật của Windows. Chưa kiểm tra quyền gọi API.':'Chưa có API key được lưu.';el.className='small '+(ok?'good':'warn');}}}
async function saveAIKey(provider){const id=provider==='gemini'?'geminiKey':'openaiKey';const key=$(id).value.trim();if(!key)return toast('Nhập API key.');try{await window.mathExamDesktop.setSetting(id,key);const verified=await window.mathExamDesktop.getSetting(id);if(!verified)throw new Error('Không xác minh được khóa sau khi lưu. Hãy kiểm tra quyền mã hóa của Windows.');db.settings.aiProvider=provider;if(provider==='openai')db.settings.openaiAuthMode='api-key';db.settings[provider+'Model']=val(provider+'Model');saveDB();$(id).value='';await refreshAIKeyStatus();toast('Đã lưu API key vào kho bảo mật và đọc lại thành công cho '+provider+'.');}catch(e){toast(e.message)}}
async function refreshAIModels(provider){
 const select=$(provider+'Model'),status=$(provider+'ModelStatus');if(status)status.textContent='Đang tải danh sách mô hình từ nhà cung cấp…';
 try{const result=await window.mathExamDesktop.listAIModels(provider==='openai'?{provider,authMode:db.settings.openaiAuthMode||'chatgpt-plan'}:provider);const models=(result.models||[]).filter(x=>x.id);if(!models.length)throw new Error('Nhà cung cấp không trả về mô hình khả dụng cho API key này.');const current=select?.value||db.settings?.[provider+'Model']||'';select.innerHTML=models.map(m=>`<option value="${esc(m.id)}">${esc(m.id)}${m.displayName&&m.displayName!==m.id?' – '+esc(m.displayName):''}</option>`).join('');if(current&&models.some(m=>m.id===current))select.value=current;else if(select.value){saveAIModel(provider,select.value);}if(status){status.textContent=`Đã tải ${models.length} mô hình từ ${provider}. Danh sách phụ thuộc quyền API key.`;status.className='small good';}saveAIModel(provider,select.value);return models;}catch(e){if(status){status.textContent='Không tải được danh sách mô hình: '+e.message;status.className='small warn';}throw e;}
}
async function testAIConnection(provider){const status=$(provider+'ApiTestStatus');if(status){status.textContent='Đang kiểm tra kết nối…';status.className='small muted';}try{const result=await window.mathExamDesktop.generateAI({provider,openaiAuthMode:provider==='openai'?(db.settings.openaiAuthMode||'chatgpt-plan'):'api-key',model:val(provider+'Model'),thinkingLevel:db.settings.geminiThinkingLevel||'low',reasoningEffort:db.settings.openaiReasoningLevel||'medium',timeoutMs:45000,maxOutputTokens:128,prompt:'Trả lời chính xác một từ: OK',system:'You are a concise API connection test. Reply only OK.'});const ok=String(result?.text||'').trim();if(!ok)throw new Error('API trả về rỗng.');if(status){status.textContent='✓ Kết nối API thành công · '+(val(provider+'Model')||'model đã chọn');status.className='small good';}toast('Kết nối '+provider+' thành công.');}catch(e){if(status){status.textContent='✕ '+e.message;status.className='small warn';}toast('Kiểm tra API thất bại: '+e.message);}}
// BACKUP / RESTORE / INFO
async function backupExternal(){try{const r=await window.mathExamDesktop.exportBackup();if(!r.canceled)toast('Đã sao lưu dữ liệu người dùng (ma trận, đề, ngân hàng, cấu hình và tùy chỉnh): '+r.filePath)}catch(e){toast(e.message)}}
async function backupLocal(){try{const r=await window.mathExamDesktop.backupLocal();toast('Đã sao lưu dữ liệu người dùng trong máy: '+r.path)}catch(e){toast(e.message)}}
async function restoreBackup(){if(!confirm('Khôi phục bản sao lưu dữ liệu người dùng? Ma trận, đề, đề cương, ngân hàng câu hỏi, cấu hình và tùy chỉnh giáo viên sẽ được cộng vào dữ liệu hiện tại. Dữ liệu chương trình 8 môn tích hợp sẵn sẽ được giữ nguyên.'))return;try{const r=await window.mathExamDesktop.importBackup();if(r.canceled)return;if(r.kind==='user-data'){db=curriculumSync.restoreUserBackup(db,r.payload);db.version=APP_VERSION;saveDB();fillAll();renderAll();toast('Đã khôi phục dữ liệu người dùng. Dữ liệu chương trình 8 môn trong bộ cài không bị thay thế.');}else if(r.kind==='curriculum'||r.payload?.__curriculumImport){toast('Đây là gói dữ liệu chương trình, không phải bản sao lưu người dùng. Dữ liệu chương trình đã được tích hợp trong bộ cài hiện tại; không cần nạp thủ công.');}else{const legacy=r.payload?.workspace||r.payload||{};const currentSeedLessons=clone(db.lessons||[]),currentSeedYccds=clone(db.yccds||[]),currentCatalog=clone(db.subjectCatalog||{}),currentCompetencies=clone(db.subjectCompetencies||{});db={...clone(defaults),...legacy};db.lessons=curriculumSync.mergeSeedRows(db.lessons,currentSeedLessons.filter(x=>x.systemSeedManaged),subjectSeed?.version||'bundled');db.yccds=curriculumSync.mergeSeedRows(db.yccds,currentSeedYccds.filter(x=>x.systemSeedManaged),subjectSeed?.version||'bundled');db.subjectCatalog={...currentCatalog,...(db.subjectCatalog||{})};db.subjectCompetencies={...currentCompetencies,...(db.subjectCompetencies||{})};db.version=APP_VERSION;workspaceSaveRevision=Math.max(workspaceSaveRevision,Number(db.__workspaceRevision)||0);saveDB();fillAll();renderAll();toast('Đã khôi phục bản sao lưu workspace cũ và giữ lại dữ liệu chương trình được tích hợp sẵn.');}}catch(e){toast('Không thể khôi phục: '+e.message)}}
async function refreshInfo(){const i=await window.mathExamDesktop.info();$('settingsInfo').textContent=`Phiên bản ${i.version}\nApp ID ${i.appId}\nDữ liệu ${i.dataPath}\nSQLite ${i.dbPath}`}
// INIT EVENT BINDINGS
$('qGrade')?.addEventListener('change',fillLessonSelect);$('mxGrade')?.addEventListener('change',()=>window.MEP345_renderTree?.());$('yGrade')?.addEventListener('change',()=>{renderYccd();fillYLinks()});$('yChapterLink')?.addEventListener('change',fillYLessonLinks);$('bankGrade')?.addEventListener('change',renderBank);$('examGrade')?.addEventListener('change',()=>{});$('bankMatrix')?.addEventListener('change',()=>{renderBankTree();fillBankYccdSelect()});$('specMatrix')?.addEventListener('change',renderSpec);$('outlineSource')?.addEventListener('change',fillOutlineRefs);
window.addEventListener('DOMContentLoaded',()=>boot().then(()=>window.MEP32?.init()).catch(e=>{console.error(e);toast('Không thể khởi động Phần mềm tạo ma trận Pro: '+e.message)}));
