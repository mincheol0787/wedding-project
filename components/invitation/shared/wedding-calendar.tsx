import { dDayLabel, weddingCalendarMonth } from "@/lib/invitation/calendar";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function WeddingCalendar({ date, compact = false }: { date: Date; compact?: boolean }) {
  const { year, month, day, weeks } = weddingCalendarMonth(date);

  return (
    <div className="mx-auto max-w-xs text-center">
      <p className={`${compact ? "text-sm" : "text-lg"} font-semibold text-ink`}>
        {year}년 {month}월
      </p>
      <table className={`mt-3 w-full table-fixed ${compact ? "text-[11px]" : "text-sm"} text-ink/70`}>
        <thead>
          <tr>
            {WEEKDAYS.map((weekday, index) => (
              <th className={`pb-2 font-medium ${index === 0 ? "text-rose" : ""}`} key={weekday} scope="col">
                {weekday}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, row) => (
            <tr key={row}>
              {week.map((cell, column) => (
                <td className="py-1" key={column}>
                  {cell === day ? (
                    <span
                      aria-label={`${month}월 ${day}일 예식일`}
                      className={`mx-auto grid ${compact ? "h-6 w-6" : "h-8 w-8"} place-items-center rounded-full bg-rose text-white`}
                    >
                      {cell}
                    </span>
                  ) : (
                    <span className={column === 0 && cell ? "text-rose" : ""}>{cell ?? ""}</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {/* D-day는 보는 날짜에 따라 달라 서버·브라우저 렌더가 자정 무렵 다를 수 있다. */}
      <p className={`${compact ? "mt-2 text-xs" : "mt-4 text-base"} font-semibold text-rose`} suppressHydrationWarning>
        {dDayLabel(date)}
      </p>
    </div>
  );
}
