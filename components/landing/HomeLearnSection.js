'use client';

import Link from 'next/link';
import { ArrowRight, GraduationCap } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { safetyArticles } from '@/data/safety-articles';
import { useApp } from '@/components/providers/AppProvider';

const GROUPS = [
  { id: 'all', labelEn: 'All guides', labelBn: 'সব নির্দেশিকা', filter: () => true },
  {
    id: 'phishing',
    labelEn: 'Phishing & jobs',
    labelBn: 'ফিশিং ও চাকরি',
    filter: (a) => ['phishing', 'fake_job_offer', 'social_engineering', 'impersonation'].includes(a.category),
  },
  {
    id: 'money',
    labelEn: 'OTP, banking & shopping',
    labelBn: 'ওটিপি ও ব্যাংকিং',
    filter: (a) => ['otp_theft', 'financial_fraud', 'investment_scam', 'fake_ecommerce'].includes(a.category),
  },
];

export function HomeLearnSection() {
  const { language } = useApp();

  return (
    <Tabs defaultValue="all" className="mt-8 w-full">
      <TabsList className="h-auto flex-wrap bg-secondary p-1">
        {GROUPS.map((group) => (
          <TabsTrigger key={group.id} value={group.id} className="min-h-9 px-3.5 py-1.5 text-xs sm:text-sm">
            {language === 'bn' ? group.labelBn : group.labelEn}
          </TabsTrigger>
        ))}
      </TabsList>

      {GROUPS.map((group) => {
        const list = safetyArticles.filter(group.filter).slice(0, 6);
        return (
          <TabsContent key={group.id} value={group.id} className="mt-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((article) => (
                <Link key={article.slug} href={`/learn/${article.slug}`} className="group block h-full">
                  <Card className="panel-hover flex h-full flex-col justify-between">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <GraduationCap aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--signal-safe)]" />
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {article.category.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                      <CardTitle className="mt-2 font-display text-base leading-snug group-hover:underline">
                        {language === 'bn' && article.titleBn ? article.titleBn : article.title}
                      </CardTitle>
                      <CardDescription className="mt-1 line-clamp-2 text-xs leading-relaxed">
                        {language === 'bn' && article.descriptionBn ? article.descriptionBn : article.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-2">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-foreground">
                        {language === 'bn' ? 'নির্দেশিকা পড়ুন' : 'Read guide'}
                        <ArrowRight aria-hidden="true" className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
