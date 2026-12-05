// Staff roles: used by the Staff tab of the login page and by the "Add staff" form.
// needs = which extra field the account needs when it is created.
export const STAFF_ROLES = [
  { code: 'faculty_supervisor', label: 'Faculty Supervisor', needs: 'program' },
  { code: 'program_incharge', label: 'Program Incharge', needs: 'program' },
  { code: 'hod', label: 'Head of Department', needs: 'department' },
  { code: 'committee', label: 'Internship Committee', needs: null },
  { code: 'internship_incharge', label: 'Internship Incharge', needs: null },
];
