/* Shuffle workflow V.3.4.8 — saved source exams, preview/edit, part/question controls, automatic persistence. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id), val=id=>$(id)?.value??'';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const TYPES=[
    'Trắc nghiệm nhiều lựa chọn','Trắc nghiệm đúng / sai','Trắc nghiệm trả lời ngắn',
    'Trắc nghiệm ghép cột','Trắc nghiệm sắp xếp','Tự luận'
  ];
  const ROMAN=['I','II','III','IV','V','VI','VII','VIII'];
  const uidLocal=()=>typeof uid==='function'?uid():Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  const plain=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  const typeOf=q=>normalizeQuestionType(q?._type||q?.type||q?.typeShort||'Tự luận');
  const stableGroups=items=>{
    const map=new Map();for(const q of items||[]){const t=typeOf(q);if(!map.has(t))map.set(t,[]);map.get(t).push({...q,_type:t,type:t});}
    return [...TYPES.filter(t=>map.has(t)).map(t=>[t,map.get(t)]),...([...map.entries()].filter(([t])=>!TYPES.includes(t)))];
  };
  const nativeGroups=items=>{const out=[];let key='';for(const q of items||[]){const t=typeOf(q),k=`${q.section||t}::${t}`;if(k!==key){out.push([t,[]]);key=k;}out[out.length-1][1].push({...q,_type:t,type:t});}return out;};
  function shuffle(a){const x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;}
  function bankGroups(){const map=new Map();(db.bank||[]).filter(q=>!q.subject||q.subject===subject().name).forEach(q=>{const source=String(q.bankName||q.sourceFile||q.sourceName||'Ngân hàng hiện tại'),grade=String(q.grade||''),key=source+'||'+grade;if(!map.has(key))map.set(key,{key,source,grade,items:[]});map.get(key).items.push(q);});return [...map.values()];}
  function savedOriginals(){return (db.exams||[]).filter(e=>e.fromUpload&&(e.isSourceExam||e.sourceDocxId||e.sourceDocx)&&!e.isShuffledVariant);}
  function sourceDocxFor(e){if(e?.sourceDocx)return e.sourceDocx;return (db.importedDocuments||[]).find(x=>x.id===e?.sourceDocxId)?.data||'';}
  function renderSources(){
    const mode=val('shuffleSourceMode')||'matrix',bank=$('shuffleBankSourceBox'),matrix=$('shuffleMatrixSourceBox'),upload=$('shuffleUploadSourceBox'),saved=$('shuffleSavedSourceBox');
    if(bank)bank.classList.toggle('hidden',mode!=='bank');if(matrix)matrix.classList.toggle('hidden',mode!=='matrix');if(upload)upload.classList.toggle('hidden',mode!=='upload');if(saved)saved.classList.toggle('hidden',mode!=='saved');
    const bs=$('shuffleBankSource');if(bs){const gs=bankGroups(),old=bs.value;bs.innerHTML=gs.length?gs.map(g=>`<option value="${esc(g.key)}">${esc(g.source)} · Khối ${esc(g.grade||'?')} · ${g.items.length} câu</option>`).join(''):'<option value="">Chưa có câu hỏi</option>';if(gs.some(g=>g.key===old))bs.value=old;}
    const ms=$('shuffleMatrixSource');if(ms){const list=(db.matrices||[]).filter(m=>!m.subject||m.subject===subject().name),old=ms.value;ms.innerHTML=list.length?list.map(m=>`<option value="${esc(m.id)}">${esc(m.name)} · Khối ${m.grade}</option>`).join(''):'<option value="">Chưa có ma trận</option>';if(list.some(m=>m.id===old))ms.value=old;}
    const ss=$('shuffleSavedSource');if(ss){const list=savedOriginals(),old=ss.value;ss.innerHTML=list.length?'<option value="">Chọn đề gốc đã lưu…</option>'+list.map(e=>`<option value="${esc(e.id)}">${esc(e.sourceName||e.title)} · ${esc(e.subject||'')} ${e.grade||''}</option>`).join(''):'<option value="">Chưa có đề gốc đã lưu</option>';if(list.some(e=>e.id===old))ss.value=old;}
    const up=$('shuffleUploadPath');if(up)up.value=window.__pendingShuffleSource?.name||'';
    const saveBtn=[...document.querySelectorAll('#shuffle button')].find(b=>/Lưu đề gốc/i.test(b.textContent||''));if(saveBtn){saveBtn.disabled=!(mode==='upload'&&!!window.__pendingShuffleSource);saveBtn.title=saveBtn.disabled?'Chỉ bật sau khi đã tải một file đề gốc lên':'';}
    const savedInfo=$('shuffleSavedSourceInfo');if(savedInfo){const e=savedOriginals().find(x=>x.id===ss?.value);savedInfo.textContent=e?`Đề gốc: ${e.sourceName||e.title}. ${e.questionItems?.length||0} câu đã nhận dạng.`:'';}
  }
  function sourceChanged(){db.settings=db.settings||{};db.settings.shuffleSource=val('shuffleSourceMode');saveDB();renderSources();const p=$('shufflePreview');if(p)p.textContent='Chọn nguồn đề, xem lại nội dung, sau đó tạo mã đề.';}
  function fillSources(){renderSources();if(!db.shuffleCodes?.length)window.MEP32_generateCodes?.();else window.MEP32?.renderCodesEnhanced?.();}
  async function importOriginalDocx(){
    try{
      const r=await window.mathExamDesktop.importDocx();if(r.canceled)return;
      if(typeof equationImportDecision==='function'&&!equationImportDecision(r,{keepMathType:$('shKeepMathType')?.checked!==false,keepEquation:$('shKeepEquation')?.checked!==false}))return;
      const items=parseExamDocxToItems(r.text||'',r.html||'');if(!items.length)throw new Error('Không nhận dạng được câu hỏi trong file. Cần cấu trúc PHẦN và Câu 1, Câu 2…');
      window.__pendingShuffleSource={...r,questionItems:items,importedAt:new Date().toISOString(),edited:false};
      if($('shuffleSourceMode'))$('shuffleSourceMode').value='upload';renderSources();
      $('shuffleUploadInfo').textContent=`Đã đọc ${items.length} câu từ ${r.name}. Đây mới là bản đang xem; nhấn “Lưu đề gốc” để đặt tên và dùng lại về sau.`;
      renderQuestionPreview(items,'ĐỀ GỐC ĐANG XEM');
      toast(`Đã đọc đề gốc ${r.name}: nhận diện ${items.length} câu. Chưa lưu vào thư viện.`);
    }catch(e){toast('Không nạp được đề DOCX: '+e.message);}
  }
  function saveOriginalExam(){
    const pending=window.__pendingShuffleSource;if(!pending)return toast('Hãy tải file DOCX nguồn trước.');
    if(window.__MEP348_savingOriginal)return toast('Đề gốc đang được lưu. Vui lòng chờ thao tác hiện tại hoàn tất.');
    const base=String(pending.name||'De_goc.docx').replace(/\.docx$/i,'');
    openModal('Lưu đề gốc vào thư viện',`<p>Đặt tên để nhận diện đề gốc trong danh sách nguồn tạo đề / trộn đề.</p><label>Tên đề gốc</label><input id="shuffleOriginalName" value="${esc(base)}" maxlength="180"><p class="small muted">Chọn “Lưu theo tên này” hoặc giữ tên mặc định của tệp đã tải lên.</p><div class="toolbar"><button class="primary" onclick="MEP347_commitOriginal(false)">Lưu theo tên này</button><button onclick="MEP347_commitOriginal(true)">Lưu tên mặc định</button><button onclick="closeModal()">Hủy</button></div>`);
  }
  function commitOriginal(useDefault){
    const pending=window.__pendingShuffleSource;if(!pending)return;
    if(window.__MEP348_savingOriginal)return;window.__MEP348_savingOriginal=true;
    const title=useDefault?String(pending.name||'De_goc.docx').replace(/\.docx$/i,''):String($('shuffleOriginalName')?.value||'').trim();
    if(!title){window.__MEP348_savingOriginal=false;return toast('Tên đề gốc không được để trống.');}
    try{
      const sourceDocxId=storeImportedDocx(pending,'shuffle-source');
      const grade=Number((pending.text||'').match(/(?:TOÁN|MÔN)[^\d]{0,12}([6-9])\b/i)?.[1]||val('examGrade')||9);
      const code=(pending.text||'').match(/Mã\s*đề\s*:?\s*([A-Z0-9_-]+)/i)?.[1]||'';
      const record={id:uidLocal(),title,sourceName:pending.name,subject:subject().name,grade,code,sourceDocxId,sourcePath:pending.filePath||'',fromUpload:true,isSourceExam:true,isShuffledVariant:false,edited:!!pending.edited,questionItems:pending.questionItems||[],text:pending.text||'',html:pending.html||'',equations:pending.equations||{},mathHandling:pending.mathHandling||{keepMathType:true,keepEquation:true},saved:new Date().toISOString()};
      db.exams=db.exams||[];db.exams.push(record);db.lastShuffleUploadId=record.id;db.settings=db.settings||{};db.settings.shuffleSource='saved';saveDB();window.__pendingShuffleSource=null;closeModal();$('shuffleSourceMode').value='saved';renderSources();$('shuffleSavedSource').value=record.id;renderQuestionPreview(record.questionItems,record.title);toast(`Đã lưu đề gốc “${title}”. Đề đã sẵn sàng trong danh sách nguồn.`);
    }catch(e){toast('Không lưu được đề gốc: '+e.message);}finally{window.__MEP348_savingOriginal=false;}
  }
  function makeCodes(n){
    if(!db.shuffleCodesFresh||!db.shuffleCodes||db.shuffleCodes.length!==n)window.MEP32_generateCodes?.();
    const codes=(db.shuffleCodes||[]).slice();if(codes.length!==n)throw new Error('Chưa tạo đủ mã đề.');
    if(new Set(codes.map(x=>String(x).trim().toUpperCase())).size!==codes.length)throw new Error('Mã đề bị trùng. Hãy tạo lại.');
    db.shuffleCodesFresh=false;saveDB();return codes;
  }
  function renderQuestionPreview(items,title){
    const box=$('shufflePreview');if(!box)return;
    const content=(items||[]).map((q,i)=>`<div class="question-card"><div class="qmeta">${esc(q.section||q.type||'')} · Câu ${q.questionNumber??q.number??i+1} · ${Number(q.score||0).toLocaleString('vi-VN')} điểm</div><div><b>${esc(q.text||'')}</b></div>${(q.options||[]).filter(Boolean).map((x,j)=>`<div>${'ABCD'[j]}. ${esc(x)}</div>`).join('')}<div class="small muted">Đáp án: ${esc(q.answer||'Chưa nhận dạng')} · Lời giải: ${esc(q.solution||'')}</div></div>`).join('');
    box.innerHTML=`<h3>${esc(title||'Xem trước đề nguồn')}</h3><div class="toolbar"><button type="button" onclick="MEP347_reviewSource()">Xem và chỉnh sửa nội dung</button></div>${content||'<p>Không có câu hỏi.</p>'}`;
  }
  function reviewSource(){
    const mode=val('shuffleSourceMode'),record=mode==='upload'?window.__pendingShuffleSource:savedOriginals().find(e=>e.id===val('shuffleSavedSource'));
    if(!record)return toast('Chọn/tải đề gốc trước khi xem.');
    const items=record.questionItems||[];
    const fields=items.map((q,i)=>`<div class="question-card"><div class="qmeta">${esc(q.section||q.type)} · Câu ${q.questionNumber??q.number??i+1}</div><label>Nội dung câu hỏi</label><div class="rich-editor" contenteditable="true" id="shReviewText${i}">${q.questionHtml||`<p>${esc(q.text||'')}</p>`}</div><label>Đáp án</label><div class="rich-editor" contenteditable="true" id="shReviewAnswer${i}"><p>${esc(q.answer||'')}</p></div><label>Lời giải / hướng dẫn chấm</label><div class="rich-editor" contenteditable="true" id="shReviewSolution${i}"><p>${esc(q.solution||q.markingGuide||'')}</p></div></div>`).join('');
    openModal('Xem và chỉnh sửa đề nguồn',`<p>Chỉnh sửa nội dung nhận dạng trước khi tạo đề. Bản DOCX gốc không bị ghi đè.</p><div style="max-height:65vh;overflow:auto">${fields}</div><div class="toolbar"><button class="primary" onclick="MEP347_saveSourceEdits()">Lưu chỉnh sửa nguồn</button><button onclick="closeModal()">Đóng</button></div>`);
    window.__MEP347_reviewRecord=record;window.__MEP347_reviewMode=mode;
  }
  function saveSourceEdits(){
    const record=window.__MEP347_reviewRecord;if(!record)return;
    (record.questionItems||[]).forEach((q,i)=>{const h=$('shReviewText'+i)?.innerHTML;if(h!==undefined){q.questionHtml=h;q.text=plain(h);q.sourceEdited=true;}const a=$('shReviewAnswer'+i)?.innerHTML;if(a!==undefined){q.answerHtml=a;q.answer=plain(a);}const s=$('shReviewSolution'+i)?.innerHTML;if(s!==undefined){q.solutionHtml=s;q.solution=plain(s);q.markingGuide=q.solution;}});
    record.edited=true;if(window.__MEP347_reviewMode==='saved')saveDB();closeModal();renderQuestionPreview(record.questionItems,record.title||record.name);toast('Đã lưu nội dung xem trước. Đề gốc DOCX không bị ghi đè.');
  }
  function showSelectedSavedSource(){const src=savedOriginals().find(e=>e.id===val('shuffleSavedSource'));if(src)renderQuestionPreview(src.questionItems||[],src.title||src.sourceName);}
  function selectedSource(){const mode=val('shuffleSourceMode');if(mode==='upload')return window.__pendingShuffleSource;if(mode==='saved')return savedOriginals().find(e=>e.id===val('shuffleSavedSource'));return null;}
  function makeGroups(items,native){const base=native?nativeGroups(items):stableGroups(items);return base.map(([type,qs])=>({type,questions:shuffle(qs.map(q=>({...q,_type:type,type})))}));}
  function applyOptions(groups){
    const freezeEssay=$('shSkipEssay')?.checked===true;
    let out=groups.map(g=>({...g,questions:/tự\s*luận/i.test(g.type)&&freezeEssay?g.questions.slice():shuffle(g.questions)}));
    if($('shShuffleParts')?.checked){
      if(freezeEssay){
        const slots=out.map((g,i)=>/tự\s*luận/i.test(g.type)?i:-1).filter(i=>i>=0),movable=shuffle(out.filter(g=>!/tự\s*luận/i.test(g.type)));let mi=0;
        out=out.map((g,i)=>slots.includes(i)?g:movable[mi++]);
      }else out=shuffle(out);
    }
    if($('shRenumberQuestions')?.checked)out.forEach(g=>g.questions.forEach((q,i)=>{q.sourceQuestionNumber=q.sourceQuestionNumber??q.questionNumber??q.number;q.displayNumber=i+1;q.questionNumber=i+1;q.number=i+1;}));
    return out;
  }
  function variantsFrom(items,{native,source,mode,codes,batchId,matrixId='',bankKey=''}){
    return codes.map(code=>{
      let groups=makeGroups(items,native);groups=applyOptions(groups);
      return {code,groups,questions:groups.flatMap(g=>g.questions),nativeSourceExamId:native?source.id:null,sourceExamId:source?.id||null,sourceDocxId:source?.sourceDocxId||'',sourceCode:source?.code||'',sourceMode:mode,matrixId,bankGroupKey:bankKey,grade:Number(source?.grade||val('examGrade')||9),batchId,options:{renumber:$('shRenumberQuestions')?.checked,shuffleParts:$('shShuffleParts')?.checked,skipEssay:$('shSkipEssay')?.checked,keepMathType:$('shKeepMathType')?.checked!==false,keepEquation:$('shKeepEquation')?.checked!==false}};
    });
  }
  function createShuffle(){
    try{
      const mode=val('shuffleSourceMode')||'matrix',n=Math.max(1,Math.min(50,Number(val('shCount')||4))),codes=makeCodes(n),batchId=uidLocal();let variants=[],label='';
      if(mode==='matrix'){
        const m=(db.matrices||[]).find(x=>x.id===val('shuffleMatrixSource'));if(!m)throw new Error('Chưa chọn ma trận.');
        for(const code of codes){const chosen=selectQuestionsForMatrix(m);if(chosen.shortages?.length||chosen.chosen?.length!==chosen.planned)throw new Error('Không đủ câu hỏi theo ma trận:\n'+(chosen.shortages||[]).slice(0,10).join('\n'));const qs=chosen.chosen.map(q=>({...q,_type:q.type||q._type}));variants.push(...variantsFrom(qs,{native:false,source:m,mode,codes:[code],batchId,matrixId:m.id}));}label=m.name;
      }else if(mode==='bank'){
        const g=bankGroups().find(x=>x.key===val('shuffleBankSource'));if(!g)throw new Error('Chưa chọn nhóm ngân hàng.');variants=variantsFrom(g.items,{native:false,source:g,mode,codes,batchId,bankKey:g.key});label=g.source;
      }else if(mode==='upload'||mode==='saved'){
        const src=selectedSource();if(!src)throw new Error(mode==='upload'?'Chưa tải đề gốc.':'Chưa chọn đề gốc đã lưu.');
        if(mode==='upload')throw new Error('Trước khi trộn, hãy nhấp “Lưu đề gốc” để đề có thể được dùng lại và khôi phục an toàn.');
        const items=src.questionItems||[];if(!items.length)throw new Error('Đề gốc chưa có danh sách câu hỏi.');
        if(src.edited)variants=variantsFrom(items,{native:false,source:src,mode,codes,batchId});
        else variants=variantsFrom(items,{native:true,source:src,mode,codes,batchId});label=src.title||src.sourceName;
      }
      db.lastShuffleBatchId=batchId;db.lastShuffle=variants;db.settings=db.settings||{};db.settings.shuffleSource=mode;saveDB();
      renderVariants(variants,label);toast(`Đã tạo ${variants.length} mã đề. Kiểm tra bản xem trước trước khi xuất DOCX.`);
    }catch(e){toast('Không thể tạo/trộn đề: '+e.message);}
  }
  function renderVariants(variants,label){
    const box=$('shufflePreview');if(!box)return;const html=variants.map(v=>`<div class="question-card"><h3>Mã đề ${esc(v.code)} · ${esc(label)}</h3>${v.groups.map((g,gi)=>`<h4>PHẦN ${ROMAN[gi]||gi+1}. ${esc(g.type)}</h4>${g.questions.map((q,i)=>`<p><b>Câu ${q.displayNumber??q.questionNumber??q.number??i+1}.</b> ${esc(q.text||'')}</p>${(q.options||[]).filter(Boolean).map((x,j)=>`<p>${'ABCD'[j]}. ${esc(x)}</p>`).join('')}`).join('')}`).join('')}</div>`).join('');
    box.innerHTML=`<h3>Xem trước ${variants.length} mã đề</h3><div class="toolbar"><button type="button" onclick="MEP347_reviewVariants()">Xem và chỉnh sửa trước khi xuất</button></div>${html}`;
  }
  function reviewVariants(){
    const vs=db.lastShuffle||[];if(!vs.length)return toast('Chưa tạo đề.');
    const indexMap=[];let serial=0;
    const fields=vs.map((v,vi)=>`<div class="question-card"><b>Mã đề ${esc(v.code)}</b>${v.groups.map((g,gi)=>`<h4>Phần ${ROMAN[gi]||gi+1} · ${esc(g.type)}</h4>${g.questions.map((q,qi)=>{const id=serial++;indexMap.push({vi,gi,qi,id});return `<label>Câu ${q.displayNumber??qi+1} – Nội dung</label><div class="rich-editor" contenteditable="true" id="shVarText${id}">${q.questionHtml||`<p>${esc(q.text||'')}</p>`}</div><label>Đáp án / Hướng dẫn chấm</label><div class="rich-editor" contenteditable="true" id="shVarAnswer${id}"><p>${esc(q.answer||q.solution||q.markingGuide||'')}</p></div>`;}).join('')}`).join('')}</div>`).join('');
    window.__MEP347_variantEditMap=indexMap;
    openModal('Chỉnh sửa đề đã trộn trước khi xuất',`<p>Chỉnh sửa trực tiếp nội dung, công thức LaTeX và đáp án trước khi xuất. Không làm thay đổi đề gốc đã lưu.</p><div style="max-height:65vh;overflow:auto">${fields}</div><div class="toolbar"><button class="primary" onclick="MEP347_saveVariantEdits()">Lưu chỉnh sửa</button><button onclick="closeModal()">Hủy</button></div>`);
  }
  function saveVariantEdits(){(window.__MEP347_variantEditMap||[]).forEach(m=>{const q=db.lastShuffle?.[m.vi]?.groups?.[m.gi]?.questions?.[m.qi];if(!q)return;const ed=$(`shVarText${m.id}`),ans=$(`shVarAnswer${m.id}`);if(ed){q.questionHtml=ed.innerHTML;q.text=plain(ed.innerHTML);q.sourceEdited=true;}if(ans){q.answerHtml=ans.innerHTML;q.answer=plain(ans.innerHTML);if(/tự\s*luận/i.test(q.type||q._type||'')){q.solutionHtml=ans.innerHTML;q.solution=q.answer;}}});db.lastShuffle.forEach(v=>{v.questions=v.groups.flatMap(g=>g.questions);});saveDB();closeModal();renderVariants(db.lastShuffle,'Đề đã chỉnh sửa');toast('Đã lưu chỉnh sửa các đề đã trộn.');}
  function makeAnswerPayload(v){return {kind:'answer-only',title:`ĐÁP ÁN TỔNG HỢP – MÃ ${v.code}`,org:value('shOrg'),school:value('shSchool'),examTitle:value('shExamTitle'),year:value('examYear'),subject:value('shSubject')||subject().name,time:value('shTime')||90,code:v.code,answerItems:v.questions.map(q=>({...q,_type:q._type||q.type,number:q.displayNumber??q.questionNumber??q.number})),typeScoring:Object.fromEntries(subject().types.map(t=>[t.name,clone(t.scoring||{})]))};}
  function autoSaveVariants(variants,results,source){
    db.exams=db.exams||[];let count=0;for(let i=0;i<variants.length;i++){const v=variants[i],r=results?.[i];if(db.exams.some(e=>e.shuffleBatchId===v.batchId&&e.shuffleCode===v.code&&e.isShuffledVariant))continue;
      db.exams.push({id:uidLocal(),title:`${value('shExamTitle')||'ĐỀ KIỂM TRA'} – ${v.code}`,sourceName:source?.title||source?.sourceName||'',subject:subject().name,grade:Number(v.grade||source?.grade||9),time:Number(value('shTime')||90),code:v.code,isShuffledVariant:true,shuffleBatchId:v.batchId,shuffleCode:v.code,sourceExamId:v.sourceExamId||'',matrixId:v.matrixId||'',sourceMode:v.sourceMode,questionItems:v.questions.map(q=>({...q})),outputPath:r?.filePath||r?.folder||'',saved:new Date().toISOString()});count++;
    }saveDB();return count;
  }
  async function exportVariants(){
    const variants=db.lastShuffle||[];if(!variants.length)return toast('Chưa có đề đã trộn.');
    const source=variants[0].nativeSourceExamId?savedOriginals().find(e=>e.id===variants[0].nativeSourceExamId):null;
    try{
      let results=[];const nativeOriginal=variants.every(v=>v.nativeSourceExamId&&v.nativeSourceExamId===variants[0].nativeSourceExamId)&&source&&!source.edited;
      if(nativeOriginal){
        const groups=variants.map(v=>({code:v.code,groups:v.groups.map(g=>({type:g.type,numbers:g.questions.map(q=>Number(q.sourceQuestionNumber??q.questionNumber??q.number)).filter(Number.isFinite)}))}));
        const r=await window.mathExamDesktop.shuffleNativeDocx({sourceData:sourceDocxFor(source),sourceName:source.sourceName||source.title,sourceCode:source.code||'',outputFolder:val('shFolder'),title:value('shExamTitle')||source.title,subject:value('shSubject')||subject().name,variants:groups,renumberQuestions:$('shRenumberQuestions')?.checked,shuffleParts:$('shShuffleParts')?.checked,skipEssay:$('shSkipEssay')?.checked,keepMathType:$('shKeepMathType')?.checked!==false,keepEquation:$('shKeepEquation')?.checked!==false});
        if(r.canceled)return;results=(r.files||[]).map(filePath=>({filePath,folder:r.folder}));
        if(results.length!==variants.length)throw new Error(`Đã xuất ${results.length}/${variants.length} mã đề nguồn Word; chưa lưu tự động để tránh lưu thiếu.`);
      }else{
        const variantPayloads=variants.map(v=>{
          const questions=v.questions.map((q,i)=>({...q,_type:q._type||q.type,questionNumber:q.displayNumber??q.questionNumber??i+1}));
          return {kind:'exam',title:`${value('shExamTitle')||'DE_KIEM_TRA'}_${v.code}`,org:value('shOrg'),school:value('shSchool'),examTitle:value('shExamTitle'),year:value('examYear'),subject:value('shSubject')||subject().name,time:value('shTime')||90,code:v.code,questionItems:questions,answerItems:$('shAnswerTable')?.checked?questions:null,typeScoring:Object.fromEntries(subject().types.map(t=>[t.name,clone(t.scoring||{})])),landscape:false};
        });
        if($('shOneFile')?.checked){
          const r=await window.mathExamDesktop.exportDocx({kind:'multi-exam',title:`${value('shExamTitle')||'DE_KIEM_TRA'}_TONG_HOP_MA_DE`,subject:value('shSubject')||subject().name,variants:variantPayloads,outputFolder:val('shFolder'),landscape:false});
          if(r.canceled)return;results=variants.map(()=>({filePath:r.filePath,folder:r.folder}));
        }else{
          for(const payload of variantPayloads){const r=await window.mathExamDesktop.exportDocx({...payload,outputFolder:val('shFolder')});if(r.canceled)break;results.push(r);}
        }
      }
      if(!results.length)return toast('Chưa xuất được đề nào.');
      if(results.length!==variants.length)throw new Error(`Đã xuất ${results.length}/${variants.length} mã đề. Chỉ lưu các mã đã xuất thành công; hãy kiểm tra thư mục đầu ra.`);
      const saved=autoSaveVariants(variants,results,source||selectedSource());renderSources();
      let aggregateAnswerPath='',answerWarning='';
      if($('shSeparateAnswers')?.checked){
        try{
          const answerVariants=variants.map(v=>({...makeAnswerPayload(v),answerOnly:true}));
          const answerResult=await window.mathExamDesktop.exportDocx({kind:'multi-answer',title:`DAP_AN_TONG_HOP_${value('shExamTitle')||'DE_KIEM_TRA'}`,subject:value('shSubject')||subject().name,variants:answerVariants,outputFolder:val('shFolder'),landscape:false});
          if(!answerResult.canceled)aggregateAnswerPath=answerResult.filePath||'';else answerWarning=' Đáp án riêng đã được hủy; các đề vẫn đã được lưu.';
        }catch(answerError){answerWarning=' Không xuất được đáp án riêng: '+answerError.message+'; các đề vẫn đã được lưu.';}
      }
      toast(`Đã xuất ${results.length}/${variants.length} đề DOCX và tự lưu ${saved} đề đã trộn vào thư viện.${aggregateAnswerPath?' Đáp án tổng hợp: '+aggregateAnswerPath:''}${answerWarning}`);
    }catch(e){toast('Xuất đề thất bại: '+e.message);}
  }

  window.shuffleSourceChanged=sourceChanged;window.fillShuffleSelects=fillSources;window.importShuffleExam=importOriginalDocx;window.saveUploadedOriginalExam=saveOriginalExam;window.MEP347_commitOriginal=commitOriginal;window.MEP347_reviewSource=reviewSource;window.MEP347_saveSourceEdits=saveSourceEdits;window.MEP347_reviewVariants=reviewVariants;window.MEP347_saveVariantEdits=saveVariantEdits;window.shuffleFromBank=createShuffle;window.shuffleSavedExam=createShuffle;window.exportShuffled=exportVariants;
  window.MEP347_refreshSavedSources=renderSources;window.MEP347_showSelectedSavedSource=showSelectedSavedSource;
  document.addEventListener('DOMContentLoaded',()=>{const m=$('shuffleSourceMode');if(m){m.addEventListener('change',sourceChanged);m.value=db?.settings?.shuffleSource||'matrix';}renderSources();});
  const oldFill=window.fillShuffleSelects;window.addEventListener('focus',()=>{if($('shuffle'))renderSources();});
})();
