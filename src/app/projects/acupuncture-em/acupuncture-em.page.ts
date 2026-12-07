import { Component } from '@angular/core';
import { RevealDirective } from '../../shared/reveal.directive';
import { PROJECTS } from '../registry';

/** The page's slug in the registry, which also holds its title, summary and tags. */
export const SLUG = 'acupuncture-em';

/** One planned section of the write-up, with a note on what it will cover. */
interface PlannedSection {
  id: string;
  title: string;
  /** What will go here, shown until the section is written. */
  plan: string;
  /** Somewhere to go already, e.g. the code. */
  link?: { label: string; href: string };
}

/** The simulator behind this write-up, developed and validated separately. */
export const SIMULATOR_REPO = 'https://github.com/zachfejes/electromagnetic_tissue_simulator';

/**
 * The sections the write-up is planned to have, in order. Each shows its plan until it's written;
 * the project is ongoing, so the page fills in as the work does.
 */
const SECTIONS: readonly PlannedSection[] = [
  {
    id: 'introduction',
    title: 'Introduction',
    plan: 'The topic: electrified acupuncture needles, what they are, and why the electromagnetics of a needle in tissue is worth simulating.',
  },
  {
    id: 'outcomes',
    title: 'Intended outcomes',
    plan: 'What the simulator should be able to answer, and the predictions to test before running it.',
  },
  {
    id: 'simulator',
    title: 'Simulator design and build',
    plan: 'How the simulator works: the physics it solves, how it was built, and how it was validated.',
  },
  {
    id: 'topologies',
    title: 'Topologies tested',
    plan: 'The needle arrangements and drive configurations the simulator will be run on.',
  },
  {
    id: 'tissue',
    title: 'Tissue layers',
    plan: 'A detailed look at the tissue layers a needle passes through, and the electrical properties of each.',
  },
  {
    id: 'results',
    title: 'Test results',
    plan: 'The simulator’s outputs for each topology, visualized.',
  },
  {
    id: 'assessment',
    title: 'Assessment',
    plan: 'What the results mean, how they compare with the predictions, and how far they can be trusted.',
  },
  {
    id: 'findings',
    title: 'Findings',
    plan: 'A short summary of what was learned.',
  },
  {
    id: 'artifacts',
    title: 'Artifacts and code',
    plan: 'The simulator’s source on GitHub, and the data behind the charts on this page.',
    link: { label: 'Electromagnetic Tissue Simulator on GitHub', href: SIMULATOR_REPO },
  },
];

/**
 * Electromagnetic Effects in Acupuncture (working title): a simulator for the electromagnetic
 * interaction between electrified acupuncture needles and human tissue. An ongoing project, so
 * this page starts as its planned sections and is written alongside the work.
 */
@Component({
  selector: 'app-acupuncture-em-page',
  imports: [RevealDirective],
  templateUrl: './acupuncture-em.page.html',
  styleUrl: './acupuncture-em.page.scss',
})
export class AcupunctureEmPage {
  protected readonly sections = SECTIONS;
  protected readonly tags = PROJECTS.find((p) => p.slug === SLUG)?.tags ?? [];

  /** "01", "02", …: section numbers, as on the other write-ups. */
  protected number(index: number): string {
    return String(index + 1).padStart(2, '0');
  }
}
