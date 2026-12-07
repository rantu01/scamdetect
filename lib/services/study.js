// Study Schedule & Exam Planner - Authenticated service
// Students plan subjects, exams, and revision schedules.

import * as db from '@/lib/db';
import { errors } from '@/lib/errors';
import { strictObject } from '@/lib/validate';
import { z } from 'zod';

export const subjectSchema = strictObject({
  name: z.string().trim().min(1, 'Subject name is required').max(100),
  examDate: z.string().datetime('Valid exam date is required'),
  dailyHours: z.number().min(0.5).max(12, 'Daily hours must be between 0.5 and 12'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});

export const topicSchema = strictObject({
  subjectId: z.string().min(1, 'Subject is required'),
  name: z.string().trim().min(1, 'Topic name is required').max(100),
  isComplete: z.boolean().default(false),
});

export async function listSubjects(userId) {
  const ownerId = await db.toRef(userId);
  return db.findMany('service_study_subjects', {
    filter: { userId: ownerId },
    sort: { examDate: 1 },
  });
}

export async function createSubject(userId, data) {
  const ownerId = await db.toRef(userId);
  return db.insertOne('service_study_subjects', {
    userId: ownerId,
    ...data,
    dailyHours: Number(data.dailyHours),
    examDate: new Date(data.examDate),
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function deleteSubject(userId, subjectId) {
  const ownerId = await db.toRef(userId);
  const subject = await db.findOne('service_study_subjects', { _id: subjectId, userId: ownerId });
  if (!subject) throw errors.notFound();
  await db.deleteOne('service_study_topics', { subjectId });
  return db.deleteOne('service_study_subjects', { _id: subjectId });
}

export async function listTopics(subjectId) {
  return db.findMany('service_study_topics', {
    filter: { subjectId },
    sort: { createdAt: 1 },
  });
}

export async function createTopic(subjectId, data) {
  return db.insertOne('service_study_topics', {
    subjectId,
    ...data,
    isComplete: data.isComplete || false,
    createdAt: new Date(),
  });
}

export async function toggleTopic(topicId, isComplete) {
  return db.updateOne('service_study_topics', { _id: topicId }, {
    $set: { isComplete, updatedAt: new Date() },
  });
}

export async function deleteTopic(topicId) {
  return db.deleteOne('service_study_topics', { _id: topicId });
}

export async function getStudySummary(userId) {
  const ownerId = await db.toRef(userId);
  const subjects = await db.findMany('service_study_subjects', {
    filter: { userId: ownerId },
    sort: { examDate: 1 },
  });
  const summary = [];
  for (const subject of subjects) {
    const topics = await db.findMany('service_study_topics', {
      filter: { subjectId: subject.id },
    });
    const completed = topics.filter((t) => t.isComplete).length;
    summary.push({
      ...subject,
      topicCount: topics.length,
      completed,
      progress: topics.length > 0 ? Math.round((completed / topics.length) * 100) : 0,
    });
  }
  const totalSubjects = subjects.length;
  const upcomingExams = subjects.filter((s) => new Date(s.examDate) >= new Date()).length;
  return { totalSubjects, upcomingExams, subjects: summary };
}
