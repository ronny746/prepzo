const Joi = require('joi');

exports.createResourceSchema = Joi.object({
  batchId: Joi.string().allow('', null).optional(),
  batchIds: Joi.array().items(Joi.string().allow('', null)).optional(),
  courseIds: Joi.array().items(Joi.string().allow('', null)).optional(),
  isBankMaterial: Joi.boolean().optional(),
  unlockedBatches: Joi.array().items(Joi.string().allow('', null)).optional(),
  subjectId: Joi.string().allow('', null).optional(),
  title: Joi.string().required(),
  description: Joi.string().allow('', null).optional(),
  type: Joi.string().valid('NOTES', 'PAST_PAPER', 'VIDEO', 'SYLLABUS', 'FOLDER').required(),
  fileUrl: Joi.string().uri().when('type', {
    is: 'FOLDER',
    then: Joi.optional().allow('', null),
    otherwise: Joi.required()
  }),
  folderPath: Joi.string().allow('', null).optional(),
  revisionClass: Joi.string().valid('CLASS_10', 'CLASS_11', 'CLASS_12', 'DROPPER').allow('', null).optional(),
  revisionSubject: Joi.string().valid('MATHS', 'SCIENCE', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY').allow('', null).optional()
});
