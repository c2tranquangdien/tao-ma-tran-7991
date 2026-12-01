'use strict';

(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.MEPExamCore=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  const SUBJECTS=[
    {id:'math',name:'Toán'},{id:'van',name:'Ngữ văn'},{id:'english',name:'Tiếng Anh'},
    {id:'khtn',name:'Khoa học tự nhiên'},{id:'lsdl',name:'Lịch sử và Địa lí'},
    {id:'tin',name:'Tin học'},{id:'cn',name:'Công nghệ'},{id:'gdcd',name:'Giáo dục công dân'}
  ];
  const CATEGORIES={
    periodic_mid:{label:'Kiểm tra giữa kỳ',folder:'Kiem_tra_giua_ky',minutes:90,group:'periodic'},
    periodic_final:{label:'Kiểm tra cuối kỳ',folder:'Kiem_tra_cuoi_ky',minutes:90,group:'periodic'},
    regular:{label:'Kiểm tra thường xuyên',folder:'Kiem_tra_thuong_xuyen',minutes:15,group:'regular'},
    admission:{label:'Tuyển sinh',folder:'Tuyen_sinh',minutes:120,group:'admission'},
    gifted:{label:'Thi học sinh giỏi',folder:'Thi_HSG',minutes:120,group:'gifted'}
  };
  const MODES={none:'Không thi',practice:'Đề tự luyện',graded:'Đề kiểm tra được giao'};
  const safe=(v,n=100)=>String(v??'').normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').replace(/\s+/g,' ').trim().slice(0,n)||'Chua_dat_ten';
  const normalizeText=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLocaleLowerCase('vi').replace(/\s+/g,' ').trim();
  const parseAnswerLetter=v=>{
    const s=String(v??'').trim().toUpperCase();
    const m=s.match(/^(?:ĐÁP ÁN\s*)?([ABCD])(?:[.):\s]|$)/u);
    return m?m[1]:'';
  };
  function durationDefault(category,examTime){
    const raw=String(examTime??'').trim().toLocaleLowerCase('vi');
    if(raw){
      const hm=raw.match(/(\d+)\s*(?:giờ|h)\s*(?:(\d+)\s*(?:phút|ph|m))?/u);
      const clock=raw.match(/^(\d{1,2}):(\d{1,2})$/);
      const plain=raw.match(/^(\d+(?:[.,]\d+)?)\s*(?:phút|ph|m)?$/u);
      let n=hm?Number(hm[1])*60+Number(hm[2]||0):clock?Number(clock[1])*60+Number(clock[2]):plain?Number(plain[1].replace(',','.')):NaN;
      if(Number.isFinite(n)&&n>0&&n<=1440)return Math.round(n);
    }
    return CATEGORIES[category]?.minutes||90;
  }
  function storagePath(config,exam){
    const subject=SUBJECTS.find(x=>x.name===config.subject||x.id===config.subjectId)?.name||String(config.subject||exam?.subject||'Khac');
    const category=CATEGORIES[config.category]||CATEGORIES.regular;
    const title=safe(exam?.title||config.examTitle||'De_kiem_tra',90).replace(/[. ]+$/g,'');
    const code=safe(exam?.code||'',24);
    const file=`${title}${code&&code!=='Chua_dat_ten'?'_'+code:''}.json`;
    // Canonical tree: NganHangDe / Môn / Loại đề / Tệp đề. Grade remains metadata/filter, not a folder level.
    return `NganHangDe/${safe(subject,50)}/${category.folder}/${file}`;
  }
  function normalizePublishConfig(input,exam={}){
    const c={...(input||{})};
    c.examId=String(c.examId||exam.id||'');
    c.subjectId=String(c.subjectId||SUBJECTS.find(x=>x.name===exam.subject)?.id||'math');
    c.subject=SUBJECTS.find(x=>x.id===c.subjectId)?.name||String(c.subject||exam.subject||'Toán');
    c.grade=Math.min(9,Math.max(6,Number(c.grade||exam.grade)||6));
    c.category=CATEGORIES[c.category]?c.category:'periodic_final';
    c.deliveryMode=MODES[c.deliveryMode]?c.deliveryMode:'none';
    c.durationMinutes=Math.min(1440,Math.max(1,Math.round(Number(c.durationMinutes)||durationDefault(c.category,exam.time))));
    c.attemptLimit=Math.min(99,Math.max(1,Math.round(Number(c.attemptLimit)||1)));
    c.shuffleQuestions=!!c.shuffleQuestions;
    c.shuffleOptions=!!c.shuffleOptions;
    c.shuffleSections=!!c.shuffleSections;
    c.saveResults=c.saveResults!==false;
    c.allowReview=c.allowReview===true;
    c.essayPolicy=['convert','skip','retain'].includes(c.essayPolicy)?c.essayPolicy:'convert';
    c.feedbackMode=['immediate','after-submit','score-only'].includes(c.feedbackMode)?c.feedbackMode:'after-submit';
    c.deadline=c.deadline?String(c.deadline):'';
    c.storagePath=storagePath(c,exam);
    c.updatedAt=String(c.updatedAt||new Date().toISOString());
    c.publishedAt=c.deliveryMode==='none'?'':String(c.publishedAt||new Date().toISOString());
    return c;
  }
  function isExpired(config,now=Date.now()){
    if(!config?.deadline)return false;
    const t=new Date(config.deadline).getTime();
    return Number.isFinite(t)&&t<now;
  }
  function isOpenForMode(config,mode,now=Date.now()){
    return !!config&&config.deliveryMode===mode&&mode!=='none'&&!isExpired(config,now);
  }
  function groupQuestions(items){
    const groups=[];const map=new Map();
    for(const q of items||[]){
      const key=String(q.section||'NỘI DUNG CHUNG').trim()||'NỘI DUNG CHUNG';
      if(!map.has(key)){const group={id:`section-${groups.length}`,name:key,items:[]};map.set(key,group);groups.push(group);}
      map.get(key).items.push(q);
    }
    return groups;
  }
  function fisherYates(items,rng=Math.random){
    const a=[...(items||[])];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
  }
  function shuffledExam(items,config={},rng=Math.random){
    const groups=groupQuestions(items);
    const arranged=config.shuffleSections?fisherYates(groups,rng):groups;
    const out=[];
    for(const group of arranged){
      const questions=config.shuffleQuestions?fisherYates(group.items,rng):[...group.items];
      for(const source of questions){
        const q={...source,options:Array.isArray(source.options)?[...source.options]:[]};
        if(config.shuffleOptions&&/^trắc nghiệm nhiều lựa chọn$/i.test(String(q.type||q._type||''))&&q.options.filter(Boolean).length>1){
          const oldAnswer=parseAnswerLetter(q.answer);
          const original=q.options.map((text,index)=>({text,index})).filter(x=>String(x.text||'').trim());
          const reordered=fisherYates(original,rng);
          q.options=reordered.map(x=>x.text);
          if(oldAnswer){const answerIndex='ABCD'.indexOf(oldAnswer);const newIndex=reordered.findIndex(x=>x.index===answerIndex);q.answer=newIndex>=0?'ABCD'[newIndex]:q.answer;}
        }
        out.push(q);
      }
    }
    return out.map((q,i)=>({...q,studentNumber:i+1}));
  }
  function normalizeResponse(v){
    const raw=normalizeText(v).replace(/\s+/g,'').replace(/[.,;:!?]+$/g,'');
    if(/^[+-]?\d+(?:[.,]\d+)?$/.test(raw))return raw.replace(',','.');
    return raw;
  }
  function trueFalseParts(value){
    const raw=String(value??'').trim().toLocaleUpperCase('vi');
    if(/^[ĐS]{2,4}$/.test(raw.replace(/\s+/g,'')))return [...raw.replace(/\s+/g,'')];
    const words=[...raw.matchAll(/ĐÚNG|DUNG|SAI|TRUE|FALSE/gu)].map(m=>/^(?:ĐÚNG|DUNG|TRUE)$/u.test(m[0])?'Đ':'S');
    if(words.length)return words;
    const compact=raw.replace(/[^ĐS]/g,'');return [...compact];
  }
  function isCorrect(question,response){
    const type=String(question.type||question._type||'').toLocaleLowerCase('vi');
    const answer=String(question.answer??'').trim();
    if(!answer||response===undefined||response===null||String(response).trim()==='')return false;
    if(type.includes('nhiều lựa chọn')){
      const expected=parseAnswerLetter(answer);
      if(expected)return String(response).toUpperCase()===expected;
      const index=Number(String(response).replace(/[^0-9]/g,''));
      const selected=question.options?.[index]??'';
      return normalizeResponse(selected)===normalizeResponse(answer);
    }
    if(type.includes('đúng')&&type.includes('sai')){
      const expected=answer.toUpperCase().replace(/\s+/g,'').replace(/[^ĐS]/g,'');
      const actual=String(response).toUpperCase().replace(/\s+/g,'').replace(/[^ĐS]/g,'');
      return expected.length>0&&actual===expected;
    }
    if(type.includes('trả lời ngắn'))return normalizeResponse(response)===normalizeResponse(answer);
    if(type.includes('ghép cột')||type.includes('sắp xếp'))return normalizeResponse(response)===normalizeResponse(answer);
    return false;
  }
  function scoreAttempt(items,answers,trueFalseConfig={}){
    const eligible=(items||[]).filter(q=>!String(q.type||q._type||'').toLowerCase().includes('tự luận'));
    let correct=0,wrong=0,earned=0,total=0,pendingEssay=0;
    for(const q of items||[]){
      const type=String(q.type||q._type||'').toLowerCase();
      if(type.includes('tự luận')){pendingEssay++;continue;}
      const point=Number(q.score)>0?Number(q.score):(type.includes('đúng')&&type.includes('sai')&&Number(trueFalseConfig.points)>0?Number(trueFalseConfig.points):1);
      total+=point;
      if(type.includes('đúng')&&type.includes('sai')){
        const expected=trueFalseParts(q.answer),actual=trueFalseParts(answers?.[q.id]);
        const right=expected.length?expected.reduce((n,v,i)=>n+(actual[i]===v?1:0),0):0;
        const mode=q.scoringMode||( /lũy\s*kế|luy\s*ke/i.test(String(q.note||''))?'cumulative':'');
        const source=q.scoring||trueFalseConfig||{};
        const configuredMode=mode||(source.scoringMode==='cumulative'||source.scoringMethod==='method2'?'cumulative':'perQuestion');
        let rubric=source.rubric&&typeof source.rubric==='object'?source.rubric:{0:0,1:.25,2:.5,3:.75,4:1};
        if(configuredMode==='cumulative'&&!q.scoring&&source.scoringMode!=='cumulative')rubric={0:0,1:.1,2:.25,3:.5,4:1};
        const base=Number(source.points)>0?Number(source.points):1;
        if(configuredMode==='cumulative'){
          const partial=Number(rubric[right]??(right/4));
          earned+=Math.max(0,Math.min(point,base>0?partial/base*point:partial));
        }else earned+=point*(right/4);
        if(expected.length&&right===expected.length)correct++;else wrong++;
        continue;
      }
      if(isCorrect(q,answers?.[q.id])){correct++;earned+=point;}else wrong++;
    }
    const score=total>0?Math.round((earned/total*10)*100)/100:0;
    return {correct,wrong,score,earned,total,pendingEssay,gradedQuestions:eligible.length,totalQuestions:(items||[]).length};
  }
  function studentKey(profile){return [profile?.school,profile?.className,profile?.name].map(normalizeText).join('|');}
  function countAttempts(records,examId,key){return (records||[]).filter(x=>x.examId===examId&&x.studentKey===key).length;}
  function formatDuration(minutes){const n=Math.max(0,Math.round(Number(minutes)||0));return `${Math.floor(n/60)} giờ ${n%60} phút`;}
  return {SUBJECTS,CATEGORIES,MODES,safe,normalizeText,parseAnswerLetter,durationDefault,storagePath,normalizePublishConfig,isExpired,isOpenForMode,groupQuestions,fisherYates,shuffledExam,isCorrect,scoreAttempt,studentKey,countAttempts,formatDuration};
});
