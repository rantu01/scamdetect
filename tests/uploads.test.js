import { beforeEach, describe, expect, it, vi } from 'vitest';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import * as db from '@/lib/db';
import {
  validateImage,
  saveUpload,
  readUpload,
  deleteUpload,
  MAX_UPLOAD_BYTES,
  MAX_IMAGE_DIMENSION,
} from '@/lib/uploads';

// vi.mock is hoisted: sharp is replaced by a fake that parses PNG dimensions
// from the IHDR chunk, so the module under test exercises real limit logic
// without the native libvips binding (unavailable on this runtime).
vi.mock('sharp', () => {
  const chain = {
    rotate: vi.fn(() => chain),
    resize: vi.fn(() => chain),
    toBuffer: vi.fn(() => Promise.resolve(inputBuffer)),
  };
  let inputBuffer = Buffer.alloc(0);
  return {
    default: vi.fn((input) => {
      inputBuffer = input;
      const width = input.readUInt32BE(16);
      const height = input.readUInt32BE(20);
      return {
        metadata: vi.fn(() => Promise.resolve({ width, height, format: 'png' })),
        rotate: () => chain,
        resize: () => chain,
        toBuffer: () => Promise.resolve(inputBuffer),
      };
    }),
  };
});

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), data])));
  return Buffer.concat([len, Buffer.from(type), data, crc]);
}
// Minimal valid PNG encoder: no sharp dependency, decodable end-to-end.
function pngBuffer(width = 10, height = 10, color = { r: 255, g: 0, b: 0 }) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  const scanline = Buffer.alloc(width * height * 3, 0);
  for (let i = 0; i < width * height * 3; i += 3) {
    scanline[i] = color.r; scanline[i + 1] = color.g; scanline[i + 2] = color.b;
  }
  const idat = Buffer.concat([Buffer.from([0]), scanline]);
  const zlib = require('node:zlib');
  return Buffer.concat([signature, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(idat)), chunk('IEND', Buffer.alloc(0))]);
}

const user = { role: 'user', id: 'a'.repeat(24) };
const otherUser = { role: 'user', id: 'b'.repeat(24) };
const admin = { role: 'admin', id: 'c'.repeat(24) };

beforeEach(async () => {
  await db.resetDevelopmentStore();
});

async function expectBadRequest(promise, message) {
  let caught;
  try {
    await promise;
  } catch (error) {
    caught = error;
  }
  // `message` is non-enumerable on ApiError, assert it separately.
  expect(caught).toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
  expect(caught.message).toBe(message);
}
function expectSyncBadRequest(fn, message) {
  let caught;
  try {
    fn();
  } catch (error) {
    caught = error;
  }
  expect(caught).toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
  expect(caught.message).toBe(message);
}

describe('validateImage', () => {
  it('accepts a valid PNG buffer', async () => {
    const extension = validateImage('image/png', pngBuffer());
    expect(extension).toBe('png');
  });

  it('rejects empty, oversized and wrong-type files', () => {
    expectSyncBadRequest(() => validateImage('image/png', Buffer.alloc(0)), 'The uploaded file is empty');
    expectSyncBadRequest(
      () => validateImage('image/png', Buffer.alloc(MAX_UPLOAD_BYTES + 1)),
      'Image exceeds the size limit',
    );
    expectSyncBadRequest(
      () => validateImage('image/png', Buffer.from([0x89, 0x50, 0x4e, 0x48, 0x00, 0x00])),
      'File content does not match the declared image type',
    );
    expectSyncBadRequest(() => validateImage('image/tiff', Buffer.from('hello')), 'Only PNG, JPG, JPEG and WEBP images are supported');
    expectSyncBadRequest(() => validateImage('text/plain', Buffer.from('hello')), 'Only PNG, JPG, JPEG and WEBP images are supported');
    // A file whose magic bytes match the declared type is accepted.
    expect(validateImage('image/webp', Buffer.from([0x52, 0x49, 0x46, 0x46]))).toBe('webp');
  });
});

describe('saveUpload / readUpload', () => {
  it('stores a sanitized copy and serves it to the owner', async () => {
    const buffer = pngBuffer();
    const upload = await saveUpload({ buffer, mime: 'image/png', userId: user.id, purpose: 'evidence' });
    expect(upload.filename).toMatch(/^[a-f0-9]{24}\.png$/);
    expect(upload.bytes).toBeLessThanOrEqual(MAX_UPLOAD_BYTES);

    const { record, buffer: stored } = await readUpload(upload.id, user);
    expect(record.mime).toBe('image/png');
    expect(stored).toEqual(buffer); // fake re-encode returns the input bytes

    const dataDir = process.env.SCAMSATHI_DATA_DIR || path.join(process.cwd(), '.data');
    const onDisk = await fs.readFile(path.join(dataDir, 'uploads', upload.filename));
    expect(onDisk).toEqual(buffer);
  });

  it('rejects cross-user access and allows admins', async () => {
    const upload = await saveUpload({ buffer: pngBuffer(), mime: 'image/png', userId: user.id, purpose: 'evidence' });
    await expect(readUpload(upload.id, otherUser)).rejects.toMatchObject({ status: 403 });
    const { record } = await readUpload(upload.id, admin);
    expect(record.id).toBe(upload.id);
  });

  it('deletes the file and record', async () => {
    const upload = await saveUpload({ buffer: pngBuffer(), mime: 'image/png', userId: user.id, purpose: 'evidence' });
    await deleteUpload(upload.id, user);
    await expect(readUpload(upload.id, user)).rejects.toMatchObject({ status: 404 });
  });
});

describe('image limits', () => {
  it('rejects oversized dimensions before storage', async () => {
    const bomb = pngBuffer(MAX_IMAGE_DIMENSION + 1, 10);
    await expectBadRequest(
      saveUpload({ buffer: bomb, mime: 'image/png', userId: user.id, purpose: 'evidence' }),
      `Image dimensions exceed the ${MAX_IMAGE_DIMENSION}px limit`,
    );
  });

  it('reports configured limits', () => {
    expect(MAX_UPLOAD_BYTES).toBeGreaterThan(0);
    expect(MAX_IMAGE_DIMENSION).toBe(4096);
  });
});
