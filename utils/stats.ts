import { AbsenceReason, DailyReport, Employee } from "@/types";
import { average } from "@/utils/date";
import { getEmployeeLabel, getReasonLabel } from "@/utils/report";

export type DailySeriesPoint = {
  date: string;
  lateCount: number;
  absenceCount: number;
  visitorCount: number;
  incidentCount: number;
};

export type LateEmployeeStat = {
  employeeId: string;
  label: string;
  lateCount: number;
  totalLateMinutes: number;
  averageLateMinutes: number;
  averageArrivalMinutes: number;
};

export type AbsenceEmployeeStat = {
  employeeId: string;
  label: string;
  absenceCount: number;
};

export type ReasonStat = {
  reasonId: string;
  label: string;
  count: number;
};

export type ReportAnalytics = {
  reportCount: number;
  daysCovered: number;
  totalLate: number;
  totalAbsence: number;
  totalVisitors: number;
  totalIncidents: number;
  totalLateMinutes: number;
  uniqueLateEmployees: number;
  uniqueAbsentEmployees: number;
  averageLateMinutes: number;
  averageArrivalMinutes: number;
  peakIncidentDay?: DailySeriesPoint;
  dailySeries: DailySeriesPoint[];
  topLateEmployees: LateEmployeeStat[];
  topAbsentEmployees: AbsenceEmployeeStat[];
  reasonBreakdown: ReasonStat[];
};

function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return 0;
  }

  return hours * 60 + minutes;
}

export function formatMinutesToClock(totalMinutes: number) {
  const safeMinutes = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safeMinutes / 60);
  const minutes = safeMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function buildReportAnalytics(params: {
  reports: DailyReport[];
  employees: Employee[];
  absenceReasons: AbsenceReason[];
}) {
  const { reports, employees, absenceReasons } = params;
  const sortedReports = [...reports].sort((left, right) => left.date.localeCompare(right.date));

  const lateByEmployee = new Map<
    string,
    { count: number; totalLateMinutes: number; arrivals: number[] }
  >();
  const absenceByEmployee = new Map<string, number>();
  const reasonCounts = new Map<string, number>();

  const dailySeries: DailySeriesPoint[] = sortedReports.map((report) => {
    report.lateEntries.forEach((entry) => {
      const current = lateByEmployee.get(entry.employeeId) || {
        count: 0,
        totalLateMinutes: 0,
        arrivals: [],
      };
      current.count += 1;
      current.totalLateMinutes += entry.minutesLate;
      current.arrivals.push(toMinutes(entry.arrivalTime));
      lateByEmployee.set(entry.employeeId, current);
    });

    report.absenceEntries.forEach((entry) => {
      absenceByEmployee.set(
        entry.employeeId,
        (absenceByEmployee.get(entry.employeeId) || 0) + 1,
      );
      reasonCounts.set(entry.reasonId, (reasonCounts.get(entry.reasonId) || 0) + 1);
    });

    return {
      date: report.date,
      lateCount: report.lateEntries.length,
      absenceCount: report.absenceEntries.length,
      visitorCount: report.visitorCount,
      incidentCount: report.lateEntries.length + report.absenceEntries.length,
    };
  });

  const totalLate = dailySeries.reduce((sum, point) => sum + point.lateCount, 0);
  const totalAbsence = dailySeries.reduce((sum, point) => sum + point.absenceCount, 0);
  const totalVisitors = dailySeries.reduce((sum, point) => sum + point.visitorCount, 0);
  const totalIncidents = totalLate + totalAbsence;
  const totalLateMinutes = Array.from(lateByEmployee.values()).reduce(
    (sum, item) => sum + item.totalLateMinutes,
    0,
  );
  const arrivalValues = Array.from(lateByEmployee.values()).flatMap(
    (item) => item.arrivals,
  );

  const topLateEmployees: LateEmployeeStat[] = Array.from(lateByEmployee.entries())
    .map(([employeeId, item]) => ({
      employeeId,
      label: getEmployeeLabel(employeeId, employees),
      lateCount: item.count,
      totalLateMinutes: item.totalLateMinutes,
      averageLateMinutes: average(
        item.count ? [item.totalLateMinutes / item.count] : [],
      ),
      averageArrivalMinutes: average(item.arrivals),
    }))
    .sort((left, right) => {
      if (right.lateCount !== left.lateCount) {
        return right.lateCount - left.lateCount;
      }
      return right.averageLateMinutes - left.averageLateMinutes;
    });

  const topAbsentEmployees: AbsenceEmployeeStat[] = Array.from(absenceByEmployee.entries())
    .map(([employeeId, absenceCount]) => ({
      employeeId,
      label: getEmployeeLabel(employeeId, employees),
      absenceCount,
    }))
    .sort((left, right) => right.absenceCount - left.absenceCount);

  const reasonBreakdown: ReasonStat[] = Array.from(reasonCounts.entries())
    .map(([reasonId, count]) => ({
      reasonId,
      label: getReasonLabel(reasonId, absenceReasons),
      count,
    }))
    .sort((left, right) => right.count - left.count);

  const peakIncidentDay = [...dailySeries].sort(
    (left, right) => right.incidentCount - left.incidentCount,
  )[0];

  const averageLateMinutes = totalLate ? totalLateMinutes / totalLate : 0;
  const averageArrivalMinutes = arrivalValues.length ? average(arrivalValues) : 0;

  return {
    reportCount: sortedReports.length,
    daysCovered: sortedReports.length,
    totalLate,
    totalAbsence,
    totalVisitors,
    totalIncidents,
    totalLateMinutes,
    uniqueLateEmployees: lateByEmployee.size,
    uniqueAbsentEmployees: absenceByEmployee.size,
    averageLateMinutes,
    averageArrivalMinutes,
    peakIncidentDay,
    dailySeries,
    topLateEmployees,
    topAbsentEmployees,
    reasonBreakdown,
  } satisfies ReportAnalytics;
}
