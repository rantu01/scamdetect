'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users, Plus, Building2, Search, MapPin, Phone,
  Star, AlertTriangle, RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useApp } from '@/components/providers/AppProvider';
import {
  listBusinesses, getBusiness, submitReview, listReviews,
  reportSuspiciousBusiness, getBusinessSummary,
} from '@/lib/service-client';

const CATEGORY_LABELS = {
  shop: 'Shop',
  restaurant: 'Restaurant',
  clinic: 'Clinic',
  salon: 'Salon',
  pharmacy: 'Pharmacy',
  electronics: 'Electronics',
  groceries: 'Groceries',
  clothing: 'Clothing',
  service: 'Service',
  other: 'Other',
};

export function BusinessDirectoryClient({ user }) {
  const router = useRouter();
  const { toast } = useApp();
  const [businesses, setBusinesses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'shop',
    address: '',
    phone: '',
    website: '',
    description: '',
  });
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [items, sum] = await Promise.all([
        listBusinesses(),
        getBusinessSummary(),
      ]);
      setBusinesses(Array.isArray(items) ? items : []);
      setSummary(sum ?? null);
    } catch {
      toast('Failed to load businesses.', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [items, sum] = await Promise.all([
          listBusinesses(),
          getBusinessSummary(),
        ]);
        if (!active) return;
        setBusinesses(Array.isArray(items) ? items : []);
        setSummary(sum ?? null);
      } catch {
        if (active) toast('Failed to load businesses.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => { active = false; };
  }, [toast]);

  const handleAddBusiness = async (e) => {
    e.preventDefault();
    if (!user) {
      toast('Please log in to add a business.', 'warning');
      return;
    }
    try {
      // Use the create business endpoint
      const res = await fetch('/api/services/business', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error('Failed to create');
      toast('Business added. Pending verification.', 'success');
      setOpen(false);
      setForm({ name: '', category: 'shop', address: '', phone: '', website: '', description: '' });
      await loadData();
    } catch {
      toast('Failed to add business.', 'error');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      toast('Please log in to submit a review.', 'warning');
      return;
    }
    if (!selectedBusiness) return;
    try {
      await submitReview(user.id, {
        businessId: selectedBusiness.id,
        rating: reviewForm.rating,
        comment: reviewForm.comment,
      });
      toast('Review submitted.', 'success');
      setOpen(false);
      setReviewForm({ rating: 5, comment: '' });
      await loadData();
      if (selectedBusiness.id) {
        const bizReviews = await listReviews(selectedBusiness.id);
        setReviews(bizReviews);
      }
    } catch {
      toast('Failed to submit review.', 'error');
    }
  };

  const handleReportSuspicious = async () => {
    if (!user) {
      toast('Please log in to report a business.', 'warning');
      return;
    }
    if (!selectedBusiness) return;
    try {
      await reportSuspiciousBusiness(user.id, selectedBusiness.id, 'Suspicious activity reported by user');
      toast('Report submitted for review.', 'success');
    } catch {
      toast('Failed to submit report.', 'error');
    }
  };

  const handleSelectBusiness = async (biz) => {
    setSelectedBusiness(biz);
    if (biz.id) {
      const bizReviews = await listReviews(biz.id);
      setReviews(bizReviews);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="eyebrow">Community &amp; Daily Life</p>
          <h1 className="section-title mt-2">Local Business Directory</h1>
          <p className="muted mt-2">
            Find verified local businesses and read community reviews.
          </p>
        </div>
        {!user && (
          <Button variant="outline" onClick={() => router.push('/login?next=/services/business-directory')}>
            Login to Add Business
          </Button>
        )}
        {user && (
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Business
          </Button>
        )}
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Verified Businesses" value={summary.total} icon={<Building2 className="h-5 w-5" />} />
          <StatCard label="Categories" value={Object.keys(summary.byCategory || {}).length} icon={<Users className="h-5 w-5" />} />
          <StatCard label="Avg Rating" value={summary.total > 0 ? '4.0+' : '0'} icon={<Star className="h-5 w-5" />} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {loading ? (
          <div className="lg:col-span-3 h-64 flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin" aria-hidden="true" />
          </div>
        ) : businesses.length === 0 ? (
          <div className="lg:col-span-3 p-8 text-center">
            <p className="text-xs text-muted-foreground">No businesses listed yet.</p>
          </div>
        ) : (
          businesses.map((biz) => (
            <Card key={biz.id} className="panel-hover cursor-pointer" onClick={() => handleSelectBusiness(biz)}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm font-semibold">{biz.name}</CardTitle>
                  <Badge variant="outline" className="h-auto">
                    {biz.rating?.toFixed(1) || '0.0'}
                  </Badge>
                </div>
                <p className="text-[10px] font-mono text-inkfaint uppercase tracking-wider mt-1">
                  {CATEGORY_LABELS[biz.category] || biz.category}
                </p>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-xs text-muted-foreground">{biz.address}</p>
                {biz.phone && (
                  <p className="text-xs font-mono text-foreground">{biz.phone}</p>
                )}
                <div className="flex items-center gap-1 mt-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-3 w-3 ${star <= (biz.rating || 0) ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground'}`}
                      aria-hidden="true"
                    />
                  ))}
                  <span className="ml-1 text-[10px] text-inkfaint">({biz.reviewCount || 0})</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Business Detail Modal */}
      {selectedBusiness && (
        <Dialog open={!!selectedBusiness} onOpenChange={(open) => open || setSelectedBusiness(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{selectedBusiness.name}</DialogTitle>
              <DialogDescription>
                {CATEGORY_LABELS[selectedBusiness.category] || selectedBusiness.category}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Building2 className="h-5 w-5" aria-hidden="true" />
                <span className="text-sm font-medium">{selectedBusiness.address}</span>
              </div>
              {selectedBusiness.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                  <span className="text-sm font-medium">{selectedBusiness.phone}</span>
                </div>
              )}
              {selectedBusiness.website && (
                <div className="flex items-center gap-3">
                  <a href={selectedBusiness.website} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">
                    Website
                  </a>
                </div>
              )}
              <Separator />
              <h3 className="text-sm font-medium">Reviews ({reviews.length})</h3>
              {reviews.length === 0 ? (
                <p className="text-xs text-muted-foreground">No reviews yet.</p>
              ) : (
                <div className="space-y-2">
                  {reviews.map((review) => (
                    <div key={review.id} className="p-2 rounded bg-secondary/30">
                      <div className="flex items-center gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3 w-3 ${star <= review.rating ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground'}`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <p className="text-xs text-foreground">{review.comment || 'No comment'}</p>
                    </div>
                  ))}
                </div>
              )}
              {user && selectedBusiness.id && (
                <div className="pt-4 border-t border-border/50">
                  <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Your Review</h4>
                  <form onSubmit={handleSubmitReview} className="space-y-2">
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((r) => (
                        <Button
                          key={r}
                          type="button"
                          variant={reviewForm.rating === r ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setReviewForm({ ...reviewForm, rating: r })}
                        >
                          {r}
                        </Button>
                      ))}
                    </div>
                    <textarea
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      placeholder="Write your experience…"
                      className="field w-full h-24 py-1.5 text-sm bg-background border border-border rounded-md"
                    />
                    <Button type="submit" className="w-full">Submit Review</Button>
                  </form>
                </div>
              )}
              {!user && (
                <div className="pt-4 border-t border-border/50 p-3 bg-amber-50/50 rounded">
                  <p className="text-xs text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    Log in to leave a review or report this business.
                  </p>
                </div>
              )}
              {user && selectedBusiness.id && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleReportSuspicious}
                  className="w-full mt-2"
                >
                  Report Suspicious Business
                </Button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {user && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Business</DialogTitle>
              <DialogDescription>
                Add a local business for community review. Listings are pending verification.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddBusiness} className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Business Name</label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Aarong"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="field w-full h-9 py-1.5 text-sm bg-background border border-border rounded-md"
                >
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Address</label>
                <Input
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="e.g. Gulshan, Dhaka"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Phone</label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+880 1XXX XXXXXX"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Website (optional)</label>
                <Input
                  type="url"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  placeholder="https://example.com"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What does this business offer?…"
                  className="field w-full h-24 py-1.5 text-sm bg-background border border-border rounded-md"
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Add Business</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <Card className="panel-hover">
      <CardHeader className="pb-1">
        <CardTitle className="font-mono text-3xl font-semibold tnum">{value}</CardTitle>
      </CardHeader>
      <CardContent className="flex items-center gap-2">
        {icon}
        <p className="muted text-xs">{label}</p>
      </CardContent>
    </Card>
  );
}
