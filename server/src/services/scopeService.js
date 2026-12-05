// The scope engine: turns "who is logged in" into a MongoDB filter that only
// matches records that person may see. Every list and detail query on student
// or faculty data is combined with this filter, so out-of-scope records are
// never loaded from the database in the first place.
const { Committee, SupervisorAssignment } = require('../models');

// A filter that matches nothing. Used whenever the scope cannot be worked out
// (deny by default): a Program Incharge with no program sees no students.
const MATCH_NOTHING = Object.freeze({ _id: { $in: [] } });

// Step 1 (needs the database): collect the IDs each scope type depends on.
async function resolveScopeContext(user) {
  const ctx = {
    userId: user._id,
    program: user.program || null,
    department: user.department || null,
    departments: user.departments || [],
    committeePrograms: [],
    assignedStudentIds: [],
  };
  const scopeType = user.role.scopeType;

  if (scopeType === 'committee_programs') {
    const committees = await Committee.find({ members: user._id, isActive: true }).select('programs');
    const ids = new Map();
    committees.forEach((c) => c.programs.forEach((p) => ids.set(String(p), p)));
    ctx.committeePrograms = [...ids.values()];
  }

  if (scopeType === 'assigned') {
    ctx.assignedStudentIds = await SupervisorAssignment.find({ faculty: user._id, isActive: true }).distinct('student');
  }

  return ctx;
}

// Step 2 (pure, easy to unit test): scope type + context -> filter on StudentProfile.
function studentFilterFor(scopeType, ctx) {
  switch (scopeType) {
    case 'own':
      return { user: ctx.userId };
    case 'committee_programs':
      return ctx.committeePrograms.length ? { program: { $in: ctx.committeePrograms } } : MATCH_NOTHING;
    case 'all':
      // An empty departments list means "every department".
      return ctx.departments.length ? { department: { $in: ctx.departments } } : {};
    case 'program':
      return ctx.program ? { program: ctx.program } : MATCH_NOTHING;
    case 'department':
      return ctx.department ? { department: ctx.department } : MATCH_NOTHING;
    case 'assigned':
      return ctx.assignedStudentIds.length ? { _id: { $in: ctx.assignedStudentIds } } : MATCH_NOTHING;
    default:
      return MATCH_NOTHING; // 'token' and anything unknown
  }
}

// Same idea for FacultyProfile (Program Incharge and HOD browse faculty).
function facultyFilterFor(scopeType, ctx) {
  switch (scopeType) {
    case 'all':
      return ctx.departments.length ? { department: { $in: ctx.departments } } : {};
    case 'program':
      return ctx.program ? { program: ctx.program } : MATCH_NOTHING;
    case 'department':
      return ctx.department ? { department: ctx.department } : MATCH_NOTHING;
    case 'committee_programs':
      return ctx.committeePrograms.length ? { program: { $in: ctx.committeePrograms } } : MATCH_NOTHING;
    case 'assigned':
      return { user: ctx.userId }; // a faculty member sees only their own faculty profile
    default:
      return MATCH_NOTHING;
  }
}

async function buildScope(user) {
  const type = user.role.scopeType;
  const ctx = await resolveScopeContext(user);
  return { type, ctx, studentFilter: studentFilterFor(type, ctx), facultyFilter: facultyFilterFor(type, ctx) };
}

// Combines the scope with filters the user asked for. $and means the user's
// filters can only narrow the result, never widen it past the scope.
function withinScope(scopeFilter, userFilter = {}) {
  const parts = [scopeFilter, userFilter].filter((f) => Object.keys(f).length > 0);
  if (parts.length === 0) return {};
  if (parts.length === 1) return parts[0];
  return { $and: parts };
}

module.exports = { buildScope, resolveScopeContext, studentFilterFor, facultyFilterFor, withinScope, MATCH_NOTHING };
