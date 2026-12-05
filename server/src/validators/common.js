const { z } = require('zod');
const mongoose = require('mongoose');

const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), { message: 'Must be a valid id.' });
const email = z.string().trim().toLowerCase().pipe(z.email({ message: 'Must be a valid email address.' }));
const idParams = z.object({ id: objectId });

module.exports = { z, objectId, email, idParams };
