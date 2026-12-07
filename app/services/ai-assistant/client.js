'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bot, Send, RefreshCw, Copy, ClipboardList, FileText,
  AlertTriangle, Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import { requestAiAssessment } from '@/lib/analysis/ai-provider';

const TEMPLATES = [
  { label: 'Write a formal letter', prompt: 'Write a formal letter in Bangla/English about: {{topic}}' },
  { label: 'Draft a complaint', prompt: 'Draft a complaint letter about: {{topic}}' },
  { label: 'Summarize text', prompt: 'Summarize the following text in bullet points: {{topic}}' },
  { label: 'Write a job application', prompt: 'Write a job application for: {{topic}}' },
  { label: 'Explain a document', prompt: 'Explain this document in simple terms: {{topic}}' },
];

export function AIAssistantClient({ user }) {
  const { language, toast } = useApp();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [template, setTemplate] = useState('');
  const scrollRef = useRef(null);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    const text = (template || input).trim();
    if (!text) return;
    if (template) setInput('');
    else setInput('');

    const userMsg = { id: Date.now(), role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const aiResult = await requestAiAssessment({
        text,
        language,
        context: { inputType: 'text', category: 'assistant' },
      });

      if (aiResult.status === 'available' && aiResult.assessment?.summary) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: 'assistant',
            content: aiResult.assessment.summary,
            model: aiResult.assessment.model,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: 'assistant',
            content: 'AI assistant is currently unavailable. Please try again later.',
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          content: 'Sorry, I could not process your request.',
        },
      ]);
    } finally {
      setLoading(false);
      setTemplate('');
    }
  };

  const handleTemplateSelect = (prompt) => {
    setTemplate(prompt.replace('{{topic}}', ''));
    setInput(prompt.replace('{{topic}}', ''));
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied to clipboard.', 'success');
    } catch {
      toast('Could not copy.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Career &amp; Productivity</p>
        <h1 className="section-title mt-2">AI Personal Assistant</h1>
        <p className="muted mt-2">
          AI-powered assistant for writing, planning, and everyday tasks in Bangla and English.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Templates Sidebar */}
        <div className="lg:col-span-1">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-sm font-medium">Quick Templates</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {TEMPLATES.map((tmpl, i) => (
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  onClick={() => handleTemplateSelect(tmpl.prompt)}
                  className="w-full text-left text-xs px-3 py-2"
                >
                  {tmpl.label}
                </Button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-3 flex flex-col h-[600px]">
          <Card className="flex-1 flex flex-col">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[var(--signal-safe)]" aria-hidden="true" />
                <CardTitle>Conversation</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
              {messages.length === 0 && (
                <div className="text-center py-8">
                  <Bot className="h-12 w-12 mx-auto text-inkfaint mb-3" aria-hidden="true" />
                  <p className="text-xs text-muted-foreground">
                    Start a conversation. Try: &quot;Write a leave application&quot; or &quot;Summarize this document&quot;
                  </p>
                </div>
              )}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${
                    msg.role === 'user' ? 'flex-row-reverse' : ''
                  }`}
                >
                  <div className={`max-w-[80%] p-3 rounded-lg ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-foreground'
                  }`}>
                    <p className="text-sm">{msg.content}</p>
                    {msg.model && msg.role === 'assistant' && (
                      <p className="text-[10px] text-primary/60 mt-1 font-mono">
                        {msg.model}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-3">
                  <div className="bg-secondary text-foreground p-3 rounded-lg max-w-[60%]">
                    <div className="h-3 bg-secondary/40 rounded w-1/2 mb-2" />
                    <div className="h-3 bg-secondary/40 rounded w-3/4" />
                  </div>
                </div>
              )}
            </CardContent>
            <form onSubmit={handleSend} className="border-t border-border p-4">
              <div className="relative">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your message… (Press Enter to send, Shift+Enter for newline)"
                  className="min-h-[80px] max-h-[200px] resize-none"
                  disabled={loading}
                />
                {template && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setTemplate('')}
                    className="absolute right-2 top-2 text-xs"
                  >
                    Clear
                  </Button>
                )}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <p className="text-[10px] text-inkfaint">
                  AI responses are generated by an optional provider and may not always be accurate.
                </p>
                <Button
                  type="submit"
                  disabled={loading || (!input.trim() && !template)}
                  className="h-8 px-3"
                >
                  {loading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Send className="h-3.5 w-3.5" aria-hidden="true" />}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>

      <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-3">
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-3.5 w-3.5 mt-0.5 text-amber-600" aria-hidden="true" />
          <p className="text-xs text-amber-800">
            AI assistant uses an optional external provider. Responses are suggestions only —
            always verify important information independently.
          </p>
        </div>
      </div>
    </div>
  );
}
