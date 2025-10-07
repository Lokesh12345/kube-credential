import path from "path";
import fs from "fs";

const DB_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}
const DB_FILE = path.join(DB_DIR, "verifications.json");

export type VerificationLogRow = {
  id?: number;
  credential_hash: string;
  verified_at: string;
  worker: string;
  result: string; // 'valid' or 'invalid'
};

type DatabaseStore = {
  verifications: VerificationLogRow[];
  nextId: number;
};

// Initialize database file if it doesn't exist
function initDatabase(): DatabaseStore {
  if (!fs.existsSync(DB_FILE)) {
    const initialData: DatabaseStore = { verifications: [], nextId: 1 };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }

  try {
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading database file, initializing new one:', error);
    const initialData: DatabaseStore = { verifications: [], nextId: 1 };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
}

function readDatabase(): DatabaseStore {
  try {
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return initDatabase();
  }
}

function writeDatabase(store: DatabaseStore): void {
  fs.writeFileSync(DB_FILE, JSON.stringify(store, null, 2));
}

export function logVerification(row: Omit<VerificationLogRow, 'id'>): void {
  const db = readDatabase();
  const newRow: VerificationLogRow = {
    id: db.nextId++,
    ...row
  };
  db.verifications.push(newRow);
  writeDatabase(db);
}

export function getVerificationHistory(hash: string): VerificationLogRow[] {
  const db = readDatabase();
  return db.verifications
    .filter(v => v.credential_hash === hash)
    .sort((a, b) => b.verified_at.localeCompare(a.verified_at));
}

// Initialize on module load
initDatabase();

// For quick CLI usage if needed
if (require.main === module) {
  console.log("DB file:", DB_FILE);
  process.exit(0);
}
