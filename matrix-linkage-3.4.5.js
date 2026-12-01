/* Matrix/Specification tree, bidirectional Chương–Bài–YCCĐ coverage, and quick selectors – V.3.4.7 */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  const normalized=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const subjectName=()=>db.subjects.find(s=>s.id===db.currentSubject)?.name||'Toán';
  const validFor=(x,sub,g)=>Number(x.grade)===Number(g)&&(!x.subject||x.subject===sub);
  const liveLessonIds=y=>{const ids=Array.isArray(y.lessonLinks)?y.lessonLinks.filter(Boolean):[];return ids.length?ids:(y.lessonLink?[y.lessonLink]:[]);};
  function tokenSet(s){return new Set(normalized(s).split(/\s+/).filter(w=>w.length>=3&&!['bai','chuong','hoc','lop','theo','duoc','nhung','mot','cac','trong','cua','voi','cho','tren','duoi','nhan','biet','trinh','bay','thuc','hien'].includes(w)));}
  function candidateScore(lesson,y){
    let score=0,reasons=[];
    const unitText=[y.unit,y.topic,y.strand,(y.requirements||[]).slice(0,5).join(' ')].join(' ');
    const lessonText=[lesson.lesson,lesson.chapter,lesson.topic,lesson.notes].join(' ');
    const a=tokenSet(lessonText),b=tokenSet(unitText);let overlap=0;for(const t of a)if(b.has(t))overlap++;
    const ratio=overlap/Math.max(1,Math.min(a.size,b.size));
    if(ratio>0){score+=Math.min(0.72,ratio*0.9);reasons.push(`Trùng ${overlap} từ khóa nội dung`);}
    const chap=normalized(lesson.chapter),yc=normalized(y.chapterLink||'');
    if(yc&&chap&&(yc===chap||yc.includes(chap)||chap.includes(yc))){score+=0.15;reasons.push('Tên chương tương đồng');}
    const topic=normalized(y.topic||'');if(topic&&lessonText.includes(topic)){score+=0.18;reasons.push('Tiêu đề bài có tên chủ đề');}
    return {score:Math.min(0.99,score),reason:reasons.join('; ')||'Ứng viên cùng môn/khối, cần chuyên gia duyệt'};
  }
  function sortLessons(a,b){return Number(a.sequence||a.lessonNo||0)-Number(b.sequence||b.lessonNo||0)||String(a.lesson||'').localeCompare(String(b.lesson||''),'vi',{numeric:true});}
  function chaptersFor(g,sub){
    const all=(db.programChapters||[]).filter(x=>validFor(x,sub,g));
    const lessons=(db.lessons||[]).filter(x=>validFor(x,sub,g));
    const keys=new Set();
    all.forEach(x=>keys.add(`${x.term||x.volume||''}|${x.chapter}`));
    lessons.forEach(x=>keys.add(`${x.term||x.volume||''}|${x.chapter}`));
    return [...keys].map(k=>{const [term,...parts]=k.split('|'),name=parts.join('|');return {name,term,lessons:lessons.filter(l=>l.chapter===name&&String(l.term||l.volume||'')===String(term)).sort(sortLessons),record:all.find(x=>x.chapter===name&&String(x.term||x.volume||'')===String(term))};}).filter(x=>String(x.name||'').trim()).sort((a,b)=>romanOrder(a.name)-romanOrder(b.name)||Number(a.term||0)-Number(b.term||0)||String(a.name).localeCompare(String(b.name),'vi',{numeric:true}));
  }
  function romanOrder(s){const m=String(s||'').match(/(?:chương\s*)?([ivxlcdm]+)\b/i);if(!m)return 999;const map={i:1,v:5,x:10,l:50,c:100,d:500,m:1000};let n=0,p=0;for(const c of m[1].toLowerCase().split('').reverse()){const v=map[c]||0;n+=v<p?-v:v;p=Math.max(p,v);}return n||999;}
  function syncCoverageData(persist=true){
    if(!db||!Array.isArray(db.lessons)||!Array.isArray(db.yccds))return null;
    db.programChapters||=[];db.lessonYccdMappings||=[];
    const lessonById=new Map(db.lessons.map(l=>[l.id,l]));
    const mappingByKey=new Map(db.lessonYccdMappings.map(m=>[`${m.lessonId}|${m.yccdId}`,m]));
    let changed=false;
    // Seed explicit two-way relation records from existing YCCĐ link fields without elevating suggested links to teacher approval.
    db.yccds.forEach(y=>{
      const sub=y.subject||'Toán',g=Number(y.grade||6),ids=[...new Set(liveLessonIds(y))].filter(id=>{const l=lessonById.get(id),existing=mappingByKey.get(`${id}|${y.id}`);return l&&Number(l.grade)===g&&(!l.subject||l.subject===sub)&&existing?.status!=='rejected';});
      if(JSON.stringify(ids)!==JSON.stringify(y.lessonLinks||[])){y.lessonLinks=ids;changed=true;}
      if(y.lessonLink&&!ids.includes(y.lessonLink)){y.lessonLink=ids[0]||'';changed=true;}
      if(!y.lessonLink&&ids.length){y.lessonLink=ids[0];changed=true;}
      y.linkedLessonIds=[...ids];
      ids.forEach(id=>{
        const key=`${id}|${y.id}`;let rel=mappingByKey.get(key);
        if(!rel){rel={id:uid(),subject:sub,grade:g,lessonId:id,yccdId:y.id,status:y.mappingStatus==='teacher-approved'?'teacher-approved':'candidate-needs-review',relationType:y.mappingType||'existing-source-suggestion',confidence:y.mappingConfidence||null,reason:y.mappingNote||y.reviewStatus||'Kế thừa liên kết từ dữ liệu nguồn; cần duyệt',source:y.source||'',updatedAt:new Date().toISOString()};db.lessonYccdMappings.push(rel);mappingByKey.set(key,rel);changed=true;}
      });
    });
    // Also migrate legacy lesson-side links, if a prior build stored the relation only on the lesson record.
    db.lessons.forEach(l=>{
      (l.yccdLinks||[]).forEach(yccdId=>{
        const y=db.yccds.find(x=>x.id===yccdId);if(!y||Number(y.grade)!==Number(l.grade)||((y.subject||'Toán')!==(l.subject||'Toán')))return;
        const key=`${l.id}|${yccdId}`;if(mappingByKey.has(key))return;
        const rel={id:uid(),subject:l.subject||'Toán',grade:Number(l.grade),lessonId:l.id,yccdId,status:'candidate-needs-review',relationType:'legacy-lesson-side-link',reason:'Kế thừa liên kết một chiều từ hồ sơ bài học; cần giáo viên duyệt.',source:l.source||'',updatedAt:new Date().toISOString()};
        db.lessonYccdMappings.push(rel);mappingByKey.set(key,rel);changed=true;
      });
    });
    // Existing two-way relations are authoritative. Rejected relations never reappear from stale one-way fields.
    db.yccds.forEach(y=>{const rels=db.lessonYccdMappings.filter(m=>m.yccdId===y.id&&m.subject===(y.subject||'Toán')&&Number(m.grade)===Number(y.grade)&&m.status!=='rejected');const activeIds=[...new Set(rels.map(m=>m.lessonId).filter(id=>lessonById.has(id)))];if(JSON.stringify(activeIds)!==JSON.stringify(y.lessonLinks||[])){y.lessonLinks=activeIds;changed=true;}y.lessonLink=activeIds[0]||'';if(rels.length){const primary=lessonById.get(y.lessonLink);if(primary)y.chapterLink=primary.chapter;y.mappingStatus=rels.every(m=>m.status==='teacher-approved')?'teacher-approved':'candidate-needs-review';y.mappingReviewRequired=y.mappingStatus!=='teacher-approved';}else if(y.mappingStatus!=='teacher-approved'){y.mappingStatus='unmapped-needs-review';y.mappingReviewRequired=true;}});
    // Candidate links are suggestions only; they never enter y.lessonLinks and are not selectable as verified coverage.
    const subjects=[...new Set(db.lessons.map(l=>`${l.subject||'Toán'}|${l.grade}`))];
    subjects.forEach(key=>{
      const [sub,gstr]=key.split('|'),g=Number(gstr),ls=db.lessons.filter(l=>validFor(l,sub,g)),ys=db.yccds.filter(y=>validFor(y,sub,g));
      ls.forEach(l=>{
        const relations=db.lessonYccdMappings.filter(m=>m.lessonId===l.id&&m.subject===sub&&m.grade===g&&m.status!=='rejected');
        const approved=relations.filter(m=>m.status==='teacher-approved').map(m=>m.yccdId);
        const suggested=relations.filter(m=>m.status!=='teacher-approved').map(m=>m.yccdId);
        const linked=[...new Set([...approved,...suggested])];
        const existing=(l.yccdLinks||[]).slice();
        l.yccdLinks=linked;
        if(!linked.length){
          const cached=(l.yccdCandidates||[]),candidateVersion=`3.4.7|${db.subjectSeedImportedVersion||'no-seed-version'}`;
          const candidates=l.yccdCandidatesVersion===candidateVersion?cached:ys.map(y=>({y,match:candidateScore(l,y)})).filter(x=>x.match.score>=0.18).sort((a,b)=>b.match.score-a.match.score).slice(0,3).map(x=>({yccdId:x.y.id,score:+x.match.score.toFixed(3),reason:x.match.reason}));
          l.yccdCandidates=candidates;l.yccdCandidatesVersion=candidateVersion;
          l.yccdCoverageStatus=candidates.length?'candidate-needs-review':'unmapped-needs-review';
        }else{
          l.yccdCandidates=[];
          l.yccdCoverageStatus=relations.length&&relations.every(m=>m.status==='teacher-approved')?'teacher-approved':'mapped-needs-review';
        }
        if(JSON.stringify(existing)!==JSON.stringify(l.yccdLinks))changed=true;
      });
    });
    // Keep each Chapter's reverse YCCĐ list and uncovered child lessons visible in the data model.
    db.programChapters.forEach(ch=>{
      const sub=ch.subject||'Toán',g=Number(ch.grade),ls=db.lessons.filter(l=>validFor(l,sub,g)&&l.chapter===ch.chapter&&(!ch.term||String(l.term||l.volume||'')===String(ch.term)));
      ch.lessonIds=ls.map(l=>l.id);ch.yccdIds=[...new Set(ls.flatMap(l=>l.yccdLinks||[]))];ch.uncoveredLessonIds=ls.filter(l=>!l.yccdLinks?.length).map(l=>l.id);
      ch.yccdCoverageStatus=ch.uncoveredLessonIds.length?'needs-review':'has-yccd-links';
    });
    db.yccds.forEach(y=>{y.linkedLessonIds=[...(y.lessonLinks||[])];y.linkCoverageStatus=y.linkedLessonIds.length?'linked-needs-review':'unmapped-needs-review';});
    db.linkageCandidatesVersion='3.4.7';
    const allSub=subjectName(),g=Number($('mxGrade')?.value||6),ls=db.lessons.filter(l=>validFor(l,allSub,g)),ys=db.yccds.filter(y=>validFor(y,allSub,g)),chap=chaptersFor(g,allSub);
    const yccdConfirmed=y=>{const rels=db.lessonYccdMappings.filter(m=>m.yccdId===y.id&&m.subject===allSub&&Number(m.grade)===g&&m.status!=='rejected');return rels.length>0&&rels.every(m=>m.status==='teacher-approved');};
    const lessonConfirmed=l=>(l.yccdLinks||[]).length>0&&(l.yccdLinks||[]).every(yid=>db.lessonYccdMappings.some(m=>m.lessonId===l.id&&m.yccdId===yid&&m.status==='teacher-approved'));
    const chaptersApproved=chap.filter(c=>c.lessons.length&&c.lessons.every(lessonConfirmed)).length;
    const stats={subject:allSub,grade:g,chaptersTotal:chap.length,chaptersWithYccd:chap.filter(c=>c.lessons.length&&c.lessons.every(l=>(l.yccdLinks||[]).length)).length,chaptersApproved,chaptersPartial:chap.filter(c=>c.lessons.some(l=>(l.yccdLinks||[]).length)&&!c.lessons.every(l=>(l.yccdLinks||[]).length)).length,chaptersWithoutYccd:chap.filter(c=>!c.lessons.length||c.lessons.every(l=>!(l.yccdLinks||[]).length)).length,lessonsTotal:ls.length,lessonsLinked:ls.filter(l=>(l.yccdLinks||[]).length).length,lessonsTeacherApproved:ls.filter(lessonConfirmed).length,lessonsWithCandidates:ls.filter(l=>l.yccdCoverageStatus==='candidate-needs-review').length,lessonsNeedsReview:ls.filter(l=>l.yccdCoverageStatus==='mapped-needs-review').length,lessonsUnmapped:ls.filter(l=>l.yccdCoverageStatus==='unmapped-needs-review').length,yccdGroupsTotal:ys.length,yccdGroupsLinked:ys.filter(y=>(y.lessonLinks||[]).length).length,yccdGroupsTeacherApproved:ys.filter(y=>yccdConfirmed(y)).length,yccdGroupsUnmapped:ys.filter(y=>!(y.lessonLinks||[]).length).length,teacherApprovedMappings:db.lessonYccdMappings.filter(m=>m.subject===allSub&&Number(m.grade)===g&&m.status==='teacher-approved').length,needsReviewMappings:db.lessonYccdMappings.filter(m=>m.subject===allSub&&Number(m.grade)===g&&m.status!=='teacher-approved'&&m.status!=='rejected').length,updatedAt:new Date().toISOString()};
    db.curriculumLinkageAudit=db.curriculumLinkageAudit||{};db.curriculumLinkageAudit[`${allSub}:${g}`]=stats;
    if(changed&&persist&&typeof saveDB==='function')saveDB();
    return stats;
  }
  function currentMatrixForConfig(){const m=db.matrices.find(x=>x.id===currentMatrixId);return m&&(m.subject||'Toán')===subjectName()&&Number(m.grade)===Number($('mxGrade')?.value||m.grade)?m:null;}
  function renderAudit(){const st=syncCoverageData(false),el=$('mxCoverageSummary');if(!el||!st)return;
    el.innerHTML=`<b>Kiểm tra liên kết hai chiều · ${esc(st.subject)} ${st.grade}</b><br>Chương có liên kết: ${st.chaptersWithYccd}/${st.chaptersTotal} · Chương đã duyệt đủ: ${st.chaptersApproved}/${st.chaptersTotal} · Bài có liên kết: ${st.lessonsLinked}/${st.lessonsTotal} · Bài đã duyệt: ${st.lessonsTeacherApproved}/${st.lessonsTotal} · Nhóm YCCĐ có bài: ${st.yccdGroupsLinked}/${st.yccdGroupsTotal} (đã duyệt: ${st.yccdGroupsTeacherApproved}).<br><span class="${st.lessonsUnmapped||st.yccdGroupsUnmapped||st.chaptersPartial||st.chaptersWithoutYccd||st.lessonsWithCandidates||st.lessonsNeedsReview?'warn':'good'}">Cần rà soát: ${st.lessonsWithCandidates} bài có gợi ý; ${st.lessonsNeedsReview} bài đã có liên kết nguồn nhưng chưa duyệt; ${st.lessonsUnmapped} bài chưa có gợi ý; ${st.yccdGroupsUnmapped} nhóm YCCĐ chưa gắn bài; ${st.chaptersWithoutYccd} chương chưa có liên kết.</span> · Giáo viên đã xác nhận: ${st.teacherApprovedMappings} liên kết. Chỉ liên kết đã duyệt mới được tính là bao phủ chính thức.`;
  }
  function linkedYccdsForLesson(lesson){
    const sub=lesson.subject||subjectName(),g=Number(lesson.grade),relations=(db.lessonYccdMappings||[]).filter(m=>m.lessonId===lesson.id&&m.subject===sub&&Number(m.grade)===g),rejected=new Set(relations.filter(m=>m.status==='rejected').map(m=>m.yccdId)),ids=new Set((lesson.yccdLinks||[]).filter(id=>!rejected.has(id)));
    relations.filter(m=>m.status!=='rejected').forEach(m=>ids.add(m.yccdId));
    (db.yccds||[]).filter(y=>validFor(y,sub,g)&&!rejected.has(y.id)&&((Array.isArray(y.lessonLinks)&&y.lessonLinks.includes(lesson.id))||y.lessonLink===lesson.id)).forEach(y=>ids.add(y.id));
    return db.yccds.filter(y=>validFor(y,sub,g)&&ids.has(y.id)).sort((a,b)=>String(a.strand||'').localeCompare(String(b.strand||''),'vi')||String(a.topic||'').localeCompare(String(b.topic||''),'vi')||String(a.unit||'').localeCompare(String(b.unit||''),'vi'));
  }
  function displayTopic(y,scopeRows){
    const explicit=String(y?.topic||'').trim();if(explicit)return explicit;
    if(subjectName()==='Toán'){
      const chapter=String(y?.chapterLink||(y?.chapterLinks||[])[0]||'').trim();
      if(chapter){const candidates=[...new Set((scopeRows||db.yccds).filter(x=>x.id!==y.id&&validFor(x,'Toán',Number(y.grade))&&String(x.chapterLink||(x.chapterLinks||[])[0]||'').trim()===chapter).map(x=>String(x.topic||'').trim()).filter(Boolean))];if(candidates.length===1)return candidates[0];}
      // A Math strand (for example “Số và Đại số”) is not a curriculum topic.
      return 'Chủ đề chưa phân loại';
    }
    // Only display a genuine subject-specific strand as a fallback. Never infer a topic from a YCCD sentence.
    return String(y?.strand||'Chủ đề chưa phân loại');
  }
  function renderTree(){
    if(!$('mxConfigTree')||!db)return;
    const g=Number($('mxGrade')?.value||6),sub=subjectName();syncCoverageData(false);
    const matrix=currentMatrixForConfig(),saved=new Set(matrix?.selectedYccdItems||[]);
    if(matrix&&!matrix.selectedYccdItems&&matrix.selectedYccd?.length)matrix.selectedYccd.forEach(id=>{const y=db.yccds.find(x=>x.id===id);(y?.requirements||[]).forEach((_,i)=>saved.add(`${id}::${i}`));});
    const topicMode=$('mxTopicDisplay')?.value||matrix?.topicDisplay||'chapter';
    const contentMode=$('mxUnitDisplay')?.value||matrix?.unitDisplay||'unit';
    const pkey=(kind,id)=>`${kind}|${encodeURIComponent(String(id||''))}`;
    const actions=(items)=>`<span class="mx-row-actions">${items.join('')}</span>`;
    const action=(label,onclick,kind='')=>`<button type="button" class="mx-row-action ${kind}" onclick="event.preventDefault();event.stopPropagation();${onclick}">${label}</button>`;
    const leaf=(id,index,parents)=>{const key=`${id}::${index}`,y=db.yccds.find(x=>x.id===id);return `<div class="treeitem mx-yccd-leaf"><label class="checkrow grow"><input type="checkbox" class="mxPick" value="${esc(key)}" data-yccd="${esc(id)}" data-idx="${index}" data-parent-keys="${esc(parents.join('¦'))}" ${saved.has(key)?'checked':''}><span>YCCĐ ${index+1}: ${esc((y?.requirements||[])[index]||'')}</span></label></div>`;};
    const unitsForLesson=(lesson)=>linkedYccdsForLesson(lesson);
    const renderUnit=(y,lessonIds,parents)=>{
      const ukey=pkey('unit',y.id),parentKeys=[...parents,ukey],leaves=(y.requirements||[]).map((_,i)=>leaf(y.id,i,parentKeys)).join('');
      const linkedNames=lessonIds.map(id=>db.lessons.find(l=>l.id===id)?.lesson).filter(Boolean);
      const activeMappings=(db.lessonYccdMappings||[]).filter(m=>m.yccdId===y.id&&m.subject===(y.subject||sub)&&Number(m.grade)===Number(y.grade)&&m.status!=='rejected');const status=activeMappings.length&&activeMappings.every(m=>m.status==='teacher-approved')?'Giáo viên xác nhận':activeMappings.length?'Đề xuất · chờ duyệt':'Chưa có liên kết';
      return `<details class="tree-unit mx-yccd-unit"><summary class="mx-tree-row"><input type="checkbox" data-mx-parent="${esc(ukey)}" onclick="event.stopPropagation()" onchange="MEP345_toggleParent(this)" aria-label="Chọn toàn bộ YCCĐ ${esc(y.unit)}"><span class="tree-title">${esc(y.unit||y.topic||'Nội dung')}</span><span class="badge">${(y.requirements||[]).length} YCCĐ</span><span class="small muted">${esc(status)}${linkedNames.length?' · '+esc(linkedNames.join(', ')):''}</span>${actions([action('Thêm',`MEP32_addUnit('${esc(y.strand||'')}','${esc(y.topic||'')}')`),action('Sửa',`MEP32_editUnit('${esc(y.id)}')`),action('Xóa',`MEP32_deleteUnit('${esc(y.id)}')`,'danger')])}</summary>${leaves||'<div class="small muted">Đơn vị này chưa có biểu hiện YCCĐ chi tiết.</div>'}</details>`;
    };
    const renderLesson=(lesson,parents,mode)=>{
      const lkey=pkey('lesson',lesson.id),units=unitsForLesson(lesson),lessonParents=[...parents,lkey];
      const leaves=units.map(y=>(y.requirements||[]).map((_,i)=>leaf(y.id,i,[...lessonParents,pkey('unit',y.id)])).join('')).join('');
      const nested=units.map(y=>renderUnit(y,[lesson.id],lessonParents)).join('');
      const state=units.length?(lesson.yccdCoverageStatus==='teacher-approved'?`<span class="badge good">${units.length} đơn vị · đã duyệt</span>`:`<span class="badge warn">${units.length} đơn vị · cần duyệt</span>`):`<span class="badge warn">Chưa có YCCĐ liên kết</span>`;
      const candidates=(lesson.yccdCandidates||[]).slice(0,3).map(c=>{const y=db.yccds.find(x=>x.id===c.yccdId);return y?`<div class="small muted">Gợi ý ${Math.round(c.score*100)}%: ${esc(y.unit)}</div>`:''}).join('');
      if(mode==='lesson')return `<details class="tree-lesson"><summary class="mx-tree-row"><input type="checkbox" data-mx-parent="${esc(lkey)}" onclick="event.stopPropagation()" onchange="MEP345_toggleParent(this)" aria-label="Chọn YCCĐ cho bài ${esc(lesson.lesson)}"><span class="tree-title">${esc(lesson.lesson)}</span>${state}<span class="small muted">${esc(lesson.volume?`Tập ${lesson.volume}`:'')}</span>${actions([action('Thêm bài',`MEP32_addLessonAfter('${esc(lesson.chapter)}','${esc(lesson.id)}')`),action('Sửa',`MEP32_editLesson('${esc(lesson.id)}')`),action('Xóa',`MEP32_deleteLesson('${esc(lesson.id)}')`,'danger'),action(units.length?'Sửa liên kết':'Gắn YCCĐ',`MEP345_openLessonMap('${esc(lesson.id)}')`)])}</summary>${leaves||candidates||'<div class="small muted">Bài chưa có YCCĐ; dùng Gắn YCCĐ để liên kết.</div>'}</details>`;
      if(mode==='both')return `<details class="tree-lesson"><summary class="mx-tree-row"><input type="checkbox" data-mx-parent="${esc(lkey)}" onclick="event.stopPropagation()" onchange="MEP345_toggleParent(this)" aria-label="Chọn YCCĐ cho bài ${esc(lesson.lesson)}"><span class="tree-title">${esc(lesson.lesson)}</span>${state}<span class="small muted">${esc(lesson.volume?`Tập ${lesson.volume}`:'')}</span>${actions([action('Thêm bài',`MEP32_addLessonAfter('${esc(lesson.chapter)}','${esc(lesson.id)}')`),action('Sửa',`MEP32_editLesson('${esc(lesson.id)}')`),action('Xóa',`MEP32_deleteLesson('${esc(lesson.id)}')`,'danger'),action(units.length?'Sửa liên kết':'Gắn YCCĐ',`MEP345_openLessonMap('${esc(lesson.id)}')`)])}</summary>${nested||candidates||'<div class="small muted">Bài chưa có YCCĐ liên kết.</div>'}</details>`;
      return '';
    };
    const buildTopicGroups=(chapter)=>{
      const groups=new Map();
      chapter.lessons.forEach(lesson=>{
        const units=unitsForLesson(lesson);const names=[...new Set(units.map(y=>displayTopic(y,db.yccds)))];
        if(!names.length)names.push(lesson.topic||'Chủ đề chưa phân loại');
        names.forEach(name=>{if(!groups.has(name))groups.set(name,{name,lessons:[],units:new Map()});const group=groups.get(name);if(!group.lessons.some(x=>x.id===lesson.id))group.lessons.push(lesson);units.filter(y=>displayTopic(y,db.yccds)===name).forEach(y=>group.units.set(y.id,y));});
      });
      return [...groups.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name),'vi'));
    };
    const renderContent=(chapter,topicGroup,topicKey)=>{
      const lessons=topicGroup?.lessons||chapter.lessons,parents=topicGroup?[pkey('chapter',`${chapter.term||''}|${chapter.name}`),topicKey]:[pkey('chapter',`${chapter.term||''}|${chapter.name}`)];
      if(contentMode==='unit'){
        const unique=new Map();lessons.forEach(l=>unitsForLesson(l).forEach(y=>unique.set(y.id,y)));
        const list=[...unique.values()].sort((a,b)=>String(a.unit||'').localeCompare(String(b.unit||''),'vi'));
        return list.map(y=>{const linked=lessons.filter(l=>unitsForLesson(l).some(x=>x.id===y.id)).map(l=>l.id);return renderUnit(y,linked,parents);}).join('')||`<div class="small muted">Không có đơn vị kiến thức liên kết trong phạm vi này.${lessons.filter(l=>!(l.yccdLinks||[]).length).map(l=>`<div class="mx-unmapped-lesson">${esc(l.lesson)} · <button type="button" class="small" onclick="MEP345_openLessonMap('${esc(l.id)}')">Gắn YCCĐ</button></div>`).join('')}</div>`;
      }
      return lessons.map(l=>renderLesson(l,parents,contentMode)).join('');
    };
    const chapters=chaptersFor(g,sub);let html='';
    chapters.forEach(chapter=>{
      const chkey=pkey('chapter',`${chapter.term||''}|${chapter.name}`),covered=chapter.lessons.filter(l=>(l.yccdLinks||[]).length).length,approved=chapter.lessons.filter(l=>(l.yccdLinks||[]).length&&(l.yccdLinks||[]).every(yid=>db.lessonYccdMappings.some(m=>m.lessonId===l.id&&m.yccdId===yid&&m.status==='teacher-approved'))).length;
      const topicGroups=buildTopicGroups(chapter);
      const renderTopic=group=>{
        const tkey=pkey('topic',`${chapter.name}|${group.name}`),content=renderContent(chapter,group,tkey);
        const sample=group.units.values().next().value||db.yccds.find(y=>validFor(y,sub,g)&&y.topic===group.name)||{};
        const strand=sample.strand||group.lessons.find(l=>l.strand)?.strand||'';
        const topicActions=actions([
          action('Thêm đơn vị',`MEP32_addUnit('${esc(strand)}','${esc(group.name)}')`),
          action('Sửa',`MEP32_editTopic('${esc(strand)}','${esc(group.name)}')`),
          action('Xóa',`MEP32_deleteTopic('${esc(strand)}','${esc(group.name)}')`,'danger')
        ]);
        return `<details class="tree-topic"><summary class="mx-tree-row"><input type="checkbox" data-mx-parent="${esc(tkey)}" onclick="event.stopPropagation()" onchange="MEP345_toggleParent(this)" aria-label="Chọn toàn bộ chủ đề ${esc(group.name)}"><span class="tree-title">${esc(group.name)}</span><span class="badge">${group.lessons.length} bài</span>${topicActions}</summary>${content}</details>`;
      };
      const body=topicMode==='topic'||topicMode==='both'?topicGroups.map(renderTopic).join(''):renderContent(chapter,null,null);
      if(topicMode==='topic')html+=topicGroups.map(group=>{
        const tkey=pkey('topic',`${chapter.name}|${group.name}`),content=renderContent(chapter,group,tkey),sample=group.units.values().next().value||db.yccds.find(y=>validFor(y,sub,g)&&y.topic===group.name)||{},strand=sample.strand||group.lessons.find(l=>l.strand)?.strand||'';
        return `<details class="tree-chapter mx-v347-topic"><summary class="mx-tree-row"><input type="checkbox" data-mx-parent="${esc(tkey)}" onclick="event.stopPropagation()" onchange="MEP345_toggleParent(this)" aria-label="Chọn toàn bộ chủ đề ${esc(group.name)}"><span class="tree-title"><b>${esc(group.name)}</b></span><span class="badge">${group.lessons.length} bài</span>${actions([action('Thêm đơn vị',`MEP32_addUnit('${esc(strand)}','${esc(group.name)}')`),action('Sửa',`MEP32_editTopic('${esc(strand)}','${esc(group.name)}')`),action('Xóa',`MEP32_deleteTopic('${esc(strand)}','${esc(group.name)}')`,'danger')])}</summary>${content}</details>`;
      }).join('');
      else html+=`<details class="tree-chapter mx-v345-chapter"><summary class="mx-tree-row"><input type="checkbox" data-mx-parent="${esc(chkey)}" onclick="event.stopPropagation()" onchange="MEP345_toggleParent(this)" aria-label="Chọn toàn bộ YCCĐ trong ${esc(chapter.name)}"><span class="tree-title"><b>${esc(chapter.name)}</b></span><span class="badge">${chapter.lessons.length} bài</span><span class="small muted">${covered}/${chapter.lessons.length} bài có liên kết · ${approved} đã duyệt</span>${actions([action('Thêm bài',`MEP32_addLesson('${esc(chapter.name)}')`),action('Sửa',`MEP32_editChapter('${esc(chapter.name)}')`),action('Xóa',`MEP32_deleteChapter('${esc(chapter.name)}')`,'danger')])}</summary>${body||'<div class="small muted">Chương đã có trong mục lục nhưng chưa có bài học chi tiết.</div>'}</details>`;
    });
    const unlinkedYccds=db.yccds.filter(y=>validFor(y,sub,g)&&!(y.lessonLinks||[]).length);
    if(unlinkedYccds.length){
      html+=`<details class="tree-chapter mx-v345-unlinked"><summary class="mx-tree-row"><span class="tree-title"><b>YCCĐ chưa liên kết bài học</b></span><span class="badge warn">${unlinkedYccds.length} đơn vị</span></summary>${unlinkedYccds.map(y=>{const ukey=pkey('unit',`unlinked|${y.id}`),parents=[ukey],leaves=(y.requirements||[]).map((_,i)=>leaf(y.id,i,parents)).join('');const suggestions=db.lessons.filter(l=>validFor(l,sub,g)).map(l=>({lesson:l,match:candidateScore(l,y)})).filter(x=>x.match.score>=0.18).sort((a,b)=>b.match.score-a.match.score).slice(0,3).map(x=>`<div class="small muted">Bài gợi ý ${Math.round(x.match.score*100)}%: ${esc(x.lesson.lesson)}</div>`).join('');return `<details class="tree-unit"><summary class="mx-tree-row"><input type="checkbox" data-mx-parent="${esc(ukey)}" onclick="event.stopPropagation()" onchange="MEP345_toggleParent(this)"><span class="tree-title">${esc(y.topic||'')} · ${esc(y.unit)}</span>${actions([action('Gắn bài học',`MEP345_openYccdMap('${esc(y.id)}')`),action('Sửa',`MEP32_editUnit('${esc(y.id)}')`),action('Xóa',`MEP32_deleteUnit('${esc(y.id)}')`,'danger')])}</summary>${suggestions}<p class="small muted">Gợi ý chỉ để tham khảo; cần giáo viên xác nhận.</p>${leaves}</details>`}).join('')}</details>`;
    }
    $('mxConfigTree').innerHTML=html||'<p class="muted">Chưa có chương/bài trong mục lục của môn và khối này. Hãy kiểm tra dữ liệu chương trình.</p>';
    syncParentChecks();renderAudit();
  }
  function unitsHtmlSafe(content,lesson,candidates){
    if(content)return content;
    return `<div class="small muted" style="padding:8px 14px">Chưa có đơn vị YCCĐ được liên kết vào bài này.${candidates?`<div>${candidates}</div>`:''}<p><button type="button" class="small" onclick="MEP345_openLessonMap('${lesson.id}')">Mở danh sách YCCĐ để gắn cho bài</button></p></div>`;
  }
  function syncParentChecks(){
    const tree=$('mxConfigTree');if(!tree)return;const leaves=[...tree.querySelectorAll('.mxPick')];
    const byValue=new Map();leaves.forEach(x=>{if(!byValue.has(x.value))byValue.set(x.value,[]);byValue.get(x.value).push(x);});
    tree.querySelectorAll('.mxPick').forEach(x=>{const peers=byValue.get(x.value)||[];if(peers.length>1){const state=peers.some(p=>p.checked);peers.forEach(p=>{p.checked=state;});}});
    tree.querySelectorAll('[data-mx-parent]').forEach(parent=>{const key=parent.dataset.mxParent,kids=leaves.filter(x=>(x.dataset.parentKeys||'').split('¦').includes(key));const n=kids.filter(x=>x.checked).length;parent.checked=kids.length>0&&n===kids.length;parent.indeterminate=n>0&&n<kids.length;});
  }
  function openMapDialog(kind,id){
    const isLesson=kind==='lesson',target=isLesson?db.lessons.find(x=>x.id===id):db.yccds.find(x=>x.id===id);if(!target)return;
    const sub=target.subject||subjectName(),g=Number(target.grade),items=isLesson?db.yccds.filter(y=>validFor(y,sub,g)):db.lessons.filter(l=>validFor(l,sub,g));
    const existing=new Set(isLesson?(target.yccdLinks||[]):(target.lessonLinks||[]));
    const candidates=isLesson?(target.yccdCandidates||[]).map(x=>x.yccdId):db.lessons.filter(l=>validFor(l,sub,g)).map(l=>({l,match:candidateScore(l,target)})).filter(x=>x.match.score>=0.18).sort((a,b)=>b.match.score-a.match.score).slice(0,5).map(x=>x.l.id);
    const options=items.map(x=>{
      const id2=x.id,name=isLesson?`${x.strand||''} · ${x.topic||''} · ${x.unit}`:`${x.chapter} · ${x.lesson}`;
      const checked=existing.has(id2),suggested=candidates.includes(id2);
      return `<label class="checkrow map-option" data-search="${esc(normalized(name))}" style="display:flex;gap:8px;padding:6px;border-bottom:1px solid #edf1f6"><input type="checkbox" class="mep345-map-pick" value="${esc(id2)}" ${checked?'checked':''}><span class="grow">${esc(name)} ${suggested?'<span class="badge warn">Gợi ý</span>':''}</span></label>`;
    }).join('');
    openModal(isLesson?'Gắn YCCĐ cho bài học':'Gắn bài học cho YCCĐ',`<p><b>${esc(isLesson?target.lesson:target.unit)}</b> · ${esc(sub)} ${g}</p><input id="mep345MapSearch" placeholder="Lọc theo tên bài / chủ đề / đơn vị YCCĐ" style="width:100%;margin-bottom:8px"><div id="mep345MapList" style="max-height:52vh;overflow:auto;border:1px solid #dbe4ef;border-radius:8px">${options||'<p class="muted">Không có dữ liệu phù hợp.</p>'}</div><p class="small muted">Các liên kết được lưu từ hộp thoại này sẽ mang trạng thái “Giáo viên xác nhận”. Gợi ý AI/đối sánh không tự động trở thành liên kết chính thức.</p><div class="toolbar"><button class="primary" onclick="MEP345_saveMap('${kind}','${id}')">Lưu liên kết đã chọn</button><button onclick="closeModal()">Hủy</button></div>`);
    $('mep345MapSearch')?.addEventListener('input',e=>{const q=normalized(e.target.value);$('mep345MapList')?.querySelectorAll('.map-option').forEach(row=>row.style.display=!q||row.dataset.search.includes(q)?'flex':'none');});
  }
  function saveMap(kind,id){
    const isLesson=kind==='lesson',target=isLesson?db.lessons.find(x=>x.id===id):db.yccds.find(x=>x.id===id);if(!target)return;
    const selected=[...new Set([...document.querySelectorAll('.mep345-map-pick:checked')].map(x=>x.value))],sub=target.subject||subjectName(),g=Number(target.grade),now=new Date().toISOString();
    const relation=(lessonId,yccdId,status)=>{
      let rel=db.lessonYccdMappings.find(x=>x.lessonId===lessonId&&x.yccdId===yccdId);
      if(!rel&&status==='rejected')return;
      if(!rel){rel={id:uid(),subject:sub,grade:g,lessonId,yccdId,relationType:'teacher-reviewed',source:'Teacher mapping dialog'};db.lessonYccdMappings.push(rel);}
      Object.assign(rel,{subject:sub,grade:g,status,relationType:'teacher-reviewed',reason:status==='teacher-approved'?'Giáo viên xác nhận liên kết trực tiếp.':'Giáo viên chủ động bỏ liên kết.',updatedAt:now});
    };
    if(isLesson){
      db.yccds.filter(y=>validFor(y,sub,g)).forEach(y=>relation(id,y.id,selected.includes(y.id)?'teacher-approved':'rejected'));
    }else{
      db.lessons.filter(l=>validFor(l,sub,g)).forEach(l=>relation(l.id,id,selected.includes(l.id)?'teacher-approved':'rejected'));
    }
    // Rebuild both directions from active relation records, preserving other lesson links and their review states.
    db.yccds.filter(y=>validFor(y,sub,g)).forEach(y=>{
      const active=db.lessonYccdMappings.filter(m=>m.yccdId===y.id&&m.subject===sub&&Number(m.grade)===g&&m.status!=='rejected');
      y.lessonLinks=[...new Set(active.map(m=>m.lessonId))];y.lessonLink=y.lessonLinks[0]||'';const primary=db.lessons.find(l=>l.id===y.lessonLink);y.chapterLink=primary?.chapter||'';y.linkedLessonIds=[...y.lessonLinks];
      y.mappingStatus=active.length&&active.every(m=>m.status==='teacher-approved')?'teacher-approved':active.length?'candidate-needs-review':'unmapped-needs-review';y.mappingReviewRequired=y.mappingStatus!=='teacher-approved';
      y.mappingNote=y.mappingStatus==='teacher-approved'?'Giáo viên đã xác nhận tất cả liên kết đang hoạt động.':active.length?'Còn liên kết cần giáo viên duyệt.':'Chưa có bài học được xác nhận.';
      y.reviewStatus=y.mappingReviewRequired?'Cần rà soát liên kết':'Giáo viên đã xác nhận liên kết';
    });
    // Mapping edits invalidate cached suggestions for this subject/grade so unlinked items are re-evaluated.
    db.lessons.filter(l=>validFor(l,sub,g)).forEach(l=>{l.yccdCandidatesVersion='';l.yccdCandidates=[];});
    syncCoverageData(false);saveDB();renderTree();if(window.MEP32?.renderYccdEnhanced)window.MEP32.renderYccdEnhanced();closeModal();toast('Đã cập nhật liên kết hai chiều Chương – Bài – YCCĐ; các liên kết được chọn đã ghi nhận giáo viên xác nhận.');
  }

  function setDisplayMode(kind,value){
    const m=currentMatrixForConfig();
    if(m){if(kind==='topic')m.topicDisplay=value;else m.unitDisplay=value;m.updated=new Date().toISOString();saveDB();}
    renderTree();
  }

  function fillQuickPickers(){
    const subSel=$('mxConfigSubject'),matrixSel=$('mxConfigSavedMatrix');if(!subSel||!matrixSel)return;
    const selectedSub=db.currentSubject||db.subjects[0]?.id||'math';
    subSel.innerHTML=(db.subjects||[]).map(s=>`<option value="${esc(s.id)}" ${s.id===selectedSub?'selected':''}>${esc(s.name)}</option>`).join('');
    const sub=db.subjects.find(s=>s.id===subSel.value)||subject();const previous=matrixSel.value;
    const items=db.matrices.filter(m=>(m.subject||'Toán')===sub.name).sort((a,b)=>Number(a.grade)-Number(b.grade)||String(a.name).localeCompare(String(b.name),'vi'));
    matrixSel.innerHTML='<option value="">Chọn ma trận đã lưu…</option>'+items.map(m=>`<option value="${esc(m.id)}">${esc(m.name)} · Khối ${m.grade} · ${esc(m.type||'')}</option>`).join('');
    if(items.some(m=>m.id===previous))matrixSel.value=previous;
  }
  function changeQuickSubject(id){const sub=db.subjects.find(s=>s.id===id);if(!sub)return;db.currentSubject=id;if($('subjectSelect'))$('subjectSelect').value=id;currentMatrixId=null;db.lastOpenedMatrixId=null;saveDB();fillAll();renderAll();fillQuickPickers();renderTree();if($('examSubject'))$('examSubject').value=sub.name;}
  function loadQuickMatrix(id){if(!id)return;const m=db.matrices.find(x=>x.id===id);if(!m)return;const sub=db.subjects.find(s=>s.name===(m.subject||'Toán'));if(sub){db.currentSubject=sub.id;if($('subjectSelect'))$('subjectSelect').value=sub.id;}currentMatrixId=id;db.lastOpenedMatrixId=id;if($('mxGrade'))$('mxGrade').value=String(m.grade);saveDB();fillAll();renderAll();if(window.MEP32?.loadMatrixEnhanced)window.MEP32.loadMatrixEnhanced(id);else if(window.loadMatrix)window.loadMatrix(id);fillQuickPickers();renderTree();}
  function bind(){
    if(window.__MEP345_bound)return;window.__MEP345_bound=true;
    $('mxConfigSubject')?.addEventListener('change',e=>changeQuickSubject(e.target.value));
    $('subjectSelect')?.addEventListener('change',e=>{if($('mxConfigSubject')&&$('mxConfigSubject').value!==e.target.value){$('mxConfigSubject').value=e.target.value;setTimeout(()=>{fillQuickPickers();renderTree();},0);}});
    $('mxConfigSavedMatrix')?.addEventListener('change',e=>loadQuickMatrix(e.target.value));
    $('mxGrade')?.addEventListener('change',()=>{const m=db.matrices.find(x=>x.id===currentMatrixId);if(m&&((m.subject||'Toán')!==subjectName()||Number(m.grade)!==Number($('mxGrade').value))){currentMatrixId=null;}requestAnimationFrame(()=>{renderTree();fillQuickPickers();});setTimeout(()=>{renderTree();fillQuickPickers();},0);},true);
    $('mxConfigTree')?.addEventListener('change',e=>{const target=e.target;if(target?.classList?.contains('mxPick')){const peers=$('mxConfigTree').querySelectorAll(`.mxPick[value="${CSS.escape(target.value)}"]`);peers.forEach(p=>{p.checked=target.checked;});syncParentChecks();}});
    document.addEventListener('toggle',e=>{const d=e.target;if(d?.tagName==='DETAILS'&&d.open&&d.closest('#mxConfigTree')){const subtree=d.querySelector('.mx-yccd-leaf');if(subtree&&window.MathJax?.typesetPromise){try{window.MathJax.typesetClear?.([d]);window.MathJax.typesetPromise([d]).catch(()=>{});}catch{}}}},true);
    const originalRender=window.renderSavedMatrices; if(typeof originalRender==='function')window.renderSavedMatrices=function(){originalRender();fillQuickPickers();};
    fillQuickPickers();syncCoverageData(true);renderTree();
  }
  window.MEP345={renderTree,syncCoverageData,fillQuickPickers,openLessonMap:id=>openMapDialog('lesson',id),openYccdMap:id=>openMapDialog('yccd',id),saveMap,toggleParent:input=>{const key=input?.dataset?.mxParent;const state=!!input?.checked;if(!key)return;$('mxConfigTree')?.querySelectorAll('.mxPick').forEach(x=>{if((x.dataset.parentKeys||'').split('¦').includes(key))x.checked=state;});syncParentChecks();}};
  window.MEP345_renderTree=renderTree;window.MEP345_setDisplay=(kind,value)=>setDisplayMode(kind,value);window.MEP345_openLessonMap=id=>openMapDialog('lesson',id);window.MEP345_openYccdMap=id=>openMapDialog('yccd',id);window.MEP345_saveMap=(kind,id)=>saveMap(kind,id);window.MEP345_toggleParent=el=>window.MEP345.toggleParent(el);
  if(window.MEP32){
    // Matrix builder operations are bound to the current subject and current grade only.
    window.MEP32.renderMxTreeEnhanced=renderTree;
    const init=window.MEP32.init.bind(window.MEP32);window.MEP32.init=function(){const r=init();bind();renderTree();return r;};
    const render=window.MEP32.renderMxTreeEnhanced;window.MEP32.selectAllMx=function(checked){$('mxConfigTree')?.querySelectorAll('.mxPick').forEach(x=>x.checked=!!checked);syncParentChecks();};
    window.MEP32.syncMxParentChecks=syncParentChecks;
    const baseLoad=window.MEP32.loadMatrixEnhanced.bind(window.MEP32);window.MEP32.loadMatrixEnhanced=function(id){const result=baseLoad(id);fillQuickPickers();renderTree();return result;};
    const baseSave=window.MEP32.saveMatrixEnhanced.bind(window.MEP32);window.MEP32.saveMatrixEnhanced=function(){const r=baseSave();fillQuickPickers();renderAudit();return r;};
    const baseCreate=window.MEP32.createMatrixConfigEnhanced.bind(window.MEP32);window.MEP32.createMatrixConfigEnhanced=function(){const r=baseCreate();fillQuickPickers();renderTree();return r;};
  }
  // Replace the legacy configuration-tree renderer, whose old blank-area action buttons remained stale after grade changes.
  if(typeof renderMxConfigTree==='function')renderMxConfigTree=renderTree;
  window.addEventListener('DOMContentLoaded',()=>setTimeout(bind,0));
})();
