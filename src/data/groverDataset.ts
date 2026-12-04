import { copy, type BilingualText } from './triageCases';

export type PillSampleId = 'ok' | 'bad';

// Optical disintegration profiles supplied with the project (48 bins over 60 minutes).
export const GROVER_REF: readonly number[] = [
  45, 354, 377.5, 263, 159, 100.5, 59.5, 37, 32.5, 21.5, 16, 14.5, 12.5, 7, 8, 7,
  5, 5, 4.5, 9, 5.5, 3, 1, 2.5, 4, 5, 3, 2, 6.5, 3.5, 2.5, 2.5, 4.5, 4, 3.5, 2.5,
  2, 3.5, 5.5, 2.5, 2, 2.5, 2.5, 2.5, 1.5, 3.5, 3.5, 3,
];

export const GROVER_OK: readonly number[] = [
  4, 255, 408, 244, 181, 92, 62, 34, 32, 23, 9, 12, 12, 7, 5, 1, 3, 7, 3, 5, 5, 2,
  2, 3, 3, 2, 2, 3, 0, 1, 5, 3, 4, 3, 4, 1, 3, 2, 4, 5, 4, 3, 7, 3, 3, 2, 4, 1,
];

export const GROVER_BAD: readonly number[] = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 3, 4, 5, 3, 2, 3, 7, 5, 3, 2,
  6, 5, 19, 13, 12, 12, 8, 6, 7, 9, 13, 12, 11, 11, 9, 5, 6, 8, 5, 4, 15,
];

export const THRESHOLD = 0.298;
export const TOTAL_BINS = 48;
export const TOTAL_MINUTES = 60;

export const PILL_SAMPLES = {
  ok: { label: copy('Sample A', 'নমুনা এ'), data: GROVER_OK },
  bad: { label: copy('Sample B', 'নমুনা বি'), data: GROVER_BAD },
} satisfies Record<PillSampleId, { label: BilingualText; data: readonly number[] }>;

export function sampleDistance(sampleId: PillSampleId) {
  const data = PILL_SAMPLES[sampleId].data;
  const distance = GROVER_REF.reduce((sum, value, index) => sum + Math.abs(data[index] - value), 0);
  return distance / GROVER_REF.reduce((sum, value) => sum + value, 0);
}

export function opticalHitsAtProgress(sampleId: PillSampleId, progress: number) {
  const data = PILL_SAMPLES[sampleId].data;
  const position = progress * (data.length - 1);
  const left = Math.floor(position);
  const fraction = position - left;
  return data[left] * (1 - fraction) + data[Math.min(left + 1, data.length - 1)] * fraction;
}

export interface BomCalloutSpec {
  id: string;
  anchor: [number, number, number];
  explodedAnchor: [number, number, number];
  title: BilingualText;
  detail: BilingualText;
}

export const HARDWARE_BOM_CALLOUTS: BomCalloutSpec[] = [
  {
    id: 'sensor',
    anchor: [0.95, 1.48, 0.12],
    explodedAnchor: [1.35, 2.22, 0.12],
    title: {
      bn: 'SparkFun QRE1113GR IR সেন্সর',
      en: 'SparkFun QRE1113GR IR Sensor',
    },
    detail: {
      bn: 'কাপের তলা থেকে ৩.৫ সেমি উচ্চতায় স্থাপিত',
      en: 'Mounted 3.5 cm from cup bottom',
    },
  },
  {
    id: 'arduino',
    anchor: [1.72, 0.56, 0.45],
    explodedAnchor: [2.12, 0.96, 0.45],
    title: {
      bn: 'Arduino Nano ক্লোন',
      en: 'Arduino Nano Clone',
    },
    detail: {
      bn: '১০Hz অপটিক্যাল পালস কাউন্টার (USB/Serial)',
      en: '10Hz optical pulse counter via USB/Serial',
    },
  },
  {
    id: 'stirrer',
    anchor: [-1.1, 0.35, 0.95],
    explodedAnchor: [-1.25, 0.18, 1.05],
    title: {
      bn: 'ল্যাব ম্যাগনেটিক স্টিরার',
      en: 'Lab Magnetic Stirrer',
    },
    detail: {
      bn: 'সাধারণ পানিতে ১–২ সেমি ঘূর্ণি (Vortex) তৈরি করে',
      en: 'Creates 1–2 cm vortex in tap water',
    },
  },
];
