import { z } from "zod";

// FormData.get은 없는 칸을 null로 주므로, 선택 항목은 null을 받아 undefined로 바꾼다.
const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || undefined);

export const createScheduleSchema = z.object({
  title: z.string({ message: "일정 제목을 입력해주세요." }).trim().min(1, "일정 제목을 입력해주세요."),
  description: optionalText,
  category: z.enum(["MEETING", "VENUE", "STUDIO", "DRESS", "MAKEUP", "INVITATION", "VIDEO", "PAYMENT", "TODO"], {
    message: "일정 종류를 선택해주세요."
  }),
  date: z.string({ message: "날짜를 선택해주세요." }).min(1, "날짜를 선택해주세요."),
  time: optionalText,
  isAllDay: z.boolean().default(false)
});

export const updateScheduleSchema = createScheduleSchema.extend({
  eventId: z.string({ message: "일정을 찾을 수 없습니다." }).min(1, "일정을 찾을 수 없습니다."),
  isCompleted: z.boolean()
});
