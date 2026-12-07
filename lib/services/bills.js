// Bill & Expense Tracker - Authenticated service
// Users track recurring bills, due dates, and payments.

import * as db from '@/lib/db';
import { errors } from '@/lib/errors';
import { strictObject } from '@/lib/validate';
import { z } from 'zod';

export const billSchema = strictObject({
  name: z.string().trim().min(1, 'Bill name is required').max(100),
  amount: z.number().positive('Amount must be positive').max(1000000),
  category: z.enum(['utilities', 'internet', 'mobile', 'rent', 'insurance', 'loan', 'subscription', 'other']),
  dueDate: z.string().datetime('Valid due date is required'),
  provider: z.string().trim().max(100).optional(),
  dayOfMonth: z.number().min(1).max(31).optional(),
  isRecurring: z.boolean().default(true),
});

export async function listBills(userId) {
  const ownerId = await db.toRef(userId);
  return db.findMany('service_bills', {
    filter: { userId: ownerId },
    sort: { dueDate: 1 },
  });
}

export async function createBill(userId, data) {
  const ownerId = await db.toRef(userId);
  return db.insertOne('service_bills', {
    userId: ownerId,
    ...data,
    amount: Number(data.amount),
    dueDate: new Date(data.dueDate),
    isPaid: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function updateBill(userId, billId, data) {
  const ownerId = await db.toRef(userId);
  const bill = await db.findOne('service_bills', { _id: billId, userId: ownerId });
  if (!bill) throw errors.notFound();
  return db.updateOne('service_bills', { _id: billId }, {
    $set: { ...data, updatedAt: new Date() },
  });
}

export async function deleteBill(userId, billId) {
  const ownerId = await db.toRef(userId);
  const bill = await db.findOne('service_bills', { _id: billId, userId: ownerId });
  if (!bill) throw errors.notFound();
  return db.deleteOne('service_bills', { _id: billId });
}

export async function markBillPaid(userId, billId) {
  const ownerId = await db.toRef(userId);
  const bill = await db.findOne('service_bills', { _id: billId, userId: ownerId });
  if (!bill) throw errors.notFound();
  return db.updateOne('service_bills', { _id: billId }, {
    $set: { isPaid: true, paidAt: new Date(), updatedAt: new Date() },
  });
}

export async function getBillsSummary(userId) {
  const ownerId = await db.toRef(userId);
  const bills = await db.findMany('service_bills', {
    filter: { userId: ownerId },
    sort: { dueDate: 1 },
  });
  const total = bills.reduce((sum, b) => sum + (b.amount || 0), 0);
  const paid = bills.filter((b) => b.isPaid).reduce((sum, b) => sum + (b.amount || 0), 0);
  const pending = bills.filter((b) => !b.isPaid).reduce((sum, b) => sum + (b.amount || 0), 0);
  const overdue = bills.filter((b) => !b.isPaid && new Date(b.dueDate) < new Date()).length;
  const dueSoon = bills.filter((b) => {
    if (b.isPaid) return false;
    const due = new Date(b.dueDate);
    const now = new Date();
    const diffDays = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays <= 3;
  }).length;
  return { total, paid, pending, overdue, dueSoon, billCount: bills.length };
}
