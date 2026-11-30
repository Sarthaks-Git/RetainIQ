// Load seed/scored_customers.json (written by ml-service/score_all.py) into MongoDB.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mongoose from 'mongoose';
import { Customer } from './models/Customer.js';
import { Setting } from './models/Setting.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(here, '../../seed/scored_customers.json');
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/retainiq';

const { config, customers } = JSON.parse(await readFile(file, 'utf8'));
await mongoose.connect(MONGO_URI);
await Customer.deleteMany({});
await Customer.insertMany(customers, { ordered: false });
await Customer.syncIndexes();
await Setting.updateOne({ key: 'pipeline_config' }, { value: config, updatedAt: new Date() }, { upsert: true });
console.log(`Seeded ${customers.length} customers into ${MONGO_URI}`);
await mongoose.disconnect();
