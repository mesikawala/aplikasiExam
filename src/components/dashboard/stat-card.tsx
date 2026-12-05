import {
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  GraduationCap,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { DashboardStatItem } from "@/types/academic";

const ICON_MAP = {
  users: Users,
  "graduation-cap": GraduationCap,
  "book-open": BookOpen,
  building: Building2,
  "clipboard-list": ClipboardList,
  "check-circle": CheckCircle2,
  clock: Clock,
  award: Award,
  "file-text": FileText,
} as const;

interface StatCardProps {
  stat: DashboardStatItem;
}

export function StatCard({ stat }: StatCardProps) {
  const Icon = ICON_MAP[stat.iconName];

  return (
    <Card className="border-slate-200 bg-white">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">{stat.label}</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900">
              {stat.value}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-700">
            <Icon className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">{stat.helper}</p>
      </CardContent>
    </Card>
  );
}

