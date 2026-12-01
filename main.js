const { app, BrowserWindow, ipcMain, safeStorage, dialog, shell, nativeImage } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const Database = require('better-sqlite3');
const mammoth = require('mammoth');
const JSZip = require('jszip');
const { ADVANCED_LATEX, toOmml, replaceMathTokensInXml } = require('./math-omml');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, HeadingLevel, BorderStyle, PageBreak, ImageRun, VerticalMergeType } = require('docx');
const { Math: WordMath, MathRun, MathFraction, MathRadical, MathSuperScript, MathSubScript, MathSubSuperScript, MathRoundBrackets, MathSquareBrackets } = require('docx/math');
const CurriculumSync = require('./curriculum-data-sync.js');
const AIWebSearch = require('./ai-web-search.js');
const ChatGPTSIWC = require('./chatgpt-siwc.js');
const DocxRichImport = require('./docx-rich-import.js');

let win, db, latestWorkspaceRevision=0;
const APP_ID = 'vn.mathexampro.desktop';
// Keep Electron's original app name so existing userData/SQLite location is preserved.
const dataDir = () => app.getPath('userData');
const dbPath = () => path.join(dataDir(), 'math-exam-pro.sqlite');
async function initDb(){
  fs.mkdirSync(dataDir(), {recursive:true});
  const hadDatabase=fs.existsSync(dbPath());
  db = new Database(dbPath());
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Create minimum tables needed to inspect the stored app version.
  db.exec(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, action TEXT NOT NULL, detail TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT DEFAULT CURRENT_TIMESTAMP);`);

  const previous=db.prepare('SELECT value FROM settings WHERE key=?').get('appVersion')?.value || 'unknown';
  const current=app.getVersion();

  // Before any version transition, create a verified SQLite snapshot.
  // If the snapshot fails, stop startup rather than risk opening/upgrading without recovery.
  if(hadDatabase && previous!==current){
    const backupDir=path.join(dataDir(),'backups');
    fs.mkdirSync(backupDir,{recursive:true});
    const stamp=new Date().toISOString().replace(/[:.]/g,'-');
    const backup=path.join(backupDir,`pre-update-${previous}-to-${current}-${stamp}.sqlite`);
    try{
      db.pragma('wal_checkpoint(FULL)');
      await db.backup(backup);
      const verify=new Database(backup,{readonly:true,fileMustExist:true});
      const integrity=verify.pragma('quick_check');
      verify.close();
      if(!Array.isArray(integrity) || integrity.length!==1 || String(integrity[0]?.quick_check||'').toLowerCase()!=='ok') {
        throw new Error('SQLite quick_check không trả về OK; bản sao lưu không được xác nhận toàn vẹn.');
      }
      db.prepare('INSERT INTO audit_log(action,detail) VALUES(?,?)').run('pre-update-backup',backup);
    }catch(e){
      console.error('Pre-update backup failed; aborting startup to protect user data.',e);
      try{db.close();}catch{}
      throw new Error('Không thể tạo bản sao lưu an toàn trước khi cập nhật. Phần mềm đã dừng để bảo vệ dữ liệu. Hãy kiểm tra quyền ghi thư mục dữ liệu và dung lượng ổ đĩa.');
    }
  }

  db.prepare('INSERT OR IGNORE INTO schema_migrations(version) VALUES (3)').run();
  const existingWorkspace=db.prepare('SELECT payload FROM workspace WHERE id=1').get();
  if(existingWorkspace?.payload){try{latestWorkspaceRevision=Number(JSON.parse(existingWorkspace.payload).__workspaceRevision)||0;}catch{latestWorkspaceRevision=0;}}
  setSetting('appVersion',current);
}

function getSetting(key){ return db.prepare('SELECT value FROM settings WHERE key=?').get(key)?.value || ''; }
function setSetting(key,value){ db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,String(value)); }
function secretGet(key){ const raw=getSetting(key); if(!raw)return ''; try{return safeStorage.isEncryptionAvailable()?safeStorage.decryptString(Buffer.from(raw,'base64')):'';}catch{return '';} }
function secretSet(key,value){ if(!safeStorage.isEncryptionAvailable()) throw new Error('Không thể mã hóa API key trên thiết bị này.'); setSetting(key,safeStorage.encryptString(value).toString('base64')); }
function readChatGPTProfile(){
  const raw=secretGet('siwcChatGPT');if(!raw)return null;
  try{return JSON.parse(raw);}catch{throw new Error('Hồ sơ ChatGPT đã lưu bị lỗi định dạng. Hãy ngắt kết nối và đăng nhập lại.');}
}
function saveChatGPTProfile(record,hostId){
  if(!safeStorage.isEncryptionAvailable())throw new Error('Windows chưa cung cấp kho mã hóa an toàn. Không thể lưu phiên ChatGPT.');
  secretSet('siwcChatGPT',JSON.stringify(record));
  if(hostId)setSetting('siwcHostId',hostId);
}
function createWindow(){
  win = new BrowserWindow({width:1540,height:980,minWidth:1120,minHeight:760,backgroundColor:'#f3f6fa',webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  // External curriculum-source links must open in the system browser, never replace the app window.
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https?:\/\//i.test(url))shell.openExternal(url).catch(err=>console.error('Cannot open external link:',err));return {action:'deny'};});
  win.webContents.on('will-navigate',(event,url)=>{if(/^https?:\/\//i.test(url)){event.preventDefault();shell.openExternal(url).catch(err=>console.error('Cannot open external link:',err));}});
  win.loadFile(path.join(__dirname,'index.html'));
}
app.whenReady().then(async()=>{
  try{
    await initDb();
    createWindow();
    app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});
  }catch(err){
    dialog.showErrorBox('Không thể khởi động an toàn',err.message||String(err));
    app.quit();
  }
});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});

ipcMain.handle('app:info',()=>({version:app.getVersion(),dataPath:dataDir(),dbPath:dbPath(),appId:APP_ID}));
ipcMain.handle('siwc:status',()=>ChatGPTSIWC.publicStatus(readChatGPTProfile()));
ipcMain.handle('siwc:sign-in',async()=>{
  // The official SIWC flow requires one stable host ID persisted before the first authorization attempt.
  // Keep it even if the user cancels OAuth so later retries identify the same local installation.
  let hostId=getSetting('siwcHostId');
  if(!hostId){hostId=`urn:uuid:${crypto.randomUUID()}`;setSetting('siwcHostId',hostId);}
  const result=await ChatGPTSIWC.signIn({currentRecord:readChatGPTProfile(),hostId,saveRecord:saveChatGPTProfile,openExternal:url=>shell.openExternal(url),timeoutMs:300000});
  return result.status;
});
ipcMain.handle('siwc:sign-out',async()=>{
  const profile=readChatGPTProfile();
  const revoked=await ChatGPTSIWC.disconnect(profile);
  secretSet('siwcChatGPT','');
  return {signedIn:false,remoteRevoked:!!revoked.remoteRevoked};
});
ipcMain.handle('siwc:manage-usage',async()=>{const url='https://chatgpt.com/settings/usage';await shell.openExternal(url);return {opened:true,url};});
ipcMain.handle('app:restart',async()=>{
  if(!win||win.isDestroyed())throw new Error('Cửa sổ ứng dụng không còn hoạt động.');
  // Renderer flushes the newest revision synchronously before this IPC. Checkpoint SQLite before relaunch.
  try{db.pragma('wal_checkpoint(FULL)');}catch(e){throw new Error('Không thể checkpoint dữ liệu trước khi khởi động lại: '+e.message);}
  setImmediate(()=>{try{app.relaunch();app.exit(0);}catch(e){console.error('Application restart failed:',e);}});
  return {restarting:true};
});
ipcMain.handle('seed:load',()=>{const f=path.join(app.getAppPath(),'assets','seed-data.json');return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;});
ipcMain.handle('seed:load-subjects',()=>{const f=path.join(app.getAppPath(),'assets','subject-curriculum.json');return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;});
ipcMain.handle('workspace:load',()=>{const r=db.prepare('SELECT payload FROM workspace WHERE id=1').get();return r?JSON.parse(r.payload):null;});
function persistWorkspace(payload){if(!payload||typeof payload!=='object')throw new Error('Dữ liệu không hợp lệ.');const revision=Number(payload.__workspaceRevision)||latestWorkspaceRevision+1;if(revision<latestWorkspaceRevision)return {saved:false,stale:true,revision};payload.__workspaceRevision=revision;const json=JSON.stringify(payload);if(json.length>80*1024*1024)throw new Error('Dữ liệu vượt giới hạn 80 MB.');db.prepare('INSERT INTO workspace(id,payload,updated_at) VALUES(1,?,CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated_at=CURRENT_TIMESTAMP').run(json);latestWorkspaceRevision=revision;return {saved:true,revision};}
ipcMain.handle('workspace:save',(_,payload)=>persistWorkspace(payload));
function resolveExamLibraryPath(relative,{allowRoot=false}={}){
 const normalized=String(relative||'').replace(/\\/g,'/').replace(/^\/+/, '');
 const parts=normalized.split('/').filter(Boolean);
 if(parts[0]!=='NganHangDe'||parts.length<(allowRoot?1:2)||parts.length>8||parts.some(x=>x==='.'||x==='..'||/[\x00-\x1f]/.test(x)))throw new Error('Đường dẫn ngân hàng đề không hợp lệ.');
 const root=path.resolve(dataDir(),'NganHangDe');
 const target=path.resolve(dataDir(),...parts);
 if(target!==root&&!target.startsWith(root+path.sep))throw new Error('Từ chối đường dẫn nằm ngoài thư mục ngân hàng đề.');
 if(target===root&&!allowRoot)throw new Error('Không cho phép thao tác trực tiếp trên thư mục gốc.');
 return {root,target,parts,relative:parts.join('/')};
}
ipcMain.handle('exam-library:sync',async(_,payload={})=>{
 if(!payload||!payload.exam||!payload.config)throw new Error('Thiếu đề hoặc cấu hình phát hành.');
 const exam=payload.exam,config=payload.config,examId=String(exam.id||'').trim();
 if(!examId||examId.length>160)throw new Error('Mã đề không hợp lệ.');
 let resolved=resolveExamLibraryPath(config.storagePath);
 if(resolved.parts.length<4)throw new Error('Cần đường dẫn theo cấu trúc Ngân hàng đề / Môn / Loại đề / Tệp đề.');
 let destination=resolved.target,relative=resolved.relative;
 const safeFile=value=>String(value||'De_kiem_tra').normalize('NFC').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').replace(/\s+/g,' ').trim().slice(0,100)||'De_kiem_tra';
 // Prevent a different exam with the same title from being silently overwritten.
 if(fs.existsSync(destination)){
  let existingId='';try{existingId=String(JSON.parse(fs.readFileSync(destination,'utf8'))?.exam?.id||'');}catch{}
  if(existingId!==examId){const ext=path.extname(destination)||'.json',dir=path.dirname(destination),stem=path.basename(destination,ext);let n=2,candidate='';do{candidate=path.join(dir,`${stem} (${n++})${ext}`);}while(fs.existsSync(candidate));destination=candidate;relative=path.relative(dataDir(),destination).split(path.sep).join('/');}
 }
 const cleanExam={id:examId,title:String(exam.title||'Đề chưa đặt tên').slice(0,240),code:String(exam.code||'').slice(0,80),subject:String(exam.subject||config.subject||'').slice(0,100),grade:Math.max(6,Math.min(9,Number(exam.grade||config.grade)||6)),time:String(exam.time||''),text:String(exam.text||'').slice(0,8*1024*1024),html:String(exam.html||''),questionItems:Array.isArray(exam.questionItems)?exam.questionItems:[],onlineQuestionItems:Array.isArray(exam.onlineQuestionItems)?exam.onlineQuestionItems:[],sourceDocxId:String(exam.sourceDocxId||''),sourceName:String(exam.sourceName||''),examCategory:String(exam.examCategory||config.category||''),matrixId:String(exam.matrixId||''),saved:String(exam.saved||''),updatedAt:new Date().toISOString()};
 const cleanConfig={examId,subjectId:String(config.subjectId||''),subject:String(config.subject||cleanExam.subject),grade:cleanExam.grade,category:String(config.category||''),deliveryMode:['none','practice','graded'].includes(config.deliveryMode)?config.deliveryMode:'none',durationMinutes:Math.max(1,Math.min(1440,Number(config.durationMinutes)||90)),attemptLimit:Math.max(1,Math.min(99,Number(config.attemptLimit)||1)),shuffleQuestions:!!config.shuffleQuestions,shuffleOptions:!!config.shuffleOptions,shuffleSections:!!config.shuffleSections,deadline:String(config.deadline||''),saveResults:config.saveResults!==false,allowReview:config.allowReview===true,essayPolicy:['convert','skip','retain'].includes(config.essayPolicy)?config.essayPolicy:'convert',feedbackMode:['immediate','after-submit','score-only'].includes(config.feedbackMode)?config.feedbackMode:'after-submit',storagePath:relative,updatedAt:new Date().toISOString()};
 const document={format:'math-exam-pro-exam-library',schemaVersion:2,exam:cleanExam,config:cleanConfig};
 const bytes=Buffer.from(JSON.stringify(document,null,2),'utf8');if(bytes.length>24*1024*1024)throw new Error('Tệp đề vượt quá giới hạn 24 MB.');
 fs.mkdirSync(path.dirname(destination),{recursive:true});const tmp=`${destination}.${process.pid}.${Date.now()}.tmp`,bak=`${destination}.${process.pid}.bak`;
 try{
  fs.writeFileSync(tmp,bytes,{flag:'wx'});
  if(fs.existsSync(destination)){
   fs.renameSync(destination,bak);
   try{fs.renameSync(tmp,destination);fs.rmSync(bak,{force:true});}
   catch(e){try{if(fs.existsSync(destination))fs.rmSync(destination,{force:true});fs.renameSync(bak,destination);}catch{}throw e;}
  }else fs.renameSync(tmp,destination);
 }catch(e){try{fs.rmSync(tmp,{force:true});}catch{}throw new Error('Không thể đồng bộ tệp ngân hàng đề: '+e.message);}
 const stat=fs.statSync(destination);if(!stat.isFile()||stat.size!==bytes.length)throw new Error('Tệp đề sau khi lưu không khớp kích thước dữ liệu.');
 return {saved:true,path:destination,relativePath:relative,bytes:bytes.length};
});
ipcMain.handle('exam-library:list',async()=>{
 const {root}=resolveExamLibraryPath('NganHangDe',{allowRoot:true});if(!fs.existsSync(root))return {files:[],folders:[]};
 const files=[],folders=[];let count=0;
 const walk=(dir,relative='NganHangDe',depth=0)=>{
  if(depth>6||count>2000)return;
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const full=path.join(dir,entry.name),rel=`${relative}/${entry.name}`;
   if(entry.isDirectory()){folders.push(rel);walk(full,rel,depth+1);}
   else if(entry.isFile()&&/\.json$/i.test(entry.name)){count++;let meta={};try{const data=JSON.parse(fs.readFileSync(full,'utf8'));meta={id:data.exam?.id,title:data.exam?.title,subject:data.exam?.subject,grade:data.exam?.grade,category:data.config?.category,deliveryMode:data.config?.deliveryMode};}catch{}files.push({relativePath:rel,...meta});}
  }
 };
 walk(root);return {files,folders};
});
ipcMain.handle('exam-library:read',async(_,relative)=>{
 const {target,relative:clean}=resolveExamLibraryPath(relative);if(!fs.existsSync(target)||!fs.statSync(target).isFile())throw new Error('Không tìm thấy tệp đề trong ngân hàng.');
 const stat=fs.statSync(target);if(stat.size>24*1024*1024)throw new Error('Tệp đề vượt quá giới hạn 24 MB.');
 const data=JSON.parse(fs.readFileSync(target,'utf8'));if(data?.format!=='math-exam-pro-exam-library'||!data.exam?.id)throw new Error('Tệp trong thư mục không phải định dạng đề của Phần mềm tạo ma trận Pro.');
 return {relativePath:clean,exam:data.exam,config:{...(data.config||{}),storagePath:clean}};
});
ipcMain.handle('exam-library:manage',async(_,args={})=>{
 const op=String(args.operation||'');
 if(op==='mkdir'){
  const {target,relative}=resolveExamLibraryPath(args.path);fs.mkdirSync(target,{recursive:true});return {ok:true,path:relative};
 }
 if(op==='rename'){
  const src=resolveExamLibraryPath(args.path),dest=resolveExamLibraryPath(args.newPath);
  if(path.dirname(src.target)!==path.dirname(dest.target))throw new Error('Chỉ cho đổi tên trong cùng thư mục.');
  if(fs.existsSync(dest.target))throw new Error('Tên mới đã tồn tại. Hãy chọn tên khác.');
  fs.renameSync(src.target,dest.target);
  if(fs.statSync(dest.target).isFile()&&/\.json$/i.test(dest.target)){
   try{const doc=JSON.parse(fs.readFileSync(dest.target,'utf8'));if(doc?.format==='math-exam-pro-exam-library'){doc.config=doc.config||{};doc.config.storagePath=dest.relative;const bytes=Buffer.from(JSON.stringify(doc,null,2),'utf8'),tmp=`${dest.target}.${process.pid}.${Date.now()}.tmp`;fs.writeFileSync(tmp,bytes,{flag:'wx'});fs.renameSync(tmp,dest.target);}}catch(error){throw new Error('Đã đổi tên tệp nhưng không cập nhật được đường dẫn trong dữ liệu: '+error.message);}
  }
  return {ok:true,path:dest.relative};
 }
 if(op==='delete'){
  const {target,relative}=resolveExamLibraryPath(args.path);if(!fs.existsSync(target))return {ok:true,path:relative,missing:true};
  fs.rmSync(target,{recursive:!!args.recursive,force:false});return {ok:true,path:relative};
 }
 throw new Error('Thao tác thư mục ngân hàng đề không được hỗ trợ.');
});

ipcMain.handle('assessment:save-project',async(_,payload={})=>{
 if(!payload||payload.format!=='math-exam-pro-assessment-project'||!payload.matrix||!payload.specification)throw new Error('Gói dự án ma trận không hợp lệ.');
 const safeName=String(payload.name||'Du_an_ma_tran').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,100)||'Du_an_ma_tran';
 // Keep an explicit allow-list. API keys, OAuth tokens and application settings are never exported.
 const secretKey=/api.?key|client.?secret|access.?token|refresh.?token|oauth|authorization|credential|password|session|safeStorage/i;
 const scrub=value=>{if(Array.isArray(value))return value.map(scrub);if(value&&typeof value==='object'){const out={};for(const [key,item] of Object.entries(value)){if(secretKey.test(key))continue;out[key]=scrub(item);}return out;}return value;};
 const clean={format:'math-exam-pro-assessment-project',schemaVersion:1,createdAt:String(payload.createdAt||new Date().toISOString()),name:safeName,
  subject:{id:String(payload.subject?.id||''),name:String(payload.subject?.name||'')},grade:Number(payload.grade)||0,
  configuration:scrub(payload.configuration&&typeof payload.configuration==='object'?payload.configuration:{}),
  matrix:scrub(payload.matrix),
  specification:scrub(payload.specification)};
 const {filePath,canceled}=await dialog.showSaveDialog(win,{title:'Lưu dự án cấu hình + ma trận + bản đặc tả',defaultPath:`${safeName}.mepx`,filters:[{name:'Dự án ma trận Pro',extensions:['mepx']},{name:'JSON',extensions:['json']}]});
 if(canceled||!filePath)return {canceled:true};
 const tmp=`${filePath}.${process.pid}.${Date.now()}.tmp`;
 try{fs.writeFileSync(tmp,JSON.stringify(clean,null,2),'utf8');fs.renameSync(tmp,filePath);}catch(e){try{fs.rmSync(tmp,{force:true});}catch{}throw new Error('Không thể ghi tệp dự án: '+e.message);}
 return {canceled:false,filePath,name:safeName,bytes:fs.statSync(filePath).size};
});

// Synchronous last-chance write called only during beforeunload; ordinary edits use debounced async saves.
ipcMain.on('workspace:save-sync',(event,payload)=>{try{event.returnValue=persistWorkspace(payload);}catch(e){event.returnValue={error:e.message};}});
function readBundledCurriculumForBackup(){
  const readJson=name=>{const file=path.join(app.getAppPath(),'assets',name);return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};};
  const system=readJson('subject-curriculum.json');
  const math=readJson('seed-data.json');
  return {lessons:[...(system.lessons||[]),...(math.lessons||[])],yccds:[...(system.yccds||[]),...(math.yccds||[])],catalog:system.catalog||{},subjectCompetencies:system.subjectCompetencies||{},cognitiveDescriptors:system.cognitiveDescriptors||{}};
}
function makeUserDataBackup(){
  const row=db.prepare('SELECT payload FROM workspace WHERE id=1').get();
  const workspace=row?.payload?JSON.parse(row.payload):{};
  return CurriculumSync.buildUserBackup(workspace,readBundledCurriculumForBackup(),app.getVersion());
}
function writeUserDataBackup(filePath){
  const payload=makeUserDataBackup();
  const tmp=`${filePath}.tmp-${process.pid}`;
  fs.writeFileSync(tmp,JSON.stringify(payload,null,2),'utf8');
  fs.renameSync(tmp,filePath);
  return payload;
}
ipcMain.handle('backup:export',async()=>{
  const {filePath}=await dialog.showSaveDialog(win,{title:'Sao lưu dữ liệu người dùng – Phần mềm tạo ma trận Pro',defaultPath:`PHAN_MEM_TAO_MA_TRAN_PRO_USER_DATA_${new Date().toISOString().slice(0,10)}.json`,filters:[{name:'JSON dữ liệu người dùng',extensions:['json']}]});
  if(!filePath)return {canceled:true};
  const payload=writeUserDataBackup(filePath);
  return {canceled:false,filePath,backupType:payload.backupType};
});
ipcMain.handle('backup:import',async()=>{const folder=path.join(dataDir(),'backups');fs.mkdirSync(folder,{recursive:true});db.pragma('wal_checkpoint(FULL)');await db.backup(path.join(folder,`pre-restore-${Date.now()}.sqlite`));const {filePaths}=await dialog.showOpenDialog(win,{title:'Chọn bản sao lưu',properties:['openFile'],filters:[{name:'JSON backup',extensions:['json']}]});if(!filePaths?.[0])return {canceled:true};const parsed=JSON.parse(fs.readFileSync(filePaths[0],'utf8'));let payload,kind='backup';
if(parsed?.backupType==='math-exam-pro-user-data-only'&&parsed.backupSchemaVersion===1&&parsed.userData&&typeof parsed.userData==='object'){payload=parsed;kind='user-data';}
else if(parsed&&typeof parsed==='object'&&parsed.catalog&&Array.isArray(parsed.lessons)&&parsed.scope?.subjects){payload={__curriculumImport:true,lessons:parsed.lessons,yccds:Array.isArray(parsed.yccds)?parsed.yccds:[],subjectCatalog:parsed.catalog,subjectCompetencies:parsed.subjectCompetencies||{},cognitiveDescriptors:parsed.cognitiveDescriptors||{},dataIntegrityReport:parsed.dataIntegrityReport||{},scope:parsed.scope||{},subjectSeedMeta:{version:parsed.version||'unknown',schemaVersion:parsed.schemaVersion||parsed.version||'unknown',importedAt:new Date().toISOString(),source:parsed.source||'',sourceFiles:parsed.dataIntegrityReport?.sourceFiles||{}}};kind='curriculum';}
else{payload=parsed?.workspace||parsed;if(!payload||!Array.isArray(payload.lessons)||!Array.isArray(payload.matrices))throw new Error('Tệp không đúng cấu trúc bản sao lưu. Nếu đây là file DU_LIEU_MUC_LUC_7_MON, hãy chọn file ở chức năng nhập dữ liệu chương trình; không phải bản sao lưu workspace.');}
if(kind!=='user-data'&&kind!=='curriculum'){payload.__workspaceRevision=latestWorkspaceRevision+1;db.prepare('INSERT INTO workspace(id,payload,updated_at) VALUES(1,?,CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated_at=CURRENT_TIMESTAMP').run(JSON.stringify(payload));latestWorkspaceRevision=Number(payload.__workspaceRevision);}return {canceled:false,payload,kind};});
ipcMain.handle('backup:local',()=>{const folder=path.join(dataDir(),'backups');fs.mkdirSync(folder,{recursive:true});const dest=path.join(folder,`math-exam-pro-user-data-${new Date().toISOString().replace(/[:.]/g,'-')}.json`);const payload=writeUserDataBackup(dest);return {path:dest,backupType:payload.backupType};});
ipcMain.handle('settings:get',(_,key)=>['geminiKey','openaiKey'].includes(key)?Boolean(secretGet(key)):getSetting(key));
ipcMain.handle('settings:set',(_,key,value)=>{if(['geminiKey','openaiKey'].includes(key))secretSet(key,String(value));else setSetting(key,String(value));return true;});
ipcMain.handle('ai:web-login',async(_,provider)=>{const url=provider==='gemini'?'https://gemini.google.com/':'https://chatgpt.com/';await shell.openExternal(url);return {opened:true,url};});
ipcMain.handle('ai:list-models',async(_,providerArg)=>{
 const provider=typeof providerArg==='string'?providerArg:providerArg?.provider;
 const authMode=typeof providerArg==='object'?providerArg?.authMode:'api-key';
 if(!['gemini','openai'].includes(provider))throw new Error('Nhà cung cấp AI không hợp lệ.');
 if(provider==='openai'&&authMode==='chatgpt-plan'){
  const profile=readChatGPTProfile();if(!profile)throw new Error('Chưa kết nối tài khoản ChatGPT. Hãy bấm “Tiếp tục với ChatGPT” trong tab Đăng nhập AI bằng web.');
  const models=await ChatGPTSIWC.listModels(profile,(record,hostId)=>saveChatGPTProfile(record,hostId));
  return {provider,authMode,models};
 }
 const key=secretGet(provider==='gemini'?'geminiKey':'openaiKey');if(!key)throw new Error('Chưa lưu API key '+provider+'.');
 if(provider==='gemini'){
  const data=await requestJson('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000',{method:'GET',headers:{'x-goog-api-key':key}},'Gemini Models API',{timeoutMs:45000,maxAttempts:1});
  const models=(data.models||[]).filter(m=>{const methods=m.supportedGenerationMethods||[];return !methods.length||methods.includes('generateContent')||methods.includes('interactions');}).map(m=>({id:String(m.name||'').replace(/^models\//,''),displayName:m.displayName||m.name||''})).filter(m=>m.id&&/gemini/i.test(m.id));return {provider,models};
 }
 const data=await requestJson('https://api.openai.com/v1/models',{method:'GET',headers:{Authorization:`Bearer ${key}`}},'OpenAI Models API',{timeoutMs:45000,maxAttempts:1});
 const models=(data.data||[]).map(m=>({id:String(m.id||''),displayName:m.id||''})).filter(m=>m.id&&/^(gpt-|o[134](?:-|$)|chatgpt-)/i.test(m.id));models.sort((a,b)=>a.id.localeCompare(b.id));return {provider,models};
});
async function requestJson(url,options,label,config={}){
 const timeoutMs=Math.max(15000,Number(config.timeoutMs)||120000);
 const maxAttempts=Math.max(1,Math.min(2,Number(config.maxAttempts)||1));
 let lastError;
 for(let attempt=0;attempt<maxAttempts;attempt++){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),timeoutMs);
  try{
   const res=await fetch(url,{...options,signal:controller.signal});
   const raw=await res.text();let data={};try{data=raw?JSON.parse(raw):{};}catch{data={raw};}
   if(res.ok)return data;
   const detail=data.error?.message||data.message||data.raw||`${label}: HTTP ${res.status}`;
   const e=new Error(`${label}: HTTP ${res.status} – ${String(detail).slice(0,1400)}`);e.status=res.status;e.apiCode=data.error?.status||data.error?.code||'';e.apiReason=data.error?.details||null;
   const transient=[408,425,500,502,503,504].includes(res.status);
   if(!transient||attempt===maxAttempts-1)throw e;
   const retryAfter=Number(res.headers.get('retry-after')||0)*1000;
   await new Promise(resolve=>setTimeout(resolve,Math.min(Math.max(retryAfter,700),5000)));
  }catch(e){
   lastError=e;
   if(e.name==='AbortError')throw new Error(`${label}: Hết thời gian chờ ${Math.round(timeoutMs/1000)} giây. Hãy thử lại với đề ít câu hơn hoặc chọn mô hình nhanh hơn.`);
   const retryable=!e.status||[408,425,500,502,503,504].includes(e.status);
   if(!retryable||attempt===maxAttempts-1)throw e;
   await new Promise(resolve=>setTimeout(resolve,700));
  }finally{clearTimeout(timeout);}
 }
 throw lastError||new Error(`${label}: Không nhận được phản hồi.`);
}
function aiProviderError(provider,e){
 const status=e?.status,detail=String(e?.message||'Không có chi tiết từ máy chủ.');
 const isGemini=provider==='gemini';
 if(status===401)return `${isGemini?'Gemini':'OpenAI'} từ chối xác thực (401). API key có thể sai, đã bị thu hồi hoặc dán thiếu ký tự. Hãy tạo key mới và lưu lại. Chi tiết: ${detail}`;
 if(status===403)return `${isGemini?'Gemini':'OpenAI'} không cấp quyền (403). Kiểm tra API đã bật, quyền của dự án, mô hình và hạn mức. Với Gemini, hãy kiểm tra Gemini API trong Google AI Studio/Google Cloud. Chi tiết: ${detail}`;
 if(status===404)return `Không tìm thấy endpoint hoặc mô hình (404). Kiểm tra tên mô hình đang chọn và quyền truy cập của API key. Chi tiết: ${detail}`;
 if(status===400)return `${isGemini?'Gemini':'Nhà cung cấp AI'} từ chối yêu cầu (400). Ứng dụng đã thử cơ chế tương thích khi có thể; hãy kiểm tra tên mô hình, cấu hình key và nội dung yêu cầu. Chi tiết: ${detail}`;
 if(status===429){
  if(!isGemini && /no credits remaining|insufficient_quota|billing|credit balance/i.test(detail))return `OpenAI API đã hết credit hoặc chưa có số dư thanh toán (429). Đây là hạn mức tài khoản API, không phải lỗi phần mềm; cần nạp credit/thiết lập billing tại https://platform.openai.com/settings/organization/billing/ hoặc chuyển nhà cung cấp mặc định sang Gemini. Chi tiết: ${detail}`;
  if(isGemini)return `Gemini API đã chạm giới hạn tốc độ hoặc quota (429). Kiểm tra quota, billing và giới hạn theo dự án/mô hình trong Google AI Studio hoặc Google Cloud; phần mềm không tự tăng được hạn mức. Chi tiết: ${detail}`;
  return `OpenAI API đã chạm giới hạn tốc độ/quota (429). Kiểm tra usage limits và billing của tổ chức/dự án. Chi tiết: ${detail}`;
 }
 if(status>=500)return `Máy chủ ${isGemini?'Gemini':'OpenAI'} đang lỗi (${status}). Hãy thử lại sau. Chi tiết: ${detail}`;
 return detail;
}
ipcMain.handle('ai:generate',async(_,args={})=>{
 const {provider,system,prompt,model}=args||{};
 const thinkingLevel=['low','medium','high'].includes(args?.thinkingLevel)?args.thinkingLevel:'low';
 const timeoutMs=Math.max(30000,Math.min(600000,Number(args?.timeoutMs)||300000));
 const maxOutputTokens=Math.max(128,Math.min(32000,Number(args?.maxOutputTokens)||16000));
 const webSearch=args?.webSearch===true;
 if(!['gemini','openai'].includes(provider))throw new Error('Nhà cung cấp AI không hợp lệ.');
 if(typeof prompt!=='string'||!prompt.trim())throw new Error('Nội dung yêu cầu đang trống.');
 if(provider==='openai'&&args?.openaiAuthMode==='chatgpt-plan'){
  const profile=readChatGPTProfile();if(!profile)throw new Error('Chưa kết nối ChatGPT. Vào Trí tuệ nhân tạo → Đăng nhập AI bằng web → Tiếp tục với ChatGPT. Trang đăng nhập sẽ cho phép chọn Continue with Google nếu tài khoản ChatGPT của thầy dùng Google.');
  return ChatGPTSIWC.generate({record:profile,saveRecord:(record,hostId)=>saveChatGPTProfile(record,hostId),model:model||'gpt-6.2-sol',system,prompt,webSearch,reasoningEffort:args?.reasoningEffort||'medium',timeoutMs,extractCitations:AIWebSearch.extractOpenAI,searchFallback:AIWebSearch.searchInternet,formatSearchContext:AIWebSearch.searchContext});
 }
 const key=secretGet(provider==='gemini'?'geminiKey':'openaiKey');
 if(!key)throw new Error('Chưa cấu hình API key. Hãy nhập API key, bấm Lưu, sau đó bấm Kiểm tra API trước khi tạo đề.');
 const webInstruction=webSearch?'\n\nYÊU CẦU TRA CỨU INTERNET BẮT BUỘC: Hãy dùng công cụ tìm kiếm web của nhà cung cấp trong chính lượt trả lời này; ưu tiên nguồn chính thức, đối chiếu ngày ban hành/ngày hiệu lực/ngày cập nhật; không suy diễn khi chưa có nguồn. Trích dẫn nguồn web gắn với các nhận định dựa trên web. Nếu không tìm được nguồn đáng tin cậy, nói rõ giới hạn. Nguồn web chỉ bổ sung thông tin hiện hành, tuyệt đối không thay thế chương trình GDPT, YCCĐ, ma trận hoặc đặc tả đã duyệt.' : '';
 const instructions=(system||'Bạn là chuyên gia khảo thí THCS Việt Nam. Tuân thủ chính xác môn học, ma trận, đặc tả và thang điểm.')+webInstruction;
 const userPrompt=webSearch?`${prompt}\n\n[WEB SEARCH ENABLED: Thực hiện tra cứu Internet thực tế, không chỉ dựa vào kiến thức đã học.]`:prompt;
 if(provider==='openai'){
  const chosen=model||'gpt-6.2-sol';
  try{
   const body={model:chosen,instructions,input:[{role:'user',content:userPrompt}],store:false,max_output_tokens:maxOutputTokens};
   const reasoningEffort=['low','medium','high','xhigh','max'].includes(args?.reasoningEffort)?args.reasoningEffort:'medium';
   if(/^gpt-6(?:\.|-|$)/i.test(chosen))body.reasoning={effort:reasoningEffort};
   if(webSearch){body.tools=[{type:'web_search',search_context_size:'medium'}];body.tool_choice='auto';}
   const data=await requestJson('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify(body)},'OpenAI Responses API',{timeoutMs,maxAttempts:1});
   if(data.status==='incomplete'||data.status==='failed'){
    const reason=data.incomplete_details?.reason||data.error?.message||data.status;
    throw new Error(`OpenAI chưa tạo xong nội dung (${reason}). Hãy giảm độ dài đề hoặc chia đề thành các phần nhỏ hơn; không xuất bản phản hồi dở dang.`);
   }
   const output=data.output_text||data.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n')||'';
   if(!output.trim())throw new Error(`OpenAI đã trả phản hồi nhưng không có văn bản. Trạng thái: ${data.status||'không rõ'}; chi tiết: ${data.incomplete_details?.reason||data.error?.message||'phản hồi rỗng'}.`);
   const web=AIWebSearch.extractOpenAI(data);
   if(webSearch&&!web.searched){
    const search=await AIWebSearch.searchInternet(prompt,{limit:8,timeoutMs:Math.min(timeoutMs,20000)});
    const sourceText=AIWebSearch.searchContext(search.results);
    const grounded=`${prompt}\n\nKẾT QUẢ TRA CỨU INTERNET (tìm kiếm độc lập qua ${search.searchProvider}):\n${sourceText}\n\nHãy tổng hợp chỉ từ nguồn được cung cấp, gắn URL vào luận điểm, phân biệt dữ liệu và suy luận; không nói rằng mô hình tự chạy web_search và không tạo nguồn mới.`;
    const fallbackBody={model:chosen,instructions:`${instructions}\nKhi nhận được kết quả tìm kiếm, hãy đánh giá độ tin cậy, ưu tiên nguồn chính thức và nêu rõ ngày ban hành/ngày hiệu lực/ngày cập nhật nếu có.`,input:[{role:'user',content:grounded}],store:false,max_output_tokens:maxOutputTokens};
    if(/^gpt-6(?:\.|-|$)/i.test(chosen))fallbackBody.reasoning={effort:reasoningEffort};
    const fallbackData=await requestJson('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify(fallbackBody)},'OpenAI Responses API (grounded web fallback)',{timeoutMs,maxAttempts:1});
    const fallbackText=fallbackData.output_text||fallbackData.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n')||'';
    if(!fallbackText.trim())throw new Error('OpenAI không tổng hợp được câu trả lời từ nguồn tìm kiếm dự phòng.');
    return {text:fallbackText,provider,model:fallbackData.model||chosen,searched:true,searchProvider:search.searchProvider,citations:search.citations,queries:search.queries,endpoint:'v1/responses + independent web search',searchFallback:true};
   }
   return {text:output,provider,model:data.model||chosen,searched:web.searched,searchProvider:web.searched?'OpenAI web_search':'',citations:web.citations,queries:web.queries,endpoint:'v1/responses'};
  }catch(e){
   const detail=String(e?.message||e);
   const unsupportedSearch=webSearch&&(/web[_ -]?search|unsupported.{0,30}tool|tool.{0,30}(not supported|unavailable|unknown)|unknown tool/i.test(detail));
   if(unsupportedSearch){
    try{
     const search=await AIWebSearch.searchInternet(prompt,{limit:8,timeoutMs:Math.min(timeoutMs,20000)});
     if(!search?.results?.length)throw new Error('Không có nguồn Internet đủ điều kiện để tổng hợp.');
     const grounded=`${prompt}\n\nKẾT QUẢ TRA CỨU INTERNET (tìm kiếm độc lập qua ${search.searchProvider}):\n${AIWebSearch.searchContext(search.results)}\n\nChỉ tổng hợp dựa trên các nguồn được cung cấp; gắn URL vào luận điểm; không nói rằng mô hình đã tự chạy web_search và không tạo thêm URL ngoài danh sách.`;
     const fallbackBody={model:chosen,instructions,input:[{role:'user',content:grounded}],store:false,max_output_tokens:maxOutputTokens};
     if(/^gpt-6(?:\.|-|$)/i.test(chosen))fallbackBody.reasoning={effort:reasoningEffort};
     const fallbackData=await requestJson('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify(fallbackBody)},'OpenAI Responses API (fallback without web_search)',{timeoutMs,maxAttempts:1});
     const fallbackText=fallbackData.output_text||fallbackData.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n')||'';
     if(!fallbackText.trim())throw new Error('OpenAI không tổng hợp được nội dung từ các nguồn tìm kiếm.');
     return {text:fallbackText,provider,model:fallbackData.model||chosen,searched:true,searchProvider:search.searchProvider,citations:search.citations,queries:search.queries,endpoint:'v1/responses + independent web search',searchFallback:true};
    }catch(fallbackError){throw new Error(`OpenAI không hỗ trợ công cụ web_search trong lượt này và tìm kiếm dự phòng thất bại: ${fallbackError.message}`);}
   }
   throw new Error(aiProviderError(provider,e));
  }
 }
 const chosen=model||'gemini-3.8-flash';
 const outputFromInteraction=data=>{
  if(typeof data.output_text==='string'&&data.output_text.trim())return data.output_text.trim();
  const steps=(data.steps||data.interaction?.steps||[]);
  const fromSteps=steps.filter(step=>step.type==='model_output').flatMap(step=>{
   const content=step.content||step.output?.content||[];
   return Array.isArray(content)?content:[];
  }).filter(x=>typeof x.text==='string').map(x=>x.text).join('\n').trim();
  if(fromSteps)return fromSteps;
  const output=data.output;
  if(Array.isArray(output))return output.flatMap(x=>x.content||[]).filter(x=>typeof x.text==='string').map(x=>x.text).join('\n').trim();
  return '';
 };
 const interactionBody={
  model:chosen,
  input:userPrompt,
  system_instruction:instructions,
  store:false,
  generation_config:{max_output_tokens:maxOutputTokens,thinking_level:thinkingLevel},
  ...(webSearch?{tools:[{type:'google_search'}]}:{})
 };
 try{
  let data,interactionError=null;
  try{
   data=await requestJson('https://generativelanguage.googleapis.com/v1beta/interactions',{
    method:'POST',
    headers:{'x-goog-api-key':key,'Content-Type':'application/json','Api-Revision':'2026-05-20'},
    body:JSON.stringify(interactionBody)
   },'Gemini Interactions API',{timeoutMs,maxAttempts:1});
   const interactionStatus=data.status||data.interaction?.status||'';
   if(['incomplete','failed','cancelled'].includes(String(interactionStatus).toLowerCase())){
    const reason=data.incomplete_details?.reason||data.interaction?.incomplete_details?.reason||data.error?.message||interactionStatus;
    throw new Error(`Gemini chưa tạo xong nội dung (${reason}). Hãy chọn mức suy luận Nhanh/Cân bằng hoặc chia đề thành các phần nhỏ hơn; không xuất bản phản hồi dở dang.`);
   }
   const output=outputFromInteraction(data);
   if(!output)throw new Error(`Gemini Interactions API đã nhận yêu cầu nhưng không trả văn bản. Trạng thái: ${interactionStatus||'không rõ'}; chi tiết: ${data.error?.message||data.incomplete_details?.reason||'phản hồi rỗng'}.`);
   const web=AIWebSearch.extractGemini(data);
   if(webSearch&&!web.searched){
    const search=await AIWebSearch.searchInternet(prompt,{limit:8,timeoutMs:Math.min(timeoutMs,20000)});
    const grounded=`${prompt}\n\nKẾT QUẢ TRA CỨU INTERNET (tìm kiếm độc lập qua ${search.searchProvider}):\n${AIWebSearch.searchContext(search.results)}\n\nTổng hợp dựa trên các nguồn này, gắn URL, phân biệt nguồn và suy luận. Không khẳng định Gemini đã tự chạy Google Search.`;
    const fallback=await requestJson(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosen)}:generateContent`,{method:'POST',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:JSON.stringify({systemInstruction:{parts:[{text:instructions}]},contents:[{role:'user',parts:[{text:grounded}]}],generationConfig:{maxOutputTokens:maxOutputTokens}})},'Gemini grounded web fallback',{timeoutMs,maxAttempts:1});
    const fallbackText=(fallback.candidates||[]).flatMap(c=>c.content?.parts||[]).filter(x=>typeof x.text==='string').map(x=>x.text).join('\n').trim();
    if(!fallbackText)throw new Error('Gemini không tổng hợp được câu trả lời từ nguồn tìm kiếm dự phòng.');
    return {text:fallbackText,provider,model:fallback.modelVersion||chosen,endpoint:'Gemini + independent web search',searched:true,searchProvider:search.searchProvider,citations:search.citations,queries:search.queries,searchFallback:true};
   }
   return {text:output,provider,model:data.model||chosen,endpoint:'v1beta/interactions',searched:web.searched,searchProvider:web.searched?'Google Search':'',citations:web.citations,queries:web.queries};
  }catch(e){
   interactionError=e;
   // Schema/feature compatibility fallback is allowed only for the documented rejection statuses.
   // Never bypass authentication, permission, quota, or server failures.
   if(![400,404,405,501].includes(e.status))throw e;
  }
  const url=`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosen)}:generateContent`;
  const legacyBody={
   systemInstruction:{parts:[{text:instructions}]},
   contents:[{role:'user',parts:[{text:userPrompt}]}],
   generationConfig:{maxOutputTokens:maxOutputTokens,thinkingConfig:{thinkingLevel:thinkingLevel.toUpperCase()}},
   ...(webSearch?{tools:[{google_search:{}}]}:{})
  };
  try{
   data=await requestJson(url,{method:'POST',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:JSON.stringify(legacyBody)},'Gemini generateContent API',{timeoutMs,maxAttempts:1});
   const finishReason=data.candidates?.[0]?.finishReason||'';
   if(finishReason==='MAX_TOKENS')throw new Error('Gemini đã chạm giới hạn token trước khi hoàn tất. Hãy giảm độ dài đề hoặc mức suy luận rồi tạo lại.');
   const legacyText=(data.candidates||[]).flatMap(c=>c.content?.parts||[]).filter(x=>typeof x.text==='string').map(x=>x.text).join('\n').trim();
   if(!legacyText)throw new Error(`Gemini generateContent không trả văn bản. Lý do: ${data.promptFeedback?.blockReason||finishReason||'phản hồi rỗng'}.`);
   const web=AIWebSearch.extractGemini(data);
   if(webSearch&&!web.searched){
    const search=await AIWebSearch.searchInternet(prompt,{limit:8,timeoutMs:Math.min(timeoutMs,20000)});
    const grounded=`${prompt}\n\nKẾT QUẢ TRA CỨU INTERNET (tìm kiếm độc lập qua ${search.searchProvider}):\n${AIWebSearch.searchContext(search.results)}\n\nTổng hợp dựa trên nguồn được cung cấp, gắn URL, không tạo nguồn mới và không nói rằng Gemini đã tự chạy Google Search.`;
    const fallback=await requestJson(url,{method:'POST',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:JSON.stringify({systemInstruction:{parts:[{text:instructions}]},contents:[{role:'user',parts:[{text:grounded}]}],generationConfig:{maxOutputTokens:maxOutputTokens}})},'Gemini grounded web fallback',{timeoutMs,maxAttempts:1});
    const fallbackText=(fallback.candidates||[]).flatMap(c=>c.content?.parts||[]).filter(x=>typeof x.text==='string').map(x=>x.text).join('\n').trim();
    if(!fallbackText)throw new Error('Gemini không tổng hợp được nội dung từ nguồn tìm kiếm dự phòng.');
    return {text:fallbackText,provider,model:fallback.modelVersion||chosen,endpoint:'generateContent + independent web search',fallback:true,searched:true,searchProvider:search.searchProvider,citations:search.citations,queries:search.queries,searchFallback:true};
   }
   return {text:legacyText,provider,model:data.modelVersion||chosen,endpoint:'generateContent',fallback:true,searched:web.searched,searchProvider:web.searched?'Google Search':'',citations:web.citations,queries:web.queries};
  }catch(fallbackError){
   const combined=new Error(`Không gọi được Gemini qua cả hai giao thức. Interactions API: ${interactionError.message}. generateContent tương thích: ${fallbackError.message}`);
   combined.status=fallbackError.status||interactionError.status;
   throw combined;
  }
 }catch(e){throw new Error(aiProviderError(provider,e));}
});
ipcMain.handle('folder:choose',async()=>{const r=await dialog.showOpenDialog(win,{title:'Chọn thư mục lưu đề',properties:['openDirectory','createDirectory']});return r.canceled?{canceled:true}:{canceled:false,path:r.filePaths[0]};});
ipcMain.handle('bank:choose-export-file',async(_,payload={})=>{
 const folder=String(payload.folder||'').trim();
 if(!folder||!fs.existsSync(folder)||!fs.statSync(folder).isDirectory())throw new Error('Thư mục đầu ra không tồn tại hoặc không hợp lệ.');
 const suggested=String(payload.defaultName||'NGAN_HANG_CAU_HOI_CHUYEN_DOI.docx').replace(/[\\/:*?"<>|]/g,'_');
 const result=await dialog.showSaveDialog(win,{title:'Chọn tên tệp DOCX ngân hàng câu hỏi',defaultPath:path.join(folder,/\.docx$/i.test(suggested)?suggested:suggested+'.docx'),filters:[{name:'Word DOCX',extensions:['docx']}]});
 if(result.canceled||!result.filePath)return {canceled:true};
 const filePath=/\.docx$/i.test(result.filePath)?result.filePath:result.filePath+'.docx';
 return {canceled:false,filePath};
});
function shortRoman(value){const m=String(value||'').match(/(?:chương\s*)?([IVXLCDM]+)\b/i);return m?m[1].toUpperCase():String(value||'').trim();}
function shortLesson(value){const m=String(value||'').match(/(?:bài\s*)?(\d+)\b/i);return m?m[1]:String(value||'').trim();}
function shortType(value){const k=String(value||'').trim().toLowerCase().replace(/[đĐ]/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'');if(k.includes('dung')||['ds','tnds'].includes(k))return 'ĐS';if(k.includes('tra loi')||['tln','tntln'].includes(k))return 'TLN';if(k.includes('ghep')||['gc','tngc'].includes(k))return 'GC';if(k.includes('sap xep')||['sx','tnsx'].includes(k))return 'SX';if(k.includes('tu luan')||k==='tl')return 'TL';return 'TN4';}
function shortLevel(value){const s=String(value||'').toLowerCase().trim();return s==='b'||s==='biết'?'B':s==='h'||s==='hiểu'?'H':s==='vc'||s==='vận dụng'?'VC':s;}
function compactTF(value){const raw=String(value||'').trim().toUpperCase().replace(/\s+/g,'');if(/^[ĐS]{4}$/.test(raw))return raw;const re=/(?:[ABCD]\s*[).:]\s*)?(ĐÚNG|SAI|TRUE|FALSE)/gi;const a=[...String(value||'').matchAll(re)].map(m=>/^(ĐÚNG|TRUE)$/i.test(m[1])?'Đ':'S');return a.length===4?a.join(''):String(value||'');}
function bankDocxCell(content,{bold=false,align=AlignmentType.LEFT,size=26,html=false}={}){
 let children=[];
 if(html&&content)children=htmlQuestionParagraphs(content);
 else children=[new Paragraph({alignment:align,spacing:{before:0,after:15,line:276},children:inlineChildren(String(content??''),{bold,size,font:'Times New Roman'})})];
 return new TableCell({children:children.length?children:[new Paragraph('')],verticalAlign:'center',margins:{top:45,bottom:45,left:45,right:45}});
}
async function buildBankImportDocx(items,meta={}){
 pendingMathMarkup = new Map(); mathMarkupCounter = 0;
 const headings=['STT','Mã câu','Khối','Chương','Bài học','Dạng câu','Mức độ','Nội dung câu hỏi','Đáp án TN','Lời giải TL','Điểm','Ghi chú'];
 const widths=[430,900,480,650,520,650,520,5600,900,2100,600,900];
 const border={top:{style:BorderStyle.SINGLE,size:4,color:'777777'},bottom:{style:BorderStyle.SINGLE,size:4,color:'777777'},left:{style:BorderStyle.SINGLE,size:4,color:'777777'},right:{style:BorderStyle.SINGLE,size:4,color:'777777'},insideHorizontal:{style:BorderStyle.SINGLE,size:2,color:'AAAAAA'},insideVertical:{style:BorderStyle.SINGLE,size:2,color:'AAAAAA'}};
 const header=new TableRow({tableHeader:true,cantSplit:true,children:headings.map(h=>new TableCell({children:[new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:0,line:276},children:[new TextRun({text:h,bold:true,font:'Times New Roman',size:26})]})],verticalAlign:'center',margins:{top:65,bottom:65,left:40,right:40}}))});
 const body=(items||[]).map((q,i)=>{
  const type=String(q.type||q.typeCode||'');const isEssay=shortType(type)==='TL';
  const answer=isEssay?'':(/đúng/i.test(type)||/^đs$/i.test(String(type).trim())||shortType(type)==='ĐS'?compactTF(q.answerTN??q.answer):String(q.answerTN??q.answer??''));
  const content=q.questionHtml||q.text||'';
  const score=Number(q.score||0).toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:3});
  const note=String(q.note??q.markingGuide??'');
  const values=[String(q.stt||i+1),String(q.code||''),String(q.grade??''),shortRoman(q.chapterNo??q.chapter??''),shortLesson(q.lessonNo??q.lesson??''),shortType(q.typeCode??q.type??''),shortLevel(q.levelCode??q.level??''),content,answer,String(q.solutionTL??q.solution??''),score,note];
  return new TableRow({cantSplit:true,children:values.map((v,j)=>bankDocxCell(v,{align:[0,1,2,3,4,5,6,8,10].includes(j)?AlignmentType.CENTER:AlignmentType.LEFT,size:26,html:[7,8,9,11].includes(j)&&typeof v==='string'&&/<(?:p|div|li|br|img|strong|b|em|i|u)\b/i.test(v)}))});
 });
 const table=new Table({rows:[header,...body],width:{size:100,type:WidthType.PERCENTAGE},columnWidths:widths,borders:border});
 const subject=meta.subject||'Ghi tên môn học';
 const children=[
  new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:100,line:276},children:[new TextRun({text:'MẪU IMPORT NGÂN HÀNG CÂU HỎI',bold:true,font:'Times New Roman',size:26})]}),
  new Paragraph({spacing:{after:50,line:276},children:[new TextRun({text:`Môn học: ${subject} (có thể đổi theo môn đang chọn khi import).`,font:'Times New Roman',size:26})]}),
  new Paragraph({spacing:{after:80,line:276},children:[new TextRun({text:'Hướng dẫn: mỗi dòng là một câu hỏi; giữ nguyên tên và thứ tự 12 cột. Các ô không có thông tin có thể để trống. Điểm thập phân dùng dấu phẩy. Lưu dưới dạng .docx trước khi nhập.',font:'Times New Roman',size:26})]}),
  table
 ];
 const doc=new Document({creator:'Phần mềm tạo ma trận Pro',title:'Mẫu import ngân hàng câu hỏi',styles:{default:{document:{run:{font:'Times New Roman',size:26}}}},sections:[{properties:{page:{size:{width:16838,height:11906},margin:{top:678,right:678,bottom:678,left:678}}},children}]});
 return packDocxWithMath(doc);
}
ipcMain.handle('bank:export-converted-docx',async(_,payload={})=>{
 const requested=String(payload.filePath||'').trim();if(!requested)throw new Error('Chưa chọn tệp đầu ra.');
 const buffer=await buildBankImportDocx(payload.items||[],payload.meta||{});let filePath=/\.docx$/i.test(requested)?requested:requested+'.docx';
 const ext=path.extname(filePath),base=filePath.slice(0,-ext.length);let n=2;while(fs.existsSync(filePath))filePath=`${base} (${n++})${ext}`;
 fs.mkdirSync(path.dirname(filePath),{recursive:true});
 const tempPath=`${filePath}.tmp-${process.pid}-${Date.now()}`;
 try{fs.writeFileSync(tempPath,buffer);fs.renameSync(tempPath,filePath);}catch(e){try{fs.rmSync(tempPath,{force:true});}catch{}throw new Error(`Không ghi được tệp DOCX vào thư mục đã chọn: ${e.message}`);}
 const stat=fs.statSync(filePath);if(!stat.isFile()||stat.size<1000)throw new Error('Tệp DOCX đã tạo nhưng kích thước không hợp lệ; chưa lưu câu hỏi vào ngân hàng.');
 let openError=await shell.openPath(filePath);
 if(openError){try{shell.showItemInFolder(filePath);}catch{}}
 return {canceled:false,filePath,openError:openError||'',fileExists:fs.existsSync(filePath),sizeBytes:stat.size};
});
ipcMain.handle('docx:import',async()=>{
 const {filePaths}=await dialog.showOpenDialog(win,{title:'Nhập tài liệu Word',properties:['openFile'],filters:[{name:'Word DOCX',extensions:['docx']}]});
 if(!filePaths?.[0])return {canceled:true};
 const filePath=filePaths[0],buf=fs.readFileSync(filePath),zip=await JSZip.loadAsync(buf);
 let rich;
 try{rich=await DocxRichImport.readDocxRich(zip);}catch(error){
  console.warn('Rich DOCX import fallback to Mammoth:',error);
  const imageOptions={convertImage:mammoth.images.imgElement(async image=>({src:`data:${image.contentType};base64,${(await image.read('base64'))}`}))};
  const [raw,html]=await Promise.all([mammoth.extractRawText({buffer:buf}),mammoth.convertToHtml({buffer:buf},imageOptions)]);
  rich={text:raw.value,html:html.value,equations:{omml:0,mathType:0,mathml:0,total:0},mathFallbackImages:(html.value.match(/<img\b/gi)||[]).length,oleObjects:0,warning:error.message};
 }
 const html=String(rich.html||''),text=String(rich.text||'');
 return {canceled:false,filePath,name:path.basename(filePath),text,html,data:buf.toString('base64'),equations:rich.equations||{omml:0,mathType:0,mathml:0,total:0},mathFallbackImages:Number(rich.mathFallbackImages||0),embeddedImages:Number(rich.embeddedImages||rich.mathFallbackImages||0),oleObjects:Number(rich.oleObjects||0),importWarning:rich.warning||''};
});

function xmlDecodeText(value){return String(value||'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));}
function wordXmlText(block){return [...String(block||'').matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)].map(m=>xmlDecodeText(m[1])).join(' ').replace(/\s+/g,' ').trim();}
function xmlTagEnd(xml,start){let quote='';for(let i=start;i<xml.length;i++){const c=xml[i];if(quote){if(c===quote)quote='';}else if(c==='"'||c==="'")quote=c;else if(c==='>')return i+1;}return -1;}
function splitWordBodyBlocks(documentXml){
 const open=documentXml.match(/<w:body\b[^>]*>/);if(!open)throw new Error('DOCX không có vùng w:body hợp lệ.');
 const start=open.index+open[0].length,end=documentXml.indexOf('</w:body>',start);if(end<0)throw new Error('DOCX bị lỗi cấu trúc vùng w:body.');
 const body=documentXml.slice(start,end),blocks=[];let pos=0;
 while(pos<body.length){
  while(pos<body.length&&/\s/.test(body[pos]))pos++;if(pos>=body.length)break;
  if(body[pos]!=='<'){const next=body.indexOf('<',pos);if(next<0)break;pos=next;continue;}
  const firstEnd=xmlTagEnd(body,pos);if(firstEnd<0)throw new Error('Không đọc được thẻ XML trong DOCX.');
  const first=body.slice(pos,firstEnd),m=first.match(/^<\s*([\w:.-]+)/);if(!m){pos=firstEnd;continue;}
  const name=m[1];
  if(/^<\s*\//.test(first)||/\/\s*>$/.test(first)){blocks.push({xml:first,text:wordXmlText(first)});pos=firstEnd;continue;}
  let depth=1,cursor=firstEnd;
  while(cursor<body.length&&depth>0){
   const lt=body.indexOf('<',cursor);if(lt<0)break;
   if(body.startsWith('<!--',lt)){const ce=body.indexOf('-->',lt+4);cursor=ce<0?body.length:ce+3;continue;}
   if(body.startsWith('<?',lt)||body.startsWith('<!',lt)){const te=xmlTagEnd(body,lt);cursor=te<0?body.length:te;continue;}
   const te=xmlTagEnd(body,lt);if(te<0)throw new Error('Thẻ XML chưa đóng trong DOCX.');
   const tag=body.slice(lt,te),tm=tag.match(/^<\s*(\/)?\s*([\w:.-]+)/);
   if(tm){if(tm[1])depth=Math.max(0,depth-1);else if(!/\/\s*>$/.test(tag))depth++;}
   cursor=te;
  }
  if(depth!==0)throw new Error('Khối XML trong DOCX chưa được đóng đầy đủ.');
  const fragment=body.slice(pos,cursor);blocks.push({xml:fragment,text:wordXmlText(fragment)});pos=cursor;
 }
 return {start,end,blocks};
}
function classifyWordSection(text){
 // Normalize punctuation as well as Vietnamese accents. The app uses both
 // “Trắc nghiệm đúng / sai” and headings such as “TRẮC NGHIỆM ĐÚNG SAI”.
 const s=String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d')
  .replace(/[\/_–—-]+/g,' ').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
 if(s.includes('nhieu lua chon')||s.includes('nhieu phuong an'))return 'Trắc nghiệm nhiều lựa chọn';
 if(s.includes('dung sai'))return 'Trắc nghiệm đúng / sai';
 if(s.includes('tra loi ngan'))return 'Trắc nghiệm trả lời ngắn';
 if(s.includes('ghep cot')||s.includes('ghep doi'))return 'Trắc nghiệm ghép cột';
 if(s.includes('sap xep'))return 'Trắc nghiệm sắp xếp';
 if(s.includes('tu luan'))return 'Tự luận';
 return 'Khác';
}
function questionNoFromWordBlock(block){const text=wordXmlText(block?.xml||block);const m=text.match(/(?:^|\s)Câu\s*(\d+)\s*[.):]/i);return m?Number(m[1]):null;}
function replaceNativeHeaderCode(documentXml,oldCode,newCode){
 if(!oldCode||!newCode||String(oldCode)===String(newCode))return documentXml;
 const parsed=splitWordBodyBlocks(documentXml);let changed=false;
 const blocks=parsed.blocks.map(block=>{
  if(changed||!/mã\s*đề/i.test(block.text||'')||!(block.text||'').includes(String(oldCode)))return block;
  let replaced=false;const xml=block.xml.replace(/(<w:t\b[^>]*>)([\s\S]*?)(<\/w:t>)/g,(full,open,text,close)=>{
   if(!replaced&&xmlDecodeText(text).includes(String(oldCode))){replaced=true;return open+text.replace(String(oldCode),String(newCode))+close;}
   return full;
  });
  if(replaced)changed=true;return {...block,xml};
 });
 if(!changed)return documentXml;
 return documentXml.slice(0,parsed.start)+blocks.map(b=>b.xml).join('')+documentXml.slice(parsed.end);
}
function replaceQuestionNumberInBlock(block,newNumber){
 const xml=String(block?.xml||block||'');let changed=false;
 const out=xml.replace(/(<w:t\b[^>]*>)([\s\S]*?)(<\/w:t>)/g,(full,open,raw,close)=>{
  if(changed)return full;
  const decoded=xmlDecodeText(raw);
  const match=decoded.match(/(Câu\s*)\d+(?=\s*[.):])/i);
  if(!match)return full;
  const numberStart=match.index+match[1].length;
  const original=decoded.slice(numberStart).match(/^\d+/)?.[0];if(!original)return full;
  const replaced=decoded.slice(0,numberStart)+String(newNumber)+decoded.slice(numberStart+original.length);
  changed=true;
  return open+replaced.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+close;
 });
 return changed?{...block,xml:out,text:wordXmlText(out)}:block;
}
function replaceRomanPartHeading(block,roman){
 let changed=false;
 const xml=String(block?.xml||block||'').replace(/(<w:t\b[^>]*>)([\s\S]*?)(<\/w:t>)/g,(full,open,raw,close)=>{
  if(changed)return full;const text=xmlDecodeText(raw);
  if(!/^\s*PHẦN\s+[IVXLCDM]+/i.test(text))return full;
  changed=true;const next=text.replace(/^(\s*PHẦN\s+)[IVXLCDM]+/i,`$1${roman}`);
  return open+next.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+close;
 });
 return changed?{...block,xml,text:wordXmlText(xml)}:block;
}
function replaceNumberMapInBlock(block,map){
 let xml=String(block?.xml||block||''),changed=false;
 xml=xml.replace(/(<w:t\b[^>]*>)([\s\S]*?)(<\/w:t>)/g,(full,open,raw,close)=>{
  const decoded=xmlDecodeText(raw);let next=decoded;
  next=next.replace(/(Câu\s*)(\d+)(?=\s*[.):])/gi,(all,prefix,no)=>map.has(Number(no))?`${prefix}${map.get(Number(no))}`:all);
  if(next===decoded)return full;changed=true;
  return open+next.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+close;
 });
 return changed?{...block,xml,text:wordXmlText(xml)}:block;
}
function imageFallbackForMath(documentXml,options={}){
 let xml=String(documentXml||'');
 if(options.keepMathType===false){
  const matches=xml.match(/<w:object\b[\s\S]*?<\/w:object>/gi)||[];
  for(const object of matches){
   const pict=object.match(/<w:pict\b[\s\S]*?<\/w:pict>/i)?.[0];
   const drawing=object.match(/<w:drawing\b[\s\S]*?<\/w:drawing>/i)?.[0];
   if(!pict&&!drawing)throw new Error('Không thể chuyển MathType sang ảnh vì DOCX không có ảnh dự phòng nhúng tương ứng. Hãy bật “Giữ MathType” hoặc chuyển công thức thành ảnh trong Word rồi nhập lại.');
   xml=xml.replace(object,pict||drawing);
  }
  xml=xml.replace(/<o:OLEObject\b[^>]*\/?\s*>/gi,'');
 }
 if(options.keepEquation===false){
  const paragraphs=xml.match(/<w:p\b[\s\S]*?<\/w:p>/gi)||[];
  for(const para of paragraphs){
   if(!/<m:oMath(?:Para)?\b/i.test(para))continue;
   const pict=para.match(/<w:pict\b[\s\S]*?<\/w:pict>/i)?.[0],drawing=para.match(/<w:drawing\b[\s\S]*?<\/w:drawing>/i)?.[0];
   if(!pict&&!drawing)throw new Error('Không thể chuyển Word Equation sang ảnh vì đoạn Word không có ảnh dự phòng. Hãy bật “Giữ Word Equation” để bảo toàn công thức, hoặc chuyển công thức thành ảnh trong Word rồi nhập lại.');
   const stripped=para.replace(/<m:oMathPara\b[\s\S]*?<\/m:oMathPara>/gi,'').replace(/<m:oMath\b[\s\S]*?<\/m:oMath>/gi,'');
   xml=xml.replace(para,stripped);
  }
 }
 return xml;
}
function endMarkerBlock(){return {xml:'<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>--- HẾT ---</w:t></w:r></w:p>',text:'--- HẾT ---'};}
function reorderNativeWordQuestions(documentXml,orderGroups,options={}){
 const parsed=splitWordBodyBlocks(documentXml),blocks=parsed.blocks;
 const answerIndex=blocks.findIndex(b=>/BẢNG\s*ĐÁP\s*ÁN|ĐÁP\s*ÁN[,:\s]/i.test(b.text||''));
 const bodyEnd=answerIndex<0?blocks.length:answerIndex;
 const sectionStarts=[];
 for(let i=0;i<bodyEnd;i++)if(/^PHẦN\s+[IVXLCDM]+\s*[.:–-]?/i.test(blocks[i].text||''))sectionStarts.push(i);
 if(!sectionStarts.length)throw new Error('Không tìm thấy tiêu đề PHẦN trong DOCX. Không thể trộn an toàn.');
 const sections=sectionStarts.map((start,i)=>({start,end:sectionStarts[i+1]??bodyEnd,blocks:blocks.slice(start,sectionStarts[i+1]??bodyEnd)}));
 sections.forEach(sec=>{sec.type=classifyWordSection(sec.blocks[0]?.text||'');});
 const requested=(orderGroups||[]).map(g=>({type:classifyWordSection(g.type),numbers:(g.numbers||[]).map(Number)}));
 const used=new Map(),numberMaps=[];let moved=0;
 for(const sec of sections){
  const occurrence=used.get(sec.type)||0;used.set(sec.type,occurrence+1);
  const spec=requested.filter(x=>x.type===sec.type)[occurrence];
  const preamble=[],questionBlocks=[];let active=null;
  for(const block of sec.blocks.slice(1)){
   const no=questionNoFromWordBlock(block);
   if(no!==null){if(active)questionBlocks.push(active);active={number:no,blocks:[block]};}
   else if(active)active.blocks.push(block);else preamble.push(block);
  }
  if(active)questionBlocks.push(active);
  if(!questionBlocks.length)continue;
  if(spec?.numbers?.length){
   if(spec.numbers.length!==questionBlocks.length)throw new Error(`Số câu trong phần ${sec.type} không khớp: DOCX có ${questionBlocks.length}, yêu cầu ${spec.numbers.length}.`);
   const queues=new Map();questionBlocks.forEach(q=>{if(!queues.has(q.number))queues.set(q.number,[]);queues.get(q.number).push(q);});
   let ordered=[];
   if(options.skipEssay&&sec.type==='Tự luận')ordered=questionBlocks.slice();
   else for(const no of spec.numbers){const q=queues.get(no)?.shift();if(q){ordered.push(q);moved++;}}
   if(ordered.length!==questionBlocks.length)throw new Error(`Không tìm thấy đủ khối câu ở phần ${sec.type}. Kiểm tra số thứ tự câu trong file Word.`);
   const map=new Map();
   if(options.renumberQuestions){ordered.forEach((q,i)=>{const next=i+1;map.set(q.number,next);q.blocks[0]=replaceQuestionNumberInBlock(q.blocks[0],next);});}
   sec.numberMap=map;
   sec.blocks=[sec.blocks[0],...preamble,...ordered.flatMap(q=>q.blocks)];
  }else sec.blocks=[sec.blocks[0],...preamble,...questionBlocks.flatMap(q=>q.blocks)];
 }
 if(!moved&&requested.length)throw new Error('Không đối chiếu được số câu gốc để trộn.');
 // Keep essay in its source order. If parts are shuffled, move the essay part only as a part, never shuffle its questions.
 let orderedSections=sections.slice();if(options.shuffleParts){if(options.skipEssay){const essaySlots=sections.map((sec,i)=>/tự\s*luận/i.test(sec.type)?i:-1).filter(i=>i>=0);const movable=sections.filter(sec=>!/tự\s*luận/i.test(sec.type));for(let i=movable.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[movable[i],movable[j]]=[movable[j],movable[i]];}let mi=0;orderedSections=sections.map((sec,i)=>essaySlots.includes(i)?sec:movable[mi++]);}else{orderedSections=sections.slice();for(let i=orderedSections.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[orderedSections[i],orderedSections[j]]=[orderedSections[j],orderedSections[i]];}}}
 const originalOrder=sections.slice();
 orderedSections.forEach((sec,i)=>{if(options.shuffleParts)sec.blocks[0]=replaceRomanPartHeading(sec.blocks[0],['I','II','III','IV','V','VI','VII','VIII'][i]||String(i+1));});
 // Rebuild the exam body as: original preamble, ordered parts, a single end marker, then answer-key blocks.
 const prefix=blocks.slice(0,sectionStarts[0]);
 let answerBlocks=answerIndex<0?[]:blocks.slice(answerIndex);
 const mapsByType=new Map();originalOrder.forEach(sec=>{const arr=mapsByType.get(sec.type)||[];arr.push(sec.numberMap||new Map());mapsByType.set(sec.type,arr);});
 if(answerBlocks.length){
  // Keep any answer-key title/preamble, then reorder answer sections to match the shuffled exam parts.
  let answerParts=[];const answerStarts=[];
  for(let i=0;i<answerBlocks.length;i++)if(/^PHẦN\s+[IVXLCDM]+\s*[.:–-]?/i.test(answerBlocks[i].text||''))answerStarts.push(i);
  if(answerStarts.length){
   const prefixAnswer=answerBlocks.slice(0,answerStarts[0]);
   answerParts=answerStarts.map((start,i)=>({blocks:answerBlocks.slice(start,answerStarts[i+1]??answerBlocks.length),type:classifyWordSection(answerBlocks[start].text||'')}));
   const queues=new Map();answerParts.forEach(part=>{const q=queues.get(part.type)||[];q.push(part);queues.set(part.type,q);});
   const orderedAnswer=[];const usedAnswer=new Map();
   orderedSections.forEach(sec=>{const queue=queues.get(sec.type)||[];const idx=usedAnswer.get(sec.type)||0;if(queue[idx]){orderedAnswer.push(queue[idx]);usedAnswer.set(sec.type,idx+1);}});
   if(orderedAnswer.length===answerParts.length){
    orderedAnswer.forEach((part,i)=>{if(options.shuffleParts)part.blocks[0]=replaceRomanPartHeading(part.blocks[0],['I','II','III','IV','V','VI','VII','VIII'][i]||String(i+1));});
    answerBlocks=prefixAnswer.concat(orderedAnswer.flatMap(part=>part.blocks));
   }
  }
  let currentType='';const occurrence=new Map();
  answerBlocks=answerBlocks.map(block=>{
   const h=(block.text||'').match(/^PHẦN\s+[IVXLCDM]+\s*[.:–-]?\s*(.*)$/i);
   if(h){currentType=classifyWordSection(h[1]);occurrence.set(currentType,(occurrence.get(currentType)||0));}
   const idx=occurrence.get(currentType)||0,map=mapsByType.get(currentType)?.[idx];
   if(h)occurrence.set(currentType,idx+1);
   return map?.size?replaceNumberMapInBlock(block,map):block;
  });
 }
 const beforeEnd=prefix.concat(orderedSections.flatMap(sec=>sec.blocks));
 const cleanBody=beforeEnd.filter(b=>!/^\s*---\s*HẾT\s*---\s*$/i.test(b.text||''));
 cleanBody.push(endMarkerBlock());
 const rebuilt=cleanBody.concat(answerBlocks).map(b=>b.xml).join('');
 const out=documentXml.slice(0,parsed.start)+rebuilt+documentXml.slice(parsed.end);
 return imageFallbackForMath(out,options);
}
ipcMain.handle('docx:shuffle-native',async(_,payload={})=>{
 const sourceData=String(payload.sourceData||'');if(!sourceData)throw new Error('Thiếu dữ liệu DOCX gốc.');
 let folder=String(payload.outputFolder||'').trim();if(!folder||!fs.existsSync(folder)||!fs.statSync(folder).isDirectory()){const picked=await dialog.showOpenDialog(win,{title:'Chọn thư mục lưu các mã đề đã trộn',properties:['openDirectory','createDirectory']});if(picked.canceled||!picked.filePaths?.[0])return {canceled:true};folder=picked.filePaths[0];}
 const sourceBuffer=Buffer.from(sourceData,'base64');const files=[];const variants=payload.variants||[];
 if(!variants.length)throw new Error('Không có mã đề để xuất.');
 const safeBase=String(payload.title||path.basename(payload.sourceName||'DE_TRON.docx').replace(/\.docx$/i,'')).replace(/[\\/:*?"<>|]/g,'_').trim()||'DE_TRON';
 for(const variant of variants){
  const zip=await JSZip.loadAsync(sourceBuffer);const entry=zip.file('word/document.xml');if(!entry)throw new Error('Tệp nguồn không chứa word/document.xml.');
  let xml=await entry.async('string');xml=reorderNativeWordQuestions(xml,variant.groups||[],{renumberQuestions:!!payload.renumberQuestions,shuffleParts:!!payload.shuffleParts,skipEssay:!!payload.skipEssay,keepMathType:payload.keepMathType!==false,keepEquation:payload.keepEquation!==false});
  if(payload.sourceCode&&variant.code){xml=replaceNativeHeaderCode(xml,payload.sourceCode,variant.code);}
  zip.file('word/document.xml',xml);
  const out=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:6}});
  const code=String(variant.code||'').replace(/[^A-Za-z0-9_-]/g,'_');let dest=path.join(folder,`${safeBase}_MA_DE_${code}.docx`);const ext=path.extname(dest),base=dest.slice(0,-ext.length);let n=2;while(fs.existsSync(dest))dest=`${base} (${n++})${ext}`;
  const temp=`${dest}.tmp-${process.pid}-${Date.now()}`;try{fs.writeFileSync(temp,out);fs.renameSync(temp,dest);}catch(err){try{fs.rmSync(temp,{force:true});}catch{}throw new Error(`Không ghi được mã đề ${variant.code}: ${err.message}`);}const stat=fs.statSync(dest);if(!stat.isFile()||stat.size<1000)throw new Error(`File mã đề ${variant.code} không đạt kiểm tra kích thước.`);files.push(dest);
 }
 const openError=await shell.openPath(folder);return {canceled:false,folder,files,openError:openError||''};
});

// Convert common LaTeX expressions into native Office Math (OMML), so Word can edit them as equations.
const MATH_SYMBOLS={
 alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',theta:'θ',lambda:'λ',mu:'μ',pi:'π',rho:'ρ',sigma:'σ',phi:'φ',omega:'ω',Gamma:'Γ',Delta:'Δ',Theta:'Θ',Lambda:'Λ',Pi:'Π',Sigma:'Σ',Phi:'Φ',Omega:'Ω',
 times:'×',cdot:'·',div:'÷',pm:'±',mp:'∓',le:'≤',leq:'≤',ge:'≥',geq:'≥',neq:'≠',approx:'≈',equiv:'≡',in:'∈',notin:'∉',subset:'⊂',subseteq:'⊆',cup:'∪',cap:'∩',emptyset:'∅',infty:'∞',partial:'∂',nabla:'∇',degree:'°',rightarrow:'→',leftarrow:'←',Rightarrow:'⇒',Leftrightarrow:'⇔',forall:'∀',exists:'∃',therefore:'∴',because:'∵',angle:'∠',perp:'⊥',parallel:'∥',notparallel:'∦',cong:'≅',sim:'∼',propto:'∝',infty:'∞',sum:'∑',int:'∫',lim:'lim',quad:' ',qquad:'  ',ldots:'…',cdots:'⋯',mathbbR:'ℝ',mathbbN:'ℕ',mathbbZ:'ℤ',mathbbQ:'ℚ'
};
function rawLatexGroup(src,st){while(/\s/.test(src[st.i]||''))st.i++;if(src[st.i]!=='{')return src[st.i++]||'';st.i++;let depth=1,out='';while(st.i<src.length&&depth){const ch=src[st.i++];if(ch==='{' )depth++;else if(ch==='}')depth--;if(depth)out+=ch;}return out;}
function latexGroup(src,st){while(/\s/.test(src[st.i]||''))st.i++;if(src[st.i]==='{'){st.i++;const out=latexSequence(src,st,'}');if(src[st.i]==='}')st.i++;return out;}return latexAtom(src,st);}
function latexAtom(src,st){while(/\s/.test(src[st.i]||''))st.i++;if(st.i>=src.length)return [new MathRun('')];let base=[];const ch=src[st.i++];
 if(ch==='\\'){
  let name='';if(/[A-Za-z]/.test(src[st.i]||'')){while(/[A-Za-z]/.test(src[st.i]||''))name+=src[st.i++];}else name=src[st.i++]||'';
  if(name==='left'||name==='right')return latexAtom(src,st);
  if(name==='frac'){const n=latexGroup(src,st),d=latexGroup(src,st);base=[new MathFraction({numerator:n,denominator:d})];}
  else if(name==='sqrt'){let degree;while(/\s/.test(src[st.i]||''))st.i++;if(src[st.i]==='['){st.i++;degree=latexSequence(src,st,']');if(src[st.i]===']')st.i++;}base=[new MathRadical({children:latexGroup(src,st),...(degree?{degree}:{})})];}
  else if(name==='text'||name==='mathrm'||name==='mathbf'||name==='mathit'){const t=rawLatexGroup(src,st).replace(/\\([a-zA-Z]+)/g,'$1');base=[new MathRun(t||' ')];}
  else if(name==='mathbb'){const t=rawLatexGroup(src,st).trim();const m={R:'ℝ',N:'ℕ',Z:'ℤ',Q:'ℚ',C:'ℂ'};base=[new MathRun(m[t]||t||' ')];}
  else if(name==='{')base=[new MathRun('{')];else if(name==='}')base=[new MathRun('}')];
  else base=[new MathRun(MATH_SYMBOLS[name]||name)];
 } else if(ch==='{'){base=latexSequence(src,st,'}');if(src[st.i]==='}')st.i++;}
 else if(ch==='(')base=[new MathRoundBrackets({children:latexSequence(src,st,')')})];
 else if(ch==='[')base=[new MathSquareBrackets({children:latexSequence(src,st,']')})];
 else base=[new MathRun(ch)];
 while(st.i<src.length){while(/\s/.test(src[st.i]||''))st.i++;const op=src[st.i];if(op!=='^'&&op!=='_')break;st.i++;const val=latexGroup(src,st);if(op==='^'){const sub=st.pendingSub; if(sub){base=[new MathSubSuperScript({children:base,subScript:sub,superScript:val})];st.pendingSub=null;}else base=[new MathSuperScript({children:base,superScript:val})];}else{if(st.i<src.length&&src[st.i]==='^'){st.i++;const sup=latexGroup(src,st);base=[new MathSubSuperScript({children:base,subScript:val,superScript:sup})];}else base=[new MathSubScript({children:base,subScript:val})];}}
 return base;
}
function latexSequence(src,st,stop){const out=[];while(st.i<src.length&&src[st.i]!==stop){const before=st.i;out.push(...latexAtom(src,st));if(st.i<=before)st.i++;}return out.length?out:[new MathRun(' ')];}
let pendingMathMarkup = new Map();
let mathMarkupCounter = 0;

function toWordMath(latex) {
  const source = String(latex || '').trim();
  if (!source) return new TextRun(' ');
  if (ADVANCED_LATEX.test(source)) {
    try {
      const token = `__MATHPRO_OMML_${String(++mathMarkupCounter).padStart(6, '0')}__`;
      pendingMathMarkup.set(token, toOmml(source));
      return new TextRun({ text: token, font: 'Cambria Math', size: 26 });
    } catch (error) {
      console.warn('Advanced LaTeX to OMML failed:', source, error);
      return new TextRun({ text: readableLatexFallback(source), font: 'Cambria Math', size: 26 });
    }
  }
  try {
    const state = { i: 0 };
    const children = latexSequence(source, state, '');
    return new WordMath({ children });
  } catch (error) {
    console.warn('LaTeX to OMML fallback:', source, error);
    return new TextRun({ text: readableLatexFallback(source), font: 'Cambria Math', size: 26 });
  }
}

function readableLatexFallback(value) {
  return String(value || '')
    .replace(/\\begin\{[^}]+\}/g, '')
    .replace(/\\end\{[^}]+\}/g, '')
    .replace(/\\\\/g, ' ; ')
    .replace(/\\(?:widehat|hat)\{([^{}]+)\}/g, '⌢$1')
    .replace(/\\(?:vec|overrightarrow)\{([^{}]+)\}/g, '→$1')
    .replace(/\\(?:overline|bar)\{([^{}]+)\}/g, '$1̅')
    .replace(/\\([A-Za-z]+)/g, '$1')
    .replace(/[{}]/g, '')
    .trim();
}

function findMathSpan(source, start) {
  const rest = source.slice(start);
  const env = rest.match(/^\\begin\{(cases|matrix|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|array|aligned|align|gathered|eqnarray)\}/);
  if (env) {
    const endToken = `\\end{${env[1]}}`;
    const endAt = source.indexOf(endToken, start + env[0].length);
    if (endAt >= 0) return { end: endAt + endToken.length, latex: source.slice(start, endAt + endToken.length) };
  }
  // Also recognize common unwrapped TeX commands. The prompt asks the model
  // to delimit every formula, but this recovery path prevents raw TeX leaking
  // into Word when a model accidentally omits the delimiters.
  const macro = rest.match(/^\\(widehat|hat|vec|overrightarrow|overline|bar|underline|tilde|widetilde|dot|ddot|breve|check|sqrt|frac|dfrac|tfrac|overset|stackrel|text|mathrm|mathbf|mathit|mathbb)\b/);
  if (macro) {
    let cursor = start + macro[0].length;
    const readBalanced = opener => {
      while (/\s/.test(source[cursor] || '')) cursor++;
      if (source[cursor] !== opener) return false;
      const closer = opener === '{' ? '}' : ']';
      let depth = 0;
      for (; cursor < source.length; cursor++) {
        if (source[cursor] === opener && source[cursor - 1] !== '\\') depth++;
        else if (source[cursor] === closer && source[cursor - 1] !== '\\') {
          depth--;
          if (depth === 0) { cursor++; return true; }
        }
      }
      return false;
    };
    if (macro[1] === 'sqrt') readBalanced('[');
    const args = ['frac','dfrac','tfrac','overset','stackrel'].includes(macro[1]) ? 2 : 1;
    for (let count = 0; count < args; count++) if (!readBalanced('{')) break;
    while (source[cursor] === '^' || source[cursor] === '_') {
      cursor++;
      if (!readBalanced('{')) { if (cursor < source.length) cursor++; break; }
    }
    if (cursor > start + macro[0].length) return { end: cursor, latex: source.slice(start, cursor) };
  }
  const symbol = rest.match(/^\\(parallel|perp|sim|cong|cdot|times|leq|le|geq|ge|neq|infty|pm|angle|triangle|degree|in|notin)\b/);
  if (symbol) return { end: start + symbol[0].length, latex: symbol[0] };
  if (source.startsWith('\\(', start) || source.startsWith('\\[', start)) {
    const opener = source.slice(start, start + 2);
    const closer = opener === '\\(' ? '\\)' : '\\]';
    const endAt = source.indexOf(closer, start + 2);
    if (endAt >= 0) return { end: endAt + 2, latex: source.slice(start + 2, endAt) };
  }
  if (source.startsWith('${', start)) {
    let depth = 0;
    for (let i = start + 1; i < source.length; i++) {
      if (source[i] === '{' && source[i - 1] !== '\\') depth++;
      else if (source[i] === '}' && source[i - 1] !== '\\') {
        depth--;
        if (depth === 0) return { end: i + 1, latex: source.slice(start + 2, i) };
      }
    }
  }
  if (source.startsWith('$$', start)) {
    const endAt = source.indexOf('$$', start + 2);
    if (endAt >= 0) return { end: endAt + 2, latex: source.slice(start + 2, endAt) };
  }
  if (source[start] === '$' && source[start + 1] !== '{') {
    const endAt = source.indexOf('$', start + 1);
    if (endAt > start + 1 && !source.slice(start + 1, endAt).includes('\n')) {
      return { end: endAt + 1, latex: source.slice(start + 1, endAt) };
    }
  }
  return null;
}

function inlineChildren(text, opts = {}) {
  const source = String(text ?? '');
  const out = [];
  const plain = value => {
    if (!value) return;
    const markdown = /(\*\*[^*\n]+?\*\*|__[^_\n]+?__|(?<!\*)\*[^*\n]+?\*(?!\*)|`[^`\n]+`)/g;
    let last = 0, match;
    while ((match = markdown.exec(value))) {
      if (match.index > last) out.push(new TextRun({
        text: value.slice(last, match.index), bold: !!opts.bold, italics: !!opts.italic,
        underline: opts.underline ? {} : undefined, color: opts.color, size: opts.size || 26,
        font: opts.font || 'Times New Roman'
      }));
      const token = match[0];
      if (token.startsWith('**') || token.startsWith('__')) {
        out.push(...inlineChildren(token.slice(2, -2), { ...opts, bold: true }));
      } else if (token.startsWith('`')) {
        out.push(new TextRun({ text: token.slice(1, -1), font: 'Consolas', size: opts.size || 24 }));
      } else {
        out.push(...inlineChildren(token.slice(1, -1), { ...opts, italic: true }));
      }
      last = markdown.lastIndex;
    }
    if (last < value.length) out.push(new TextRun({
      text: value.slice(last), bold: !!opts.bold, italics: !!opts.italic,
      underline: opts.underline ? {} : undefined, color: opts.color, size: opts.size || 26,
      font: opts.font || 'Times New Roman'
    }));
  };

  let textStart = 0, i = 0;
  while (i < source.length) {
    const span = findMathSpan(source, i);
    if (!span) { i++; continue; }
    plain(source.slice(textStart, i));
    out.push(toWordMath(span.latex));
    i = span.end;
    textStart = i;
  }
  plain(source.slice(textStart));
  return out.length ? out : [new TextRun(' ')];
}

async function packDocxWithMath(doc) {
  const packed = await Packer.toBuffer(doc);
  if (!pendingMathMarkup.size) return packed;
  const zip = await JSZip.loadAsync(packed);
  const documentFile = zip.file('word/document.xml');
  if (!documentFile) throw new Error('Không tìm thấy word/document.xml để nhúng công thức Word Equation.');
  const sourceXml = await documentFile.async('string');
  const updated = replaceMathTokensInXml(sourceXml, [...pendingMathMarkup.entries()]);
  zip.file('word/document.xml', updated.xml);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}
function decodeHtmlText(s){return String(s||'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)));}
function htmlInlineChildren(html){
 const src=String(html||'');const out=[];let style={bold:false,italic:false,underline:false};
 const appendText=value=>{const t=decodeHtmlText(value.replace(/\s+/g,' '));if(t)out.push(...inlineChildren(t,style));};
 const tokenRx=/(<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>|<\/?(?:strong|b|em|i|u)\b[^>]*>|<br\s*\/?\s*>)/gi;
 let last=0,m;
 while((m=tokenRx.exec(src))){appendText(src.slice(last,m.index));const token=m[0].toLowerCase();
  if(token.startsWith('<img')){const uri=m[2];const svg=uri.match(/^data:image\/svg\+xml;base64,([\s\S]+)$/i);const hit=uri.match(/^data:image\/(png|jpe?g|gif|webp);base64,([\s\S]+)$/i);if(svg){try{const data=Buffer.from(svg[1],'base64');const text=data.toString('utf8');const vb=text.match(/viewBox=\"([0-9.\s-]+)\"/i);let width=420,height=260;if(vb){const parts=vb[1].trim().split(/[ ,]+/).map(Number);if(parts.length===4&&parts[2]>0&&parts[3]>0){const scale=Math.min(1,420/parts[2],280/parts[3]);width=Math.max(1,Math.round(parts[2]*scale));height=Math.max(1,Math.round(parts[3]*scale));}}out.push(new ImageRun({data,transformation:{width,height},type:'svg'}));}catch(err){out.push(new TextRun('[Hình SVG không thể nhúng: '+String(err.message||err)+']'));}}else if(hit){try{const decoded=nativeImage.createFromBuffer(Buffer.from(hit[2],'base64'));if(decoded.isEmpty())throw new Error('Ảnh không giải mã được');const size=decoded.getSize();const scale=Math.min(1,420/Math.max(1,size.width),280/Math.max(1,size.height));const width=Math.max(1,Math.round(size.width*scale)),height=Math.max(1,Math.round(size.height*scale));out.push(new ImageRun({data:decoded.toPNG(),transformation:{width,height},type:'png'}));}catch(err){out.push(new TextRun('[Ảnh không thể nhúng: '+String(err.message||err)+']'));}}else out.push(new TextRun('[Ảnh ngoài không được nhúng khi xuất]'));}
  else if(token.startsWith('<br'))out.push(new TextRun({break:1}));
  else {const close=token.startsWith('</'),tag=(token.match(/\/?(strong|b|em|i|u)/)||[])[1];if(tag){const key=tag==='strong'||tag==='b'?'bold':tag==='em'||tag==='i'?'italic':'underline';style={...style,[key]:!close};}}
  last=tokenRx.lastIndex;
 }
 appendText(src.slice(last).replace(/<[^>]*>/g,''));return out.length?out:[new TextRun(' ')];
}
function htmlQuestionParagraphs(html){
 const src=String(html||'');const blocks=[];
 const rx=/<table\b[^>]*>[\s\S]*?<\/table\s*>|<(p|li|div)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
 let cursor=0,m;
 const addParagraph=value=>{const clean=String(value||'').trim();if(!clean)return;blocks.push(new Paragraph({alignment:AlignmentType.LEFT,spacing:{after:60,line:276},children:htmlInlineChildren(clean)}));};
 while((m=rx.exec(src))){if(m.index>cursor)addParagraph(src.slice(cursor,m.index));const token=m[0];
  if(/^<table\b/i.test(token)){
   const rows=[...token.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr\s*>/gi)].map(row=>[...row[1].matchAll(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)\s*>/gi)].map(cell=>cell[1]));
   if(rows.length){const maxCols=Math.max(...rows.map(r=>r.length));const tableRows=rows.map(row=>new TableRow({cantSplit:true,children:Array.from({length:maxCols},(_,i)=>new TableCell({children:[new Paragraph({spacing:{after:20,line:250},children:htmlInlineChildren(row[i]||'')})],verticalAlign:'center',margins:{top:45,bottom:45,left:45,right:45}}))}));blocks.push(new Table({rows:tableRows,width:{size:100,type:WidthType.PERCENTAGE},borders:{top:{style:BorderStyle.SINGLE,size:4,color:'777777'},bottom:{style:BorderStyle.SINGLE,size:4,color:'777777'},left:{style:BorderStyle.SINGLE,size:4,color:'777777'},right:{style:BorderStyle.SINGLE,size:4,color:'777777'},insideHorizontal:{style:BorderStyle.SINGLE,size:2,color:'AAAAAA'},insideVertical:{style:BorderStyle.SINGLE,size:2,color:'AAAAAA'}}}));}
  }else{const content=token.replace(/^<(?:p|li|div)\b[^>]*>/i,'').replace(/<\/(?:p|li|div)\s*>$/i,'');addParagraph(content);}
  cursor=rx.lastIndex;
 }
 if(cursor<src.length)addParagraph(src.slice(cursor).replace(/<[^>]*>/g,''));
 if(!blocks.length)addParagraph(src.replace(/<[^>]*>/g,''));
 return blocks;
}

function p(text, opts = {}) {
  const chunks = String(text ?? '').replace(/\r/g, '').split('\n');
  const children = [];
  let emitted = false;
  chunks.forEach((raw, index) => {
    let chunk = raw.trim();
    const style = { ...opts };
    const heading = chunk.match(/^#{1,6}\s+(.*)$/);
    if (heading) { chunk = heading[1]; style.bold = true; style.size = style.size || 27; }
    if (/^(?:---+|\*\*\*+|___+)\s*$/.test(chunk)) return;
    const bullet = chunk.match(/^(?:[-+]|\*(?!\*))\s+(.*)$/);
    if (bullet) chunk = '• ' + bullet[1];
    const quote = chunk.match(/^>\s?(.*)$/);
    if (quote) { chunk = quote[1]; style.italic = true; }
    if (index && emitted) children.push(new TextRun({ break: 1 }));
    if (chunk) { children.push(...inlineChildren(chunk, style)); emitted = true; }
  });
  return new Paragraph({
    alignment: opts.align || AlignmentType.LEFT,
    spacing: { after: opts.after ?? 80, line: opts.line ?? 276 },
    children: children.length ? children : [new TextRun(' ')]
  });
}
function cell(text,bold=false,size=26,opts={}){const lines=String(text??'').split('\n');const children=lines.map(line=>new Paragraph({alignment:opts.align||AlignmentType.CENTER,spacing:{before:0,after:0,line:276},children:inlineChildren(line,{bold:opts.bold??bold,size,font:'Times New Roman'})}));return new TableCell({children:children.length?children:[new Paragraph('')],verticalAlign:'center',margins:{top:70,bottom:70,left:55,right:55},...(opts.columnSpan>1?{columnSpan:opts.columnSpan}:{}),...(opts.verticalMerge?{verticalMerge:opts.verticalMerge}:{})});}
function makeTable(headers,rows,widths,rawRows,opts={}){const hasHeader=Array.isArray(headers)&&headers.length>0;const all=rawRows||(hasHeader?[headers,...rows]:rows);const fontSize=opts.fontSize||26;return new Table({width:{size:100,type:WidthType.PERCENTAGE},...(widths?{columnWidths:widths}:{}),rows:all.map((r,i)=>new TableRow({cantSplit:true,children:r.map((v,j)=>cell(v,(!!rawRows&&i<4)||(hasHeader&&i===0),fontSize,{align:opts.columnAligns?.[j]||'center'})),tableHeader:(!!rawRows&&i<4)||(hasHeader&&i===0)})),borders:{top:{style:BorderStyle.SINGLE,size:4,color:'777777'},bottom:{style:BorderStyle.SINGLE,size:4,color:'777777'},left:{style:BorderStyle.SINGLE,size:4,color:'777777'},right:{style:BorderStyle.SINGLE,size:4,color:'777777'},insideHorizontal:{style:BorderStyle.SINGLE,size:2,color:'AAAAAA'},insideVertical:{style:BorderStyle.SINGLE,size:2,color:'AAAAAA'}}});}
function makeStructuredTable(spec){
 const cols=Number(spec.columnCount||0),out=[],rows=spec.rows||[];const border={style:BorderStyle.SINGLE,size:4,color:'777777'};
 if(!Number.isInteger(cols)||cols<1)throw new Error('Bảng Word có số cột logic không hợp lệ.');
 const pending=Array.from({length:rows.length},()=>Array(cols).fill(null));
 for(let ri=0;ri<rows.length;ri++){
  const source=rows[ri]||[],cells=[];let c=0;
  if(source.length>cols)throw new Error(`Dòng ${ri+1} có ${source.length} ô, vượt số cột logic ${cols}.`);
  while(c<cols){
   const d=source[c];
   if(pending[ri][c]&&d!==null&&d!==undefined)throw new Error(`Dòng ${ri+1}, cột ${c+1} có dữ liệu chồng lên ô gộp dọc.`);
   if(d===null||d===undefined){
    if(pending[ri][c]){
     const meta=pending[ri][c];cells.push(cell('',false,spec.fontSize||26,{align:'center',columnSpan:meta.span,verticalMerge:VerticalMergeType.CONTINUE}));c+=meta.span;continue;
    }
    // Keep a physical blank Word cell for an unmerged grid slot. Omitting it shifts the rest of the row.
    cells.push(cell('',false,spec.fontSize||26,{align:'center'}));c++;continue;
   }
   const obj=(typeof d==='object'&&d!==null)?d:{text:d??''};
   const span=Math.max(1,Math.min(cols-c,Number(obj.colSpan||1)));
   const rowSpan=Math.max(1,Math.min(rows.length-ri,Number(obj.rowSpan||1)));
   cells.push(cell(obj.text||'',obj.bold??(ri<4),spec.fontSize||26,{align:obj.align||'center',columnSpan:span,verticalMerge:rowSpan>1?VerticalMergeType.RESTART:undefined}));
   if(rowSpan>1){for(let rr=ri+1;rr<ri+rowSpan;rr++){if(pending[rr][c])throw new Error(`Bảng Word có ô gộp dọc bị chồng tại hàng ${rr+1}, cột ${c+1}.`);pending[rr][c]={span};}}
   c+=span;
  }
  if(c!==cols)throw new Error(`Dòng ${ri+1} của bảng Word chỉ phủ ${c}/${cols} cột logic.`);
  out.push(new TableRow({children:cells,tableHeader:ri<(spec.repeatHeaderRows||0),cantSplit:true}));
 }
 const widths=Array.isArray(spec.columnWidths)&&spec.columnWidths.length===cols?spec.columnWidths:null;const tableWidth=widths?widths.reduce((a,v)=>a+Number(v||0),0):15838;return new Table({width:{size:tableWidth,type:WidthType.DXA},layout:'fixed',...(widths?{columnWidths:widths}:{}),rows:out,borders:{top:border,bottom:border,left:border,right:border,insideHorizontal:border,insideVertical:border}});
}
function examScore(value){const n=Number(value||0);if(!Number.isFinite(n))return '0,0';if(Math.abs(n-0.1)<1e-9)return '0,1';return n.toLocaleString('vi-VN',{minimumFractionDigits:Number.isInteger(n)?1:2,maximumFractionDigits:3});}
function examOptionLength(value){return String(value||'').replace(/\$\{[^}]+\}|\\\([^)]*\\\)/g,'MATH').length;}
function appendExamOptions(children,options){
 const opts=(options||[]).map((op,j)=>op?`${'ABCD'[j]}. ${op}`:'').filter(Boolean);if(!opts.length)return;
 const total=opts.reduce((a,x)=>a+examOptionLength(x),0)+(opts.length-1)*5;
 if(total<=96){children.push(p(opts.join('     '),{after:35}));return;}
 if(total<=144){for(let j=0;j<opts.length;j+=2)children.push(p(opts.slice(j,j+2).join('          '),{after:25}));return;}
 opts.forEach(op=>children.push(p(op,{after:20})));
}
function tfModeForItems(items,cfg={}){
 const notes=(items||[]).map(q=>String(q.note||q.markingGuide||''));
 if(notes.some(x=>/lũy\s*kế|luy\s*ke/i.test(x)))return 'cumulative';
 if(notes.some(x=>/điểm\s*theo\s*câu|diem\s*theo\s*cau/i.test(x)))return 'perQuestion';
 return cfg.scoringMode||(cfg.scoringMethod==='method2'?'cumulative':'perQuestion');
}
function makeEssayRubricTable(items){
 const rows=[];
 const cleanLines=value=>String(value||'').replace(/^\s*(?:Hướng dẫn chấm|Ghi chú)\s*:\s*/i,'').split(/\r?\n/).map(x=>x.trim().replace(/^(?:[-•*]|\d+[.)])\s*/,'')).filter(Boolean);
 const splitRubricLine=line=>{
  const raw=String(line||'').trim();
  const match=raw.match(/(?:^|[\s(])(\d+[,.]\d{1,3})\s*(?:điểm)?\s*\)?[.]?\s*$/i);
  if(!match)return {text:raw,score:null};
  const text=raw.slice(0,match.index).replace(/[\s:–-]+$/,'').replace(/[.]$/,'').trim();
  return {text:text||raw,score:Number(match[1].replace(',','.'))};
 };
 (items||[]).forEach((q,i)=>{
  let steps=Array.isArray(q.markingSteps)?q.markingSteps:[];
  if(!steps.length){
   const solutionLines=cleanLines(q.solution||q.explanation||'');
   const rawGuides=cleanLines(q.markingGuide||q.note||'');
   const guides=rawGuides.map(splitRubricLine);
   const hasStepScores=guides.some(x=>x.score!==null);
   if(hasStepScores){
    const count=Math.max(solutionLines.length,guides.length);
    steps=Array.from({length:count},(_,j)=>({
     label:q.answerLabel||`Câu ${q.questionNumber??i+1}`,
     solution:solutionLines[j]||'',
     markingGuide:guides[j]?.text||'',
     score:guides[j]?.score??0
    }));
   }else{
    steps=[{label:q.answerLabel||`Câu ${q.questionNumber??i+1}`,solution:solutionLines.join('\n')||'—',markingGuide:rawGuides.join('\n')||'Chưa có hướng dẫn chấm chi tiết trong dữ liệu câu hỏi.',score:Number(q.score||0)}];
   }
  }
  steps.forEach((st,j)=>rows.push([
   st.label||q.answerLabel||(steps.length>1?`Câu ${q.questionNumber??i+1}${String.fromCharCode(97+j)}`:`Câu ${q.questionNumber??i+1}`),
   st.solution||st.explanation||'',
   st.markingGuide||st.note||q.markingGuide||q.note||'',
   examScore(st.score??0)
  ]));
 });
 return makeTable(['Câu','Lược giải','Hướng dẫn chấm','Điểm'],rows,undefined,null,{columnAligns:[AlignmentType.LEFT,AlignmentType.LEFT,AlignmentType.LEFT,AlignmentType.CENTER],fontSize:26});
}
function appendExamChildren(children,payload){
 if(!payload.answerOnly){
 const left=[p(payload.org||'UBND PHƯỜNG TỊNH BIÊN',{align:AlignmentType.CENTER}),p(payload.school||'TRƯỜNG THCS TỊNH BIÊN',{bold:true,align:AlignmentType.CENTER}),p('________________',{align:AlignmentType.CENTER,after:15}),p('Mã đề: '+(payload.code||'T9001'),{bold:true,align:AlignmentType.CENTER})];
 const right=[p(payload.examTitle||'KIỂM TRA ĐỊNH KÌ',{bold:true,align:AlignmentType.CENTER}),p(payload.year||'NĂM HỌC: 2026 - 2027',{bold:true,align:AlignmentType.CENTER}),p('MÔN: '+(payload.subject||'TOÁN'),{bold:true,align:AlignmentType.CENTER}),p('Thời gian làm bài: '+(payload.time||90)+' phút',{align:AlignmentType.CENTER}),p('(Không kể thời gian phát đề)',{italic:true,align:AlignmentType.CENTER})];
 children.push(new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[new TableRow({cantSplit:true,children:[new TableCell({width:{size:48,type:WidthType.PERCENTAGE},children:left}),new TableCell({width:{size:52,type:WidthType.PERCENTAGE},children:right})]})],borders:{top:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},bottom:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},left:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},right:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},insideHorizontal:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},insideVertical:{style:BorderStyle.NONE,size:0,color:'FFFFFF'}}}));
 children.push(p('SBD: ..................     PHÒNG: ............',{bold:true,after:180}));
 if(payload.questionItems?.length){
  const order=[/nhiều lựa chọn|nhiều phương án/i,/đúng\s*[-–/]?\s*sai/i,/trả lời ngắn/i,/ghép cột/i,/sắp xếp/i,/tự luận/i];const groups=new Map();payload.questionItems.forEach(q=>{const type=q._type||q.type||'Câu hỏi';if(!groups.has(type))groups.set(type,[]);groups.get(type).push(q);});
  const ordered=[...groups.entries()].sort((a,b)=>{const ia=order.findIndex(x=>x.test(a[0])),ib=order.findIndex(x=>x.test(b[0]));return (ia<0?99:ia)-(ib<0?99:ib);});
  ordered.forEach(([type,items],partIndex)=>{
   const orderIndex=order.findIndex(x=>x.test(type));const roman=['I','II','III','IV','V','VI'][orderIndex<0?partIndex:orderIndex]||String(partIndex+1);const sum=items.reduce((a,q)=>a+Number(q.score||0),0);const name=type.toLowerCase();
   const heading=/nhiều lựa chọn|nhiều phương án/i.test(name)?'TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN':/đúng\s*[-–/]?\s*sai/i.test(name)?'TRẮC NGHIỆM ĐÚNG SAI':/trả lời ngắn/i.test(name)?'TRẮC NGHIỆM TRẢ LỜI NGẮN':/tự luận/i.test(name)?'TỰ LUẬN':type.toUpperCase();
   let instructions='Thí sinh đọc kỹ đề và thực hiện yêu cầu.';
   if(/nhiều lựa chọn|nhiều phương án/i.test(name))instructions=`Thí sinh trả lời từ câu 1 đến câu ${items.length}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.`;
   else if(/đúng\s*[-–/]?\s*sai/i.test(name))instructions=`Thí sinh trả lời từ câu 1 đến câu ${items.length}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.`;
   else if(/trả lời ngắn/i.test(name))instructions=`Thí sinh trả lời từ câu 1 đến câu ${items.length}. Thí sinh chỉ ghi đáp số vào phần trả lời của mỗi câu.`;
   else if(/tự luận/i.test(name))instructions='Thí sinh trình bày đầy đủ các bước giải vào phần bài làm tự luận.';
   children.push(p(`PHẦN ${roman}. ${heading}. (${sum.toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:3})} điểm): ${instructions}`,{bold:true,after:55}));
   items.forEach((q,i)=>{
    const no=q.questionNumber??q.number??(i+1);const score=examScore(q.score);
    children.push(p(`Câu ${no}. (${score} điểm)${q.questionHtml&&!q.text?'':' '+(q.text||'')}`,{bold:true,after:25}));
    if(q.options?.some(Boolean))appendExamOptions(children,q.options);
    else if(q.questionHtml)children.push(...htmlQuestionParagraphs(q.questionHtml));
   });
  });
 } else (payload.sections||[]).forEach(sec=>{children.push(p(sec.heading,{bold:true,after:40}));(sec.items||[]).forEach(x=>children.push(p(x,{after:70})));});
 if(payload.endMark!==false)children.push(p('--- HẾT ---',{bold:true,align:AlignmentType.CENTER,after:160}));
 }
 if(payload.answerItems?.length||payload.answerContent){
  if(!payload.answerOnly)children.push(new Paragraph({children:[new PageBreak()]}));children.push(p('BẢNG ĐÁP ÁN, LƯỢC GIẢI CHI TIẾT',{bold:true,align:AlignmentType.CENTER,size:28,after:160}));
  if(payload.answerItems?.length){
   const order=[/nhiều lựa chọn|nhiều phương án/i,/đúng\s*[-–/]?\s*sai/i,/trả lời ngắn/i,/ghép cột/i,/sắp xếp/i,/tự luận/i];const groups=new Map();payload.answerItems.forEach(q=>{const type=q._type||q.type||'Câu hỏi';if(!groups.has(type))groups.set(type,[]);groups.get(type).push(q);});
   const ordered=[...groups.entries()].sort((a,b)=>{const ia=order.findIndex(x=>x.test(a[0])),ib=order.findIndex(x=>x.test(b[0]));return (ia<0?99:ia)-(ib<0?99:ib);});
   ordered.forEach(([type,items],partIndex)=>{
    const orderIndex=order.findIndex(x=>x.test(type));const roman=['I','II','III','IV','V','VI'][orderIndex<0?partIndex:orderIndex]||String(partIndex+1);children.push(p(`PHẦN ${roman}. ${(/nhiều lựa chọn|nhiều phương án/i.test(type)?'TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN':/đúng\s*[-–/]?\s*sai/i.test(type)?'TRẮC NGHIỆM ĐÚNG SAI':/trả lời ngắn/i.test(type)?'TRẮC NGHIỆM TRẢ LỜI NGẮN':/tự luận/i.test(type)?'TỰ LUẬN':type.toUpperCase())}`,{bold:true,after:50}));
    if(/nhiều lựa chọn|nhiều phương án/i.test(type)||/trả lời ngắn/i.test(type)){
      const cfg=(payload.typeScoring||{})[type]||{};const points=items.map(q=>Number(q.score??cfg.points??0));
      children.push(makeTable([],[[ 'Câu',...items.map((q,i)=>String(q.questionNumber??q.number??(i+1))) ],['Đáp án',...items.map(q=>q.answer||'—')],['Điểm',...points.map(examScore)]]));
      if(points.length&&points.every(x=>Math.abs(x-points[0])<0.000001))children.push(p(`Mỗi đáp án đúng ${examScore(points[0])} điểm.`,{after:80}));
    }else if(/đúng\s*[-–/]?\s*sai/i.test(type)){
      const rows=[['Câu',...items.map((q,i)=>String(q.questionNumber??q.number??(i+1)))]];
      ['a','b','c','d'].forEach(letter=>rows.push([letter,...items.map(q=>{const a=String(q.answer||'');const match=a.match(new RegExp(letter+'\\s*[).:]\\s*(Đúng|Sai|True|False)', 'i'));return match?match[1]:(a||'—');})]));
      rows.push(['Điểm',...items.map(q=>examScore(q.score||0))]);children.push(makeTable([],rows));
      const cfg=(payload.typeScoring||{})[type]||{};const mode=tfModeForItems(items,cfg);const fmt=examScore;
      if(mode==='cumulative'){const rubric=cfg.rubric||{1:0.1,2:0.25,3:0.5,4:1};children.push(p('Cho điểm theo lũy kế:',{bold:true,after:20}));[[1,'Đúng 1 bất kì ý'],[2,'Đúng 2 bất kì ý'],[3,'Đúng 3 bất kì ý'],[4,'Đúng cả 4 ý']].forEach(([n,label])=>children.push(p(`- ${label} ${fmt(rubric[n])} điểm.`,{after:10})));}
      else {const detail=items.map((q,i)=>`Câu ${q.questionNumber??q.number??i+1}: ${fmt(q.score??cfg.points??0)} điểm`).join('; ');children.push(p(`Điểm theo câu (theo cấu hình ma trận): ${detail}.`,{after:80}));}
    }else if(/tự luận/i.test(type))children.push(makeEssayRubricTable(items));
    else children.push(makeTable(['Câu','Đáp án','Lời giải','Điểm'],items.map((q,i)=>[`Câu ${q.questionNumber??i+1}`,q.answer||'',q.solution||'',examScore(q.score)])));
   });
  }
  if(!payload.answerItems?.length&&payload.answerContent){(payload.answerContent.paragraphs||[]).forEach(x=>children.push(p(x.text??x,{bold:!!x.bold,align:x.align||AlignmentType.LEFT,after:80})));(payload.answerContent.tables||[]).forEach(t=>{if(t.title)children.push(p(t.title,{bold:true,after:60}));children.push(makeTable(t.headers||[],t.rows||[]));});}
 }
}

async function buildDocx(payload){
 pendingMathMarkup=new Map();mathMarkupCounter=0;
 const children=[];const title=payload.title||'Tài liệu Phần mềm tạo ma trận Pro';
 if(payload.kind==='exam') appendExamChildren(children,payload);
 else if(payload.kind==='answer-only') appendExamChildren(children,{...payload,answerOnly:true});
 else if(payload.kind==='multi-answer'){const variants=payload.variants||[];if(!variants.length)throw new Error('Không có đáp án để xuất.');variants.forEach((v,i)=>{if(i)children.push(new Paragraph({children:[new PageBreak()]}));children.push(p(`MÃ ĐỀ ${v.code||''}`,{bold:true,align:AlignmentType.CENTER,size:28,after:120}));appendExamChildren(children,{...payload,...v,answerOnly:true});});}
 else if(payload.kind==='multi-exam'){
  const variants=payload.variants||[];if(!variants.length)throw new Error('Không có mã đề để xuất.');
  variants.forEach((variant,i)=>{if(i)children.push(new Paragraph({children:[new PageBreak()]}));appendExamChildren(children,variant);});
 } else {
  children.push(p(title,{bold:true,align:AlignmentType.CENTER,size:30,after:180}));
  (payload.paragraphs||[]).forEach(x=>children.push(p(x.text??x,{bold:!!x.bold,italic:!!x.italic,align:x.align||AlignmentType.LEFT,after:x.after??100})));
  if(payload.structuredTable){children.push(makeStructuredTable(payload.structuredTable));children.push(p('',{after:100}));}
  (payload.tables||[]).forEach(t=>{if(t.pageBreakBefore)children.push(new Paragraph({children:[new PageBreak()]}));if(t.title)children.push(p(t.title,{bold:true,after:80}));children.push(makeTable(t.headers||[],t.rows||[],null,t.rawRows||null));children.push(p('',{after:120}));});
 }
 const doc=new Document({creator:'Trần Quang Diễn – Trường THCS Tịnh Biên',title,description:'Tài liệu được tạo bởi Phần mềm tạo ma trận Pro',styles:{default:{document:{run:{font:'Times New Roman',size:26}}}},sections:[{properties:{page:{size:payload.landscape?{width:16838,height:11906}:{width:11906,height:16838},margin:{top:payload.landscape?500:850,right:payload.landscape?500:850,bottom:payload.landscape?500:850,left:payload.landscape?500:1020}}},children}]});
 return packDocxWithMath(doc);
}
async function writeDocxFileSafely(requestedPath,buffer,{allowOverwriteFallback=true}={}){
 const ext=path.extname(requestedPath)||'.docx';const normalized=path.extname(requestedPath)?requestedPath:requestedPath+ext;
 fs.mkdirSync(path.dirname(normalized),{recursive:true});
 const base=normalized.slice(0,-ext.length);let target=normalized,lastError=null,written=false;
 for(let index=1;index<=50;index++){
  target=index===1?normalized:`${base} (${index})${ext}`;
  if(fs.existsSync(target))continue;
  const temp=`${target}.tmp-${process.pid}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  try{fs.writeFileSync(temp,buffer,{flag:'wx'});fs.renameSync(temp,target);written=true;lastError=null;break;}
  catch(error){lastError=error;try{fs.rmSync(temp,{force:true});}catch{}if(!['EEXIST','EPERM','EACCES','ENOTEMPTY'].includes(error.code))throw new Error(`Không ghi được DOCX tại ${target}: ${error.message}`);}
 }
 if(!written){
  if(!allowOverwriteFallback)throw new Error(`Không thể tạo tên DOCX mới: ${lastError?.message||'đã hết số tên dự phòng'}`);
  target=normalized;const temp=`${target}.overwrite-${process.pid}-${Date.now()}`;
  try{fs.writeFileSync(temp,buffer);try{fs.rmSync(target,{force:true});}catch{}fs.renameSync(temp,target);}
  catch(error){try{fs.rmSync(temp,{force:true});}catch{}try{fs.writeFileSync(target,buffer);}catch(second){throw new Error(`Không thể lưu DOCX kể cả khi ghi đè tệp cũ. Lỗi: ${second.message}`);}}
 }
 const stat=fs.statSync(target);if(!stat.isFile()||stat.size<1000)throw new Error(`Tệp DOCX chưa được xác nhận sau khi ghi: ${target}`);
 let openError='';try{openError=await shell.openPath(target);if(openError)shell.showItemInFolder(target);}catch(error){openError=error.message||String(error);try{shell.showItemInFolder(target);}catch{}}
 return {filePath:target,openError:openError||'',fileExists:fs.existsSync(target),sizeBytes:stat.size};
}
ipcMain.handle('docx:export',async(_,payload)=>{
 const safe=String(payload.title||'Cong_Cu_Toan_Pro_THCS').replace(/[\\/:*?"<>|]/g,'_').trim()||'Tai_lieu';
 let requestedPath='';const requestedFolder=String(payload.outputFolder||'').trim();
 if(requestedFolder){fs.mkdirSync(requestedFolder,{recursive:true});if(fs.statSync(requestedFolder).isDirectory())requestedPath=path.join(requestedFolder,safe+'.docx');}
 if(!requestedPath){const picked=await dialog.showSaveDialog(win,{title:'Xuất tài liệu Word',defaultPath:safe+'.docx',filters:[{name:'Word DOCX',extensions:['docx']}]});if(picked.canceled||!picked.filePath)return {canceled:true};requestedPath=/\.docx$/i.test(picked.filePath)?picked.filePath:picked.filePath+'.docx';}
 const buffer=await buildDocx(payload);return {canceled:false,...await writeDocxFileSafely(requestedPath,buffer,{allowOverwriteFallback:true})};
});
const TEMPLATE_FILE_NAMES={curriculum:'MAU_IMPORT_CHUONG_TRINH.docx',yccd:'MAU_IMPORT_YCCD.docx',matrix:'MAU_IMPORT_MA_TRAN_CV7991.docx',bank:'MAU_IMPORT_NGAN_HANG_CAU_HOI_MAU_1.docx',bankTopicUnit:'MAU_IMPORT_NGAN_HANG_CAU_HOI_MAU_2.docx',examHeader:'MAU_TIEU_DE_DE_THI.docx',matrixOutput:'MAU_XUAT_MA_TRAN_CV7991.docx',specOutput:'MAU_XUAT_DAC_TA_CV7991.docx'};
async function getTemplateBuffer(kind){

 const sourceTemplates={curriculum:'MAU_IMPORT_CHUONG_TRINH.docx',yccd:'MAU_IMPORT_YCCD.docx',matrix:'MAU_IMPORT_MA_TRAN_CV7991.docx',bank:'MAU_IMPORT_NGAN_HANG_CAU_HOI_MAU_1.docx',bankTopicUnit:'MAU_IMPORT_NGAN_HANG_CAU_HOI_MAU_2.docx',examHeader:'DE_MAU_KIEM_TRA.docx',matrixOutput:'MAU_XUAT_MA_TRAN.docx',specOutput:'MAU_XUAT_DAC_TA.docx'};
 if(sourceTemplates[kind]){const f=path.join(app.getAppPath(),'assets',sourceTemplates[kind]);if(fs.existsSync(f))return fs.readFileSync(f);}
 const defs={curriculum:{title:'MẪU IMPORT MỤC LỤC CHƯƠNG TRÌNH',headers:['STT','Chương','Bài','Ghi chú'],rows:[['1','Chương I. ...','Bài 1. ...',''],['2','Chương I. ...','Bài 2. ...','']]},yccd:{title:'MẪU IMPORT YÊU CẦU CẦN ĐẠT',headers:['Khối','Mạch kiến thức','Chủ đề','Nội dung và đơn vị kiến thức','Yêu cầu cần đạt (mỗi gạch đầu dòng một dòng)','Ghi chú'],rows:[['6','Mạch kiến thức 1: Số và đại số','Chủ đề 1: Số tự nhiên','Đơn vị kiến thức 1: Số tự nhiên và tập hợp số tự nhiên','Nhận biết được...','']]},matrix:{title:'MẪU IMPORT MA TRẬN THEO CV 7991',headers:['TT','Chương/Chủ đề','Nội dung/đơn vị kiến thức','NLC – Biết','NLC – Hiểu','NLC – Vận dụng','Đúng-Sai – Biết','Đúng-Sai – Hiểu','Đúng-Sai – Vận dụng','Trả lời ngắn – Biết','Trả lời ngắn – Hiểu','Trả lời ngắn – Vận dụng','Tự luận – Biết','Tự luận – Hiểu','Tự luận – Vận dụng','Tổng Biết','Tổng Hiểu','Tổng Vận dụng','Tổng số câu','Tổng điểm','Tỉ lệ % điểm'],rows:[['1','Chương I. ...','Đơn vị kiến thức 1','2 / 0,5','','','','','','','','','','','','2 câu / 0,5','','','2','0,5','5%']]},bank:{title:'MẪU IMPORT NGÂN HÀNG CÂU HỎI',headers:['STT','Mã câu','Khối','Chương','Bài học','Dạng câu','Mức độ','Nội dung câu hỏi','Đáp án TN','Lời giải TL','Điểm','Ghi chú'],rows:[['1','','6','I','1','TN4','B','Nhập nội dung câu hỏi\nA. Phương án A\nB. Phương án B\nC. Phương án C\nD. Phương án D','A','','0,25',''],['2','','6','I','1','ĐS','B','Khẳng định nào đúng?\na) Ý a\nb) Ý b\nc) Ý c\nd) Ý d','ĐSĐS','','1,0','Cho điểm theo lũy kế'],['3','','6','I','1','TLN','H','Nhập nội dung câu hỏi cần trả lời','12,5','','0,5',''],['4','','6','I','1','TL','VC','Nhập nội dung tự luận\na)\nb)','','Trình bày lời giải chi tiết.','1,0','Hướng dẫn chấm']]},bankTopicUnit:{title:'MẪU IMPORT NGÂN HÀNG CÂU HỎI THEO CHỦ ĐỀ - ĐƠN VỊ KIẾN THỨC',headers:['STT','Mã câu','Khối','Chủ đề','Đơn vị kiến thức','Dạng câu','Mức độ','Nội dung câu hỏi','Đáp án TN','Lời giải TL','Điểm','Ghi chú'],rows:[['1','','6','I','1','TN4','B','Nhập nội dung câu hỏi\nA. Phương án A\nB. Phương án B\nC. Phương án C\nD. Phương án D','A','','0,25','']]},examHeader:{title:'MẪU TIÊU ĐỀ ĐỀ KIỂM TRA',headers:['Cơ quan chủ quản','Đơn vị','Kỳ thi','Môn thi','Năm học','Thời gian','Mã đề'],rows:[['UBND PHƯỜNG TỊNH BIÊN','TRƯỜNG THCS TỊNH BIÊN','KIỂM TRA CUỐI KÌ','TOÁN','2026-2027','90 phút','T9001']]}};
 const d=defs[kind];if(!d)throw new Error('Không có mẫu cho loại import này.');return await buildDocx({title:d.title,paragraphs:[{text:'Môn học: ghi rõ môn học đang sử dụng.',bold:true},{text:'Hướng dẫn: giữ nguyên tên cột; mỗi dòng là một bản ghi. Có thể thêm dòng tùy nhu cầu. Lưu dưới định dạng .docx trước khi import.',italic:true}],tables:[{headers:d.headers,rows:d.rows}]});
}
ipcMain.handle('docx:template',async(_,kind)=>getTemplateBuffer(kind));
ipcMain.handle('docx:template-save',async(_,kind)=>{
 const buffer=await getTemplateBuffer(kind);const suggested=TEMPLATE_FILE_NAMES[kind]||'MAU_IMPORT.docx';
 const picked=await dialog.showSaveDialog(win,{title:'Lưu mẫu Word',defaultPath:suggested,filters:[{name:'Word DOCX',extensions:['docx']}]});
 if(picked.canceled||!picked.filePath)return {canceled:true};
 const finalPath=/\.docx$/i.test(picked.filePath)?picked.filePath:picked.filePath+'.docx';
 return {canceled:false,...await writeDocxFileSafely(finalPath,buffer,{allowOverwriteFallback:true})};
});
ipcMain.handle('sync:status',()=>({configured:false,queued:0,available:false,note:'Đồng bộ cloud nhiều tài khoản chưa được bật ở phiên bản này; dữ liệu cục bộ vẫn hoạt động.'}));
