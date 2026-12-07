'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  GraduationCap, Plus, Trash2, Edit3, RefreshCw, BookOpen,
  Clock, CheckCircle2, AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import {
  listSubjects, createSubject, deleteSubject, listTopics, createTopic,
  toggleTopic, deleteTopic, getStudySummary,
} from '@/lib/service-client';

const PRIORITY_LABELS = {
  low: { label: 'Low', color: 'bg-muted text-muted-foreground' },
  medium: { label: 'Medium', color: 'bg-blue-50 text-blue-700 border-blue-100' },
  high: { label: 'High', color: 'bg-destructive/10 text-destructive border-destructive/20' },
};

export function StudyPlannerClient({ user }) {
  const { toast } = useApp();
  const [subjects, setSubjects] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [activeSubjectId, setActiveSubjectId] = useState(null);
  const [topics, setTopics] = useState([]);
  const [form, setForm] = useState({
    name: '',
    examDate: '',
    dailyHours: '2',
    priority: 'medium',
  });
  const [topicForm, setTopicForm] = useState({ subjectId: '', name: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [items, sum] = await Promise.all([
        listSubjects(user.id),
        getStudySummary(user.id),
      ]);
      setSubjects(Array.isArray(items) ? items : []);
      setSummary(sum ?? null);
    } catch {
      toast('Failed to load subjects.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user.id, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [items, sum] = await Promise.all([
          listSubjects(user.id),
          getStudySummary(user.id),
        ]);
        if (!active) return;
        setSubjects(Array.isArray(items) ? items : []);
        setSummary(sum ?? null);
      } catch {
        if (active) toast('Failed to load subjects.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => { active = false; };
  }, [user.id, toast]);

  useEffect(() => {
    let active = true;
    async function fetchTopics() {
      if (!activeSubjectId) {
        setTopics([]);
        return;
      }
      try {
        const items = await listTopics(activeSubjectId);
        if (active) setTopics(Array.isArray(items) ? items : []);
      } catch {
        if (active) setTopics([]);
      }
    }
    fetchTopics();
    return () => { active = false; };
  }, [activeSubjectId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        // Update not implemented in this version; delete and recreate would lose topics
        toast('Use delete and re-add to modify.', 'warning');
      } else {
        await createSubject(user.id, {
          name: form.name,
          examDate: new Date(form.examDate).toISOString(),
          dailyHours: Number(form.dailyHours),
          priority: form.priority,
        });
        toast('Subject created.', 'success');
      }
      setOpen(false);
      setEditingId(null);
      setForm({ name: '', examDate: '', dailyHours: '2', priority: 'medium' });
      await loadData();
    } catch {
      toast('Failed to save subject.', 'error');
    }
  };

  const handleDeleteSubject = async (id) => {
    if (!window.confirm('Delete this subject and all its topics?')) return;
    try {
      await deleteSubject(user.id, id);
      toast('Subject deleted.', 'success');
      if (activeSubjectId === id) {
        setActiveSubjectId(null);
        setTopics([]);
      }
      await loadData();
    } catch {
      toast('Failed to delete subject.', 'error');
    }
  };

  const handleAddTopic = async (e) => {
    e.preventDefault();
    const targetSubjectId = topicForm.subjectId || activeSubjectId;
    if (!topicForm.name.trim() || !targetSubjectId) return;
    try {
      await createTopic(targetSubjectId, { name: topicForm.name });
      setTopicForm({ subjectId: targetSubjectId, name: '' });
      const updatedTopics = await listTopics(targetSubjectId);
      setTopics(Array.isArray(updatedTopics) ? updatedTopics : []);
      await loadData();
    } catch {
      toast('Failed to add topic.', 'error');
    }
  };

  const handleToggleTopic = async (id, isComplete) => {
    try {
      await toggleTopic(id, !isComplete);
      if (activeSubjectId) {
        const updatedTopics = await listTopics(activeSubjectId);
        setTopics(Array.isArray(updatedTopics) ? updatedTopics : []);
      }
      await loadData();
    } catch {
      toast('Failed to update topic.', 'error');
    }
  };

  const handleDeleteTopic = async (id) => {
    try {
      await deleteTopic(id);
      if (activeSubjectId) {
        const updatedTopics = await listTopics(activeSubjectId);
        setTopics(Array.isArray(updatedTopics) ? updatedTopics : []);
      }
      await loadData();
    } catch {
      toast('Failed to delete topic.', 'error');
    }
  };

  const activeSubject = subjects.find((s) => s.id === activeSubjectId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="eyebrow">Career &amp; Productivity</p>
          <h1 className="section-title mt-2">Study Schedule Planner</h1>
          <p className="muted mt-2">
            Plan exam preparation with personalized study schedules and topic tracking.
          </p>
        </div>
        <Button onClick={() => setOpen(true)} className="lg:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Subject
        </Button>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Subjects" value={summary.totalSubjects} icon={<GraduationCap className="h-5 w-5" />} />
          <StatCard label="Upcoming Exams" value={summary.upcomingExams} icon={<Clock className="h-5 w-5" />} />
          <StatCard
            label="Progress"
            value={Math.round((summary.subjects || []).reduce((a, b) => a + b.progress, 0) / Math.max((summary.subjects || []).length, 1)) || 0}
            suffix="%"
            icon={<BookOpen className="h-5 w-5" />}
          />
          <StatCard label="Total Topics" value={(summary.subjects || []).reduce((a, b) => a + b.topicCount, 0)} icon={<CheckCircle2 className="h-5 w-5" />} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card className="panel-hover h-full">
            <CardHeader>
              <CardTitle className="text-sm font-medium">Subjects</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {loading ? (
                <div className="h-48 flex flex-col items-center justify-center">
                  <RefreshCw className="h-6 w-6 animate-spin" aria-hidden="true" />
                </div>
              ) : subjects.length === 0 ? (
                <div className="p-4 text-center">
                  <p className="text-xs text-muted-foreground">No subjects yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {subjects.map((subject) => (
                    <Button
                      key={subject.id}
                      onClick={() => {
                        setActiveSubjectId(subject.id);
                        setTopicForm((prev) => ({ ...prev, subjectId: subject.id }));
                      }}
                      variant={activeSubjectId === subject.id ? 'default' : 'ghost'}
                      className="w-full text-left text-sm py-2"
                    >
                      {subject.name}
                      <span className="ml-auto text-[10px] text-inkfaint">
                        {new Date(subject.examDate).toISOString().slice(0, 10)}
                      </span>
                    </Button>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setOpen(true)}
                    className="w-full mt-2 text-xs"
                  >
                    + Add Subject
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          {activeSubject ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">{activeSubject.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    Exam: {new Date(activeSubject.examDate).toISOString().slice(0, 10)} · Daily: {activeSubject.dailyHours} hrs · Priority: {PRIORITY_LABELS[activeSubject.priority].label}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteSubject(activeSubject.id)}
                  >
                    Delete
                  </Button>
                </div>
              </div>

              <ProgressCard topics={topics} />

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium">Topics</h3>
                  <Button variant="outline" size="sm" onClick={() => setTopicForm({ subjectId: activeSubject.id, name: '' })}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>

                {topics.length === 0 ? (
                  <div className="text-center py-4 text-xs text-muted-foreground">
                    No topics yet. Add your first topic.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {topics.map((topic) => (
                      <div
                        key={topic.id}
                        className={`flex items-center justify-between p-3 rounded-lg border border-border ${topic.isComplete ? 'bg-emerald-50/50' : 'bg-secondary/40'}`}
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="checkbox"
                            checked={topic.isComplete}
                            onChange={() => handleToggleTopic(topic.id, topic.isComplete)}
                            className="accent-primary"
                          />
                          <span className={`${topic.isComplete ? 'line-through text-muted-foreground' : 'text-foreground'} text-sm`}>
                            {topic.name}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteTopic(topic.id)}
                          className="h-7 px-2 text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleAddTopic} className="space-y-2 mt-4">
                  <div className="flex gap-2">
                    <Input
                      value={topicForm.name}
                      onChange={(e) => setTopicForm({ ...topicForm, name: e.target.value })}
                      placeholder="Topic name…"
                      className="flex-1"
                    />
                    <Button type="submit" size="sm" disabled={!topicForm.name.trim()}>
                      Add
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-96 text-center">
              <GraduationCap className="h-12 w-12 text-inkfaint mb-3" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">Select a subject to plan topics</p>
            </div>
          )}
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Subject</DialogTitle>
            <DialogDescription>
              Add a subject with exam date and daily study hours.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Subject Name</label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Mathematics"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Exam Date</label>
              <Input
                type="datetime-local"
                required
                value={form.examDate}
                onChange={(e) => setForm({ ...form, examDate: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Daily Study Hours</label>
              <Input
                type="number"
                min="0.5"
                max="12"
                step="0.5"
                value={form.dailyHours}
                onChange={(e) => setForm({ ...form, dailyHours: e.target.value })}
                placeholder="2"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
              >
                {Object.entries(PRIORITY_LABELS).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
              </select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Subject</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ label, value, suffix, icon }) {
  return (
    <Card className="panel-hover">
      <CardHeader className="pb-1">
        <CardTitle className="font-mono text-3xl font-semibold tnum">{value}{suffix || ''}</CardTitle>
      </CardHeader>
      <CardContent className="flex items-center gap-2">
        {icon}
        <p className="muted text-xs">{label}</p>
      </CardContent>
    </Card>
  );
}

function ProgressCard({ topics = [] }) {
  const completed = topics.filter((t) => t.isComplete).length;
  const progress = topics.length > 0 ? Math.round((completed / topics.length) * 100) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Topic Progress</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-2 mb-3">
          <span className="font-mono text-2xl font-bold">{progress}%</span>
          <span className="text-xs text-muted-foreground">{completed}/{topics.length} topics</span>
        </div>
        <div className="w-full bg-secondary/30 rounded-full h-3">
          <div
            className="h-3 rounded-full bg-primary transition-all duration-500"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </CardContent>
    </Card>
  );
}
