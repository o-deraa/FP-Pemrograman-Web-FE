import { REPORT_LABELS, REPORT_STATUSES } from "../../../../constants/domain";
import { MARK_CLASS, STATUS_MARKS } from "./statusMarker";

export function MapLegend() {
  return (
    <ul aria-label="Legenda status" className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-700">
      {REPORT_STATUSES.map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`${MARK_CLASS} ${STATUS_MARKS[status].className}`}>{STATUS_MARKS[status].code}</span>
          {REPORT_LABELS[status]}
        </li>
      ))}
    </ul>
  );
}
