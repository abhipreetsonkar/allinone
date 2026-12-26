import {
  Calculator,
  Files,
  FileText,
  Image as ImageIcon,
  Printer,
  Share2,
  UserSquare2,
  Wrench,
} from "lucide-react";

interface CategoryIconProps {
  name: string;
  className?: string;
}

export function CategoryIcon({ name, className = "h-5 w-5" }: CategoryIconProps) {
  switch (name) {
    case "Share2":
      return <Share2 className={className} />;
    case "FileText":
      return <FileText className={className} />;
    case "Image":
      return <ImageIcon className={className} />;
    case "UserSquare2":
      return <UserSquare2 className={className} />;
    case "Printer":
      return <Printer className={className} />;
    case "Files":
      return <Files className={className} />;
    case "Calculator":
      return <Calculator className={className} />;
    default:
      return <Wrench className={className} />;
  }
}
