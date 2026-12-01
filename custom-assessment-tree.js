/* V.4.0.0 – Shared teacher-defined assessment hierarchy for Matrix template 2 and Bank template 3. */
(function(){
'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>`cust_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;
const subjectId=()=>db?.currentSubject||'math', subjectName=()=>db?.subjects?.find(s=>s.id===subjectId())?.name||'Toán';
const grade=(forBank=false)=>{
 const raw=forBank?$('bankGrade')?.value:$('mxGrade')?.value;
 if(forBank&&raw==='all')return null;
 return Number(raw||(forBank?$('mxGrade')?.value:$('bankGrade')?.value)||6);
};
const targetGrade=(forBank=false)=>forBank&&$('custBankGrade')?.value?Number($('custBankGrade').value):(grade(forBank)||Number($('mxGrade')?.value||6));
function ensure(){if(!db)return;db.customAssessmentFolders ||= [];db.yccds ||= [];db.lessonYccdMappings ||= [];db.bank ||= [];db.matrices ||= [];}
function nodes(forBank=false){ensure();const g=grade(forBank);return db.customAssessmentFolders.filter(n=>n.subjectId===subjectId()&&(!g||Number(n.grade)===g)&&!n.deletedAt);}
function yccdFor(node){return db.yccds.find(y=>y.id===node?.yccdId)||null;}
function chapterOptions(selected=[],forBank=false){const g=targetGrade(forBank),chapters=[...new Set((db.lessons||[]).filter(l=>Number(l.grade)===g&&(!l.subject||l.subject===subjectName())&&l.chapter&&!/^học kỳ/i.test(l.chapter)).map(l=>l.chapter))].sort((a,b)=>a.localeCompare(b,'vi',{numeric:true}));return chapters.map(c=>`<option value="${esc(c)}" ${selected.includes(c)?'selected':''}>${esc(c)}</option>`).join('');}
function lessonOptions(selected=[],forBank=false,gradeOverride=null){const g=Number(gradeOverride||targetGrade(forBank)),rows=(db.lessons||[]).filter(l=>Number(l.grade)===g&&(!l.subject||l.subject===subjectName())&&!l.systemSeedRetired).sort((a,b)=>String(a.chapter||'').localeCompare(String(b.chapter||''),'vi',{numeric:true})||Number(a.sequence||a.lessonNo||0)-Number(b.sequence||b.lessonNo||0));return rows.map(l=>`<option value="${esc(l.id)}" ${selected.includes(l.id)?'selected':''}>${esc(l.chapter||'Chưa xếp chương')} · ${esc(l.lesson||'Bài học')}</option>`).join('');}
function openTopicEditor(id='',forBank=false){
 const n=id?nodes(forBank).find(x=>x.id===id):null;
 const gradeField=forBank&&!n&&$('bankGrade')?.value==='all'?`<div class="field"><label>Khối áp dụng cho thư mục</label><select id="custBankGrade"><option>6</option><option>7</option><option>8</option><option>9</option></select></div>`:'';
 openModal(n?'Sửa thư mục chủ đề/chương':'Tạo thư mục chủ đề/chương',`${gradeField}<div class="field"><label>Tên chủ đề / chương</label><input id="custTopicTitle" value="${esc(n?.title||'')}" maxlength="240" placeholder="Ví dụ: Chủ đề 1. Số hữu tỉ"></div><div class="field"><label>Liên kết với chương trong mục lục (có thể chọn nhiều chương)</label><select id="custTopicChapters" multiple size="6" style="min-height:130px">${chapterOptions(n?.chapterLinks||[],forBank)}</select><p class="small muted">Giữ Ctrl để chọn nhiều chương. Mẫu 3 dùng chung cấu trúc chủ đề với Mẫu 2 trong Ma trận.</p></div><div class="toolbar"><button class="primary" onclick="MEPCustomTree.saveTopic('${esc(id)}',${forBank})">Lưu thư mục</button><button onclick="closeModal()">Hủy</button></div>`);
}
function openUnitEditor(topicId,id='',forBank=false){
 const parent=nodes(forBank).find(x=>x.id===topicId),n=id?nodes(forBank).find(x=>x.id===id):null,y=n?yccdFor(n):null;
 if(!parent)return toast('Không tìm thấy thư mục chủ đề cha.');
 const title=n?.title||y?.unit||'';
 const reqs=(y?.requirements||[]).join('\n');
 const links=y?.lessonLinks||[];
 openModal(n?'Sửa đơn vị kiến thức':'Tạo đơn vị kiến thức',`<div class="field"><label>Tên đơn vị kiến thức / nội dung</label><input id="custUnitTitle" value="${esc(title)}" maxlength="240"></div><div class="field"><label>Các YCCĐ (mỗi yêu cầu một dòng)</label><textarea id="custUnitRequirements" rows="7" placeholder="Nhập từng yêu cầu cần đạt trên một dòng">${esc(reqs)}</textarea></div><div class="field"><label>Liên kết với bài học (có thể chọn nhiều bài)</label><select id="custUnitLessons" multiple size="7" style="min-height:150px">${lessonOptions(links,forBank,parent?.grade)}</select><p class="small muted">Các bài được chọn sẽ được liên kết hai chiều với nhóm YCCĐ tương ứng và ghi nhận là liên kết do giáo viên trực tiếp xác nhận.</p></div><div class="toolbar"><button class="primary" onclick="MEPCustomTree.saveUnit('${esc(topicId)}','${esc(id)}',${forBank})">Lưu đơn vị / YCCĐ</button><button onclick="closeModal()">Hủy</button></div>`);
}
function saveTopic(id,forBank=false){
 const title=String($('custTopicTitle')?.value||'').trim();if(!title)return toast('Nhập tên chủ đề/chương.');
 const selected=[...($('custTopicChapters')?.selectedOptions||[])].map(o=>o.value);
 let n=id?nodes(forBank).find(x=>x.id===id):null;if(!n){n={id:uid(),subjectId:subjectId(),subject:subjectName(),grade:targetGrade(forBank),type:'topic',parentId:'',createdAt:new Date().toISOString()};db.customAssessmentFolders.push(n);}
 const old=n.title;n.title=title;n.chapterLinks=selected;n.updatedAt=new Date().toISOString();
 if(old&&old!==title){db.yccds.filter(y=>y.customFolderId===n.id).forEach(y=>{y.topic=title;});}
 db.yccdTopics ||= [];let tr=db.yccdTopics.find(x=>x.customFolderId===n.id);if(!tr){tr={id:uid(),subject:subjectName(),subjectId:subjectId(),grade:targetGrade(forBank),strand:'Mạch kiến thức tự tạo',name:title,customFolderId:n.id};db.yccdTopics.push(tr);}tr.name=title;tr.chapterLinks=selected;tr.chapterLinksManual=true;
 saveDB();closeModal();renderBoth();toast('Đã lưu thư mục chủ đề/chương.');
}
function saveUnit(topicId,id,forBank=false){
 const parent=nodes(forBank).find(x=>x.id===topicId),title=String($('custUnitTitle')?.value||'').trim();if(!parent||!title)return toast('Chọn thư mục cha và nhập tên đơn vị.');
 const entityGrade=Number(parent.grade||targetGrade(forBank));
 const requirements=String($('custUnitRequirements')?.value||'').split(/\r?\n/).map(x=>x.replace(/^\s*(?:[-–—•]|\d+[.)])\s*/,'').trim()).filter(Boolean);
 const lessonIds=[...($('custUnitLessons')?.selectedOptions||[])].map(o=>o.value);
 let n=id?nodes(forBank).find(x=>x.id===id):null;let y=n?yccdFor(n):null;
 if(!n){y={id:uid(),subjectId:subjectId(),subject:subjectName(),grade:entityGrade,strand:'Mạch kiến thức tự tạo',strandNo:99,topic:parent.title,topicNo:Math.max(1,...db.yccds.filter(x=>x.subject===subjectName()&&Number(x.grade)===entityGrade).map(x=>Number(x.topicNo||0)))+1,unit:title,unitNo:db.yccds.filter(x=>x.customFolderId===parent.id).length+1,requirements:[],lessonLinks:[],lessonLink:'',chapterLinks:parent.chapterLinks||[],custom:true,customFolderId:parent.id,mappingStatus:'unmapped-needs-review',mappingReviewRequired:true,source:'Giáo viên tạo từ Mẫu tự tạo',sourceStatus:'teacher-created'};db.yccds.push(y);n={id:uid(),subjectId:subjectId(),subject:subjectName(),grade:entityGrade,type:'unit',parentId:parent.id,yccdId:y.id,createdAt:new Date().toISOString()};db.customAssessmentFolders.push(n);}
 const oldReqs=y.requirements||[];y.unit=title;y.topic=parent.title;y.strand='Mạch kiến thức tự tạo';y.requirements=requirements;y.exactText=requirements.map(x=>'- '+x).join('\n');y.lessonLinks=lessonIds;y.lessonLink=lessonIds[0]||'';y.chapterLinks=parent.chapterLinks||[];y.mappingStatus=lessonIds.length?'teacher-approved':'unmapped-needs-teacher-review';y.mappingReviewRequired=!lessonIds.length;y.updatedAt=new Date().toISOString();n.title=title;n.updatedAt=new Date().toISOString();
 const keep=new Set(lessonIds);db.lessonYccdMappings=db.lessonYccdMappings.filter(m=>m.yccdId!==y.id||keep.has(m.lessonId));
 lessonIds.forEach(lessonId=>{let rel=db.lessonYccdMappings.find(m=>m.lessonId===lessonId&&m.yccdId===y.id);if(!rel){rel={id:uid(),subject:subjectName(),grade:entityGrade,lessonId,yccdId:y.id};db.lessonYccdMappings.push(rel);}Object.assign(rel,{status:'teacher-approved',relationType:'custom-tree-teacher-link',reason:'Giáo viên trực tiếp chọn trong Mẫu tự tạo',updatedAt:new Date().toISOString()});});
 // Keep already-saved matrix lines synchronized if the teacher edited requirement text.
 const oldByText=new Map(oldReqs.map((r,i)=>[r,i]));db.matrices.forEach(m=>(m.rows||[]).forEach(r=>{if(r.yccdId!==y.id)return;const oldIndex=Number(r.requirementIndex??oldByText.get(r.yccd));const newIndex=oldIndex>=0?oldIndex:-1;if(newIndex>=0&&requirements[newIndex]){r.yccd=requirements[newIndex];r.requirementIndex=newIndex;}else if(r.yccd&&!requirements.includes(r.yccd)){r._customSourceRemoved=true;}}));
 saveDB();closeModal();renderBoth();toast(`Đã lưu đơn vị kiến thức và ${requirements.length} YCCĐ. ${lessonIds.length} liên kết bài học đã được xác nhận.`);
}
function openRequirementEditor(yccdId,index){const y=db.yccds.find(x=>x.id===yccdId),value=y?.requirements?.[index]||'';if(!y)return;openModal('Sửa yêu cầu cần đạt',`<div class="field"><label>Nội dung YCCĐ</label><textarea id="custRequirementText" rows="5">${esc(value)}</textarea></div><div class="toolbar"><button class="primary" onclick="MEPCustomTree.saveRequirement('${esc(yccdId)}',${index})">Lưu YCCĐ</button><button class="danger" onclick="MEPCustomTree.deleteRequirement('${esc(yccdId)}',${index})">Xóa YCCĐ</button><button onclick="closeModal()">Hủy</button></div>`);}
function saveRequirement(yccdId,index){const y=db.yccds.find(x=>x.id===yccdId),text=String($('custRequirementText')?.value||'').trim();if(!y||!text)return toast('Nhập nội dung YCCĐ.');const old=y.requirements[index];y.requirements[index]=text;y.exactText=(y.requirements||[]).map(x=>'- '+x).join('\n');db.matrices.forEach(m=>(m.rows||[]).forEach(r=>{if(r.yccdId===yccdId&&Number(r.requirementIndex)===Number(index))r.yccd=text;}));saveDB();closeModal();renderBoth();toast('Đã cập nhật YCCĐ và đồng bộ các ma trận đã lưu.');}
function deleteRequirement(yccdId,index){const y=db.yccds.find(x=>x.id===yccdId);if(!y||!confirm('Xóa YCCĐ này? Các dòng ma trận đang tham chiếu sẽ bị loại khỏi ma trận; nội dung khác vẫn được giữ.'))return;y.requirements.splice(index,1);y.exactText=(y.requirements||[]).map(x=>'- '+x).join('\n');db.matrices.forEach(m=>{m.rows=(m.rows||[]).filter(r=>!(r.yccdId===yccdId&&Number(r.requirementIndex)===Number(index)));(m.rows||[]).forEach(r=>{if(r.yccdId===yccdId&&Number(r.requirementIndex)>index)r.requirementIndex--;});m.selectedYccdItems=(m.selectedYccdItems||[]).filter(k=>{const [id,i]=k.split('::');return id!==yccdId||Number(i)!==Number(index);}).map(k=>{const [id,i]=k.split('::');return id===yccdId&&Number(i)>index?`${id}::${Number(i)-1}`:k;});});saveDB();closeModal();renderBoth();toast('Đã xóa YCCĐ và cập nhật các ma trận liên quan.');}
function addRequirement(yccdId){const y=db.yccds.find(x=>x.id===yccdId);if(!y)return;openModal('Thêm YCCĐ vào đơn vị kiến thức',`<div class="field"><label>Nội dung YCCĐ mới</label><textarea id="custRequirementText" rows="5"></textarea></div><div class="toolbar"><button class="primary" onclick="MEPCustomTree.commitAddRequirement('${esc(yccdId)}')">Thêm YCCĐ</button><button onclick="closeModal()">Hủy</button></div>`);}
function commitAddRequirement(yccdId){const y=db.yccds.find(x=>x.id===yccdId),text=String($('custRequirementText')?.value||'').trim();if(!y||!text)return toast('Nhập nội dung YCCĐ.');y.requirements||=[];y.requirements.push(text);y.exactText=y.requirements.map(x=>'- '+x).join('\n');saveDB();closeModal();renderBoth();toast('Đã thêm YCCĐ.');}
function deleteNode(id,forBank=false){const n=nodes(forBank).find(x=>x.id===id);if(!n)return;
 if(n.type==='topic'){
  const children=nodes(forBank).filter(x=>x.parentId===id),yids=children.map(x=>x.yccdId).filter(Boolean);const qCount=db.bank.filter(q=>yids.includes(q.yccdId)).length;
  if(!confirm(`Xóa thư mục “${n.title}”, ${children.length} đơn vị, các YCCĐ và ${qCount} câu hỏi gắn vào các đơn vị này?`))return;
  db.bank=db.bank.filter(q=>!yids.includes(q.yccdId));db.yccds=db.yccds.filter(y=>!yids.includes(y.id));db.lessonYccdMappings=db.lessonYccdMappings.filter(m=>!yids.includes(m.yccdId));db.matrices.forEach(m=>{m.rows=(m.rows||[]).filter(r=>!yids.includes(r.yccdId));m.selectedYccd=(m.selectedYccd||[]).filter(id=>!yids.includes(id));m.selectedYccdItems=(m.selectedYccdItems||[]).filter(k=>!yids.includes(k.split('::')[0]));});db.customAssessmentFolders=db.customAssessmentFolders.filter(x=>x.id!==id&&!children.some(c=>c.id===x.id));
 }else{const y=yccdFor(n);if(!confirm(`Xóa đơn vị “${n.title}”, toàn bộ YCCĐ và câu hỏi thuộc đơn vị này?`))return;if(y){db.bank=db.bank.filter(q=>q.yccdId!==y.id);db.yccds=db.yccds.filter(x=>x.id!==y.id);db.lessonYccdMappings=db.lessonYccdMappings.filter(m=>m.yccdId!==y.id);db.matrices.forEach(m=>{m.rows=(m.rows||[]).filter(r=>r.yccdId!==y.id);m.selectedYccd=(m.selectedYccd||[]).filter(id=>id!==y.id);m.selectedYccdItems=(m.selectedYccdItems||[]).filter(k=>!k.startsWith(y.id+'::'));});}db.customAssessmentFolders=db.customAssessmentFolders.filter(x=>x.id!==id);}
 saveDB();renderBoth();toast('Đã xóa mục đã chọn và đồng bộ cây Ma trận/Ngân hàng câu hỏi.');}
function renderMatrix(){
 const tree=$('mxConfigTree');if(!tree)return;const g=grade(),sub=subjectName(),matrix=db.matrices.find(x=>x.id===db.lastOpenedMatrixId),saved=new Set(matrix?.selectedYccdItems||[]);const roots=nodes().filter(n=>n.type==='topic'&&!n.parentId);
 const html=roots.map(topic=>{const topicKey='customTopic|'+topic.id,units=nodes().filter(n=>n.type==='unit'&&n.parentId===topic.id);const unitHtml=units.map(node=>{const y=yccdFor(node);if(!y)return '';const unitKey='customUnit|'+y.id;const parents=[topicKey,unitKey];const leaves=(y.requirements||[]).map((req,i)=>`<div class="treeitem mx-yccd-leaf"><label class="checkrow grow"><input class="mxPick" type="checkbox" value="${esc(y.id)}::${i}" data-yccd="${esc(y.id)}" data-idx="${i}" data-chapter="${esc((topic.chapterLinks||[])[0]||'')}" data-topic="${esc(topic.title)}" data-parent-keys="${esc(parents.join('¦'))}" ${saved.has(`${y.id}::${i}`)?'checked':''}><span data-custom-req="1" data-yccd-id="${esc(y.id)}" data-index="${i}">YCCĐ ${i+1}: ${esc(req)}</span></label><button class="small" onclick="MEPCustomTree.editRequirement('${esc(y.id)}',${i})">Sửa</button></div>`).join('');return `<details open class="tree-unit"><summary class="mx-tree-row" data-custom-node="${esc(node.id)}"><input type="checkbox" data-mx-parent="${esc(unitKey)}" onclick="event.stopPropagation()" onchange="MEP345_toggleParent(this)"><span class="tree-title">${esc(node.title)}</span><span class="badge">${(y.requirements||[]).length} YCCĐ</span><span class="small muted">${(y.lessonLinks||[]).length} bài liên kết</span></summary><div class="custom-tree-toolbar"><button onclick="MEPCustomTree.addRequirement('${esc(y.id)}')">+ YCCĐ</button><button onclick="MEP345_openYccdMap('${esc(y.id)}')">Gắn/sửa bài học</button></div>${leaves||'<div class="small muted">Chưa có YCCĐ.</div>'}</details>`;}).join('');return `<details open class="tree-chapter"><summary class="mx-tree-row" data-custom-node="${esc(topic.id)}"><input type="checkbox" data-mx-parent="${esc(topicKey)}" onclick="event.stopPropagation()" onchange="MEP345_toggleParent(this)"><span class="tree-title"><b>${esc(topic.title)}</b></span><span class="badge">${units.length} đơn vị</span><span class="small muted">${(topic.chapterLinks||[]).length} chương liên kết</span></summary>${unitHtml||'<div class="small muted">Chưa có đơn vị kiến thức.</div>'}</details>`;}).join('');
 tree.innerHTML=html||'<p class="muted">Mẫu tự tạo đang trống. Chuột phải vào vùng trống hoặc bấm “Thêm thư mục chủ đề/chương tự tạo” để bắt đầu.</p>';window.mathRender?.(tree);}
function renderBank(){
 const tree=$('bankTree');if(!tree)return;
 const sub=subjectName(),selected=$('bankGrade')?.value||'all',allNodes=nodes(true),roots=allNodes.filter(n=>n.type==='topic'&&!n.parentId);
 const questions=(db.bank||[]).filter(q=>(!q.subject||q.subject===sub)&&(selected==='all'||Number(q.grade)===Number(selected))).slice().sort((a,b)=>Number(a.grade)-Number(b.grade)||String(a.code||'').localeCompare(String(b.code||''),'vi',{numeric:true}));
 const questionHtml=q=>`<div class="treeitem bank-question-file" data-bank-question-id="${esc(q.id)}"><span class="icon">📄</span><span class="grow"><b>${esc(q.code||'Câu hỏi chưa mã')}</b> · ${esc(q.type||'Chưa phân loại')} · ${esc(q.level||'')} <span class="small muted">(Khối ${Number(q.grade||6)})</span><div class="small bank-question-preview">${esc(String(q.text||'').slice(0,150))}</div></span><span class="badge">${Number(q.score||0)} điểm</span></div>`;
 const html=roots.map(topic=>{
   const units=allNodes.filter(n=>n.type==='unit'&&n.parentId===topic.id);
   const total=questions.filter(q=>units.some(u=>u.yccdId&&q.yccdId===u.yccdId)).length;
   const unitHtml=units.map(node=>{
     const y=yccdFor(node),items=questions.filter(q=>q.yccdId===node.yccdId);
     return `<details open class="tree-unit"><summary data-custom-node="${esc(node.id)}"><b>${esc(node.title)}</b><span class="badge">${y?.requirements?.length||0} YCCĐ</span><span class="badge">${items.length} câu hỏi</span><span class="tree-actions"><button type="button" onclick="event.preventDefault();MEPCustomTree.addQuestion('${esc(y?.id||'')}','${esc(node.id)}')">+ Câu hỏi</button><button type="button" onclick="event.preventDefault();MEPCustomTree.importAtUnit('${esc(node.id)}')">Tải DOCX</button></span></summary>${items.map(questionHtml).join('')||'<div class="small muted treeitem">Chưa có tệp câu hỏi trong đơn vị này.</div>'}</details>`;
   }).join('');
   return `<details open class="tree-chapter"><summary data-custom-node="${esc(topic.id)}"><span>📁</span><b>${esc(topic.title)}</b><span class="badge">${units.length} đơn vị</span><span class="badge">${total} câu hỏi</span><span class="tree-actions"><button type="button" onclick="event.preventDefault();MEPCustomTree.addUnit('${esc(topic.id)}',true)">+ Đơn vị</button></span></summary>${unitHtml||'<div class="small muted treeitem">Chưa có đơn vị kiến thức. Chuột phải để tạo mục con.</div>'}</details>`;
 }).join('');
 const mappedIds=new Set(allNodes.filter(n=>n.type==='unit').map(n=>n.yccdId).filter(Boolean));
 const unassigned=questions.filter(q=>!q.yccdId||!mappedIds.has(q.yccdId));
 tree.innerHTML=`<div class="bank-custom-tree-tools"><b>Cây Mẫu 3 · ${esc(sub)} · ${selected==='all'?'Tất cả khối':'Khối '+selected}</b><span class="small muted">Chuột phải vào thư mục hoặc tệp để thêm, sửa, xóa.</span></div>${html}${unassigned.length?`<details open class="tree-chapter"><summary data-bank-unassigned="1"><b>📂 Câu hỏi chưa gắn thư mục tự tạo</b><span class="badge">${unassigned.length} câu</span></summary>${unassigned.map(questionHtml).join('')}</details>`:''}${!html&&!unassigned.length?'<div class="notice">Mẫu 3 chưa có thư mục hoặc câu hỏi. Bấm “+ Tạo thư mục gốc” hoặc chuột phải vào vùng này để tạo cấu trúc Chủ đề → Đơn vị kiến thức.</div>':''}`;
}
function addQuestion(yccdId,nodeId=''){
 const y=db.yccds.find(x=>x.id===yccdId);if(!y)return toast('Không tìm thấy đơn vị kiến thức.');
 const context={contextType:'topicUnit',subject:subjectName(),grade:Number(y.grade||targetGrade(true)),topic:y.topic||'',topicNo:y.topicNo||'',unit:y.unit||'',unitNo:Number(y.unitNo||0),yccdId:y.id};
 if(window.MEP32?.addBankQuestionAtContext){window.MEP32.addBankQuestionAtContext(context);return;}
 if($('qGrade'))$('qGrade').value=String(context.grade);if($('qYccd'))$('qYccd').value=y.id;document.querySelector('#bank .panel:nth-of-type(2)')?.scrollIntoView({behavior:'smooth',block:'start'});
}
function addRoot(forBank=false){openTopicEditor('',!!forBank);}
function importAtRoot(){if(!window.MEP32?.importBank)return toast('Chức năng nhập DOCX chưa sẵn sàng.');window.MEP32.importBank('','',0,null);}
function importAtUnit(nodeId){const node=nodes(true).find(x=>x.id===nodeId),y=yccdFor(node);if(!node||!y)return toast('Không tìm thấy đơn vị để nhập câu hỏi.');const g=Number(y.grade||targetGrade(true));if(g<6||g>9)return toast('Chọn khối 6–9 trước khi tải DOCX vào đơn vị.');window.MEP32?.importBank?.('','',g,{yccdId:y.id,topicNo:y.topicNo||1,unitNo:y.unitNo||1,global:false});}
function showContextMenu(ev,container){
 const bank=container==='bankTree';const target=ev.target.closest('summary[data-custom-node],[data-bank-question-id],[data-custom-req],[data-bank-unassigned]');
 if(!target&&!bank&&container!=='mxConfigTree')return;ev.preventDefault();document.querySelector('.custom-assessment-context')?.remove();
 let node=null,req=null,question=null,forBank=bank;
 if(target?.dataset?.bankQuestionId)question=(db.bank||[]).find(q=>q.id===target.dataset.bankQuestionId);
 if(target?.dataset?.customNode)node=nodes(forBank).find(n=>n.id===target.dataset.customNode);
 if(target?.dataset?.customReq)req=target.dataset;
 const actions=[];
 if(question){actions.push(['Sửa câu hỏi',()=>window.MEP32?.editQuestion?.(question.id)],['Xóa câu hỏi',()=>window.MEP32?.deleteQuestionEnhanced?.(question.id)],['Thêm câu cùng đơn vị',()=>addQuestion(question.yccdId||'')]);}
 else if(req){actions.push(['Sửa YCCĐ',()=>openRequirementEditor(req.yccdId,Number(req.index))],['Xóa YCCĐ',()=>deleteRequirement(req.yccdId,Number(req.index))]);}
 else if(node?.type==='topic'){actions.push(['Thêm đơn vị kiến thức',()=>openUnitEditor(node.id,'',forBank)],['Sửa chủ đề/chương',()=>openTopicEditor(node.id,forBank)],['Xóa thư mục',()=>deleteNode(node.id,forBank)]);}
 else if(node?.type==='unit'){const y=yccdFor(node);actions.push(['Thêm câu hỏi',()=>addQuestion(y?.id||'',node.id)],['Tải DOCX vào đơn vị',()=>importAtUnit(node.id)],['Thêm YCCĐ',()=>addRequirement(y?.id||'')],['Sửa đơn vị/YCCĐ/liên kết bài',()=>openUnitEditor(node.parentId,node.id,forBank)],['Xóa đơn vị',()=>deleteNode(node.id,forBank)]);}
 else if(target?.dataset?.bankUnassigned){actions.push(['Thêm thư mục gốc',()=>addRoot(true)],['Tải DOCX lên ngân hàng',importAtRoot]);}
 else if(!node&&!req){actions.push(['Thêm thư mục gốc',()=>addRoot(forBank)],['Tải DOCX lên ngân hàng',importAtRoot]);}
 if(!actions.length)return;
 const menu=document.createElement('div');menu.className='custom-assessment-context';menu.style.left=`${Math.max(6,Math.min(ev.clientX,innerWidth-270))}px`;menu.style.top=`${Math.max(6,Math.min(ev.clientY,innerHeight-240))}px`;
 menu.innerHTML=actions.map((a,i)=>`<button data-i="${i}">${esc(a[0])}</button>`).join('');menu.querySelectorAll('button').forEach((b,i)=>b.addEventListener('click',()=>{menu.remove();actions[i][1]();}));document.body.appendChild(menu);setTimeout(()=>document.addEventListener('click',()=>menu.remove(),{once:true}),0);
}
function renderBoth(){renderMatrix();if($('bankTreeMode')?.value==='custom')renderBank();window.MEP345?.syncCoverageData?.(false);if(typeof renderYccd==='function')renderYccd();if(typeof renderCurriculum==='function')renderCurriculum();}
function syncMode(){if($('mxTemplate')?.value==='custom')renderMatrix();else window.__MEP_CUSTOM_ORIGINAL_MATRIX_RENDER?.();}
function init(){ensure();
 const template=$('mxTemplate');if(template&&!template.dataset.customBound){template.addEventListener('change',syncMode);template.dataset.customBound='1';}
 const bankMode=$('bankTreeMode');if(bankMode&&!bankMode.dataset.customBound){bankMode.addEventListener('change',()=>{if(bankMode.value==='custom')renderBank();});bankMode.dataset.customBound='1';}
 ['mxConfigTree','bankTree'].forEach(id=>{const t=$(id);if(t&&!t.dataset.customContext){t.dataset.customContext='1';t.addEventListener('contextmenu',e=>{if(id==='bankTree'&&$('bankTreeMode')?.value!=='custom')return;if(id==='mxConfigTree'&&$('mxTemplate')?.value!=='custom')return;showContextMenu(e,id);});}});
 if(window.MEP32&& !window.__MEP_CUSTOM_MATRIX_WRAPPED){window.__MEP_CUSTOM_MATRIX_WRAPPED=true;const oldCreate=window.MEP32.createMatrixConfigEnhanced.bind(window.MEP32);window.MEP32.createMatrixConfigEnhanced=function(){const r=oldCreate();const m=db.matrices.find(x=>x.id===window.currentMatrixId)||db.matrices.find(x=>x.id===db.lastOpenedMatrixId);if(m&&$('mxTemplate')?.value==='custom'){m.template='custom';saveDB();}return r;};const oldLoad=window.MEP32.loadMatrixEnhanced.bind(window.MEP32);window.MEP32.loadMatrixEnhanced=function(id){const r=oldLoad(id),m=db.matrices.find(x=>x.id===id);if(m){$('mxTemplate').value=m.template==='custom'?'custom':'cv7991';syncMode();}return r;};}
 if(window.MEP345_renderTree&&!window.__MEP_CUSTOM_ORIGINAL_MATRIX_RENDER){window.__MEP_CUSTOM_ORIGINAL_MATRIX_RENDER=window.MEP345_renderTree;window.MEP345_renderTree=function(){if($('mxTemplate')?.value==='custom')return renderMatrix();return window.__MEP_CUSTOM_ORIGINAL_MATRIX_RENDER();};}
 if(window.MEP32&&!window.__MEP_CUSTOM_MX_RENDER){window.__MEP_CUSTOM_MX_RENDER=true;const oldMx=window.MEP32.renderMxTreeEnhanced;window.MEP32.renderMxTreeEnhanced=function(){if($('mxTemplate')?.value==='custom')return renderMatrix();return oldMx?.();};}
 if(window.renderBankTree&&!window.__MEP_CUSTOM_BANK_RENDER){window.__MEP_CUSTOM_BANK_RENDER=window.renderBankTree;window.renderBankTree=function(){if($('bankTreeMode')?.value==='custom')return renderBank();return window.__MEP_CUSTOM_BANK_RENDER();};}
 if(window.MEP32?.renderBankTreeEnhanced&&!window.__MEP_CUSTOM_MEP32_BANK_TREE){window.__MEP_CUSTOM_MEP32_BANK_TREE=true;const old=window.MEP32.renderBankTreeEnhanced.bind(window.MEP32);window.MEP32.renderBankTreeEnhanced=function(){if($('bankTreeMode')?.value==='custom')return renderBank();return old();};}
 if(window.renderBank&&!window.__MEP_CUSTOM_BANK_LIST_RENDER){window.__MEP_CUSTOM_BANK_LIST_RENDER=true;const old=window.renderBank;window.renderBank=function(){const r=old.apply(this,arguments);if($('bankTreeMode')?.value==='custom')renderBank();return r;};}
 if(window.MEP32?.createMatrixConfigEnhanced){/* guarded wrapper above */}
 syncMode();if($('bankTreeMode')?.value==='custom')renderBank();
}
window.MEPCustomTree={addRoot,addUnit:(topicId,forBank=false)=>openUnitEditor(topicId,'',forBank),saveTopic,saveUnit,editRequirement:openRequirementEditor,saveRequirement,deleteRequirement,addRequirement,commitAddRequirement,deleteNode,addQuestion,importAtRoot,importAtUnit,renderMatrix,renderBank,refresh:renderBoth};
window.addEventListener('DOMContentLoaded',()=>{setTimeout(init,250);setTimeout(init,1000);});
window.addEventListener('math-exam:workspace-ready',()=>setTimeout(init,100));
if(document.readyState!=='loading')setTimeout(init,200);
})();
