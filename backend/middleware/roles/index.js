/**
 * Role-based middleware exports
 * Centralized export for all role middleware
 */

const adminOnly = require('./adminOnly');
const employeeOnly = require('./employeeOnly');

module.exports = {
  adminOnly,
  employeeOnly
};
