import { render, screen } from '@testing-library/angular';
import { AcupunctureEmPage } from './acupuncture-em.page';

describe('AcupunctureEmPage', () => {
  it('shows the planned sections in order, numbered', async () => {
    await render(AcupunctureEmPage);
    const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent.trim());
    expect(titles).toEqual([
      'Introduction',
      'Intended outcomes',
      'Simulator design and build',
      'Topologies tested',
      'Tissue layers',
      'Test results',
      'Assessment',
      'Findings',
      'Artifacts and code',
    ]);
    expect(screen.getByText('01 · Introduction')).toBeTruthy();
    expect(screen.getByText('09 · Artifacts and code')).toBeTruthy();
  });
});
