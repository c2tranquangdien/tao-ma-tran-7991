'use strict';

(function(){
  const $=id=>document.getElementById(id);
  const core=()=>window.MEPExamCore;
  let appApi=null,currentSession=null,timerHandle=null,saveTimer=null,submitBusy=false,studentTab='practice',sectionMode='all',activeSection=0,studentProfile=null;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone=v=>JSON.parse(JSON.stringify(v));
  const database=()=>appApi?.db||window.MEP39?.db||null;
  const save=()=>{try{appApi?.saveDB?.();}catch(e){console.error('Student portal save failed',e);}};
  const scheduleSave=()=>{if(saveTimer)clearTimeout(saveTimer);saveTimer=setTimeout(()=>{saveTimer=null;save();},450);};
  const flushSave=()=>{if(saveTimer){clearTimeout(saveTimer);saveTimer=null;}try{appApi?.saveDB?.();const result=appApi?.flushDB?.();return result||{saved:true};}catch(e){console.error('Student portal synchronous save failed',e);return {saved:false,error:e.message||String(e)};}};
  const plainFromHtml=html=>{const box=document.createElement('div');box.innerHTML=String(html||'');return (box.innerText||box.textContent||'').replace(/\u00a0/g,' ').trim();};
  const meaningfulHtml=html=>{const source=String(html||'');if(/<(?:img|table|math|mrow|svg)\b/i.test(source)||/\\\(|\\\[|\$\$?[^$]+\$\$?/s.test(source))return true;const text=plainFromHtml(source).replace(/[\s.,;:!?…·•\-–—_()\[\]{}]+/g,'');return !!text;};
  const feedbackMode=()=>['immediate','after-submit','score-only'].includes(currentSession?.config?.feedbackMode)?currentSession.config.feedbackMode:'after-submit';
  const answerPresent=value=>{if(Array.isArray(value))return value.some(x=>String(x??'').trim()!=='');if(value==null)return false;const raw=String(value);if(/<[^>]+>/.test(raw))return meaningfulHtml(raw);return raw.trim()!=='';};
  const examById=id=>(database()?.exams||[]).find(x=>x.id===id);
  const configById=id=>(database()?.examPublishing||[]).find(x=>x.examId===id);
  const labelForCategory=id=>core()?.CATEGORIES?.[id]?.label||'Chưa phân loại';
  const modeLabel=id=>core()?.MODES?.[id]||'Không thi';
  const formatDate=v=>{if(!v)return 'Không giới hạn';const d=new Date(v);return Number.isNaN(d.getTime())?'Không hợp lệ':d.toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short'});};
  const toLocalDateTimeInput=v=>{if(!v)return '';const d=new Date(v);if(Number.isNaN(d.getTime()))return '';return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
  const formatClock=ms=>{const s=Math.max(0,Math.floor(ms/1000));const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),r=s%60;return [h,m,r].map(x=>String(x).padStart(2,'0')).join(':');};
  const normalizeHtml=(html)=>{
    const source=String(html||'');
    if(!source||typeof DOMParser==='undefined')return '';
    const doc=new DOMParser().parseFromString(source,'text/html');
    const allowed=new Set(['P','DIV','BR','STRONG','B','EM','I','U','SUB','SUP','UL','OL','LI','TABLE','THEAD','TBODY','TFOOT','TR','TH','TD','IMG','HR','SPAN','FONT','BLOCKQUOTE','H1','H2','H3','H4','H5','H6','MATH','MI','MN','MO','MSUP','MSUB','MSUBSUP','MFRAC','MTEXT','MROW','MSQRT','MROOT','MSTYLE','MOVER','MUNDER','MUNDEROVER','MTABLE','MTR','MTD','MSPACE','MPADDED','SEMANTICS','ANNOTATION']);
    const attrs=new Set(['alt','title','src','width','height','colspan','rowspan','scope','class','aria-label','style','face','size','color']);
    const walk=node=>{
      [...node.childNodes].forEach(child=>{
        if(child.nodeType===1){
          const tag=child.tagName;
          if(!allowed.has(tag)){const parent=child.parentNode;while(child.firstChild)parent.insertBefore(child.firstChild,child);parent.removeChild(child);return;}
          [...child.attributes].forEach(a=>{
            const attr=a.name.toLowerCase();
            if(!attrs.has(attr))child.removeAttribute(a.name);
            else if(attr==='src'&&!/^data:image\/(?:png|jpe?g|gif|webp|svg\+xml);base64,/i.test(a.value))child.removeAttribute(a.name);
            else if(attr==='style'){
              const safe=[];
              String(a.value).split(';').forEach(rule=>{const i=rule.indexOf(':');if(i<1)return;const prop=rule.slice(0,i).trim().toLowerCase(),value=rule.slice(i+1).trim();
                if(prop==='text-align'&&/^(left|right|center|justify)$/i.test(value))safe.push(`${prop}:${value.toLowerCase()}`);
                else if(prop==='font-family'&&/^[\w\s,'"-]{1,80}$/.test(value))safe.push(`${prop}:${value}`);
                else if(prop==='font-size'&&/^(?:[6-9]|[1-7][0-9])(?:px|pt|em|rem|%)$/i.test(value))safe.push(`${prop}:${value}`);
                else if((prop==='color'||prop==='background-color')&&/^(?:#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|black|white|red|blue|green|gray|grey)$/i.test(value))safe.push(`${prop}:${value}`);
                else if(prop==='vertical-align'&&/^(baseline|sub|super|middle)$/i.test(value))safe.push(`${prop}:${value}`);
              });
              if(safe.length)child.setAttribute('style',safe.join(';'));else child.removeAttribute('style');
            }
          });
          if(tag==='FONT'){
            const face=child.getAttribute('face');if(face&&/^[\w\s,'"-]{1,80}$/.test(face))child.setAttribute('style',`${child.getAttribute('style')||''};font-family:${face}`.replace(/^;/,''));
            const size=child.getAttribute('size');if(size&&/^[1-7]$/.test(size))child.setAttribute('style',`${child.getAttribute('style')||''};font-size:${[8,10,12,14,18,24,32][Number(size)-1]}pt`.replace(/^;/,''));
          }
          if(tag==='IMG'){child.setAttribute('loading','lazy');child.setAttribute('style','max-width:100%;height:auto');}
          walk(child);
        }else if(child.nodeType!==3&&child.nodeType!==8){child.parentNode?.removeChild(child);}
      });
    };
    walk(doc.body);
    return doc.body.innerHTML;
  };
  function renderRichQuestion(q){
    const text=String(q.text||'');
    const renderer=window.MathExamMarkdown?.renderMarkdownPreview;
    const base=renderer?renderer(text):`<div>${esc(text).replace(/\r?\n/g,'<br>')}</div>`;
    const safeHtml=normalizeHtml(q.questionHtml||'');
    if(meaningfulHtml(safeHtml))return safeHtml;
    const images=safeHtml.match(/<img\b[^>]*>/gi)||[];
    const tables=safeHtml.match(/<table\b[\s\S]*?<\/table>/gi)||[];
    const math=safeHtml.match(/<(?:math|mrow)\b[\s\S]*?<\/(?:math|mrow)>/gi)||[];
    return base+(images.length?`<div class="student-figure">${images.join('')}</div>`:'')+(tables.length?tables.join(''):'')+(math.length?math.join(''):'');
  }
  function typeOf(q){return String(q.type||q._type||'').toLowerCase();}
  function isEssay(q){return typeOf(q).includes('tự luận');}
  function onlineItems(exam){
    const src=Array.isArray(exam.onlineQuestionItems)&&exam.onlineQuestionItems.length?exam.onlineQuestionItems:exam.questionItems;
    if(Array.isArray(src)&&src.length)return src;
    if(typeof window.parseExamTextToItems==='function')return window.parseExamTextToItems(exam.text||'');
    return [];
  }
  function activeMode(){return currentSession?.config?.deliveryMode||'practice';}
  function renderModeButtons(){
    document.querySelectorAll('[data-student-tab]').forEach(b=>b.classList.toggle('active',b.dataset.studentTab===studentTab));
  }
  function profileFromForm(){return {school:($('studentSchool')?.value||'').trim(),className:($('studentClassName')?.value||'').trim(),residence:($('studentResidence')?.value||'').trim(),name:($('studentName')?.value||'').trim()};}
  function ensureProfile(){
    const p=profileFromForm();
    if(!p.school||!p.className||!p.name){alert('Em hãy nhập Trường, Lớp và Họ tên trước khi làm bài. Nơi thường trú không bắt buộc.');return null;}
    studentProfile=p;
    const db=database();db.studentProfile={...p};save();
    return p;
  }
  function restoreProfile(){
    const p=database()?.studentProfile||{};
    ['school','className','residence','name'].forEach(k=>{const el=$('student'+k[0].toUpperCase()+k.slice(1));if(el&&p[k])el.value=p[k];});
    studentProfile=p.name?p:null;
  }
  function attemptsFor(config,p){
    const db=database(),key=core().studentKey(p);
    return core().countAttempts(db.studentAttemptCounters||[],config.examId,key);
  }
  function availableExams(mode){
    const db=database();
    return (db.examPublishing||[]).filter(c=>c.deliveryMode===mode&&core().isOpenForMode(c,mode))
      .map(c=>({config:c,exam:examById(c.examId)})).filter(x=>x.exam&&Number(x.config.grade)===Number(x.exam.grade||x.config.grade));
  }
  function renderStudentList(){
    const root=$('studentExamList');if(!root)return;
    const mode=studentTab==='practice'?'practice':'graded';
    const db=database();
    const rows=(db.examPublishing||[]).filter(c=>c.deliveryMode===mode).map(c=>({config:c,exam:examById(c.examId)})).filter(x=>x.exam);
    const p=profileFromForm();
    const active=database()?.activeStudentSession;
    const resumeHtml=active&&!active.submitted?`<article class="student-exam-card student-resume-card"><div class="student-card-top"><span class="student-chip">Bài đang làm</span><span class="student-chip">Đồng hồ vẫn chạy</span></div><h3>${esc(active.examTitle||'Bài kiểm tra')}</h3><div class="student-card-meta"><span>${esc(active.studentProfile?.name||'Học sinh')}</span><span>Thời gian còn lại: ${formatClock(Number(active.endAt)-Date.now())}</span></div><button class="primary" onclick="MEPStudentPortal.continueStudentExam()">Tiếp tục làm bài</button><button type="button" class="secondary" onclick="MEPStudentPortal.submitExam(false)">Gửi bài hiện tại</button></article>`:'';
    if(!rows.length){root.innerHTML=`${resumeHtml}<div class="student-empty"><b>Chưa có đề ${mode==='practice'?'đề tự luyện':'đề kiểm tra được giao'} được mở.</b><p>Giáo viên cần cấu hình đề trong phân hệ Giáo viên và chọn trạng thái “${modeLabel(mode)}”.</p></div>`;return;}
    const html=rows.map(({config:c,exam:e})=>{
      const expired=core().isExpired(c),used=(p.school&&p.className&&p.name)?attemptsFor(c,p):0,remaining=Math.max(0,Number(c.attemptLimit||1)-used);
      const duration=core().formatDuration(c.durationMinutes),disabled=expired||remaining<=0;
      return `<article class="student-exam-card"><div class="student-card-top"><span class="student-chip">${esc(e.subject||c.subject)}</span><span class="student-chip">Khối ${Number(c.grade||e.grade||6)}</span><span class="student-chip">${esc(labelForCategory(c.category))}</span></div><h3>${esc(e.title||'Đề kiểm tra')}</h3><div class="student-card-meta"><span>⏱ ${esc(duration)}</span><span>Hạn: ${esc(formatDate(c.deadline))}</span><span>${remaining}/${Number(c.attemptLimit||1)} lượt còn lại</span></div>${expired?'<div class="student-status expired">Đã hết hạn làm bài</div>':remaining<=0?'<div class="student-status expired">Đã hết lượt làm bài</div>':'<div class="student-status available">Đang mở</div>'}<button class="primary" ${disabled?'disabled':''} onclick="MEPStudentPortal.startExam('${esc(e.id)}')">${mode==='practice'?'Làm đề tự luyện':'Vào làm đề kiểm tra'}</button></article>`;
    }).join('');
    root.innerHTML=`${resumeHtml}<div class="student-exam-grid">${html}</div>`;
  }
  function setStudentTab(tab){
    if(!['practice','graded','results'].includes(tab))return;
    studentTab=tab;renderModeButtons();
    const list=$('studentExamList'),results=$('studentResultList'),profile=$('studentProfileCard');
    if(list)list.classList.toggle('hidden',tab==='results');
    if(results)results.classList.toggle('hidden',tab!=='results');
    if(profile)profile.classList.toggle('hidden',tab==='results');
    if(tab==='results')renderStudentResults();else renderStudentList();
  }
  function renderStudentResults(){
    const root=$('studentResultList');if(!root)return;
    const db=database(),p=studentProfile||profileFromForm();
    if(!p?.school||!p?.className||!p?.name){root.innerHTML='<div class="student-empty">Nhập Trường, Lớp và Họ tên để xem kết quả đã lưu.</div>';return;}
    const key=core().studentKey(p);
    const rows=(db.studentResults||[]).filter(x=>x.studentKey===key).sort((a,b)=>String(b.submittedAt).localeCompare(String(a.submittedAt)));
    root.innerHTML=rows.length?`<div class="student-result-table"><table><thead><tr><th>Đề</th><th>Môn</th><th>Ngày làm</th><th>Đúng</th><th>Sai</th><th>Điểm</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.examTitle)}</td><td>${esc(r.subject)}</td><td>${esc(formatDate(r.submittedAt))}</td><td>${r.correct}</td><td>${r.wrong}</td><td><b>${Number(r.score).toLocaleString('vi-VN',{maximumFractionDigits:2})}/10</b></td><td>${r.allowReview?`<button onclick="MEPStudentPortal.reviewResult('${esc(r.id)}')">Xem lại bài</button>`:'<span class="small muted">Không mở đáp án</span>'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="student-empty">Chưa có kết quả nào được lưu. Kết quả chỉ xuất hiện khi giáo viên bật “Lưu kết quả”.</div>';
  }
  function setMode(mode){
    const teacher=mode!=='student';
    $('teacherLayout')?.classList.toggle('hidden',!teacher);
    $('studentPortal')?.classList.toggle('hidden',teacher);
    $('globalSubjectSelect')?.classList.toggle('hidden',!teacher);
    document.querySelector('.refresh-app-btn')?.classList.toggle('hidden',!teacher);
    document.querySelectorAll('[data-mode-switch]').forEach(b=>b.classList.toggle('active',(b.dataset.modeSwitch==='teacher')===teacher));
    if(!teacher){renderPublishingList();setStudentTab('practice');restoreProfile();renderStudentList();}
    else if(database()){renderPublishingList();}
  }
  function populatePublishOptions(){
    const db=database();const subject=$('publishSubject'),grade=$('publishGrade'),exam=$('publishExam');
    if(!subject||!grade||!exam)return;
    const subjects=(db.subjects||core().SUBJECTS).filter(s=>core().SUBJECTS.some(c=>c.id===s.id));
    const wanted=subject.value||db.currentSubject||'math';
    subject.innerHTML=subjects.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    subject.value=subjects.some(s=>s.id===wanted)?wanted:'math';
    if(!grade.value)grade.value='9';
    const matching=(db.exams||[]).filter(e=>(e.subject===subjects.find(s=>s.id===subject.value)?.name||e.subjectId===subject.value)&&Number(e.grade||grade.value)===Number(grade.value));
    exam.innerHTML=matching.length?matching.map(e=>`<option value="${esc(e.id)}">${esc(e.title||'Đề chưa đặt tên')} · ${esc(e.code||e.id)}</option>`).join(''):'<option value="">Chưa có đề thuộc môn/khối này</option>';
    const previous=$('publishExam').dataset.previous;
    if(previous&&matching.some(e=>e.id===previous))exam.value=previous;
    updatePublishForm();
  }
  function setDurationFields(totalMinutes){
    const n=Math.max(1,Number(totalMinutes)||90);
    if($('publishHours'))$('publishHours').value=String(Math.floor(n/60));
    if($('publishMinutes'))$('publishMinutes').value=String(n%60);
  }
  function updatePublishForm(){
    const examId=$('publishExam')?.value,exam=examById(examId);if(!exam)return;
    $('publishExam').dataset.previous=examId;
    const subjectId=core().SUBJECTS.find(x=>x.name===exam.subject)?.id||$('publishSubject').value;
    $('publishSubject').value=subjectId;
    const cfg=configById(examId)||{};
    $('publishCategory').value=cfg.category||'periodic_final';
    $('publishMode').value=cfg.deliveryMode||'none';
    $('publishAttempts').value=String(cfg.attemptLimit||1);
    $('publishShuffleQuestions').checked=!!cfg.shuffleQuestions;
    $('publishShuffleOptions').checked=!!cfg.shuffleOptions;
    $('publishShuffleSections').checked=!!cfg.shuffleSections;
    $('publishSaveResults').checked=cfg.saveResults!==false;
    if($('publishAllowReview'))$('publishAllowReview').checked=!!cfg.allowReview;
    if($('publishFeedbackMode'))$('publishFeedbackMode').value=cfg.feedbackMode||'after-submit';
    if($('publishEssayPolicy'))$('publishEssayPolicy').value=cfg.essayPolicy||'convert';
    $('publishDeadline').value=toLocalDateTimeInput(cfg.deadline);
    setDurationFields(cfg.durationMinutes||core().durationDefault($('publishCategory').value,exam.time));
    const p=cfg.storagePath||core().storagePath({subjectId,grade:exam.grade,category:$('publishCategory').value},exam);
    $('publishPath').textContent=p;
    renderEssayStatus(exam);
  }
  function renderEssayStatus(exam){
    const root=$('publishEssayWarning');if(!root)return;
    const items=onlineItems(exam),essays=items.filter(isEssay);
    if(!essays.length){root.className='notice good';root.innerHTML='Không phát hiện câu tự luận trong bản câu hỏi trực tuyến.';return;}
    root.className='notice warn';
    const policy=$('publishEssayPolicy')?.value||configById(exam.id)?.essayPolicy||'convert';
    const detail=policy==='skip'?'Câu tự luận sẽ được bỏ khỏi bản làm trực tuyến; đề gốc vẫn được giữ nguyên.':policy==='retain'?'Học sinh sẽ nhập lời giải và có thể đính kèm ảnh/PDF. Câu tự luận chưa được chấm tự động.':'Cần chuyển câu tự luận sang trắc nghiệm/ trả lời ngắn và duyệt đáp án.';
    root.innerHTML=`Đề có <b>${essays.length}</b> câu tự luận. ${detail} <button type="button" onclick="MEPStudentPortal.openEssayConverter('${esc(exam.id)}')">Mở công cụ chuyển đổi</button>`;
  }
  function makeConfigFromForm(exam){
    const duration=Math.max(1,Math.min(1440,Number($('publishHours').value||0)*60+Number($('publishMinutes').value||0)));
    const deadline=$('publishDeadline').value?new Date($('publishDeadline').value).toISOString():'';
    return core().normalizePublishConfig({examId:exam.id,subjectId:$('publishSubject').value,grade:Number($('publishGrade').value),category:$('publishCategory').value,deliveryMode:$('publishMode').value,durationMinutes:duration,attemptLimit:$('publishAttempts').value,shuffleQuestions:$('publishShuffleQuestions').checked,shuffleOptions:$('publishShuffleOptions').checked,shuffleSections:$('publishShuffleSections').checked,deadline,saveResults:$('publishSaveResults').checked,allowReview:$('publishAllowReview')?.checked===true,feedbackMode:$('publishFeedbackMode')?.value||'after-submit',essayPolicy:$('publishEssayPolicy')?.value||'convert'},exam);
  }
  async function savePublishConfig(){
    const exam=examById($('publishExam')?.value);if(!exam)return alert('Chưa có đề đã lưu phù hợp môn và khối đã chọn.');
    const cfg=makeConfigFromForm(exam);
    const items=onlineItems(exam),essays=items.filter(isEssay);
    if(cfg.deliveryMode!=='none'){
      if(!items.length){alert('Không thể mở trực tuyến vì đề chưa có cấu trúc câu hỏi. Hãy lưu/nhập lại đề với cấu trúc câu hỏi được nhận dạng.');return;}
      if(essays.length&&cfg.essayPolicy==='convert'){renderEssayStatus(exam);openEssayConverter(exam.id);return;}
      if(essays.length&&cfg.essayPolicy==='skip'&&items.filter(q=>!isEssay(q)).length===0){alert('Đề chỉ có câu tự luận. Không thể bỏ tất cả câu hỏi rồi mở đề trống. Hãy chuyển câu tự luận hoặc chọn Giữ câu tự luận.');return;}
      const missing=items.filter(q=>!isEssay(q)&&/^trắc nghiệm nhiều lựa chọn$/i.test(typeOf(q))&&(!Array.isArray(q.options)||q.options.filter(Boolean).length<2||!String(q.answer||'').trim()));
      if(missing.length){alert(`Có ${missing.length} câu nhiều lựa chọn chưa đủ phương án hoặc chưa có đáp án. Hãy rà soát trước khi mở đề trực tuyến.`);return;}
    }
    const db=database();db.examPublishing=db.examPublishing||[];
    const index=db.examPublishing.findIndex(x=>x.examId===exam.id);
    if(index>=0)db.examPublishing[index]=cfg;else db.examPublishing.push(cfg);
    exam.onlineQuestionItems=Array.isArray(exam.onlineQuestionItems)&&exam.onlineQuestionItems.length?exam.onlineQuestionItems:clone(onlineItems(exam));
    exam.grade=Number(cfg.grade);exam.subject=cfg.subject;exam.examCategory=cfg.category;exam.deliveryMode=cfg.deliveryMode;exam.storagePath=cfg.storagePath;
    save();
    try{if(window.mathExamDesktop?.syncExamLibrary){const mirrored=await window.mathExamDesktop.syncExamLibrary({exam,config:cfg});if(mirrored?.relativePath)cfg.storagePath=mirrored.relativePath;}}catch(e){console.warn('Exam-library mirror could not be written:',e);}
    renderPublishingList();renderStudentList();alert(`Đã lưu cấu hình đề. Trạng thái: ${modeLabel(cfg.deliveryMode)}.\nThư mục: ${cfg.storagePath}`);
  }
  function previewPublishedExam(examId){
    const exam=examById(examId);if(!exam)return alert('Không tìm thấy đề đã chọn.');
    const items=onlineItems(exam);if(!items.length)return alert('Đề chưa có cấu trúc câu hỏi để xem trước.');
    const html=items.map((q,i)=>`<article class="student-question"><b>Câu ${Number(q.studentNumber||i+1)}</b><div class="student-q-content">${renderRichQuestion(q)}</div>${(q.options||[]).filter(Boolean).length?`<ol type="A">${q.options.map((x,j)=>x?`<li>${renderOption(x,q.optionHtmls?.[j])}</li>`:'').join('')}</ol>`:''}</article>`).join('');
    window.openModal?.('Xem trước đề · '+(exam.title||'Đề kiểm tra'),`<div class="toolbar no-print"><button onclick="window.print()">In / Lưu PDF</button><button onclick="closeModal()">Đóng</button></div><div class="print-exam-content" style="max-height:72vh;overflow:auto">${html}</div>`);typeset(document.getElementById('modalBody'));
  }
  function publishedEditorCard(q,i){
    const contentId=`pubEditContent${i}`,type=String(q.type||q._type||'Tự luận');
    const questionHtml=normalizeHtml(q.questionHtml)||`<p>${esc(q.text||'').replace(/\r?\n/g,'<br>')}</p>`;
    const optionHtmls=Array.isArray(q.optionHtmls)?q.optionHtmls:[];
    const optionText=Array.isArray(q.options)?q.options:[];
    const options=['A','B','C','D'].map((label,j)=>{const id=`pubEditOpt${i}_${j}`,html=normalizeHtml(optionHtmls[j])||`<p>${esc(optionText[j]||'')}</p>`;return `<div><label>Phương án ${label}</label>${richToolbar(id)}<div id="${id}" class="student-rich-editor" contenteditable="true">${html}</div></div>`;}).join('');
    const types=['Trắc nghiệm nhiều lựa chọn','Trắc nghiệm đúng / sai','Trắc nghiệm trả lời ngắn','Tự luận'];
    return `<section class="convert-question published-edit-question" data-edit-index="${i}"><div class="row between"><h4>Câu ${Number(q.questionNumber||q.number||i+1)}</h4><button class="danger" type="button" onclick="MEPStudentPortal.removePublishedExamQuestion(${i})">Xóa câu</button></div><div class="grid g2"><div><label>Phần</label><div class="row"><input id="pubEditSection${i}" value="${esc(q.section||'NỘI DUNG CHUNG')}"><button type="button" onclick="MEPStudentPortal.renamePublishedExamSection(${i})">Đổi tên phần</button><button type="button" class="danger" onclick="MEPStudentPortal.removePublishedExamSection(${i})">Xóa phần</button></div></div><div><label>Dạng câu</label><select id="pubEditType${i}">${types.map(t=>`<option value="${esc(t)}" ${type===t?'selected':''}>${esc(t)}</option>`).join('')}</select></div></div><label>Nội dung câu hỏi (văn bản, công thức, bảng, ảnh)</label>${richToolbar(contentId)}<div id="${contentId}" class="student-rich-editor" contenteditable="true">${questionHtml}</div><h5>Phương án / nội dung trả lời</h5><div class="grid g2">${options}</div><div class="grid g2"><div><label>Đáp án</label>${richToolbar(`pubEditAnswer${i}`)}<div id="pubEditAnswer${i}" class="student-rich-editor" contenteditable="true">${normalizeHtml(q.answerHtml)||`<p>${esc(q.answer||'')}</p>`}</div></div><div><label>Điểm</label><input id="pubEditScore${i}" type="number" min="0" step="0.25" value="${Number(q.score||0)}"></div></div></section>`;
  }
  function editPublishedExam(examId){
    const exam=examById(examId);if(!exam)return alert('Không tìm thấy đề đã chọn.');
    const items=onlineItems(exam);if(!items.length)return alert('Đề chưa có câu hỏi để chỉnh sửa.');
    window.__MEPOnlineExamEditor={examId,items:clone(items),nextIndex:items.length,activeSection:String(items.at(-1)?.section||'NỘI DUNG CHUNG')};
    const rows=items.map((q,i)=>publishedEditorCard(q,i)).join('');
    const html=`<div class="notice warn">Đây là bản đề trực tuyến riêng. Đề gốc trong ngân hàng được giữ nguyên. Mỗi nội dung và phương án A–D đều hỗ trợ văn bản, LaTeX, bảng và ảnh. Giáo viên có thể thêm/xóa câu, thêm phần rồi lưu trước khi thi thử.</div><div class="toolbar"><button type="button" onclick="MEPStudentPortal.addPublishedExamSection('${esc(examId)}')">+ Thêm phần mới</button><button type="button" onclick="MEPStudentPortal.addPublishedExamQuestion('${esc(examId)}')">+ Thêm câu hỏi</button></div><div id="publishedExamEditorRows" style="max-height:66vh;overflow:auto">${rows}</div><div class="toolbar"><button class="primary" onclick="MEPStudentPortal.savePublishedExamEdits('${esc(examId)}')">Lưu bản trực tuyến</button><button onclick="MEPStudentPortal.saveAndPreviewPublishedExam('${esc(examId)}')">Lưu & xem trước</button><button onclick="MEPStudentPortal.saveAndTryPublishedExam('${esc(examId)}')">Lưu & thi thử</button><button onclick="closeModal()">Hủy</button></div>`;
    window.openModal?.('Chỉnh sửa đề trực tuyến · '+(exam.title||''),html);typeset(document.getElementById('modalBody'));
  }
  function addPublishedExamQuestion(examId,sectionName){
    const state=window.__MEPOnlineExamEditor;if(!state||state.examId!==examId)return;
    const index=state.nextIndex++,section=String(sectionName||state.activeSection||'NỘI DUNG CHUNG').trim()||'NỘI DUNG CHUNG',q={id:`online-new-${Date.now()}-${index}`,type:'Trắc nghiệm nhiều lựa chọn',section,text:'',questionHtml:'',options:['','','',''],optionHtmls:['','','',''],answer:'',score:0,questionNumber:index+1};
    state.items[index]=q;
    $('publishedExamEditorRows')?.insertAdjacentHTML('beforeend',publishedEditorCard(q,index));
  }
  function addPublishedExamSection(examId){const state=window.__MEPOnlineExamEditor;if(!state||state.examId!==examId)return;const name=prompt('Tên phần mới (ví dụ: PHẦN II. TỰ LUẬN):','PHẦN MỚI');if(!name||!name.trim())return;state.activeSection=name.trim();addPublishedExamQuestion(examId,state.activeSection);}
  function removePublishedExamQuestion(index){const row=document.querySelector(`[data-edit-index="${Number(index)}"]`);row?.remove();}
  function renamePublishedExamSection(index){const input=$(`pubEditSection${Number(index)}`);if(!input)return;const old=input.value.trim();const name=prompt('Tên phần mới:',old);if(!name?.trim())return;document.querySelectorAll('#publishedExamEditorRows input[id^="pubEditSection"]').forEach(el=>{if(el.value.trim()===old)el.value=name.trim();});const state=window.__MEPOnlineExamEditor;if(state?.activeSection===old)state.activeSection=name.trim();}
  function removePublishedExamSection(index){const input=$(`pubEditSection${Number(index)}`);if(!input)return;const name=input.value.trim();const rows=[...document.querySelectorAll('#publishedExamEditorRows .published-edit-question')].filter(row=>row.querySelector('input[id^="pubEditSection"]')?.value.trim()===name);if(!rows.length)return;if(!confirm(`Xóa toàn bộ phần “${name}” gồm ${rows.length} câu?`))return;rows.forEach(row=>row.remove());const state=window.__MEPOnlineExamEditor;if(state?.activeSection===name)state.activeSection=document.querySelector('#publishedExamEditorRows input[id^="pubEditSection"]')?.value||'NỘI DUNG CHUNG';}
  async function savePublishedExamEdits(examId){
    const exam=examById(examId),state=window.__MEPOnlineExamEditor;if(!exam||!state||state.examId!==examId)return false;
    const items=[];
    try{
      document.querySelectorAll('#publishedExamEditorRows .published-edit-question').forEach((card,order)=>{
        const i=Number(card.dataset.editIndex),q=clone(state.items[i]||{}),editor=$(`pubEditContent${i}`),rich=normalizeHtml(editor?.innerHTML||''),text=(editor?.innerText||editor?.textContent||'').trim();
        const hasRichObject=/<(?:img|table|math|svg|video|audio)\b/i.test(rich);
        if(!text&&!hasRichObject)return;
        if(!text&&!hasRichObject)throw new Error(`Câu ${order+1} không được để trống.`);
        q.questionHtml=rich;q.text=text;q.section=($(`pubEditSection${i}`)?.value||'NỘI DUNG CHUNG').trim()||'NỘI DUNG CHUNG';q.type=$(`pubEditType${i}`)?.value||q.type||'Tự luận';q._type=q.type;
        q.optionHtmls=['A','B','C','D'].map((_label,j)=>normalizeHtml($(`pubEditOpt${i}_${j}`)?.innerHTML||''));
        q.options=q.optionHtmls.map(h=>{const temp=document.createElement('div');temp.innerHTML=h;return (temp.innerText||temp.textContent||'').trim();});
        const ans=$(`pubEditAnswer${i}`);q.answerHtml=normalizeHtml(ans?.innerHTML||'');{const temp=document.createElement('div');temp.innerHTML=q.answerHtml;q.answer=(temp.innerText||temp.textContent||'').trim();}
        const score=Number($(`pubEditScore${i}`)?.value||0);if(!Number.isFinite(score)||score<0)throw new Error(`Điểm câu ${order+1} không hợp lệ.`);q.score=score;q.questionNumber=order+1;items.push(q);
      });
      if(!items.length)throw new Error('Đề cần có ít nhất một câu hỏi.');
      exam.onlineQuestionItems=items;save();
      try{
        const cfg=configById(examId);
        if(window.mathExamDesktop?.syncExamLibrary){
          if(!cfg)throw new Error('Không tìm thấy cấu hình đề trong ngân hàng.');
          const mirrored=await window.mathExamDesktop.syncExamLibrary({exam,config:cfg});
          if(mirrored?.relativePath)cfg.storagePath=mirrored.relativePath;
          save();
        }
      }catch(syncError){
        alert('Bản đề trực tuyến đã được lưu trong dữ liệu ứng dụng, nhưng chưa đồng bộ được tệp ngân hàng đề: '+(syncError.message||syncError)+'\n\nNội dung đề gốc vẫn được giữ nguyên. Hãy thử bấm Lưu lại sau khi kiểm tra thư mục lưu.');
        return false;
      }
      window.__MEPOnlineExamEditor=null;window.closeModal?.();renderEssayStatus(exam);renderPublishingList();
      alert('Đã lưu bản đề trực tuyến và đồng bộ vào ngân hàng đề. Đề gốc được giữ nguyên. Hãy xem trước hoặc thi thử trước khi phát hành.');return true;
    }catch(e){alert('Không lưu được bản trực tuyến: '+(e.message||e));return false;}
  }
  async function saveAndPreviewPublishedExam(examId){if(await savePublishedExamEdits(examId))previewPublishedExam(examId);}
  async function saveAndTryPublishedExam(examId){if(await savePublishedExamEdits(examId))teacherPreviewPublishedExam(examId);}
  function renderPublishingList(){
    const root=$('publishConfigRows');if(!root||!database())return;
    const db=database();db.examPublishing=Array.isArray(db.examPublishing)?db.examPublishing:[];let migrated=false;
    (db.exams||[]).forEach(ex=>{if(!db.examPublishing.some(c=>c.examId===ex.id)){const sid=core().SUBJECTS.find(x=>x.name===ex.subject)?.id||'math';db.examPublishing.push(core().normalizePublishConfig({examId:ex.id,subjectId:sid,grade:ex.grade||9,category:'periodic_final',deliveryMode:'none',durationMinutes:core().durationDefault('periodic_final',ex.time),attemptLimit:1,saveResults:true},ex));migrated=true;}});
    if(migrated)save();
    const rows=(db.examPublishing||[]).map(c=>({c,e:examById(c.examId)})).filter(x=>x.e);
    root.innerHTML=rows.length?rows.map(({c,e})=>`<tr><td>${esc(e.title||'Đề chưa đặt tên')}</td><td>${esc(c.subject)}</td><td>${Number(c.grade)}</td><td>${esc(labelForCategory(c.category))}</td><td>${esc(modeLabel(c.deliveryMode))}</td><td>${esc(core().formatDuration(c.durationMinutes))}</td><td>${esc(formatDate(c.deadline))}</td><td><div class="row"><button onclick="MEPStudentPortal.previewPublishedExam('${esc(e.id)}')">Xem đề</button><button onclick="MEPStudentPortal.editPublishedExam('${esc(e.id)}')">Sửa nội dung</button><button onclick="MEPStudentPortal.teacherPreviewPublishedExam('${esc(e.id)}')">Thi thử</button><button onclick="MEPStudentPortal.editConfig('${esc(e.id)}')">Cấu hình</button></div></td></tr>`).join(''):'<tr><td colspan="8">Chưa có cấu hình phát hành. Đề mới lưu mặc định ở trạng thái “Không thi”.</td></tr>';
    const resultFilter=$('publishResultExamFilter');if(resultFilter){const previous=resultFilter.value||'all';const resultExamIds=[...new Set((db.studentResults||[]).map(r=>r.examId).filter(Boolean))];resultFilter.innerHTML='<option value="all">Tất cả đề</option>'+resultExamIds.map(id=>{const ex=examById(id),r=(db.studentResults||[]).find(x=>x.examId===id);return `<option value="${esc(id)}">${esc(ex?.title||r?.examTitle||id)}</option>`}).join('');resultFilter.value=resultExamIds.includes(previous)?previous:'all';}
    const results=$('publishTeacherResults');
    if(results){const data=db.studentResults||[];if(!data.length){results.innerHTML='<div class=\"student-empty\">Chưa có kết quả học sinh được lưu.</div>';}
      else{const selected=$('publishResultExamFilter')?.value||'all';const filtered=data.filter(r=>selected==='all'||r.examId===selected);const groups=new Map();filtered.forEach(r=>{if(!groups.has(r.examId))groups.set(r.examId,[]);groups.get(r.examId).push(r);});
       results.innerHTML=[...groups.entries()].map(([examId,rows])=>{const labels=['Tốt','Khá','Đạt','Chưa đạt'],counts=[0,0,0,0];rows.forEach(r=>{const s=Number(r.score||0);counts[s>=8?0:s>=6.5?1:s>=5?2:3]++;});const total=rows.length||1;let angle=0;const stops=counts.map((n,i)=>{const start=angle;angle+=n/total*360;return `var(--grade-${i}) ${start}deg ${angle}deg`;}).join(',');const cfg=(db.examPublishing||[]).find(c=>c.examId===examId);const title=rows[0]?.examTitle||examById(examId)?.title||'Đề';const ranked=rows.slice().sort((a,b)=>Number(b.score)-Number(a.score));return `<section class=\"teacher-result-group\"><h4>${esc(title)} · ${esc(rows[0]?.subject||'')} · Khối ${rows[0]?.grade||''}</h4><div class=\"teacher-result-layout\"><div class=\"teacher-grade-chart\"><div class=\"teacher-pie\" style=\"background:conic-gradient(${stops})\"></div><div class=\"teacher-grade-legend\">${labels.map((l,i)=>`<div><i class=\"grade-dot grade-${i}\"></i>${l}: ${counts[i]} (${Math.round(counts[i]/total*100)}%)</div>`).join('')}</div></div><div class=\"teacher-student-rank\"><div class=\"small muted\">${rows.length} lượt làm · Thời gian trung bình ${Math.round(rows.reduce((n,r)=>n+Math.max(0,(new Date(r.submittedAt).getTime()-new Date(r.startedAt).getTime())/60000),0)/total)} phút</div><div class=\"tablewrap\" style=\"max-height:280px;overflow:auto\"><table><thead><tr><th>Học sinh</th><th>Lớp</th><th>Điểm</th><th>Lượt</th><th>Thời gian</th></tr></thead><tbody>${ranked.map(r=>{const attemptCount=data.filter(x=>x.examId===r.examId&&x.studentKey===r.studentKey).length;const mins=Math.max(0,(new Date(r.submittedAt).getTime()-new Date(r.startedAt).getTime())/60000);return `<tr><td>${esc(r.studentName)}</td><td>${esc(r.className)}</td><td><b>${Number(r.score).toLocaleString('vi-VN',{maximumFractionDigits:2})}</b></td><td>${attemptCount}</td><td>${Math.round(mins)} phút</td></tr>`;}).join('')}</tbody></table></div></div></div></section>`;}).join('')||'<div class=\"student-empty\">Đề chưa có kết quả.</div>';
      }
    }
  }
  function editConfig(examId){
    $('publishSubject').value=core().SUBJECTS.find(s=>s.name===examById(examId)?.subject)?.id||$('publishSubject').value;
    $('publishGrade').value=String(examById(examId)?.grade||9);populatePublishOptions();$('publishExam').value=examId;updatePublishForm();
    document.querySelector('.navbtn[data-page="publish"]')?.click();
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function openEssayConverter(examId){
    const exam=examById(examId);if(!exam)return;
    const items=onlineItems(exam),essays=items.filter(isEssay);
    if(!essays.length){alert('Không còn câu tự luận cần chuyển đổi.');return;}
    const rows=essays.map((q,i)=>`<div class="convert-question"><h4>Câu ${esc(q.questionNumber||q.number||i+1)} · ${esc(String(q.text||'').slice(0,220))}</h4><div class="grid g2"><div><label>Chuyển thành dạng</label><select id="convertType${i}"><option value="Trắc nghiệm nhiều lựa chọn">Nhiều lựa chọn A–D</option><option value="Trắc nghiệm trả lời ngắn">Trả lời ngắn</option></select></div><div><label>Điểm</label><input id="convertScore${i}" type="number" min="0" step="0.25" value="${Number(q.score)>0?q.score:1}"></div></div><label>Nội dung chỉnh sửa trực tuyến (có thể định dạng văn bản, công thức, bảng, ảnh)</label>${richToolbar('convertText'+i)}<div id="convertText${i}" class="student-rich-editor" contenteditable="true">${normalizeHtml(q.questionHtml)||`<p>${esc(q.text||'').replace(/\r?\n/g,'<br>')}</p>`}</div><div id="convertMc${i}" class="grid g2">${['A','B','C','D'].map((l,j)=>`<div><label>Phương án ${l}</label>${richToolbar(`convert${l}${i}`)}<div id="convert${l}${i}" class="student-rich-editor" contenteditable="true">${normalizeHtml(q.optionHtmls?.[j])||`<p>${esc(q.options?.[j]||'')}</p>`}</div></div>`).join('')}<div><label>Đáp án đúng</label><select id="convertAnswer${i}"><option value="">Chọn A/B/C/D</option><option>A</option><option>B</option><option>C</option><option>D</option></select></div></div><div id="convertShort${i}" class="hidden"><label>Đáp án chính xác</label>${richToolbar(`convertShortAnswer${i}`)}<div id="convertShortAnswer${i}" class="student-rich-editor" contenteditable="true">${normalizeHtml(q.answerHtml)||`<p>${esc(q.answer||'')}</p>`}</div></div></div>`).join('');
    const content=`<div class="notice warn">Bản đề gốc không bị thay đổi. Hệ thống tạo một bộ câu hỏi trực tuyến riêng để thầy/cô chỉnh sửa, chuyển dạng và lưu đáp án. Chỉ mở đề sau khi đã rà soát nội dung.</div>${rows}<div class="toolbar"><button class="primary" onclick="MEPStudentPortal.saveEssayConversion('${esc(examId)}',${essays.length})">Lưu câu hỏi đã chuyển đổi</button><button onclick="closeModal()">Đóng</button></div>`;
    window.openModal?.('Chuyển câu tự luận thành câu hỏi trực tuyến',content);
    essays.forEach((_q,i)=>{
      const t=$('convertType'+i);t?.addEventListener('change',()=>{$('convertMc'+i)?.classList.toggle('hidden',t.value!=='Trắc nghiệm nhiều lựa chọn');$('convertShort'+i)?.classList.toggle('hidden',t.value!=='Trắc nghiệm trả lời ngắn');});
    });
  }
  function saveEssayConversion(examId,count){
    try{
      const exam=examById(examId);if(!exam)return;
      const items=clone(onlineItems(exam)),essays=items.filter(isEssay);
      if(essays.length!==count)return alert('Danh sách câu hỏi đã thay đổi. Hãy mở lại công cụ chuyển đổi.');
      essays.forEach((q,i)=>{
        const type=$('convertType'+i)?.value||'Trắc nghiệm nhiều lựa chọn';
        const editor=$('convertText'+i);const rich=normalizeHtml(editor?.innerHTML||'');const text=(editor?.innerText||editor?.textContent||'').trim();
        const score=Number($('convertScore'+i)?.value||1);
        if(!text)throw new Error(`Câu ${i+1} chưa có nội dung.`);
        if(!Number.isFinite(score)||score<=0)throw new Error(`Câu ${i+1}: điểm phải lớn hơn 0.`);
        q.text=text;q.questionHtml=rich;q.score=score;q.onlineConverted=true;q.originalType='Tự luận';
        if(type==='Trắc nghiệm nhiều lựa chọn'){
          q.type=type;q._type=type;q.optionHtmls=['A','B','C','D'].map(l=>normalizeHtml($('convert'+l+i)?.innerHTML||''));q.options=q.optionHtmls.map(h=>{const box=document.createElement('div');box.innerHTML=h;return (box.innerText||box.textContent||'').trim();});q.answer=$('convertAnswer'+i)?.value||'';
          if(q.options.some(x=>!x)||!q.answer)throw new Error(`Câu ${i+1}: cần đủ 4 phương án và một đáp án đúng.`);
        }else{
          q.type='Trắc nghiệm trả lời ngắn';q._type=q.type;q.options=[];q.answerHtml=normalizeHtml($('convertShortAnswer'+i)?.innerHTML||'');{const box=document.createElement('div');box.innerHTML=q.answerHtml;q.answer=(box.innerText||box.textContent||'').trim();}
          if(!q.answer)throw new Error(`Câu ${i+1}: cần nhập đáp án trả lời ngắn.`);
        }
      });
      exam.onlineQuestionItems=items;save();
      window.closeModal?.();renderEssayStatus(exam);alert('Đã lưu bộ câu hỏi trực tuyến. Đề gốc và đáp án tự luận gốc vẫn được giữ nguyên. Hãy bấm “Lưu cấu hình” để mở đề.');
    }catch(e){alert('Không thể lưu chuyển đổi câu hỏi: '+(e.message||e));}
  }
  function startExam(examId,options={}){
    if(currentSession){alert('Máy này đang có một bài làm chưa gửi. Hãy tiếp tục bài hiện tại hoặc gửi bài trước khi mở bài khác.');return;}
    const exam=examById(examId),storedConfig=configById(examId);if(!exam||!storedConfig)return alert('Không tìm thấy đề hoặc cấu hình phát hành.');
    const isPreview=options.teacherPreview===true;
    const config=isPreview?{...clone(storedConfig),deliveryMode:'practice',saveResults:false,allowReview:false}:storedConfig;
    const p=isPreview?{school:'Xem thử nội bộ',className:'Giáo viên',residence:'',name:'Giáo viên xem thử'}:ensureProfile();if(!p)return;
    if(!isPreview&&core().isExpired(config))return alert('Đề đã hết thời hạn làm bài.');
    const used=isPreview?0:attemptsFor(config,p);if(!isPreview&&used>=Number(config.attemptLimit||1))return alert(`Học sinh ${p.name} đã sử dụng hết ${config.attemptLimit||1} lượt làm bài. Lượt làm được tính theo Trường + Lớp + Họ tên, không khóa theo địa chỉ IP. Nếu đây là học sinh khác dùng chung máy, hãy nhập đúng họ tên và lớp của em đó.`);
    let source=onlineItems(exam);if(!source.length)return alert('Đề này chưa có câu hỏi được nhận dạng để làm trực tuyến.');
    if(source.some(isEssay)&&config.essayPolicy==='skip')source=source.filter(q=>!isEssay(q));
    if(source.some(isEssay)&&config.essayPolicy!=='retain')return alert('Đề còn câu tự luận chưa chuyển đổi. Giáo viên cần chuyển câu hỏi hoặc chọn chính sách bỏ qua/giữ câu tự luận trước khi phát hành.');
    if(!source.length)return alert('Sau khi bỏ câu tự luận, đề không còn câu hỏi trực tuyến. Hãy chỉnh cấu hình.');
    if(!confirm(`Bắt đầu “${exam.title}”?\nThời gian: ${core().formatDuration(config.durationMinutes)}\nLượt làm: ${used+1}/${config.attemptLimit}\nSau khi bắt đầu, đồng hồ sẽ đếm ngược và tự nộp khi hết giờ.`))return;
    const now=Date.now();
    const items=core().shuffledExam(clone(source),config);
    const session={id:`session-${now}`,examId,examTitle:exam.title,subject:exam.subject,grade:config.grade,config:clone(config),studentProfile:clone(p),studentKey:core().studentKey(p),startedAt:new Date(now).toISOString(),endAt:now+Number(config.durationMinutes)*60000,items,answers:{},answerHtml:{},questionDrafts:{},attachments:{},submitted:false,mode:config.deliveryMode,sectionMode:'all',currentSection:0,isPreview,returnToTeacher:isPreview};
    const db=database();if(!isPreview){db.studentAttemptCounters=db.studentAttemptCounters||[];db.studentAttemptCounters.push({id:session.id,examId,studentKey:session.studentKey,startedAt:session.startedAt});}
    db.activeStudentSession=session;currentSession=session;save();renderStudentWorkspace();startTimer();
  }
  function renderStudentWorkspace(){
    $('studentHomeView')?.classList.add('hidden');$('studentTestView')?.classList.remove('hidden');
    const exam=examById(currentSession.examId);$('studentTestTitle').textContent=currentSession.examTitle;
    $('studentTestInfo').textContent=`${currentSession.subject} · Khối ${currentSession.grade} · ${currentSession.isPreview?'Xem thử giáo viên':currentSession.mode==='practice'?'Đề tự luyện':'Đề kiểm tra được giao'} · ${core().formatDuration(currentSession.config.durationMinutes)}`;
    const sectionGroups=core().groupQuestions(currentSession.items);
    const sectionControls=$('studentSectionControls');
    if(sectionControls){sectionControls.innerHTML=`<button class="${sectionMode==='all'?'active':''}" onclick="MEPStudentPortal.setSectionMode('all')">Xem toàn đề</button><button class="${sectionMode==='part'?'active':''}" onclick="MEPStudentPortal.setSectionMode('part')">Theo từng phần</button>`;}
    const root=$('studentExamBody');if(!root)return;
    let display=[];
    if(sectionMode==='part'){
      const idx=Math.min(activeSection,Math.max(0,sectionGroups.length-1));activeSection=idx;
      const group=sectionGroups[idx];display=group?[group]:[];
      $('studentSectionNav').innerHTML=`<button ${idx===0?'disabled':''} onclick="MEPStudentPortal.moveSection(-1)">← Phần trước</button><b>${idx+1}/${sectionGroups.length} · ${esc(group?.name||'')}</b><button ${idx>=sectionGroups.length-1?'disabled':''} onclick="MEPStudentPortal.moveSection(1)">Phần tiếp →</button>`;
    }else{
      display=sectionGroups;$('studentSectionNav').innerHTML='';
    }
    root.innerHTML=display.map((g,gi)=>`<section class="student-question-section"><h3>${esc(g.name)}</h3>${g.items.map((q)=>renderQuestion(q)).join('')}</section>`).join('');
    $('studentQuestionCount').textContent=`${currentSession.items.length} câu`;
    updateAnswerCounters();renderAnswerNavigator();
    typeset(root);
  }
  function richToolbar(target){
    const actions=[['B','bold'],['I','italic'],['U','underline'],['x²','superscript'],['x₂','subscript'],['•','insertUnorderedList'],['1.','insertOrderedList'],['↤','justifyLeft'],['↔','justifyCenter'],['↦','justifyRight']];
    return `<div class="student-rich-tools">${actions.map(([label,cmd])=>`<button type="button" onmousedown="event.preventDefault()" onclick="document.getElementById('${esc(target)}')?.focus();document.execCommand('${cmd}',false,null)">${label}</button>`).join('')}<button type="button" onmousedown="event.preventDefault()" onclick="document.getElementById('${esc(target)}')?.focus();document.execCommand('fontSize',false,'4')">Cỡ chữ +</button><button type="button" onmousedown="event.preventDefault()" onclick="document.getElementById('${esc(target)}')?.focus();document.execCommand('fontSize',false,'3')">Cỡ chữ chuẩn</button><button type="button" onmousedown="event.preventDefault()" onclick="MEPStudentPortal.insertEquation('${esc(target)}')">∑ Công thức</button><button type="button" onmousedown="event.preventDefault()" onclick="MEPStudentPortal.insertTable('${esc(target)}')">Bảng</button><button type="button" onmousedown="event.preventDefault()" onclick="MEPStudentPortal.insertImage('${esc(target)}')">Ảnh</button></div>`;
  }
  function editorRange(target){const el=$(target),sel=window.getSelection();if(!el||!sel?.rangeCount||!el.contains(sel.anchorNode))return null;return sel.getRangeAt(0).cloneRange();}
  function restoreEditorRange(target,range){const el=$(target),sel=window.getSelection();if(!el)return;el.focus();if(range&&sel){try{sel.removeAllRanges();sel.addRange(range);}catch{}}}
  function insertEquation(target){
    const el=$(target);if(!el)return;
    if(window.MEP32?.saveEditorRange)window.MEP32.saveEditorRange(target);
    if(window.MEP32?.insertMath){window.MEP32.insertMath(target);return;}
    const range=editorRange(target),value=prompt('Nhập công thức LaTeX (không cần dấu $):','\\frac{a}{b}');if(!value)return;
    restoreEditorRange(target,range);document.execCommand('insertHTML',false,`<span>\\(${esc(value)}\\)</span>`);typeset(el);
  }
  function insertTable(target){
    const range=editorRange(target),raw=prompt('Nhập số hàng x số cột (ví dụ 3x4):','2x2');if(!raw)return;
    const match=String(raw).match(/^\s*(\d{1,2})\s*[x×]\s*(\d{1,2})\s*$/i);if(!match)return alert('Nhập theo dạng 3x4.');
    const rows=Math.min(15,Math.max(1,Number(match[1]))),cols=Math.min(10,Math.max(1,Number(match[2])));restoreEditorRange(target,range);
    let html='<table style="border-collapse:collapse;width:100%"><tbody>';
    for(let r=0;r<rows;r++){html+='<tr>';for(let c=0;c<cols;c++)html+='<td style="border:1px solid #8795a5;padding:6px;min-width:40px">&nbsp;</td>';html+='</tr>';}
    html+='</tbody></table><p></p>';document.execCommand('insertHTML',false,html);
  }
  function insertImage(target){const range=editorRange(target),input=document.createElement('input');input.type='file';input.accept='image/*';input.onchange=()=>{const file=input.files?.[0];if(!file)return;if(file.size>5*1024*1024)return alert('Ảnh chèn trực tiếp tối đa 5 MB.');const reader=new FileReader();reader.onload=()=>{restoreEditorRange(target,range);document.execCommand('insertHTML',false,`<img src="${String(reader.result).replace(/"/g,'')}" alt="Hình minh họa" style="max-width:100%;height:auto">`);};reader.readAsDataURL(file);};input.click();}
  function renderQuestion(q){
    const saved=currentSession.answers[q.id]??'';
    const savedHtml=currentSession.answerHtml?.[q.id]||'';
    const qtype=typeOf(q),isMC=qtype.includes('nhiều lựa chọn'),isTF=qtype.includes('đúng')&&qtype.includes('sai'),isShort=qtype.includes('trả lời ngắn');
    let answerHtml='';
    if(isMC){
      answerHtml=`<div class="student-options">${(q.options||[]).map((o,i)=>`<label class="student-option"><input type="radio" name="ans-${esc(q.id)}" data-student-q="${esc(q.id)}" data-student-kind="mc" value="${'ABCD'[i]}" ${saved==='ABCD'[i]?'checked':''}><span><b>${'ABCD'[i]}.</b> ${renderOption(o,q.optionHtmls?.[i])}</span></label>`).join('')}</div>`;
    }else if(isTF){
      const statements=q.statements||q.options||[];const values=Array.isArray(saved)?saved:String(saved||'').split('');
      answerHtml=`<div class="student-tf-grid">${['a','b','c','d'].map((l,i)=>`<div class="student-tf-row"><div class="student-tf-statement"><b>${l})</b> ${renderOption(statements[i]||'',q.statementHtmls?.[i]||q.optionHtmls?.[i])}</div><label><input type="radio" name="tf-${esc(q.id)}-${i}" data-student-q="${esc(q.id)}" data-student-kind="tf" data-student-index="${i}" value="Đ" ${values[i]==='Đ'?'checked':''}> Đúng</label><label><input type="radio" name="tf-${esc(q.id)}-${i}" data-student-q="${esc(q.id)}" data-student-kind="tf" data-student-index="${i}" value="S" ${values[i]==='S'?'checked':''}> Sai</label></div>`).join('')}</div>`;
    }else if(isShort){
      const target=`studentShort_${esc(q.id)}`;
      answerHtml=`<div class="student-response-editor">${richToolbar(target)}<div id="${target}" class="student-rich-editor student-short-answer" contenteditable="true" role="textbox" aria-multiline="true" data-student-q="${esc(q.id)}" data-student-kind="short-html" data-placeholder="Nhập đáp án ngắn; có thể chèn công thức toán, bảng hoặc ảnh">${normalizeHtml(savedHtml)||`<p>${esc(saved)}</p>`}</div><div class="student-question-actions"><button type="button" onclick="MEPStudentPortal.sendQuestionDraft('${esc(q.id)}')">Gửi tạm đáp án câu này</button><span class="small muted">Có thể sửa tiếp trước khi nộp toàn bài.</span></div></div>`;
    }else if(isEssay(q)){
      const files=(currentSession.attachments?.[q.id]||[]).map(x=>`<span class="badge">${esc(x.name)}</span>`).join(' '),target=`studentEssay_${esc(q.id)}`;
      answerHtml=`<div class="student-essay-answer student-response-editor">${richToolbar(target)}<div id="${target}" class="student-rich-editor" contenteditable="true" role="textbox" aria-multiline="true" data-student-q="${esc(q.id)}" data-student-kind="essay-html" data-placeholder="Nhập lời giải chi tiết; có thể chèn công thức toán, bảng và ảnh">${normalizeHtml(savedHtml||saved)||'<p></p>'}</div><label class="small">Đính kèm ảnh chụp bài làm hoặc PDF</label><input type="file" accept="image/*,.pdf" capture="environment" multiple data-student-q="${esc(q.id)}" data-student-kind="file"><div class="student-attachments">${files}</div><div class="student-question-actions"><button type="button" onclick="MEPStudentPortal.sendQuestionDraft('${esc(q.id)}')">Gửi tạm đáp án câu này</button><span class="small muted">Bản tạm vẫn có thể chỉnh sửa.</span></div></div>`;
    }else{
      const target=`studentText_${esc(q.id)}`;
      answerHtml=`<div class="student-response-editor">${richToolbar(target)}<div id="${target}" class="student-rich-editor student-long-answer" contenteditable="true" role="textbox" aria-multiline="true" data-student-q="${esc(q.id)}" data-student-kind="text-html" data-placeholder="Nhập câu trả lời; có thể chèn công thức toán, bảng hoặc ảnh">${normalizeHtml(savedHtml)||`<p>${esc(saved)}</p>`}</div><div class="student-question-actions"><button type="button" onclick="MEPStudentPortal.sendQuestionDraft('${esc(q.id)}')">Gửi tạm đáp án câu này</button></div></div>`;
    }
    const feedback=feedbackMode()==='immediate'?`<div class="student-feedback" id="feedback-${esc(q.id)}" aria-live="polite"></div>`:'';
    return `<article class="student-question" id="question-${esc(q.id)}"><div class="student-q-head"><b>Câu ${Number(q.studentNumber||q.questionNumber||q.number||1)}</b><span>${Number(q.score)>0?Number(q.score).toLocaleString('vi-VN')+' điểm':''}</span></div><div class="student-q-content">${renderRichQuestion(q)}</div>${answerHtml}${feedback}</article>`;
  }
  function renderOption(value,html){
    const rich=normalizeHtml(html||'');if(meaningfulHtml(rich))return rich;
    const raw=String(value??'').trim();if(!raw||/^[.·…\-–—]+$/.test(raw))return '';
    const renderer=window.MathExamMarkdown?.renderMarkdownPreview;
    return renderer?renderer(raw):esc(raw);
  }
  function typeset(root){
    if(!root)return;const run=()=>window.MathJax?.typesetPromise?.([root])?.catch(e=>console.warn('MathJax student render failed',e));
    if(window.MathJax?.startup?.promise)window.MathJax.startup.promise.then(run).catch(e=>console.warn('MathJax startup failed',e));else if(window.MathJax?.typesetPromise)run();
  }
  function updateAnswerCounters(){
    if(!currentSession)return;
    const count=currentSession.items.filter(q=>answerPresent(currentSession.answers?.[q.id])||answerPresent(currentSession.answerHtml?.[q.id])).length;
    if($('studentAnsweredCount'))$('studentAnsweredCount').textContent=`${count}/${currentSession.items.length} đã trả lời`;
    if($('studentNavSummary'))$('studentNavSummary').textContent=`${count}/${currentSession.items.length} câu đã có nội dung`;
  }
  function renderAnswerNavigator(){
    const root=$('studentAnswerNavItems');if(!root||!currentSession)return;
    const groups=core().groupQuestions(currentSession.items);let html='';
    groups.forEach(g=>{html+=`<section class="student-nav-section"><b>${esc(g.name)}</b><div class="student-answer-nav-grid">${g.items.map((q,i)=>{const answered=answerPresent(currentSession.answers?.[q.id])||answerPresent(currentSession.answerHtml?.[q.id]),draft=!!currentSession.questionDrafts?.[q.id],cls=answered?(draft?'drafted':'answered'):'unanswered';return `<button type="button" class="student-nav-question ${cls}" data-nav-q="${esc(q.id)}" title="${answered?(draft?'Đã gửi tạm, còn sửa được':'Đã trả lời'):'Chưa trả lời'}" onclick="MEPStudentPortal.goToQuestion('${esc(q.id)}')">${Number(q.studentNumber||q.questionNumber||q.number||i+1)}</button>`;}).join('')}</div></section>`;});
    root.innerHTML=html;updateAnswerCounters();
  }
  function goToQuestion(qid){
    if(!currentSession)return;
    const groupIndex=core().groupQuestions(currentSession.items).findIndex(g=>g.items.some(q=>q.id===qid));
    if(sectionMode==='part'&&groupIndex>=0&&groupIndex!==activeSection){activeSection=groupIndex;renderStudentWorkspace();}
    requestAnimationFrame(()=>{const el=$(`question-${qid}`);el?.scrollIntoView({behavior:'smooth',block:'start'});el?.classList.add('student-question-focus');setTimeout(()=>el?.classList.remove('student-question-focus'),1200);});
  }
  function updateQuestionNavStatus(qid){
    if(!currentSession)return;
    const btn=document.querySelector(`[data-nav-q="${CSS.escape(qid)}"]`);
    if(btn){const answered=answerPresent(currentSession.answers?.[qid])||answerPresent(currentSession.answerHtml?.[qid]),draft=!!currentSession.questionDrafts?.[qid];btn.classList.toggle('answered',answered&&!draft);btn.classList.toggle('drafted',answered&&draft);btn.classList.toggle('unanswered',!answered);btn.title=answered?(draft?'Đã gửi tạm, còn sửa được':'Đã trả lời'):'Chưa trả lời';}
    updateAnswerCounters();
  }
  function updateQuestionNavStatus(qid){
    if(!currentSession)return;
    const btn=document.querySelector(`[data-nav-q="${CSS.escape(qid)}"]`);
    if(btn){const answered=answerPresent(currentSession.answers?.[qid])||answerPresent(currentSession.answerHtml?.[qid]),draft=!!currentSession.questionDrafts?.[qid];btn.classList.toggle('answered',answered&&!draft);btn.classList.toggle('drafted',answered&&draft);btn.classList.toggle('unanswered',!answered);btn.title=answered?(draft?'Đã gửi tạm, còn sửa được':'Đã trả lời'):'Chưa trả lời';}
    updateAnswerCounters();
  }
  function collectQuestionAnswer(qid){
    const els=[...document.querySelectorAll(`[data-student-q="${CSS.escape(qid)}"]`)].filter(x=>x.dataset.studentKind!=='file');
    if(!els.length)return undefined;
    const kind=els[0].dataset.studentKind;
    if(kind==='tf'){const values=['','','',''];els.forEach(x=>{if(x.checked)values[Number(x.dataset.studentIndex)]=x.value;});return values.join('');}
    if(kind==='mc')return document.querySelector(`input[name="ans-${CSS.escape(qid)}"]:checked`)?.value||'';
    const editor=els.find(x=>x.isContentEditable);
    if(editor){const html=normalizeHtml(editor.innerHTML);currentSession.answerHtml=currentSession.answerHtml||{};currentSession.answerHtml[qid]=html;return kind==='essay-html'?html:plainFromHtml(html);}
    return els[0].value??'';
  }
  function saveStudentAnswer(el){
    if(!currentSession||currentSession.submitted)return;
    const qid=el.dataset.studentQ,kind=el.dataset.studentKind;let value='';
    if(kind==='tf'){
      const nodes=[...document.querySelectorAll(`[data-student-q="${CSS.escape(qid)}"][data-student-kind="tf"]`)];const values=['','','',''];nodes.forEach(x=>{if(x.checked)values[Number(x.dataset.studentIndex)]=x.value;});value=values.join('');
    }else if(kind==='mc')value=document.querySelector(`input[name="ans-${CSS.escape(qid)}"]:checked`)?.value||'';
    else if(el.isContentEditable){const html=normalizeHtml(el.innerHTML);currentSession.answerHtml=currentSession.answerHtml||{};currentSession.answerHtml[qid]=html;value=kind==='essay-html'?html:plainFromHtml(html);}
    else value=el.value;
    currentSession.answers[qid]=value;database().activeStudentSession=currentSession;scheduleSave();updateQuestionNavStatus(qid);
    if(feedbackMode()==='immediate'){
      const q=currentSession.items.find(x=>x.id===qid);if(q&&!isEssay(q)&&answerPresent(value)){const correct=core().isCorrect(q,value);playFeedback(correct);const feedback=$('feedback-'+qid);if(feedback){feedback.textContent=correct?'Đúng rồi! Em làm tốt lắm.':'Chưa chính xác. Em thử kiểm tra lại kiến thức nhé.';feedback.classList.toggle('correct',correct);feedback.classList.toggle('wrong',!correct);}}
    }
  }
  function sendQuestionDraft(qid){
    if(!currentSession||currentSession.submitted)return;
    const q=currentSession.items.find(x=>x.id===qid);if(!q)return;
    const value=collectQuestionAnswer(qid);if(value!==undefined)currentSession.answers[qid]=value;
    const hasAttachment=(currentSession.attachments?.[qid]||[]).length>0;
    if(!answerPresent(currentSession.answers[qid])&&!answerPresent(currentSession.answerHtml?.[qid])&&!hasAttachment)return alert('Em hãy nhập đáp án hoặc đính kèm tệp trước khi gửi tạm.');
    currentSession.questionDrafts=currentSession.questionDrafts||{};currentSession.questionDrafts[qid]={sentAt:new Date().toISOString(),editable:true};
    database().activeStudentSession=currentSession;flushSave();updateQuestionNavStatus(qid);
    alert('Đã lưu tạm câu trả lời. Em vẫn có thể sửa câu này cho đến khi bấm “Gửi bài làm”.');
  }
  async function saveStudentFiles(el){
    if(!currentSession)return;const qid=el.dataset.studentQ,files=[...(el.files||[])];
    try{
      const current=currentSession.attachments?.[qid]||[];const added=[];
      for(const file of files){if(file.size>8*1024*1024)throw new Error(`Tệp ${file.name} vượt quá 8 MB.`);if(!/^image\//i.test(file.type)&&file.type!=='application/pdf')throw new Error(`Không hỗ trợ loại tệp ${file.name}.`);
        const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('Không đọc được tệp đính kèm.'));reader.readAsDataURL(file);});
        added.push({name:file.name,type:file.type,size:file.size,dataUrl});
      }
      currentSession.attachments=currentSession.attachments||{};currentSession.attachments[qid]=[...current,...added].slice(0,8);
      database().activeStudentSession=currentSession;flushSave();const row=el.closest('.student-essay-answer')?.querySelector('.student-attachments');if(row)row.innerHTML=currentSession.attachments[qid].map(x=>`<span class=\"badge\">${esc(x.name)}</span>`).join(' ');
    }catch(e){alert(e.message||String(e));}finally{el.value='';}
  }
  function playFeedback(correct){
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      const ctx=new Audio();const now=ctx.currentTime;
      if(correct){
        // Short filtered-noise bursts give a soft applause/clap cue without an external audio file.
        const sampleRate=ctx.sampleRate,burstLength=Math.floor(sampleRate*.075);
        const buffer=ctx.createBuffer(1,burstLength,sampleRate),channel=buffer.getChannelData(0);
        for(let i=0;i<burstLength;i++){const envelope=Math.pow(1-i/burstLength,2);channel[i]=(Math.random()*2-1)*envelope;}
        [0,.16,.34,.53].forEach((offset,index)=>{
          const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
          src.buffer=buffer;filter.type='highpass';filter.frequency.value=500+index*90;
          gain.gain.setValueAtTime(.0001,now+offset);gain.gain.exponentialRampToValueAtTime(.32,now+offset+.006);gain.gain.exponentialRampToValueAtTime(.0001,now+offset+.09);
          src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start(now+offset);src.stop(now+offset+.1);
        });
      }else{
        [{f:190,t:0,d:.17},{f:145,t:.20,d:.22}].forEach(x=>{
          const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sawtooth';osc.frequency.value=x.f;
          gain.gain.setValueAtTime(.0001,now+x.t);gain.gain.exponentialRampToValueAtTime(.09,now+x.t+.02);gain.gain.exponentialRampToValueAtTime(.0001,now+x.t+x.d);
          osc.connect(gain);gain.connect(ctx.destination);osc.start(now+x.t);osc.stop(now+x.t+x.d+.02);
        });
      }
      setTimeout(()=>ctx.close().catch(()=>{}),1100);
    }catch(e){console.debug('Audio feedback unavailable',e);}
  }
  function setSectionMode(mode){sectionMode=mode==='part'?'part':'all';activeSection=0;if(currentSession)renderStudentWorkspace();}
  function moveSection(offset){if(!currentSession)return;activeSection=Math.max(0,Math.min(core().groupQuestions(currentSession.items).length-1,activeSection+Number(offset||0)));renderStudentWorkspace();}
  function startTimer(){
    stopTimer();
    const tick=()=>{
      if(!currentSession)return stopTimer();
      const left=currentSession.endAt-Date.now();$('studentTimer').textContent=formatClock(left);
      $('studentTimer').classList.toggle('urgent',left<=60000);
      const notice=$('studentTimerNotice');if(notice){if(left<=0){notice.textContent='Đã hết giờ. Hệ thống đang tự động gửi bài.';notice.className='notice warn';}else if(left<=60000){notice.textContent='CẢNH BÁO: Chỉ còn 1 phút. Em hãy kiểm tra và gửi bài ngay.';notice.className='notice warn timer-warning';}else if(left<=300000){notice.textContent='Sắp hết giờ: còn 5 phút. Hãy rà soát câu trả lời.';notice.className='notice warn timer-warning';}else{notice.textContent='Em có thể gửi bài bất cứ lúc nào. Hệ thống sẽ tự động gửi khi hết giờ.';notice.className='notice';}}
      if(left<=0){stopTimer();submitExam(true);}
    };
    tick();timerHandle=setInterval(tick,1000);
  }
  function stopTimer(){if(timerHandle){clearInterval(timerHandle);timerHandle=null;}}
  function submitExam(auto=false){
    if(!currentSession||submitBusy||currentSession.submitted)return;
    if(!auto&&!confirm('Em muốn gửi bài ngay bây giờ? Sau khi gửi sẽ không thể chỉnh sửa câu trả lời.'))return;
    submitBusy=true;currentSession.items.forEach(q=>{const v=collectQuestionAnswer(q.id);if(v!==undefined)currentSession.answers[q.id]=v;});currentSession.submitted=true;flushSave();
    stopTimer();
    const db=database();
    const subjectId=core().SUBJECTS.find(x=>x.name===currentSession.subject)?.id;
    const subject=db.subjects?.find(x=>x.id===subjectId);
    const tfType=subject?.types?.find(x=>/đúng\s*\/\s*sai/i.test(x.name||''));
    const result=core().scoreAttempt(currentSession.items,currentSession.answers,tfType?.scoring||{});
    const isPreview=!!currentSession.isPreview;
    const submittedAt=new Date().toISOString(),p=currentSession.studentProfile;
    const saved={id:`result-${Date.now()}`,examId:currentSession.examId,examTitle:currentSession.examTitle,subject:currentSession.subject,grade:currentSession.grade,studentName:p.name,className:p.className,school:p.school,residence:p.residence||'',studentKey:currentSession.studentKey,correct:result.correct,wrong:result.wrong,score:result.score,earned:result.earned,total:result.total,questionCount:result.totalQuestions,pendingEssay:result.pendingEssay,submittedAt,startedAt:currentSession.startedAt,autoSubmitted:!!auto,deliveryMode:currentSession.mode,feedbackMode:feedbackMode(),allowReview:currentSession.config.allowReview===true&&feedbackMode()!=='score-only',answers:clone(currentSession.answers||{}),answerHtml:clone(currentSession.answerHtml||{}),questionDrafts:clone(currentSession.questionDrafts||{}),attachments:clone(currentSession.attachments||{}),reviewItems:currentSession.config.allowReview===true&&feedbackMode()!=='score-only'?clone(currentSession.items):undefined,partialScore:result.pendingEssay>0};
    if(currentSession.config.saveResults&&!currentSession.isPreview){db.studentResults=db.studentResults||[];db.studentResults.push(saved);}
    db.activeStudentSession=null;flushSave();
    currentSession=null;submitBusy=false;
    $('studentTestView')?.classList.add('hidden');$('studentHomeView')?.classList.remove('hidden');
    setStudentTab('results');
    const persistence=isPreview?'Đây là lượt xem thử của giáo viên; kết quả không được ghi vào sổ học sinh.':(configById(saved.examId)?.saveResults!==false?'Kết quả đã được lưu.':'Giáo viên không bật lưu kết quả; kết quả chỉ hiển thị ở thông báo này.');
    const summary=feedbackMode()==='score-only'?`Điểm tổng hợp: ${result.score.toLocaleString('vi-VN',{maximumFractionDigits:2})}/10\nSố câu đúng: ${result.correct}\nSố câu sai: ${result.wrong}`:`Số câu đúng: ${result.correct}\nSố câu sai: ${result.wrong}\nĐiểm: ${result.score.toLocaleString('vi-VN',{maximumFractionDigits:2})}/10`;
    alert(`${auto?'Đã hết giờ, hệ thống tự động gửi bài.':'Em đã nộp bài thành công.'}\n\n${summary}${result.pendingEssay?`\nCòn ${result.pendingEssay} câu tự luận cần giáo viên chấm; điểm hiện tại là tạm tính.`:''}\n${persistence}`);
    renderStudentResults();renderPublishingList();if(isPreview)setMode('teacher');
  }
  function teacherPreviewPublishedExam(examId){
    const exam=examById(examId),cfg=configById(examId);if(!exam||!cfg)return alert('Không tìm thấy đề để xem thử.');
    if(!onlineItems(exam).length)return alert('Đề chưa có câu hỏi được nhận dạng để xem thử.');
    setMode('student');
    startExam(examId,{teacherPreview:true});
  }
  function reviewResult(resultId){
    const row=(database()?.studentResults||[]).find(x=>x.id===resultId);if(!row||row.allowReview!==true||row.feedbackMode==='score-only'||!Array.isArray(row.reviewItems))return alert('Giáo viên chưa cho phép xem lại đáp án chi tiết của bài này.');
    const html=row.reviewItems.map((q,i)=>{const answer=row.answers?.[q.id],expected=String(q.answer||'');const essay=isEssay(q);const correct=!essay&&core().isCorrect(q,answer);const attachment=(row.attachments?.[q.id]||[]).map(x=>`<div class=\"small\">Tệp đính kèm: ${esc(x.name)}</div>`).join('');return `<article class=\"student-question\"><b>Câu ${Number(q.studentNumber||i+1)}</b><div class=\"student-q-content\">${renderRichQuestion(q)}</div><div><b>Bài làm:</b> ${essay?normalizeHtml(answer)||'Chưa trả lời':esc(Array.isArray(answer)?answer.join(''):answer||'Chưa trả lời')}</div>${attachment}<div class=\"notice ${essay?'warn':correct?'good':'warn'}\">${essay?'Câu tự luận chờ giáo viên chấm.':correct?'Đúng':'Chưa đúng'}${!essay?` · Đáp án: ${esc(expected)}`:''}</div></article>`;}).join('');
    window.openModal?.(`Xem lại bài làm · ${row.examTitle}`,`<p><b>${esc(row.studentName)}</b> · ${esc(row.className)} · Điểm ${Number(row.score).toLocaleString('vi-VN',{maximumFractionDigits:2})}/10</p><div style=\"max-height:65vh;overflow:auto\">${html}</div>`);typeset(document.getElementById('modalBody'));
  }
  function refreshStudentSession(){
    if(!currentSession||currentSession.submitted)return alert('Không có phiên làm bài đang mở để làm mới.');
    if(Date.now()>=Number(currentSession.endAt||0)){submitExam(true);return;}
    if(!confirm('Làm mới giao diện bài làm? Hệ thống sẽ lưu các câu trả lời hiện tại rồi tải lại màn hình. Em sẽ tiếp tục đúng lượt đang làm; thời gian vẫn tiếp tục đếm, không mất đáp án và không bị tính thêm lượt.'))return;
    const buttons=[$('studentRefreshSessionBtn'),$('studentRefreshSessionBtnBottom')].filter(Boolean);
    buttons.forEach(b=>{b.disabled=true;b.textContent='Đang lưu…';});
    try{
      // Collect every currently rendered answer before replacing the renderer.
      // Questions in other sections are already present in the persisted session and remain untouched.
      currentSession.items.forEach(q=>{
        const value=collectQuestionAnswer(q.id);
        if(value!==undefined)currentSession.answers[q.id]=value;
      });
      currentSession.sectionMode=sectionMode;
      currentSession.currentSection=activeSection;
      currentSession.lastRefreshedAt=new Date().toISOString();
      currentSession.submitted=false;
      database().activeStudentSession=clone(currentSession);
      const result=flushSave();
      if(result?.saved===false||result?.error)throw new Error(result.error||'Không xác nhận được dữ liệu đã lưu.');
      // Keep the same session ID, student key, startedAt, endAt, answers and attempt counter.
      // App initialization restores activeStudentSession; it does not call startExam or add an attempt.
      window.location.reload();
    }catch(e){
      buttons.forEach(b=>{b.disabled=false;b.textContent='↻ Làm mới giao diện';});
      alert('Chưa thể làm mới vì lưu dữ liệu chưa thành công. Bài làm hiện tại vẫn được giữ trên màn hình. Chi tiết: '+(e.message||e));
    }
  }
  function closeStudentTest(){
    if(!currentSession)return;
    if(!confirm('Thoát khỏi bài làm? Câu trả lời hiện tại sẽ được giữ trong phiên đang làm; đồng hồ vẫn tiếp tục chạy khi quay lại.'))return;
    flushSave();$('studentTestView')?.classList.add('hidden');$('studentHomeView')?.classList.remove('hidden');renderStudentList();
  }
  function continueStudentExam(){
    const saved=database()?.activeStudentSession;
    if(!saved||saved.endAt<=Date.now()){if(saved){currentSession=saved;startTimer();}return alert('Không có bài đang làm để tiếp tục.');}
    if(currentSession&&currentSession.id!==saved.id)return alert('Đang có một phiên làm bài khác.');
    currentSession=saved;currentSession.answers||={};currentSession.answerHtml||={};currentSession.questionDrafts||={};currentSession.attachments||={};
    studentProfile=saved.studentProfile;sectionMode=saved.sectionMode||'all';activeSection=Number(saved.currentSection||0);
    renderStudentWorkspace();if(!timerHandle)startTimer();
  }
  function resumeSession(){
    const saved=database()?.activeStudentSession;
    if(!saved||!saved.examId)return;
    setMode('student');
    currentSession=saved;currentSession.answers||={};currentSession.answerHtml||={};currentSession.questionDrafts||={};currentSession.attachments||={};currentSession.config.feedbackMode||='after-submit';currentSession.submitted=false;studentProfile=saved.studentProfile;sectionMode=saved.sectionMode||'all';activeSection=Number(saved.currentSection||0);
    if($('studentSchool'))$('studentSchool').value=studentProfile.school||'';
    if($('studentClassName'))$('studentClassName').value=studentProfile.className||'';
    if($('studentResidence'))$('studentResidence').value=studentProfile.residence||'';
    if($('studentName'))$('studentName').value=studentProfile.name||'';
    renderStudentWorkspace();
    // If the app was closed or refreshed after the deadline, startTimer() immediately auto-submits
    // this same attempt instead of leaving an expired session stranded in the database.
    startTimer();
  }
  function bindEvents(){
    $('studentExamBody')?.addEventListener('change',e=>{const el=e.target.closest('[data-student-q]');if(el)saveStudentAnswer(el);});
    $('studentExamBody')?.addEventListener('input',e=>{const el=e.target.closest('[data-student-q]');if(el&&['text','text-html','short','short-html','essay','essay-html'].includes(el.dataset.studentKind))saveStudentAnswer(el);});
    $('studentExamBody')?.addEventListener('focusout',e=>{const el=e.target.closest('[data-student-q][contenteditable=\"true\"]');if(el){saveStudentAnswer(el);typeset(el);}});
    $('studentExamBody')?.addEventListener('change',e=>{const el=e.target.closest('input[type=file][data-student-kind="file"]');if(el)saveStudentFiles(el);});
    $('publishSubject')?.addEventListener('change',()=>{populatePublishOptions();});
    $('publishGrade')?.addEventListener('change',()=>{populatePublishOptions();});
    $('publishExam')?.addEventListener('change',updatePublishForm);
    $('publishResultExamFilter')?.addEventListener('change',renderPublishingList);
    $('publishCategory')?.addEventListener('change',()=>{const exam=examById($('publishExam').value);setDurationFields(core().durationDefault($('publishCategory').value,exam?.time));if(exam)$('publishPath').textContent=core().storagePath({subjectId:$('publishSubject').value,grade:exam.grade,category:$('publishCategory').value},exam);});
    $('publishMode')?.addEventListener('change',()=>{const exam=examById($('publishExam').value);if(exam)renderEssayStatus(exam);});
    document.querySelectorAll('[data-student-tab]').forEach(b=>b.addEventListener('click',()=>setStudentTab(b.dataset.studentTab)));
    window.addEventListener('pagehide',flushSave);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushSave();});
  }
  function init(event){
    appApi=event?.detail||null;
    if(!database()||!$('studentPortal'))return;
    const db=database();db.examPublishing=Array.isArray(db.examPublishing)?db.examPublishing:[];db.studentResults=Array.isArray(db.studentResults)?db.studentResults:[];db.studentAttemptCounters=Array.isArray(db.studentAttemptCounters)?db.studentAttemptCounters:[];db.examPublishing.forEach(c=>{if(!['immediate','after-submit','score-only'].includes(c.feedbackMode))c.feedbackMode='after-submit';});
    // Keep every existing exam in the same logical library; no saved exam is published by migration.
    db.exams.forEach(ex=>{if(!db.examPublishing.some(c=>c.examId===ex.id)){const sid=core().SUBJECTS.find(s=>s.name===ex.subject)?.id||'math';const cfg=core().normalizePublishConfig({examId:ex.id,subjectId:sid,grade:ex.grade||9,category:'periodic_final',deliveryMode:'none',durationMinutes:core().durationDefault('periodic_final',ex.time),attemptLimit:1,saveResults:true},ex);db.examPublishing.push(cfg);}});
    save();
    bindEvents();populatePublishOptions();renderPublishingList();restoreProfile();renderStudentList();
    document.querySelectorAll('[data-mode-switch]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.modeSwitch)));
    setMode('teacher');
    resumeSession();
  }
  window.MEPStudentPortal={
    setMode,setStudentTab,startExam,teacherPreviewPublishedExam,submitExam,setSectionMode,moveSection,savePublishConfig,editConfig,insertEquation,insertTable,insertImage,richToolbar,normalizeHtml,addPublishedExamQuestion,addPublishedExamSection,removePublishedExamQuestion,renamePublishedExamSection,removePublishedExamSection,saveAndPreviewPublishedExam,saveAndTryPublishedExam,
    openEssayConverter,saveEssayConversion,editPublishedExam,savePublishedExamEdits,closeStudentTest,refreshStudentSession,reviewResult,previewPublishedExam,
    sendQuestionDraft,goToQuestion,renderAnswerNavigator,continueStudentExam,
    get db(){return database();},get currentSession(){return currentSession;},
    refresh(){populatePublishOptions();renderPublishingList();renderStudentList();},
    init
  };
  window.addEventListener('math-exam:workspace-ready',init);
})();
