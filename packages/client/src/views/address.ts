// Where a member reads an attachment (FR-C-10); a share link's viewer and an export get their own (step 8 of
// S3a). Apart from the editor, so that a page showing a cover does not load it.
export const attachmentAddress = (id: string): string =>
  `/api/attachments/${encodeURIComponent(id)}`
