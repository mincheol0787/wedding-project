"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { guestSides } from "@/lib/invitation/share-links";
import { ledgerMethods, type LedgerMethod } from "@/lib/invitation/ledger";
import { parseLedgerCsv, planLedgerImport } from "@/lib/invitation/ledger-import";
import { findLedgerInvitation } from "@/server/invitations/ledger";

export type LedgerState = { error?: string; message?: string };

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null);

const entrySchema = z.object({
  name: z.string().trim().min(1, "이름을 입력해 주세요.").max(40, "이름은 40자까지입니다."),
  phone: optionalText(30),
  side: z.enum(guestSides),
  relation: optionalText(40),
  amount: z
    .string()
    .transform((value) => value.replace(/[^\d]/g, ""))
    .transform((value) => (value ? Number(value) : null))
    .refine((value) => value === null || value <= 100_000_000, "금액이 너무 큽니다."),
  method: z.string().transform((value) => (value in ledgerMethods ? (value as LedgerMethod) : null)),
  attended: z.enum(["", "yes", "no"]).transform((value) => (value === "" ? null : value === "yes")),
  thanked: z.boolean(),
  memo: optionalText(200)
});

async function ledgerFor(projectId: string) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return findLedgerInvitation(projectId, session.user.id);
}

export async function saveLedgerEntryAction(projectId: string, _: LedgerState, formData: FormData): Promise<LedgerState> {
  const invitation = await ledgerFor(projectId);
  if (!invitation) return { error: "장부를 볼 수 있는 권한이 없습니다." };

  const entryId = formData.get("entryId")?.toString();
  const where = entryId ? { id: entryId, invitationProjectId: invitation.id, deletedAt: null } : undefined;
  const path = `/dashboard/projects/${projectId}/invitation/ledger`;

  if (where && formData.get("intent") === "delete") {
    const result = await prisma.guestLedgerEntry.updateMany({ where, data: { deletedAt: new Date() } });
    revalidatePath(path);
    return result.count ? { message: "장부에서 지웠습니다." } : { error: "이미 지워진 줄입니다." };
  }

  const text = (key: string) => formData.get(key)?.toString() ?? "";
  const parsed = entrySchema.safeParse({
    name: text("name"),
    phone: text("phone"),
    side: text("side") || "UNKNOWN",
    relation: text("relation"),
    amount: text("amount"),
    method: text("method"),
    attended: text("attended"),
    thanked: formData.get("thanked") === "on",
    memo: text("memo")
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요." };

  if (where) {
    const result = await prisma.guestLedgerEntry.updateMany({
      where,
      data: { ...parsed.data, duplicateSuspect: false }
    });
    if (!result.count) return { error: "장부 줄을 찾을 수 없습니다." };
  } else {
    const sameName = await prisma.guestLedgerEntry.count({
      where: { invitationProjectId: invitation.id, deletedAt: null, name: parsed.data.name }
    });
    await prisma.guestLedgerEntry.create({
      data: { ...parsed.data, invitationProjectId: invitation.id, duplicateSuspect: sameName > 0 }
    });
  }

  revalidatePath(path);
  return { message: where ? "저장했습니다." : "하객을 추가했습니다." };
}

export async function importLedgerCsvAction(projectId: string, _: LedgerState, formData: FormData): Promise<LedgerState> {
  const invitation = await ledgerFor(projectId);
  if (!invitation) return { error: "장부를 볼 수 있는 권한이 없습니다." };

  const file = formData.get("file");
  if (!(file instanceof File) || !file.size) return { error: "CSV 파일을 골라 주세요." };
  if (file.size > 1024 * 1024) return { error: "1MB 이하의 CSV 파일만 올릴 수 있습니다." };

  const { rows, error } = parseLedgerCsv(await file.text());
  if (error) return { error };
  if (!rows.length) return { error: "올릴 줄이 없습니다." };

  const existing = await prisma.guestLedgerEntry.findMany({
    where: { invitationProjectId: invitation.id, deletedAt: null },
    select: { id: true, name: true, phone: true }
  });
  const plan = planLedgerImport(existing, rows);

  await prisma.$transaction([
    ...plan.updates.map(({ id, row }) =>
      prisma.guestLedgerEntry.update({
        where: { id },
        data: {
          name: row.name,
          ...(row.side !== "UNKNOWN" ? { side: row.side } : {}),
          ...(row.amount !== null ? { amount: row.amount } : {}),
          ...(row.memo ? { memo: row.memo } : {})
        }
      })
    ),
    prisma.guestLedgerEntry.createMany({
      data: plan.creates.map(({ row, duplicateSuspect }) => ({
        ...row,
        invitationProjectId: invitation.id,
        duplicateSuspect
      }))
    })
  ]);

  revalidatePath(`/dashboard/projects/${projectId}/invitation/ledger`);
  const suspects = plan.creates.filter((create) => create.duplicateSuspect).length;
  return {
    message: `새로 ${plan.creates.length}명, 기존 ${plan.updates.length}명 반영했습니다.${
      suspects ? ` 이름이 겹치는 ${suspects}명은 '중복 의심'으로 표시했습니다.` : ""
    }`
  };
}
