const PracticeSession = require('./practice-session.model');
const QuestionBank = require('../exams/question-bank.model');
const UserModel = require('../users/users.model');
const InstituteModel = require('../institutes/institutes.model');
const mongoose = require('mongoose');
const { COMMITTED_STATUSES, coerceAnswerInput, computeAnswerCounts, gradeStoredAnswer, isPractisable, toPracticeQuestion, pickPracticeQuestions } = require('./practice.helpers');
const { gradeAnswer, isAttempted, addMarks } = require('../exams/answer-grading');

// Get available subjects, chapters, and topics for the student's institute
exports.getFilters = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    // Students choose from their own goal's subjects; staff see all of them.
    const isStudent = String(req.user.role).toLowerCase() === 'student';
    const goalMatch = isStudent ? await QuestionBank.forStudents([req.user.userId]) : {};
    
    // Aggregate to get unique subjects, chapters, topics, and difficulties with their counts
    const filterCounts = await QuestionBank.aggregate([
      { $match: { institute: new mongoose.Types.ObjectId(instituteId), ...goalMatch, ...QuestionBank.HAS_PUBLISHED } },
      { $unwind: "$questions" },
      { $match: { "questions.isUnpublished": { $ne: true } } },
      { $group: {
          _id: {
            subject: "$questions.subjectName",
            chapter: "$questions.chapterName",
            topic: "$questions.topicName",
            difficulty: "$questions.difficulty"
          },
          count: { $sum: 1 }
      }}
    ]);
    
    // Fetch valid categories (folders) to filter out deleted ones
    const { QuestionCategory } = require('../exams/category.model');
    const validCategories = await QuestionCategory.find({ institute: req.user.instituteId }).select('name').lean();
    const validSubjectNames = new Set(validCategories.map(c => c.name));

    // Process the flat counts into a structured format for the frontend
    const subjectsMap = {};
    const rawCounts = [];

    filterCounts.forEach(f => {
      const subj = f._id.subject || 'General';
      
      // Skip deleted subjects (if it's not 'General' and doesn't exist in active categories)
      if (subj !== 'General' && !validSubjectNames.has(subj)) {
        return;
      }

      const chap = f._id.chapter || 'General';
      const top = f._id.topic || 'General';
      const diff = f._id.difficulty || 'Medium';
      const count = f.count;
      
      rawCounts.push({ subject: subj, chapter: chap, topic: top, difficulty: diff, count });

      if (!subjectsMap[subj]) {
        subjectsMap[subj] = { subject: subj, topics: new Set(), chaptersMap: {} };
      }
      
      if (!subjectsMap[subj].chaptersMap[chap]) {
        subjectsMap[subj].chaptersMap[chap] = new Set();
      }

      if (top) {
        subjectsMap[subj].topics.add(top);
        subjectsMap[subj].chaptersMap[chap].add(top);
      }
    });
    
    const result = Object.values(subjectsMap).map(s => ({
      subject: s.subject,
      topics: Array.from(s.topics),
      chapters: Object.keys(s.chaptersMap).map(c => ({
        chapter: c,
        topics: Array.from(s.chaptersMap[c])
      }))
    }));
    
    res.status(200).json({ success: true, data: result, counts: rawCounts });
  } catch (error) {
    console.error("Error fetching practice filters:", error);
    res.status(500).json({ success: false, message: 'Server error fetching filters.' });
  }
};

/** Tests a student may practise from: the revision chapters of their class in
 *  study order, then every other test they submitted whose results are open,
 *  newest first. */
const findPracticeSources = async (user) => {
  const Exam = require('../exams/exam.model');
  const ExamSubmission = require('../exams/exam-submission.model');
  const { resultsLockedUntil } = require('../exams/exam.controller');
  const { contentKeyFor, revisionExamFilter, inStudyOrder } = require('../revision/revision.classes');
  const { getStudentAccess } = require('../../middlewares/contentAccess.middleware');

  const profile = await UserModel.findById(user.userId).select('metadata');
  const classKey = contentKeyFor(profile?.metadata);
  const submissions = await ExamSubmission.find({
    student: user.userId,
    status: { $in: ['SUBMITTED', 'AUTO_SUBMITTED'] },
  });
  const fields = 'title settings status revisionSubject revisionOrder totalQuestions accessMode';
  const [ownRevision, submitted, access] = await Promise.all([
    classKey ? Exam.find(revisionExamFilter(user.instituteId, classKey)).select(fields).sort({ createdAt: -1 }) : [],
    Exam.find({ _id: { $in: submissions.map((s) => s.exam) }, institute: user.instituteId }).select(fields).sort({ createdAt: -1 }),
    getStudentAccess(user.userId),
  ]);
  // Practice shows answers, so a paid test needs the same plan here as it does
  // to be taken (checkExamAccess). A test already submitted stays open.
  const revision = inStudyOrder(ownRevision.filter((exam) => exam.accessMode === 'FREE' || access.testSeries));
  const byId = new Map([...revision, ...submitted].map((exam) => [String(exam._id), exam]));
  const revisionIds = new Set(revision.map((exam) => exam.id));
  return [...byId.values()]
    .filter((exam) => !resultsLockedUntil(exam))
    .map((exam) => ({
      exam,
      isRevision: revisionIds.has(exam.id),
      submission: submissions.find((s) => String(s.exam) === exam.id) || null,
    }));
};

exports._findPracticeSources = findPracticeSources;

/** GET /practice/sources — what the student can practise on their own. */
exports.getSelfPracticeSources = async (req, res) => {
  try {
    const ExamQuestion = require('../exams/exam-question.model');
    const sources = await findPracticeSources(req.user);
    const questions = await ExamQuestion.find({ exam: { $in: sources.map((s) => s.exam._id) } })
      .select('exam type options._id options.text options.isCorrect correctAnswerText').lean();
    // Grouped once: a goal can have hundreds of tests, and scanning every
    // question for each test held up the whole server for seconds.
    const questionsByExam = new Map();
    for (const q of questions) {
      const key = String(q.exam);
      if (!questionsByExam.has(key)) questionsByExam.set(key, []);
      questionsByExam.get(key).push(q);
    }
    const data = sources.map(({ exam, isRevision, submission }) => {
      const own = questionsByExam.get(exam.id) || [];
      return {
        examId: exam.id,
        title: exam.title,
        subject: exam.revisionSubject || '',
        isRevision,
        totalQuestions: own.filter(isPractisable).length,
        // Wrong + skipped in the submitted test; 0 when not taken yet.
        mistakes: submission ? pickPracticeQuestions({ questions: own, answers: submission.answers, limit: own.length }).length : 0,
      };
    }).filter((s) => s.totalQuestions > 0);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error fetching practice sources:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching practice.' });
  }
};

/** POST /practice/self { examId, mistakesOnly, numberOfQuestions } */
exports.startSelfPractice = async (req, res) => {
  try {
    const { examId, mistakesOnly, numberOfQuestions } = req.body;
    const source = (await findPracticeSources(req.user)).find((s) => s.exam.id === String(examId));
    if (!source || (mistakesOnly && !source.submission)) {
      return res.status(404).json({ success: false, message: 'This chapter or test is not open for practice.' });
    }
    const ExamQuestion = require('../exams/exam-question.model');
    const [questions, earlier] = await Promise.all([
      ExamQuestion.find({ exam: source.exam._id }).populate('subject topic', 'name').lean(),
      PracticeSession.find({ student: req.user.userId, sourceExam: source.exam._id }).select('answers.questionId answers.isCorrect').lean(),
    ]);
    const solvedIds = new Set(earlier.flatMap((s) => (s.answers || []).filter((a) => a.isCorrect).map((a) => a.questionId)));
    const picked = pickPracticeQuestions({
      questions,
      answers: mistakesOnly ? source.submission.answers : null,
      solvedIds,
      limit: Math.min(50, Math.max(1, parseInt(numberOfQuestions, 10) || 10)),
    }).map(toPracticeQuestion);
    if (picked.length === 0) {
      return res.status(404).json({ success: false, message: 'There are no questions left to practise here.' });
    }
    const session = await PracticeSession.create({
      student: req.user.userId,
      institute: req.user.instituteId,
      sessionType: 'PRACTICE',
      title: source.exam.title,
      selfPractice: true,
      sourceExam: source.exam._id,
      filters: { subject: picked[0].subjectName, topics: [] },
      questions: picked,
      totalQuestions: picked.length,
      totalMarks: picked.reduce((sum, q) => sum + q.marks, 0),
    });
    return res.status(201).json({ success: true, data: { _id: session._id, title: session.title, totalQuestions: session.totalQuestions, totalMarks: session.totalMarks } });
  } catch (error) {
    console.error('Error starting self practice:', error);
    return res.status(500).json({ success: false, message: 'Server error starting practice.' });
  }
};

// Generate a new DPP or Practice Session
exports.generateSession = async (req, res) => {
  try {
    const { sessionType = 'DPP', subject, chapter, topic, topics, subjectTopicPairs, difficulty, numberOfQuestions, linkedExamId, parentSessionId, studentId: customStudentId, targetStudentId, studentIds, flagId, flagIds } = req.body;
    const instituteId = req.user.instituteId;
    const role = String(req.user.role || '').toLowerCase();
    const isStaff = ['teacher', 'admin', 'superadmin', 'admin_acadops'].includes(role);
    const requestedStudentIds = [...new Set((Array.isArray(studentIds) ? studentIds : [customStudentId || targetStudentId]).filter(Boolean).map(String))];
    const recipientIds = isStaff && requestedStudentIds.length ? requestedStudentIds : [String(req.user.userId)];
    const studentId = recipientIds[0];

    if (role === 'teacher') {
      const Batch = require('../batches/batches.model');
      const accessibleBatches = await Batch.find({
        instituteId,
        students: { $in: recipientIds },
        $or: [{ batchTeacherId: req.user.userId }, { teachers: req.user.userId }]
      }).select('students');
      const allowed = new Set(accessibleBatches.flatMap(batch => (batch.students || []).map(id => String(id))));
      if (recipientIds.some(id => !allowed.has(id))) {
        return res.status(403).json({ success: false, message: 'A selected student is not in one of your assigned batches.' });
      }
    }
    if (isStaff) {
      const validCount = await UserModel.countDocuments({ _id: { $in: recipientIds }, instituteId, role: 'student', isActive: true });
      if (validCount !== recipientIds.length) return res.status(400).json({ success: false, message: 'One or more selected students are inactive or unavailable.' });
    }

    if (!sessionType || !['DPP', 'PRACTICE'].includes(sessionType)) {
      return res.status(400).json({ success: false, message: 'Invalid session type.' });
    }

    // Collect all requested topics
    let requestedTopics = [];
    if (Array.isArray(topics) && topics.length > 0) {
      requestedTopics = topics.filter(Boolean);
    } else if (Array.isArray(subjectTopicPairs) && subjectTopicPairs.length > 0) {
      requestedTopics = subjectTopicPairs.map(p => p.topic).filter(Boolean);
    } else if (topic) {
      requestedTopics = [topic];
    }
    
    // Fetch excluded question texts if this is linked to an exam
    const excludedTexts = [];
    if (linkedExamId) {
      const ExamQuestion = require('../exams/exam-question.model');
      const examQuestions = await ExamQuestion.find({ exam: linkedExamId }).select('questionText').lean();
      examQuestions.forEach(eq => {
        if (eq.questionText) excludedTexts.push(eq.questionText);
      });

      const PracticeSession = require('./practice-session.model');
      const previousDPPs = await PracticeSession.find({
        student: studentId,
        linkedExamId: linkedExamId,
        sessionType: 'DPP'
      }).select('questions.questionText').lean();

      previousDPPs.forEach(dpp => {
        if (dpp.questions && Array.isArray(dpp.questions)) {
          dpp.questions.forEach(q => {
            if (q.questionText) excludedTexts.push(q.questionText);
          });
        }
      });
    }

    const uniqueExcludedTexts = [...new Set(excludedTexts)];
    const limit = Math.max(1, parseInt(numberOfQuestions) || 10);
    // Every pick below, the "any question" fallback too, stays inside the
    // recipients' goal.
    const matchInstitute = {
      ...(instituteId ? { institute: new mongoose.Types.ObjectId(instituteId) } : {}),
      ...(await QuestionBank.forStudents(recipientIds)),
    };
    const escapeRegex = (str) => String(str).replace(/[/\-\\^$*+?.()|[\]{}]/g, '\\$&');

    let sampledQuestions = [];
    const gatheredQuestionIds = new Set();

    const addUniqueQuestions = (rawList) => {
      if (!Array.isArray(rawList)) return;
      for (const item of rawList) {
        const qId = item.questions?._id?.toString() || item._id?.toString();
        if (qId && !gatheredQuestionIds.has(qId)) {
          gatheredQuestionIds.add(qId);
          sampledQuestions.push(item);
          if (sampledQuestions.length >= limit) break;
        }
      }
    };

    // Base pipeline
    const basePipeline = [
      { $match: { ...matchInstitute, ...QuestionBank.HAS_PUBLISHED } },
      { $unwind: "$questions" },
      { $match: { "questions.isUnpublished": { $ne: true } } }
    ];

    if (uniqueExcludedTexts.length > 0) {
      basePipeline.push({ $match: { "questions.questionText": { $nin: uniqueExcludedTexts } } });
    }

    // Build topic match filters
    let topicMatchFilter = null;
    if (requestedTopics.length > 0) {
      const topicRegexArray = requestedTopics.map(t => new RegExp(`^${escapeRegex(t.trim())}$`, 'i'));
      topicMatchFilter = {
        $or: [
          { "questions.topicName": { $in: topicRegexArray } },
          { "questions.chapterName": { $in: topicRegexArray } }
        ]
      };
    }

    // Tier 1: Match requested topics + difficulty
    if (topicMatchFilter && difficulty) {
      const t1Pipeline = [
        ...basePipeline,
        { $match: topicMatchFilter },
        { $match: { "questions.difficulty": difficulty } },
        { $sample: { size: limit } }
      ];
      const res1 = await QuestionBank.aggregate(t1Pipeline);
      addUniqueQuestions(res1);
    }

    // Tier 2: Match requested topics across any difficulty
    if (topicMatchFilter && sampledQuestions.length < limit) {
      const needed = limit - sampledQuestions.length;
      const t2Pipeline = [
        ...basePipeline,
        { $match: topicMatchFilter },
        { $sample: { size: needed * 2 } }
      ];
      const res2 = await QuestionBank.aggregate(t2Pipeline);
      addUniqueQuestions(res2);
    }

    // Tier 3: Match subject if specified
    if (sampledQuestions.length < limit && subject && !['General', 'ALL', 'test', 'Test'].includes(subject)) {
      const needed = limit - sampledQuestions.length;
      const t3Pipeline = [
        ...basePipeline,
        { $match: { "questions.subjectName": { $regex: new RegExp(escapeRegex(subject), 'i') } } },
        { $sample: { size: needed * 2 } }
      ];
      const res3 = await QuestionBank.aggregate(t3Pipeline);
      addUniqueQuestions(res3);
    }

    // Tier 4: Fallback to any questions in the institute's Question Bank
    if (sampledQuestions.length < limit) {
      const needed = limit - sampledQuestions.length;
      const t4Pipeline = [
        { $match: { ...matchInstitute, ...QuestionBank.HAS_PUBLISHED } },
        { $unwind: "$questions" },
        { $match: { "questions.isUnpublished": { $ne: true } } },
        { $sample: { size: needed * 2 } }
      ];
      const res4 = await QuestionBank.aggregate(t4Pipeline);
      addUniqueQuestions(res4);
    }

    if (!sampledQuestions || sampledQuestions.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No questions found in Question Bank. Please upload questions to Question Bank or use "Write Custom Question" to assign DPP.'
      });
    }
    
    // Sort questions by subjectName so they appear grouped in the UI
    sampledQuestions.sort((a, b) => {
      const subjA = a.questions.subjectName || '';
      const subjB = b.questions.subjectName || '';
      return subjA.localeCompare(subjB);
    });
    
    let totalMarks = 0;
    const embeddedQuestions = sampledQuestions.map((q, idx) => {
      const question = q.questions;
      const snapshot = toPracticeQuestion(question, idx);
      totalMarks += snapshot.marks;
      return {
        ...snapshot,
        difficulty: question.difficulty || difficulty || 'Medium',
        subjectName: question.subjectName || subject || 'General',
        topicName: question.topicName || (requestedTopics[idx % requestedTopics.length] || topic || 'General'),
      };
    });
    
    const displayTopic = requestedTopics.length > 0 
      ? requestedTopics.slice(0, 2).join(', ') + (requestedTopics.length > 2 ? '...' : '') 
      : (subject || 'Remedial');
    const title = `${sessionType} - ${displayTopic} (${embeddedQuestions.length} Qs)`;
    
    const isByTeacher = isStaff || (studentId && req.user.userId && studentId.toString() !== req.user.userId.toString());

    const sessionData = {
      institute: instituteId,
      sessionType,
      title,
      isTeacherAssigned: Boolean(isByTeacher),
      assignedBy: req.user.userId,
      filters: { subject, topic, topics: requestedTopics, difficulty },
      questions: embeddedQuestions,
      answers: [],
      status: 'IN_PROGRESS',
      totalQuestions: embeddedQuestions.length,
      totalMarks: totalMarks,
      score: 0
    };

    if (linkedExamId) sessionData.linkedExamId = linkedExamId;
    if (parentSessionId) sessionData.parentSessionId = parentSessionId;

    const sessions = await PracticeSession.insertMany(recipientIds.map(recipientId => ({ ...sessionData, student: recipientId })));
    const session = sessions[0];

    if (Array.isArray(flagIds) && flagIds.length > 0) {
      const PerformanceFlag = require('../performance-flags/performance-flags.model');
      const sessionsByStudentId = new Map(sessions.map(createdSession => [String(createdSession.student), createdSession._id]));
      const selectedFlags = await PerformanceFlag.find({ _id: { $in: flagIds }, studentId: { $in: recipientIds } }).select('_id studentId');
      if (selectedFlags.length) {
        await PerformanceFlag.bulkWrite(selectedFlags.map(flag => ({
          updateOne: {
            filter: { _id: flag._id },
            update: { $set: { remedialSessionId: sessionsByStudentId.get(String(flag.studentId)) || session._id } }
          }
        })));
      }
    } else if (flagId) {
      const PerformanceFlag = require('../performance-flags/performance-flags.model');
      await PerformanceFlag.findByIdAndUpdate(flagId, { remedialSessionId: session._id });
    } else if (studentId && (topic || (topics && topics.length > 0))) {
      const topicList = topics && topics.length > 0 ? topics : [topic];
      const PerformanceFlag = require('../performance-flags/performance-flags.model');
      await PerformanceFlag.updateMany(
        { studentId, topicName: { $in: topicList }, flag: { $in: ['RED', 'YELLOW'] } },
        { $set: { remedialSessionId: session._id } }
      );
    }
    
    if (isStaff) {
      const NotificationsService = require('../notifications/notifications.service');
      await NotificationsService.createForUsers({
        instituteId,
        userIds: recipientIds,
        title: 'New remedial DPP assigned',
        message: `${title} is ready for you.`,
        type: 'INFO',
        metadata: { entityType: 'practice', sessionIds: sessions.map(createdSession => String(createdSession._id)) },
        io: req.app.get('io')
      });
    }
    res.status(201).json({ success: true, message: `DPP assigned to ${sessions.length} student${sessions.length === 1 ? '' : 's'} successfully!`, data: sessions.length === 1 ? session : { assigned: sessions.length, sessions } });
    
  } catch (error) {
    console.error("Error generating session:", error);
    res.status(500).json({ success: false, message: error.message || 'Server error generating session.' });
  }
};

// Manually author or select questions to create a DPP for a specific student
exports.createManualSession = async (req, res) => {
  try {
    const {
      studentId: customStudentId,
      targetStudentId,
      studentIds,
      sessionType = 'DPP',
      title,
      subject,
      chapter,
      topic,
      topics,
      difficulty,
      questions, // array of custom question objects
      questionIds, // array of selected QuestionBank question IDs
      flagId,
      flagIds
    } = req.body;

    const instituteId = req.user.instituteId;
    const role = String(req.user.role || '').toLowerCase();
    const isStaff = ['teacher', 'admin', 'superadmin', 'admin_acadops'].includes(role);
    const requestedStudentIds = [...new Set((Array.isArray(studentIds) ? studentIds : [customStudentId || targetStudentId]).filter(Boolean).map(String))];
    const recipientIds = isStaff && requestedStudentIds.length ? requestedStudentIds : [String(req.user.userId)];

    if (!recipientIds.length) {
      return res.status(400).json({ success: false, message: 'Student ID is required.' });
    }

    // Never let a teacher assign work to unrelated students. A teacher can
    // target only learners in a batch explicitly assigned to that teacher.
    if (role === 'teacher') {
      const Batch = require('../batches/batches.model');
      const accessibleBatches = await Batch.find({
        instituteId,
        students: { $in: recipientIds },
        $or: [{ batchTeacherId: req.user.userId }, { teachers: req.user.userId }]
      }).select('students');
      const accessibleStudentIds = new Set(accessibleBatches.flatMap(batch => (batch.students || []).map(id => String(id))));
      const forbidden = recipientIds.filter(id => !accessibleStudentIds.has(id));
      if (forbidden.length) return res.status(403).json({ success: false, message: 'A selected student is not in one of your assigned batches.' });
    }

    if (isStaff) {
      const User = require('../users/users.model');
      const validCount = await User.countDocuments({ _id: { $in: recipientIds }, instituteId, role: 'student', isActive: true });
      if (validCount !== recipientIds.length) return res.status(400).json({ success: false, message: 'One or more selected students are inactive or unavailable.' });
    }

    let finalQuestions = [];
    let totalMarks = 0;

    // 1. If question objects were explicitly passed (manually written)
    if (Array.isArray(questions) && questions.length > 0) {
      questions.forEach((q, idx) => {
        const snapshot = toPracticeQuestion(q, idx);
        totalMarks += snapshot.marks;
        finalQuestions.push({
          ...snapshot,
          questionId: q.questionId || q._id || `manual_${Date.now()}_${idx}`,
          difficulty: q.difficulty || difficulty || 'Medium',
          subjectName: q.subjectName || subject || 'General',
          topicName: q.topicName || topic || 'General',
        });
      });
    }

    // 2. If question IDs from QuestionBank were selected
    if (Array.isArray(questionIds) && questionIds.length > 0) {
      const QuestionBank = require('../exams/question-bank.model');
      const objectIds = questionIds.map(id => new mongoose.Types.ObjectId(id));
      const matched = await QuestionBank.aggregate([
        { $match: { institute: new mongoose.Types.ObjectId(instituteId), "questions._id": { $in: objectIds } } },
        { $unwind: "$questions" },
        { $match: { "questions._id": { $in: objectIds }, "questions.isUnpublished": { $ne: true } } }
      ]);

      matched.forEach((m, idx) => {
        const q = m.questions;
        const snapshot = toPracticeQuestion(q, idx);
        totalMarks += snapshot.marks;
        finalQuestions.push({
          ...snapshot,
          difficulty: q.difficulty || difficulty || 'Medium',
          subjectName: q.subjectName || subject || 'General',
          topicName: q.topicName || topic || 'General',
        });
      });
    }

    if (finalQuestions.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide or select at least 1 valid question for the DPP.' });
    }

    const sessionTitle = title || `Remedial DPP: ${subject || 'General'} - ${topic || 'Practice'} (${finalQuestions.length} Qs)`;

    const sessions = await PracticeSession.insertMany(recipientIds.map(studentId => ({
      student: studentId,
      institute: instituteId,
      sessionType: sessionType || 'DPP',
      title: sessionTitle,
      isTeacherAssigned: true,
      assignedBy: req.user.userId,
      filters: { subject, topic, topics, difficulty },
      questions: finalQuestions,
      answers: [],
      status: 'IN_PROGRESS',
      totalQuestions: finalQuestions.length,
      totalMarks,
      score: 0
    })));

    if (Array.isArray(flagIds) && flagIds.length > 0) {
      const PerformanceFlag = require('../performance-flags/performance-flags.model');
      const sessionsByStudentId = new Map(sessions.map(createdSession => [String(createdSession.student), createdSession._id]));
      const selectedFlags = await PerformanceFlag.find({ _id: { $in: flagIds }, studentId: { $in: recipientIds } }).select('_id studentId');
      await PerformanceFlag.bulkWrite(selectedFlags.map(flag => ({
        updateOne: { filter: { _id: flag._id }, update: { $set: { remedialSessionId: sessionsByStudentId.get(String(flag.studentId)) } } }
      })));
    } else if (flagId && recipientIds.length === 1) {
      const PerformanceFlag = require('../performance-flags/performance-flags.model');
      await PerformanceFlag.findByIdAndUpdate(flagId, { remedialSessionId: sessions[0]._id });
    } else if (recipientIds.length && (topic || (topics && topics.length > 0))) {
      const topicList = topics && topics.length > 0 ? topics : [topic];
      const PerformanceFlag = require('../performance-flags/performance-flags.model');
      await PerformanceFlag.updateMany(
        { studentId: { $in: recipientIds }, topicName: { $in: topicList }, flag: { $in: ['RED', 'YELLOW'] } },
        { $set: { remedialSessionId: sessions[0]._id } }
      );
    }

    const NotificationsService = require('../notifications/notifications.service');
    await NotificationsService.createForUsers({
      instituteId,
      userIds: recipientIds,
      title: 'New remedial DPP assigned',
      message: `${sessionTitle} is ready for you.`,
      type: 'INFO',
      metadata: { entityType: 'practice', sessionIds: sessions.map(session => String(session._id)) },
      io: req.app.get('io')
    });

    return res.status(201).json({
      success: true,
      message: `Custom DPP assigned to ${sessions.length} student${sessions.length === 1 ? '' : 's'} successfully!`,
      data: sessions.length === 1 ? sessions[0] : { assigned: sessions.length, sessions }
    });
  } catch (error) {
    console.error('Error creating manual DPP session:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error creating DPP.' });
  }
};

// Get Remedial DPPs for a specific exam
exports.getRemedialDpps = async (req, res) => {
  try {
    const { examId } = req.params;
    const dpps = await PracticeSession.find({
      linkedExamId: examId,
      student: req.user.userId
    }).sort({ createdAt: 1 }); // Sort chronologically

    res.status(200).json({ success: true, data: dpps });
  } catch (error) {
    console.error("Error fetching remedial DPPs:", error);
    res.status(500).json({ success: false, message: 'Server error fetching remedial DPPs.' });
  }
};

/**
 * Returns anonymised timing benchmarks for the exact DPP questions in a
 * session.  We deliberately aggregate only completed DPPs and only answers
 * that were actually attempted, so an open tab or a student merely viewing a
 * question cannot distort the class average.
 */
async function getDppQuestionTimingBenchmarks(instituteId, questionIds = []) {
  const uniqueQuestionIds = [...new Set(questionIds.filter(Boolean).map(String))];
  if (!uniqueQuestionIds.length || !mongoose.Types.ObjectId.isValid(instituteId)) {
    return new Map();
  }

  const rows = await PracticeSession.aggregate([
    {
      $match: {
        institute: new mongoose.Types.ObjectId(instituteId),
        sessionType: 'DPP',
        status: 'COMPLETED',
      },
    },
    { $unwind: '$answers' },
    {
      $match: {
        'answers.questionId': { $in: uniqueQuestionIds },
        'answers.status': { $in: ['ANSWERED', 'ANSWERED_AND_MARKED_FOR_REVIEW'] },
        'answers.timeSpentSeconds': { $gt: 0 },
      },
    },
    {
      $group: {
        _id: { questionId: '$answers.questionId', student: '$student' },
        studentAverageTimeSeconds: { $avg: '$answers.timeSpentSeconds' },
      },
    },
    {
      $group: {
        _id: '$_id.questionId',
        averageTimeSeconds: { $avg: '$studentAverageTimeSeconds' },
        attemptedStudentCount: { $sum: 1 },
      },
    },
  ]);

  return new Map(rows.map((row) => [String(row._id), {
    averageTimeSeconds: Math.round(Number(row.averageTimeSeconds) || 0),
    attemptCount: Number(row.attemptedStudentCount) || 0,
  }]));
}

// Fetch a specific session to play/resume/review
exports.getSession = async (req, res) => {
  try {
    const query = { _id: req.params.id };
    const userRole = (req.user.role || '').toLowerCase();
    const isStaff = ['teacher', 'admin', 'superadmin', 'admin_acadops'].includes(userRole);
    if (!isStaff) {
      query.student = req.user.userId;
    }
    const session = await PracticeSession.findOne(query)
      .populate('student', 'firstName lastName email metadata')
      .populate('assignedBy', 'firstName lastName email role');
    
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }
    
    const sessionData = session.toObject();
    const questionIds = (sessionData.questions || []).map((question) => question.questionId);
    const benchmarks = await getDppQuestionTimingBenchmarks(sessionData.institute, questionIds);
    const answersByQuestion = new Map((sessionData.answers || []).map((answer) => [String(answer.questionId), answer]));

    sessionData.questions = (sessionData.questions || []).map((question) => {
      const answer = answersByQuestion.get(String(question.questionId));
      const benchmark = benchmarks.get(String(question.questionId));
      return {
        ...question,
        studentTimeSeconds: Number(answer?.timeSpentSeconds) || 0,
        averageTimeSeconds: benchmark?.averageTimeSeconds || 0,
        attemptedStudentCount: benchmark?.attemptCount || 0,
      };
    });

    res.status(200).json({ success: true, data: sessionData });
  } catch (error) {
    console.error("Error fetching session:", error);
    res.status(500).json({ success: false, message: 'Server error fetching session.' });
  }
};

// Save progress for Pause/Resume or per-question practice
exports.saveProgress = async (req, res) => {
  try {
    const { questionId, status } = req.body; // status: ANSWERED, MARKED_FOR_REVIEW, etc
    // Older app builds send a typed integer in selectedOptionId; coerce routes it to subjectiveAnswerText.
    const input = coerceAnswerInput(req.body);
    const hasAnswerField = req.body.selectedOptionId !== undefined || req.body.subjectiveAnswerText !== undefined;
    const session = await PracticeSession.findOne({ _id: req.params.id, student: req.user.userId });
    
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }
    
    if (session.status === 'COMPLETED') {
      return res.status(400).json({ success: false, message: 'Session already completed.' });
    }
    
    // Find if answer exists
    const answerIndex = session.answers.findIndex(a => a.questionId === questionId);
    const q = session.questions.find(q => q.questionId === questionId);
    
    // Determine correctness for Practice Mode (instant feedback)
    const verdict = q ? gradeAnswer(q, input) : { attempted: false, isCorrect: false };
    const isCorrect = verdict.attempted && verdict.isCorrect;
    
    if (answerIndex > -1) {
      if (hasAnswerField) {
        session.answers[answerIndex].selectedOptionId = input.selectedOptionId;
        session.answers[answerIndex].subjectiveAnswerText = input.subjectiveAnswerText;
      }
      if (input.selectedOptionIds !== undefined) session.answers[answerIndex].selectedOptionIds = input.selectedOptionIds;
      if (input.numericAnswer !== undefined) session.answers[answerIndex].numericAnswer = input.numericAnswer;
      if (status !== undefined) session.answers[answerIndex].status = status;
      if (req.body.timeSpentSeconds !== undefined) session.answers[answerIndex].timeSpentSeconds = req.body.timeSpentSeconds;
      session.answers[answerIndex].isCorrect = isCorrect;
    } else {
      session.answers.push({
        questionId,
        selectedOptionId: input.selectedOptionId,
        selectedOptionIds: input.selectedOptionIds || [],
        numericAnswer: input.numericAnswer,
        subjectiveAnswerText: input.subjectiveAnswerText,
        status: status || 'ANSWERED',
        isCorrect,
        timeSpentSeconds: req.body.timeSpentSeconds || 0
      });
    }
    
    await session.save();
    
    // For Practice mode, return the correctness and explanation instantly
    if (session.sessionType === 'PRACTICE' && verdict.attempted) {
       return res.status(200).json({ 
         success: true, 
         data: { isCorrect, explanation: q ? q.explanation : '' } 
       });
    }
    
    res.status(200).json({ success: true });
  } catch (error) {
    console.error("Error saving progress:", error);
    res.status(500).json({ success: false, message: 'Server error saving progress.' });
  }
};

// Submit the entire session and calculate score
exports.submitSession = async (req, res) => {
  try {
    const session = await PracticeSession.findOne({ _id: req.params.id, student: req.user.userId });
    
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }
    
    if (session.status === 'COMPLETED') {
      return res.status(200).json({ success: true, data: session }); // already submitted
    }
    
    const { timeSpentPerQuestion, totalTimeSpentSeconds, answers: submittedAnswers } = req.body || {};
    let score = 0;

    // The app may send its final answers with the submit call; merge them over
    // whatever was saved via /progress so nothing typed last is lost.
    if (Array.isArray(submittedAnswers)) {
      submittedAnswers.forEach((sub) => {
        if (!sub || !sub.questionId) return;
        const input = coerceAnswerInput(sub);
        const existing = session.answers.find(a => a.questionId === sub.questionId);
        if (existing) {
          existing.selectedOptionId = input.selectedOptionId;
          existing.subjectiveAnswerText = input.subjectiveAnswerText;
          if (input.selectedOptionIds !== undefined) existing.selectedOptionIds = input.selectedOptionIds;
          if (input.numericAnswer !== undefined) existing.numericAnswer = input.numericAnswer;
          if (sub.status !== undefined) existing.status = sub.status;
          if (sub.timeSpentSeconds !== undefined) existing.timeSpentSeconds = sub.timeSpentSeconds;
        } else {
          session.answers.push({
            questionId: sub.questionId,
            selectedOptionId: input.selectedOptionId,
            subjectiveAnswerText: input.subjectiveAnswerText,
            selectedOptionIds: input.selectedOptionIds || [],
            numericAnswer: input.numericAnswer,
            status: sub.status || (isAttempted(input) ? 'ANSWERED' : 'NOT_ANSWERED'),
            timeSpentSeconds: sub.timeSpentSeconds || 0,
          });
        }
      });
    }
    
    // Evaluate all answers
    session.answers.forEach(ans => {
      if (!COMMITTED_STATUSES.includes(ans.status)) return;
      const q = session.questions.find(q => q.questionId === ans.questionId);
      score = addMarks(score, gradeStoredAnswer(ans, q));
    });

    // Merge timeSpentPerQuestion if provided (an object map: { questionId: seconds })
    if (timeSpentPerQuestion) {
      Object.keys(timeSpentPerQuestion).forEach(qId => {
        const timeSpent = timeSpentPerQuestion[qId];
        const ans = session.answers.find(a => a.questionId === qId);
        if (ans) {
          ans.timeSpentSeconds = timeSpent;
        } else {
          // Push a stub answer just to track time for viewed-but-unanswered questions
          session.answers.push({
            questionId: qId,
            status: 'NOT_ANSWERED',
            timeSpentSeconds: timeSpent
          });
        }
      });
    }
    
    session.score = score;
    session.status = 'COMPLETED';
    session.completedAt = new Date();
    if (totalTimeSpentSeconds !== undefined) {
      session.totalTimeSpentSeconds = totalTimeSpentSeconds;
    }
    
    await session.save();
    
    // Automatically update topic health from DPP performance and improve weak topic flags
    try {
      const FlagService = require('../performance-flags/performance-flags.service');
      await FlagService.updateFlagsFromDpp(session);
    } catch (flagErr) {
      console.error('Error updating topic flags after DPP submission:', flagErr);
    }

    res.status(200).json({ success: true, data: session });
  } catch (error) {
    console.error("Error submitting session:", error);
    res.status(500).json({ success: false, message: 'Server error submitting session.' });
  }
};

// Get session history
exports.getHistory = async (req, res) => {
  try {
    const { sessionType, studentId } = req.query; // 'DPP' or 'PRACTICE'
    const userRole = (req.user.role || '').toLowerCase();
    const isStaff = ['teacher', 'admin', 'superadmin', 'admin_acadops'].includes(userRole);

    const query = {};
    if (isStaff) {
      const orConditions = [];
      if (req.user.instituteId) {
        orConditions.push({ institute: req.user.instituteId });
      }
      if (req.user.userId) {
        orConditions.push({ assignedBy: req.user.userId });
      }
      orConditions.push({ isTeacherAssigned: true });

      query.$or = orConditions;
      if (studentId) {
        query.student = studentId;
      }
    } else {
      query.student = req.user.userId;
    }

    if (sessionType) query.sessionType = sessionType;
    if (req.selfPracticeOnly) query.selfPractice = true;
    
    // Answers/questions are needed only to derive counts; they are stripped from the payload below.
    const docs = await PracticeSession.find(query)
      .populate('student', 'firstName lastName email metadata')
      .populate('assignedBy', 'firstName lastName email role')
      .sort({ createdAt: -1 })
      .lean();

    const sessions = docs.map(({ questions, answers, ...rest }) => ({
      ...rest,
      ...computeAnswerCounts({ questions, answers, totalQuestions: rest.totalQuestions }),
    }));
      
    res.status(200).json({ success: true, data: sessions });
  } catch (error) {
    console.error("Error fetching history:", error);
    res.status(500).json({ success: false, message: 'Server error fetching history.' });
  }
};
