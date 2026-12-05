import { describe, expect, it } from 'vitest';
import { CV_DATA, PROJECTS, SIGN_STOPS } from '../src/data/portfolioData.js';

describe('portfolioData', () => {
  it('defines 6 ordered signpost stops starting with hero', () => {
    expect(SIGN_STOPS).toHaveLength(6);
    expect(SIGN_STOPS.map((s) => s.id)).toEqual([
      'hero',
      'about',
      'engineering',
      'design',
      'cv',
      'contact',
    ]);

    for (const stop of SIGN_STOPS) {
      expect(stop.camera.desktop.position).toHaveLength(3);
      expect(stop.camera.desktop.target).toHaveLength(3);
      expect(stop.camera.mobile.position).toHaveLength(3);
      expect(stop.camera.mobile.target).toHaveLength(3);
      expect(stop.focusDistance).toBeGreaterThan(0);
    }
  });

  it('includes real engineering and design projects', () => {
    expect(PROJECTS.engineering.map((p) => p.title)).toContain('AEROSENSE');
    expect(PROJECTS.engineering.map((p) => p.title)).toContain('Spots Application');
    expect(PROJECTS.design.some((p) => p.category === 'HIMATEKKOM Visuals')).toBe(true);
    expect(PROJECTS.design.some((p) => p.type === 'video')).toBe(true);
  });

  it('contains verified CV education and contact details', () => {
    expect(CV_DATA.name).toBe('Ilan Hawwari Prasojo');
    expect(CV_DATA.email).toBe('ilanprasojo1@gmail.com');
    expect(CV_DATA.education[0].institution).toContain('Institut Teknologi Sepuluh Nopember');
    expect(CV_DATA.organizations.length).toBeGreaterThanOrEqual(4);
  });
});
