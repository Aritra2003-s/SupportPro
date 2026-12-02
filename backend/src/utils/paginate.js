/**
 * Reusable Mongoose Pagination Helper
 * Optimizes queries with .lean() option, bounded limits, and parallel countDocuments.
 */

const paginate = async (
  model,
  filter = {},
  {
    page = 1,
    limit = 10,
    sort = { createdAt: -1 },
    populate = [],
    select = '',
    lean = true,
  } = {}
) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  let query = model.find(filter).sort(sort).skip(skip).limit(limitNum);

  if (select) query = query.select(select);
  if (populate.length > 0) query = query.populate(populate);
  if (lean) query = query.lean();

  const [items, total] = await Promise.all([
    query.exec(),
    model.countDocuments(filter),
  ]);

  return {
    items,
    meta: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };
};

module.exports = paginate;
