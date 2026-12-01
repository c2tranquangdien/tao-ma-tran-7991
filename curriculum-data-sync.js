(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MathExamCurriculumSync = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj || {}, key);
  const stringify = value => JSON.stringify(value);

  const USER_FIELDS = [
    'teacherApproved', 'approvedByTeacher', 'teacherReviewedAt', 'teacherNote', 'userNote',
    'customMapping', 'customCompetencyCodes', 'customLevel', 'userOverrides',
    'teacherEdited', 'teacherEditedAt', 'teacherEditedFields', 'customTitle', 'customDescription'
  ];
  const APPROVED_MAPPING_FIELDS = [
    'lessonLink', 'lessonLinks', 'chapterLink', 'mappingStatus', 'mappingType', 'mappingNote',
    'mappingCandidates', 'requirementLevels', 'requirementCompetencies', 'competencyCodes'
  ];

  function mergeSeedRows(currentRows, seedRows, version, options = {}) {
    const key = options.key || 'id';
    const current = Array.isArray(currentRows) ? currentRows : [];
    const incoming = Array.isArray(seedRows) ? seedRows : [];
    const currentById = new Map(current.map(row => [String(row?.[key] ?? ''), row]).filter(([id]) => id));
    const incomingIds = new Set();
    const rows = incoming.map(seedRow => {
      const id = String(seedRow?.[key] ?? '');
      if (!id) return { ...clone(seedRow), systemSeedManaged: true, systemSeedVersion: version };
      incomingIds.add(id);
      const old = currentById.get(id);
      if (!old) return { ...clone(seedRow), systemSeedManaged: true, systemSeedVersion: version };
      const merged = { ...clone(old), ...clone(seedRow), systemSeedManaged: true, systemSeedVersion: version };
      // A stable ID present in the current bundle is active again; never keep an old retirement tombstone.
      delete merged.systemSeedRetired;
      delete merged.retiredBySeedVersion;
      for (const field of USER_FIELDS) if (own(old, field)) merged[field] = clone(old[field]);
      if (old.teacherApproved === true || old.approvedByTeacher === true || old.mappingStatus === 'teacher-approved') {
        for (const field of APPROVED_MAPPING_FIELDS) if (own(old, field)) merged[field] = clone(old[field]);
        merged.teacherApproved = old.teacherApproved === true || old.approvedByTeacher === true || old.mappingStatus === 'teacher-approved';
        merged.mappingStatus = 'teacher-approved';
      }
      if (old.userOverrides && typeof old.userOverrides === 'object') {
        merged.userOverrides = { ...(seedRow.userOverrides || {}), ...clone(old.userOverrides) };
      }
      return merged;
    });

    // Never silently delete old system rows when a newer bundle no longer contains them.
    for (const old of current) {
      const id = String(old?.[key] ?? '');
      if (!id || incomingIds.has(id)) continue;
      rows.push(old.systemSeedManaged
        ? { ...clone(old), systemSeedRetired: true, retiredBySeedVersion: version }
        : clone(old));
    }
    return rows;
  }

  function indexSeed(seedData = {}) {
    const map = { lessons: new Map(), yccds: new Map(), catalog: new Map() };
    const add = (kind, rows) => (rows || []).forEach(row => { if (row?.id) map[kind].set(String(row.id), row); });
    add('lessons', seedData.lessons);
    add('yccds', seedData.yccds);
    Object.entries(seedData.catalog || {}).forEach(([key, row]) => map.catalog.set(key, row));
    return map;
  }

  function diffAgainstSeed(row, seedRow, excluded = []) {
    const changes = {};
    const skip = new Set(['id', 'systemSeedManaged', 'systemSeedVersion', 'systemSeedRetired', 'retiredBySeedVersion', ...excluded]);
    for (const [key, value] of Object.entries(row || {})) {
      if (skip.has(key)) continue;
      if (!own(seedRow, key) || stringify(value) !== stringify(seedRow[key])) changes[key] = clone(value);
    }
    for (const key of Object.keys(seedRow || {})) {
      if (skip.has(key) || own(row, key)) continue;
      changes[key] = null;
    }
    return changes;
  }

  function buildUserBackup(workspace, seedData = {}, appVersion = '') {
    const ws = workspace || {};
    const system = indexSeed(seedData);
    const userLessons = [], userYccds = [], curriculumOverrides = { lessons: [], yccds: [] };
    for (const row of ws.lessons || []) {
      const base = system.lessons.get(String(row.id));
      if (!base) userLessons.push(clone(row));
      else {
        const changes = diffAgainstSeed(row, base);
        if (Object.keys(changes).length) curriculumOverrides.lessons.push({ id: row.id, changes });
      }
    }
    for (const row of ws.yccds || []) {
      const base = system.yccds.get(String(row.id));
      if (!base) userYccds.push(clone(row));
      else {
        const changes = diffAgainstSeed(row, base);
        if (Object.keys(changes).length) curriculumOverrides.yccds.push({ id: row.id, changes });
      }
    }
    const catalogOverrides = {};
    for (const [key, row] of Object.entries(ws.subjectCatalog || {})) {
      const base = system.catalog.get(key);
      if (!base) catalogOverrides[key] = clone(row);
      else {
        const changes = diffAgainstSeed(row, base);
        if (Object.keys(changes).length) catalogOverrides[key] = changes;
      }
    }

    const competencyOverrides = {};
    const seedCompetencies = seedData.subjectCompetencies || {};
    const currentCompetencies = { ...(ws.subjectCompetencies || {}) };
    for (const subject of ws.subjects || []) if (Array.isArray(subject.competencies)) currentCompetencies[subject.id] = subject.competencies;
    for (const [subjectId, rows] of Object.entries(currentCompetencies)) {
      const baseRows = seedCompetencies[subjectId] || [];
      const baseByCode = new Map(baseRows.map(row => [row.code || row.shortCode, row]));
      const changes = [];
      for (const row of rows || []) {
        const code = row.code || row.shortCode;
        const base = baseByCode.get(code);
        if (!base) changes.push(clone(row));
        else {
          const diff = diffAgainstSeed(row, base, ['systemSeedVersion']);
          if (Object.keys(diff).length) changes.push({ code, changes: diff });
        }
      }
      if (changes.length) competencyOverrides[subjectId] = changes;
    }
    const subjectSettings = clone(ws.subjects || []).map(subject => {
      const copy = { ...subject };
      delete copy.competencies; // competency definitions are bundled and exported only as user overrides
      return copy;
    });

    const payload = {
      app: 'Phần mềm tạo ma trận Pro',
      backupType: 'math-exam-pro-user-data-only',
      backupSchemaVersion: 1,
      appVersion,
      exportedAt: new Date().toISOString(),
      note: 'Chỉ chứa dữ liệu và tùy chỉnh do người dùng tạo. Dữ liệu chương trình mặc định 8 môn được đóng gói trong bộ cài và sẽ tự nạp khi cài đặt/cập nhật.',
      userData: {
        subjects: subjectSettings,
        currentSubject: ws.currentSubject || 'math',
        userLessons,
        userYccds,
        curriculumOverrides,
        subjectCatalogOverrides: catalogOverrides,
        subjectCompetencyOverrides: competencyOverrides,
        cognitiveDescriptors: (() => { const out = {}; const base = seedData.cognitiveDescriptors || {}; for (const [key, value] of Object.entries(ws.cognitiveDescriptors || {})) if (!own(base, key) || stringify(value) !== stringify(base[key])) out[key] = clone(value); return out; })(),
        matrices: clone(ws.matrices || []),
        bank: clone(ws.bank || []),
        exams: clone(ws.exams || []),
        examPublishing: clone(ws.examPublishing || []),
        studentResults: clone(ws.studentResults || []),
        studentAttemptCounters: clone(ws.studentAttemptCounters || []),
        outlines: clone(ws.outlines || []),
        settings: clone(ws.settings || {}),
        examTemplates: clone(ws.examTemplates || []),
        shuffleCodes: clone(ws.shuffleCodes || []),
        lastShuffle: clone(ws.lastShuffle || []),
        lastShuffleBatchId: ws.lastShuffleBatchId || '',
        lastOpenedMatrixId: ws.lastOpenedMatrixId || null
      }
    };
    return payload;
  }

  function mergeById(current, incoming) {
    const map = new Map((current || []).map(row => [String(row?.id ?? ''), clone(row)]).filter(([id]) => id));
    for (const row of incoming || []) {
      const id = String(row?.id ?? '');
      if (!id) continue;
      map.set(id, { ...(map.get(id) || {}), ...clone(row) });
    }
    return [...map.values()];
  }

  function restoreUserBackup(currentWorkspace, backup) {
    const current = clone(currentWorkspace || {});
    const data = backup?.userData || backup || {};
    current.subjects = mergeById(current.subjects, data.subjects);
    current.currentSubject = data.currentSubject || current.currentSubject || 'math';
    current.lessons = mergeById(current.lessons, data.userLessons);
    current.yccds = mergeById(current.yccds, data.userYccds);
    for (const kind of ['lessons', 'yccds']) {
      for (const item of data.curriculumOverrides?.[kind] || []) {
        const target = current[kind].find(row => String(row.id) === String(item.id));
        if (target) Object.assign(target, clone(item.changes || {}));
      }
    }
    current.subjectCatalog = { ...(current.subjectCatalog || {}) };
    for (const [key, value] of Object.entries(data.subjectCatalogOverrides || {})) {
      current.subjectCatalog[key] = { ...(current.subjectCatalog[key] || {}), ...clone(value) };
    }
    current.subjectCompetencies = { ...(current.subjectCompetencies || {}) };
    for (const [subjectId, changes] of Object.entries(data.subjectCompetencyOverrides || {})) {
      const rows = [...(current.subjectCompetencies[subjectId] || [])];
      for (const item of changes || []) {
        const code = item.code || item.shortCode;
        const at = rows.findIndex(row => (row.code || row.shortCode) === code);
        if (item.changes && at >= 0) rows[at] = { ...rows[at], ...clone(item.changes) };
        else if (!item.changes && at < 0) rows.push(clone(item));
        else if (!item.changes && at >= 0) rows[at] = { ...rows[at], ...clone(item) };
      }
      current.subjectCompetencies[subjectId] = rows;
      const subject = current.subjects?.find(row => row.id === subjectId);
      if (subject) subject.competencies = clone(rows);
    }
    current.cognitiveDescriptors = { ...(current.cognitiveDescriptors || {}), ...clone(data.cognitiveDescriptors || {}) };
    for (const key of ['matrices', 'bank', 'exams', 'outlines', 'examTemplates','studentResults','studentAttemptCounters']) current[key] = mergeById(current[key], data[key]);
    const mergeByField=(rows,incoming,field)=>{const map=new Map((rows||[]).filter(x=>x?.[field]).map(x=>[String(x[field]),clone(x)]));for(const row of incoming||[]){const key=String(row?.[field]??'');if(key)map.set(key,{...(map.get(key)||{}),...clone(row)});}return [...map.values()];};
    current.examPublishing=mergeByField(current.examPublishing,data.examPublishing,'examId');
    current.settings = { ...(current.settings || {}), ...clone(data.settings || {}) };
    current.shuffleCodes = [...new Set([...(current.shuffleCodes || []), ...(data.shuffleCodes || [])])];
    if (data.lastShuffle?.length) current.lastShuffle = clone(data.lastShuffle);
    if (data.lastShuffleBatchId) current.lastShuffleBatchId = data.lastShuffleBatchId;
    if (data.lastOpenedMatrixId) current.lastOpenedMatrixId = data.lastOpenedMatrixId;
    return current;
  }

  return { mergeSeedRows, buildUserBackup, restoreUserBackup, indexSeed };
});
