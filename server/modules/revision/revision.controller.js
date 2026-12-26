const mongoose = require('mongoose');
const { contentKeyFor, revisionExamFilter, isPaidMaterialKey } = require('./revision.classes');

/**
 * GET /revision — the signed-in student's Revision section: the tests and
 * materials of the class (or the nursing goal) saved on the profile, nothing
 * from other classes.
 */
exports.getMyRevision = async (req, res) => {
  try {
    const User = require('../users/users.model');
    const Exam = require('../exams/exam.model');
    const ExamSubmission = require('../exams/exam-submission.model');
    const Resource = require('../resources/resources.model');

    const user = await User.findById(req.user.userId).select('metadata');
    const studentClass = user?.metadata?.studentClass || '';
    const classKey = contentKeyFor(user?.metadata);
    const instituteId = new mongoose.Types.ObjectId(String(req.user.instituteId));

    const [exams, materials, submissions] = await Promise.all([
      classKey
        ? Exam.find(revisionExamFilter(instituteId, classKey))
            .select('title settings security status totalQuestions totalMarks examType accessMode revisionClass revisionSubject revisionSection revisionChapter revisionOrder')
            .sort({ createdAt: -1 })
        : [],
      classKey
        ? Resource.find({ instituteId, isActive: true, revisionClass: classKey, type: { $ne: 'FOLDER' } })
            .select('title description type fileUrl folderPath createdAt revisionClass revisionSubject revisionSection revisionChapter revisionOrder')
            .sort({ createdAt: -1 })
        : [],
      ExamSubmission.find({ student: req.user.userId }).select('exam status score'),
    ]);

    // Paid notes are still listed, so the student sees what a plan includes.
    const { getStudentAccess } = require('../../middlewares/contentAccess.middleware');
    const locked = isPaidMaterialKey(classKey) && !(await getStudentAccess(req.user.userId)).studyMaterials;

    const data = {
      classKey,
      studentClass,
      exams: exams.map((exam) => {
        const sub = submissions.find((s) => String(s.exam) === String(exam._id));
        return { ...exam.toObject(), submissionStatus: sub ? sub.status : 'NOT_STARTED', score: sub ? sub.score : null };
      }),
      // PDFs go through our own stream endpoint, like GET /resources: it checks
      // access and keeps the storage URL private. Videos need the real URL.
      materials: materials.map((m) => {
        const doc = m.toObject();
        if (doc.type !== 'VIDEO') doc.fileUrl = `/api/v1/resources/stream/${doc._id}`;
        // The stream endpoint refuses a locked file, but a video URL opens for anyone.
        else if (locked) doc.fileUrl = '';
        doc.locked = locked;
        return doc;
      }),
    };
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
