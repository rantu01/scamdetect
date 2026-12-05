'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card } from '@/components/ui/card';
import { useApp } from '@/components/providers/AppProvider';

const questions = ['faq.1', 'faq.2', 'faq.3', 'faq.4', 'faq.5'];

export function Faq() {
  const { t } = useApp();

  return (
    <Card className="mx-auto mt-8 max-w-3xl px-5 py-2 sm:px-6">
      <Accordion defaultValue={['faq.1']} multiple={false}>
        {questions.map((key) => (
          <AccordionItem key={key} value={key}>
            <AccordionTrigger className="py-4 text-left text-sm font-semibold text-foreground hover:no-underline">
              {t(`${key}.q`)}
            </AccordionTrigger>
            <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
              {t(`${key}.a`)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Card>
  );
}
