import { m } from '#lib/paraglide/messages';
import type { SheetProgress } from './studentProgress';

type Tone = 'primary' | 'success' | 'warning' | 'error' | 'neutral';

/** How a student's guardian sheet shows in their supervisor's matrix: icon, tone and words. */
export function sheetLook({
	sheet,
	onDay
}: {
	sheet: SheetProgress;
	onDay: (date: Date) => string;
}): { icon: string; tone: Tone; label: string } {
	switch (sheet.state) {
		case 'NOT_NEEDED':
			return { icon: 'minus-circle', tone: 'neutral', label: m.studentSheetNotNeeded() };
		case 'SIGN_FIRST':
			return { icon: 'circle-dashed', tone: 'neutral', label: m.studentSheetSignFirst() };
		case 'NAMES_MISSING':
			return { icon: 'user-plus', tone: 'warning', label: m.studentSheetNamesMissing() };
		case 'READY':
			return { icon: 'printer', tone: 'primary', label: m.studentSheetReady() };
		case 'DOWNLOADED': {
			const date = onDay(new Date(sheet.downloadedAt));
			const label =
				sheet.by === 'YOU'
					? m.studentSheetDownloadedByYou({ date })
					: sheet.by === 'STUDENT'
						? m.studentSheetDownloadedByStudent({ date })
						: m.studentSheetDownloadedByOther({ date });
			return { icon: 'file-arrow-down', tone: 'neutral', label };
		}
		case 'DONE':
			return { icon: 'check-circle', tone: 'success', label: m.studentSheetDone() };
	}
}
