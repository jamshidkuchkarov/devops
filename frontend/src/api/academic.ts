import { apiRequest } from './client';

export interface Branch {
    id: number;
    name: string;
    type: string | null;
    students_count: number;
}

export interface SchoolClass {
    id: number;
    name: string;
    level: number | null;
    language: string | null;
    capacity: number | null;
    students_count: number;
    homeroom_teacher: string | null;
    branch?: { id: number; name: string };
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface Student {
    id: number;
    full_name: string;
    student_code: string | null;
    gender: string | null;
    date_of_birth: string | null;
    attendance?: { status: AttendanceStatus; comment: string | null } | null;
}

export interface LessonPeriod {
    number: number;
    label: string | null;
    start_time: string;
    end_time: string;
}

export interface Lesson {
    id: number;
    date: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    subject: string | null;
    teacher: string | null;
    is_substitute: boolean;
    room: string | null;
    group: string | null;
}

export interface WeekSchedule {
    week_start: string;
    days: { day_of_week: number; date: string }[];
    periods: LessonPeriod[];
    lessons: Lesson[];
}

export interface DayAttendance {
    date: string;
    summary: Record<AttendanceStatus | 'not_marked', number>;
    students: Student[];
}

async function getData<T>(path: string, signal?: AbortSignal): Promise<T> {
    const response = await apiRequest<{ data: T }>(path, { signal });

    return response.data;
}

export function listBranches(signal?: AbortSignal): Promise<Branch[]> {
    return getData('/academic/branches', signal);
}

export function listClasses(branchId: number, signal?: AbortSignal): Promise<SchoolClass[]> {
    return getData(`/academic/classes?branch_id=${branchId}`, signal);
}

export function getClass(classId: number, signal?: AbortSignal): Promise<SchoolClass> {
    return getData(`/academic/classes/${classId}`, signal);
}

export function listClassStudents(classId: number, signal?: AbortSignal): Promise<Student[]> {
    return getData(`/academic/classes/${classId}/students`, signal);
}

export function getClassSchedule(classId: number, week: string, signal?: AbortSignal): Promise<WeekSchedule> {
    return getData(`/academic/classes/${classId}/schedule?week=${week}`, signal);
}

export function getClassAttendance(classId: number, date: string, signal?: AbortSignal): Promise<DayAttendance> {
    return getData(`/academic/classes/${classId}/attendance?date=${date}`, signal);
}
