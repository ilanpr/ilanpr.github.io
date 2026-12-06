import { describe, expect, it } from 'vitest';
import {
  DRIVE_FOLDER_ID,
  SEEDED_DRIVE_ITEMS,
  cleanDriveTitle,
  driveThumbUrl,
  inferCollection,
} from '../src/data/drivePortfolio.js';

describe('drivePortfolio', () => {
  it('links to the configured Google Drive folder and builds thumbnail URLs', () => {
    expect(DRIVE_FOLDER_ID).toBe('14Lek_9-Lk7W42GTDOO1VkIvwS5VqKOK6');
    expect(driveThumbUrl('abc123', 1000)).toBe('https://drive.google.com/thumbnail?id=abc123&sz=w1000');
  });

  it('infers clean titles and collections from Drive filenames', () => {
    expect(cleanDriveTitle('slide_01_cover 2.png')).toBe('slide 01 cover 2');
    expect(inferCollection('budapest11.png')).toBe('Budapest');
    expect(inferCollection('HIMATEKKOM x HIMABITS (0-00-13-19).png')).toBe('HIMATEKKOM');
    expect(SEEDED_DRIVE_ITEMS.length).toBeGreaterThanOrEqual(20);
  });
});
