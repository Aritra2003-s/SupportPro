/**
 * Report Controller
 * Handles report generation and CSV/PDF exports.
 */

const Joi = require('joi');
const reportService = require('../services/reportService');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const exportQuerySchema = Joi.object({
  format: Joi.string().valid('csv', 'pdf').default('csv'),
  limit: Joi.number().integer().min(1).max(1000).default(200),
});

const getReport = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const limit = Number(req.query.limit) || 100;
  const report = await reportService.generateReport(type, { limit });
  return ApiResponse.success(res, { report }, `${type} report generated`);
});

const exportReport = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const { error, value } = exportQuerySchema.validate(req.query);
  if (error) {
    throw ApiError.badRequest(error.details.map((d) => d.message).join(', '));
  }

  const report = await reportService.generateReport(type, { limit: value.limit });
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `supportpro-${type}-report-${dateStamp}.${value.format}`;

  if (value.format === 'pdf') {
    const pdfBuffer = await reportService.buildPdfBuffer(report);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(pdfBuffer);
  }

  const csv = reportService.buildCsv(report);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csv);
});

module.exports = {
  getReport,
  exportReport,
};
