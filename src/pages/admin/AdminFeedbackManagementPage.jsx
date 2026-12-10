
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    MessageSquareHeart,
    RefreshCw,
    Search,
    Star,
    Users,
    TrendingUp,
} from 'lucide-react';

import { getAllFeedback } from '../../services/feedbackService';
import { isSupabaseConfigured, supabase } from '../../lib/supabaseClient';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';

export function AdminFeedbackManagementPage() {
    const [feedback, setFeedback] = useState([]);
    const [profiles, setProfiles] = useState({});
    const [messages, setMessages] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [ratingFilter, setRatingFilter] = useState('all');

    const loadFeedback = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const entries = await getAllFeedback();
            setFeedback(entries || []);

            if (!isSupabaseConfigured || !supabase || !entries?.length) {
                setProfiles({});
                setMessages({});
                return;
            }

            const userIds = [...new Set(entries.map((item) => item.user_id).filter(Boolean))];
            const messageIds = [...new Set(entries.map((item) => item.message_id).filter(Boolean))];

            const [profileResult, messageResult] = await Promise.all([
                userIds.length
                    ? supabase
                        .from('profiles')
                        .select('id, full_name, role')
                        .in('id', userIds)
                    : Promise.resolve({ data: [], error: null }),

                messageIds.length
                    ? supabase
                        .from('messages')
                        .select('id, chat_id, role, content, created_at')
                        .in('id', messageIds)
                    : Promise.resolve({ data: [], error: null }),
            ]);

            if (profileResult.error) {
                throw profileResult.error;
            }

            if (messageResult.error) {
                throw messageResult.error;
            }

            const profileMap = {};
            (profileResult.data || []).forEach((profile) => {
                profileMap[profile.id] = profile;
            });

            const messageMap = {};
            (messageResult.data || []).forEach((message) => {
                messageMap[message.id] = message;
            });

            setProfiles(profileMap);
            setMessages(messageMap);
        } catch (err) {
            setError(err.message || 'Unable to load student feedback.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadFeedback();
    }, [loadFeedback]);

    const averageRating = useMemo(() => {
        if (!feedback.length) return '0.0';

        const total = feedback.reduce(
            (sum, item) => sum + Number(item.rating || 0),
            0
        );

        return (total / feedback.length).toFixed(1);
    }, [feedback]);

    const filteredFeedback = useMemo(() => {
        return feedback.filter((item) => {
            const studentName =
                profiles[item.user_id]?.full_name || item.user_name || 'Unknown student';

            const message = messages[item.message_id];
            const comment = item.comment || '';
            const answer = message?.content || '';

            const matchesSearch = [
                studentName,
                comment,
                answer,
            ]
                .join(' ')
                .toLowerCase()
                .includes(search.toLowerCase());

            const matchesRating =
                ratingFilter === 'all' ||
                Number(item.rating) === Number(ratingFilter);

            return matchesSearch && matchesRating;
        });
    }, [feedback, profiles, messages, search, ratingFilter]);

    const renderStars = (rating) => (
        <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    className={`h-4 w-4 ${star <= Number(rating)
                            ? 'fill-[#A78BFA] text-[#A78BFA]'
                            : 'text-slate-600'
                        }`}
                />
            ))}
            <span className="ml-1 text-xs font-semibold text-slate-300">
                {rating}/5
            </span>
        </div>
    );

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-100">
                        Feedback Management
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Review student ratings and comments about the REVA AI Assistant.
                    </p>
                </div>

                <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={loadFeedback}
                    disabled={loading}
                >
                    <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            {/* Error */}
            {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
                    {error}
                </div>
            )}

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Card>
                    <CardContent className="flex items-center justify-between p-5">
                        <div>
                            <p className="text-xs text-slate-400">Total Feedback</p>
                            <p className="mt-2 text-2xl font-bold text-white">
                                {loading ? '...' : feedback.length}
                            </p>
                        </div>
                        <div className="rounded-xl bg-[#A78BFA]/10 p-3">
                            <MessageSquareHeart className="h-6 w-6 text-[#A78BFA]" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="flex items-center justify-between p-5">
                        <div>
                            <p className="text-xs text-slate-400">Average Rating</p>
                            <p className="mt-2 text-2xl font-bold text-white">
                                {loading ? '...' : averageRating}
                                <span className="ml-1 text-sm text-slate-500">/ 5</span>
                            </p>
                        </div>
                        <div className="rounded-xl bg-amber-400/10 p-3">
                            <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="flex items-center justify-between p-5">
                        <div>
                            <p className="text-xs text-slate-400">Students Responded</p>
                            <p className="mt-2 text-2xl font-bold text-white">
                                {loading
                                    ? '...'
                                    : new Set(feedback.map((item) => item.user_id)).size}
                            </p>
                        </div>
                        <div className="rounded-xl bg-[#75D6B0]/10 p-3">
                            <Users className="h-6 w-6 text-[#75D6B0]" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Feedback List */}
            <Card>
                <CardHeader>
                    <CardTitle>Student Responses</CardTitle>
                    <CardDescription>
                        All submitted ratings and comments from students.
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-5">
                    {/* Search and Filter */}
                    <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                            <input
                                type="text"
                                placeholder="Search student, comment or AI response..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full rounded-xl border border-white/10 bg-[#090B12] py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-[#A78BFA]"
                            />
                        </div>

                        <select
                            value={ratingFilter}
                            onChange={(e) => setRatingFilter(e.target.value)}
                            className="rounded-xl border border-white/10 bg-[#090B12] px-4 py-3 text-sm text-slate-300 outline-none focus:border-[#A78BFA]"
                        >
                            <option value="all">All Ratings</option>
                            <option value="5">5 Stars</option>
                            <option value="4">4 Stars</option>
                            <option value="3">3 Stars</option>
                            <option value="2">2 Stars</option>
                            <option value="1">1 Star</option>
                        </select>
                    </div>

                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map((item) => (
                                <div
                                    key={item}
                                    className="h-36 animate-pulse rounded-xl bg-[#090B12]/60"
                                />
                            ))}
                        </div>
                    ) : filteredFeedback.length === 0 ? (
                        <EmptyState
                            icon={MessageSquareHeart}
                            title="No feedback found"
                            description={
                                feedback.length
                                    ? 'Try changing your search or rating filter.'
                                    : 'Student feedback submissions will appear here.'
                            }
                        />
                    ) : (
                        <div className="space-y-4">
                            {filteredFeedback.map((item) => {
                                const student =
                                    profiles[item.user_id]?.full_name ||
                                    item.user_name ||
                                    'Unknown student';

                                const message = messages[item.message_id];

                                return (
                                    <div
                                        key={item.id}
                                        className="space-y-4 rounded-xl border border-white/[0.07] bg-[#090B12]/70 p-4 sm:p-5"
                                    >
                                        {/* Student and Rating */}
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <p className="font-semibold text-slate-100">
                                                    {student}
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    Student
                                                </p>
                                            </div>

                                            <div className="text-right">
                                                {renderStars(item.rating)}
                                                <p className="mt-2 text-[11px] text-slate-500">
                                                    {new Date(item.created_at).toLocaleString()}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Student Comment */}
                                        <div className="rounded-lg border border-white/[0.05] bg-white/[0.02] p-3">
                                            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                                Student Comment
                                            </p>
                                            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                                                {item.comment || 'No written comment provided.'}
                                            </p>
                                        </div>

                                        {/* AI Response */}
                                        <div className="rounded-lg border border-[#A78BFA]/15 bg-[#A78BFA]/[0.04] p-3">
                                            <div className="mb-2 flex items-center gap-2">
                                                <TrendingUp className="h-4 w-4 text-[#A78BFA]" />
                                                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#A78BFA]">
                                                    Related AI Response
                                                </p>
                                            </div>

                                            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                                                {message?.content ||
                                                    'Related assistant response could not be found.'}
                                            </p>
                                        </div>

                                        {!message && (
                                            <p className="text-xs text-amber-400">
                                                The linked message is unavailable.
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {!loading && filteredFeedback.length > 0 && (
                        <p className="text-center text-xs text-slate-500">
                            Showing {filteredFeedback.length} of {feedback.length} feedback submissions
                        </p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
