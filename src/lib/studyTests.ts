/** Tests of a bought course, placed in the folders of the student's Study page. */

export type StudyTest = {
  _id: string; title: string; folderPath: string; batchIds: string[]; revisionOrder?: number | null;
  totalQuestions?: number; totalMarks?: number; score?: number | null; submissionStatus?: string;
  settings?: { durationMinutes?: number; startTime?: string; endTime?: string };
};
type Item = { _id: string; title: string; type: string; folderPath?: string };

export const isSubmitted = (test: { submissionStatus?: string }) => (
  test.submissionStatus === 'SUBMITTED' || test.submissionStatus === 'AUTO_SUBMITTED'
);

/** Open now, or it has no window; a test already started can be resumed after its end time. */
export const canPlay = (test: StudyTest, now = Date.now()) => {
  if (test.submissionStatus === 'IN_PROGRESS') return true;
  const start = test.settings?.startTime ? new Date(test.settings.startTime).getTime() : NaN;
  const end = test.settings?.endTime ? new Date(test.settings.endTime).getTime() : NaN;
  return !(now < start) && !(now > end);
};

const asPath = (path?: string) => `/${(path || '').split('/').filter(Boolean).join('/')}/`.replace('//', '/');

/**
 * Adds one batch's tests to its notes, with the folders the notes do not
 * already have. Folders are made per batch, because two courses can both have
 * a folder such as "Chapter Tests".
 */
export function withTests<T extends Item>(notes: T[], tests: StudyTest[], batchId: string): (T | Item | (StudyTest & Item))[] {
  const own = tests.filter((test) => test.batchIds.includes(batchId)).map((test) => ({ ...test, type: 'TEST' }));
  const known = new Set(notes.filter((n) => n.type === 'FOLDER').map((n) => `${asPath(n.folderPath)}${n.title}/`));
  const folders: Item[] = [];
  own.forEach((test) => {
    let parent = '/';
    test.folderPath.split('/').filter(Boolean).forEach((title) => {
      const path = `${parent}${title}/`;
      if (!known.has(path)) {
        known.add(path);
        folders.push({ _id: `folder:${path}`, title, type: 'FOLDER', folderPath: parent });
      }
      parent = path;
    });
  });
  return [...notes, ...folders, ...own];
}
