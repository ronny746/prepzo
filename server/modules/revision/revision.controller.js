const mongoose = require('mongoose');
const { classKeyFor, revisionExamFilter } = require('./revision.classes');

/**
 * GET /revision — the signed-in student's Revision section. A FREE revision
 * test is shown to every student; a PAID one only to students of its class
 * (it still checks the plan when started). Materials follow the class.
 */
exports.getMyRevision = async (req, res) => {
  try {
    const User = require('../users/users.model');
    const Exam = require('../exams/exam.model');
    const ExamSubmission = require('../exams/exam-submission.model');
    const Resource = require('../resources/resources.model');

    const user = await User.findById(req.user.userId).select('metadata');
    const studentClass = user?.metadata?.studentClass || '';
    const classKey = classKeyFor(studentClass);
    const instituteId = new mongoose.Types.ObjectId(String(req.user.instituteId));

    const [exams, materials, submissions] = await Promise.all([
      Exam.find(revisionExamFilter(instituteId, classKey))
        .select('title settings security status totalQuestions totalMarks examType accessMode revisionClass')
        .sort({ createdAt: -1 }),
      classKey
        ? Resource.find({ instituteId, isActive: true, revisionClass: classKey, type: { $ne: 'FOLDER' } })
            .select('title description type fileUrl folderPath createdAt revisionClass')
            .sort({ createdAt: -1 })
        : [],
      ExamSubmission.find({ student: req.user.userId }).select('exam status score'),
    ]);

    const data = {
      classKey,
      studentClass,
      exams: exams.map((exam) => {
        const sub = submissions.find((s) => String(s.exam) === String(exam._id));
        return { ...exam.toObject(), submissionStatus: sub ? sub.status : 'NOT_STARTED', score: sub ? sub.score : null };
      }),
      materials,
    };
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
