/**
 * The analytics loop — per-beat retention + thumbnail experiments, logged
 * back into the project from YouTube Studio (scripts/ingest-analytics.mjs).
 * Pure data + pure functions; nothing measured yet on a fresh film.
 */

export interface BeatRetention { viewers?: number; dropPerMin?: number; note?: string }
export interface ThumbnailExperiment { variant: 0 | 1 | 2; label: string; hypothesis: string; impressions?: number; ctr?: number; avgViewSec?: number }
export interface AnalyticsData {
  video: { videoId?: string; publishedAt?: string; fetchedAt?: string };
  beats: Record<string, BeatRetention>;
  thumbnails: ThumbnailExperiment[];
}

const data: AnalyticsData = {
  video: {},
  beats: {},
  thumbnails: [
    { variant: 0, label: 'A', hypothesis: '"THE CLAUSE" — the highlighted legal line is the hook; the 8.41% is the bait.' },
    { variant: 1, label: 'B', hypothesis: '"FOUR VERDICTS" — same storm, four outcomes; the visual paradox is the click.' },
    { variant: 2, label: 'C', hypothesis: '"THE COLUMN" — one row shifting NON-METRO → METRO erased $100M.' },
  ],
};

export function analytics(): AnalyticsData { return data; }
export function beatKey(chapterId: string, beatIndex: number): string { return `${chapterId}-${beatIndex}`; }
export function beatRetention(chapterId: string, beatIndex: number): BeatRetention | undefined { return data.beats[beatKey(chapterId, beatIndex)]; }
export function retentionCliffs(limit = 5): { key: string; r: BeatRetention }[] {
  return Object.entries(data.beats).filter(([, r]) => typeof r.dropPerMin === 'number').map(([key, r]) => ({ key, r })).sort((a, b) => (a.r.dropPerMin ?? 0) - (b.r.dropPerMin ?? 0)).slice(0, limit);
}
export function hasThumbnailResults(): boolean { return data.thumbnails.some((t) => typeof t.ctr === 'number' && t.ctr > 0); }
export function thumbnailLeader(): ThumbnailExperiment | null {
  if (!hasThumbnailResults()) return null;
  return [...data.thumbnails].sort((a, b) => (b.ctr ?? 0) - (a.ctr ?? 0))[0];
}
