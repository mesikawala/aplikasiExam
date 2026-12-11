"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { EditTeacherDialog } from "@/components/dashboard/edit-teacher-dialog";
import { Button } from "@/components/ui/button";

interface TeacherRowActionsProps {
  teacher: {
    id: string;
    fullName: string;
    email: string;
    nuptk: string;
    phone: string;
    subjectIds: string[];
    homeroomClassId: string;
  };
  subjects: Array<{ id: string; name: string }>;
  classes: Array<{ id: string; name: string; homeroomTeacherId: string | null }>;
}

export function TeacherRowActions({ teacher, subjects, classes }: TeacherRowActionsProps) {
  const [open, setOpen] = useState(false);
  const availableClasses = classes.filter(
    (item) => !item.homeroomTeacherId || item.homeroomTeacherId === teacher.id
  );

  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        <Pencil className="h-3.5 w-3.5" />
        Edit
      </Button>
      <EditTeacherDialog
        teacher={teacher}
        subjects={subjects}
        classes={availableClasses.map(({ id, name }) => ({ id, name }))}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
