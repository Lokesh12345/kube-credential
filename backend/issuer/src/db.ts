import path from "path";
import fs from "fs";

const DB_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}
const DB_FILE = path.join(DB_DIR, "credentials.json");

export type CredentialRow = {
  id: string;
  hash: string;
  payload: string; // JSON string
  issued_at: string;
  worker: string;
};

type DatabaseStore = {
  credentials: CredentialRow[];
};

// Initialize database file if it doesn't exist
function initDatabase(): DatabaseStore {
  if (!fs.existsSync(DB_FILE)) {
    const initialData: DatabaseStore = { credentials: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }

  try {
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading database file, initializing new one:', error);
    const initialData: DatabaseStore = { credentials: [] };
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

export function findByHash(hash: string): CredentialRow | null {
  const db = readDatabase();
  const credential = db.credentials.find(c => c.hash === hash);
  return credential || null;
}

export function insertCredential(row: CredentialRow): void {
  const db = readDatabase();
  db.credentials.push(row);
  writeDatabase(db);
}

export function getById(id: string): CredentialRow | null {
  const db = readDatabase();
  const credential = db.credentials.find(c => c.id === id);
  return credential || null;
}

export function allCredentials(): CredentialRow[] {
  const db = readDatabase();
  return db.credentials;
}

// Initialize on module load
initDatabase();

// For quick CLI usage if needed
if (require.main === module) {
  console.log("DB file:", DB_FILE);
  console.log("Existing credentials:", allCredentials());
  process.exit(0);
}
