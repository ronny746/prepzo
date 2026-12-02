/**
 * Ready-made test-series plans an admin can load into a course's planner and
 * then edit. They are only templates: nothing is shown to students until the
 * admin saves the schedule on a course.
 */

export type TestScheduleKind = 'MINOR' | 'MAJOR' | 'FULL' | 'SUBJECT';

export type TestScheduleRow = {
  date: string; // YYYY-MM-DD
  testType: string;
  kind: TestScheduleKind;
  /** One cell per subject, or a single cell shown across all subjects. */
  syllabus: string[];
};

export type TestSchedule = {
  title: string;
  subtitle: string;
  subjects: string[];
  rows: TestScheduleRow[];
};

const NEET_SUBJECTS = ['Physics', 'Chemistry', 'Botany', 'Zoology'];
const fst = (date: string, n: number): TestScheduleRow => ({ date, testType: `FST-${n}`, kind: 'FULL', syllabus: ['Full NEET syllabus'] });

/** NEET 2027 test series for Class XII passed students, starting 10 Dec 2026 (25 tests). */
export const NEET_2027_DROPPER: TestSchedule = {
  title: 'Prepzo NEET Test Series 2027',
  subtitle: 'Class XII Passed · Target NEET 2027',
  subjects: NEET_SUBJECTS,
  rows: [
    { date: '2026-12-10', testType: 'Minor-1', kind: 'MINOR', syllabus: ['Units and Measurement, Kinematics', 'Some Basic Concepts of Chemistry, Nomenclature of Organic Compounds', 'The Living World, Biological Classification', 'Animal Kingdom'] },
    { date: '2026-12-13', testType: 'Minor-2', kind: 'MINOR', syllabus: ["Newton's Laws of Motion, Friction", 'Structure of Atom, Classification of Elements and Periodicity', 'Plant Kingdom', 'Structural Organisation (Animal Tissue, Cockroach, Frog)'] },
    { date: '2026-12-20', testType: 'Minor-3', kind: 'MINOR', syllabus: ['Work, Energy and Power, Circular Motion', 'Chemical Bonding, Chemical Equilibrium', 'Morphology and Anatomy of Flowering Plants', 'Biomolecules'] },
    { date: '2026-12-27', testType: 'Major-1', kind: 'MAJOR', syllabus: ['Syllabus of Minor 1, 2 and 3'] },
    { date: '2027-01-03', testType: 'Minor-4', kind: 'MINOR', syllabus: ['Centre of Mass, Momentum and Collision, Rotational Motion', 'Ionic Equilibrium, Isomerism (Structural)', 'Cell: The Unit of Life, Cell Cycle and Cell Division', 'Breathing and Exchange of Gases, Body Fluids and Circulation'] },
    { date: '2027-01-09', testType: 'Minor-5', kind: 'MINOR', syllabus: ['Mechanics of Solids and Fluids, Kinetic Theory of Gases, Thermodynamics', 'Thermochemistry, Thermodynamics, Isomerism (Stereoisomerism)', 'Photosynthesis in Higher Plants', 'Excretory Products and their Elimination, Locomotion and Movement'] },
    { date: '2027-01-16', testType: 'Minor-6', kind: 'MINOR', syllabus: ['Oscillations (SHM) and Waves', 'General Organic Chemistry (Reaction Mechanism)', 'Respiration in Plants, Plant Growth and Development', 'Neural Control and Coordination, Chemical Coordination'] },
    { date: '2027-01-23', testType: 'Major-2', kind: 'MAJOR', syllabus: ['Syllabus of Minor 4, 5 and 6'] },
    { date: '2027-01-30', testType: 'Minor-7', kind: 'MINOR', syllabus: ['Electrostatics, Capacitance, Gravitation', 'Redox Reactions, Hydrocarbons (Alkanes, Alkenes)', 'Sexual Reproduction in Flowering Plants', 'Human Reproduction, Reproductive Health'] },
    { date: '2027-02-06', testType: 'Minor-8', kind: 'MINOR', syllabus: ['Current Electricity, Magnetic Effects of Current and Magnetism', 'Solutions, Hydrocarbons (Alkynes, Aromatic), Qualitative and Quantitative Analysis, Purification of Organic Compounds', 'Principles of Inheritance and Variation', 'Evolution'] },
    { date: '2027-02-13', testType: 'Minor-9', kind: 'MINOR', syllabus: ['Electromagnetic Induction, Alternating Current, EM Waves, Ray Optics and Optical Instruments', 'Chemical Kinetics, Haloalkanes and Haloarenes, p-Block Elements, Alcohols, Phenols and Ethers', 'Molecular Basis of Inheritance, Microbes in Human Welfare', 'Human Health and Disease'] },
    { date: '2027-02-20', testType: 'Minor-10', kind: 'MINOR', syllabus: ['Wave Optics, Modern Physics, Semiconductors', 'Electrochemistry, d- and f-Block Elements, Aldehydes, Ketones and Carboxylic Acids, Coordination Compounds, Amines, Biomolecules, Salt Analysis', 'Organisms and Populations, Ecosystem, Biodiversity and Conservation', 'Biotechnology: Principles and Processes, Biotechnology and its Applications'] },
    { date: '2027-02-27', testType: 'Major-3', kind: 'MAJOR', syllabus: ['Syllabus of Minor 7, 8, 9 and 10'] },
    fst('2027-03-06', 1),
    { date: '2027-03-13', testType: 'Full Physics Test', kind: 'SUBJECT', syllabus: ['Complete Physics syllabus'] },
    fst('2027-03-20', 2),
    { date: '2027-03-27', testType: 'Full Chemistry Test', kind: 'SUBJECT', syllabus: ['Complete Chemistry syllabus'] },
    fst('2027-04-03', 3),
    { date: '2027-04-10', testType: 'Full Biology Test', kind: 'SUBJECT', syllabus: ['Complete Biology syllabus'] },
    fst('2027-04-13', 4),
    fst('2027-04-16', 5),
    fst('2027-04-21', 6),
    fst('2027-04-24', 7),
    fst('2027-04-27', 8),
    fst('2027-04-30', 9),
  ],
};

export const TEST_SCHEDULE_TEMPLATES: { id: string; schedule: TestSchedule }[] = [
  { id: 'neet-2027-dropper', schedule: NEET_2027_DROPPER },
];
