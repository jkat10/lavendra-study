import { toDateKey, addDays } from '../core/utils.js';
import { DEFAULT_MCQS } from './mcqBank.js';

export const EXAM_TEMPLATES = {
  UPSC: {
    label: 'UPSC CSE',
    daysAhead: 148,
    subjects: [
      {
        name: 'Polity & Governance',
        code: 'PO',
        color: 'lavender',
        targetHours: 90,
        topics: [
          { title: 'Historical Background & Preamble', weight: 'High Yield', status: 'completed' },
          { title: 'Fundamental Rights & Duties (Art 12–51A)', weight: 'High Yield', status: 'completed' },
          { title: 'Directive Principles (DPSP)', weight: 'Core', status: 'completed' },
          { title: 'Parliament & Legislative Procedures', weight: 'High Yield', status: 'in-progress' },
          { title: 'Supreme Court & Judicial Review', weight: 'High Yield', status: 'in-progress' },
          { title: 'Constitutional Bodies (EC, CAG, FC)', weight: 'Core', status: 'not-started' }
        ]
      },
      {
        name: 'History & Culture',
        code: 'HI',
        color: 'pink',
        targetHours: 85,
        topics: [
          { title: 'Indus Valley & Vedic Civilization', weight: 'Core', status: 'completed' },
          { title: 'Buddhism, Jainism & Mauryan Art', weight: 'High Yield', status: 'completed' },
          { title: 'Socio-Religious Reform Movements', weight: 'High Yield', status: 'in-progress' },
          { title: 'Indian National Movement (1885–1947)', weight: 'High Yield', status: 'in-progress' },
          { title: 'Temple Architecture & Classical Dance', weight: 'Core', status: 'not-started' }
        ]
      },
      {
        name: 'Geography & Environment',
        code: 'GE',
        color: 'mint',
        targetHours: 75,
        topics: [
          { title: 'Indian Physiography & Drainage Systems', weight: 'High Yield', status: 'completed' },
          { title: 'Monsoon Mechanism & Climate Zones', weight: 'High Yield', status: 'in-progress' },
          { title: 'Soils, Natural Vegetation & Crops', weight: 'Core', status: 'not-started' },
          { title: 'Biodiversity, Protected Areas & Ramsar', weight: 'High Yield', status: 'completed' },
          { title: 'Climate Treaties & Environmental Acts', weight: 'High Yield', status: 'not-started' }
        ]
      },
      {
        name: 'Economy',
        code: 'EC',
        color: 'orchid',
        targetHours: 70,
        topics: [
          { title: 'National Income & GDP Concepts', weight: 'Core', status: 'completed' },
          { title: 'RBI Monetary Policy & Banking', weight: 'High Yield', status: 'completed' },
          { title: 'Inflation Indices (CPI, WPI)', weight: 'Core', status: 'in-progress' },
          { title: 'Union Budget & Fiscal Deficit', weight: 'High Yield', status: 'not-started' },
          { title: 'Balance of Payments & WTO', weight: 'Core', status: 'not-started' }
        ]
      },
      {
        name: 'Quantitative Aptitude',
        code: 'QA',
        color: 'periwinkle',
        targetHours: 50,
        topics: [
          { title: 'Percentages, Profit & Loss', weight: 'High Yield', status: 'completed' },
          { title: 'Time, Speed & Distance', weight: 'Core', status: 'in-progress' },
          { title: 'Time & Work / Pipes', weight: 'Core', status: 'completed' },
          { title: 'Number System & Averages', weight: 'High Yield', status: 'not-started' }
        ]
      },
      {
        name: 'Reasoning & Logic',
        code: 'LR',
        color: 'peach',
        targetHours: 40,
        topics: [
          { title: 'Series, Coding & Decoding', weight: 'Core', status: 'completed' },
          { title: 'Blood Relations & Clocks', weight: 'Core', status: 'completed' },
          { title: 'Syllogisms & Logical Deduction', weight: 'High Yield', status: 'in-progress' },
          { title: 'Data Sufficiency & Seating Puzzles', weight: 'Core', status: 'not-started' }
        ]
      },
      {
        name: 'Science & Current Affairs',
        code: 'SC',
        color: 'blush',
        targetHours: 65,
        topics: [
          { title: 'Space Tech & ISRO Missions', weight: 'High Yield', status: 'completed' },
          { title: 'Biotechnology & CRISPR Basics', weight: 'High Yield', status: 'in-progress' },
          { title: 'Human Health, Diseases & Vaccines', weight: 'Core', status: 'not-started' },
          { title: 'Monthly Current Affairs Digest', weight: 'High Yield', status: 'in-progress' }
        ]
      }
    ]
  },
  JEE: {
    label: 'JEE Main & Adv',
    daysAhead: 120,
    subjects: [
      {
        name: 'Physics',
        code: 'PH',
        color: 'lavender',
        targetHours: 110,
        topics: [
          { title: 'Kinematics & Laws of Motion', weight: 'High Yield', status: 'completed' },
          { title: 'Work, Energy & Rotational Dynamics', weight: 'High Yield', status: 'in-progress' },
          { title: 'Electrostatics & Capacitance', weight: 'High Yield', status: 'not-started' },
          { title: 'Current Electricity & Magnetism', weight: 'High Yield', status: 'not-started' },
          { title: 'Modern Physics & Optics', weight: 'High Yield', status: 'completed' }
        ]
      },
      {
        name: 'Chemistry',
        code: 'CH',
        color: 'pink',
        targetHours: 100,
        topics: [
          { title: 'Atomic Structure & Chemical Bonding', weight: 'High Yield', status: 'completed' },
          { title: 'Thermodynamics & Chemical Equilibrium', weight: 'High Yield', status: 'in-progress' },
          { title: 'Coordination Compounds', weight: 'Core', status: 'not-started' },
          { title: 'General Organic Chemistry & Mechanisms', weight: 'High Yield', status: 'in-progress' }
        ]
      },
      {
        name: 'Mathematics',
        code: 'MA',
        color: 'mint',
        targetHours: 120,
        topics: [
          { title: 'Limits, Continuity & Differentiability', weight: 'High Yield', status: 'completed' },
          { title: 'Definite & Indefinite Integration', weight: 'High Yield', status: 'in-progress' },
          { title: 'Matrices, Determinants & Vectors', weight: 'High Yield', status: 'completed' },
          { title: 'Probability & Permutations', weight: 'Core', status: 'not-started' }
        ]
      }
    ]
  },
  NEET: {
    label: 'NEET UG',
    daysAhead: 132,
    subjects: [
      {
        name: 'Biology',
        code: 'BI',
        color: 'mint',
        targetHours: 150,
        topics: [
          { title: 'Cell Structure & Biomolecules', weight: 'High Yield', status: 'completed' },
          { title: 'Human Physiology', weight: 'High Yield', status: 'in-progress' },
          { title: 'Genetics & Molecular Inheritance', weight: 'High Yield', status: 'not-started' },
          { title: 'Ecology & Biodiversity', weight: 'Core', status: 'completed' }
        ]
      },
      {
        name: 'Physics',
        code: 'PH',
        color: 'lavender',
        targetHours: 90,
        topics: [
          { title: 'Mechanics & Gravitation', weight: 'High Yield', status: 'completed' },
          { title: 'Thermodynamics & Waves', weight: 'Core', status: 'in-progress' },
          { title: 'Optics & Modern Physics', weight: 'High Yield', status: 'not-started' }
        ]
      },
      {
        name: 'Chemistry',
        code: 'CH',
        color: 'pink',
        targetHours: 100,
        topics: [
          { title: 'Mole Concept & Equilibrium', weight: 'Core', status: 'completed' },
          { title: 'Organic Reactions & Biomolecules', weight: 'High Yield', status: 'in-progress' },
          { title: 'd & f Block Elements', weight: 'Core', status: 'not-started' }
        ]
      }
    ]
  },
  CAT: {
    label: 'CAT MBA',
    daysAhead: 165,
    subjects: [
      {
        name: 'Quantitative Aptitude',
        code: 'QA',
        color: 'lavender',
        targetHours: 95,
        topics: [
          { title: 'Arithmetic (Percentages, TSD, Mixtures)', weight: 'High Yield', status: 'completed' },
          { title: 'Algebra & Functions', weight: 'High Yield', status: 'in-progress' },
          { title: 'Geometry & Mensuration', weight: 'Core', status: 'not-started' }
        ]
      },
      {
        name: 'DILR',
        code: 'DI',
        color: 'pink',
        targetHours: 85,
        topics: [
          { title: 'Arrangements & Seating Puzzles', weight: 'High Yield', status: 'completed' },
          { title: 'Games, Tournaments & Venn Diagrams', weight: 'High Yield', status: 'in-progress' },
          { title: 'Charts, Caselets & Routes', weight: 'Core', status: 'not-started' }
        ]
      },
      {
        name: 'VARC',
        code: 'VA',
        color: 'mint',
        targetHours: 80,
        topics: [
          { title: 'Reading Comprehension (Daily 3 RCs)', weight: 'High Yield', status: 'in-progress' },
          { title: 'Para-jumbles & Para-summary', weight: 'High Yield', status: 'completed' },
          { title: 'Odd Sentence Out', weight: 'Core', status: 'not-started' }
        ]
      }
    ]
  }
};

export function buildSeedState(templateKey = 'UPSC') {
  const today = toDateKey();
  const tpl = EXAM_TEMPLATES[templateKey] || EXAM_TEMPLATES.UPSC;

  // Build subjects & topics with stable IDs — all starting at 0% ('not-started')
  const subjects = tpl.subjects.map((sub, si) => {
    const subjectId = `sub_${si + 1}`;
    return {
      id: subjectId,
      name: sub.name,
      code: sub.code,
      color: sub.color,
      targetHours: sub.targetHours,
      topics: sub.topics.map((t, ti) => ({
        id: `top_${si + 1}_${ti + 1}`,
        title: t.title,
        weight: t.weight,
        status: 'not-started',
        notes: '',
        completedAt: null
      }))
    };
  });

  const firstSub = subjects[0]?.id || 'sub_1';

  // Daily goals / habits — ready to track from day zero
  const dailyGoals = [
    { id: 'goal_1', title: 'Complete 4 Pomodoro focus cycles (60/10)', type: 'auto-pomodoro', target: 4, completedDates: [] },
    { id: 'goal_2', title: 'Solve at least 15 MCQs with review', type: 'auto-mcq', target: 15, completedDates: [] },
    { id: 'goal_3', title: 'Read newspaper & current affairs notes', type: 'manual', target: 1, completedDates: [] },
    { id: 'goal_4', title: 'Clear at least 1 spaced revision due today', type: 'auto-revision', target: 1, completedDates: [] },
    { id: 'goal_5', title: 'Log mistakes & evening wrap-up reflection', type: 'manual', target: 1, completedDates: [] }
  ];

  return {
    version: 2,
    profile: {
      name: 'Jotsna',
      examName: tpl.label,
      examDate: addDays(today, tpl.daysAhead),
      dailyGoalHours: 6,
      templateKey
    },
    revisionIntervals: {
      r1: 3,
      r2: 7,
      r3: 21
    },
    subjects,
    revisions: [],
    tasks: [],
    sessions: [],
    mocks: [],
    mcqs: DEFAULT_MCQS.map(q => ({ ...q })),
    bookmarkedMcqIds: [],
    wrongMcqIds: [],
    mcqHistory: [],
    dailyGoals,
    restDays: [],
    reflections: {},
    timer: {
      preset: '60/10',
      focusMins: 60,
      breakMins: 10,
      phase: 'focus', // 'focus' | 'break'
      running: false,
      remainingSecs: 60 * 60,
      targetEndMs: null,
      selectedSubjectId: firstSub,
      selectedTaskId: null,
      soundEnabled: true,
      ambientEnabled: false
    }
  };
}
