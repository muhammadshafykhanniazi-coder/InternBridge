// Makes the Excel files for bulk student upload:
//   public/students-template.xlsx   (downloaded from the Users -> Bulk upload tab)
//   ../docs/samples/students-sample.xlsx  (10 example students for the demo / viva)
// Run: node scripts/make-excel-templates.mjs
import writeXlsxFile from 'write-excel-file/node';

const HEADER = ['name', 'email', 'regNo', 'program', 'semester', 'section'].map((value) => ({ value, fontWeight: 'bold' }));
const columns = [{ width: 24 }, { width: 34 }, { width: 16 }, { width: 10 }, { width: 10 }, { width: 9 }];
const DOMAIN = 'isbstudent.comsats.edu.pk';

const row = (name, local, program, section) => [
  { value: name },
  { value: `${local}@${DOMAIN}` },
  { value: local.toUpperCase() },
  { value: program },
  { value: 7, type: Number },
  { value: section },
];

await writeXlsxFile([HEADER, row('Ali Raza', 'fa24-bcs-101', 'BSCS', 'A')], { columns, sheet: 'Students' }).toFile('public/students-template.xlsx');

const sample = [
  row('Ahmad Shahzad', 'fa24-bcs-101', 'BSCS', 'A'),
  row('Sadia Noreen', 'fa24-bcs-102', 'BSCS', 'A'),
  row('Kashif Mehmood', 'fa24-bse-101', 'BSSE', 'A'),
  row('Rabia Anwar', 'fa24-bse-102', 'BSSE', 'B'),
  row('Talha Yousaf', 'fa24-bai-101', 'BAI', 'A'),
  row('Amna Riaz', 'fa24-bai-102', 'BAI', 'A'),
  row('Junaid Akhtar', 'fa24-bds-101', 'BDS', 'A'),
  row('Saba Kanwal', 'fa24-bds-102', 'BDS', 'A'),
  row('Usman Ghani', 'fa24-bct-101', 'BCT', 'A'),
  row('Hira Batool', 'fa24-bct-102', 'BCT', 'A'),
];
await writeXlsxFile([HEADER, ...sample], { columns, sheet: 'Students' }).toFile('../docs/samples/students-sample.xlsx');
console.log('Wrote public/students-template.xlsx and docs/samples/students-sample.xlsx');
