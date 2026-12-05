// Where a student is in the internship course (StudentProfile.internshipStatus).
//   seeking   - no approved registration form yet (still looking, or waiting for the Incharge)
//   interning - the Internship Incharge approved the registration form
//   rejected  - the Incharge rejected the registration form; the student can fix it and send it
//               again, which puts them back to "seeking" until the Incharge decides
// Only "seeking" students appear in the seeking lists and counts on every portal.
const INTERNSHIP_STATUSES = Object.freeze(['seeking', 'interning', 'rejected']);

module.exports = { INTERNSHIP_STATUSES };
