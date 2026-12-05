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
import { Card } from "@/components/ui/card";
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
  const isLeadStat = stat.id === "total-students";

  return (
    <Card className={`border-slate-200 shadow-none ${isLeadStat ? "border-[#174a78] bg-[#174a78]" : "bg-white"}`}>
      <div className="flex min-h-36 items-start justify-between gap-4 p-5 sm:p-6">
        <div className="flex min-h-24 flex-col">
          <p className={`text-xs ${isLeadStat ? "text-blue-100" : "text-slate-600"}`}>
            {stat.label}
          </p>
          <p className={`mt-3 text-3xl font-medium tabular-nums tracking-tight ${isLeadStat ? "text-white" : "text-slate-900"}`}>
            {stat.value}
          </p>
          <p className={`mt-auto pt-3 text-xs leading-5 ${isLeadStat ? "text-blue-100" : "text-slate-600"}`}>
            {stat.helper}
          </p>
        </div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isLeadStat ? "bg-white/12 text-white" : "bg-slate-100 text-slate-600"}`}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </div>
      </div>
    </Card>
  );
}
