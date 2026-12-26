import type { Locale } from "@/i18n/routing";

export type CategorySlug =
  | "file-transfer"
  | "pdf-tools"
  | "image-tools"
  | "passport-photo"
  | "document-tools"
  | "printing-tools"
  | "calculators"
  | "utilities";

export type EngineType =
  | "transfer"
  | "pdf"
  | "image"
  | "passport"
  | "document"
  | "printing"
  | "client";

export interface LocalizedText {
  en: string;
  hi: string;
}

export interface CategoryDef {
  slug: CategorySlug;
  route: string;
  sortOrder: number;
  icon: string;
  name: LocalizedText;
  description: LocalizedText;
  accent: string;
}

export interface ToolDef {
  slug: string;
  categorySlug: CategorySlug;
  engineType: EngineType;
  phase: number;
  isPopular?: boolean;
  isEnabled: boolean;
  isDeferred?: boolean;
  maxFileSizeMb: number;
  name: LocalizedText;
  description: LocalizedText;
}

export const CATEGORIES: CategoryDef[] = [
  {
    slug: "file-transfer",
    route: "/file-transfer",
    sortOrder: 1,
    icon: "Share2",
    name: { en: "File Transfer", hi: "फ़ाइल ट्रांसफ़र" },
    description: {
      en: "Send files between phone and laptop with expiring links, passwords, and QR codes.",
      hi: "एक्सपायरी लिंक, पासवर्ड और QR कोड के साथ फोन और लैपटॉप के बीच फ़ाइलें भेजें।",
    },
    accent: "text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60",
  },
  {
    slug: "pdf-tools",
    route: "/pdf-tools",
    sortOrder: 2,
    icon: "FileText",
    name: { en: "PDF Tools", hi: "PDF टूल्स" },
    description: {
      en: "Merge, split, compress, rotate, watermark, number, and protect PDF documents.",
      hi: "PDF फ़ाइलों को मर्ज, स्प्लिट, कम्प्रेस, रोटेट, वॉटरमार्क और पासवर्ड से सुरक्षित करें।",
    },
    accent: "text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60",
  },
  {
    slug: "image-tools",
    route: "/image-tools",
    sortOrder: 3,
    icon: "Image",
    name: { en: "Image Tools", hi: "इमेज टूल्स" },
    description: {
      en: "Resize, crop, compress, convert between JPG, PNG & WebP, and add watermarks.",
      hi: "इमेज रीसाइज़, क्रॉप, कम्प्रेस करें और JPG, PNG, WebP में बदलें।",
    },
    accent:
      "text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60",
  },
  {
    slug: "passport-photo",
    route: "/passport-photo",
    sortOrder: 4,
    icon: "UserSquare2",
    name: { en: "Passport Maker", hi: "पासपोर्ट फोटो" },
    description: {
      en: "Create Indian passport-size photos, exam presets, and clean solid backgrounds.",
      hi: "भारतीय पासपोर्ट साइज़ फोटो, परीक्षा प्रीसेट और साफ बैकग्राउंड तैयार करें।",
    },
    accent: "text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60",
  },
  {
    slug: "printing-tools",
    route: "/printing-tools",
    sortOrder: 5,
    icon: "Printer",
    name: { en: "Printing Tools", hi: "प्रिंटिंग टूल्स" },
    description: {
      en: "Arrange 4×6 inch and A4 print-ready photo sheets with exact 300 DPI sizing.",
      hi: "सटीक 300 DPI के साथ 4×6 इंच और A4 प्रिंट-रेडी फोटो शीट बनाएं।",
    },
    accent: "text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80",
  },
  {
    slug: "document-tools",
    route: "/document-tools",
    sortOrder: 6,
    icon: "Files",
    name: { en: "Document Tools", hi: "डॉक्यूमेंट टूल्स" },
    description: {
      en: "Word, Excel, and office document conversion utilities (rolling out in v1.2).",
      hi: "Word, Excel और ऑफ़िस डॉक्यूमेंट कन्वर्ज़न टूल्स (v1.2 में लॉन्च)।",
    },
    accent: "text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50",
  },
  {
    slug: "calculators",
    route: "/calculators",
    sortOrder: 7,
    icon: "Calculator",
    name: { en: "Calculators", hi: "कैलकुलेटर" },
    description: {
      en: "Instant percentage, age, and unit converters that run directly in your browser.",
      hi: "प्रतिशत, उम्र और यूनिट कन्वर्टर जो सीधे आपके ब्राउज़र में तुरंत चलते हैं।",
    },
    accent:
      "text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50",
  },
  {
    slug: "utilities",
    route: "/utilities",
    sortOrder: 8,
    icon: "Wrench",
    name: { en: "Utility Tools", hi: "यूटिलिटी टूल्स" },
    description: {
      en: "QR codes, barcodes, text counters, case converter, JSON formatter, and passwords.",
      hi: "QR कोड, बारकोड, वर्ड काउंटर, केस कन्वर्टर, JSON फ़ॉर्मेटर और पासवर्ड जनरेटर।",
    },
    accent: "text-blue-900 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50",
  },
];

export const TOOLS: ToolDef[] = [
  // Phase 1: File Transfer (8 tools)
  {
    slug: "upload-and-share",
    categorySlug: "file-transfer",
    engineType: "transfer",
    phase: 3,
    isPopular: true,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Upload & Share Files", hi: "फ़ाइल अपलोड और शेयर" },
    description: {
      en: "Generate a private temporary link to send any allowed file to another device.",
      hi: "किसी भी सुरक्षित फ़ाइल को दूसरे डिवाइस पर भेजने के लिए प्राइवेट लिंक बनाएं।",
    },
  },
  {
    slug: "qr-file-sharing",
    categorySlug: "file-transfer",
    engineType: "transfer",
    phase: 3,
    isPopular: true,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "QR File Sharing", hi: "QR कोड से फ़ाइल शेयर" },
    description: {
      en: "Scan a QR code on your phone or laptop to download shared files immediately.",
      hi: "फोन या लैपटॉप से QR स्कैन करके फ़ाइल तुरंत डाउनलोड करें।",
    },
  },
  {
    slug: "password-protected-share",
    categorySlug: "file-transfer",
    engineType: "transfer",
    phase: 3,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Password-Protected Download", hi: "पासवर्ड सुरक्षित डाउनलोड" },
    description: {
      en: "Require a password before the recipient can unlock and download your file.",
      hi: "डाउनलोड से पहले प्राप्तकर्ता से पासवर्ड माँगकर फ़ाइल सुरक्षित रखें।",
    },
  },
  {
    slug: "expiring-file-links",
    categorySlug: "file-transfer",
    engineType: "transfer",
    phase: 3,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Expiring File Links", hi: "एक्सपायर होने वाले लिंक" },
    description: {
      en: "Choose 1 hour, 6 hours, 24 hours, 3 days, or 7 days before automatic deletion.",
      hi: "1 घंटे से 7 दिन का समय चुनें जिसके बाद फ़ाइल अपने-आप डिलीट हो जाएगी।",
    },
  },
  {
    slug: "multi-file-bundle",
    categorySlug: "file-transfer",
    engineType: "transfer",
    phase: 3,
    isEnabled: true,
    maxFileSizeMb: 100,
    name: { en: "Multiple Files Transfer", hi: "एक साथ कई फ़ाइलें भेजें" },
    description: {
      en: "Bundle several documents or photos into a single share link for convenience.",
      hi: "कई दस्तावेज़ या फोटो एक ही शेयर लिंक में एक साथ भेजें।",
    },
  },
  {
    slug: "download-limit-links",
    categorySlug: "file-transfer",
    engineType: "transfer",
    phase: 3,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Download Limit Links", hi: "डाउनलोड सीमा लिंक" },
    description: {
      en: "Stop sharing automatically once your chosen download count is reached.",
      hi: "तय डाउनलोड संख्या पूरी होते ही लिंक को अपने-आप बंद करें।",
    },
  },
  {
    slug: "one-time-link",
    categorySlug: "file-transfer",
    engineType: "transfer",
    phase: 3,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "One-Time Secret Link", hi: "वन-टाइम डाउनलोड लिंक" },
    description: {
      en: "Create a link that expires immediately after its first successful download.",
      hi: "ऐसा लिंक बनाएं जो पहली डाउनलोड के बाद तुरंत निष्क्रिय हो जाए।",
    },
  },
  {
    slug: "file-info-viewer",
    categorySlug: "file-transfer",
    engineType: "client",
    phase: 3,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "File Information Viewer", hi: "फ़ाइल जानकारी व्यूअर" },
    description: {
      en: "Inspect file size, MIME type, last modified date, and safe extension details.",
      hi: "फ़ाइल का साइज़, प्रकार और एक्सटेंशन विवरण तुरंत देखें।",
    },
  },

  // Phase 2: PDF Tools (12 tools)
  {
    slug: "merge-pdf",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isPopular: true,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Merge PDF", hi: "PDF मर्ज करें" },
    description: {
      en: "Combine two or more PDF files into one neatly ordered document.",
      hi: "दो या अधिक PDF फ़ाइलों को एक क्रमबद्ध दस्तावेज़ में जोड़ें।",
    },
  },
  {
    slug: "split-pdf",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Split PDF", hi: "PDF स्प्लिट करें" },
    description: {
      en: "Separate a PDF into individual pages or smaller page ranges.",
      hi: "एक PDF को अलग-अलग पेजों या छोटे हिस्सों में बाँटें।",
    },
  },
  {
    slug: "compress-pdf",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isPopular: true,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Compress PDF", hi: "PDF कम्प्रेस करें" },
    description: {
      en: "Reduce PDF file size for email attachments and online portal uploads.",
      hi: "ईमेल और ऑनलाइन फॉर्म अपलोड के लिए PDF का साइज़ छोटा करें।",
    },
  },
  {
    slug: "rotate-pdf",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Rotate PDF", hi: "PDF रोटेट करें" },
    description: {
      en: "Fix sideways or upside-down PDF pages by rotating 90°, 180°, or 270°.",
      hi: "तिरछे या उल्टे PDF पेजों को 90°, 180° या 270° घुमाकर सीधा करें।",
    },
  },
  {
    slug: "pdf-to-jpg",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "PDF to JPG", hi: "PDF से JPG" },
    description: {
      en: "Convert every PDF page into clear JPG images bundled as a download.",
      hi: "हर PDF पेज को साफ JPG इमेज में बदलें।",
    },
  },
  {
    slug: "jpg-to-pdf",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "JPG to PDF", hi: "JPG से PDF" },
    description: {
      en: "Turn photos or scanned images into a clean multi-page PDF document.",
      hi: "फोटो या स्कैन की गई इमेज से साफ मल्टी-पेज PDF बनाएं।",
    },
  },
  {
    slug: "watermark-pdf",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Watermark PDF", hi: "PDF वॉटरमार्क" },
    description: {
      en: "Stamp custom text watermarks across PDF pages with adjustable opacity.",
      hi: "PDF के पेजों पर अपनी पसंद का टेक्स्ट वॉटरमार्क जोड़ें।",
    },
  },
  {
    slug: "page-numbers-pdf",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Add Page Numbers", hi: "पेज नंबर जोड़ें" },
    description: {
      en: "Insert clean sequential page numbering in your preferred corner or footer.",
      hi: "PDF में नीचे या कोने में क्रमबद्ध पेज नंबर जोड़ें।",
    },
  },
  {
    slug: "extract-pdf-pages",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Extract PDF Pages", hi: "PDF पेज निकालें" },
    description: {
      en: "Pull only the exact pages you need into a fresh, lightweight PDF.",
      hi: "केवल अपनी ज़रूरत के पेज चुनकर एक नई PDF बनाएं।",
    },
  },
  {
    slug: "reorder-pdf-pages",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Reorder PDF Pages", hi: "PDF पेज क्रम बदलें" },
    description: {
      en: "Rearrange the order of pages in your PDF before saving and sharing.",
      hi: "सेव या शेयर करने से पहले PDF के पेजों का क्रम बदलें।",
    },
  },
  {
    slug: "pdf-metadata-viewer",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 25,
    name: { en: "PDF Metadata Viewer", hi: "PDF मेटाडेटा व्यूअर" },
    description: {
      en: "View title, author, creator software, page count, and creation dates.",
      hi: "PDF का शीर्षक, लेखक, पेज संख्या और निर्माण तिथि देखें।",
    },
  },
  {
    slug: "protect-pdf",
    categorySlug: "pdf-tools",
    engineType: "pdf",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Protect PDF", hi: "PDF लॉक करें" },
    description: {
      en: "Encrypt a PDF file with a strong opening password using AES-256.",
      hi: "मज़बूत AES-256 पासवर्ड लगाकर अपनी PDF को सुरक्षित करें।",
    },
  },

  // Phase 3: Image Tools (12 tools)
  {
    slug: "resize-image",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 4,
    isPopular: true,
    isEnabled: true,
    maxFileSizeMb: 25,
    name: { en: "Resize Image", hi: "इमेज रीसाइज़ करें" },
    description: {
      en: "Change image width and height in pixels while keeping crisp proportions.",
      hi: "इमेज की चौड़ाई और ऊँचाई पिक्सल में सही अनुपात के साथ बदलें।",
    },
  },
  {
    slug: "crop-image",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 25,
    name: { en: "Crop Image", hi: "इमेज क्रॉप करें" },
    description: {
      en: "Trim photos precisely using freeform or common aspect ratio presets.",
      hi: "अपनी पसंद या तय अनुपात के अनुसार फोटो को सटीक क्रॉप करें।",
    },
  },
  {
    slug: "compress-image",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 4,
    isPopular: true,
    isEnabled: true,
    maxFileSizeMb: 25,
    name: { en: "Compress Image", hi: "इमेज कम्प्रेस करें" },
    description: {
      en: "Shrink JPG, PNG, and WebP sizes to KB targets for forms and fast websites.",
      hi: "फॉर्म अपलोड के लिए JPG, PNG और WebP फोटो का KB साइज़ कम करें।",
    },
  },
  {
    slug: "jpg-to-png",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 25,
    name: { en: "JPG to PNG", hi: "JPG से PNG" },
    description: {
      en: "Convert JPEG photos into lossless PNG images in seconds.",
      hi: "JPEG फोटो को बिना क्वालिटी घटाए PNG में बदलें।",
    },
  },
  {
    slug: "png-to-jpg",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 25,
    name: { en: "PNG to JPG", hi: "PNG से JPG" },
    description: {
      en: "Convert heavy PNG files to smaller, widely compatible JPG images.",
      hi: "बड़ी PNG फ़ाइलों को छोटी और तेज़ JPG इमेज में बदलें।",
    },
  },
  {
    slug: "webp-converter",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 25,
    name: { en: "WebP Converter", hi: "WebP कन्वर्टर" },
    description: {
      en: "Convert images to or from modern WebP format for faster page loading.",
      hi: "तेज़ वेबसाइट लोडिंग के लिए इमेज को WebP में या वापस JPG/PNG में बदलें।",
    },
  },
  {
    slug: "background-removal",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 5,
    isEnabled: false,
    isDeferred: true,
    maxFileSizeMb: 15,
    name: { en: "AI Background Removal", hi: "AI बैकग्राउंड रिमूवल" },
    description: {
      en: "Optional v1.2 integration for automatic subject cutout using dedicated workers.",
      hi: "अलग वर्कर के साथ v1.2 में आने वाला स्वचालित बैकग्राउंड हटाने वाला टूल।",
    },
  },
  {
    slug: "watermark-image",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 25,
    name: { en: "Watermark Image", hi: "इमेज वॉटरमार्क" },
    description: {
      en: "Place a clean brand or copyright text watermark over your photos.",
      hi: "अपनी फोटो पर ब्रांड या कॉपीराइट टेक्स्ट वॉटरमार्क लगाएं।",
    },
  },
  {
    slug: "image-dpi-info",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 25,
    name: { en: "DPI Information", hi: "DPI जानकारी" },
    description: {
      en: "Check image resolution, pixel dimensions, color space, and print DPI.",
      hi: "इमेज का रिज़ॉल्यूशन, पिक्सल साइज़ और प्रिंट DPI जाँचें।",
    },
  },
  {
    slug: "flip-image",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 25,
    name: { en: "Flip Image", hi: "इमेज फ्लिप करें" },
    description: {
      en: "Mirror photos horizontally or vertically with one click.",
      hi: "एक क्लिक में फोटो को दाएँ-बाएँ या ऊपर-नीचे पलटें।",
    },
  },
  {
    slug: "rotate-image",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 25,
    name: { en: "Rotate Image", hi: "इमेज रोटेट करें" },
    description: {
      en: "Straighten tilted photos by rotating left, right, or exact degrees.",
      hi: "फोटो को बाएँ, दाएँ या सटीक डिग्री में घुमाएं।",
    },
  },
  {
    slug: "image-to-pdf",
    categorySlug: "image-tools",
    engineType: "image",
    phase: 4,
    isEnabled: true,
    maxFileSizeMb: 50,
    name: { en: "Image to PDF", hi: "इमेज से PDF" },
    description: {
      en: "Convert one or multiple images into a crisp, printable PDF file.",
      hi: "एक या कई इमेज को प्रिंट करने योग्य साफ PDF में बदलें।",
    },
  },

  // Phase 4: Passport & Printing (8 tools)
  {
    slug: "passport-photo-maker",
    categorySlug: "passport-photo",
    engineType: "passport",
    phase: 5,
    isPopular: true,
    isEnabled: true,
    maxFileSizeMb: 20,
    name: { en: "Passport Photo Maker", hi: "पासपोर्ट फोटो मेकर" },
    description: {
      en: "Crop, align with a live face guide, and export 300 DPI passport photos.",
      hi: "फेस गाइड की मदद से क्रॉप करके 300 DPI पासपोर्ट फोटो बनाएं।",
    },
  },
  {
    slug: "indian-passport-preset",
    categorySlug: "passport-photo",
    engineType: "passport",
    phase: 5,
    isEnabled: true,
    maxFileSizeMb: 20,
    name: { en: "Indian Passport Preset", hi: "भारतीय पासपोर्ट प्रीसेट" },
    description: {
      en: "Quick 35×45 mm and common exam/ID presets ready for manual verification.",
      hi: "35×45 मिमी व अन्य सामान्य परीक्षा/आईडी प्रीसेट के साथ तैयार साइज़।",
    },
  },
  {
    slug: "custom-photo-dimensions",
    categorySlug: "passport-photo",
    engineType: "passport",
    phase: 5,
    isEnabled: true,
    maxFileSizeMb: 20,
    name: { en: "Custom Photo Dimensions", hi: "कस्टम फोटो साइज़" },
    description: {
      en: "Set exact width and height in mm, cm, inches, or pixels at 300 DPI.",
      hi: "मिमी, सेमी, इंच या पिक्सल में अपना सटीक फोटो साइज़ सेट करें।",
    },
  },
  {
    slug: "photo-background-editor",
    categorySlug: "passport-photo",
    engineType: "passport",
    phase: 5,
    isEnabled: true,
    maxFileSizeMb: 20,
    name: { en: "Background Color Editor", hi: "बैकग्राउंड कलर एडिटर" },
    description: {
      en: "Adjust plain photo backgrounds to white, light blue, or light grey.",
      hi: "सादे बैकग्राउंड को सफ़ेद, हल्के नीले या ग्रे रंग में बदलें।",
    },
  },
  {
    slug: "sheet-4x6-generator",
    categorySlug: "printing-tools",
    engineType: "printing",
    phase: 5,
    isPopular: true,
    isEnabled: true,
    maxFileSizeMb: 20,
    name: { en: "4×6 Print Sheet", hi: "4×6 प्रिंट शीट" },
    description: {
      en: "Tile passport photos on a 4×6 inch sheet with subtle cutting guides.",
      hi: "कटिंग गाइड लाइन के साथ 4×6 इंच शीट पर कई पासपोर्ट फोटो सेट करें।",
    },
  },
  {
    slug: "sheet-a4-generator",
    categorySlug: "printing-tools",
    engineType: "printing",
    phase: 5,
    isEnabled: true,
    maxFileSizeMb: 20,
    name: { en: "A4 Print Sheet", hi: "A4 प्रिंट शीट" },
    description: {
      en: "Fill a full A4 page with evenly spaced photos for home or studio printing.",
      hi: "घर या स्टूडियो प्रिंटिंग के लिए पूरे A4 पेज पर फोटो ग्रिड बनाएं।",
    },
  },
  {
    slug: "print-preview",
    categorySlug: "printing-tools",
    engineType: "printing",
    phase: 5,
    isEnabled: true,
    maxFileSizeMb: 20,
    name: { en: "Print Preview", hi: "प्रिंट प्रीव्यू" },
    description: {
      en: "Inspect sheet dimensions, copy counts, and margins before exporting.",
      hi: "एक्सपोर्ट से पहले शीट का साइज़, कॉपी संख्या और मार्जिन जाँचें।",
    },
  },
  {
    slug: "print-pdf-export",
    categorySlug: "printing-tools",
    engineType: "printing",
    phase: 5,
    isEnabled: true,
    maxFileSizeMb: 20,
    name: { en: "Print-Ready PDF Export", hi: "प्रिंट-रेडी PDF एक्सपोर्ट" },
    description: {
      en: "Export physical-size PDF sheets meant to print accurately at 100% scale.",
      hi: "100% एक्चुअल साइज़ प्रिंट के लिए सटीक माप की PDF शीट डाउनलोड करें।",
    },
  },

  // Phase 5: Other Utilities & Calculators (10 tools)
  {
    slug: "qr-generator",
    categorySlug: "utilities",
    engineType: "client",
    phase: 6,
    isPopular: true,
    isEnabled: true,
    maxFileSizeMb: 5,
    name: { en: "QR Code Generator", hi: "QR कोड जनरेटर" },
    description: {
      en: "Create crisp QR codes for links, text, phone numbers, and Wi-Fi details.",
      hi: "लिंक, टेक्स्ट, फोन नंबर और Wi-Fi के लिए साफ QR कोड बनाएं।",
    },
  },
  {
    slug: "barcode-generator",
    categorySlug: "utilities",
    engineType: "client",
    phase: 6,
    isEnabled: true,
    maxFileSizeMb: 5,
    name: { en: "Barcode Generator", hi: "बारकोड जनरेटर" },
    description: {
      en: "Generate scannable CODE128, EAN13, and UPC barcodes instantly.",
      hi: "स्कैन करने योग्य CODE128, EAN13 और UPC बारकोड तुरंत बनाएं।",
    },
  },
  {
    slug: "word-counter",
    categorySlug: "utilities",
    engineType: "client",
    phase: 6,
    isEnabled: true,
    maxFileSizeMb: 2,
    name: { en: "Word Counter", hi: "वर्ड काउंटर" },
    description: {
      en: "Count words, sentences, paragraphs, and reading time in real time.",
      hi: "शब्द, वाक्य, पैराग्राफ़ और पढ़ने का अनुमानित समय तुरंत गिनें।",
    },
  },
  {
    slug: "character-counter",
    categorySlug: "utilities",
    engineType: "client",
    phase: 6,
    isEnabled: true,
    maxFileSizeMb: 2,
    name: { en: "Character Counter", hi: "कैरेक्टर काउंटर" },
    description: {
      en: "Track characters with or without spaces for SMS and social limits.",
      hi: "स्पेस के साथ और बिना अक्षरों की संख्या तुरंत चेक करें।",
    },
  },
  {
    slug: "case-converter",
    categorySlug: "utilities",
    engineType: "client",
    phase: 6,
    isEnabled: true,
    maxFileSizeMb: 2,
    name: { en: "Case Converter", hi: "केस कन्वर्टर" },
    description: {
      en: "Switch text between UPPERCASE, lowercase, Title Case, and more.",
      hi: "टेक्स्ट को UPPERCASE, lowercase, Title Case में तुरंत बदलें।",
    },
  },
  {
    slug: "percentage-calculator",
    categorySlug: "calculators",
    engineType: "client",
    phase: 6,
    isPopular: true,
    isEnabled: true,
    maxFileSizeMb: 1,
    name: { en: "Percentage Calculator", hi: "प्रतिशत कैलकुलेटर" },
    description: {
      en: "Calculate marks percentage, discounts, increases, and ratios quickly.",
      hi: "अंकों का प्रतिशत, छूट (डिस्काउंट) और वृद्धि तुरंत निकालें।",
    },
  },
  {
    slug: "age-calculator",
    categorySlug: "calculators",
    engineType: "client",
    phase: 6,
    isEnabled: true,
    maxFileSizeMb: 1,
    name: { en: "Age Calculator", hi: "उम्र कैलकुलेटर" },
    description: {
      en: "Find exact age in years, months, days, and next birthday countdown.",
      hi: "साल, महीने और दिनों में सटीक उम्र व अगला जन्मदिन जानें।",
    },
  },
  {
    slug: "unit-converter",
    categorySlug: "calculators",
    engineType: "client",
    phase: 6,
    isEnabled: true,
    maxFileSizeMb: 1,
    name: { en: "Unit Converter", hi: "यूनिट कन्वर्टर" },
    description: {
      en: "Convert length, weight, temperature, area, and digital storage units.",
      hi: "लंबाई, वज़न, तापमान, क्षेत्रफल और डिजिटल स्टोरेज यूनिट बदलें।",
    },
  },
  {
    slug: "json-formatter",
    categorySlug: "utilities",
    engineType: "client",
    phase: 6,
    isEnabled: true,
    maxFileSizeMb: 2,
    name: { en: "JSON Formatter", hi: "JSON फ़ॉर्मेटर" },
    description: {
      en: "Format, minify, and validate JSON data cleanly inside your browser.",
      hi: "ब्राउज़र में ही JSON डेटा को साफ, मिनिफ़ाई और सत्यापित करें।",
    },
  },
  {
    slug: "password-generator",
    categorySlug: "utilities",
    engineType: "client",
    phase: 6,
    isEnabled: true,
    maxFileSizeMb: 1,
    name: { en: "Password Generator", hi: "पासवर्ड जनरेटर" },
    description: {
      en: "Generate strong, cryptographically random passwords locally on your device.",
      hi: "अपने डिवाइस पर सुरक्षित और मज़बूत रैंडम पासवर्ड तुरंत बनाएं।",
    },
  },
];

// Deferred Document Conversion placeholders (shown gracefully on /document-tools as v1.2 optional integrations)
export const DEFERRED_DOCUMENT_ITEMS = [
  {
    slug: "word-to-pdf",
    name: { en: "Word to PDF", hi: "Word से PDF" },
    description: {
      en: "Scheduled for v1.2 once the optional LibreOffice worker container is attached.",
      hi: "वैकल्पिक LibreOffice वर्कर जुड़ने के बाद v1.2 में उपलब्ध होगा।",
    },
  },
  {
    slug: "pdf-to-word",
    name: { en: "PDF to Word", hi: "PDF से Word" },
    description: {
      en: "Scheduled for v1.2 to preserve server stability on low-budget hosting.",
      hi: "कम बजट वाले सर्वर की स्थिरता बनाए रखने के लिए v1.2 में जोड़ा जाएगा।",
    },
  },
  {
    slug: "excel-to-pdf",
    name: { en: "Excel to PDF", hi: "Excel से PDF" },
    description: {
      en: "Scheduled for v1.2 via isolated spreadsheet conversion workers.",
      hi: "आइसोलेटेड वर्कर के माध्यम से v1.2 में जोड़ा जाएगा।",
    },
  },
];

export function pickText(text: LocalizedText, locale: Locale): string {
  return locale === "hi" ? text.hi : text.en;
}

export function getCategoryBySlug(slug: string): CategoryDef | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function getToolsByCategory(slug: CategorySlug): ToolDef[] {
  return TOOLS.filter((t) => t.categorySlug === slug);
}

export function getPopularTools(): ToolDef[] {
  return TOOLS.filter((t) => t.isPopular && t.isEnabled);
}
