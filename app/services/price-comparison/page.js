'use client';

import { useState } from 'react';
import {
  BarChart3, Search, ShoppingCart, MapPin, Star,
  AlertTriangle, ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import { searchProducts, getCategories } from '@/lib/services/price';

export default function PriceComparisonPage() {
  const { language } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const data = await searchProducts(query, category || undefined);
      setResults(data);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="space-y-6">
        <div>
          <p className="eyebrow">Finance &amp; Commerce</p>
          <h1 className="section-title mt-2">Local Price Comparison</h1>
          <p className="muted mt-2">
            Compare product prices across local stores in Bangladesh to find the best deal.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-3">
            <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
              Search product
            </label>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. rice, smartphone, oil"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
            >
              <option value="">All categories</option>
              {getCategories().map((c) => (
                <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
              ))}
            </select>
            <Button onClick={handleSearch} disabled={loading} className="w-full">
              {loading ? <Search className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
              Search
            </Button>
          </div>

          <div className="lg:col-span-8">
            {results.length === 0 && !loading && (
              <Card className="p-8 text-center">
                <ShoppingCart className="h-10 w-10 mx-auto text-inkfaint mb-3" aria-hidden="true" />
                <h3 className="font-medium text-sm">Search for products</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Try searching for &quot;rice&quot;, &quot;onion&quot;, &quot;smartphone&quot;, or &quot;oil&quot;.
                </p>
              </Card>
            )}

            {loading && (
              <div className="h-64 flex items-center justify-center">
                <Search className="h-6 w-6 animate-spin" aria-hidden="true" />
              </div>
            )}

            {results.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {results.length} product(s) found
                </p>
                {results.map((product) => (
                  <Card key={product.id} className="panel-hover">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-sm font-semibold">{product.name}</CardTitle>
                          <Badge variant="outline" className="h-auto mt-1">
                            {product.category.charAt(0).toUpperCase() + product.category.slice(1)}
                          </Badge>
                        </div>
                        <Badge variant="outline">
                          Best: ৳{product.bestPrice}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {product.stores.map((store) => (
                        <div key={store.name} className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{store.name}</span>
                            <Badge variant="outline" className="h-auto text-[10px]">
                              {store.rating}
                            </Badge>
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-semibold text-sm">৳{store.price}</span>
                            {store.deliveryFee > 0 && (
                              <span className="text-[10px] text-muted-foreground block">
                                + ৳{store.deliveryFee} delivery
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                      <div className="mt-2 pt-2 border-t border-border/50">
                        <div className="flex items-baseline gap-1">
                          <span className="text-xs text-muted-foreground">Best total:</span>
                          <span className="font-mono font-bold text-[var(--signal-safe)]">
                            ৳{product.bestTotal}
                          </span>
                          <span className="text-xs text-muted-foreground ml-1">
                            ({product.bestStore})
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

        <Separator className="my-6" />
        <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 text-amber-600" aria-hidden="true" />
            <p className="text-xs text-amber-800">
              Prices are sample data for demonstration. Actual prices may vary by location and store.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
