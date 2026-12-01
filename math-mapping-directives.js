(function(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MEP_MathMappingDirectives = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function() {
  'use strict';
  const VERSION = 'math-mapping-directives-2026-11-30-v4';
  const SUBJECT = 'Toán';
  const SOURCE = 'Chỉ định trực tiếp của giáo viên trong cuộc trò chuyện ngày 30/11/2026';
  const DIRECTIVES = [
    {
      yccdId: 'yccd-g6-1', grade: 6, topic: 'Số tự nhiên',
      unit: 'Số tự nhiên và tập hợp các số tự nhiên. Thứ tự trong tập hợp các số tự nhiên',
      lessonIds: ['g6v1b1'],
      note: 'Giáo viên chỉ định: Khối 6, Bài 1 thuộc nội dung “Số tự nhiên và tập hợp các số tự nhiên. Thứ tự trong tập hợp các số tự nhiên”.'
    },
    {
      yccdId: 'yccd-g7-20', grade: 7, topic: 'Số hữu tỉ',
      unit: 'Các phép tính với số hữu tỉ',
      lessonIds: ['g7v1b2', 'g7v1b3'],
      note: 'Giáo viên chỉ định: Khối 7, Bài 2 và Bài 3 thuộc nội dung “Các phép tính với số hữu tỉ”.'
    },
    {
      yccdId: 'yccd-g7-seed-001', grade: 7, topic: 'Số hữu tỉ',
      unit: 'Số hữu tỉ và tập hợp các số hữu tỉ. Thứ tự trong tập hợp các số hữu tỉ',
      lessonIds: ['g7v1b4'],
      note: 'Giáo viên chỉ định: Khối 7, Bài 4 thuộc nội dung “Số hữu tỉ và tập hợp các số hữu tỉ. Thứ tự trong tập hợp các số hữu tỉ”.'
    },
    {
      yccdId: 'yccd-g9-56', grade: 9, topic: 'Phương trình và hệ phương trình',
      unit: 'Phương trình và hệ phương trình bậc nhất hai ẩn',
      lessonIds: ['g9v1b2', 'g9v1b3'],
      note: 'Giáo viên chỉ định: Khối 9, Bài 2 và Bài 3 thuộc nội dung “Phương trình và hệ phương trình bậc nhất hai ẩn”.'
    }
  ];
  const unique = values => [...new Set((values || []).filter(Boolean))];
  const mergeEditedFields = (current, fields) => {
    const existing = Array.isArray(current) ? current : (current && typeof current === 'object' ? Object.keys(current).filter(k => current[k]) : []);
    return unique([...existing, ...fields]);
  };
  function apply(db) {
    if (!db || !Array.isArray(db.lessons) || !Array.isArray(db.yccds)) {
      return { changed: false, version: VERSION, missing: DIRECTIVES.map(x => x.yccdId) };
    }
    if (db.mathMappingDirectiveVersion === VERSION) return { changed: false, version: VERSION, missing: [] };
    db.lessonYccdMappings = Array.isArray(db.lessonYccdMappings) ? db.lessonYccdMappings : [];
    db.matrices = Array.isArray(db.matrices) ? db.matrices : [];
    db.yccdTopics = Array.isArray(db.yccdTopics) ? db.yccdTopics : [];
    let changed = false;
    const missing = [];

    const supersededHistory = [];

    for (const directive of DIRECTIVES) {
      const y = db.yccds.find(row => row.id === directive.yccdId && Number(row.grade) === directive.grade && (row.subject || SUBJECT) === SUBJECT);
      if (!y) { missing.push(directive.yccdId); continue; }
      const desired = new Set(directive.lessonIds);
      const priorRelations = db.lessonYccdMappings.filter(rel => rel.yccdId === y.id && rel.subject === SUBJECT && Number(rel.grade) === directive.grade);
      const reverseIds = db.lessons.filter(row => Number(row.grade) === directive.grade && (row.subject || SUBJECT) === SUBJECT && Array.isArray(row.yccdLinks) && row.yccdLinks.includes(y.id)).map(row => row.id);
      const priorIds = unique([...(y.lessonLinks || []), y.lessonLink, ...priorRelations.map(rel => rel.lessonId), ...reverseIds]);
      const obsoleteIds = priorIds.filter(lessonId => !desired.has(lessonId));

      // This migration is based on the teacher's explicit correction. Previous broad
      // assistant-generated links for these four units are archived, not left active as
      // candidates that would still visually place the wrong lesson under the topic.
      for (const lessonId of obsoleteIds) {
        const prior = priorRelations.find(rel => rel.lessonId === lessonId);
        const historyRow = {
          ...(prior || {}),
          id: prior?.id || `superseded_${lessonId}_${y.id}_${VERSION}`,
          subject: SUBJECT, grade: directive.grade, lessonId, yccdId: y.id,
          status: 'superseded-by-teacher-directive', active: false,
          supersededAt: '2026-11-30', supersededBy: VERSION,
          supersededReason: `Thay thế theo chỉ định mới của giáo viên: ${directive.note}`,
          source: prior?.source || y.source || 'Liên kết lưu trong seed phiên bản trước'
        };
        supersededHistory.push(historyRow);
        const lesson = db.lessons.find(row => row.id === lessonId && Number(row.grade) === directive.grade && (row.subject || SUBJECT) === SUBJECT);
        if (lesson && Array.isArray(lesson.yccdLinks) && lesson.yccdLinks.includes(y.id)) {
          lesson.yccdLinks = lesson.yccdLinks.filter(id => id !== y.id);
          changed = true;
        }
      }
      if (obsoleteIds.length) {
        db.lessonYccdMappings = db.lessonYccdMappings.filter(rel =>
          !(rel.yccdId === y.id && rel.subject === SUBJECT && Number(rel.grade) === directive.grade && !desired.has(rel.lessonId))
        );
        changed = true;
      }

      const desiredLessons = directive.lessonIds
        .map(id => db.lessons.find(row => row.id === id && Number(row.grade) === directive.grade && (row.subject || SUBJECT) === SUBJECT))
        .filter(Boolean);
      const missingLessons = directive.lessonIds.filter(id => !desiredLessons.some(row => row.id === id));
      if (missingLessons.length) missing.push(...missingLessons.map(id => `lesson:${id}`));
      const exactIds = desiredLessons.map(row => row.id);
      if (y.topic !== directive.topic) { y.topic = directive.topic; changed = true; }
      if (y.unit !== directive.unit) { y.unit = directive.unit; changed = true; }
      if (JSON.stringify(y.lessonLinks || []) !== JSON.stringify(exactIds)) { y.lessonLinks = exactIds; changed = true; }
      y.lessonLink = exactIds[0] || '';
      const exactChapters = unique(desiredLessons.map(row => row.chapter).filter(Boolean));
      y.chapterLinks = exactChapters;
      y.chapterLink = exactChapters[0] || '';
      y.strand = y.strand || 'Số và Đại số';

      // Every active pair is exactly one of the lessons named by the teacher.
      for (const lesson of desiredLessons) {
        let rel = db.lessonYccdMappings.find(row => row.lessonId === lesson.id && row.yccdId === y.id && row.subject === SUBJECT && Number(row.grade) === directive.grade);
        if (!rel) {
          rel = { id: `teacher_${lesson.id}_${y.id}`, subject: SUBJECT, grade: directive.grade, lessonId: lesson.id, yccdId: y.id };
          db.lessonYccdMappings.push(rel);
          changed = true;
        }
        if (rel.status !== 'teacher-approved' || rel.relationType !== 'teacher-directed' || rel.reason !== directive.note) changed = true;
        Object.assign(rel, {
          status: 'teacher-approved', relationType: 'teacher-directed', confidence: 1,
          reason: directive.note, source: SOURCE, updatedAt: '2026-11-30'
        });
        lesson.yccdLinks = unique([...(lesson.yccdLinks || []), y.id]);
      }

      y.linkedLessonIds = exactIds.slice();
      y.mappingStatus = missingLessons.length ? 'candidate-needs-review' : 'teacher-approved';
      y.mappingType = 'teacher-directed';
      y.mappingConfidence = missingLessons.length ? 0.85 : 1;
      y.mappingReviewRequired = missingLessons.length > 0;
      y.mappingNote = missingLessons.length
        ? `Đã xác nhận các bài có mặt trong dữ liệu; còn thiếu ${missingLessons.join(', ')} nên cần bổ sung dữ liệu chương trình.`
        : directive.note;
      y.teacherApprovedMapping = missingLessons.length === 0;
      if (!missingLessons.length) y.teacherApprovedMappingAt = '2026-11-30';
      else delete y.teacherApprovedMappingAt;
      y.teacherEditedFields = mergeEditedFields(y.teacherEditedFields, ['topic', 'unit', 'lessonLinks', 'chapterLinks', 'chapterLink']);
      y.lastTeacherDirectiveVersion = VERSION;

      // Update already-saved matrix rows so they cannot retain obsolete lesson links.
      db.matrices.forEach(matrix => {
        if ((matrix.subject || SUBJECT) !== SUBJECT || Number(matrix.grade) !== directive.grade) return;
        (matrix.rows || []).forEach(row => {
          if (row.yccdId !== y.id) return;
          row.topic = directive.topic;
          row.unit = directive.unit;
          row.baseUnit = directive.unit;
          row.strand = y.strand;
          row.chapter = y.chapterLink;
          row.lessonIds = exactIds.slice();
          row.lessonId = exactIds[0] || '';
        });
      });

      const catalogExists = db.yccdTopics.some(t => Number(t.grade) === directive.grade && (t.subjectId === 'math' || t.subject === SUBJECT) && (t.name === directive.topic || t.topic === directive.topic));
      if (!catalogExists) {
        db.yccdTopics.push({
          id: `math-${directive.grade}-${directive.topic.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          subjectId: 'math', subject: SUBJECT, grade: directive.grade, name: directive.topic,
          strand: y.strand, chapterLinks: exactChapters.slice(), source: SOURCE, teacherApproved: true
        });
        changed = true;
      }
    }

    if (supersededHistory.length) {
      db.supersededLessonYccdMappings = Array.isArray(db.supersededLessonYccdMappings) ? db.supersededLessonYccdMappings : [];
      const known = new Set(db.supersededLessonYccdMappings.map(row => `${row.lessonId}|${row.yccdId}|${row.supersededBy}`));
      supersededHistory.forEach(row => {
        const key = `${row.lessonId}|${row.yccdId}|${row.supersededBy}`;
        if (!known.has(key)) { db.supersededLessonYccdMappings.push(row); known.add(key); changed = true; }
      });
    }

    // A partial run must retry on the next boot rather than permanently locking an incomplete mapping.
    db.mathMappingDirectiveVersion = missing.length ? `${VERSION}:partial` : VERSION;
    db.mathMappingDirectiveAudit = {
      version: VERSION, appliedAt: '2026-11-30',
      explicitTeacherDirected: DIRECTIVES.filter(x => !missing.includes(x.yccdId)).flatMap(x => x.lessonIds.map(lessonId => ({ subject: SUBJECT, grade: x.grade, lessonId, yccdId: x.yccdId, status: 'teacher-approved' }))),
      supersededNonExplicitLinks: 'archived as superseded-by-teacher-directive; excluded from active mappings',
      missingGroups: missing
    };
    return { changed: true, version: VERSION, missing };
  }
  return { VERSION, DIRECTIVES, apply };
});
