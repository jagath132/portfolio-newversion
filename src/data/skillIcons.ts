import {
  Activity, Award, BarChart3, Binary, BookOpen, Box, Boxes, Briefcase, CheckCircle2,
  Cloud, Code, Coffee, Compass, Cpu, Database, FileCode2, FileJson, FileSpreadsheet,
  Flame, FolderGit2, GitBranch, Github, Globe, Layers, Layout, Lock, PieChart,
  SearchCheck, Server, Settings, ShieldCheck, Sliders, Smartphone, Sparkles,
  Terminal, TrendingUp, User, Workflow, Wrench, Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { iconNames } from './iconNames';

const icons = {
  Activity, Award, BarChart3, Binary, BookOpen, Box, Boxes, Briefcase, CheckCircle2,
  Cloud, Code, Coffee, Compass, Cpu, Database, FileCode2, FileJson, FileSpreadsheet,
  Flame, FolderGit2, GitBranch, Github, Globe, Layers, Layout, Lock, PieChart,
  SearchCheck, Server, Settings, ShieldCheck, Sliders, Smartphone, Sparkles,
  Terminal, TrendingUp, User, Workflow, Wrench, Zap,
} satisfies Record<(typeof iconNames)[number], LucideIcon>;

export function skillIcon(name: string): LucideIcon {
  return Object.hasOwn(icons, name) ? icons[name as keyof typeof icons] : FileCode2;
}
