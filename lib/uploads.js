// Uploads are stored outside public/ with generated filenames and are only
// reachable through an authenticated route that checks ownership.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import * as db from './db';
import { errors } from './errors';

const DATA_DIR = process.env.SCAMSATHI_DATA_DIR || path.join(process.cwd(), '.data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const MAX_UPLOAD_BYTES = Number.parseInt(process.env.OCR_MAX_IMAGE_BYTES, 10) || 5 * 1024 * 1024;

const ALLOWED = {
  'image/png': { signature: [0x89, 0x50, 0x4e, 0x47], extension: 'png' },
  'image/jpeg': { signature: [0xff, 0xd8, 0xff], extension: 'jpg' },
  'image/webp': { signature: [0x52, 0x49, 0x46, 0x46], extension: 'webp' },
};

export function validateImage(mime, buffer) {
  const config = ALLOWED[mime];
  if (!config) throw errors.badRequest('Only PNG, JPG, JPEG and WEBP images are supported');
  if (!buffer?.length) throw errors.badRequest('The uploaded file is empty');
  if (buffer.length > MAX_UPLOAD_BYTES) throw errors.badRequest('Image exceeds the size limit');
  const header = [...buffer.subarray(0, 4)];
  if (!config.signature.every((byte, index) => header[index] === byte)) {
    throw errors.badRequest('File content does not match the declared image type');
  }
  return config.extension;
}

export async function saveUpload({ buffer, mime, userId, purpose }) {
  const extension = validateImage(mime, buffer);
  const id = db.newId();
  const filename = `${id}.${extension}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, filename), buffer, { mode: 0o600 });
  const record = await db.insertOne('uploads', {
    userId: db.toRef(userId),
    filename,
    mime,
    bytes: buffer.length,
    purpose,
    createdAt: new Date(),
  });
  return record;
}

export async function readUpload(id, user) {
  const record = await db.findOne('uploads', { _id: id });
  if (!record) throw errors.notFound();
  if (user.role !== 'admin' && String(record.userId) !== String(user.id)) throw errors.forbidden();
  if (!/^[a-f0-9]{24}\.(png|jpg|webp)$/i.test(record.filename)) throw errors.badRequest('Invalid stored filename');
  const buffer = await fs.readFile(path.join(UPLOAD_DIR, record.filename)).catch(() => null);
  if (!buffer) throw errors.notFound();
  return { record, buffer };
}

export async function deleteUpload(id, user) {
  const record = await db.findOne('uploads', { _id: id });
  if (!record) return;
  if (user.role !== 'admin' && String(record.userId) !== String(user.id)) throw errors.forbidden();
  await db.deleteOne('uploads', { _id: id });
  if (/^[a-f0-9]{24}\.(png|jpg|webp)$/i.test(record.filename)) {
    await fs.unlink(path.join(UPLOAD_DIR, record.filename)).catch(() => {});
  }
}
