const userService = require('../services/userService');
const agentService = require('../services/agentService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const listUsers = asyncHandler(async (req, res) => {
  const users = await userService.listUsers(req.query);
  return ApiResponse.success(res, { users }, 'Users retrieved');
});

const listAgents = asyncHandler(async (req, res) => {
  const agents = await agentService.listAgents(req.query);
  return ApiResponse.success(res, { agents }, 'Agents retrieved');
});

const getAgentDetails = asyncHandler(async (req, res) => {
  const data = await agentService.getAgentDetails(req.params.id);
  return ApiResponse.success(res, data, 'Agent details retrieved');
});

const createAgent = asyncHandler(async (req, res) => {
  const agent = await agentService.createAgent(req.body);
  return ApiResponse.created(res, { agent }, 'Agent created successfully');
});

const updateAgent = asyncHandler(async (req, res) => {
  const agent = await agentService.updateAgent(req.params.id, req.body);
  return ApiResponse.success(res, { agent }, 'Agent updated successfully');
});

const updateAgentAvailability = asyncHandler(async (req, res) => {
  const agent = await agentService.updateAvailability(
    req.params.id,
    req.body.agentAvailability,
    req.user
  );
  return ApiResponse.success(
    res,
    { agent },
    'Agent availability updated'
  );
});

const listCustomers = asyncHandler(async (req, res) => {
  const { customers, meta } = await userService.listCustomers(
    req.query,
    req.user
  );
  return ApiResponse.paginated(res, { customers }, meta, 'Customers retrieved');
});

const getCustomerDetails = asyncHandler(async (req, res) => {
  const data = await userService.getCustomerDetails(req.params.id, req.user);
  return ApiResponse.success(res, data, 'Customer details retrieved');
});

const createCustomer = asyncHandler(async (req, res) => {
  const customer = await userService.createCustomer(req.body);
  return ApiResponse.created(
    res,
    { customer },
    'Customer created successfully'
  );
});

const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await userService.updateCustomer(req.params.id, req.body);
  return ApiResponse.success(
    res,
    { customer },
    'Customer updated successfully'
  );
});

const deleteCustomer = asyncHandler(async (req, res) => {
  await userService.deleteCustomer(req.params.id);
  return ApiResponse.success(res, null, 'Customer deleted successfully');
});

const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body);
  return ApiResponse.created(res, { user }, 'User created successfully');
});

const toggleStatus = asyncHandler(async (req, res) => {
  const user = await userService.toggleUserStatus(req.params.id, req.user._id);
  return ApiResponse.success(res, { user }, 'User status updated');
});

module.exports = {
  listUsers,
  listAgents,
  getAgentDetails,
  createAgent,
  updateAgent,
  updateAgentAvailability,
  listCustomers,
  getCustomerDetails,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  createUser,
  toggleStatus,
};
