// Makes a tiny zip with the given parts, enough to pass for a Word file.
import { crc32 } from "node:zlib";
export function officeFile(...names) {
  const files = [],
    index = [];
  let at = 0;
  for (const name of names) {
    const key = Buffer.from(name),
      data = Buffer.from("<xml/>"),
      local = Buffer.alloc(30),
      entry = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc32(data), 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(key.length, 26);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt32LE(crc32(data), 16);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(key.length, 28);
    entry.writeUInt32LE(at, 42);
    files.push(local, key, data);
    index.push(entry, key);
    at += 30 + key.length + data.length;
  }
  const list = Buffer.concat(index),
    end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(names.length, 8);
  end.writeUInt16LE(names.length, 10);
  end.writeUInt32LE(list.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...files, list, end]);
}
export const wordFile = () =>
  officeFile("[Content_Types].xml", "word/document.xml");
