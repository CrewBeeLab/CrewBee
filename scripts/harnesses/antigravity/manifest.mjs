export const officialSchema = 'https://antigravity.google/schemas/v1/plugin.json';
export const logoPath = 'assets/logo.png';

// This is the subset produced by CrewBee, with stronger release constraints
// than the host's permissive local schema. agy supplies the native check.
const keys = new Set(['$schema', 'name', 'displayName', 'version', 'description', 'license',
  'suggestedPrompts', 'logo', 'author', 'homepage', 'repository']);
export const semverPattern = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-(?:0|[1-9]\d*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*))*)?$/;
export const solidText = value => typeof value === 'string' && /\S/.test(value) && !/[\u0000-\u001F\u007F]/u.test(value);

export function publicHttps(value) {
  if (!solidText(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash &&
      url.hostname.includes('.') && !url.hostname.endsWith('.localhost');
  } catch { return false; }
}

export function validateManifest(manifest) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest) ||
      Object.keys(manifest).some(key => !keys.has(key))) throw new Error('Invalid CrewBee plugin manifest keys.');
  if (manifest.$schema !== officialSchema || typeof manifest.name !== 'string' ||
      !/^crewbee-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(manifest.name) ||
      typeof manifest.version !== 'string' || !semverPattern.test(manifest.version) ||
      !solidText(manifest.displayName) || !solidText(manifest.description) || manifest.license !== 'MIT' ||
      /^(antigravity|gemini|claude|cursor)\b/i.test(manifest.displayName) ||
      !Array.isArray(manifest.suggestedPrompts) || manifest.suggestedPrompts.length < 1 ||
      manifest.suggestedPrompts.length > 3 || !manifest.suggestedPrompts.every(solidText)) {
    throw new Error('Invalid CrewBee plugin manifest identity, description, version, license or prompts.');
  }
  if (manifest.logo !== undefined && manifest.logo !== logoPath) throw new Error('Unexpected bundled logo path.');
  if (manifest.author !== undefined && !solidText(manifest.author)) throw new Error('Invalid plugin author.');
  for (const key of ['homepage', 'repository']) {
    if (manifest[key] !== undefined && !publicHttps(manifest[key])) throw new Error(`Invalid plugin ${key} URL.`);
  }
}

export function validateLogo(bytes) {
  const png = Buffer.from('89504e470d0a1a0a', 'hex');
  if (bytes.length < 45 || !bytes.subarray(0, 8).equals(png) || bytes.readUInt32BE(8) !== 13 ||
      bytes.toString('ascii', 12, 16) !== 'IHDR' || bytes.toString('ascii', bytes.length - 8, bytes.length - 4) !== 'IEND') {
    throw new Error('Bundled logo must be a PNG with IHDR and IEND.');
  }
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  if (width !== height || width < 128) throw new Error('Bundled logo must be square and at least 128px.');
  return { width, height };
}
