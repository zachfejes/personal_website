import { render, screen } from '@testing-library/angular';
import { AcupunctureEmPage, SIMULATOR_REPO } from './acupuncture-em.page';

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

  it('links to the simulator’s code', async () => {
    await render(AcupunctureEmPage);
    const link = screen.getByRole('link', { name: /simulator on github/i });
    expect(link.getAttribute('href')).toBe(SIMULATOR_REPO);
  });
});
