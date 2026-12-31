// Unpacks a zip file that is already in memory. Node has no function for it.
const fs = require("node:fs/promises");
const path = require("node:path");
const { promisify } = require("node:util");
const inflate = promisify(require("node:zlib").inflateRaw);

const END = 0x06054b50;
const ENTRY = 0x02014b50;

/**
 * @param {Buffer} zip
 * @param {string} folder where the files go
 */
async function unzip(zip, folder) {
  const root = path.resolve(folder);
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== END) end--;
  if (end < 0) throw new Error("That is not a zip file");

  let at = zip.readUInt32LE(end + 16);
  for (let left = zip.readUInt16LE(end + 10); left > 0; left--) {
    if (zip.readUInt32LE(at) !== ENTRY) throw new Error("The zip file is damaged");
    const method = zip.readUInt16LE(at + 10);
    const packed = zip.readUInt32LE(at + 20);
    const size = zip.readUInt32LE(at + 24);
    const nameLength = zip.readUInt16LE(at + 28);
    const mode = (zip.readUInt32LE(at + 38) >>> 16) & 0o777;
    const header = zip.readUInt32LE(at + 42);
    const name = zip.toString("utf8", at + 46, at + 46 + nameLength);
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);

    const target = path.resolve(root, name);
    if (target !== root && !target.startsWith(root + path.sep)) throw new Error("The zip file has a file outside its folder");
    if (name.endsWith("/")) {
      await fs.mkdir(target, { recursive: true });
      continue;
    }
    if (method !== 0 && method !== 8) throw new Error("The zip file is packed in a way that I do not know");
    const start = header + 30 + zip.readUInt16LE(header + 26) + zip.readUInt16LE(header + 28);
    const part = zip.subarray(start, start + packed);
    const data = method === 8 ? await inflate(part) : part;
    if (data.length !== size) throw new Error("The zip file is damaged");
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, data, { mode: mode || 0o644 });
  }
}

module.exports = unzip;
