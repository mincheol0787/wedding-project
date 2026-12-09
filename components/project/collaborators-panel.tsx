"use client";

import { useState, useTransition } from "react";
import { removeCollaboratorAction, setInviteLinkAction } from "@/app/dashboard/projects/[projectId]/member-actions";

type Collaborator = {
  id: string;
  role: "OWNER" | "EDITOR" | "VIEWER";
  name: string | null;
  email: string;
};

type CollaboratorsPanelProps = {
  projectId: string;
  isOwner: boolean;
  inviteUrl: string | null;
  collaborators: Collaborator[];
};

export function CollaboratorsPanel({ projectId, isOwner, inviteUrl, collaborators }: CollaboratorsPanelProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);

  function run(action: () => Promise<{ error?: string }>) {
    startTransition(async () => {
      setError(undefined);
      setCopied(false);
      setError((await action()).error);
    });
  }

  return (
    <section className="rounded-md border border-ink/10 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose">Together</p>
      <h2 className="mt-2 text-2xl font-semibold text-ink">함께 편집</h2>
      <p className="mt-2 text-sm leading-6 text-ink/60">
        배우자에게 초대 링크를 보내면 같은 청첩장과 일정을 함께 수정할 수 있어요.
      </p>

      <ul className="mt-4 grid gap-2 text-sm">
        {collaborators.map((member) => (
          <li className="flex items-center justify-between gap-3 rounded-md border border-ink/10 px-3 py-2" key={member.id}>
            <span className="min-w-0">
              <span className="block truncate font-medium text-ink">{member.name || member.email}</span>
              <span className="block truncate text-xs text-ink/50">
                {member.role === "OWNER" ? "만든 사람" : "편집자"} · {member.email}
              </span>
            </span>
            {isOwner && member.role !== "OWNER" ? (
              <button
                className="shrink-0 rounded-md border border-ink/15 px-3 py-2 text-xs font-medium text-ink"
                disabled={pending}
                onClick={() => {
                  if (window.confirm(`${member.name || member.email}님을 편집자에서 내보낼까요?`)) {
                    run(() => removeCollaboratorAction(projectId, member.id));
                  }
                }}
                type="button"
              >
                내보내기
              </button>
            ) : null}
          </li>
        ))}
      </ul>

      {isOwner ? (
        <div className="mt-4 grid gap-2 text-sm">
          {inviteUrl ? (
            <>
              <p className="break-all rounded-md bg-porcelain px-3 py-2 text-xs text-ink/70">{inviteUrl}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  className="rounded-md bg-ink px-3 py-2 text-xs font-medium text-white"
                  onClick={async () => {
                    await navigator.clipboard.writeText(inviteUrl);
                    setCopied(true);
                  }}
                  type="button"
                >
                  {copied ? "복사했습니다" : "초대 링크 복사"}
                </button>
                <button
                  className="rounded-md border border-ink/15 px-3 py-2 text-xs font-medium text-ink"
                  disabled={pending}
                  onClick={() => run(() => setInviteLinkAction(projectId, false))}
                  type="button"
                >
                  링크 끄기
                </button>
              </div>
              <p className="text-xs text-ink/50">링크를 아는 사람은 누구나 편집자가 될 수 있어요. 초대가 끝나면 꺼 두세요.</p>
            </>
          ) : (
            <button
              className="rounded-md border border-ink/15 px-4 py-3 text-sm font-medium text-ink"
              disabled={pending}
              onClick={() => run(() => setInviteLinkAction(projectId, true))}
              type="button"
            >
              {pending ? "만드는 중..." : "초대 링크 만들기"}
            </button>
          )}
        </div>
      ) : null}
      {error ? <p className="mt-3 text-sm text-rose" role="alert">{error}</p> : null}
    </section>
  );
}
