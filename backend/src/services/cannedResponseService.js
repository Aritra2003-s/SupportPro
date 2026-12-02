/**
 * Canned Response Service
 * CRUD for reusable agent/admin reply templates.
 */

const CannedResponse = require('../models/CannedResponse');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../utils/constants');

const cannedResponseService = {
  async getAll(user) {
    const filter =
      user.role === ROLES.ADMIN
        ? {}
        : { $or: [{ isGlobal: true }, { createdBy: user._id }] };

    return CannedResponse.find(filter)
      .populate('category', 'name')
      .populate('createdBy', 'name')
      .sort({ title: 1 });
  },

  async create(data, user) {
    const payload = { ...data, createdBy: user._id };
    if (!payload.category) delete payload.category;
    return CannedResponse.create(payload);
  },

  async update(id, data, user) {
    const item = await CannedResponse.findById(id);
    if (!item) throw ApiError.notFound('Canned response not found.');

    if (
      user.role !== ROLES.ADMIN &&
      item.createdBy.toString() !== user._id.toString()
    ) {
      throw ApiError.forbidden('You can only edit your own canned responses.');
    }

    Object.assign(item, data);
    if (!item.category) item.category = null;
    await item.save();
    return item;
  },

  async remove(id, user) {
    const item = await CannedResponse.findById(id);
    if (!item) throw ApiError.notFound('Canned response not found.');

    if (
      user.role !== ROLES.ADMIN &&
      item.createdBy.toString() !== user._id.toString()
    ) {
      throw ApiError.forbidden('You can only delete your own canned responses.');
    }

    await item.deleteOne();
  },
};

module.exports = cannedResponseService;
