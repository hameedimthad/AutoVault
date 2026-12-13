const fs = require('fs');
const path = require('path');
const os = require('os');

const defaultDataDir = path.join(__dirname, 'data');
const defaultUploadsDir = path.join(__dirname, 'uploads');

function resolvePersistentDirs() {
  if (process.env.DATA_DIR || process.env.UPLOADS_DIR) {
    return {
      dataDir: process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : defaultDataDir,
      uploadsDir: process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : defaultUploadsDir,
    };
  }

  // On Linux/cPanel servers, default persistent storage outside the app code directory
  // so uploading a new deploy zip or pulling updates never overwrites the live database or media.
  if (process.platform !== 'darwin') {
    const homeDir = os.homedir();
    const persistentRoot = homeDir && homeDir !== '/' && fs.existsSync(homeDir)
      ? path.join(homeDir, 'autovault-persistent')
      : path.resolve(__dirname, '..', '..', 'autovault-persistent');
    try {
      const extData = path.join(persistentRoot, 'data');
      const extUploads = path.join(persistentRoot, 'uploads');
      fs.mkdirSync(extData, { recursive: true });
      fs.mkdirSync(extUploads, { recursive: true });
      fs.accessSync(extData, fs.constants.W_OK);
      fs.accessSync(extUploads, fs.constants.W_OK);
      return { dataDir: extData, uploadsDir: extUploads };
    } catch {
      // Fallback to in-app directories if home/parent isn't writable
    }
  }

  return { dataDir: defaultDataDir, uploadsDir: defaultUploadsDir };
}

// Point DB, JSON stores & uploads to a persistent server path via DATA_DIR / UPLOADS_DIR (or ~/autovault-persistent on Linux/cPanel)
const { dataDir, uploadsDir } = resolvePersistentDirs();

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Auto-migrate/seed initial files into an external DATA_DIR / UPLOADS_DIR once without overwriting existing data
function seedMissingFiles(srcDir, destDir) {
  if (path.resolve(srcDir) === path.resolve(destDir)) return;
  if (!fs.existsSync(srcDir)) return;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (
      entry.name.endsWith('.db-wal') ||
      entry.name.endsWith('.db-shm') ||
      entry.name.endsWith('.tmp') ||
      entry.name === '.gitkeep'
    ) {
      continue;
    }
    const srcFile = path.join(srcDir, entry.name);
    const destFile = path.join(destDir, entry.name);
    if (!fs.existsSync(destFile)) {
      fs.copyFileSync(srcFile, destFile);
      if (entry.name.endsWith('.db')) {
        for (const suffix of ['-wal', '-shm']) {
          if (fs.existsSync(`${srcFile}${suffix}`) && !fs.existsSync(`${destFile}${suffix}`)) {
            fs.copyFileSync(`${srcFile}${suffix}`, `${destFile}${suffix}`);
          }
        }
      }
    }
  }
}

seedMissingFiles(defaultDataDir, dataDir);
seedMissingFiles(defaultUploadsDir, uploadsDir);

module.exports = { dataDir, uploadsDir, defaultDataDir, defaultUploadsDir };
