import {
  ArchiveIcon,
  AudioLinesIcon,
  BarChart3Icon,
  BookOpenCheckIcon,
  FileUpIcon,
  KeyRoundIcon,
  LibraryBigIcon,
  ListChecksIcon,
  LockKeyholeIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserRoundCheckIcon,
  Volume2Icon,
} from 'lucide-react'

export const navItems = [
  { label: 'Platform', href: '#platform' },
  { label: 'Teachers', href: '#teachers' },
  { label: 'Students', href: '#students' },
  { label: 'Security', href: '#security' },
]

export const heroMetrics = [
  { label: 'IELTS skills', value: 'Reading + Listening' },
  { label: 'Practice lifecycle', value: 'Draft to archive' },
  { label: 'Result feedback', value: 'Scored instantly' },
]

export const platformFeatures = [
  {
    icon: FileUpIcon,
    title: 'Import the source material',
    description:
      'Upload reading or listening PDFs, attach audio, and build structured sections from one teacher workspace.',
    className: 'md:col-span-2',
  },
  {
    icon: SparklesIcon,
    title: 'AI-assisted setup',
    description:
      'Generate question structures and format listening transcripts, then review every detail before publishing.',
  },
  {
    icon: Volume2Icon,
    title: 'Purpose-built audio',
    description:
      'Preview audio with a full player while students take listening tests with exam-safe playback controls.',
  },
  {
    icon: BarChart3Icon,
    title: 'Results that teach',
    description:
      'See raw scores, band estimates, answer breakdowns, attempt history, and listening review materials.',
    className: 'md:col-span-2',
  },
  {
    icon: ArchiveIcon,
    title: 'A clean content lifecycle',
    description:
      'Move practices through draft, published, and archived states without losing historical attempts.',
  },
]

export const teacherCapabilities = [
  { icon: LibraryBigIcon, label: 'Create Reading and Listening practices' },
  { icon: ListChecksIcon, label: 'Edit sections, questions, and answer keys' },
  {
    icon: UserRoundCheckIcon,
    label: 'Grant practice access student by student',
  },
  { icon: BarChart3Icon, label: 'Track attempts and cohort performance' },
]

export const studentCapabilities = [
  { icon: BookOpenCheckIcon, label: 'Open only teacher-approved practices' },
  { icon: AudioLinesIcon, label: 'Take focused Reading and Listening tests' },
  { icon: BarChart3Icon, label: 'Review scores, bands, and answer details' },
  { icon: Volume2Icon, label: 'Replay review audio with a complete player' },
]

export const examSteps = [
  {
    number: '01',
    icon: Volume2Icon,
    title: 'Check your sound',
    description:
      'Confirm the device and volume before the timed attempt begins.',
  },
  {
    number: '02',
    icon: LockKeyholeIcon,
    title: 'Enter the exam workspace',
    description:
      'Listen once with pause and seeking restricted during the test.',
  },
  {
    number: '03',
    icon: ListChecksIcon,
    title: 'Submit one clear attempt',
    description:
      'Answers are scored and saved to the learner profile immediately.',
  },
  {
    number: '04',
    icon: BarChart3Icon,
    title: 'Review the result',
    description:
      'Study the answer breakdown, transcript, and audio after submission.',
  },
]

export const securitySignals = [
  {
    icon: KeyRoundIcon,
    title: 'Permission denied by default',
    description:
      'New students cannot access practice resources until a teacher explicitly enables them.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Protected at the API',
    description:
      'Role and access checks run on protected endpoints—not only in the browser interface.',
  },
  {
    icon: LockKeyholeIcon,
    title: 'Answers stay server-side',
    description:
      'Practice content, answer keys, and results are returned only in the correct authenticated flow.',
  },
]
