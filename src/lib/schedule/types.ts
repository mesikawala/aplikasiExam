export interface ScheduleSubject {
  name: string;
  classes?: string;
}

export interface RoomSupervisor {
  room: number;
  teacher: string;
}

export interface ScheduleRow {
  day: string;
  date: string;
  time: string;
  subjects: ScheduleSubject[];
  supervisors: RoomSupervisor[];
  isBreak?: boolean;
}

export interface SchoolScheduleData {
  title: string;
  dateRange: string;
  sourceFileName?: string;
  rows: ScheduleRow[];
}
