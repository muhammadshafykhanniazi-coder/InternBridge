const path = require('path');
const { DOC_RULES, STAGE_REVIEWERS } = require('../../src/constants/documents');
const { ROLES } = require('../../src/constants/roles');
const { stagesForRole } = require('../../src/services/submissionService');
const { effectiveDue } = require('../../src/services/deadlineService');
const { filePath } = require('../../src/utils/storage');
const v = require('../../src/validators/submission.validators');

describe('approval chains', () => {
  test('the intake (registration) form goes to the Internship Incharge only; the agreement goes Faculty, then the office', () => {
    expect(DOC_RULES.intake.chain).toEqual(['incharge']);
    expect(STAGE_REVIEWERS.incharge).toEqual([ROLES.INTERNSHIP_INCHARGE]);
    expect(DOC_RULES.intake.allowsFile).toBe(true);
    expect(DOC_RULES.agreement.chain).toEqual(['faculty', 'office']);
    expect(STAGE_REVIEWERS.office).toEqual(expect.arrayContaining([ROLES.INTERNSHIP_INCHARGE, ROLES.COMMITTEE]));
  });

  test('the Submission model accepts a review at every stage', () => {
    const { Submission } = require('../../src/models');
    const allowed = Submission.schema.path('reviews').schema.path('stage').enumValues;
    for (const stage of Object.keys(STAGE_REVIEWERS)) expect(allowed).toContain(stage);
  });

  test('every stage in every chain has reviewers', () => {
    for (const rules of Object.values(DOC_RULES)) {
      for (const stage of rules.chain) expect(STAGE_REVIEWERS[stage].length).toBeGreaterThan(0);
    }
  });

  test('stagesForRole', () => {
    expect(stagesForRole(ROLES.COMMITTEE)).toEqual([{ docType: 'agreement', currentStage: 1 }]);
    expect(stagesForRole(ROLES.INTERNSHIP_INCHARGE)).toEqual([
      { docType: 'intake', currentStage: 0 },
      { docType: 'agreement', currentStage: 1 },
    ]);
    // Faculty decide every document except the intake form.
    expect(stagesForRole(ROLES.FACULTY_SUPERVISOR)).toHaveLength(Object.keys(DOC_RULES).length - 1);
    expect(stagesForRole(ROLES.FACULTY_SUPERVISOR).map((p) => p.docType)).not.toContain('intake');
    expect(stagesForRole(ROLES.HOD)).toEqual([]);
    expect(stagesForRole(ROLES.STUDENT)).toEqual([]);
  });
});

describe('effectiveDue', () => {
  const dueAt = new Date('2027-01-10');
  const deadline = { dueAt, extensions: [{ student: 's1', until: new Date('2027-01-20') }, { student: 's2', until: new Date('2027-01-05') }] };

  test('no deadline means no due date', () => expect(effectiveDue(null, 's1')).toBeNull());
  test('a later extension wins', () => expect(effectiveDue(deadline, 's1')).toEqual(new Date('2027-01-20')));
  test('an earlier "extension" never shortens the deadline', () => expect(effectiveDue(deadline, 's2')).toEqual(dueAt));
  test('other students keep the deadline', () => expect(effectiveDue(deadline, 's3')).toEqual(dueAt));
});

describe('storage paths', () => {
  test('a normal key stays inside the upload folder', () => {
    expect(path.basename(filePath('abc.pdf'))).toBe('abc.pdf');
  });
  test.each(['../secret.txt', '../../etc/passwd', 'sub/../../x.pdf'])('refuses %s', (key) => {
    expect(() => filePath(key)).toThrow();
  });
});

describe('submission validators', () => {
  test('form can arrive as JSON text (multipart) or as an object', () => {
    expect(v.createSubmissionSchema.parse({ docType: 'intake', form: '{"a":1}' }).form).toEqual({ a: 1 });
    expect(v.createSubmissionSchema.parse({ docType: 'intake', form: { a: 1 } }).form).toEqual({ a: 1 });
    expect(v.createSubmissionSchema.safeParse({ docType: 'intake', form: 'not json' }).success).toBe(false);
  });

  test('reject and request_changes need a comment; approve does not', () => {
    expect(v.reviewSchema.safeParse({ decision: 'approve' }).success).toBe(true);
    expect(v.reviewSchema.safeParse({ decision: 'reject' }).success).toBe(false);
    expect(v.reviewSchema.safeParse({ decision: 'request_changes', comment: 'Fix dates' }).success).toBe(true);
  });

  test('intake end date must be after start date', () => {
    const base = {
      companyName: 'Acme',
      companyAddress: '12 Main Road',
      jobTitle: 'Intern',
      mode: 'remote',
      siteSupervisorName: 'Sara',
      siteSupervisorEmail: 'sara@acme.example',
    };
    expect(v.intakeFormSchema.safeParse({ ...base, startDate: '2027-01-10', endDate: '2027-03-10' }).success).toBe(true);
    expect(v.intakeFormSchema.safeParse({ ...base, startDate: '2027-03-10', endDate: '2027-01-10' }).success).toBe(false);
  });
});
