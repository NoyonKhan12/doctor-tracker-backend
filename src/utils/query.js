const { ApiError } = require("./ApiError");

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 10;

const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  let limit = parseInt(query.limit, 10) || DEFAULT_LIMIT;
  limit = Math.min(Math.max(1, limit), MAX_LIMIT);
  return { page, limit, skip: (page - 1) * limit };
};

const parseSort = (raw, allowed) => {
  const sortParam = typeof raw === "string" ? raw.trim() : "";
  const direction = sortParam.startsWith("-") ? -1 : 1;
  const field = sortParam.replace(/^-/, "") || "createdAt";
  const fieldKey = allowed.includes(field) ? field : "createdAt";
  return { [fieldKey]: direction };
};

const parseDateRange = ({ from, to } = {}) => {
  const range = {};

  if (from) {
    const start = new Date(from);
    if (Number.isNaN(start.getTime())) {
      throw ApiError.badRequest("Invalid 'from' date", { from: "Invalid date" });
    }
    range.$gte = start;
  }

  if (to) {
    let end = new Date(to);
    if (Number.isNaN(end.getTime())) {
      throw ApiError.badRequest("Invalid 'to' date", { to: "Invalid date" });
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(to.trim())) {
      end = new Date(end.getTime() + 24 * 60 * 60 * 1000 - 1);
    }
    range.$lte = end;
  }

  return Object.keys(range).length ? range : null;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildSearch = (raw, fields) => {
  const search = typeof raw === "string" ? raw.trim() : "";
  if (!search) return null;

  const tokens = [...new Set(search.split(/\s+/).filter(Boolean))].slice(0, 6);
  if (tokens.length === 0) return null;

  return {
    $and: tokens.map((token) => {
      const pattern = new RegExp(escapeRegex(token), "i");
      return { $or: fields.map((field) => ({ [field]: pattern })) };
    }),
  };
};

module.exports = {
  parsePagination,
  parseSort,
  parseDateRange,
  buildSearch,
};
