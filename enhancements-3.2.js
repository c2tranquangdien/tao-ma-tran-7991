/* Công cụ Toán Pro THCS v3.3.7 – YCCĐ, ngân hàng, xuất Word và thang điểm đúng/sai. */
const MEP32 = (() => {
  const typeDefaults = [
    {match:/nhiều lựa chọn/i, points:0.25, method:'perQuestion'},
    {match:/đúng\s*[-–/]?\s*sai/i, points:1, method:'trueFalse', scoringMode:'perQuestion', scoringMethod:'method1'},
    {match:/trả lời ngắn/i, points:0.5, method:'perQuestion'},
    {match:/ghép cột/i, points:0.5, method:'perQuestion'},
    {match:/sắp xếp/i, points:0.5, method:'perQuestion'},
    {match:/tự luận/i, points:1, method:'perQuestion'}
  ];
  const defaultsFor = name => typeDefaults.find(x=>x.match.test(name||'')) || {points:1,method:'perQuestion'};
  const displayPoint = n => Number(n||0).toLocaleString('vi-VN',{maximumFractionDigits:3});
  const displayTfPoint = n => Number(n||0).toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:3});
  const plainFromHtml = html => { const d=new DOMParser().parseFromString(String(html||''),'text/html'); return (d.body.innerText||d.body.textContent||'').replace(/\u00a0/g,' ').trim(); };
  const ensureSubjectScoring = s => {
    s.types ||= [];
    s.types.forEach(t=>{
      t.scoring ||= {...defaultsFor(t.name)};
      if(/đúng\s*[-–/]?\s*sai/i.test(t.name||'')) t.scoring=window.MEPTrueFalseScoring.normalize(t.scoring);
    });
  };
  const mathRender = root => {
    try {
      const target = root || document.body;
      if (!target || !window.MathJax?.typesetPromise) return false;
      if (window.MathJax.typesetClear) window.MathJax.typesetClear([target]);
      window.MathJax.typesetPromise([target]).catch(err => console.warn('MathJax render unavailable', err));
      return true;
    } catch(e) { console.warn('MathJax render unavailable',e); return false; }
  };
  // Shared renderer API for later UI modules. The old function lived inside this IIFE,
  // while curriculum-ui-3.4.9.js called it from another script scope.
  window.mathRender = mathRender;
  const editorToolbar = id => `<div class="rich-toolbar">
    <button type="button" onmousedown="MEP33_saveRange('${id}');event.preventDefault()" onclick="MEP32_cmd('bold','${id}')"><b>B</b></button><button type="button" onmousedown="MEP33_saveRange('${id}');event.preventDefault()" onclick="MEP32_cmd('italic','${id}')"><i>I</i></button>
    <button type="button" onmousedown="MEP33_saveRange('${id}');event.preventDefault()" onclick="MEP32_cmd('underline','${id}')"><u>U</u></button><button type="button" onmousedown="MEP33_saveRange('${id}');event.preventDefault()" onclick="MEP32_cmd('insertUnorderedList','${id}')">• Danh sách</button><button type="button" onmousedown="MEP33_saveRange('${id}');event.preventDefault()" onclick="MEP32_cmd('insertOrderedList','${id}')">1. Danh sách</button>
    <button type="button" onmousedown="MEP33_saveRange('${id}');event.preventDefault()" onclick="MEP32_cmd('justifyLeft','${id}')">Trái</button><button type="button" onmousedown="MEP33_saveRange('${id}');event.preventDefault()" onclick="MEP32_cmd('justifyCenter','${id}')">Giữa</button><button type="button" onmousedown="MEP33_saveRange('${id}');event.preventDefault()" onclick="MEP32_cmd('justifyRight','${id}')">Phải</button>
    <button type="button" onmousedown="MEP33_saveRange('${id}');event.preventDefault()" onclick="MEP33_insertTable('${id}')">Bảng</button><button type="button" onmousedown="MEP33_saveRange('${id}');event.preventDefault()" onclick="MEP32_insertMath('${id}')">∑ Công thức</button><button type="button" onmousedown="MEP33_saveRange('${id}');event.preventDefault()" onclick="MEP32_pickImage('${id}')">Ảnh</button>
    <span class="muted small">Văn bản · căn lề · bảng · LaTeX · ảnh</span><input id="${id}ImagePick" type="file" accept="image/*" hidden onchange="MEP32_addImage(this,'${id}')">
  </div>`;
  function openRichEditor(title, html, onSave, options={}) {
    window.MEP32_pendingSave=onSave;
    const initial=html||'<p></p>';
    openModal(title, `${editorToolbar('mep32Editor')}<div class="row" style="margin:10px 0"><label style="margin:0">${esc(options.label||'Nội dung')}</label></div><div id="mep32Editor" class="rich-editor" contenteditable="true" spellcheck="true">${initial}</div><label style="display:block;margin-top:10px">Xem trước nội dung / công thức</label><div class="preview math-preview" id="mep32MathPreview">Xem trước công thức sau khi nhập.</div><div class="toolbar"><button class="primary" onclick="MEP32_saveEditor()">Lưu nội dung</button><button onclick="closeModal()">Hủy</button></div>`);
    const editor=$('mep32Editor'); window.MEP32_activeEditable='mep32Editor'; editor.focus();
    editor.addEventListener('input',()=>MEP32_previewEditor());
    MEP32_previewEditor();
  }
  function addBulletEditor(existing=[]) {
    return (existing||[]).map(x=>`<p>– ${esc(x)}</p>`).join('') || '<p>– </p>';
  }
  function getBulletLines(html) {
    const d=new DOMParser().parseFromString(String(html||''),'text/html');
    let parts=[...d.body.querySelectorAll('p,li')].map(x=>(x.innerText||x.textContent||'').trim()).filter(Boolean);
    if(!parts.length) parts=[...d.body.children].map(x=>(x.innerText||x.textContent||'').trim()).filter(Boolean);
    if(!parts.length) parts=(d.body.innerText||d.body.textContent||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    return parts.map(x=>x.replace(/^\s*[–—•-]\s*/, '').trim()).filter(Boolean);
  }
  function configureSubjectUI(){
    const form=$('subjects'); if(!form)return;
    const old= form.querySelector('.panel:nth-of-type(1) .row');
    if(old && !$('mep32SubjectInfo')){
      const info=document.createElement('div'); info.id='mep32SubjectInfo';info.className='small muted';info.style.marginTop='8px';
      old.parentElement.appendChild(info);
    }
    const dist=$('pct0')?.closest('.panel'); if(dist) dist.classList.add('hidden');
  }
  function subjectModal(edit=false) {
    const s=subject();
    openModal(edit?'Đổi tên môn học':'Tạo môn học mới',`<div class="field"><label>Tên môn học</label><input id="mep32SubjectName" value="${edit?esc(s.name):''}" placeholder="Ví dụ: Toán, Ngữ văn, Khoa học tự nhiên" autofocus></div><div class="toolbar"><button class="primary" onclick="MEP32_saveSubject(${edit?'true':'false'})">Lưu</button><button onclick="closeModal()">Hủy</button></div>`);
    $('mep32SubjectName').focus();
  }
  function saveSubject(edit) {
    const name=$('mep32SubjectName').value.trim(); if(!name)return toast('Tên môn học không được để trống.');
    const dup=db.subjects.some(s=>s.name.toLocaleLowerCase('vi')===name.toLocaleLowerCase('vi')&&(!edit||s.id!==db.currentSubject));
    if(dup)return toast('Tên môn học đã tồn tại.');
    if(edit){ const oldName=subject().name; subject().name=name; ['lessons','programChapters','yccds','yccdStrands','yccdTopics','matrices','bank','exams','outlines'].forEach(k=>(db[k]||[]).forEach(x=>{if(x.subject===oldName)x.subject=name;})); (db.examTemplates||[]).forEach(x=>{if(x.subject===oldName)x.subject=name;}); }
    else {
      const types=DEFAULT_TYPES.map((n,i)=>({id:uid(),name:n,enabled:[0,1,2,5].includes(i),scoring:{...defaultsFor(n)}}));
      const s={id:uid(),name,types,levels:clone(DEFAULT_LEVELS),distribution:[30,20,20,30]};
      db.subjects.push(s);db.currentSubject=s.id;
    }
    fillSubjectSelect();fillAll();saveDB();closeModal();
  }
  function renderSubjectEnhanced() {
    const s=subject();ensureSubjectScoring(s);
    $('typeList').innerHTML=s.types.map(t=>{
      const p=t.scoring.points??defaultsFor(t.name).points;
      const summary=t.scoring.method==='trueFalse'
        ? (t.scoring.scoringMode==='cumulative'
          ? `Lũy kế: ${[1,2,3,4].map(i=>displayTfPoint(t.scoring.rubric?.[i]??0)+'đ').join(' / ')}`
          : `${displayTfPoint(p)} đ/câu · ${displayTfPoint(Number(p)/4)} đ/ý`)
        : `${displayPoint(p)} đ/câu`;
      return `<div class="type-config-row"><label class="checkrow" style="margin:0"><input type="checkbox" ${t.enabled?'checked':''} onchange="toggleType('${t.id}',this.checked)"><span>${esc(t.name)}</span></label><span class="muted small">${summary}</span><div class="row"><button title="Cấu hình điểm" onclick="MEP32_typeSettings('${t.id}')">⚙</button><button class="danger" title="Xóa dạng" onclick="removeType('${t.id}')">Xóa</button></div></div>`;
    }).join('');
    $('levelRows').innerHTML=s.levels.map((l,i)=>`<tr><td><input value="${esc(l.code)}" onchange="editLevel(${i},'code',this.value)"></td><td><input value="${esc(l.name)}" onchange="editLevel(${i},'name',this.value)"></td><td><input value="${esc(l.note)}" onchange="editLevel(${i},'note',this.value)"></td><td><button class="danger" onclick="removeLevel(${i})">Xóa</button></td></tr>`).join('');
    const info=$('mep32SubjectInfo');if(info)info.textContent='Mỗi dạng câu có cấu hình điểm độc lập. Ma trận tự lấy các mức điểm này khi nhập số câu.';
  }
  function typeSettings(id) {
    const t=subject().types.find(x=>x.id===id);if(!t)return;ensureSubjectScoring(subject());
    const tf=/đúng\s*[-–/]?\s*sai/i.test(t.name);
    if(tf){
      const sc=window.MEPTrueFalseScoring.normalize(t.scoring||{});
      window.MEP32_tfScoringDraft={id,mode:sc.scoringMode,points:Number(sc.points||1),rubric:sc.scoringMode==='cumulative'?[1,2,3,4].map(i=>Number(sc.rubric?.[i]??window.MEPTrueFalseScoring.DEFAULT_CUMULATIVE[i])):[1,2,3,4].map(i=>Number(window.MEPTrueFalseScoring.DEFAULT_CUMULATIVE[i]))};
      openModal('Cấu hình điểm – '+t.name,`<div class="field"><label>Phương án chấm điểm</label><select id="mep32TfMethod" onchange="MEP32_tfMethodChanged(this.value)"><option value="perQuestion" ${sc.scoringMode==='perQuestion'?'selected':''}>Cho điểm/câu</option><option value="cumulative" ${sc.scoringMode==='cumulative'?'selected':''}>Cho điểm theo lũy kế</option></select></div><div id="mep32TfScoringFields"></div><div class="toolbar"><button class="primary" onclick="MEP32_saveTypeSettings('${id}')">Lưu cấu hình</button><button onclick="closeModal()">Hủy</button></div>`);
      renderTfScoringFields();
      return;
    }
    const sc=t.scoring;
    openModal('Cấu hình điểm – '+t.name,`<div class="field"><label>Điểm mặc định / câu</label><input id="mep32Points" type="number" min="0.001" max="100" step="0.025" value="${esc(sc.points??defaultsFor(t.name).points)}"></div><div class="notice">Giá trị này được dùng mặc định khi nhập số câu trong ma trận và khi tạo đề từ ngân hàng.</div><div class="toolbar"><button class="primary" onclick="MEP32_saveTypeSettings('${id}')">Lưu cấu hình</button></div>`);
  }
  function captureTfScoringDraft(){
    const draft=window.MEP32_tfScoringDraft;if(!draft)return;
    if(draft.mode==='cumulative'){
      draft.rubric=[1,2,3,4].map((i,j)=>{const input=$('mep32TfRubric'+i);const value=input?parsePointVi(input.value):draft.rubric[j];return Number.isFinite(value)?value:NaN;});
    }else{
      const input=$('mep32TfPoints');if(input){const value=parsePointVi(input.value);draft.points=Number.isFinite(value)?value:NaN;}
    }
  }
  function renderTfScoringFields(){
    const draft=window.MEP32_tfScoringDraft,root=$('mep32TfScoringFields');if(!draft||!root)return;
    if(draft.mode==='cumulative'){
      const labels=['Đúng 1 ý bất kì','Đúng 2 ý bất kì','Đúng 3 ý bất kì','Đúng cả 4 ý'];
      root.innerHTML=`<p class="small muted">Nhập số điểm tương ứng với tổng số ý đúng trong một câu. Các mức điểm phải tăng hoặc giữ nguyên khi số ý đúng tăng.</p><div class="grid g2">${labels.map((label,j)=>`<div class="field"><label>${label} (điểm)</label><input id="mep32TfRubric${j+1}" type="text" inputmode="decimal" value="${esc(displayTfPoint(draft.rubric[j]))}" oninput="MEP32_tfDraftInput()"></div>`).join('')}</div><div class="notice">Mặc định: đúng 1 ý = 0,1 điểm; đúng 2 ý = 0,25 điểm; đúng 3 ý = 0,5 điểm; đúng cả 4 ý = 1,0 điểm.</div>`;
    }else{
      root.innerHTML=`<div class="field"><label>Điểm/câu</label><input id="mep32TfPoints" type="text" inputmode="decimal" value="${esc(displayTfPoint(draft.points))}" oninput="MEP32_tfDraftInput()"></div><div class="notice">Điểm tối đa của một câu Đúng/Sai. Hệ thống chia đều điểm cho 4 ý; mỗi ý đúng được ${displayTfPoint(Number(draft.points)/4)} điểm khi nhập điểm/câu hiện tại.</div>`;
    }
  }
  function tfMethodChanged(mode){
    captureTfScoringDraft();
    const draft=window.MEP32_tfScoringDraft;if(!draft)return;
    const nextMode=mode==='cumulative'?'cumulative':'perQuestion';
    if(draft.mode==='cumulative'&&nextMode==='perQuestion'&&Number.isFinite(draft.rubric?.[3]))draft.points=draft.rubric[3];
    draft.mode=nextMode;
    renderTfScoringFields();
  }
  function tfDraftInput(){captureTfScoringDraft();if(window.MEP32_tfScoringDraft?.mode==='perQuestion'){const notice=$('mep32TfScoringFields')?.querySelector('.notice');if(notice){const v=window.MEP32_tfScoringDraft.points;notice.textContent=Number.isFinite(v)&&v>0?`Điểm tối đa của một câu Đúng/Sai. Hệ thống chia đều điểm cho 4 ý; mỗi ý đúng được ${displayTfPoint(v/4)} điểm khi nhập điểm/câu hiện tại.`:'Nhập điểm/câu lớn hơn 0.';}}}
  function saveTypeSettings(id) {
    const t=subject().types.find(x=>x.id===id);if(!t)return;
    t.scoring||={...defaultsFor(t.name)};
    if(/đúng\s*[-–/]?\s*sai/i.test(t.name)){
      captureTfScoringDraft();
      const draft=window.MEP32_tfScoringDraft||{};
      const result=window.MEPTrueFalseScoring.build(draft.mode||$('mep32TfMethod')?.value, draft.points, draft.rubric);
      if(!result.ok)return toast(result.error);
      t.scoring={...t.scoring,...result.config};
      window.MEP32_tfScoringDraft=null;
    } else {const p=Number($('mep32Points').value);if(!(p>0))return toast('Điểm mỗi câu phải lớn hơn 0.');t.scoring.points=p;}
    saveDB();renderSubjectEnhanced();closeModal();
  }
  // Curriculum: chapters are explicit records, not side-effects of the first lesson.
  function ensureChapters(){
    db.programChapters ||= [];
    db.lessons.forEach(l=>{if(!db.programChapters.some(c=>Number(c.grade)===Number(l.grade)&&String(c.term||c.volume||1)===String(l.term||l.volume||1)&&c.chapter===l.chapter&&(!c.subject||c.subject===l.subject)))db.programChapters.push({id:uid(),grade:l.grade,subject:l.subject||'Toán',term:l.term||l.volume||1,chapter:l.chapter,sequence:0,source:'migration-3.2'});});
  }
  function chapterRows(g,t){
    ensureChapters();
    const chapters=db.programChapters.filter(c=>Number(c.grade)===Number(g)&&(!c.subject||c.subject===subject().name)&&(t==='all'||String(c.term)===String(t)));
    const lessons=db.lessons.filter(l=>Number(l.grade)===Number(g)&&(!l.subject||l.subject===subject().name)&&(t==='all'||String(l.term||l.volume)===String(t)));
    const names=[...new Set([...chapters.map(c=>c.chapter),...lessons.map(l=>l.chapter)])];
    return names.sort((a,b)=>{const aa=romanValue(a),bb=romanValue(b);return aa-bb||a.localeCompare(b,'vi',{numeric:true});}).map(name=>({name,meta:chapters.find(c=>c.chapter===name),lessons:lessons.filter(l=>l.chapter===name).sort((a,b)=>(a.sequence||0)-(b.sequence||0))}));
  }
  function renderCurriculumEnhanced(){
    const g=val('curGrade')||'6',t=val('curTerm')||'all';
    $('curriculumTree').innerHTML=chapterRows(g,t).map(group=>`<details open class="tree-chapter"><summary><b>${esc(group.name)}</b><span class="badge">${group.lessons.length} bài</span><span class="tree-actions"><button onclick="event.preventDefault();MEP32_addLesson('${esc(group.name)}')">+ Bài</button><button onclick="event.preventDefault();MEP32_editChapter('${esc(group.name)}')">Sửa</button><button class="danger" onclick="event.preventDefault();MEP32_deleteChapter('${esc(group.name)}')">Xóa</button></span></summary>${group.lessons.map(l=>`<div class="treeitem"><span class="grow">${esc(l.lesson)}</span><span class="muted small">${esc(l.page||'')}</span><span class="tree-actions"><button onclick="MEP32_addLessonAfter('${esc(group.name)}','${l.id}')">+ Thêm</button><button onclick="MEP32_editLesson('${l.id}')">Sửa</button><button class="danger" onclick="MEP32_deleteLesson('${l.id}')">Xóa</button></span></div>`).join('')||'<div class="muted small" style="padding:8px 16px">Chưa có bài học trong chương này.</div>'}</details>`).join('')||'<p class="muted">Chưa có chương trình trong khối/tập này.</p>';mathRender($('curriculumTree'));
  }
  function saveRichToLesson(id,kind,groupName,html,meta){
    const text=plainFromHtml(html);if(!text)return toast('Tên chương/bài không được để trống.');
    if(kind==='chapter'){
      const old=groupName;const g=Number(val('curGrade')),term=val('curTerm')==='all'?Number(meta.term||1):Number(val('curTerm'));
      if(id){db.programChapters.find(c=>c.id===id).chapter=text;}
      else db.programChapters.push({id:uid(),grade:g,subject:subject().name,term,chapter:text,sequence:chapterRows(g,String(term)).length+1,source:'Giáo viên tạo'});
      if(old&&old!==text){db.lessons.filter(l=>Number(l.grade)===g&&String(l.term||l.volume||1)===String(term)&&l.chapter===old).forEach(l=>l.chapter=text);db.yccds.filter(y=>y.chapterLink===old&&Number(y.grade)===g&&(!y.subject||y.subject===subject().name)).forEach(y=>y.chapterLink=text);db.matrices.forEach(m=>(m.rows||[]).forEach(r=>{if(r.chapter===old)r.chapter=text;}));}
    } else {
      const obj={...(id?db.lessons.find(l=>l.id===id):{}),id:id||uid(),grade:Number(val('curGrade')),subject:subject().name,book:'Kết nối tri thức với cuộc sống',volume:Number(val('curTerm')==='all'?meta.term||1:val('curTerm')),term:Number(val('curTerm')==='all'?meta.term||1:val('curTerm')),chapter:groupName,lesson:text,lessonHtml:html,sequence:Number(meta.sequence||0),page:meta.page||'',notes:meta.notes||'',source:'Giáo viên cập nhật'};
      if(id){const ix=db.lessons.findIndex(l=>l.id===id);if(ix>=0)db.lessons[ix]=obj;}else db.lessons.push(obj);
    }
    saveDB();renderCurriculumEnhanced();renderMxConfigTree();closeModal();
  }
  function openLessonEditor(kind, id, chapter){
    const old=kind==='lesson'?db.lessons.find(l=>l.id===id):db.programChapters.find(c=>c.chapter===chapter&&Number(c.grade)===Number(val('curGrade'))&&String(c.term)===String(val('curTerm')==='all'?c.term:val('curTerm')));
    const initial=kind==='lesson'?(old?.lessonHtml||`<p>${esc(old?.lesson||'')}</p>`):`<p>${esc(old?.chapter||'')}</p>`;
    const meta=kind==='lesson'?{term:old?.term||old?.volume||1,sequence:old?.sequence||0,page:old?.page||'',notes:old?.notes||''}:{term:old?.term||1};
    openRichEditor(kind==='lesson'?'Sửa bài học':'Sửa tên chương',initial,html=>saveRichToLesson(kind==='lesson'?id:old?.id,kind,chapter,html,meta));
  }
  function addChapter(){openRichEditor('Thêm chương','<p>Chương mới</p>',html=>saveRichToLesson(null,'chapter','',html,{term:val('curTerm')==='all'?1:Number(val('curTerm'))}));}
  function addLesson(ch){openRichEditor('Thêm bài học trong '+ch,'<p>Bài học mới</p>',html=>saveRichToLesson(null,'lesson',ch,html,{term:val('curTerm')==='all'?1:Number(val('curTerm')),sequence:chapterRows(val('curGrade'),val('curTerm')).find(x=>x.name===ch)?.lessons.length+1||1}));}
  function addLessonAfter(ch,id){const l=db.lessons.find(x=>x.id===id);if(!l)return addLesson(ch);openRichEditor('Thêm bài học sau '+l.lesson,'<p>Bài học mới</p>',html=>{const term=Number(l.term||l.volume||1);const seq=Number(l.sequence||0)+1;db.lessons.filter(x=>Number(x.grade)===Number(l.grade)&&x.chapter===ch&&Number(x.term||x.volume||1)===term&&Number(x.sequence||0)>=seq).forEach(x=>x.sequence=Number(x.sequence||0)+1);saveRichToLesson(null,'lesson',ch,html,{term,sequence:seq});});}
  function deleteChapter(ch){
    if(!confirm(`Xóa chương “${ch}” và toàn bộ bài học thuộc chương? Các YCCĐ còn bài liên kết khác sẽ được giữ liên kết đó.`))return;
    const g=Number(val('curGrade')),term=val('curTerm'),del=db.lessons.filter(l=>Number(l.grade)===g&&l.chapter===ch&&(term==='all'||String(l.term||l.volume)===term)),ids=new Set(del.map(x=>x.id));
    const orphaned=db.yccds.filter(y=>Number(y.grade)===g&&(!y.subject||y.subject===subject().name)&&[...(y.lessonLinks||[]),y.lessonLink].filter(Boolean).some(id=>ids.has(id))&&![...(y.lessonLinks||[]),y.lessonLink].filter(Boolean).some(id=>!ids.has(id)&&db.lessons.some(l=>l.id===id)));
    if(orphaned.length)return toast(`Không thể xóa chương vì ${orphaned.length} đơn vị YCCĐ sẽ mất bài học liên kết. Hãy sửa liên kết các đơn vị này sang bài khác trước.`);
    db.lessons=db.lessons.filter(l=>!ids.has(l.id));
    db.programChapters=db.programChapters.filter(c=>!(Number(c.grade)===g&&c.chapter===ch&&(term==='all'||String(c.term)===term)));
    db.yccds.forEach(y=>{
      if(Number(y.grade)!==g||y.subject&&y.subject!==subject().name)return;
      const oldIds=[...(y.lessonLinks||[]),y.lessonLink].filter(Boolean),had=oldIds.some(id=>ids.has(id))||y.chapterLink===ch;if(!had)return;
      const keep=[...new Set(oldIds.filter(id=>!ids.has(id)&&db.lessons.some(l=>l.id===id)))];y.lessonLinks=keep;
      if(!keep.includes(y.lessonLink))y.lessonLink=keep[0]||'';
      const primary=db.lessons.find(l=>l.id===y.lessonLink);y.chapterLink=primary?.chapter||(y.chapterLink===ch?'':y.chapterLink);
      y.reviewStatus=keep.length?'Đã giữ các bài liên kết còn hiệu lực sau khi xóa chương':'Cần rà soát: chương/bài liên kết đã bị xóa';
    });
    db.yccdTopics.forEach(t=>{if(Number(t.grade)!==g||t.subject!==subject().name)return;if(t.chapterLinksManual){t.chapterLinks=(t.chapterLinks||[]).filter(x=>x!==ch);return;}t.chapterLinks=derivedTopicChapters(t);});
    db.matrices.forEach(m=>(m.rows||[]).forEach(r=>{const y=db.yccds.find(x=>x.id===r.yccdId);if(y){r.chapter=chapterForYccd(y);r.strand=y.strand;r.lessonIds=lessonsForYccd(y).map(l=>l.id);r.lessonId=y.lessonLink||'';}}));
    saveDB();renderCurriculumEnhanced();renderYccdEnhanced();renderMxConfigTree();drawMatrixEnhanced();renderSpecEnhanced();
  }
  function deleteLesson(id){
    const l=db.lessons.find(x=>x.id===id);if(!l)return;
    const orphaned=db.yccds.filter(y=>Number(y.grade)===Number(l.grade)&&(!y.subject||y.subject===subject().name)&&[...(y.lessonLinks||[]),y.lessonLink].filter(Boolean).includes(id)&&![...(y.lessonLinks||[]),y.lessonLink].filter(Boolean).some(other=>other!==id&&db.lessons.some(x=>x.id===other)));
    if(orphaned.length)return toast(`Không thể xóa bài học vì ${orphaned.length} đơn vị YCCĐ sẽ mất liên kết. Hãy gán bài thay thế trước.`);
    if(!confirm('Xóa bài học này? Các YCCĐ liên kết với bài vẫn còn sẽ được giữ nguyên.'))return;
    db.lessons=db.lessons.filter(x=>x.id!==id);
    db.yccds.forEach(y=>{
      const oldIds=[...(y.lessonLinks||[]),y.lessonLink].filter(Boolean);if(!oldIds.includes(id))return;
      const keep=[...new Set(oldIds.filter(x=>x!==id&&db.lessons.some(k=>k.id===x)))];y.lessonLinks=keep;if(!keep.includes(y.lessonLink))y.lessonLink=keep[0]||'';
      const primary=db.lessons.find(x=>x.id===y.lessonLink);if(primary)y.chapterLink=primary.chapter;
      y.reviewStatus=keep.length?'Đã giữ các bài liên kết còn hiệu lực sau khi xóa bài học':'Cần rà soát: bài học liên kết đã bị xóa';
    });
    db.yccdTopics.forEach(t=>{if(!t.chapterLinksManual)t.chapterLinks=derivedTopicChapters(t);});
    db.matrices.forEach(m=>(m.rows||[]).forEach(r=>{const y=db.yccds.find(x=>x.id===r.yccdId);if(y){r.chapter=chapterForYccd(y);r.strand=y.strand;r.lessonIds=lessonsForYccd(y).map(x=>x.id);r.lessonId=y.lessonLink||'';}}));
    saveDB();renderCurriculumEnhanced();renderYccdEnhanced();renderMxConfigTree();drawMatrixEnhanced();renderSpecEnhanced();
  }


  // YCCĐ: hierarchy and every learning-outcome bullet are first-class visible tree nodes.
  function ensureYccdHierarchy(){
    db.yccdStrands ||= []; db.yccdTopics ||= [];
    db.yccds.forEach(y=>{
      const grade=Number(y.grade||6),sub=y.subject||subject().name,strand=canonicalStrand(y.strand||''),topic=y.topic||'Chưa phân chủ đề'; y.strand=strand||'';
      if(strand&&!db.yccdStrands.some(x=>x.grade===grade&&x.subject===sub&&x.name===strand))db.yccdStrands.push({id:uid(),grade,subject:sub,name:strand});
      const topicRecord=db.yccdTopics.find(x=>x.grade===grade&&x.subject===sub&&(x.strand||'')===strand&&x.name===topic);if(!topicRecord)db.yccdTopics.push({id:uid(),grade,subject:sub,strand,name:topic,chapterLinks:y.chapterLink?[y.chapterLink]:[]});
    });
    // Keep teacher-managed topic-to-chapter links; otherwise derive links from the unit/lesson associations.
    db.yccdTopics.forEach(t=>{if(t.chapterLinksManual){t.chapterLinks=[...new Set((t.chapterLinks||[]).map(String).filter(ch=>topicChapterCatalog(t.grade,t.subject).includes(ch)))];return;}const units=db.yccds.filter(y=>Number(y.grade)===Number(t.grade)&&(y.subject||subject().name)===t.subject&&y.strand===t.strand&&y.topic===t.name);if(units.length){t.chapterLinks=derivedTopicChapters(t);}});
  }
  function canonicalStrand(text){
    const x=String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
    if(x.includes('so va dai so'))return 'Số và Đại số';
    if(x.includes('hinh hoc')||x.includes('do luong'))return 'Hình học và Đo lường';
    if(x.includes('xac suat')||x.includes('thong ke'))return 'Xác suất và Thống kê';
    return String(text||'').trim();
  }
  function strandRank(text){const x=canonicalStrand(text);if(x==='Số và Đại số')return 0;if(x==='Hình học và Đo lường')return 1;if(x==='Xác suất và Thống kê')return 2;return 3;}
  function lessonsForYccd(y){
    const ids=[...(Array.isArray(y?.lessonLinks)?y.lessonLinks:[]),y?.lessonLink].filter(Boolean);
    const seen=new Set();return ids.map(id=>db.lessons.find(l=>l.id===id)).filter(l=>l&&Number(l.grade)===Number(y.grade)&&(!l.subject||!y.subject||l.subject===y.subject)&&!seen.has(l.id)&&seen.add(l.id));
  }
  function topicChapterCatalog(grade,sub){
    const names=[...(db.programChapters||[]),...(db.lessons||[])]
      .filter(x=>Number(x.grade)===Number(grade)&&(!x.subject||x.subject===sub))
      .map(x=>String(x.chapter||'').trim()).filter(Boolean);
    return [...new Set(names)].sort((a,b)=>romanOrder(a)-romanOrder(b)||a.localeCompare(b,'vi',{numeric:true}));
  }
  function derivedTopicChapters(topic){
    const units=db.yccds.filter(y=>Number(y.grade)===Number(topic.grade)&&(y.subject||subject().name)===topic.subject&&y.strand===topic.strand&&y.topic===topic.name);
    return [...new Set(units.flatMap(y=>lessonsForYccd(y).map(l=>l.chapter)).filter(Boolean))];
  }
  function ensureYccdLinks(){
    db.lessons ||= []; db.yccds ||= []; db.yccdStrands ||= []; db.yccdTopics ||= [];
    // These five records were audited against the grade/volume/chapter/lesson catalogue.
    // For these known records, replace stale/wrong links with the exact canonical lessons.
    const curated=[
      {grade:6,unit:'Hình có trục đối xứng',ids:['g6v1b21']},
      {grade:6,unit:'Hình có tâm đối xứng',ids:['g6v1b22']},
      {grade:7,unit:'Giải bài toán có nội dung hình học và vận dụng giải quyết vấn đề thực tiễn liên quan đến hình học',ids:['g7v2b31','g7v2b32','g7v2b33','g7v2b34','g7v2b35']},
      {grade:8,unit:'Hình đồng dạng',ids:['g8v2b37']},
      {grade:9,unit:'Tứ giác nội tiếp',ids:['g9v2b28']}
    ];
    const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
    for(const y of db.yccds){
      y.grade=Number(y.grade||6);
      const canonical=canonicalStrand(y.strand||''); if(canonical)y.strand=canonical;
      if(String(y.mappingStatus||'').startsWith('cross-cutting')){
        const scoped=(y.lessonLinks||[]).map(id=>db.lessons.find(l=>l.id===id)).filter(l=>l&&Number(l.grade)===y.grade&&(!l.subject||!y.subject||l.subject===y.subject));
        y.lessonLinks=scoped.map(l=>l.id);y.lessonLink='';y.chapterLink='';
        y.reviewStatus=y.reviewStatus||'YCCĐ xuyên suốt; cần giáo viên chọn bài minh chứng cụ thể.';
        continue;
      }
      const fix=curated.find(x=>x.grade===y.grade&&x.unit===y.unit);
      if(fix){
        const target=fix.ids.map(id=>db.lessons.find(l=>l.id===id)).filter(l=>l&&Number(l.grade)===y.grade&&(!l.subject||!y.subject||l.subject===y.subject));
        if(target.length){
          y.lessonLinks=target.map(l=>l.id);
          y.lessonLink=target[0].id;
          y.chapterLink=target[0].chapter;
          y.reviewStatus='Đã chuẩn hóa liên kết theo mục lục chương trình';
        }else{
          y.lessonLinks=[]; y.lessonLink=''; y.reviewStatus='Cần rà soát: không tìm thấy bài học chuẩn trong danh mục chương trình';
        }
      }else{
        // Preserve all existing valid lesson IDs. The primary chapter is derived from the primary lesson.
        let valid=lessonsForYccd(y);
        y.lessonLinks=valid.map(l=>l.id);
        if(!y.lessonLink||!y.lessonLinks.includes(y.lessonLink))y.lessonLink=valid[0]?.id||'';
        const primary=db.lessons.find(l=>l.id===y.lessonLink);
        if(primary)y.chapterLink=primary.chapter;
        if(!valid.length){
          const key=norm(y.unit);
          const matches=db.lessons.filter(l=>Number(l.grade)===y.grade&&key&&norm(l.lesson).includes(key));
          if(matches.length===1){y.lessonLink=matches[0].id;y.lessonLinks=[matches[0].id];y.chapterLink=matches[0].chapter;y.reviewStatus='Đã khôi phục liên kết bài học duy nhất phù hợp';}
          else y.reviewStatus='Cần rà soát: chưa xác định được bài học liên kết duy nhất';
        }
      }
    }
    // Migrate custom metadata to canonical strand names and remove duplicate metadata records only.
    db.yccdStrands.forEach(x=>{x.name=canonicalStrand(x.name);});
    db.yccdTopics.forEach(x=>{x.strand=canonicalStrand(x.strand);});
    const strandMap=new Map();db.yccdStrands.forEach(x=>{const k=[x.grade,x.subject,x.name].join('|');if(!strandMap.has(k))strandMap.set(k,x);});db.yccdStrands=[...strandMap.values()];
    const topicMap=new Map();db.yccdTopics.forEach(x=>{const k=[x.grade,x.subject,x.strand,x.name].join('|');if(!topicMap.has(k))topicMap.set(k,x);else{const target=topicMap.get(k);if(x.chapterLinksManual){target.chapterLinks=[...(x.chapterLinks||[])];target.chapterLinksManual=true;}else if(!target.chapterLinksManual)target.chapterLinks=[...new Set([...(target.chapterLinks||[]),...(x.chapterLinks||[])])];}});db.yccdTopics=[...topicMap.values()];
    db.yccdTopics.forEach(topic=>{if(topic.chapterLinksManual){topic.chapterLinks=[...new Set((topic.chapterLinks||[]).map(String).filter(ch=>topicChapterCatalog(topic.grade,topic.subject).includes(ch)))];return;}const units=db.yccds.filter(y=>Number(y.grade)===Number(topic.grade)&&(y.subject||subject().name)===topic.subject&&y.strand===topic.strand&&y.topic===topic.name);if(units.length)topic.chapterLinks=derivedTopicChapters(topic);});
  }
  function romanOrder(text){const m=String(text||'').match(/\b(chuong\s*)?([ivxlcdm]+)\b/i);if(!m)return 999;const v={i:1,v:5,x:10,l:50,c:100,d:500,m:1000};let n=0,p=0;for(const ch of m[2].toLowerCase().split('').reverse()){const z=v[ch]||0;n+=z<p?-z:z;p=Math.max(p,z);}return n||999;}
  function yccdOrder(a,b){let n=strandRank(a.strand)-strandRank(b.strand);if(n)return n;n=romanOrder(a.chapterLink||a.chapter)-romanOrder(b.chapterLink||b.chapter);if(n)return n;n=String(a.topic||'').localeCompare(String(b.topic||''),'vi',{numeric:true});if(n)return n;return String(a.unit||'').localeCompare(String(b.unit||''),'vi',{numeric:true});}
  function romanLabel(n){const vals=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let out='';for(const [v,k] of vals)while(n>=v){out+=k;n-=v;}return out;}
  function renderYccdEnhanced(){
    ensureYccdHierarchy();
    const g=Number(val('yGrade')||6),q=(val('ySearch')||'').toLocaleLowerCase('vi'),sub=subject().name;
    const all=db.yccds.filter(y=>Number(y.grade)===g&&(!y.subject||y.subject===sub)).sort(yccdOrder);
    const rows=all.filter(y=>!q||[y.strand,y.topic,y.unit,...(y.requirements||[])].join(' ').toLocaleLowerCase('vi').includes(q));
    const strands=[...new Set([...db.yccdStrands.filter(x=>x.grade===g&&x.subject===sub).map(x=>x.name),...all.map(y=>y.strand||'Chưa phân mạch')])].sort((a,b)=>strandRank(a)-strandRank(b)||a.localeCompare(b,'vi'));
    $('yccdTree').innerHTML=strands.map((strand,strandIndex)=>{
      const strandMark=String.fromCharCode(65+strandRank(strand));
      const strandRows=rows.filter(y=>(y.strand||'Chưa phân mạch')===strand);
      const topicNames=[...new Set([...db.yccdTopics.filter(x=>x.grade===g&&x.subject===sub&&x.strand===strand).map(x=>x.name),...all.filter(y=>(y.strand||'Chưa phân mạch')===strand).map(y=>y.topic||'Chưa phân chủ đề')])].sort((a,b)=>{const ar=all.filter(y=>(y.strand||'Chưa phân mạch')===strand&&y.topic===a).map(y=>romanOrder(y.chapterLink||y.chapter)).sort((x,y)=>x-y)[0]??999;const br=all.filter(y=>(y.strand||'Chưa phân mạch')===strand&&y.topic===b).map(y=>romanOrder(y.chapterLink||y.chapter)).sort((x,y)=>x-y)[0]??999;return ar-br||a.localeCompare(b,'vi',{numeric:true});});
      const unitHtml=topicNames.map((topic,topicIndex)=>{
        const topicMark=String(topicIndex+1);
        const tr=strandRows.filter(y=>(y.topic||'Chưa phân chủ đề')===topic);
        const topicMeta=db.yccdTopics.find(x=>x.grade===g&&x.subject===sub&&x.strand===strand&&x.name===topic);const topicChapters=topicMeta?.chapterLinks||[];
        return `<details open><summary><b>${topicMark}. ${esc(topic)}</b><span class="badge">${tr.length} đơn vị</span><span class="small muted">Chương: ${esc([...new Set([...topicChapters,...tr.flatMap(y=>[...lessonsForYccd(y).map(l=>l.chapter),y.chapterLink]).filter(Boolean)])].join(' · ')||'Chưa liên kết')}</span><span class="tree-actions"><button onclick="event.preventDefault();MEP32_editTopic('${esc(strand)}','${esc(topic)}')">Sửa</button><button onclick="event.preventDefault();MEP32_addUnit('${esc(strand)}','${esc(topic)}')">+ Đơn vị</button><button class="danger" onclick="event.preventDefault();MEP32_deleteTopic('${esc(strand)}','${esc(topic)}')">Xóa</button></span></summary>${tr.map((y,unitIndex)=>`<details class="tree-unit"><summary><b>${unitIndex+1}. ${esc(y.unit)}</b><span class="tree-actions"><button onclick="event.preventDefault();MEP32_addBullet('${y.id}')">+ YCCĐ</button><button onclick="event.preventDefault();MEP32_editUnit('${y.id}')">Sửa</button><button class="danger" onclick="event.preventDefault();MEP32_deleteUnit('${y.id}')">Xóa</button></span></summary><div class="yccd-bullets"><b class="small">YCCĐ:</b>${(y.requirements||[]).map((r,i)=>`<div class="treeitem"><span class="grow" title="Nhấp để xem công thức và nội dung YCCĐ" onclick="event.preventDefault();MEP33_viewYccd('${y.id}',${i})">${i+1}. – ${esc(r)}</span><span class="tree-actions"><button onclick="MEP32_editBullet('${y.id}',${i})">Sửa</button><button class="danger" onclick="MEP32_deleteBullet('${y.id}',${i})">Xóa</button></span></div>`).join('')}<div class="small muted">Mạch kiến thức: ${esc(y.strand||strand)} · Chủ đề: ${esc(y.topic||topic)}<br>Chương liên kết: ${esc(y.chapterLink||'Chưa liên kết')} · Bài liên kết: ${esc(lessonsForYccd(y).map(l=>l.lesson).join(' · ')||'Chưa liên kết')}</div></div></details>`).join('')||'<div class="muted small" style="padding:8px 16px">Chủ đề này chưa có nội dung.</div>'}</details>`;
      }).join('');
      return `<details open class="tree-chapter"><summary><b>${strandMark}. Mạch kiến thức: ${esc(strand)}</b><span class="badge">${strandRows.length} đơn vị</span><span class="tree-actions"><button onclick="event.preventDefault();MEP32_editStrand('${esc(strand)}')">Sửa</button><button onclick="event.preventDefault();MEP32_addTopic('${esc(strand)}')">+ Chủ đề</button><button class="danger" onclick="event.preventDefault();MEP32_deleteStrand('${esc(strand)}')">Xóa</button></span></summary>${unitHtml||'<div class="muted small">Chưa có chủ đề.</div>'}</details>`;
    }).join('')||'<p class="muted">Không có mạch kiến thức cho khối này.</p>';mathRender($('yccdTree'));
  }
  function unitEditor(id, init={}){
    const y=id?db.yccds.find(x=>x.id===id):null;const source=y||init;fillYLinks();
    const grade=Number(val('yGrade')||source.grade||6);const chapters=[...new Set(db.lessons.filter(l=>Number(l.grade)===grade&&(!l.subject||l.subject===subject().name)).map(l=>l.chapter))].sort((a,b)=>romanOrder(a)-romanOrder(b));
    const topicMeta=db.yccdTopics.find(t=>Number(t.grade)===grade&&t.subject===subject().name&&t.strand===(source.strand||'')&&t.name===(source.topic||''));
    const selectedChapter=source.chapterLink||lessonsForYccd(source)[0]?.chapter||topicMeta?.chapterLinks?.[0]||chapters[0]||'';
    const chapterOptions=chapters.map(ch=>`<option value="${esc(ch)}" ${ch===selectedChapter?'selected':''}>${esc(ch)}</option>`).join('');
    const selectedLessonIds=new Set([...(source.lessonLinks||[]),source.lessonLink].filter(Boolean));
    const makeLessonOptions=()=>chapters.map(ch=>`<optgroup label="${esc(ch)}">${db.lessons.filter(l=>Number(l.grade)===grade&&l.chapter===ch&&(!l.subject||l.subject===subject().name)).sort((a,b)=>romanOrder(a.lesson)-romanOrder(b.lesson)||a.lesson.localeCompare(b.lesson,'vi',{numeric:true})).map(l=>`<option value="${esc(l.id)}" ${selectedLessonIds.has(l.id)?'selected':''}>${esc(l.lesson)}</option>`).join('')}</optgroup>`).join('');
    const bulletHtml=(source.requirements||[]).map(x=>`<p>– ${esc(x)}</p>`).join('')||'<p>– Nhập ý YCCĐ</p>';
    openModal(y?'Chỉnh sửa đơn vị kiến thức và YCCĐ':'Thêm đơn vị kiến thức',`<div class="grid g2"><div><label>Mạch kiến thức</label><input id="mep32Strand" value="${esc(source.strand||'')}" list="mep32StrandList"><datalist id="mep32StrandList"><option value="Số và Đại số"><option value="Hình học và Đo lường"><option value="Xác suất và Thống kê"></datalist></div><div><label>Chủ đề</label><input id="mep32Topic" value="${esc(source.topic||'')}"></div><div><label>Đơn vị kiến thức</label><input id="mep32Unit" value="${esc(source.unit||'')}"></div><div><label>Chương liên kết</label><select id="mep32YChapter">${chapterOptions}</select></div><div style="grid-column:1/-1"><label>Bài học liên kết (có thể chọn nhiều bài)</label><select id="mep32YLessons" multiple size="6" style="width:100%">${makeLessonOptions()}</select><small class="muted">Chọn một hoặc nhiều bài; có thể chọn bài thuộc nhiều chương bằng Ctrl (Windows). Mỗi đơn vị kiến thức bắt buộc phải có ít nhất một bài học liên kết.</small></div><div><label>Nguồn / trang</label><input id="mep32YSource" value="${esc(source.source||'')}"></div></div><label>Các ý YCCĐ – mỗi đoạn là một gạch đầu dòng riêng</label>${editorToolbar('mep32YccdEditor')}<div id="mep32YccdEditor" class="rich-editor" contenteditable="true">${source.requirementsHtml||bulletHtml}</div><div class="toolbar"><button class="primary" onclick="MEP32_saveUnit('${id||''}')">Lưu đơn vị và YCCĐ</button><button onclick="closeModal()">Hủy</button></div>`);
    $('mep32YLessons').addEventListener('change',()=>{const first=$('mep32YLessons').selectedOptions[0];const lesson=first&&db.lessons.find(l=>l.id===first.value);if(lesson)$('mep32YChapter').value=lesson.chapter;});
    window.MEP32_activeEditable='mep32YccdEditor';$('mep32YccdEditor').focus();
  }
  function saveUnit(id){
    const unit=$('mep32Unit').value.trim(),editorHtml=$('mep32YccdEditor')?.innerHTML||'',requirements=getBulletLines(editorHtml),grade=Number(val('yGrade')||6),chapter=$('mep32YChapter').value;
    if(!unit||!requirements.length)return toast('Cần có tên đơn vị và ít nhất một ý YCCĐ.');
    const lessonLinks=[...$('mep32YLessons').selectedOptions].map(o=>o.value).filter(Boolean);
    const linked=lessonLinks.map(lid=>db.lessons.find(l=>l.id===lid));
    if(!lessonLinks.length)return toast('Nội dung phải liên kết ít nhất một bài học. Vui lòng chọn bài trước khi lưu.');
    if(linked.some(l=>!l||Number(l.grade)!==grade||(!l.subject?false:l.subject!==subject().name)))return toast('Có bài học liên kết không thuộc đúng môn/khối. Vui lòng chọn lại.');
    const old=id?db.yccds.find(x=>x.id===id):null;
    const obj={...(old||{}),id:id||uid(),subject:subject().name,grade,strand:canonicalStrand($('mep32Strand').value.trim()),topic:$('mep32Topic').value.trim(),unit,requirements,source:$('mep32YSource').value.trim(),chapterLink:linked[0]?.chapter||chapter,lessonLink:lessonLinks[0]||'',lessonLinks,reviewStatus:'Đã liên kết bài học' };
    if(old){
      const oldReq=[...(old.requirements||[])],oldToNew=new Map(),reserved=new Set();
      oldReq.forEach((txt,oi)=>{let ni=requirements.findIndex((v,j)=>!reserved.has(j)&&v===txt);if(ni>=0){oldToNew.set(oi,ni);reserved.add(ni);}});
      oldReq.forEach((txt,oi)=>{if(oldToNew.has(oi))return;if(oi<requirements.length&&!reserved.has(oi)){oldToNew.set(oi,oi);reserved.add(oi);}});
      db.matrices.forEach(m=>{const kept=[];(m.rows||[]).forEach(r=>{if(r.yccdId!==id){kept.push(r);return;}const oi=Number.isInteger(Number(r.requirementIndex))?Number(r.requirementIndex):oldReq.findIndex(x=>x===r.yccd);const ni=oldToNew.get(oi);if(ni==null||requirements[ni]==null)return;r.yccd=requirements[ni];r.requirementIndex=ni;r.unit=unit;r.baseUnit=unit;r.topic=obj.topic;r.chapter=chapterForYccd(obj);r.lessonId=obj.lessonLink||'';r.lessonIds=[...lessonLinks];kept.push(r);});m.rows=kept;m.selectedYccdItems=(m.selectedYccdItems||[]).filter(k=>!k.startsWith(id+'::')).concat([...oldToNew.values()].map(ni=>`${id}::${ni}`));});
      Object.assign(old,obj);old.requirementsHtml=editorHtml;
    }else db.yccds.push({...obj,requirementsHtml:editorHtml});
    let topicRecord=db.yccdTopics.find(t=>t.grade===grade&&t.subject===subject().name&&t.strand===obj.strand&&t.name===obj.topic);
    if(!topicRecord){topicRecord={id:uid(),grade,subject:subject().name,strand:obj.strand,name:obj.topic,chapterLinks:[]};db.yccdTopics.push(topicRecord);}
    const topicUnits=db.yccds.filter(y=>Number(y.grade)===grade&&(y.subject||subject().name)===subject().name&&y.strand===obj.strand&&y.topic===obj.topic);
    if(!topicRecord.chapterLinksManual)topicRecord.chapterLinks=[...new Set(topicUnits.flatMap(y=>lessonsForYccd(y).map(l=>l.chapter)).filter(Boolean))];
    saveDB();renderYccdEnhanced();renderMxTreeEnhanced();renderMatrices();closeModal();
  }

  function saveBullet(id,i,value){const y=db.yccds.find(x=>x.id===id);if(!y)return;if(!value.trim())return toast('Ý YCCĐ không được để trống.');const old=y.requirements[i];y.requirements[i]=value.trim();db.matrices.forEach(m=>(m.rows||[]).forEach(r=>{if(r.yccdId===id&&Number(r.requirementIndex)===Number(i)){r.yccd=value.trim();}}));saveDB();renderYccdEnhanced();renderMxConfigTree();renderMatrices();closeModal();}
  function editBullet(id,i){const y=db.yccds.find(x=>x.id===id);if(!y)return;openRichEditor('Sửa gạch đầu dòng YCCĐ',`<p>${esc(y.requirements[i])}</p>`,html=>saveBullet(id,i,plainFromHtml(html)));}
  function addBullet(id){const y=db.yccds.find(x=>x.id===id);if(!y)return;openRichEditor('Thêm gạch đầu dòng YCCĐ','<p>Nhập ý YCCĐ mới</p>',html=>{const v=plainFromHtml(html);if(!v)return;y.requirements.push(v);saveDB();renderYccdEnhanced();renderMxConfigTree();closeModal();});}
  function addStrand(){openRichEditor('Thêm mạch kiến thức','<p>Số và Đại số</p>',html=>saveStrand(plainFromHtml(html)));}
  function saveStrand(input){const name=String(input||'').trim();if(!name)return toast('Nhập tên mạch.');ensureYccdHierarchy();const g=Number(val('yGrade')||6),sub=subject().name;if(db.yccdStrands.some(x=>x.grade===g&&x.subject===sub&&x.name.toLocaleLowerCase('vi')===name.toLocaleLowerCase('vi')))return toast('Mạch kiến thức đã tồn tại.');db.yccdStrands.push({id:uid(),grade:g,subject:sub,name});saveDB();renderYccdEnhanced();closeModal();}
  function addTopic(strand){openRichEditor('Thêm chủ đề',`<p>${esc(strand)}</p><p>Tên chủ đề mới</p>`,html=>saveTopic(strand,plainFromHtml(html).split(/\r?\n/).filter(Boolean).at(-1)||''));}
  function saveTopic(strand,input){const name=String(input||'').trim();if(!name)return toast('Nhập tên chủ đề.');ensureYccdHierarchy();const g=Number(val('yGrade')||6),sub=subject().name;if(db.yccdTopics.some(x=>x.grade===g&&x.subject===sub&&x.strand===strand&&x.name.toLocaleLowerCase('vi')===name.toLocaleLowerCase('vi')))return toast('Chủ đề đã tồn tại trong mạch này.');db.yccdTopics.push({id:uid(),grade:g,subject:sub,strand,name});saveDB();renderYccdEnhanced();closeModal();}
  function editStrand(old){openRichEditor('Sửa mạch kiến thức',`<p>${esc(old)}</p>`,html=>renameStrand(old,plainFromHtml(html)));}
  function renameStrand(old,input){const v=String(input||'').trim();if(!v)return toast('Nhập tên mạch.');ensureYccdHierarchy();db.yccdStrands.filter(x=>x.grade===Number(val('yGrade'))&&x.subject===subject().name&&x.name===old).forEach(x=>x.name=v);db.yccdTopics.filter(x=>x.grade===Number(val('yGrade'))&&x.subject===subject().name&&x.strand===old).forEach(x=>x.strand=v);db.yccds.filter(y=>Number(y.grade)===Number(val('yGrade'))&&y.strand===old&&(!y.subject||y.subject===subject().name)).forEach(y=>y.strand=v);saveDB();renderYccdEnhanced();renderMxConfigTree();closeModal();}
  function editTopic(strand,old){
    const g=Number(val('yGrade')||6),sub=subject().name,ys=db.yccds.filter(y=>Number(y.grade)===g&&y.strand===strand&&y.topic===old&&(!y.subject||y.subject===sub));
    const topicRec=db.yccdTopics.find(x=>x.grade===g&&x.subject===sub&&x.strand===strand&&x.name===old);
    const chapters=topicChapterCatalog(g,sub),derived=[...new Set(ys.flatMap(y=>lessonsForYccd(y).map(l=>l.chapter)).filter(Boolean))];
    const current=topicRec?.chapterLinksManual?(topicRec.chapterLinks||[]):(topicRec?.chapterLinks?.length?topicRec.chapterLinks:derived);
    const options=chapters.map(ch=>`<option value="${esc(ch)}" ${current.includes(ch)?'selected':''}>${esc(ch)}</option>`).join('');
    const rows=ys.map(y=>{const ls=lessonsForYccd(y),chs=[...new Set(ls.map(l=>l.chapter).filter(Boolean))];return `<tr><td>${esc(y.unit)}</td><td>${esc(chs.join(' · ')||y.chapterLink||'Chưa liên kết chương')}</td><td>${esc(ls.map(l=>l.lesson).join(' · ')||'Chưa liên kết bài')}</td></tr>`;}).join('');
    openModal('Sửa chủ đề và liên kết chương',`<label>Tên chủ đề</label><input id="mep32EditTopicName" value="${esc(old)}"><label style="margin-top:12px">Các chương liên kết với chủ đề (có thể chọn nhiều)</label><select id="mep32EditTopicChapters" multiple size="${Math.min(8,Math.max(3,chapters.length))}" style="width:100%">${options}</select><p class="small muted">Chọn một hoặc nhiều chương để liên kết trực tiếp với chủ đề. Giữ Ctrl khi bấm để chọn/bỏ chọn nhiều chương. Danh sách bài học của từng đơn vị bên dưới vẫn giữ các liên kết riêng của đơn vị đó.</p><div class="tablewrap"><table><thead><tr><th>Đơn vị kiến thức</th><th>Chương liên kết qua bài học</th><th>Bài học liên kết</th></tr></thead><tbody>${rows||'<tr><td colspan="3">Chủ đề chưa có đơn vị kiến thức.</td></tr>'}</tbody></table></div><div class="toolbar"><button class="primary" onclick="MEP32_saveTopicEdit('${esc(strand)}','${esc(old)}')">Lưu chủ đề và liên kết chương</button><button onclick="closeModal()">Hủy</button></div>`);
  }
  function saveTopicEdit(strand,old){const name=$('mep32EditTopicName').value.trim();if(!name)return toast('Tên chủ đề không được để trống.');const chapterLinks=[...$('mep32EditTopicChapters').selectedOptions].map(o=>o.value);renameTopic(strand,old,name,{chapterLinks});}
  function renameTopic(strand,old,input,meta={}){const v=String(input||'').trim();if(!v)return toast('Nhập tên chủ đề.');ensureYccdHierarchy();const grade=Number(val('yGrade')),sub=subject().name;const topicRecBefore=db.yccdTopics.find(x=>Number(x.grade)===grade&&x.subject===sub&&x.strand===strand&&x.name===old);const ids=new Set(db.yccds.filter(y=>Number(y.grade)===grade&&y.strand===strand&&y.topic===old&&(!y.subject||y.subject===sub)).map(y=>y.id));db.yccdTopics.filter(x=>x.grade===grade&&x.subject===sub&&x.strand===strand&&x.name===old).forEach(x=>x.name=v);db.yccds.filter(y=>ids.has(y.id)).forEach(y=>y.topic=v);const topicRec=topicRecBefore||db.yccdTopics.find(x=>Number(x.grade)===grade&&x.subject===sub&&x.strand===strand&&x.name===v);if(topicRec){topicRec.name=v;if(Array.isArray(meta.chapterLinks)){topicRec.chapterLinks=[...new Set(meta.chapterLinks.filter(ch=>topicChapterCatalog(grade,sub).includes(ch)))];topicRec.chapterLinksManual=true;}else if(!topicRec.chapterLinksManual)topicRec.chapterLinks=derivedTopicChapters(topicRec);}db.matrices.forEach(m=>(m.rows||[]).forEach(r=>{if(ids.has(r.yccdId))r.topic=v;}));saveDB();renderYccdEnhanced();renderMxConfigTree();drawMatrixEnhanced();renderSpecEnhanced();closeModal();}
  function deleteStrand(strand){if(!confirm(`Xóa mạch “${strand}” cùng toàn bộ chủ đề, đơn vị và YCCĐ?`))return;const g=Number(val('yGrade')),sub=subject().name,ids=db.yccds.filter(y=>Number(y.grade)===g&&y.strand===strand&&(!y.subject||y.subject===sub)).map(y=>y.id);db.yccds=db.yccds.filter(y=>!ids.includes(y.id));db.yccdTopics=(db.yccdTopics||[]).filter(x=>!(x.grade===g&&x.subject===sub&&x.strand===strand));db.yccdStrands=(db.yccdStrands||[]).filter(x=>!(x.grade===g&&x.subject===sub&&x.name===strand));db.matrices.forEach(m=>{m.rows=(m.rows||[]).filter(r=>!ids.includes(r.yccdId));m.selectedYccd=(m.selectedYccd||[]).filter(id=>!ids.includes(id));m.selectedYccdItems=(m.selectedYccdItems||[]).filter(k=>!ids.includes(k.split('::')[0]));});saveDB();renderYccdEnhanced();renderMxConfigTree();}
  function deleteTopic(strand,topic){if(!confirm(`Xóa chủ đề “${topic}” và toàn bộ đơn vị/YCCĐ bên trong?`))return;const g=Number(val('yGrade')),sub=subject().name,ids=db.yccds.filter(y=>Number(y.grade)===g&&y.strand===strand&&y.topic===topic&&(!y.subject||y.subject===sub)).map(y=>y.id);db.yccds=db.yccds.filter(y=>!ids.includes(y.id));db.yccdTopics=(db.yccdTopics||[]).filter(x=>!(x.grade===g&&x.subject===sub&&x.strand===strand&&x.name===topic));db.matrices.forEach(m=>{m.rows=(m.rows||[]).filter(r=>!ids.includes(r.yccdId));m.selectedYccd=(m.selectedYccd||[]).filter(id=>!ids.includes(id));m.selectedYccdItems=(m.selectedYccdItems||[]).filter(k=>!ids.includes(k.split('::')[0]));});saveDB();renderYccdEnhanced();renderMxConfigTree();}
  function editUnit(id){unitEditor(id);}
  function addUnit(strand,topic){unitEditor(null,{strand,topic,unit:'',requirements:[]});}
  function deleteUnit(id){const y=db.yccds.find(x=>x.id===id);if(!y||!confirm(`Xóa đơn vị kiến thức “${y.unit}” và các YCCĐ thuộc đơn vị này?`))return;db.yccds=db.yccds.filter(x=>x.id!==id);db.matrices.forEach(m=>{m.rows=(m.rows||[]).filter(r=>r.yccdId!==id);m.selectedYccd=(m.selectedYccd||[]).filter(x=>x!==id);m.selectedYccdItems=(m.selectedYccdItems||[]).filter(x=>!x.startsWith(id+'::'));});saveDB();renderYccdEnhanced();renderMxTreeEnhanced();drawMatrixEnhanced();renderSpecEnhanced();}

  // Learning level classification – ordered by the highest cognitive demand first.
  function inferLevel(text){
    const s=String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^\s*(biet|hieu|van dung)\s*:\s*/,'').replace(/^\s*[–—•-]\s*/,'');
    if(/giai quyet|thuc hien|van dung|giai duoc|tinh duoc|chung to|chung minh|ap dung|lap duoc|uoc luong|mo hinh hoa|tim duoc/.test(s))return 'Vận dụng';
    if(/so sanh|giai thich|thiet lap|xac dinh|li giai|ly giai|ve duoc|phat hien|lua chon|hieu duoc|phan tich|biet vi sao|nhan xet|dien dat/.test(s))return 'Hiểu';
    return 'Biết';
  }
  function rowKey(y,i){return `${y.id}::${i}`;}
  function renderMxTreeEnhanced(){
    const g=Number(val('mxGrade')||6),rows=db.yccds.filter(y=>Number(y.grade)===g&&(!y.subject||y.subject===subject().name)).sort(yccdOrder);
    const m=currentMatrixId?db.matrices.find(x=>x.id===currentMatrixId):null;const saved=new Set(m?.selectedYccdItems||[]);
    if(m&&!m.selectedYccdItems&&m.selectedYccd?.length)m.selectedYccd.forEach(id=>{const y=db.yccds.find(x=>x.id===id);(y?.requirements||[]).forEach((_,i)=>saved.add(rowKey(y,i)));});
    const topicMode=val('mxTopicDisplay')||m?.topicDisplay||'chapter',contentMode=val('mxUnitDisplay')||m?.unitDisplay||'unit';
    const encode=s=>encodeURIComponent(String(s||'')),pKey=(kind,key)=>`${kind}|${encode(key)}`;
    const parent=(key,label,badge='')=>`<label class="checkrow mx-tree-parent-check" onclick="event.stopPropagation()"><input type="checkbox" data-mx-parent="${esc(key)}" onclick="event.stopPropagation()" onchange="MEP33_toggleMxParent(this)"><b>${label}</b></label>${badge?`<span class="badge">${badge}</span>`:''}`;
    const linkedNames=y=>lessonsForYccd(y).map(l=>l.lesson);
    const contentName=y=>{const lessons=linkedNames(y);if(contentMode==='lesson')return lessons.join(' · ')||y.unit;if(contentMode==='both')return lessons.length?`${y.unit} · ${lessons.join(' · ')}`:y.unit;return y.unit;};
    const renderUnit=(list,parents,unitNo)=>list.map((y,ui)=>{
      const up=pKey('unit',y.id),reqs=y.requirements||[],labels=parents.concat(up);
      const leaves=reqs.map((req,i)=>`<div class="treeitem mx-yccd-leaf"><label class="checkrow grow mx-tree-leaf-check" onclick="event.stopPropagation()"><input type="checkbox" onclick="event.stopPropagation()" class="mxPick" value="${esc(rowKey(y,i))}" data-chapter="${esc(chapterForYccd(y))}" data-topic="${esc(y.topic||'')}" data-yccd="${esc(y.id)}" data-idx="${i}" data-parent-keys="${esc(labels.join('¦'))}" ${saved.has(rowKey(y,i))?'checked':''} onchange="MEP32_syncMxParents()"><span title="Nhấp để xem đầy đủ YCCĐ" onclick="event.preventDefault();event.stopPropagation();MEP33_viewYccd('${y.id}',${i})">YCCĐ ${i+1}: ${esc(req)}</span></label><span class="badge">${inferLevel(req)}</span></div>`).join('');
      return `<details class="tree-unit"><summary>${parent(up,`${unitNo+ui+1}. ${esc(contentName(y))}`,`${reqs.length} ý YCCĐ`)}</summary>${leaves||'<div class="small muted">Chưa có ý YCCĐ.</div>'}</details>`;
    }).join('');
    const topicDisplay=y=>String(y.topic||'Chủ đề chung').trim().replace(/^chủ\s*đề\s+(?:(?:[a-z]|[ivxlcdm]+|\d+)\s*[.):-]?\s*)/i,'').replace(/^chủ\s*đề\s+/i,'').trim()||'Chủ đề chung';
    const topicRank=(ys,topic)=>Math.min(...ys.filter(y=>topicDisplay(y)===topic).map(y=>Number(y.topicNo||999)),999);
    const formalChapters=rows.some(y=>hasFormalChaptersForYccd(y));
    let html='';
    if(formalChapters && (topicMode==='chapter'||topicMode==='both')){
      const chapters=[...new Set(rows.map(chapterForYccd).filter(Boolean))].sort((a,b)=>romanOrder(a)-romanOrder(b)||a.localeCompare(b,'vi',{numeric:true}));
      html=chapters.map(ch=>{const cr=rows.filter(y=>chapterForYccd(y)===ch),ck=pKey('chapter',ch);let inner='';
        if(topicMode==='chapter')inner=renderUnit(cr,[ck],0);
        else {const topics=[...new Set(cr.map(topicDisplay))].sort((a,b)=>topicRank(cr,a)-topicRank(cr,b)||a.localeCompare(b,'vi',{numeric:true}));inner=topics.map((topic,ti)=>{const tr=cr.filter(y=>topicDisplay(y)===topic),tk=`${ch}::${topic}`,tpk=pKey('topic',tk);return `<details open><summary>${parent(tpk,`${Number(tr[0]?.topicNo||ti+1)}. ${esc(topic)}`,`${tr.length} đơn vị`)}</summary>${renderUnit(tr,[ck,tpk],0)}</details>`;}).join('');}
        const count=cr.reduce((n,y)=>n+(y.requirements||[]).length,0);return `<details class="tree-chapter"><summary>${parent(ck,esc(ch),`${count} ý YCCĐ`)}</summary>${inner}</details>`;
      }).join('');
    }else{
      // Subjects without formal chapters (e.g. Literature, English and Civic Education) are organized by topic, never by synthetic chapter labels.
      const strandNames=[...new Set(rows.map(y=>String(y.strand||'')))].sort((a,b)=>strandRank(a)-strandRank(b)||a.localeCompare(b,'vi',{numeric:true}));
      html=strandNames.map(strand=>{
        const sr=rows.filter(y=>String(y.strand||'')===strand),sk=strand?pKey('strand',strand):'';
        const topics=[...new Set(sr.map(topicDisplay))].sort((a,b)=>topicRank(sr,a)-topicRank(sr,b)||a.localeCompare(b,'vi',{numeric:true}));
        const inner=topics.map((topic,ti)=>{const tr=sr.filter(y=>topicDisplay(y)===topic),tk=strand?`${strand}::${topic}`:topic,tpk=pKey('topic',tk),parents=strand?[sk,tpk]:[tpk];return `<details open><summary>${parent(tpk,`${Number(tr[0]?.topicNo||ti+1)}. ${esc(topic)}`,`${tr.length} nội dung`)}</summary>${renderUnit(tr,parents,0)}</details>`;}).join('');
        if(!strand)return inner;const count=sr.reduce((n,y)=>n+(y.requirements||[]).length,0);return `<details class="tree-chapter"><summary>${parent(sk,esc(strand),`${count} ý YCCĐ`)}</summary>${inner}</details>`;
      }).join('');
    }
    $('mxConfigTree').innerHTML=html||'<p class="muted">Chưa có YCCĐ. Hãy tạo hoặc import YCCĐ trước.</p>';syncMxParentChecks();mathRender($('mxConfigTree'));
  }
  function syncMxParentChecks(){
    const leaves=[...document.querySelectorAll('.mxPick')];
    document.querySelectorAll('[data-mx-parent]').forEach(parent=>{const key=parent.dataset.mxParent,kids=leaves.filter(x=>(x.dataset.parentKeys||'').split('¦').includes(key));const n=kids.filter(x=>x.checked).length;parent.checked=kids.length>0&&n===kids.length;parent.indeterminate=n>0&&n<kids.length;});
  }
  function toggleMxParent(input){const key=typeof input==='string'?input:input?.dataset?.mxParent;const checked=typeof input==='string'?false:!!input.checked;if(!key)return;document.querySelectorAll('.mxPick').forEach(x=>{if((x.dataset.parentKeys||'').split('¦').includes(key))x.checked=checked;});syncMxParentChecks();}
  function selectMx(predicate,checked){document.querySelectorAll('.mxPick').forEach(x=>{if(predicate(x))x.checked=checked;});syncMxParentChecks();}
  function selectAllMx(checked){document.querySelectorAll('.mxPick').forEach(x=>x.checked=!!checked);syncMxParentChecks();}
  function toggleChapter(ch,v){const key=pKeyCompat('chapter',ch);document.querySelectorAll('[data-mx-parent]').forEach(p=>{if(p.dataset.mxParent===key){p.checked=v;toggleMxParent(p);}});}
  function toggleTopic(ch,t,v){const key=pKeyCompat('topic',`${ch}::${t}`);document.querySelectorAll('[data-mx-parent]').forEach(p=>{if(p.dataset.mxParent===key){p.checked=v;toggleMxParent(p);}});}
  function toggleUnit(id,v){const key=pKeyCompat('unit',id);document.querySelectorAll('[data-mx-parent]').forEach(p=>{if(p.dataset.mxParent===key){p.checked=v;toggleMxParent(p);}});}
  function pKeyCompat(kind,key){return `${kind}|${encodeURIComponent(String(key||''))}`;}

  function syncMatrixTypeScores(r,m){
    (m.typeDefs||[]).forEach((name,i)=>{
      const t=subject().types.find(x=>x.name===name);const scoring=t?.scoring||defaultsFor(name);const target=r.types[i]||(r.types[i]={count:0,items:0,score:0});
      const count=Math.max(0,Math.floor(Number(target.count||0)));const fallback=Math.max(0.001,Number(scoring.points??defaultsFor(name).points??1));
      if(Array.isArray(target.questionPoints)){
        target.questionPoints=target.questionPoints.slice(0,count).map(v=>Math.max(0.001,Number(v)||fallback));
        while(target.questionPoints.length<count)target.questionPoints.push(fallback);
        target.score=+target.questionPoints.reduce((a,v)=>a+Number(v||0),0).toFixed(3);
      }else if(/tự\s*luận/i.test(name)){
        const legacyTotal=Number(target.score||0);const perQuestion=count>0&&legacyTotal>0&&Math.abs(legacyTotal-count*fallback)>0.001?legacyTotal/count:fallback;
        target.questionPoints=Array.from({length:count},()=>+perQuestion.toFixed(3));target.score=+target.questionPoints.reduce((a,v)=>a+v,0).toFixed(3);
      }else target.score=+(count*fallback).toFixed(3);
      target.items=/đúng\s*[-–/]?\s*sai/i.test(name)?count*4:count;
    });
  }
  function editQuestionPoints(id,ti){
    const m=currentMatrix(),r=m?.rows.find(x=>x.id===id),name=m?.typeDefs?.[ti];if(!r||!name)return;
    syncMatrixTypeScores(r,m);const count=Number(r.types[ti]?.count||0);if(count<1)return toast('Nhập số câu trước khi cấu hình điểm.');
    const scoring=subject().types.find(x=>x.name===name)?.scoring||defaultsFor(name);const fallback=Number(scoring.points??defaultsFor(name).points??1);const points=r.types[ti].questionPoints||Array.from({length:count},()=>fallback);
    openModal('Chỉnh điểm riêng từng câu – '+name,`<p>Thầy có thể đặt điểm riêng cho từng câu trong loại câu hỏi này. Giá trị mặc định: ${displayPoint(fallback)} điểm/câu.</p><div class="grid g3">${points.map((v,i)=>`<div><label>Câu ${i+1} (điểm)</label><input type="text" inputmode="decimal" id="mep32QPoint${i}" value="${displayPoint(v)}"></div>`).join('')}</div><div class="notice">Tổng điểm: <b id="mep32QPointTotal">${displayPoint(points.reduce((a,v)=>a+Number(v||0),0))}</b></div><div class="toolbar"><button class="primary" onclick="MEP32_saveQuestionPoints('${id}',${ti})">Lưu điểm</button><button onclick="closeModal()">Hủy</button></div>`);
    for(let i=0;i<count;i++)$('mep32QPoint'+i)?.addEventListener('input',()=>{const total=Array.from({length:count},(_,j)=>{const v=parsePointVi($('mep32QPoint'+j)?.value);return Number.isFinite(v)?v:0;}).reduce((a,v)=>a+v,0);$('mep32QPointTotal').textContent=displayPoint(total);});
  }
  function saveQuestionPoints(id,ti){
    const m=currentMatrix(),r=m?.rows.find(x=>x.id===id);if(!r)return;const count=Math.max(0,Math.floor(Number(r.types[ti]?.count||0)));
    const points=Array.from({length:count},(_,i)=>parsePointVi($('mep32QPoint'+i)?.value));if(points.some(v=>!Number.isFinite(v)||v<=0))return toast('Mỗi câu phải có điểm lớn hơn 0.');
    r.types[ti].questionPoints=points;r.types[ti].score=+points.reduce((a,v)=>a+v,0).toFixed(3);m.updated=new Date().toISOString();saveDB();closeModal();drawMatrixEnhanced();renderSpecEnhanced();renderSavedMatrices();toast(`Đã lưu điểm riêng cho ${count} câu. Tổng: ${displayPoint(r.types[ti].score)} điểm.`);
  }
  function editEssayPoints(id,ti){return editQuestionPoints(id,ti);}
  function saveEssayPoints(id,ti){return saveQuestionPoints(id,ti);}

  function createMatrixConfigEnhanced(){
    const name=val('mxName').trim();if(!name)return toast('Nhập tên ma trận.');const g=Number(val('mxGrade'));
    const picked=[...new Set([...document.querySelectorAll('.mxPick:checked')].map(x=>x.value))];if(!picked.length)return toast('Chọn ít nhất một ý YCCĐ trong cây.');
    const enabled=subject().types.filter(t=>t.enabled);if(!enabled.length)return toast('Bật ít nhất một dạng câu hỏi trong Cấu hình môn học.');
    const typeDefs=enabled.map(t=>t.name),existing=db.matrices.find(x=>x.name===name&&Number(x.grade)===g&&(!x.subject||x.subject===subject().name)),rows=[];
    picked.forEach(key=>{
      const [id,ixs]=key.split('::'),y=db.yccds.find(x=>x.id===id);if(!y)return;
      const index=Number(ixs),req=y.requirements?.[index];if(!req)return;
      const chapter=hasFormalChaptersForYccd(y)?chapterForYccd(y):'',linked=lessonsForYccd(y),mode=val('mxUnitDisplay')||'unit',lessonText=y.mappingType==='cross-cutting-course'?'':linked.map(l=>l.lesson).join(' · ');
      const unit=mode==='lesson'?(lessonText||y.unit):mode==='both'?(lessonText?`${y.unit}\n${lessonText}`:y.unit):y.unit;
      const levelMeta=y.requirementLevels?.[index]||{},compMeta=y.requirementCompetencies?.[index]||{};
      const proposed=[...new Set((levelMeta.suggestedLevels||[]).filter(x=>['Biết','Hiểu','Vận dụng'].includes(x)))];
      const rowLevels=proposed.length?proposed:[(['Biết','Hiểu','Vận dụng'].includes(levelMeta.suggestedLevel)?levelMeta.suggestedLevel:'Chưa phân loại')];
      const competencyCodes=[...new Set((compMeta.competencyCodes||[]).filter(Boolean))];
      rowLevels.forEach(level=>rows.push({id:uid(),yccdId:id,requirementIndex:index,chapter,strand:y.strand||'',topic:String(y.topic||'').replace(/^chủ\s*đề\s+(?:(?:[a-z]|[ivxlcdm]+|\d+)\s*[.):-]?\s*)/i,'').replace(/^chủ\s*đề\s+/i,'').trim(),unit,baseUnit:y.unit,lessonId:y.mappingType==='cross-cutting-course'?'':(y.lessonLink||linked[0]?.id||''),lessonIds:linked.map(l=>l.id),mappingStatus:y.mappingStatus||'unmapped-needs-review',mappingNote:y.mappingNote||'',yccd:req,level,levelProposal:levelMeta,competencyCodes,competency:competencyCodes.join(', '),competencyProposal:compMeta,types:typeDefs.map(()=>({count:0,items:0,score:0}))}));
    });
    if(!rows.length)return toast('Không tạo được dòng ma trận từ các YCCĐ đã chọn.');
    let m=existing&&confirm('Đã có ma trận cùng tên. OK: cập nhật các ý YCCĐ đã chọn và giữ phân bổ cũ cho dòng khớp. Cancel: tạo ma trận mới.');
    if(m){const old=existing.rows||[];rows.forEach(r=>{const o=old.find(x=>x.yccdId===r.yccdId&&x.yccd===r.yccd&&x.level===r.level);if(o){r.id=o.id;r.competencyCodes=o.competencyCodes||String(o.competency||'').split(/[,;\s]+/).filter(Boolean);r.competency=(r.competencyCodes||[]).join(', ');r.types=typeDefs.map(n=>{const i=(existing.typeDefs||[]).indexOf(n);return i>=0?clone(o.types?.[i]||{count:0,items:0,score:0}):{count:0,items:0,score:0};});syncMatrixTypeScores(r,{typeDefs});}});Object.assign(existing,{rows,typeDefs,selectedYccd:[...new Set(picked.map(x=>x.split('::')[0]))],selectedYccdItems:picked,topicDisplay:val('mxTopicDisplay'),unitDisplay:val('mxUnitDisplay'),updated:new Date().toISOString()});m=existing;}
    else {m={id:uid(),subject:subject().name,name,grade:g,type:val('mxType'),time:Number(val('mxTime')||90),total:Number(val('mxTotal')||10),topicDisplay:val('mxTopicDisplay'),unitDisplay:val('mxUnitDisplay'),template:'CV 7991',typeDefs,selectedYccd:[...new Set(picked.map(x=>x.split('::')[0]))],selectedYccdItems:picked,rows,created:new Date().toISOString(),updated:new Date().toISOString()};db.matrices.push(m);}
    currentMatrixId=m.id;db.lastOpenedMatrixId=m.id;saveDB();fillMatrixSelects();loadMatrix(m.id);document.querySelector('[data-tab="mxbuild"]')?.click();renderSavedMatrices();toast(`Đã tạo ma trận với ${rows.length} dòng YCCĐ/mức độ. Mức độ và mã năng lực được lấy theo từng yêu cầu; giáo viên cần duyệt các đề xuất.`);
  }
  function loadMatrixEnhanced(id){const m=db.matrices.find(x=>x.id===id);if(!m)return;currentMatrixId=id;db.lastOpenedMatrixId=id;$('mxName').value=m.name;$('mxGrade').value=m.grade;$('mxType').value=m.type;$('mxTime').value=m.time;$('mxTotal').value=m.total;$('mxTopicDisplay').value=m.topicDisplay||'chapter';$('mxUnitDisplay').value=m.unitDisplay||'unit';$('mxTemplate').value='CV 7991';$('matrixBuildTitle').textContent=m.name+' · '+subject().name+' '+m.grade;drawMatrixEnhanced();renderSpecEnhanced();renderMxTreeEnhanced();renderSavedMatrices();document.querySelector('[data-tab="mxbuild"]')?.click();}
  function drawMatrixEnhanced(){
    const m=currentMatrix();if(!m)return;m.typeDefs||=subject().types.filter(t=>t.enabled).map(t=>t.name);
    m.rows.forEach(r=>{r.types||=m.typeDefs.map(()=>({count:0,items:0,score:0}));while(r.types.length<m.typeDefs.length)r.types.push({count:0,items:0,score:0});syncMatrixTypeScores(r,m);});
    const topicKey=r=>m.topicDisplay==='topic'?(r.strand?`${r.strand}::${r.topic||r.chapter||'Chưa phân chủ đề'}`:(r.topic||r.chapter||'Chưa phân chủ đề')):m.topicDisplay==='both'?`${r.chapter||''}::${r.topic||''}`:(r.chapter||r.topic||'Chưa phân chương');
    const topicLabel=(r,no)=>m.topicDisplay==='topic'?`${no}. ${r.topic||r.chapter||''}`:m.topicDisplay==='both'?`${r.chapter||''}\n${no}. ${r.topic||''}`:(r.chapter||r.topic||'');
    const groups=new Map();m.rows.forEach(r=>{const k=topicKey(r);if(!groups.has(k))groups.set(k,{label:topicLabel(r),rows:[]});groups.get(k).rows.push(r);});
    let topicNo=0,body='';for(const [topic,group] of groups){const items=group.rows;topicNo++;group.label=topicLabel(items[0],topicNo);const unitGroups=new Map();items.forEach(r=>{const k=r.unit||r.baseUnit||'Chưa xác định';if(!unitGroups.has(k))unitGroups.set(k,[]);unitGroups.get(k).push(r);});let firstTopic=true;
      for(const [unit,rs] of unitGroups){let firstUnit=true;rs.forEach(r=>{body+=`<tr data-matrix-row="${esc(r.id)}">`;if(firstTopic){body+=`<td class="merged-cell" rowspan="${items.length}">${topicNo}</td><td class="merged-cell" rowspan="${items.length}">${esc(group.label).replace(/\n/g,'<br>')}</td>`;firstTopic=false;}if(firstUnit){body+=`<td class="merged-cell" rowspan="${rs.length}">${esc(unit)}</td>`;firstUnit=false;}
        body+=`<td class="yccd-cell">– ${esc(r.yccd)}</td><td><select onchange="MEP32_setMatrixLevel('${r.id}',this.value)"><option ${r.level==='Biết'?'selected':''}>Biết</option><option ${r.level==='Hiểu'?'selected':''}>Hiểu</option><option ${r.level==='Vận dụng'?'selected':''}>Vận dụng</option><option ${r.level==='Chưa phân loại'?'selected':''}>Chưa phân loại</option></select></td>`;
        m.typeDefs.forEach((t,ti)=>{const type=r.types[ti],score=Number(type.score||0),cfg=subject().types.find(x=>x.name===t)?.scoring||defaultsFor(t);const isCustom=Array.isArray(type.questionPoints);const pSummary=isCustom?(type.questionPoints||[]).map((v,i)=>`C${i+1}: ${displayPoint(v)}đ`).join(' · '):`${displayPoint(cfg.points)} đ/câu`;body+=`<td><div class="matrix-input"><input aria-label="Số câu ${esc(t)}" type="number" min="0" step="1" value="${Number(type.count||0)}" onchange="MEP32_setMatrixCount('${r.id}',${ti},this.value)" onkeydown="if(event.key==='Enter')this.blur()"><div class="matrix-point-row"><small>${esc(pSummary)}</small><button type="button" class="essay-point-button" title="Chỉnh điểm từng câu" aria-label="Chỉnh điểm từng câu" onclick="MEP32_editQuestionPoints('${r.id}',${ti})" ${Number(type.count||0)<1?'disabled':''}>✎</button></div><b>Tổng: ${displayPoint(score)} đ</b></div></td>`;});
        body+=`<td data-row-total><b>${displayPoint(rowScore(r))}</b></td><td><button class="danger" onclick="MEP32_deleteMatrixRow('${r.id}')">Xóa dòng</button></td></tr>`;
      });}
    }
    const cols=5+m.typeDefs.length+2;$('matrixHead').innerHTML=`<tr><th>STT</th><th>Chủ đề / Chương</th><th>Đơn vị kiến thức</th><th>YCCĐ (mỗi ý một dòng)</th><th>Mức độ</th>${m.typeDefs.map(t=>`<th>${esc(t)}<br><small>Số câu / điểm</small></th>`).join('')}<th>Tổng điểm</th><th>Thao tác</th></tr>`;
    $('matrixBody').innerHTML=body||`<tr><td colspan="${cols}">Ma trận chưa có dòng YCCĐ.</td></tr>`;calcMatrixTotalsEnhanced();mathRender($('matrixBuildTable'));
  }

  function setMatrixCount(id,ti,value){const m=currentMatrix(),r=m?.rows.find(x=>x.id===id);if(!r)return;r.types[ti].count=Math.max(0,Math.floor(Number(value)||0));syncMatrixTypeScores(r,m);m.updated=new Date().toISOString();saveDB();const row=document.querySelector(`[data-matrix-row=\"${CSS.escape(id)}\"]`);if(row){const cells=row.querySelectorAll('.matrix-input');const cell=cells[ti];if(cell){const b=cell.querySelector('b');if(b)b.textContent=`Tổng: ${displayPoint(r.types[ti].score)} đ`;const small=cell.querySelector('small');if(small){const pts=r.types[ti].questionPoints;small.textContent=Array.isArray(pts)?pts.map((v,i)=>`C${i+1}: ${displayPoint(v)}đ`).join(' · '):`${displayPoint(subject().types.find(x=>x.name===m.typeDefs[ti])?.scoring?.points||defaultsFor(m.typeDefs[ti]).points)} đ/câu`;}}const totalCell=row.querySelector('[data-row-total]');if(totalCell)totalCell.textContent=displayPoint(rowScore(r));}calcMatrixTotalsEnhanced();}
  function setMatrixLevel(id,v){const r=currentMatrix()?.rows.find(x=>x.id===id);if(!r)return;r.level=v;saveDB();calcMatrixTotalsEnhanced();}
  function setCompetency(id,v){const r=currentMatrix()?.rows.find(x=>x.id===id);if(!r)return;const codes=[...new Set(String(v||'').split(/[,;\s]+/).map(x=>x.trim()).filter(Boolean))];r.competencyCodes=codes;r.competency=codes.join(', ');saveDB();}
  function deleteMatrixRowEnhanced(id){const m=currentMatrix();if(!m)return;const row=m.rows.find(x=>x.id===id);if(!row)return;if(!confirm('Xóa dòng YCCĐ này khỏi ma trận? Nội dung gốc trong danh mục YCCĐ không bị xóa.'))return;m.rows=m.rows.filter(x=>x.id!==id);const key=`${row.yccdId}::${row.requirementIndex}`;m.selectedYccdItems=(m.selectedYccdItems||[]).filter(x=>x!==key);m.selectedYccd=[...new Set((m.selectedYccdItems||[]).map(x=>x.split('::')[0]))];m.updated=new Date().toISOString();saveDB();drawMatrixEnhanced();renderSpecEnhanced();renderSavedMatrices();toast('Đã xóa dòng khỏi ma trận; danh mục YCCĐ vẫn được giữ nguyên.');}
  function saveMatrixEnhanced(){const m=currentMatrix();if(!m)return toast('Chưa có ma trận.');m.total=Number(val('mxTotal')||m.total||10);m.name=val('mxName').trim()||m.name;m.type=val('mxType')||m.type;m.time=Number(val('mxTime')||m.time||90);m.grade=Number(val('mxGrade')||m.grade);m.rows.forEach(r=>syncMatrixTypeScores(r,m));const total=m.rows.reduce((a,r)=>a+rowScore(r),0);if(Math.abs(total-m.total)>.001&&!confirm(`Tổng điểm phân bổ là ${displayPoint(total)}, khác thang ${displayPoint(m.total)}. Lưu ma trận dưới dạng bản nháp?`))return;m.updated=new Date().toISOString();db.lastOpenedMatrixId=m.id;saveDB();drawMatrixEnhanced();renderSpecEnhanced();renderSavedMatrices();document.querySelector('[data-tab="mxspec"]')?.click();toast('Đã lưu ma trận và chuyển sang bản đặc tả.');}
  function calcMatrixTotalsEnhanced(){
    const m=currentMatrix();if(!m)return;const byType=m.typeDefs.map((t,i)=>({name:t,count:m.rows.reduce((a,r)=>a+Number(r.types[i]?.count||0),0),score:m.rows.reduce((a,r)=>a+Number(r.types[i]?.score||0),0)}));
    const total=byType.reduce((a,x)=>a+x.score,0),count=byType.reduce((a,x)=>a+x.count,0),ptsByLevel=['Biết','Hiểu','Vận dụng'].map(l=>m.rows.filter(r=>r.level===l).reduce((a,r)=>a+rowScore(r),0));
    $('matrixTotals').innerHTML=`<b>Tổng số câu:</b> ${count} &nbsp; <b>Tổng điểm:</b> ${displayPoint(total)} / ${displayPoint(m.total)}<br>${byType.map(x=>`${esc(x.name)}: ${x.count} câu · ${displayPoint(x.score)} điểm`).join('　|　')}<br>${['Biết','Hiểu','Vận dụng'].map((l,i)=>`${l}: ${displayPoint(ptsByLevel[i])} điểm`).join('　|　')}<br><span class="${Math.abs(total-m.total)<0.001?'good':'bad'}">${Math.abs(total-m.total)<0.001?'Đạt tổng điểm.':'Còn thiếu/thừa '+displayPoint(total-m.total)+' điểm so với thang điểm.'}</span>`;
  }
  function makeSpecCodes(r,m,ti,next){const t=m.typeDefs[ti],n=Number(r.types?.[ti]?.count||0);if(!n)return '';const start=next.value,end=start+n-1;next.value=end+1;const isTF=/đúng\s*[-–/]?\s*sai/i.test(t);const range=n===1?`C${start}`:`C${start}–C${end}`;return isTF?(n===1?`C${start}a,b,c,d`:`C${start}a–d … C${end}a–d`):range;}
  function renderSpecEnhanced(){
    const m=db.matrices.find(x=>x.id===val('specMatrix'))||currentMatrix();if(!m){$('specRows').innerHTML='';return;}
    const originalTypes=m.typeDefs||[],active=[...originalTypes.filter(t=>!/tự\s*luận/i.test(t)),...originalTypes.filter(t=>/tự\s*luận/i.test(t))],activeIndices=active.map(t=>originalTypes.indexOf(t)),tn=active.filter(t=>!/tự\s*luận/i.test(t)),essay=active.filter(t=>/tự\s*luận/i.test(t)),levels=['Biết','Hiểu','Vận dụng',...[...new Set((m.rows||[]).map(r=>r.level).filter(x=>x&&!['Biết','Hiểu','Vận dụng'].includes(x)))]];
    const headerTypeCells=tn.map(t=>`<th colspan="3">${esc(t)}</th>`).join('');
    const head=`<tr><th rowspan="4">TT</th><th rowspan="4">Chương / Chủ đề</th><th rowspan="4">Nội dung / Đơn vị kiến thức</th><th rowspan="4">Mức độ đánh giá</th><th colspan="${active.length*3}">Số câu hỏi ở các mức độ đánh giá</th></tr><tr>${tn.length?`<th colspan="${tn.length*3}">TNKQ</th>`:''}${essay.length?`<th colspan="${essay.length*3}" rowspan="2">Tự luận</th>`:''}</tr><tr>${headerTypeCells}</tr><tr>${active.map(()=>levels.map(l=>`<th>${l}</th>`).join('')).join('')}</tr>`;$('specHead').innerHTML=head;
    const specRows=[...m.rows];if(m.topicDisplay==='topic')specRows.sort((a,b)=>strandRank(a.strand)-strandRank(b.strand)||romanOrder(a.chapter)-romanOrder(b.chapter)||String(a.topic||'').localeCompare(String(b.topic||''),'vi',{numeric:true})||String(a.unit||'').localeCompare(String(b.unit||''),'vi',{numeric:true}));
    const groupMap=new Map();specRows.forEach(r=>{const k=m.topicDisplay==='topic'?(r.strand?`${r.strand}::${r.topic||r.chapter||'Chưa phân chủ đề'}`:(r.topic||r.chapter||'Chưa phân chủ đề')):m.topicDisplay==='both'?`${r.chapter||''}::${r.topic||''}`:(r.chapter||r.topic||'Chưa phân chương');const label=m.topicDisplay==='topic'?(r.topic||r.chapter):m.topicDisplay==='both'?`${r.chapter||''}\n${r.topic||''}`:(r.chapter||r.topic);if(!groupMap.has(k))groupMap.set(k,{label,rows:[]});groupMap.get(k).rows.push(r);});
    let html='',topicNo=0,next={value:1};
    for(const [,group] of groupMap){const items=group.rows;topicNo++;const topic=m.topicDisplay==='topic'?`${topicNo}. ${group.label}`:m.topicDisplay==='both'?`${group.label.split('\n')[0]}\n${topicNo}. ${group.label.split('\n').slice(1).join('\n')}`:group.label;const units=new Map();items.forEach(r=>{const key=(m.subject==='Tiếng Anh'?(r.unitVi||r.unit):r.unit)||r.baseUnit||'Chưa xác định';if(!units.has(key))units.set(key,[]);units.get(key).push(r);});let ft=true;
      for(const [unit,rs] of units){let fu=true;for(const r of rs){html+='<tr>';if(ft){html+=`<td rowspan="${items.length}" class="merged-cell">${topicNo}</td><td rowspan="${items.length}" class="merged-cell">${esc(topic).replace(/\n/g,'<br>')}</td>`;ft=false;}if(fu){html+=`<td rowspan="${rs.length}" class="merged-cell">${esc(unit).replace(/\n/g,'<br>')}</td>`;fu=false;}
        html+=`<td><b>${esc(r.level)}:</b><br>– ${esc(r.yccd)}<br><small>Năng lực: <input class="competency-edit" value="${esc((r.competencyCodes||String(r.competency||'').split(/[,;\s]+/).filter(Boolean)).join(', '))}" maxlength="120" onchange="MEP32_setCompetency('${r.id}',this.value)"></small></td>`;
        active.forEach((t,ai)=>{const ti=activeIndices[ai];levels.forEach(l=>{const n=Number(r.types[ti]?.count||0);const code=r.level===l?makeSpecCodes(r,m,ti,next):'';const isEssay=/tự\s*luận/i.test(t);const essayPts=(r.types[ti]?.questionPoints||[]).slice(0,n);const startNo=Number((code.match(/^C(\d+)/)||[])[1]||1);const scoreLine=isEssay&&essayPts.length?essayPts.map((v,i)=>`C${startNo+i}: ${displayPoint(v)}đ`).join('<br>'):`${displayPoint(r.types[ti]?.score)} đ`;html+=`<td>${code?`${esc(code)}<br>${esc((r.competencyCodes||String(r.competency||'').split(/[,;\s]+/).filter(Boolean)).join(', '))}<br>${scoreLine}`:''}</td>`;});});html+='</tr>';}}
    }
    const counts=activeIndices.map(ti=>m.rows.reduce((a,r)=>a+Number(r.types[ti]?.count||0),0));const scores=activeIndices.map(ti=>m.rows.reduce((a,r)=>a+Number(r.types[ti]?.score||0),0));
    html+=`<tr><td colspan="4" class="merged-cell"><b>Tổng số câu / mã câu</b></td>${counts.map((n)=>`<td colspan="3">${n||''}</td>`).join('')}</tr>`;
    html+=`<tr><td colspan="4" class="merged-cell"><b>Tỉ lệ chung (%)</b></td>${scores.map(v=>`<td colspan="3">${v?((v/Number(m.total||10))*100).toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1})+'%':''}</td>`).join('')}</tr>`;
    $('specRows').innerHTML=html;mathRender($('specRows'));
  }

  function exportMatrixPayload(m,kind){
    const levels=['Biết','Hiểu','Vận dụng',...[...new Set((m.rows||[]).map(r=>r.level).filter(x=>x&&!['Biết','Hiểu','Vận dụng'].includes(x)))],],spec=kind==='spec';
    const sourceNames=m.typeDefs||subject().types.filter(t=>t.enabled).map(t=>t.name);
    const canonical=['Trắc nghiệm nhiều lựa chọn','Trắc nghiệm đúng / sai','Trắc nghiệm trả lời ngắn','Tự luận'];
    const sourceIndex=canonical.map(name=>sourceNames.findIndex(n=>normalizeQuestionType(n)===name));
    const extras=sourceNames.map((name,i)=>({name,index:i})).filter(x=>!canonical.includes(normalizeQuestionType(x.name))&&m.rows.some(r=>Number(r.types?.[x.index]?.count||0)>0));
    const sorted=[...m.rows];sortMatrixRowsByChapter({rows:sorted});
    if(m.topicDisplay==='topic')sorted.sort((a,b)=>strandRank(a.strand)-strandRank(b.strand)||romanOrder(a.chapter)-romanOrder(b.chapter)||String(a.topic||'').localeCompare(String(b.topic||''),'vi',{numeric:true})||String(a.unit||'').localeCompare(String(b.unit||''),'vi',{numeric:true}));
    const topicKey=r=>m.topicDisplay==='topic'?(r.strand?`${r.strand}::${r.topic||r.chapter||'Chưa phân chủ đề'}`:(r.topic||r.chapter||'Chưa phân chủ đề')):m.topicDisplay==='both'?`${r.chapter||''}::${r.topic||''}`:(r.chapter||r.topic||'Chưa phân chương');
    const topicLabel=(r,no)=>m.topicDisplay==='topic'?`${no}. ${r.topic||r.chapter||'Chưa phân chủ đề'}`:m.topicDisplay==='both'?`${r.chapter||''}\n${no}. ${r.topic||''}`:(r.chapter||r.topic||'Chưa phân chương');
    const unitKey=r=>(spec&&m.subject==='Tiếng Anh'?(r.unitVi||r.unit):r.unit)||r.baseUnit||'Chưa xác định';
    const viPct=v=>`${Number(v||0).toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1})}%`;
    const pointCell=(r,ti,level)=>{if(r.level!==level||ti<0)return '';const t=r.types?.[ti]||{};const n=Math.max(0,Number(t.count||0));if(!n)return '';if(normalizeQuestionType(sourceNames[ti])==='Tự luận'&&Array.isArray(t.questionPoints))return `${n}\n${t.questionPoints.slice(0,n).map(displayPoint).join('; ')||displayPoint(t.score)}`;return `${n}\n${displayPoint(t.score)}`;};
    const rowGroups=()=>{const groups=new Map();sorted.forEach(r=>{const k=topicKey(r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);});return [...groups.entries()];};
    if(spec){
      // CV 7991 places all TNKQ groups first and the essay group last. Reorder export only;
      // keep the user's original typeDefs array and its stored score indexes unchanged.
      const activeEntries=[...sourceNames.map((t,index)=>({t,index})).filter(x=>!/tự\s*luận/i.test(x.t)),...sourceNames.map((t,index)=>({t,index})).filter(x=>/tự\s*luận/i.test(x.t))];
      const active=activeEntries.map(x=>x.t),activeIndices=activeEntries.map(x=>x.index);
      const colCount=4+active.length*3,row=()=>Array(colCount).fill(null),head=Array.from({length:4},row);
      const put=(ri,ci,text,colSpan=1,rowSpan=1,bold=true,align='center')=>{head[ri][ci]={text,colSpan,rowSpan,bold,align};};
      ['TT','Chương/Chủ đề','Nội dung/Đơn vị kiến thức','Mức độ đánh giá'].forEach((x,i)=>put(0,i,x,1,4,true));put(0,4,'Số câu hỏi ở các mức độ đánh giá',active.length*3,1,true);
      const tn=active.map((t,i)=>({t,i})).filter(x=>!/tự\s*luận/i.test(x.t)),essay=active.map((t,i)=>({t,i})).filter(x=>/tự\s*luận/i.test(x.t));if(tn.length)put(1,4,'TNKQ',tn.length*3,1,true);if(essay.length)put(1,4+tn.length*3,'Tự luận',essay.length*3,2,true);
      let col=4;active.forEach(t=>{if(!/tự\s*luận/i.test(t))put(2,col,t,3,1,true);col+=3;});col=4;active.forEach(()=>levels.forEach(l=>put(3,col++,l,1,1,true)));
      const all=[...head];let questionNo=1;const groups=rowGroups();let topicNo=0;
      groups.forEach(([key,group])=>{topicNo++;const units=[...new Set(group.map(unitKey))];let firstTopic=true;
        units.forEach(unit=>{const ur=group.filter(r=>unitKey(r)===unit);let firstUnit=true;ur.forEach(r=>{
          const g=row();let c=0;if(firstTopic){g[c++]={text:String(topicNo),rowSpan:group.length};g[c++]={text:topicLabel(group[0],topicNo),rowSpan:group.length};firstTopic=false;}else c+=2;
          if(firstUnit){g[c++]={text:unit,rowSpan:ur.length};firstUnit=false;}else c++;
          g[c++]={text:`${r.level}:\n– ${r.yccd}`,align:'left'};
          active.forEach((type,ai)=>{const ti=activeIndices[ai];levels.forEach(level=>{const n=r.level===level?Number(r.types?.[ti]?.count||0):0;let label='';if(n){const start=questionNo;questionNo+=n;const isTF=/đúng\s*[-–/]?\s*sai/i.test(type),isEssay=/tự\s*luận/i.test(type);const code=isTF?(n===1?`C${start}a,b,c,d`:`C${start}a–d … C${start+n-1}a–d`):(n===1?`C${start}`:`C${start}–C${start+n-1}`);const pts=isEssay?(r.types[ti]?.questionPoints||[]).slice(0,n):[];const scoreText=isEssay&&pts.length?pts.map((v,i)=>`C${start+i}: ${displayPoint(v)}đ`).join('\n'):displayPoint(r.types[ti]?.score);label=`${code}\n${r.competencyCodes?.length?r.competencyCodes.join(', '):(r.competency||'Chưa gán')}\n${scoreText}`;}g[c++]={text:label};});});all.push(g);
        });});
      });
      const footer=(label,metric)=>{const g=row();g[0]={text:label,colSpan:4,bold:true};let c=4;active.forEach((t,ai)=>{const ti=activeIndices[ai];if(metric==='count'){levels.forEach(level=>{const n=sorted.reduce((a,r)=>a+(r.level===level?Number(r.types?.[ti]?.count||0):0),0);g[c++]={text:n?String(n):''};});}else{const score=sorted.reduce((a,r)=>a+Number(r.types?.[ti]?.score||0),0);g[c++]={text:metric==='score'?(score?displayPoint(score):''):(score?viPct(score/Number(m.total||10)*100):''),colSpan:3};c+=2;}});
        all.push(g);};
      footer('Tổng số câu','count');footer('Tổng số điểm','score');footer('Tỷ lệ chung (%)','ratio');
      const widths=[560,1150,1300,2900,...Array(active.length*3).fill(Math.max(470,Math.floor(9900/(active.length*3))))];
      return {title:'BẢN ĐẶC TẢ ĐỀ KIỂM TRA – '+m.name,landscape:true,structuredTable:{columnCount:colCount,columnWidths:widths,rows:all,repeatHeaderRows:4,fontSize:26,center:true},paragraphs:[{text:`Môn ${subject().name} ${m.grade} · ${m.type} · ${m.time} phút · Thang điểm ${displayPoint(m.total)}`,align:'center'}]};
    }
    // CV 7991 matrix has 19 logical columns: 3 information + 12 type/level + 3 total levels + 1 percentage.
    const cols=19,empty=()=>Array(cols).fill(null),head=Array.from({length:4},empty);
    const put=(ri,ci,text,colSpan=1,rowSpan=1,bold=true,align='center')=>{head[ri][ci]={text,colSpan,rowSpan,bold,align};};
    put(0,0,'TT',1,4);put(0,1,'Chương/Chủ đề',1,4);put(0,2,'Nội dung/đơn vị kiến thức',1,4);put(0,3,'Mức độ đánh giá',15,1);put(0,18,'Tỉ lệ % điểm',1,4);
    put(1,3,'TNKQ',9,1);put(1,12,'Tự luận',3,2);put(1,15,'Tổng',3,2);
    put(2,3,'Nhiều lựa chọn',3,1);put(2,6,'Đúng - Sai',3,1);put(2,9,'Trả lời ngắn',3,1);
    for(let i=0;i<5;i++)levels.forEach((l,j)=>put(3,3+i*3+j,l,1,1));
    const all=[...head],groups=rowGroups();let stt=0;
    groups.forEach(([key,group])=>{stt++;const units=[...new Set(group.map(unitKey))];const groupScore=group.reduce((a,r)=>a+rowScore(r),0);const startIndex=all.length;let firstTopic=true;
      units.forEach(unit=>{const ur=group.filter(r=>unitKey(r)===unit);let firstUnit=true;ur.forEach(r=>{
        const g=empty();let c=0;if(firstTopic){g[c++]={text:String(stt),rowSpan:group.length};g[c++]={text:topicLabel(group[0],stt),rowSpan:group.length};firstTopic=false;}else c+=2;
        if(firstUnit){g[c++]={text:unit,rowSpan:ur.length};firstUnit=false;}else c++;
        canonical.forEach((type,ti)=>{const src=sourceIndex[ti];levels.forEach(l=>{g[c++]={text:src>=0?pointCell(r,src,l):''};});});
        levels.forEach(l=>{const inLevel=r.level===l,n=inLevel?r.types.reduce((a,t)=>a+Number(t.count||0),0):0,pts=inLevel?rowScore(r):0;g[c++]={text:n?`${n}\n${displayPoint(pts)}`:''};});
        all.push(g);
      });});
      if(group.length)all[startIndex][18]={text:viPct(groupScore/Number(m.total||10)*100),rowSpan:group.length};
    });
    const addFooter=(label,metric)=>{const g=empty();g[0]={text:label,colSpan:3,bold:true};let c=3;
      canonical.forEach((type,ti)=>{const src=sourceIndex[ti];if(metric==='count'){levels.forEach(l=>{const n=src>=0?sorted.reduce((a,r)=>a+(r.level===l?Number(r.types?.[src]?.count||0):0),0):0;g[c++]={text:n?String(n):''};});}else{const score=src>=0?sorted.reduce((a,r)=>a+Number(r.types?.[src]?.score||0),0):0;g[c++]={text:metric==='score'?(score?displayPoint(score):''):(score?viPct(score/Number(m.total||10)*100):''),colSpan:3};c+=2;}});
      levels.forEach(l=>{const rs=sorted.filter(r=>r.level===l),n=rs.reduce((a,r)=>a+r.types.reduce((z,t)=>z+Number(t.count||0),0),0),p=rs.reduce((a,r)=>a+rowScore(r),0);g[c++]={text:metric==='count'?(n?String(n):''):metric==='score'?(p?displayPoint(p):''):(p?viPct(p/Number(m.total||10)*100):'')};});
      g[18]={text:metric==='ratio'?'100%':''};all.push(g);
    };
    addFooter('Tổng số câu','count');addFooter('Tổng số điểm','score');addFooter('Tỉ lệ %','ratio');
    const paragraphs=[{text:`Môn ${subject().name} ${m.grade} · ${m.type} · ${m.time} phút · Thang điểm ${displayPoint(m.total)}`,align:'center'}];
    if(extras.length)paragraphs.push({text:'Lưu ý: Các dạng '+extras.map(x=>x.name).join(', ')+' chưa có nhóm cột riêng trong biểu mẫu ma trận CV 7991; vui lòng không phân bổ các dạng này vào ma trận CV 7991 hoặc thống nhất mẫu bổ sung trước khi in.',italic:true});
    const widths=[600,1450,1650,...Array(12).fill(650),...Array(3).fill(700),850];
    return {title:'MA TRẬN ĐỀ KIỂM TRA – '+m.name,landscape:true,structuredTable:{columnCount:19,columnWidths:widths,rows:all,repeatHeaderRows:4,fontSize:26,center:true},paragraphs};
  }

  function exportMatrixEnhanced(){const m=currentMatrix();if(!m)return toast('Chưa có ma trận.');m.rows.forEach(r=>syncMatrixTypeScores(r,m));window.mathExamDesktop.exportDocx(exportMatrixPayload(m,'matrix')).then(r=>{if(!r.canceled)toast('Đã xuất ma trận Word theo cấu trúc cột phân nhóm và gộp ô.');}).catch(e=>toast('Xuất ma trận lỗi: '+e.message));}
  function exportSpecEnhanced(){const m=db.matrices.find(x=>x.id===val('specMatrix'))||currentMatrix();if(!m)return toast('Chọn ma trận.');m.rows.forEach(r=>syncMatrixTypeScores(r,m));window.mathExamDesktop.exportDocx(exportMatrixPayload(m,'spec')).then(r=>{if(!r.canceled)toast('Đã xuất đặc tả Word.');}).catch(e=>toast('Xuất đặc tả lỗi: '+e.message));}

  // Bank is now a curriculum tree with file-based import and rich edit modal, no limited plain-text right pane.
  let importBankContext=null;
  function renderBankTreeEnhanced(){
    const g=val('bankGrade')==='all'?0:Number(val('bankGrade')||6),sub=subject().name;
    const lessons=db.lessons.filter(l=>(!g||Number(l.grade)===g)&&(!l.subject||l.subject===sub));
    const chapterRecords=(db.programChapters||[]).filter(c=>(!g||Number(c.grade)===g)&&(!c.subject||c.subject===sub));
    const chapters=[...new Set([...lessons.map(l=>l.chapter),...chapterRecords.map(c=>c.chapter)].filter(Boolean))].sort((a,b)=>romanValue(a)-romanValue(b)||a.localeCompare(b,'vi',{numeric:true}));
    $('bankTree').innerHTML=chapters.map(ch=>{const ls=lessons.filter(l=>l.chapter===ch);const chapterQuestions=db.bank.filter(q=>q.chapter===ch&&(!q.subject||q.subject===sub));return `<details open><summary><b>${esc(ch)}</b><span class="badge">${ls.length} bài · ${chapterQuestions.length} câu</span><span class="tree-actions"><button ${!g?'disabled title="Chọn một khối cụ thể trước khi nhập từ nút Chương"':''} onclick="event.preventDefault();MEP32_importBank('${esc(ch)}','',${g})">+ Nhập câu hỏi</button><button onclick="event.preventDefault();MEP32_editBankForChapter('${esc(ch)}')">Xem / sửa</button><button class="danger" onclick="event.preventDefault();MEP32_deleteBankForChapter('${esc(ch)}')">Xóa câu</button></span></summary>${ls.map(l=>{const n=db.bank.filter(q=>(q.lessonId===l.id||q.lesson===l.lesson)&&(!q.subject||q.subject===sub)).length;return `<div class="treeitem"><span class="grow">${esc(l.lesson)}</span><span class="badge">${n} câu</span><span class="tree-actions"><button onclick="MEP32_importBank('${esc(ch)}','${l.id}',${Number(l.grade)||g})">+ Thêm</button><button onclick="MEP32_editBankForLesson('${l.id}')">Sửa câu</button><button class="danger" onclick="MEP32_deleteBankForLesson('${l.id}')">Xóa câu</button></span></div>`}).join('')||'<div class="muted small" style="padding:8px 16px">Chưa có bài học trong chương này.</div>'}</details>`}).join('')||'<p class="muted">Chưa có chương trình trong khối đã chọn. Hãy nhập chương trình trước.</p>';mathRender($('bankTree'));
  }
  function bankYccdByTopicUnit(grade,topicNo,unitNo){
    window.MEP349_ensureYccdSerialNumbers?.();
    const sub=subject().name,ys=(db.yccds||[]).filter(y=>Number(y.grade)===Number(grade)&&(!y.subject||y.subject===sub)&&!y.systemSeedRetired);
    const roman=n=>{const v=String(n||'').trim().toUpperCase();if(/^\d+$/.test(v))return Number(v);const map={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};let total=0,prev=0;for(const c of v.split('').reverse()){const x=map[c]||0;total+=x<prev?-x:x;prev=Math.max(prev,x);}return total||0;};
    const tn=roman(topicNo),un=Number(unitNo);if(!tn||!un)return null;
    // Topic serials are globally unique per subject/grade; unit serials are unique within a topic.
    const exact=ys.filter(y=>Number(y.topicNo||0)===tn&&!y.parentYccdId&&Number(y.unitNo||y.unitOrder||y.uiOrder||y.customOrder||0)===un);
    return exact.length===1?exact[0]:null;
  }

  async function importBank(chapter='',lessonId='',gradeContext=0,topicContext=null){
    const selectedLesson=lessonId?db.lessons.find(l=>l.id===lessonId):null;
    const mode=topicContext?'topicUnit':selectedLesson?'lesson':chapter?'chapter':'global';
    const ctxGrade=Number(selectedLesson?.grade||gradeContext||(/^[6-9]$/.test(String(val('bankGrade')||''))?val('bankGrade'):0));
    if((mode==='chapter'||(mode==='topicUnit'&&!topicContext?.global))&&(!ctxGrade||ctxGrade<6||ctxGrade>9))return toast('Hãy chọn khối 6, 7, 8 hoặc 9 trước khi nhập tại một nút thư mục.');
    importBankContext={chapter,lessonId,grade:ctxGrade,mode,yccdId:topicContext?.yccdId||'',topicNo:topicContext?.topicNo||'',unitNo:topicContext?.unitNo||0,global:!!topicContext?.global};
    try{
      const r=await window.mathExamDesktop.importDocx();if(r.canceled)return;
      if(!equationImportDecision(r,{keepMathType:$('bankKeepMathType')?.checked!==false,keepEquation:$('bankKeepEquation')?.checked!==false}))return;
      const doc=new DOMParser().parseFromString(r.html,'text/html'),tables=[...doc.querySelectorAll('table')];if(!tables.length)return toast('Không tìm thấy bảng dữ liệu trong file Word. Hãy dùng đúng mẫu import ngân hàng câu hỏi.');
      const table=tables.find(t=>[...t.querySelectorAll('tr:first-child th, tr:first-child td')].some(c=>/nội dung câu hỏi/i.test(c.textContent||'')))||tables[0];
      const trs=[...table.querySelectorAll('tr')];if(trs.length<2)return toast('Bảng ngân hàng chưa có dòng câu hỏi.');
      const headers=[...trs[0].querySelectorAll('th,td')].map(x=>docxCellTextLines(x).replace(/[\r\n\t]+/g,' ').replace(/\s+/g,' ').trim().toLocaleLowerCase('vi'));
      const ix=(...terms)=>headers.findIndex(h=>terms.some(t=>h.includes(t)));
      const cellAt=(cells,terms,fall=-1)=>{const i=ix(...terms);return i>=0?cells[i]:(fall>=0?cells[fall]:null);};
      const textAt=(cells,terms,fall=-1)=>docxCellTextLines(cellAt(cells,terms,fall));
      const htmlAt=(cells,terms,fall=-1)=>cellAt(cells,terms,fall)?.innerHTML||'';
      const parseOptions=html=>{const out={A:'',B:'',C:'',D:''};const d=new DOMParser().parseFromString(`<div>${html||''}</div>`,'text/html');[...d.body.querySelectorAll('p,li,div')].forEach(el=>{const t=(el.innerText||el.textContent||'').trim();const m=t.match(/^([A-D])[.、)]\s*([\s\S]*)$/i);if(m&&m[2]&&!out[m[1].toUpperCase()])out[m[1].toUpperCase()]=m[2].trim();});return ['A','B','C','D'].map(k=>out[k]);};
      const pending=[];
      trs.slice(1).forEach((tr,rowIndex)=>{
        const cells=[...tr.querySelectorAll('th,td')];if(!cells.some(c=>docxCellTextLines(c).trim()||c.querySelector('img')))return;
        const cc=cellAt(cells,['nội dung câu hỏi','nội dung'],7),questionHtml=cc?.innerHTML||'',raw=docxCellTextLines(cc);
        const options=parseOptions(questionHtml),allLines=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),questionLines=allLines.filter(x=>!/^([A-D])[.、)]/.test(x)),questionText=questionLines.join('\n').trim();
        const rawType=textAt(cells,['dạng câu','loại câu'],5),typeCode=strictBankTypeCode(rawType),type=typeCode?normalizeQuestionType(typeCode):'';
        const rawLevel=textAt(cells,['mức độ'],6),levelCode=strictBankLevelCode(rawLevel),level=levelCode?normalizeQuestionLevel(levelCode):'';
        const grade=(mode==='global'||(mode==='topicUnit'&&topicContext?.global))?Number(textAt(cells,['khối'],2)||val('bankGrade')||0):ctxGrade;
        const topicNo=mode==='topicUnit'?(topicContext?.topicNo||textAt(cells,['chủ đề'],3)):'';
        const unitNo=mode==='topicUnit'?(Number(topicContext?.unitNo||textAt(cells,['đơn vị kiến thức'],4))||0):0;
        const targetYccd=mode==='topicUnit'?(topicContext?.yccdId?db.yccds.find(y=>y.id===topicContext.yccdId&&Number(y.grade)===grade&&(!y.subject||y.subject===subject().name)):bankYccdByTopicUnit(grade,topicNo,unitNo)):null;
        const chapterNeedle=mode==='global'?textAt(cells,['chương'],3):mode==='chapter'?chapter:selectedLesson?.chapter||'';
        const lessonNeedle=mode==='lesson'?selectedLesson.lesson:mode==='topicUnit'?'':textAt(cells,['bài học','tên bài'],4);
        const chapterKey=chapterRomanOnly(chapterNeedle),lessonKey=lessonNumberOnly(lessonNeedle);
        const targetLessonIds=targetYccd?[...new Set([...(targetYccd.lessonLinks||[]),...(targetYccd.lessonLink?[targetYccd.lessonLink]:[]),...(db.lessonYccdMappings||[]).filter(x=>x.yccdId===targetYccd.id&&x.status!=='rejected').map(x=>x.lessonId)])]:[];
        const targetLessons=targetLessonIds.map(id=>db.lessons.find(l=>l.id===id)).filter(l=>l&&Number(l.grade)===grade&&(!l.subject||l.subject===subject().name));
        const match=mode==='lesson'?selectedLesson:mode==='topicUnit'?(targetLessons.length===1?targetLessons[0]:null):(lessonKey?db.lessons.find(l=>Number(l.grade)===grade&&(!l.subject||l.subject===subject().name)&&chapterRomanOnly(l.chapter)===chapterKey&&lessonNumberOnly(l.lesson)===lessonKey):null);
        const answerCell=cellAt(cells,['đáp án tn','đáp án'],8),answerHtmlRaw=answerCell?.innerHTML||'',answerRaw=textAt(cells,['đáp án tn','đáp án'],8);
        const answerHtml=typeCode==='ĐS'?expandTfHtml(answerRaw):answerHtmlRaw;
        const answer=typeCode==='ĐS'?compactTrueFalseAnswer(answerRaw):answerRaw;
        const solutionCell=cellAt(cells,['lời giải tl','lời giải','lược giải'],9),noteCell=cellAt(cells,['ghi chú','hướng dẫn chấm'],11);
        const solutionHtml=solutionCell?.innerHTML||'',noteHtml=noteCell?.innerHTML||'';
        const solution=textAt(cells,['lời giải tl','lời giải','lược giải'],9),note=textAt(cells,['ghi chú','hướng dẫn chấm'],11);
        const parsed=parsePointVi(textAt(cells,['điểm','thang điểm'],10)),configured=subject().types.find(t=>normalizeQuestionType(t.name)===type)?.scoring?.points;
        const score=Number.isFinite(parsed)&&parsed>0?parsed:Number(configured??defaultsFor(type||'').points??0);
        const scoringMode=/lũy\s*kế|luy\s*ke/i.test(note)?'cumulative':/điểm\s*theo\s*câu|diem\s*theo\s*cau/i.test(note)?'perQuestion':'';
        if(!questionText&&!questionHtml)return;
        if(mode==='topicUnit'&&!targetYccd){console.warn('Không khớp Chủ đề/Đơn vị kiến thức từ file import:',{grade,topicNo,unitNo,rowIndex});return;}
        pending.push({stt:textAt(cells,['stt'],0)||String(pending.length+1),id:uid(),code:textAt(cells,['mã câu'],1),grade,chapter:match?.chapter||chapterNeedle,chapterRoman:chapterKey,lesson:match?.lesson||(lessonKey?`Bài ${lessonKey}`:''),lessonNo:lessonKey,lessonId:match?.id||'',topicNo:mode==='topicUnit'?topicNo:'',topic:targetYccd?.topic||'',unitNo:mode==='topicUnit'?unitNo:0,unit:targetYccd?.unit||'',yccdId:targetYccd?.id||'',type,typeCode,typeShort:typeCode,level,levelCode,levelShort:levelCode,text:questionText,questionHtml,options,answer,answerHtml,solution,solutionHtml,note,noteHtml,markingGuide:note,score,scoringMode,sourceFile:r.name,sourceDocxId:null,mathHandling:r.mathHandling||{keepMathType:true,keepEquation:true}});
      });
      if(!pending.length)return toast(`Không nhận diện được dòng câu hỏi hợp lệ trong ${r.name}. Kiểm tra 12 cột theo mẫu.`);
      const sourceDocxId=storeImportedDocx(r,'bank-import');pending.forEach(q=>q.sourceDocxId=sourceDocxId);
      window.__bankImportPending=pending;window.__bankImportMeta={sourceName:r.name,context:{chapter,lessonId,grade:ctxGrade,mode,yccdId:topicContext?.yccdId||'',topicNo:topicContext?.topicNo||'',unitNo:topicContext?.unitNo||0,global:!!topicContext?.global},subject:subject().name};
      const types=[['Chưa nhận dạng',''],['TN4 – Nhiều lựa chọn','TN4'],['ĐS – Đúng/Sai','ĐS'],['TLN – Trả lời ngắn','TLN'],['TL – Tự luận','TL'],['GC – Ghép cột','GC'],['SX – Sắp xếp','SX']],levels=[['Chưa nhận dạng',''],['B – Biết','B'],['H – Hiểu','H'],['VC – Vận dụng','VC']];
      const typeSelect=(i,q)=>`<select id="ibType${i}">${types.map(([v,c])=>`<option value="${c}" ${q.typeCode===c?'selected':''}>${v}</option>`).join('')}</select>`;
      const levelSelect=(i,q)=>`<select id="ibLevel${i}">${levels.map(([label,v])=>`<option value="${v}" ${q.levelCode===v?'selected':''}>${label}</option>`).join('')}</select>`;
      const preview=(i,field,q)=>`<div class="bank-rich-preview" id="ib${field}Preview${i}">${q[field]||'<span class="muted">Chưa có nội dung</span>'}</div><button type="button" class="small" onclick="MEP32_editImportField(${i},'${field}')">Sửa bằng trình soạn thảo</button>`;
      const notice=mode==='lesson'?`Thêm trực tiếp vào Bài <b>${esc(selectedLesson.lesson)}</b> – ${esc(selectedLesson.chapter)}, Khối ${ctxGrade}. Bỏ qua Khối/Chương/Bài trong file.`:mode==='chapter'?`Thêm trực tiếp vào Chương <b>${esc(chapter)}</b>, Khối ${ctxGrade}. Bỏ qua Khối/Chương; cột Bài trong file xác định bài đích.`:mode==='topicUnit'?`Nhập theo Chủ đề <b>${esc(topicContext?.topicNo||'đọc trong file')}</b> / Đơn vị kiến thức <b>${esc(topicContext?.unitNo||'đọc trong file')}</b>. Câu hỏi được gắn vào YCCĐ tìm thấy; bài học chỉ được điền khi YCCĐ có đúng một bài liên kết.`:'Nhập toàn cục: dùng Khối, Chương, Bài trong file.';
      const colA=mode==='topicUnit'?'Chủ đề':'Chương',colB=mode==='topicUnit'?'Đơn vị':'Bài học';
      openModal('Xem trước và chỉnh sửa câu hỏi import',`<p>Đã đọc <b>${pending.length}</b> dòng từ <b>${esc(r.name)}</b>. Chuẩn 12 cột. Dạng câu hoặc mức độ không nhận dạng được sẽ để trống để giáo viên chọn.</p><div class="notice">${notice}</div><div class="tablewrap" style="max-height:58vh;overflow:auto"><table style="min-width:2100px"><thead><tr><th>STT</th><th>Mã câu</th><th>Khối</th><th>${colA}</th><th>${colB}</th><th>Dạng câu</th><th>Mức độ</th><th>Nội dung câu hỏi</th><th>Đáp án TN</th><th>Lời giải TL</th><th>Điểm</th><th>Ghi chú</th></tr></thead><tbody>${pending.map((q,i)=>`<tr><td>${esc(q.stt)}</td><td><input id="ibCode${i}" value="${esc(q.code)}" placeholder="Tự sinh" style="width:110px"></td><td><input id="ibGrade${i}" value="${ctxGrade||q.grade||''}" ${(mode!=='global'&&!(mode==='topicUnit'&&topicContext?.global))?'disabled':''} style="width:52px"></td><td><input id="ibChapter${i}" value="${esc(mode==='topicUnit'?(q.topicNo||''):mode==='global'?q.chapterRoman:mode==='chapter'?chapterRomanOnly(chapter):chapterRomanOnly(selectedLesson?.chapter||''))}" ${mode!=='global'?'disabled':''} style="width:75px"></td><td><input id="ibLesson${i}" value="${esc(mode==='topicUnit'?(q.unitNo||''):mode==='lesson'?lessonNumberOnly(selectedLesson.lesson):q.lessonNo||'')}" ${mode==='lesson'?'disabled':''} style="width:75px"></td><td>${typeSelect(i,q)}</td><td>${levelSelect(i,q)}</td><td style="min-width:300px">${preview(i,'questionHtml',q)}</td><td style="min-width:220px">${preview(i,'answerHtml',q)}</td><td style="min-width:260px">${preview(i,'solutionHtml',q)}</td><td><input id="ibScore${i}" value="${formatPointVi(q.score)}" style="width:65px"></td><td style="min-width:260px">${preview(i,'noteHtml',q)}<select id="ibTfMode${i}" style="${q.typeCode==='ĐS'?'':'display:none'}"><option value="">Chọn cách chấm</option><option value="perQuestion" ${q.scoringMode==='perQuestion'?'selected':''}>Điểm theo câu</option><option value="cumulative" ${q.scoringMode==='cumulative'?'selected':''}>Điểm theo lũy kế</option></select></td></tr>`).join('')}</tbody></table></div><div class="toolbar"><button class="primary" onclick="MEP32_confirmImportBank()">Lưu các câu đã duyệt</button><button onclick="closeModal()">Hủy</button></div>`);
      pending.forEach((q,i)=>$('ibType'+i)?.addEventListener('change',()=>{$('ibTfMode'+i).style.display=$('ibType'+i).value==='ĐS'?'':'none';}));
      mathRender($('modalBody'));
      if(r.equations?.total)toast(`DOCX có ${r.equations.omml||0} Equation và ${r.equations.mathType||0} MathType. Các công thức không thể chuyển an toàn sẽ được giữ trong DOCX nguồn/ảnh fallback và cần rà soát trước khi lưu.`);
    }catch(e){toast('Import ngân hàng thất bại: '+e.message);}
  }
  function editImportField(index,field){
    const q=window.__bankImportPending?.[index];if(!q)return;
    const title={questionHtml:'Nội dung câu hỏi',answerHtml:'Đáp án trắc nghiệm',solutionHtml:'Lời giải tự luận',noteHtml:'Ghi chú / Hướng dẫn chấm'}[field]||'Nội dung';
    openRichEditor('Chỉnh sửa '+title,q[field]||'<p></p>',html=>{q[field]=html;const d=new DOMParser().parseFromString(html,'text/html'),plain=d.body.innerText||d.body.textContent||'';if(field==='questionHtml'){q.text=plain;q.options=['A','B','C','D'].map(l=>{const el=[...d.body.querySelectorAll('p,li')].find(x=>new RegExp('^\\s*'+l+'[.、)]\\s*','i').test(x.innerText||x.textContent||''));return el?(el.innerText||el.textContent||'').replace(new RegExp('^\\s*'+l+'[.、)]\\s*','i'),'').trim():'';});}else if(field==='answerHtml')q.answer=plain;else if(field==='solutionHtml')q.solution=plain;else if(field==='noteHtml'){q.note=plain;q.markingGuide=plain;}const preview=$('ib'+field+'Preview'+index);if(preview){preview.innerHTML=html||'<span class="muted">Chưa có nội dung</span>';mathRender(preview);}}, {label:title});
  }

  function confirmImportBank(){
    const pending=window.__bankImportPending||[],meta=window.__bankImportMeta||{};if(!pending.length)return toast('Không có dòng chờ lưu.');
    const taken=new Set(db.bank.map(q=>String(q.code||'').trim().toLocaleUpperCase('vi')).filter(Boolean)),records=[],ctx=meta.context||{};
    const makeCode=(type,grade,chapter,lesson)=>{const roman=chapterRomanOnly(chapter),no=lessonNumberOnly(lesson);if(!roman||!/^[IVXLCDM]+$/i.test(roman)||!/^[0-9]+$/.test(no))throw new Error('Mã tự động cần Chương La Mã và số Bài.');const prefix=`${questionTypeShort(type)}-${grade}-${roman}-${no}`;let n=1,code;do{code=`${prefix}-${String(n++).padStart(3,'0')}`}while(taken.has(code.toLocaleUpperCase('vi')));taken.add(code.toLocaleUpperCase('vi'));return code;};
    const resolved=[];
    for(let i=0;i<pending.length;i++){
      const q=pending[i],typeCode=String($('ibType'+i)?.value||q.typeCode||'').trim();if(!typeCode)return toast(`Dòng ${i+1}: chưa nhận dạng được dạng câu. Hãy chọn TN4, ĐS, TLN, TL, GC hoặc SX.`);
      const type=normalizeQuestionType(typeCode),levelCode=String($('ibLevel'+i)?.value||q.levelCode||'').trim(),level=levelCode?normalizeQuestionLevel(levelCode):'';
      const grade=Number(ctx.mode==='global'||(ctx.mode==='topicUnit'&&ctx.global)?$('ibGrade'+i)?.value:(ctx.grade||q.grade));
      const topicNo=ctx.mode==='topicUnit'?(ctx.topicNo||q.topicNo):'';const unitNo=ctx.mode==='topicUnit'?(Number(ctx.unitNo||q.unitNo)||0):0;
      const yccdTarget=ctx.mode==='topicUnit'?((ctx.yccdId||q.yccdId)?db.yccds.find(y=>y.id===(ctx.yccdId||q.yccdId)&&Number(y.grade)===grade&&(!y.subject||y.subject===subject().name)):bankYccdByTopicUnit(grade,topicNo,unitNo)):null;
      const chapter=ctx.mode==='lesson'?db.lessons.find(l=>l.id===ctx.lessonId)?.chapter:ctx.mode==='chapter'?ctx.chapter:ctx.mode==='topicUnit'?(q.chapter||''):chapterRomanOnly($('ibChapter'+i)?.value||q.chapter);
      const lesson=ctx.mode==='lesson'?db.lessons.find(l=>l.id===ctx.lessonId)?.lesson:ctx.mode==='topicUnit'?(q.lesson||q.unit||''):($('ibLesson'+i)?.value||q.lesson),no=ctx.mode==='topicUnit'?String(unitNo):lessonNumberOnly(lesson),roman=ctx.mode==='topicUnit'?String(topicNo):chapterRomanOnly(chapter);
      const match=ctx.mode==='lesson'?db.lessons.find(l=>l.id===ctx.lessonId):ctx.mode==='topicUnit'?(q.lessonId?db.lessons.find(l=>l.id===q.lessonId):null):db.lessons.find(l=>Number(l.grade)===grade&&(!l.subject||l.subject===subject().name)&&chapterRomanOnly(l.chapter)===roman&&lessonNumberOnly(l.lesson)===no);
      if(!Number.isInteger(grade)||grade<6||grade>9)return toast(`Dòng ${i+1}: khối phải là 6, 7, 8 hoặc 9.`);
      if(ctx.mode==='topicUnit'&&!yccdTarget)return toast(`Dòng ${i+1}: chưa khớp được Chủ đề/Đơn vị kiến thức trong cây YCCĐ. Hãy kiểm tra số thứ tự trong mẫu 2.`);
      if(ctx.mode!=='topicUnit'&&!match)return toast(`Dòng ${i+1}: chưa khớp được Chương/Bài trong cây chương trình.`);
      const html=q.questionHtml||'';const text=plainFromHtml(html).trim();if(!text)return toast(`Dòng ${i+1}: thiếu nội dung câu hỏi.`);
      const score=parsePointVi($('ibScore'+i)?.value);if(!Number.isFinite(score)||score<0)return toast(`Dòng ${i+1}: điểm không hợp lệ.`);
      const manual=String($('ibCode'+i)?.value||'').trim();if(manual){const key=manual.toLocaleUpperCase('vi');if(taken.has(key))return toast(`Dòng ${i+1}: mã câu “${manual}” bị trùng. Hãy đổi mã hoặc để trống để tự sinh.`);taken.add(key);}
      let scoringMode=$('ibTfMode'+i)?.value||q.scoringMode||'';const answer=plainFromHtml(q.answerHtml||'').trim();
      if(typeCode==='ĐS'){
        const ans=compactTrueFalseAnswer(answer);if(!/^[ĐS]{4}$/.test(ans))return toast(`Dòng ${i+1}: đáp án Đ/S phải có đúng 4 ký tự theo a, b, c, d.`);
        if(!scoringMode)return toast(`Dòng ${i+1}: chọn Điểm theo câu hoặc Điểm theo lũy kế trong Ghi chú.`);
      }
      const solution=plainFromHtml(q.solutionHtml||'').trim(),noteRaw=plainFromHtml(q.noteHtml||'').trim();
      if(typeCode==='TL'&&!noteRaw)return toast(`Dòng ${i+1}: câu tự luận cần hướng dẫn chấm ở cột Ghi chú.`);
      resolved.push({q,grade,type,typeCode,level,chapter,lesson,match,yccdTarget,topicNo,unitNo,score,manual,scoringMode,answer,solution,noteRaw});
    }
    for(let i=0;i<resolved.length;i++){
      const {q,grade,type,typeCode,level,chapter,lesson,match,yccdTarget,topicNo,unitNo,score,manual,scoringMode,answer,solution,noteRaw}=resolved[i];
      const note=typeCode==='ĐS'?`${noteRaw.replace(/cho\s*điểm\s*theo\s*(câu|lũy\s*kế)/ig,'').trim()} ${scoringMode==='cumulative'?'Cho điểm theo lũy kế':'Cho điểm theo câu'}`.trim():noteRaw;
      let code=manual;
      if(!code&&ctx.mode==='topicUnit'){
        const prefix=`${questionTypeShort(type)}-${grade}-${String(topicNo).toUpperCase()}-${unitNo}`;let n=1;do{code=`${prefix}-${String(n++).padStart(3,'0')}`}while(taken.has(code.toLocaleUpperCase('vi')));
      }else if(!code)code=makeCode(type,grade,chapter,lesson);
      if(taken.has(code.toLocaleUpperCase('vi')))return toast(`Dòng ${i+1}: mã câu “${code}” bị trùng.`);taken.add(code.toLocaleUpperCase('vi'));
      const d=new DOMParser().parseFromString(q.questionHtml||'','text/html');const options=['A','B','C','D'].map(letter=>{const el=[...d.body.querySelectorAll('p,li')].find(x=>new RegExp('^\\s*'+letter+'[.、)]\\s*','i').test(x.innerText||x.textContent||''));return el?(el.innerText||el.textContent||'').replace(new RegExp('^\\s*'+letter+'[.、)]\\s*','i'),'').trim():'';});
      let questionText=plainFromHtml(q.questionHtml||'').trim();if(options.some(Boolean)){questionText=questionText.split(/\r?\n/).filter(line=>!/^\s*[A-D][.、)]\s*/i.test(line)).join('\n').trim();}
      const linkedLesson=match||null;
      records.push({...q,id:uid(),subject:subject().name,matrixId:val('bankMatrix')||'',code,codeShort:typeCode,grade,chapter:linkedLesson?.chapter||chapter||'',chapterShort:ctx.mode==='topicUnit'?String(topicNo).toUpperCase():chapterRomanOnly(linkedLesson?.chapter||chapter),lesson:linkedLesson?.lesson||lesson||'',lessonShort:ctx.mode==='topicUnit'?String(unitNo):lessonNumberOnly(linkedLesson?.lesson||lesson),lessonId:linkedLesson?.id||'',topicNo:ctx.mode==='topicUnit'?String(topicNo).toUpperCase():'',topic:yccdTarget?.topic||q.topic||'',unitNo:ctx.mode==='topicUnit'?Number(unitNo):Number(q.unitNo||0),unit:yccdTarget?.unit||q.unit||'',yccdId:yccdTarget?.id||q.yccdId||'',type,typeShort:typeCode,level,levelShort:levelCode,text:questionText,questionHtml:q.questionHtml,options,answer:typeCode==='ĐS'?compactTrueFalseAnswer(answer):answer,answerHtml:q.answerHtml,solution,solutionHtml:q.solutionHtml,note,noteHtml:q.noteHtml,markingGuide:note,scoringMode,score,created:new Date().toISOString()});
    }
    db.bank.push(...records);saveDB();window.__bankImportPending=null;window.__bankImportMeta=null;closeModal();renderBank();renderBankTreeEnhanced();toast(`Đã lưu ${records.length} câu hỏi từ ${meta.sourceName||'DOCX'} sau khi duyệt.`);
  }

  function editBankForChapter(chapter,grade=val('bankGrade'),book=''){const items=db.bank.filter(q=>q.chapter===chapter&&(!q.subject||q.subject===subject().name)&&(!grade||grade==='all'||Number(q.grade)===Number(grade))&&(!book||q.book===book));if(!items.length)return toast('Chương này chưa có câu hỏi.');openModal('Câu hỏi trong '+chapter,items.map(q=>`<div class="question-card"><b>${esc(q.code)}</b> · ${esc(q.lesson||'')} · ${esc(q.type)} · ${esc(q.level)}<p>${esc(q.text)}</p><div class="toolbar"><button onclick="MEP32_editQuestion('${q.id}')">Sửa</button><button class="danger" onclick="MEP32_deleteQuestion('${q.id}')">Xóa</button></div></div>`).join(''));}
  function deleteBankForChapter(chapter,grade=val('bankGrade'),book=''){const match=q=>q.chapter===chapter&&(!q.subject||q.subject===subject().name)&&(!grade||grade==='all'||Number(q.grade)===Number(grade))&&(!book||q.book===book);const n=db.bank.filter(match).length;if(!n)return toast('Chương chưa có câu hỏi.');if(!confirm(`Xóa ${n} câu hỏi của ${chapter}?`))return;db.bank=db.bank.filter(q=>!match(q));saveDB();renderBank();renderBankTreeEnhanced();}
  function deleteQuestionEnhanced(id){if(!confirm('Xóa câu hỏi khỏi ngân hàng?'))return;db.bank=db.bank.filter(q=>q.id!==id);saveDB();renderBank();renderBankTreeEnhanced();}
  function editBankForLesson(lessonId){const l=db.lessons.find(x=>x.id===lessonId);const items=db.bank.filter(q=>(!q.subject||q.subject===subject().name)&&(q.lessonId===lessonId||(!q.lessonId&&q.lesson===l?.lesson)));if(!items.length)return toast('Bài này chưa có câu hỏi. Dùng nút Thêm để import tệp DOCX.');openModal('Câu hỏi của '+l.lesson,items.map(q=>`<div class="question-card"><b>${esc(q.code)}</b> · ${esc(q.type)} · ${esc(q.level)}<p>${esc(q.text)}</p><div class="toolbar"><button onclick="MEP32_editQuestion('${q.id}')">Sửa</button><button class="danger" onclick="MEP32_deleteQuestion('${q.id}');MEP32_closeAndRefreshBank()">Xóa</button></div></div>`).join(''));}
  function editQuestion(id){const existing=db.bank.find(x=>x.id===id);const ctx=window.__MEP32_newBankContext||{};const isNew=!existing;const q=existing||{code:'',type:'Trắc nghiệm nhiều lựa chọn',level:'Biết',score:0,text:'',answer:'',solution:'',note:'',options:[],...ctx};openModal(isNew?'Thêm câu hỏi vào ngân hàng':'Chỉnh sửa câu hỏi',`<div class="grid g3"><div><label>Mã câu</label><input id="mep32QCode" value="${esc(q.code)}"></div><div><label>Dạng câu</label><input id="mep32QType" value="${esc(q.type)}"></div><div><label>Mức độ</label><select id="mep32QLevel"><option ${q.level==='Biết'?'selected':''}>Biết</option><option ${q.level==='Hiểu'?'selected':''}>Hiểu</option><option ${q.level==='Vận dụng'?'selected':''}>Vận dụng</option></select></div></div><label>Nội dung câu hỏi và các phương án (có thể dán ảnh)</label>${editorToolbar('mep32QuestionEditor')}<div id="mep32QuestionEditor" class="rich-editor" contenteditable="true">${q.questionHtml||`<p>${esc(q.text)}</p>${(q.options||[]).map((v,i)=>v?`<p>${'ABCD'[i]}. ${esc(v)}</p>`:'').join('')}`}</div><label>Đáp án (có thể nhập công thức / dán ảnh)</label>${editorToolbar('mep32AnswerEditor')}<div id="mep32AnswerEditor" class="rich-editor" contenteditable="true">${q.answerHtml||`<p>${esc(q.answer||'')}</p>`}</div><label>Lời giải chi tiết</label>${editorToolbar('mep32SolutionEditor')}<div id="mep32SolutionEditor" class="rich-editor" contenteditable="true">${q.solutionHtml||`<p>${esc(q.solution||'')}</p>`}</div><label>Ghi chú / Hướng dẫn chấm</label>${editorToolbar('mep32NoteEditor')}<div id="mep32NoteEditor" class="rich-editor" contenteditable="true">${q.noteHtml||`<p>${esc(q.note||q.markingGuide||'')}</p>`}</div><label>Điểm</label><input id="mep32QScore" type="number" min="0" step="0.025" value="${q.score}"><div class="toolbar"><button class="primary" onclick="MEP32_saveQuestion('${id}')">Lưu câu hỏi</button><button onclick="closeModal()">Hủy</button></div>`);window.MEP32_activeEditable='mep32QuestionEditor';$('mep32QuestionEditor').focus();}
  function addBankQuestionAtContext(context={}){
    window.__MEP32_newBankContext={...context,subject:context.subject||subject().name,grade:Number(context.grade||val('bankGrade')||val('mxGrade')||6)};
    editQuestion('');
  }
  function saveQuestion(id){
    const old=db.bank.find(x=>x.id===id),ctx=window.__MEP32_newBankContext||{},isNew=!old;
    let q=old||{id:uid(),subject:ctx.subject||subject().name,grade:Number(ctx.grade||6),created:new Date().toISOString(),...ctx};
    const html=$('mep32QuestionEditor').innerHTML,code=$('mep32QCode').value.trim(),type=$('mep32QType').value.trim(),level=$('mep32QLevel').value;
    const text=plainFromHtml(html);if(!text)return toast('Nhập nội dung câu hỏi trước khi lưu.');
    const duplicate=db.bank.find(x=>x.id!==q.id&&String(x.code||'').toLocaleUpperCase('vi')===code.toLocaleUpperCase('vi')&&code);if(duplicate)return toast('Mã câu đã tồn tại. Hãy đổi mã câu.');
    q.code=code;q.type=type;q.level=level;q.questionHtml=html;q.text=text;q.answerHtml=$('mep32AnswerEditor').innerHTML;q.answer=plainFromHtml(q.answerHtml);q.solutionHtml=$('mep32SolutionEditor').innerHTML;q.solution=plainFromHtml(q.solutionHtml);q.noteHtml=$('mep32NoteEditor').innerHTML;q.note=plainFromHtml(q.noteHtml);q.markingGuide=q.note;q.scoringMode=/lũy\s*kế|luy\s*ke/i.test(q.note)?'cumulative':/điểm\s*theo\s*câu|diem\s*theo\s*cau/i.test(q.note)?'perQuestion':q.scoringMode;q.score=Number($('mep32QScore').value)||0;
    q.subject=ctx.subject||q.subject||subject().name;q.grade=Number(ctx.grade||q.grade||6);q.chapter=ctx.chapter||q.chapter||'';q.lesson=ctx.lesson||q.lesson||'';q.lessonId=ctx.lessonId||q.lessonId||'';q.book=ctx.book||q.book||'';q.topic=ctx.topic||q.topic||'';q.topicNo=ctx.topicNo||q.topicNo||'';q.unit=ctx.unit||q.unit||'';q.unitNo=Number(ctx.unitNo||q.unitNo||0);q.yccdId=ctx.yccdId||q.yccdId||'';
    if(!q.code){
      const taken=new Set(db.bank.filter(x=>x.id!==q.id).map(x=>String(x.code||'').trim().toLocaleUpperCase('vi')).filter(Boolean));
      const typeCode=questionTypeShort(type);
      let prefix='';
      if(ctx.topicNo){
        prefix=`${typeCode}-${q.grade}-T${String(ctx.topicNo).padStart(2,'0')}-U${String(q.unitNo||0).padStart(2,'0')}`;
      }else if(ctx.contextType==='chapter'){
        const roman=chapterRomanOnly(q.chapter);
        if(!roman)return toast('Không thể tự tạo mã câu tại Chương: tên Chương cần có số La Mã.');
        prefix=`${typeCode}-${q.grade}-${roman}-C`;
      }else{
        try{q.code=makeAutoQuestionCode(type,q.grade,q.chapter,q.lesson,db.bank.filter(x=>x.id!==q.id));}
        catch(e){return toast(`Không thể tự tạo mã câu: ${e.message}`);}
      }
      if(prefix){let serial=1;do{q.code=`${prefix}-${String(serial++).padStart(3,'0')}`}while(taken.has(q.code.toLocaleUpperCase('vi')));}
    }

    if(isNew)db.bank.push(q);saveDB();delete window.__MEP32_newBankContext;closeModal();renderBank();renderBankTreeEnhanced();toast(isNew?'Đã thêm câu hỏi vào đúng thư mục ngân hàng.':'Đã cập nhật câu hỏi.');
  }
  function deleteBankForLesson(id){const l=db.lessons.find(x=>x.id===id);const ids=db.bank.filter(q=>(!q.subject||q.subject===subject().name)&&(q.lessonId===id||(!q.lessonId&&q.lesson===l?.lesson))).map(q=>q.id);if(!ids.length)return toast('Không có câu hỏi cần xóa.');if(!confirm(`Xóa ${ids.length} câu hỏi gắn với bài “${l?.lesson}”?`))return;db.bank=db.bank.filter(q=>!ids.includes(q.id));saveDB();renderBank();renderBankTreeEnhanced();}
  function closeAndRefreshBank(){closeModal();renderBank();renderBankTreeEnhanced();}

  // Prefix + generated numeric block + sequential numeric suffix. The suffix field is a length, not literal text.
  function generateCodesEnhanced(){
    const n=Math.max(1,Math.min(50,Number(val('shCount')||4))),suffixLen=Math.max(1,Math.min(6,Number(val('shSuffixLen')||2))),prefix=String(val('shPrefixText')||'T9').trim().toUpperCase(),limit=10**suffixLen;
    if(!prefix)return toast('Nhập tiền tố mã đề, ví dụ T9.');
    db.codeSequences||={};const seqKey=`${prefix}|${suffixLen}`;
    const usedCodes=(db.exams||[]).flatMap(e=>[e.code,e.shuffleCode]).filter(Boolean).map(x=>String(x).trim().toUpperCase());
    const savedMax=usedCodes.reduce((max,code)=>{if(!code.startsWith(prefix))return max;const suffix=code.slice(prefix.length);return new RegExp(`^\\d{${suffixLen}}$`).test(suffix)?Math.max(max,Number(suffix)):max;},Number(db.codeSequences[seqKey]||0));
    const start=savedMax+1,last=start+n-1;
    if(last>limit-1)return toast(`Hậu tố ${suffixLen} chữ số chỉ tạo được ${limit} mã. Đã dùng đến ${savedMax}; hãy tăng độ dài hậu tố.`);
    const codes=Array.from({length:n},(_,i)=>prefix+String(start+i).padStart(suffixLen,'0'));
    const all=new Set(usedCodes);for(const code of codes){if(all.has(code))return toast(`Mã đề ${code} đã tồn tại. Chưa tạo mã; hãy đổi tiền tố hoặc tăng độ dài hậu tố.`);all.add(code);}
    db.codeSequences[seqKey]=last;db.shuffleCodes=codes;db.shuffleCodesFresh=true;renderCodesEnhanced();saveDB();const p=$('mep32CodePreview');if(p)p.textContent=`Tiền tố ${prefix} · hậu tố ${suffixLen} chữ số · dãy mã: `+codes.join(' · ');
  }
  function renderCodesEnhanced(){ $('codeInputs').innerHTML=(db.shuffleCodes||[]).map((c,i)=>`<div class="field"><label>Mã đề ${i+1}</label><input value="${esc(c)}" onchange="db.shuffleCodes[${i}]=this.value;saveDB()"></div>`).join('');const p=$('mep32CodePreview');if(p)p.textContent=db.shuffleCodes?.length?'Xem trước: '+db.shuffleCodes.slice(0,3).join(' · '):'Chưa tạo mã đề.'; }

  // Rich preview. LaTeX source is never overwritten by the rendered visual output.
  function previewEditor(){const ed=$('mep32Editor'),pv=$('mep32MathPreview');if(!ed||!pv)return;pv.innerHTML=ed.innerHTML;mathRender(pv);}
  function saveEditor(){if(typeof window.MEP32_pendingSave!=='function')return;const html=$('mep32Editor')?.innerHTML||'';const fn=window.MEP32_pendingSave;window.MEP32_pendingSave=null;fn(html);}
  function activeEditor(id){const target=$(id||window.MEP33_activeEditable||window.MEP32_activeEditable||'mep32Editor');if(target){window.MEP32_activeEditable=target.id;window.MEP33_activeEditable=target.id;}return target;}
  function saveEditorRange(id){const target=activeEditor(id);if(!target)return;const sel=window.getSelection();if(sel&&sel.rangeCount){const r=sel.getRangeAt(0);if(target.contains(r.commonAncestorContainer))window.MEP33_savedRange={id:target.id,range:r.cloneRange()};}}
  function restoreEditorRange(target){if(!target)return;target.focus();const saved=window.MEP33_savedRange;if(!saved||saved.id!==target.id)return;try{const sel=window.getSelection();sel.removeAllRanges();sel.addRange(saved.range);}catch{}}
  function insertHtmlAtSavedRange(target,html){if(!target)return;restoreEditorRange(target);const sel=window.getSelection();if(sel&&sel.rangeCount&&target.contains(sel.getRangeAt(0).commonAncestorContainer)){const range=sel.getRangeAt(0);range.deleteContents();const box=document.createElement('div');box.innerHTML=html;const frag=document.createDocumentFragment();let last=null;while(box.firstChild){last=box.firstChild;frag.appendChild(last);}range.insertNode(frag);if(last){range.setStartAfter(last);range.collapse(true);sel.removeAllRanges();sel.addRange(range);}}else target.insertAdjacentHTML('beforeend',html);target.dispatchEvent(new Event('input',{bubbles:true}));saveEditorRange(target.id);}
  function cmd(command,id){const target=activeEditor(id);restoreEditorRange(target);document.execCommand(command,false,null);target?.dispatchEvent(new Event('input',{bubbles:true}));saveEditorRange(id);}
  function insertMath(id){
    const target=activeEditor(id);if(!target)return;saveEditorRange(id);document.getElementById('mep33MathDialog')?.remove();
    const box=document.createElement('div');box.id='mep33MathDialog';box.className='mep33-math-dialog';
    box.innerHTML=`<div class=\"mep33-math-card\"><h3>Chèn công thức toán (LaTeX)</h3><p class=\"small muted\">Nhập LaTeX chuẩn, không cần dấu $. Ví dụ: \\frac{a}{b}, \\sqrt{x}, \\widehat{ABC}, AB\\parallel CD. Có thể dùng \\begin{cases}...\\end{cases} cho hệ phương trình.</p><textarea id=\"mep33MathSource\" rows=3 spellcheck=\"false\">\\frac{a}{b}</textarea><div class=\"mep33-math-preview\"><b>Xem trước:</b><div id=\"mep33MathPreview\">\\(\\frac{a}{b}\\)</div></div><div class=\"toolbar\"><button class=\"primary\" type=\"button\" onclick=\"MEP33_confirmMath('${target.id}')\">Chèn công thức</button><button type=\"button\" onclick=\"MEP33_cancelMath()\">Hủy</button></div></div>`;
    document.body.appendChild(box);const src=$('mep33MathSource'),pv=$('mep33MathPreview');src.addEventListener('input',()=>{pv.textContent='\\('+src.value+'\\)';mathRender(pv);});src.focus();src.select();mathRender(pv);
  }
  function confirmMath(id){const target=activeEditor(id);const formula=$('mep33MathSource')?.value?.trim();if(!target||!formula)return toast('Nhập công thức LaTeX trước khi chèn.');insertHtmlAtSavedRange(target,`<span class=\"latex-inline\">\\(${formula}\\)</span>`);document.getElementById('mep33MathDialog')?.remove();mathRender(target);}
  function cancelMath(){document.getElementById('mep33MathDialog')?.remove();}
  function insertTableEditor(id){const target=activeEditor(id);if(!target)return;saveEditorRange(id);const v=prompt('Số hàng và số cột, ví dụ 2x3:','2x2');if(!v)return;const m=v.match(/^\s*(\d{1,2})\s*[x×]\s*(\d{1,2})\s*$/i);if(!m)return toast('Nhập theo dạng 2x3.');const nr=Math.min(15,Math.max(1,+m[1])),nc=Math.min(10,Math.max(1,+m[2]));let h='<table style="border-collapse:collapse;width:100%"><tbody>';for(let i=0;i<nr;i++){h+='<tr>';for(let j=0;j<nc;j++)h+='<td style="border:1px solid #777;padding:6px">&nbsp;</td>';h+='</tr>';}h+='</tbody></table><p></p>';insertHtmlAtSavedRange(target,h);}
  function pickImage(id){saveEditorRange(id);$(String(id||window.MEP33_activeEditable||'mep32Editor')+'ImagePick')?.click();}
  function addImage(input,id){const f=input.files?.[0];if(!f)return;const target=activeEditor(id);const rd=new FileReader();rd.onload=()=>{insertHtmlAtSavedRange(target,`<img src="${rd.result}" style="max-width:100%;height:auto">`);input.value='';};rd.readAsDataURL(f);}
  function matrixSpecTableExport(){const m=db.matrices.find(x=>x.id===val('specMatrix'))||currentMatrix();if(!m)return toast('Chọn ma trận.');return exportSpecEnhanced();}

  function viewYccd(id,index){const y=db.yccds.find(x=>x.id===id);const req=y?.requirements?.[index];if(req===undefined)return;openModal('Xem yêu cầu cần đạt',`<div>${y.strand?`<p><b>Mạch kiến thức:</b> ${esc(y.strand)}</p>`:''}<p><b>Chủ đề:</b> ${esc(y.topic||'')}</p><p><b>Nội dung:</b> ${esc(y.unit||'')}</p><div class="preview math-preview">${esc(req)}</div><button onclick="MEP32_editBullet('${id}',${index})">Sửa ý này</button></div>`);mathRender($('modalBody'));}
  function resetMxTree(){selectAllMx(false);const m=currentMatrix();if(m){m.selectedYccdItems=[];m.selectedYccd=[];saveDB();}renderMxTreeEnhanced();$('mxConfigTree')?.querySelectorAll('details').forEach(d=>{d.open=false;});toast('Đã bỏ các dấu chọn đã lưu và thu gọn cây về các mục gốc.');}
  function selectSubjectEnhanced(){db.currentSubject=val('subjectSelect');const next=db.matrices.find(m=>m.subject===subject().name);currentMatrixId=next?.id||null;db.lastOpenedMatrixId=next?.id||null;saveDB();fillAll();renderAll();renderMxTreeEnhanced();renderBankTreeEnhanced();if(next)loadMatrixEnhanced(next.id);}
  function init(){
    // Data migration: additive and idempotent. Never remove user-owned records.
    db.version=(typeof APP_VERSION!=='undefined'?APP_VERSION:'3.8.0');ensureChapters();ensureYccdLinks();ensureYccdHierarchy();db.subjects.forEach(ensureSubjectScoring);
    db.yccds.forEach(y=>{y.requirements||=[];y.lessonLinks||=(y.lessonLink?[y.lessonLink]:[]);});
    db.matrices.forEach(m=>(m.rows||[]).forEach(r=>{const y=db.yccds.find(x=>x.id===r.yccdId);if(y){r.chapter=chapterForYccd(y);r.strand=y.strand||r.strand||'';r.topic=y.topic||r.topic||'';r.baseUnit=r.baseUnit||y.unit;r.lessonIds=lessonsForYccd(y).map(l=>l.id);r.lessonId=y.lessonLink||r.lessonId||'';}}));saveDB();
    // Backfill configured type scores only where there is no saved point configuration.
    db.matrices.forEach(m=>{m.typeDefs||=subject().types.filter(t=>t.enabled).map(t=>t.name);m.rows||=[];m.rows.forEach(r=>{r.types||=[];while(r.types.length<m.typeDefs.length)r.types.push({count:0,items:0,score:0});});});
    configureSubjectUI();
    // Replace old editing side-panels with the cleaner one-tree workspace.
    ['curriculum','yccd'].forEach(id=>{const split=$(id).querySelector('.split');if(split){split.style.gridTemplateColumns='minmax(0,1fr)';const panels=split.querySelectorAll(':scope > .panel');if(panels[1])panels[1].classList.add('hidden');}});
    const bankSplit=$('bank').querySelector('.split');if(bankSplit){bankSplit.style.gridTemplateColumns='1fr';bankSplit.querySelectorAll(':scope > .panel').forEach((p,i)=>{if(i>0)p.classList.add('hidden');});}
    // Hide obsolete ratio allocation in matrix setup; question type weights come from subject config.
    if($('mxPct0')){$('mxPct0').closest('.grid')?.classList.add('hidden');$('mxPct0').closest('.grid')?.previousElementSibling?.classList.add('hidden');}
    const sh=$('shuffle')?.querySelector('.panel');if(sh&&!$('shPrefixText')){const fields=sh.querySelector('.grid.g2');if(fields){const box=document.createElement('div');box.className='grid g2';box.innerHTML='<div><label>Tiền tố mã đề</label><input id="shPrefixText" placeholder="Ví dụ: T9"></div><div><label>Độ dài hậu tố (số thứ tự)</label><input id="shSuffixLen" type="number" min="1" max="6" value="2"></div><div class="small muted" id="mep32CodePreview">Ví dụ: T9 + mã ngẫu nhiên + 01, 02, 03...</div>' ;fields.after(box);}}
    if($('bankMatrix'))$('bankMatrix').closest('.panel')?.querySelector('h3')?.replaceChildren(document.createTextNode('Chương trình – chọn bài để nhập ngân hàng câu hỏi'));
    renderSubjectEnhanced();renderCurriculumEnhanced();renderYccdEnhanced();renderMxTreeEnhanced();renderBankTreeEnhanced();
    document.addEventListener('focusin',ev=>{if(ev.target?.classList?.contains('rich-editor')){window.MEP32_activeEditable=ev.target.id;window.MEP33_activeEditable=ev.target.id;saveEditorRange(ev.target.id);}});
    if(!window.MEP33_imagePasteListenerInstalled){
      window.MEP33_imagePasteListenerInstalled=true;
      document.addEventListener('paste',ev=>{
        const ed=ev.target?.closest?.('.rich-editor');if(!ed)return;
        const items=[...(ev.clipboardData?.items||[])];const item=items.find(x=>x.kind==='file'&&x.type.startsWith('image/'));
        const htmlItem=items.find(x=>x.kind==='string'&&x.type==='text/html');
        if(!item){if(htmlItem){const html=ev.clipboardData.getData('text/html')||'';if(/<img\b/i.test(html)){ev.preventDefault();ev.stopImmediatePropagation();saveEditorRange(ed.id);const wrap=document.createElement('div');wrap.innerHTML=html;wrap.querySelectorAll('img').forEach(img=>{if(!img.getAttribute('src')&&!img.getAttribute('data-src'))img.remove();});insertHtmlAtSavedRange(ed,wrap.innerHTML);}}return;}
        ev.preventDefault();ev.stopImmediatePropagation();saveEditorRange(ed.id);
        const f=item.getAsFile();if(!f)return;const sig=[f.name,f.size,f.lastModified].join(':');window.MEP33_recentImagePaste||=new Set();if(window.MEP33_recentImagePaste.has(sig))return;window.MEP33_recentImagePaste.add(sig);
        const rd=new FileReader();rd.onload=()=>{insertHtmlAtSavedRange(ed,`<img src="${rd.result}" style="max-width:100%;height:auto">`);setTimeout(()=>window.MEP33_recentImagePaste?.delete(sig),1200);};rd.onerror=()=>{window.MEP33_recentImagePaste?.delete(sig);toast('Không đọc được ảnh từ clipboard.');};rd.readAsDataURL(f);
      },true);
    }
    if($('mxConfigTree'))$('mxConfigTree').addEventListener('change',syncMxParentChecks);
    if(currentMatrixId&&db.matrices.some(m=>m.id===currentMatrixId)){drawMatrixEnhanced();renderSpecEnhanced();}
    $('appSub').textContent='QUẢN LÝ CHƯƠNG TRÌNH · YCCĐ · MA TRẬN · ĐẶC TẢ · NGÂN HÀNG · ĐỀ THI · V.3.8.0';
    if($('mxPct0'))$('mxPct0').disabled=true;
  }
  return {init,selectSubjectEnhanced,subjectModal,saveSubject,renderSubjectEnhanced,typeSettings,saveTypeSettings,tfMethodChanged,tfDraftInput,renderCurriculumEnhanced,addChapter,addLesson,addLessonAfter,editChapter:(ch)=>openLessonEditor('chapter',null,ch),editLesson:(id)=>openLessonEditor('lesson',id),deleteChapter,deleteLesson,renderYccdEnhanced,ensureYccdHierarchy,unitEditor,saveUnit,saveBullet,editBullet,addBullet,addStrand,saveStrand,addTopic,saveTopic,editStrand,renameStrand,editTopic,renameTopic,deleteStrand,deleteTopic,editUnit,addUnit,deleteUnit,inferLevel,renderMxTreeEnhanced,toggleMxParent,toggleChapter,toggleTopic,toggleUnit,selectAllMx,createMatrixConfigEnhanced,loadMatrixEnhanced,drawMatrixEnhanced,setMatrixCount,setMatrixLevel,editEssayPoints,saveEssayPoints,editQuestionPoints,saveQuestionPoints,saveTopicEdit,renderSpecEnhanced,setCompetency,saveMatrixEnhanced,exportMatrixEnhanced,exportSpecEnhanced,exportMatrixPayload,deleteMatrixRowEnhanced,renderBankTreeEnhanced,importBank,confirmImportBank,editImportField,editBankForLesson,editQuestion,saveQuestion,deleteBankForLesson,editBankForChapter,deleteBankForChapter,deleteQuestionEnhanced,addBankQuestionAtContext,closeAndRefreshBank,generateCodesEnhanced,renderCodesEnhanced,previewEditor,saveEditor,cmd,insertMath,pickImage,addImage,syncMxParentChecks,saveEditorRange,insertTableEditor,viewYccd,resetMxTree,confirmMath,cancelMath};
})();
window.MEP32 = MEP32;
// Functions called from inline UI handlers (kept explicitly on window for Electron's isolated renderer).
window.MEP32_selectSubject=()=>MEP32.selectSubjectEnhanced();window.MEP32_subjectNew=()=>MEP32.subjectModal(false);window.MEP32_subjectEdit=()=>MEP32.subjectModal(true);window.MEP32_saveSubject=x=>MEP32.saveSubject(x);window.MEP32_typeSettings=id=>MEP32.typeSettings(id);window.MEP32_saveTypeSettings=id=>MEP32.saveTypeSettings(id);window.MEP32_tfMethodChanged=mode=>MEP32.tfMethodChanged(mode);window.MEP32_tfDraftInput=()=>MEP32.tfDraftInput();
window.MEP32_addChapter=()=>MEP32.addChapter();window.MEP32_addLesson=ch=>MEP32.addLesson(ch);window.MEP32_addLessonAfter=(ch,id)=>MEP32.addLessonAfter(ch,id);window.MEP32_editChapter=ch=>MEP32.editChapter(ch);window.MEP32_editLesson=id=>MEP32.editLesson(id);window.MEP32_deleteChapter=ch=>MEP32.deleteChapter(ch);window.MEP32_deleteLesson=id=>MEP32.deleteLesson(id);
window.MEP32_editStrand=s=>MEP32.editStrand(s);window.MEP32_renameStrand=s=>MEP32.renameStrand(s);window.MEP32_addStrand=()=>MEP32.addStrand();window.MEP32_saveStrand=()=>MEP32.saveStrand();window.MEP32_addTopic=s=>MEP32.addTopic(s);window.MEP32_saveTopic=s=>MEP32.saveTopic(s);window.MEP32_editTopic=(s,t)=>MEP32.editTopic(s,t);window.MEP32_renameTopic=(s,t)=>MEP32.renameTopic(s,t);window.MEP32_saveTopicEdit=(s,t)=>MEP32.saveTopicEdit(s,t);window.MEP32_deleteStrand=s=>MEP32.deleteStrand(s);window.MEP32_deleteTopic=(s,t)=>MEP32.deleteTopic(s,t);window.MEP32_editUnit=id=>MEP32.editUnit(id);window.MEP32_addUnit=(s,t)=>MEP32.addUnit(s,t);window.MEP32_deleteUnit=id=>MEP32.deleteUnit(id);window.MEP32_saveUnit=id=>MEP32.saveUnit(id);window.MEP32_editBullet=(id,i)=>MEP32.editBullet(id,i);window.MEP32_addBullet=id=>MEP32.addBullet(id);window.MEP32_deleteBullet=(id,i)=>{const y=db.yccds.find(x=>x.id===id);if(!y)return;if(!confirm('Xóa ý YCCĐ này?'))return;y.requirements.splice(i,1);db.matrices.forEach(m=>{m.rows=(m.rows||[]).filter(r=>!(r.yccdId===id&&Number(r.requirementIndex)===i));(m.rows||[]).forEach(r=>{if(r.yccdId===id&&Number(r.requirementIndex)>i)r.requirementIndex=Number(r.requirementIndex)-1;});m.selectedYccdItems=(m.selectedYccdItems||[]).filter(k=>k!==`${id}::${i}`).map(k=>{const [rid,ix]=k.split('::');return rid===id&&Number(ix)>i?`${rid}::${Number(ix)-1}`:k;});});saveDB();MEP32.renderYccdEnhanced();MEP32.renderMxTreeEnhanced();};
window.MEP32_selectAllMx=v=>MEP32.selectAllMx(v);window.MEP32_toggleChapter=(ch,v)=>MEP32.toggleChapter(ch,v);window.MEP32_toggleTopic=(c,t,v)=>MEP32.toggleTopic(c,t,v);window.MEP32_toggleUnit=(id,v)=>MEP32.toggleUnit(id,v);window.MEP32_createMatrix=()=>MEP32.createMatrixConfigEnhanced();window.MEP32_setMatrixCount=(id,ti,v)=>MEP32.setMatrixCount(id,ti,v);window.MEP32_editEssayPoints=(id,ti)=>MEP32.editEssayPoints(id,ti);window.MEP32_saveEssayPoints=(id,ti)=>MEP32.saveEssayPoints(id,ti);window.MEP32_editQuestionPoints=(id,ti)=>MEP32.editQuestionPoints(id,ti);window.MEP32_saveQuestionPoints=(id,ti)=>MEP32.saveQuestionPoints(id,ti);window.MEP32_setMatrixLevel=(id,v)=>MEP32.setMatrixLevel(id,v);window.MEP32_setCompetency=(id,v)=>MEP32.setCompetency(id,v);window.MEP32_deleteMatrixRow=id=>MEP32.deleteMatrixRowEnhanced(id);window.MEP32_addBankQuestionAtContext=ctx=>MEP32.addBankQuestionAtContext(ctx||{});
window.MEP32_importBank=(c,l,g)=>MEP32.importBank(c,l,g);window.MEP32_confirmImportBank=()=>MEP32.confirmImportBank();window.MEP32_editImportField=(i,f)=>MEP32.editImportField(i,f);window.MEP32_editBankForLesson=id=>MEP32.editBankForLesson(id);window.MEP32_editBankForChapter=(ch,g,b)=>MEP32.editBankForChapter(ch,g,b);window.MEP32_deleteBankForChapter=(ch,g,b)=>MEP32.deleteBankForChapter(ch,g,b);window.MEP32_deleteQuestion=id=>MEP32.deleteQuestionEnhanced(id);window.MEP32_editQuestion=id=>MEP32.editQuestion(id);window.MEP32_saveQuestion=id=>MEP32.saveQuestion(id);window.MEP32_deleteBankForLesson=id=>MEP32.deleteBankForLesson(id);window.MEP32_closeAndRefreshBank=()=>MEP32.closeAndRefreshBank();
window.MEP32_generateCodes=()=>MEP32.generateCodesEnhanced();window.MEP32_cmd=(c,id)=>MEP32.cmd(c,id);window.MEP33_saveRange=id=>MEP32.saveEditorRange(id);window.MEP33_insertTable=id=>MEP32.insertTableEditor(id);window.MEP33_confirmMath=id=>MEP32.confirmMath(id);window.MEP33_cancelMath=()=>MEP32.cancelMath();window.MEP33_viewYccd=(id,i)=>MEP32.viewYccd(id,i);window.MEP33_resetMxTree=()=>MEP32.resetMxTree();window.MEP32_insertMath=id=>MEP32.insertMath(id);window.MEP32_pickImage=id=>MEP32.pickImage(id);window.MEP32_addImage=(i,id)=>MEP32.addImage(i,id);window.MEP32_syncMxParents=()=>MEP32.syncMxParentChecks();window.MEP33_toggleMxParent=el=>MEP32.toggleMxParent(el);window.MEP32_renderMxTree=()=>MEP32.renderMxTreeEnhanced();window.MEP32_saveEditor=()=>MEP32.saveEditor();window.MEP32_previewEditor=()=>MEP32.previewEditor();
// Override original entry points after the original app.js has defined them.
newSubject=()=>MEP32_subjectNew();renameSubject=()=>MEP32_subjectEdit();renderSubject=()=>MEP32.renderSubjectEnhanced();selectSubject=()=>MEP32_selectSubject();
renderCurriculum=()=>MEP32.renderCurriculumEnhanced();renderYccd=()=>MEP32.renderYccdEnhanced();renderMxConfigTree=()=>MEP32.renderMxTreeEnhanced();createMatrixConfig=()=>MEP32_createMatrix();loadMatrix=id=>MEP32.loadMatrixEnhanced(id);drawMatrix=()=>MEP32.drawMatrixEnhanced();setMatrixLevel=(id,v)=>MEP32_setMatrixLevel(id,v);renderSpec=()=>MEP32.renderSpecEnhanced();saveMatrix=()=>MEP32.saveMatrixEnhanced();deleteMatrixRow=id=>MEP32_deleteMatrixRow(id);exportMatrix=()=>MEP32.exportMatrixEnhanced();exportSpec=()=>MEP32.exportSpecEnhanced();generateCodes=()=>MEP32_generateCodes();renderCodes=()=>MEP32.renderCodesEnhanced();renderBankTree=()=>MEP32.renderBankTreeEnhanced();
