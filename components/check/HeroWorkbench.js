'use client';

import { Image as ImageIcon, Link2, MessageSquareWarning } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BorderBeam } from '@/components/ui/border-beam';
import { ScamChecker } from '@/components/check/ScamChecker';
import { UrlChecker } from '@/components/check/UrlChecker';
import { ImageChecker } from '@/components/check/ImageChecker';
import { useApp } from '@/components/providers/AppProvider';

export function HeroWorkbench() {
  const { language, t } = useApp();

  return (
    <Card className="relative overflow-hidden border-border bg-card">
      <div className="motion-reduce:hidden">
        <BorderBeam
          size={140}
          duration={9}
          colorFrom="#157F4C"
          colorTo="#A85D00"
          borderWidth={1.25}
        />
      </div>

      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="eyebrow">{language === 'bn' ? 'তাৎক্ষণিক পরীক্ষা' : 'Inspection Workbench'}</p>
            <CardTitle className="mt-1 font-display text-xl">{t('check.title')}</CardTitle>
            <CardDescription className="mt-1">{t('check.subtitle')}</CardDescription>
          </div>
          <span className="rounded border border-border bg-secondary px-2 py-1 font-mono text-[11px] text-muted-foreground">
            0–100 · {language === 'bn' ? 'বাংলা / EN' : 'EN / বাংলা'}
          </span>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        <Tabs defaultValue="text" className="w-full">
          <TabsList className="grid h-auto w-full grid-cols-3 bg-secondary p-1">
            <TabsTrigger value="text" className="min-h-9 gap-1.5 py-1.5 text-xs sm:text-sm">
              <MessageSquareWarning className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{language === 'bn' ? 'বার্তা' : 'Message'}</span>
            </TabsTrigger>
            <TabsTrigger value="url" className="min-h-9 gap-1.5 py-1.5 text-xs sm:text-sm">
              <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{language === 'bn' ? 'লিংক' : 'Safer Link'}</span>
            </TabsTrigger>
            <TabsTrigger value="image" className="min-h-9 gap-1.5 py-1.5 text-xs sm:text-sm">
              <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{language === 'bn' ? 'স্ক্রিনশট' : 'Screenshot'}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="text" className="mt-4">
            <ScamChecker id="hero-text" embedded />
          </TabsContent>

          <TabsContent value="url" className="mt-4">
            <UrlChecker embedded />
          </TabsContent>

          <TabsContent value="image" className="mt-4">
            <ImageChecker embedded />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
