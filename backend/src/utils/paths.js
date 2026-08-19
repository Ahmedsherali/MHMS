const path = require('path');
const fs = require('fs');

/**
 * Resolve an absolute path relative to the backend root directory.
 */
function resolveFromRoot(...segments) {
  return path.join(__dirname, '..', '..', ...segments);
}

/**
 * Ensure a directory exists, creating it recursively if needed.
 */
function ensureDir(dirPath) {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return dirPath;
  } catch (error) {
    console.error(`Failed to ensure directory exists: ${dirPath}`, error);
    throw error;
  }
}

/**
 * Initialize required runtime directories (uploads, logs).
 * In production the filesystem may be ephemeral (Render) so we treat
 * directory creation failures as non-fatal warnings instead of hard crashes.
 */
function initRuntimeDirs() {
  try {
    const uploadsDir = resolveFromRoot('uploads');
    const logsDir = resolveFromRoot('logs');
    ensureDir(uploadsDir);
    ensureDir(logsDir);
    return { uploadsDir, logsDir };
  } catch (error) {
    if (process.env.NODE_ENV === 'production') {
      console.warn('Warning: Could not initialize runtime directories (non-fatal in production):', error.message);
      return {};
    }
    console.error('Failed to initialize runtime directories:', error);
    throw error;
  }
}

module.exports = { resolveFromRoot, ensureDir, initRuntimeDirs };
