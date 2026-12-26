export interface PhotoPreset {
  id: string;
  labelEn: string;
  labelHi: string;
  widthMm: number;
  heightMm: number;
  noteEn: string;
  noteHi: string;
}

export const PHOTO_PRESETS: PhotoPreset[] = [
  {
    id: "indian-passport",
    labelEn: "Indian Passport (35×45 mm)",
    labelHi: "भारतीय पासपोर्ट (35×45 मिमी)",
    widthMm: 35,
    heightMm: 45,
    noteEn: "Standard passport & common visa helper size",
    noteHi: "सामान्य पासपोर्ट व वीज़ा के लिए मानक आकार",
  },
  {
    id: "pan-card",
    labelEn: "PAN Card (25×35 mm)",
    labelHi: "पैन कार्ड (25×35 मिमी)",
    widthMm: 25,
    heightMm: 35,
    noteEn: "Common PAN application helper size",
    noteHi: "पैन आवेदन के लिए प्रचलित आकार",
  },
  {
    id: "stamp-size",
    labelEn: "Stamp Size (20×25 mm)",
    labelHi: "स्टैम्प साइज़ (20×25 मिमी)",
    widthMm: 20,
    heightMm: 25,
    noteEn: "Small stamp photos for forms & ID cards",
    noteHi: "फॉर्म व आईडी कार्ड के लिए छोटा स्टैम्प आकार",
  },
  {
    id: "us-visa",
    labelEn: "US Visa / Square (51×51 mm)",
    labelHi: "US वीज़ा / स्क्वेयर (51×51 मिमी)",
    widthMm: 51,
    heightMm: 51,
    noteEn: "2×2 inch square helper preset",
    noteHi: "2×2 इंच चौकोर प्रीसेट",
  },
  {
    id: "custom",
    labelEn: "Custom Dimensions",
    labelHi: "कस्टम साइज़",
    widthMm: 35,
    heightMm: 45,
    noteEn: "Set your own mm, cm, inch, or px dimensions",
    noteHi: "अपनी पसंद के अनुसार मिमी, सेमी, इंच या पिक्सल चुनें",
  },
];

export interface SheetPreset {
  id: "4x6" | "a4";
  labelEn: string;
  labelHi: string;
  widthMm: number;
  heightMm: number;
}

export const SHEET_PRESETS: Record<"4x6" | "a4", SheetPreset> = {
  "4x6": {
    id: "4x6",
    labelEn: "4×6 Inch Sheet (101.6×152.4 mm)",
    labelHi: "4×6 इंच शीट (101.6×152.4 मिमी)",
    widthMm: 101.6,
    heightMm: 152.4,
  },
  a4: {
    id: "a4",
    labelEn: "A4 Sheet (210×297 mm)",
    labelHi: "A4 शीट (210×297 मिमी)",
    widthMm: 210,
    heightMm: 297,
  },
};

export function mmToPx(mm: number, dpi = 300): number {
  return Math.max(1, Math.round((mm / 25.4) * dpi));
}

export function mmToPoints(mm: number): number {
  return (mm * 72) / 25.4;
}

export function convertUnitToMm(
  value: number,
  unit: "mm" | "cm" | "in" | "px",
  dpi = 300,
): number {
  if (!Number.isFinite(value) || value <= 0) return 35;
  switch (unit) {
    case "cm":
      return value * 10;
    case "in":
      return value * 25.4;
    case "px":
      return (value / dpi) * 25.4;
    default:
      return value;
  }
}

export interface SheetLayout {
  sheetWidthMm: number;
  sheetHeightMm: number;
  cols: number;
  rows: number;
  maxCopies: number;
  offsetXMm: number;
  offsetYMm: number;
  gapMm: number;
  photoWidthMm: number;
  photoHeightMm: number;
}

export function computeSheetLayout(params: {
  sheet: "4x6" | "a4";
  photoWidthMm: number;
  photoHeightMm: number;
  marginMm?: number;
  gapMm?: number;
  orientation?: "portrait" | "landscape";
}): SheetLayout {
  const base = SHEET_PRESETS[params.sheet];
  const sheetWidthMm =
    params.orientation === "landscape" ? base.heightMm : base.widthMm;
  const sheetHeightMm =
    params.orientation === "landscape" ? base.widthMm : base.heightMm;
  const margin = Math.max(0, params.marginMm ?? 4);
  const gap = Math.max(0, params.gapMm ?? 3);

  const availW = Math.max(1, sheetWidthMm - margin * 2);
  const availH = Math.max(1, sheetHeightMm - margin * 2);

  const cols = Math.max(1, Math.floor((availW + gap) / (params.photoWidthMm + gap)));
  const rows = Math.max(1, Math.floor((availH + gap) / (params.photoHeightMm + gap)));

  const usedW = cols * params.photoWidthMm + (cols - 1) * gap;
  const usedH = rows * params.photoHeightMm + (rows - 1) * gap;

  return {
    sheetWidthMm,
    sheetHeightMm,
    cols,
    rows,
    maxCopies: cols * rows,
    offsetXMm: Math.max(0, (sheetWidthMm - usedW) / 2),
    offsetYMm: Math.max(0, (sheetHeightMm - usedH) / 2),
    gapMm: gap,
    photoWidthMm: params.photoWidthMm,
    photoHeightMm: params.photoHeightMm,
  };
}
