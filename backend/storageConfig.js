const fs = require('fs');
const path = require('path');

const defaultDataDir = path.join(__dirname, 'data');
const defaultUploadsDir = path.join(__dirname, 'uploads');

// Point DB, JSON stores & uploads to a persistent server path via DATA_DIR / UPLOADS_DIR
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : defaultDataDir;
const uploadsDir = process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : defaultUploadsDir;

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Auto-seed initial files into a fresh external DATA_DIR / UPLOADS_DIR on first boot without overwriting existing data
function seedMissingFiles(srcDir, destDir) {
  if (path.resolve(srcDir) === path.resolve(destDir)) return;
  if (!fs.existsSync(srcDir)) return;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (entry.name.endsWith('.db-wal') || entry.name.endsWith('.db-shm') || entry.name.endsWith('.tmp')) continue;
    const srcFile = path.join(srcDir, entry.name);
    const destFile = path.join(destDir, entry.name);
    if (!fs.existsSync(destFile)) {
      fs.copyFileSync(srcFile, destFile);
    }
  }
}

seedMissingFiles(defaultDataDir, dataDir);
seedMissingFiles(defaultUploadsDir, uploadsDir);

module.exports = { dataDir, uploadsDir, defaultDataDir, defaultUploadsDir };
