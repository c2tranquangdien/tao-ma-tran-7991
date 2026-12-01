/* Shuffle workflow v3.3.6
 * Source selector: question bank | saved matrix | uploaded DOCX.
 * Always preserve the canonical section order; randomize only questions inside each section.
 */
(function(){
  'use strict';
  const TYPE_ORDER = [
    'Trắc nghiệm nhiều lựa chọn',
    'Trắc nghiệm đúng / sai',
    'Trắc nghiệm trả lời ngắn',
    'Trắc nghiệm ghép cột',
    'Trắc nghiệm sắp xếp',
    'Tự luận'
  ];
  const byId = id => document.getElementById(id);
  const value = id => byId(id)?.value ?? '';
  const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pickType = q => normalizeQuestionType(q?._type || q?.type || q?.typeShort || q?.codeShort || 'Tự luận');
  const randomize = arr => {
    const out = arr.slice();
    for (let i=out.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [out[i],out[j]]=[out[j],out[i]]; }
    return out;
  };
  function stableTypeGroups(items){
    const map = new Map();
    (items||[]).forEach(q=>{const type=pickType(q);if(!map.has(type))map.set(type,[]);map.get(type).push(q);});
    const known = TYPE_ORDER.filter(t=>map.has(t)).map(t=>[t,map.get(t)]);
    const unknown = [...map.entries()].filter(([t])=>!TYPE_ORDER.includes(t));
    return [...known,...unknown];
  }
  // A native DOCX may contain repeated sections with the same type. Preserve
  // each contiguous source section as a separate group so each PHẦN maps 1:1.
  function nativeSectionGroups(items){
    const groups=[];let current=null,lastKey='';
    (items||[]).forEach(q=>{
      const type=pickType(q),section=String(q.section||type),key=section+'||'+type;
      if(!current||key!==lastKey){current={type,questions:[]};groups.push(current);lastKey=key;}
      current.questions.push(q);
    });
    return groups.map(g=>[g.type,g.questions]);
  }
  function makeVariantQuestions(items, nativeDocx=false){
    const baseGroups=nativeDocx?nativeSectionGroups(items):stableTypeGroups(items);
    const groups=baseGroups.map(([type,qs])=>{
      let shuffled=randomize(qs.map(q=>({...q,_type:type,type})));
      // For generated DOCX from the question bank, randomize MC options and update the correct key.
      // For uploaded DOCX, do not reconstruct or rewrite runs: preserve native OMML/MathType by moving whole Word blocks.
      if(!nativeDocx && type==='Trắc nghiệm nhiều lựa chọn' && typeof window.shuffleOptions==='function'){
        shuffled=shuffled.map(q=>window.shuffleOptions({...q,options:Array.isArray(q.options)?q.options.slice():[]}));
      }
      return {type,questions:shuffled};
    });
    return {groups,questions:groups.flatMap(g=>g.questions)};
  }
  function bankGroups(){
    const bank=(db?.bank||[]).filter(q=>!q.subject||q.subject===subject().name);
    const grouped=new Map();
    bank.forEach(q=>{
      const source=String(q.bankName||q.sourceFile||q.sourceName||'Ngân hàng hiện tại').trim();
      const grade=String(q.grade??'');
      const key=source+'||'+grade;
      if(!grouped.has(key))grouped.set(key,{key,source,grade,items:[]});
      grouped.get(key).items.push(q);
    });
    return [...grouped.values()].sort((a,b)=>a.grade.localeCompare(b.grade,'vi',{numeric:true})||a.source.localeCompare(b.source,'vi'));
  }
  function renderSourceBoxes(){
    const mode=value('shuffleSourceMode')||db?.settings?.shuffleSource||'matrix';
    const bankBox=byId('shuffleBankSourceBox'),matrixBox=byId('shuffleMatrixSourceBox'),uploadBox=byId('shuffleUploadSourceBox');
    if(bankBox)bankBox.classList.toggle('hidden',mode!=='bank');
    if(matrixBox)matrixBox.classList.toggle('hidden',mode!=='matrix');
    if(uploadBox)uploadBox.classList.toggle('hidden',mode!=='upload');
    const bankSelect=byId('shuffleBankSource');
    if(bankSelect){
      const groups=bankGroups();const old=bankSelect.value;
      bankSelect.innerHTML=groups.length?groups.map(g=>`<option value="${escapeHtml(g.key)}">${escapeHtml(g.source)} · Khối ${escapeHtml(g.grade||'chưa rõ')} · ${g.items.length} câu</option>`).join(''):'<option value="">Chưa có câu hỏi trong ngân hàng</option>';
      if(groups.some(g=>g.key===old))bankSelect.value=old;
      const info=byId('shuffleBankSourceInfo');if(info){const g=groups.find(x=>x.key===bankSelect.value);info.textContent=g?`Nguồn được chọn: ${g.items.length} câu hỏi; các dạng câu được tách phần và giữ đúng thứ tự.`:'Hãy import câu hỏi vào ngân hàng trước.';}
    }
    const matrixSelect=byId('shuffleMatrixSource');
    if(matrixSelect){const old=matrixSelect.value;const ms=(db?.matrices||[]).filter(m=>!m.subject||m.subject===subject().name);matrixSelect.innerHTML=ms.length?ms.map(m=>`<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} · Toán ${m.grade} · ${escapeHtml(m.type||'')}</option>`).join(''):'<option value="">Chưa có ma trận đã lưu</option>';if(ms.some(m=>m.id===old))matrixSelect.value=old;}
    const upload=byId('shuffleUploadPath');
    if(upload){const e=(db?.exams||[]).find(x=>x.id===db.lastShuffleUploadId);upload.value=e?(e.sourcePath||e.sourceName||e.title):'';}
    if(byId('shuffleSourceMode') && byId('shuffleSourceMode').value!==mode)byId('shuffleSourceMode').value=mode;
  }
  function sourceChanged(){
    const mode=value('shuffleSourceMode')||'matrix';db.settings=db.settings||{};db.settings.shuffleSource=mode;saveDB();renderSourceBoxes();
    const preview=byId('shufflePreview');if(preview)preview.textContent=mode==='bank'?'Chọn một ngân hàng câu hỏi đã lưu.':mode==='matrix'?'Chọn một ma trận đã lưu để lấy câu theo dạng và mức độ.':'Chọn file DOCX nguồn; công thức Word Equation/MathType sẽ được giữ trong tệp gốc khi trộn.';
  }
  function fillShuffleSources(){
    renderSourceBoxes();
    if(!db.shuffleCodes?.length)window.MEP32_generateCodes?.();else window.MEP32?.renderCodesEnhanced?.();
  }
  async function importShuffleSourceDocx(){
    try{
      const r=await window.mathExamDesktop.importDocx();if(r.canceled)return;
      if(typeof equationImportDecision==='function'&&!equationImportDecision(r,byId('shDetectMath')?.checked))return;
      const sourceDocxId=storeImportedDocx(r,'shuffle-source');
      const grade=Number((r.text||'').match(/TOÁN\s*([6-9])\b/i)?.[1]||value('examGrade')||9);
      const code=(r.text||'').match(/Mã\s*đề\s*:?\s*([A-Z0-9_-]+)/i)?.[1]||'';
      const exam={id:uid(),title:r.name.replace(/\.docx$/i,''),code,grade,subject:subject().name,text:r.text||'',html:r.html||'',sourceDocx:r.data||'',sourceDocxId,sourcePath:r.filePath||'',sourceName:r.name,questionItems:parseExamDocxToItems(r.text||'',r.html||''),saved:new Date().toISOString(),fromUpload:true,equations:r.equations||{}};
      if(!exam.questionItems.length)throw new Error('Không nhận diện được câu hỏi. Kiểm tra cấu trúc “Câu 1.” và tiêu đề các phần trong file.');
      db.exams.push(exam);db.lastShuffleUploadId=exam.id;db.settings=db.settings||{};db.settings.shuffleSource='upload';saveDB();
      if(byId('shuffleSourceMode'))byId('shuffleSourceMode').value='upload';
      renderSourceBoxes();
      const preview=byId('shufflePreview');if(preview)preview.textContent=`Đã nạp ${r.name}\nNhận diện ${exam.questionItems.length} câu. Công thức Word Equation/MathType được giữ trong DOCX gốc; khi xuất từ nguồn DOCX, ứng dụng sẽ di chuyển cả khối câu hỏi, không chuyển công thức sang văn bản thường.`;
      toast(`Đã nạp đề ${r.name} và lưu làm nguồn trộn. Nhận diện ${exam.questionItems.length} câu.`);
    }catch(e){toast('Không nạp được đề DOCX: '+e.message);}
  }
  function makeBatchCodes(n){
    if(!db.shuffleCodes||db.shuffleCodes.length!==n)window.MEP32_generateCodes?.();
    if(!db.shuffleCodes||db.shuffleCodes.length!==n)throw new Error('Chưa tạo đủ mã đề.');
    if(new Set(db.shuffleCodes).size!==db.shuffleCodes.length)throw new Error('Mã đề bị trùng. Hãy tạo lại mã đề.');
    return db.shuffleCodes.slice();
  }
  function renderShufflePreview(variants,sourceLabel,native){
    const lines=[];
    variants.forEach(v=>{
      lines.push(`MÃ ĐỀ ${v.code} — ${sourceLabel}`);
      v.groups.forEach((g,gi)=>{
        lines.push(`PHẦN ${['I','II','III','IV','V','VI'][gi]||gi+1}. ${g.type.toUpperCase()}`);
        g.questions.forEach((q,i)=>{
          const stem=String(q.text||q.questionText||'').trim();
          lines.push(`Câu ${(native && q.questionNumber) ? q.questionNumber : i+1}. (${formatPointVi(q.score||0)} điểm) ${stem}`);
          if(!native && g.type==='Trắc nghiệm nhiều lựa chọn') (q.options||[]).filter(Boolean).forEach((o,j)=>lines.push(`${'ABCD'[j]}. ${o}`));
        });
      });
      lines.push('');
    });
    const box=byId('shufflePreview');if(box){box.textContent=lines.join('\n');if(native){const note=document.createElement('p');note.className='notice';note.textContent='Nguồn là DOCX gốc: công thức Equation/MathType, hình ảnh và định dạng được giữ nguyên. Số câu gốc được giữ lại để bảng đáp án ban đầu tiếp tục khớp; thứ tự khối câu hỏi thay đổi trong từng phần.';box.appendChild(note);}}
  }
  function shuffleSelectedSource(){
    try{
      const mode=value('shuffleSourceMode')||'matrix';
      const n=Math.max(1,Math.min(50,Number(value('shCount')||4)));
      const codes=makeBatchCodes(n);const batchId=uid();const variants=[];
      if(mode==='matrix'){
        const m=(db.matrices||[]).find(x=>x.id===value('shuffleMatrixSource'));
        if(!m)throw new Error('Chưa chọn ma trận đã lưu.');
        for(let i=0;i<n;i++){
          const selected=selectQuestionsForMatrix(m);
          if(selected.shortages.length)throw new Error('Không đủ câu trong ngân hàng theo ma trận:\n'+selected.shortages.slice(0,12).join('\n'));
          if(selected.chosen.length!==selected.planned)throw new Error('Số câu lấy được không khớp số câu trong ma trận.');
          const mixed=makeVariantQuestions(selected.chosen,false);
          variants.push({code:codes[i],questions:mixed.questions,groups:mixed.groups,matrixId:m.id,batchId,sourceMode:'matrix'});
        }
      }else if(mode==='bank'){
        const group=bankGroups().find(g=>g.key===value('shuffleBankSource'));
        if(!group||!group.items.length)throw new Error('Chưa chọn ngân hàng câu hỏi có dữ liệu.');
        for(let i=0;i<n;i++){
          const mixed=makeVariantQuestions(group.items,false);
          variants.push({code:codes[i],questions:mixed.questions,groups:mixed.groups,bankGroupKey:group.key,bankSource:group.source,grade:Number(group.grade||0),batchId,sourceMode:'bank'});
        }
      }else if(mode==='upload'){
        const src=(db.exams||[]).find(e=>e.id===db.lastShuffleUploadId && e.fromUpload && e.sourceDocx);
        if(!src)throw new Error('Chưa chọn hoặc chưa nạp file đề DOCX nguồn.');
        const items=src.questionItems||[];if(!items.length)throw new Error('File DOCX chưa có danh sách câu hỏi để trộn.');
        for(let i=0;i<n;i++){
          const mixed=makeVariantQuestions(items,true);
          variants.push({code:codes[i],questions:mixed.questions,groups:mixed.groups,sourceExamId:src.id,nativeSourceExamId:src.id,sourceCode:src.code||'',sourceDocxId:src.sourceDocxId||'',batchId,sourceMode:'upload'});
        }
      }else throw new Error('Nguồn tạo đề không hợp lệ.');
      db.lastShuffleBatchId=batchId;db.lastShuffle=variants;saveDB();
      const label=mode==='matrix'?'ma trận '+(db.matrices.find(m=>m.id===value('shuffleMatrixSource'))?.name||''):mode==='bank'?'ngân hàng '+(bankGroups().find(g=>g.key===value('shuffleBankSource'))?.source||''):'file DOCX '+(db.exams.find(e=>e.id===db.lastShuffleUploadId)?.sourceName||'');
      renderShufflePreview(variants,label,mode==='upload');
      toast(`Đã tạo ${variants.length} mã đề. Các dạng câu giữ nguyên thứ tự; câu hỏi được trộn riêng trong từng dạng và đáp án luôn đi theo câu hỏi.`);
    }catch(e){toast('Không thể trộn đề: '+e.message);}
  }
  async function exportShuffledEnhanced(){
    const variants=db.lastShuffle||[];if(!variants.length)return toast('Chưa có đề đã trộn.');
    try{
      const nativeId=variants[0].nativeSourceExamId;
      if(nativeId && variants.every(v=>v.nativeSourceExamId===nativeId)){
        const src=db.exams.find(e=>e.id===nativeId);if(!src?.sourceDocx)throw new Error('Không còn dữ liệu DOCX gốc để bảo toàn công thức. Hãy nạp lại file nguồn.');
        const orderGroups=variants.map(v=>({code:v.code,groups:v.groups.map(g=>({type:g.type,numbers:g.questions.map(q=>Number(q.questionNumber)).filter(n=>Number.isFinite(n))}))}));
        if(orderGroups.some(v=>v.groups.every(g=>!g.numbers.length)))throw new Error('Không xác định được số câu gốc. Không thể trộn nguyên cấu trúc DOCX mà vẫn bảo toàn Equation/MathType.');
        const out=await window.mathExamDesktop.shuffleNativeDocx({sourceData:src.sourceDocx,sourceName:src.sourceName||src.title,sourceCode:src.code||'',outputFolder:value('shFolder'),title:value('shExamTitle')||src.title,subject:value('shSubject')||subject().name,variants:orderGroups});
        if(!out.canceled)toast(`Đã xuất ${out.files?.length||0} mã đề, giữ nguyên Equation/MathType và hình trong DOCX nguồn. Thư mục: ${out.folder}`);
        return;
      }
      const toItems=v=>v.questions.map(q=>({...q,_type:q._type||q.type,_level:q._level||q.level}));
      const payloadFor=(v,title)=>({kind:'exam',title,org:value('shOrg')||'UBND PHƯỜNG TỊNH BIÊN',school:value('shSchool')||'TRƯỜNG THCS TỊNH BIÊN',examTitle:value('shExamTitle')||'ĐỀ KIỂM TRA',year:value('examYear'),subject:value('shSubject')||subject().name,time:value('shTime')||90,code:v.code,questionItems:toItems(v),answerItems:byId('shAnswerTable')?.checked?toItems(v):null,answerContent:null,typeScoring:Object.fromEntries(subject().types.map(t=>[t.name,clone(t.scoring||{})])),landscape:false});
      if(byId('shOneFile')?.checked){const r=await window.mathExamDesktop.exportDocx({kind:'multi-exam',title:'CAC_MA_DE_'+(value('shSubject')||subject().name),variants:variants.map(v=>payloadFor(v,'MÃ ĐỀ '+v.code)),landscape:false});if(!r.canceled)toast('Đã xuất một tệp DOCX gồm '+variants.length+' mã đề.');}
      else{let count=0;for(const v of variants){const r=await window.mathExamDesktop.exportDocx(payloadFor(v,`${value('shSubject')||subject().name}_MA_DE_${v.code}`));if(r.canceled)break;count++;}toast(`Đã xuất ${count}/${variants.length} tệp DOCX.`);}
    }catch(e){toast('Xuất đề đã trộn thất bại: '+e.message);}
  }
  function saveShuffledToLibrary(){
    const variants=db.lastShuffle||[];if(!variants.length)return toast('Chưa có đề đã trộn để lưu.');
    const batch=variants[0].batchId||db.lastShuffleBatchId||uid();let added=0;
    variants.forEach(v=>{
      if(db.exams.some(e=>e.shuffleBatchId===batch&&e.shuffleCode===v.code))return;
      const questions=(v.questions||[]).map(q=>({...q,_type:q._type||q.type}));
      const sections=stableTypeGroups(questions);
      const body=sections.map(([type,qs,],pi)=>`PHẦN ${['I','II','III','IV','V','VI'][pi]||pi+1}. ${type.toUpperCase()}\n`+qs.map((q,i)=>`Câu ${i+1}. (${Number(q.score||0).toLocaleString('vi-VN',{maximumFractionDigits:3})} điểm) ${q.text||''}\n${(q.options||[]).filter(Boolean).map((o,j)=>'ABCD'[j]+'. '+o).join('    ')}`).join('\n\n')).join('\n\n');
      const answers=sections.map(([type,qs,],pi)=>`PHẦN ${['I','II','III','IV','V','VI'][pi]||pi+1}. ${type.toUpperCase()}\n`+qs.map((q,i)=>`Câu ${i+1}: ${q.answer||'Chưa nhập đáp án'}\nLời giải: ${q.solution||'Chưa nhập lời giải'}`).join('\n\n')).join('\n\n');
      const matrix=db.matrices.find(m=>m.id===v.matrixId);const src=db.exams.find(e=>e.id===v.sourceExamId);
      db.exams.push({id:uid(),title:`${value('shExamTitle')||'ĐỀ KIỂM TRA'} – Mã ${v.code}`,code:v.code,grade:Number(matrix?.grade||src?.grade||v.grade||value('examGrade')||9),subject:subject().name,time:Number(value('shTime')||matrix?.time||src?.time||90),matrixId:v.matrixId||'',sourceExamId:v.sourceExamId||'',source:v.sourceMode||'shuffle',shuffleBatchId:batch,shuffleCode:v.code,questionItems:questions,text:`[ĐỀ KIỂM TRA]\n${body}\n\n[ĐÁP ÁN - HƯỚNG DẪN CHẤM]\n${answers}`,saved:new Date().toISOString()});added++;
    });
    if(!added)return toast('Các mã đề trong đợt này đã được lưu trước đó.');saveDB();renderSavedExamsForShuffle();toast(`Đã lưu ${added} mã đề vào danh sách đề kiểm tra.`);
  }
  function renderSavedExamsForShuffle(){
    // Keep the saved exam selector removed from the source UI; refresh any existing downstream refs.
    if(typeof fillOutlineRefs==='function')fillOutlineRefs();
  }
  function patchLegacyFunctions(){
    window.shuffleSourceChanged=sourceChanged;
    window.fillShuffleSelects=fillShuffleSources;
    window.importShuffleExam=importShuffleSourceDocx;
    window.shuffleFromBank=shuffleSelectedSource;
    window.shuffleSavedExam=shuffleSelectedSource;
    window.exportShuffled=exportShuffledEnhanced;
    window.saveShuffledExamToLibrary=saveShuffledToLibrary;
    // Keep old entry points harmless if another screen calls them.
    window.MEP32_generateCodes=window.MEP32_generateCodes||window.generateCodes;
  }
  patchLegacyFunctions();
  window.addEventListener('DOMContentLoaded',()=>{
    const mode=byId('shuffleSourceMode');if(mode){mode.value=db?.settings?.shuffleSource||'matrix';mode.addEventListener('change',sourceChanged);}
    renderSourceBoxes();
  });
})();
