const cannedResponseService = require('../services/cannedResponseService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getAll = asyncHandler(async (req, res) => {
  const responses = await cannedResponseService.getAll(req.user);
  return ApiResponse.success(res, { responses }, 'Canned responses retrieved');
});

const create = asyncHandler(async (req, res) => {
  const response = await cannedResponseService.create(req.body, req.user);
  return ApiResponse.created(res, { response }, 'Canned response created');
});

const update = asyncHandler(async (req, res) => {
  const response = await cannedResponseService.update(
    req.params.id,
    req.body,
    req.user
  );
  return ApiResponse.success(res, { response }, 'Canned response updated');
});

const remove = asyncHandler(async (req, res) => {
  await cannedResponseService.remove(req.params.id, req.user);
  return ApiResponse.success(res, null, 'Canned response deleted');
});

module.exports = { getAll, create, update, remove };
