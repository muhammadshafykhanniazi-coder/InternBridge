# Demo accounts

Run `npm run seed:demo` to create them. The password for every account is **`Demo@12345`**.

Staff sign in on the **Staff** tab and choose the role shown. Students sign in on the **Student** tab.

## Staff (firstname.lastname@comsats.edu.pk)

| Role to choose | Who | Email |
| --- | --- | --- |
| Internship Incharge | Dr Kamran Javed | kamran.javed@comsats.edu.pk |
| Internship Committee | Ayesha Khan | ayesha.khan@comsats.edu.pk |
| Head of Department (CS) | Dr Sana Malik | sana.malik@comsats.edu.pk |
| Program Incharge (BSCS) | Dr Imran Ali | imran.ali@comsats.edu.pk |
| Program Incharge (BSSE) | Dr Nadia Aslam | nadia.aslam@comsats.edu.pk |
| Program Incharge (BAI) | Dr Saima Rehman | saima.rehman@comsats.edu.pk |
| Program Incharge (BDS) | Dr Omer Farooq | omer.farooq@comsats.edu.pk |
| Program Incharge (BCT) | Dr Bilal Haider | bilal.haider@comsats.edu.pk |
| Faculty Supervisor (BSCS) | Mr Usman Tariq | usman.tariq@comsats.edu.pk |
| Faculty Supervisor (BSCS) | Ms Hira Shah | hira.shah@comsats.edu.pk |
| Faculty Supervisor (BSSE) | Mr Faisal Iqbal | faisal.iqbal@comsats.edu.pk |
| Faculty Supervisor (BAI) | Mr Adeel Shah | adeel.shah@comsats.edu.pk |
| Faculty Supervisor (BDS) | Ms Sana Javed | sana.javed@comsats.edu.pk |
| Faculty Supervisor (BCT) | Mr Waqas Ahmed | waqas.ahmed@comsats.edu.pk |

## Students (fa24-xxx-nnn@isbstudent.comsats.edu.pk)

FA24-BCS-001 to 005, FA24-BSE-001 to 003, FA24-BAI-001 and 002, FA24-BDS-001 and 002, and FA24-BCT-001 and 002.

For example, `fa24-bcs-001@isbstudent.comsats.edu.pk`.

## Notes

- New staff accounts made on *Users > Add staff* must also be `firstname.lastname@comsats.edu.pk`. If two people share a name, add a number, for example `ali.khan2@comsats.edu.pk`. The domain comes from `STAFF_EMAIL_DOMAIN` in `server/.env`.
- Old demo staff (`incharge@`, `pi.bscs@`, `faculty1@` ...) are still in your database after an update. Run `npm run db:reset` and then `npm run seed:demo` to start clean.
- The first Incharge created by `npm run seed` (not the demo) is now `internship.incharge@comsats.edu.pk` by default (`BOOTSTRAP_INCHARGE_EMAIL`).
