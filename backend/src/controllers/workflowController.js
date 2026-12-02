const workflowService = require('../services/workflowService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getWorkflows = asyncHandler(async (req, res) => {
  const workflows = await workflowService.getWorkflows();
  return ApiResponse.success(res, { workflows }, 'Workflows retrieved');
});

const createWorkflow = asyncHandler(async (req, res) => {
  const workflow = await workflowService.createWorkflow(req.body);
  return ApiResponse.created(res, { workflow }, 'Workflow rule created');
});

const updateWorkflow = asyncHandler(async (req, res) => {
  const workflow = await workflowService.updateWorkflow(
    req.params.id,
    req.body
  );
  return ApiResponse.success(res, { workflow }, 'Workflow rule updated');
});

const toggleWorkflow = asyncHandler(async (req, res) => {
  const workflow = await workflowService.toggleWorkflow(req.params.id);
  return ApiResponse.success(res, { workflow }, 'Workflow status toggled');
});

const deleteWorkflow = asyncHandler(async (req, res) => {
  await workflowService.deleteWorkflow(req.params.id);
  return ApiResponse.success(res, null, 'Workflow rule deleted');
});

const getWorkflowLogs = asyncHandler(async (req, res) => {
  const logs = await workflowService.getWorkflowLogs();
  return ApiResponse.success(res, { logs }, 'Workflow logs retrieved');
});

module.exports = {
  getWorkflows,
  createWorkflow,
  updateWorkflow,
  toggleWorkflow,
  deleteWorkflow,
  getWorkflowLogs,
};
