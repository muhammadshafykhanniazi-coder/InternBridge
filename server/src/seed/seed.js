// Run with: npm run seed
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const { seedPermissionsAndRoles, seedBootstrapIncharge, seedDemoAcademics } = require('./seedCore');

async function main() {
  await connectDB(env.mongoUri);
  const rp = await seedPermissionsAndRoles();
  console.log(`Permissions: ${rp.permissions}, roles: ${rp.roles}`);

  const academics = await seedDemoAcademics();
  console.log(`Demo department ${academics.department} with programs BSCS and BSSE`);

  const incharge = await seedBootstrapIncharge({
    name: process.env.BOOTSTRAP_INCHARGE_NAME || 'Internship Incharge',
    email: process.env.BOOTSTRAP_INCHARGE_EMAIL || 'internship.incharge@comsats.edu.pk',
    password: process.env.BOOTSTRAP_INCHARGE_PASSWORD || 'ChangeMe@12345',
  });
  console.log(
    incharge.created
      ? `Created first Internship Incharge: ${incharge.email} (must change password at first login)`
      : `An Internship Incharge already exists: ${incharge.email}`
  );
  await disconnectDB();
}

main().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB();
  process.exit(1);
});
