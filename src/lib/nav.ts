import { LayoutDashboard, CaseSensitive, Hash, BookOpen, GraduationCap, Mic, PenLine, Headphones, BookText, Puzzle, Award, Medal, Bot, BarChart3, Settings, type LucideIcon } from "lucide-react";

export type NavItem = { to: string; label: string; de: string; icon: LucideIcon; group: "main" | "skills" | "exams" | "account" };

export const NAV: NavItem[] = [
  { to: "/", label: "Dashboard", de: "Übersicht", icon: LayoutDashboard, group: "main" },
  { to: "/alphabet", label: "Alphabet", de: "Aussprache", icon: CaseSensitive, group: "main" },
  { to: "/numbers", label: "Numbers", de: "Zahlen", icon: Hash, group: "main" },
  { to: "/vocabulary", label: "Vocabulary", de: "Wortschatz", icon: BookOpen, group: "main" },
  { to: "/grammar", label: "Grammar", de: "Grammatik", icon: GraduationCap, group: "main" },
  { to: "/speaking", label: "Speaking", de: "Sprechen", icon: Mic, group: "skills" },
  { to: "/writing", label: "Writing", de: "Schreiben", icon: PenLine, group: "skills" },
  { to: "/listening", label: "Listening", de: "Hören", icon: Headphones, group: "skills" },
  { to: "/reading", label: "Reading", de: "Lesen", icon: BookText, group: "skills" },
  { to: "/games", label: "Games", de: "Spiele", icon: Puzzle, group: "skills" },
  { to: "/goethe", label: "Goethe Exam", de: "Prüfung", icon: Award, group: "exams" },
  { to: "/osd", label: "ÖSD Exam", de: "Prüfung", icon: Medal, group: "exams" },
  { to: "/tutor", label: "AI Tutor", de: "Tutor", icon: Bot, group: "exams" },
  { to: "/progress", label: "Progress", de: "Fortschritt", icon: BarChart3, group: "account" },
  { to: "/settings", label: "Settings", de: "Einstellungen", icon: Settings, group: "account" },
];

export const MOBILE_NAV = ["/", "/vocabulary", "/grammar", "/speaking", "/progress"];
