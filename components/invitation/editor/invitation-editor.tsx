"use client";

import Image from "next/image";
import { useActionState, useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import { InvitationLivePreview } from "@/components/invitation/editor/invitation-live-preview";
import { KakaoMapEmbed } from "@/components/invitation/shared/kakao-map";
import {
  saveInvitationAction,
  type InvitationSaveState
} from "@/app/dashboard/projects/[projectId]/invitation/actions";
import {
  createDefaultInvitationConfig,
  getDefaultFontPreset,
  getDefaultSectionOrder,
  invitationFontPresets,
  invitationSectionIds,
  NOTICE_MAX,
  INTERVIEW_MAX,
  TIMELINE_MAX,
  youtubeVideoId,
  type InvitationInterview,
  type InvitationNotice,
  type InvitationTimelineItem,
  invitationTemplates,
  type BankAccount,
  type InvitationConfig,
  type InvitationGalleryItem,
  type InvitationSectionId,
  type InvitationTemplateId
} from "@/lib/invitation/types";
import { upload } from "@vercel/blob/client";
import { thanksConfig } from "@/lib/invitation/thanks";
import { BGM_MAX_BYTES, GALLERY_MAX, type InvitationSaveIntent } from "@/lib/invitation/publish";
import { createId } from "@/lib/video/editor-state";

type PlaceSearchResult = {
  id: string;
  name: string;
  address: string;
  roadAddress: string;
  lat: string;
  lng: string;
  phone?: string;
  placeUrl?: string;
};

type InvitationEditorProps = {
  projectId: string;
  previewUrl: string;
  publicUrl: string | null;
  defaults: {
    status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED";
    publicSlug: string;
    title: string;
    groomName: string;
    brideName: string;
    groomFatherName: string;
    groomMotherName: string;
    brideFatherName: string;
    brideMotherName: string;
    contactPhoneGroom: string;
    contactPhoneBride: string;
    eventDate: string;
    venueName: string;
    venueAddress: string;
    venueDetail: string;
    greeting: string;
    mapProvider: string;
    mapLat: string;
    mapLng: string;
    gallery: InvitationGalleryItem[];
    config: InvitationConfig;
  };
};

type InvitationEditorSnapshot = {
  form: InvitationEditorProps["defaults"] extends infer Defaults
    ? Defaults extends { config: InvitationConfig; gallery: InvitationGalleryItem[] }
      ? Omit<Defaults, "config" | "gallery" | "status">
      : never
    : never;
  gallery: InvitationGalleryItem[];
  config: InvitationConfig;
  placeQuery: string;
};

const initialState: InvitationSaveState = {};
const maxHistoryItems = 24;
type PreviewTargetId = InvitationSectionId | "cover";

export function InvitationEditor({
  projectId,
  previewUrl,
  publicUrl,
  defaults
}: InvitationEditorProps) {
  const [form, setForm] = useState({
    publicSlug: defaults.publicSlug,
    title: defaults.title,
    groomName: defaults.groomName,
    brideName: defaults.brideName,
    groomFatherName: defaults.groomFatherName,
    groomMotherName: defaults.groomMotherName,
    brideFatherName: defaults.brideFatherName,
    brideMotherName: defaults.brideMotherName,
    contactPhoneGroom: defaults.contactPhoneGroom,
    contactPhoneBride: defaults.contactPhoneBride,
    eventDate: defaults.eventDate,
    venueName: defaults.venueName,
    venueAddress: defaults.venueAddress,
    venueDetail: defaults.venueDetail,
    greeting: defaults.greeting,
    mapProvider: defaults.mapProvider || "kakao",
    mapLat: defaults.mapLat,
    mapLng: defaults.mapLng
  });
  const [gallery, setGallery] = useState(defaults.gallery);
  const [config, setConfig] = useState<InvitationConfig>({
    ...createDefaultInvitationConfig(defaults.config.templateId),
    ...defaults.config,
    design: {
      ...createDefaultInvitationConfig(defaults.config.templateId).design,
      ...defaults.config.design,
      fontPreset:
        defaults.config.design?.fontPreset ?? getDefaultFontPreset(defaults.config.templateId)
    }
  });
  const [placeQuery, setPlaceQuery] = useState(defaults.config.placeSearch.query);
  const [placeResults, setPlaceResults] = useState<PlaceSearchResult[]>([]);
  const [placeSearchError, setPlaceSearchError] = useState<string>();
  const [galleryError, setGalleryError] = useState<string>();
  const [bgmStatus, setBgmStatus] = useState<string>();
  const [thanksPreview, setThanksPreview] = useState(false);

  async function handleBgmFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type !== "audio/mpeg" && !file.name.toLowerCase().endsWith(".mp3")) {
      setBgmStatus("mp3 파일만 올릴 수 있습니다.");
      return;
    }
    if (file.size > BGM_MAX_BYTES) {
      setBgmStatus("10MB 이하의 mp3 파일을 골라 주세요.");
      return;
    }
    setBgmStatus("uploading");
    try {
      const blob = await upload(`bgm/${file.name}`, file, {
        access: "public",
        contentType: "audio/mpeg",
        handleUploadUrl: "/api/uploads/audio"
      });
      setConfig((current) => ({ ...current, bgmUrl: blob.url }));
      setBgmStatus("음원을 올렸습니다. 저장하면 청첩장에 반영됩니다.");
    } catch (error) {
      console.error(error);
      setBgmStatus("음원을 올리지 못했습니다. 잠시 후 다시 시도하거나 https 주소를 직접 넣어 주세요.");
    }
  }
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [submitIntent, setSubmitIntent] = useState<InvitationSaveIntent>("save");
  const [draggingSectionId, setDraggingSectionId] = useState<InvitationSectionId | null>(null);
  const [history, setHistory] = useState<InvitationEditorSnapshot[]>([]);
  const [future, setFuture] = useState<InvitationEditorSnapshot[]>([]);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const lastSnapshotRef = useRef<string | null>(null);
  const isRestoringSnapshotRef = useRef(false);

  const action = saveInvitationAction.bind(null, projectId);
  const [state, formAction, pending] = useActionState(action, initialState);

  const galleryJson = useMemo(() => JSON.stringify(gallery), [gallery]);
  const configJson = useMemo(
    () =>
      JSON.stringify({
        ...config,
        placeSearch: {
          ...config.placeSearch,
          query: placeQuery
        }
      }),
    [config, placeQuery]
  );
  const currentSnapshot = useMemo<InvitationEditorSnapshot>(
    () => ({
      form,
      gallery,
      config,
      placeQuery
    }),
    [config, form, gallery, placeQuery]
  );
  const preflightItems = useMemo(
    () => [
      { label: "신랑/신부 이름", done: Boolean(form.groomName.trim() && form.brideName.trim()), required: true },
      { label: "예식 일시", done: Boolean(form.eventDate), required: true },
      { label: "예식 장소", done: Boolean(form.venueName.trim() && form.venueAddress.trim()), required: true },
      { label: "인사말", done: !config.visibility.greeting || Boolean(form.greeting.trim()), required: false },
      { label: "사진", done: !config.visibility.gallery || gallery.length > 0, required: false },
      { label: "지도", done: !config.visibility.location || Boolean(form.mapLat && form.mapLng), required: false }
    ],
    [config.visibility.gallery, config.visibility.greeting, config.visibility.location, form, gallery.length]
  );
  const requiredPreflightReady = preflightItems
    .filter((item) => item.required)
    .every((item) => item.done);
  const visibleSectionCount = Object.values(config.visibility).filter(Boolean).length;

  useEffect(() => {
    const serialized = JSON.stringify(currentSnapshot);

    if (lastSnapshotRef.current === null) {
      lastSnapshotRef.current = serialized;
      return;
    }

    if (isRestoringSnapshotRef.current) {
      lastSnapshotRef.current = serialized;
      isRestoringSnapshotRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      if (serialized === lastSnapshotRef.current) {
        return;
      }

      const previousSnapshot = JSON.parse(lastSnapshotRef.current ?? serialized) as InvitationEditorSnapshot;
      setHistory((current) => [...current.slice(-(maxHistoryItems - 1)), previousSnapshot]);
      setFuture([]);
      lastSnapshotRef.current = serialized;
    }, 650);

    return () => window.clearTimeout(timer);
  }, [currentSnapshot]);

  const serializedSnapshot = useMemo(() => JSON.stringify(currentSnapshot), [currentSnapshot]);
  const [savedSnapshot, setSavedSnapshot] = useState(serializedSnapshot);
  const submittedSnapshotRef = useRef(serializedSnapshot);
  const isDirty = serializedSnapshot !== savedSnapshot;
  const canAutoSave = !publicUrl && Boolean(form.title.trim() && form.groomName.trim() && form.brideName.trim());

  // 서버가 저장을 끝내면 그 시점의 내용을 저장본으로 기록한다.
  useEffect(() => {
    if (state.message && !state.error) {
      setSavedSnapshot(submittedSnapshotRef.current);
      setLastSavedAt(new Date());
    }
  }, [state]);

  // 공개 전 청첩장만 자동저장한다. 공개 중에는 고치는 도중의 글이 하객에게 바로 보이면 안 된다.
  useEffect(() => {
    // 같은 내용으로 이미 실패했다면 고칠 때까지 다시 보내지 않는다.
    const failedSameContent = Boolean(state.error) && serializedSnapshot === submittedSnapshotRef.current;
    if (!isDirty || pending || !canAutoSave || failedSameContent) {
      return;
    }

    const timer = window.setTimeout(() => {
      const saveButton = formRef.current?.querySelector<HTMLButtonElement>('button[value="save"]');
      if (saveButton) {
        setSubmitIntent("save");
        formRef.current?.requestSubmit(saveButton);
      }
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [canAutoSave, isDirty, pending, serializedSnapshot, state.error]);

  useEffect(() => {
    if (!isDirty) {
      return;
    }

    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  async function handleGalleryUpload(files: FileList | null) {
    if (!files?.length) {
      return;
    }

    setGalleryError(undefined);
    const room = GALLERY_MAX - gallery.length;
    if (room <= 0) {
      setGalleryError(`사진은 ${GALLERY_MAX}장까지 올릴 수 있습니다.`);
      return;
    }

    try {
      const uploaded = await Promise.all(
        Array.from(files)
          .filter((file) => file.type.startsWith("image/"))
          .slice(0, room)
          .map(async (file) => ({
            id: createId("gallery"),
            fileName: file.name,
            ...(await uploadGalleryPhoto(file)),
            alt: file.name
          }))
      );
      setGallery((current) => [...current, ...uploaded].slice(0, GALLERY_MAX));
      if (uploaded[0] && !config.galleryOptions.mainImageId && gallery.length === 0) {
        updateGalleryOption("mainImageId", uploaded[0].id);
      }
    } catch (error) {
      setGalleryError(error instanceof Error ? error.message : "사진을 올리지 못했습니다.");
    }
  }

  async function handlePlaceSearch() {
    if (!placeQuery.trim() || isSearchingPlaces) {
      return;
    }

    setIsSearchingPlaces(true);
    setPlaceSearchError(undefined);

    try {
      const response = await fetch(`/api/places/search?q=${encodeURIComponent(placeQuery.trim())}`);
      const json = (await response.json()) as {
        error?: string;
        warning?: string;
        results?: PlaceSearchResult[];
      };

      if (!response.ok || json.error) {
        setPlaceSearchError(json.error ?? "장소 검색에 실패했습니다.");
        setPlaceResults([]);
        return;
      }

      setPlaceResults(json.results ?? []);
      setPlaceSearchError(json.warning);
      if (!(json.results ?? []).length) {
        setPlaceSearchError("검색 결과가 없습니다. 장소명을 조금 다르게 입력해 보세요.");
      }
    } catch {
      setPlaceSearchError("장소 검색 중 문제가 발생했습니다.");
      setPlaceResults([]);
    } finally {
      setIsSearchingPlaces(false);
    }
  }

  function restoreSnapshot(snapshot: InvitationEditorSnapshot) {
    isRestoringSnapshotRef.current = true;
    setForm(snapshot.form);
    setGallery(snapshot.gallery);
    setConfig(snapshot.config);
    setPlaceQuery(snapshot.placeQuery);
  }

  function undoEdit() {
    setHistory((current) => {
      const previous = current.at(-1);

      if (!previous) {
        return current;
      }

      setFuture((futureItems) => [currentSnapshot, ...futureItems].slice(0, maxHistoryItems));
      restoreSnapshot(previous);
      return current.slice(0, -1);
    });
  }

  function redoEdit() {
    setFuture((current) => {
      const next = current[0];

      if (!next) {
        return current;
      }

      setHistory((historyItems) => [...historyItems.slice(-(maxHistoryItems - 1)), currentSnapshot]);
      restoreSnapshot(next);
      return current.slice(1);
    });
  }

  function scrollPreviewToSection(sectionId: PreviewTargetId) {
    const previewPanel = previewScrollRef.current;
    const target = previewPanel?.querySelector<HTMLElement>(`[data-preview-section="${sectionId}"]`);

    if (!previewPanel || !target) {
      return;
    }

    const containerRect = previewPanel.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const nextTop = previewPanel.scrollTop + (targetRect.top - containerRect.top) - 16;

    previewPanel.scrollTo({
      top: Math.max(0, nextTop),
      behavior: "smooth"
    });
  }

  function syncPreviewFromEditorEvent(event: SyntheticEvent<HTMLElement>, trigger: "click" | "focus") {
    const target = event.target;

    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (trigger === "click" && target.closest("button, a")) {
      return;
    }

    if (trigger === "focus" && !target.matches("input, textarea, select")) {
      return;
    }

    const previewSection = target.closest<HTMLElement>("[data-preview-target]")?.dataset.previewTarget as
      | PreviewTargetId
      | undefined;

    if (!previewSection) {
      return;
    }

    scrollPreviewToSection(previewSection);
  }

  async function copyPublicUrl() {
    if (!publicUrl) {
      return;
    }

    await navigator.clipboard.writeText(publicUrl);
  }

  function selectTemplate(templateId: InvitationTemplateId) {
    setConfig((current) => ({
      ...current,
      templateId,
      sectionOrder: getDefaultSectionOrder(templateId),
      design: {
        ...current.design,
        fontPreset: getDefaultFontPreset(templateId)
      }
    }));
  }

  function updateCopy<K extends keyof InvitationConfig["copy"]>(
    key: K,
    value: InvitationConfig["copy"][K]
  ) {
    setConfig((current) => ({
      ...current,
      copy: {
        ...current.copy,
        [key]: value
      }
    }));
  }

  function updateVenueGuide<K extends keyof InvitationConfig["venueGuide"]>(
    key: K,
    value: InvitationConfig["venueGuide"][K]
  ) {
    setConfig((current) => ({
      ...current,
      venueGuide: {
        ...current.venueGuide,
        [key]: value
      }
    }));
  }

  function updateGalleryOption<K extends keyof InvitationConfig["galleryOptions"]>(
    key: K,
    value: InvitationConfig["galleryOptions"][K]
  ) {
    setConfig((current) => ({
      ...current,
      galleryOptions: {
        ...current.galleryOptions,
        [key]: value
      }
    }));
  }

  function setMainGalleryImage(imageId: string) {
    updateGalleryOption("mainImageId", imageId);
    scrollPreviewToSection("cover");
  }

  function removeGalleryImage(imageId: string) {
    setGallery((current) => current.filter((galleryItem) => galleryItem.id !== imageId));
    setConfig((current) => ({
      ...current,
      galleryOptions: {
        ...current.galleryOptions,
        mainImageId:
          current.galleryOptions.mainImageId === imageId ? "" : current.galleryOptions.mainImageId
      }
    }));
  }

  function updateDesign<K extends keyof InvitationConfig["design"]>(
    key: K,
    value: InvitationConfig["design"][K]
  ) {
    setConfig((current) => ({
      ...current,
      design: {
        ...current.design,
        [key]: value
      }
    }));
  }

  function updateVisibility<K extends keyof InvitationConfig["visibility"]>(
    key: K,
    value: InvitationConfig["visibility"][K]
  ) {
    setConfig((current) => ({
      ...current,
      visibility: {
        ...current.visibility,
        [key]: value
      }
    }));
  }

  function addNotice(title: string) {
    setConfig((current) =>
      current.notices.length >= NOTICE_MAX
        ? current
        : { ...current, notices: [...current.notices, { id: createId("notice"), title, body: "" }] }
    );
  }

  function updateNotice(id: string, patch: Partial<InvitationNotice>) {
    setConfig((current) => ({
      ...current,
      notices: current.notices.map((item) => (item.id === id ? { ...item, ...patch } : item))
    }));
  }

  function updateInterview(id: string, patch: Partial<InvitationInterview>) {
    setConfig((current) => ({
      ...current,
      interviews: current.interviews.map((item) => (item.id === id ? { ...item, ...patch } : item))
    }));
  }

  function updateTimeline(id: string, patch: Partial<InvitationTimelineItem>) {
    setConfig((current) => ({
      ...current,
      timeline: current.timeline.map((item) => (item.id === id ? { ...item, ...patch } : item))
    }));
  }

  function addBankAccount() {
    setConfig((current) => ({
      ...current,
      bankAccounts: [
        ...current.bankAccounts,
        {
          id: createId("account"),
          label: "신랑측",
          bankName: "",
          accountNumber: "",
          holderName: ""
        }
      ]
    }));
  }

  // 연락처를 처음 입력하면 숨겨져 있던 연락처 섹션을 켠다.
  function updateContactPhone(key: "contactPhoneGroom" | "contactPhoneBride", value: string) {
    if (value.trim() && !form[key].trim()) {
      updateVisibility("contacts", true);
    }
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateBankAccount(id: string, patch: Partial<BankAccount>) {
    setConfig((current) => ({
      ...current,
      bankAccounts: current.bankAccounts.map((account) =>
        account.id === id ? { ...account, ...patch } : account
      )
    }));
  }

  function removeBankAccount(id: string) {
    setConfig((current) => ({
      ...current,
      bankAccounts: current.bankAccounts.filter((account) => account.id !== id)
    }));
  }

  function applyPlace(result: PlaceSearchResult) {
    setForm((current) => ({
      ...current,
      venueName: result.name,
      venueAddress: result.roadAddress || result.address,
      mapLat: result.lat,
      mapLng: result.lng,
      mapProvider: "kakao"
    }));

    setConfig((current) => ({
      ...current,
      placeSearch: {
        query: placeQuery,
        placeName: result.name,
        roadAddress: result.roadAddress || result.address,
        phone: result.phone ?? "",
        placeUrl: result.placeUrl ?? ""
      }
    }));
  }

  function moveSectionByDrag(targetId: InvitationSectionId) {
    if (!draggingSectionId || draggingSectionId === targetId) {
      return;
    }

    setConfig((current) => {
      const next = [...current.sectionOrder];
      const fromIndex = next.indexOf(draggingSectionId);
      const toIndex = next.indexOf(targetId);

      if (fromIndex < 0 || toIndex < 0) {
        return current;
      }

      next.splice(fromIndex, 1);
      next.splice(toIndex, 0, draggingSectionId);

      return {
        ...current,
        sectionOrder: next
      };
    });
  }

  function moveSection(fromId: InvitationSectionId, targetId: InvitationSectionId) {
    if (fromId === targetId) {
      return;
    }

    setConfig((current) => {
      const next = [...current.sectionOrder];
      const fromIndex = next.indexOf(fromId);
      const toIndex = next.indexOf(targetId);

      if (fromIndex < 0 || toIndex < 0) {
        return current;
      }

      next.splice(fromIndex, 1);
      next.splice(toIndex, 0, fromId);

      return {
        ...current,
        sectionOrder: next
      };
    });
  }

  const selectedPlace =
    form.venueName || form.venueAddress
      ? {
          name: form.venueName || "선택한 장소",
          address: form.venueAddress,
          lat: form.mapLat,
          lng: form.mapLng,
          placeUrl: config.placeSearch.placeUrl
        }
      : null;
  const selectedPlaceCoordinates = getMapCoordinates(selectedPlace?.lat, selectedPlace?.lng);

  return (
    <form
      action={(formData) => {
        submittedSnapshotRef.current = serializedSnapshot;
        formAction(formData);
      }}
      ref={formRef}
      className="grid gap-6 pb-40 lg:grid-cols-[minmax(340px,4fr)_minmax(0,6fr)] lg:items-start lg:pb-48 xl:gap-8"
    >
      <input name="galleryJson" type="hidden" value={galleryJson} />
      <input name="configJson" type="hidden" value={configJson} />
      <input name="title" type="hidden" value={form.title} />
      <input name="publicSlug" type="hidden" value={form.publicSlug} />
      <input name="groomName" type="hidden" value={form.groomName} />
      <input name="brideName" type="hidden" value={form.brideName} />
      <input name="groomFatherName" type="hidden" value={form.groomFatherName} />
      <input name="groomMotherName" type="hidden" value={form.groomMotherName} />
      <input name="brideFatherName" type="hidden" value={form.brideFatherName} />
      <input name="brideMotherName" type="hidden" value={form.brideMotherName} />
      <input name="contactPhoneGroom" type="hidden" value={form.contactPhoneGroom} />
      <input name="contactPhoneBride" type="hidden" value={form.contactPhoneBride} />
      <input name="eventDate" type="hidden" value={form.eventDate} />
      <input name="greeting" type="hidden" value={form.greeting} />
      <input name="venueName" type="hidden" value={form.venueName} />
      <input name="venueAddress" type="hidden" value={form.venueAddress} />
      <input name="venueDetail" type="hidden" value={form.venueDetail} />
      <input name="mapProvider" type="hidden" value={form.mapProvider} />
      <input name="mapLat" type="hidden" value={form.mapLat} />
      <input name="mapLng" type="hidden" value={form.mapLng} />

      <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-md border border-ink/10 bg-[#f7f2ed]/95 p-3 shadow-[0_18px_60px_rgba(36,36,36,0.06)]">
          <div
            className="max-h-[calc(100vh-8rem)] overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            ref={previewScrollRef}
          >
            <InvitationLivePreview
              brideName={form.brideName}
              contactPhoneBride={form.contactPhoneBride}
              contactPhoneGroom={form.contactPhoneGroom}
              config={thanksPreview ? thanksConfig(config) : config}
              eventDate={form.eventDate}
              gallery={gallery}
              greeting={thanksPreview ? config.thanks.message : form.greeting}
              groomName={form.groomName}
              mapLat={form.mapLat}
              mapLng={form.mapLng}
              onMoveSection={moveSection}
              title={form.title}
              venueAddress={form.venueAddress}
              venueDetail={form.venueDetail}
              venueName={form.venueName}
            />
          </div>
        </div>
      </aside>

      <div
        className="min-w-0 grid gap-5 lg:pr-1"
        onClickCapture={(event) => syncPreviewFromEditorEvent(event, "click")}
        onFocusCapture={(event) => syncPreviewFromEditorEvent(event, "focus")}
      >
        <div
          className="rounded-md border border-ink/10 bg-white px-5 py-4 shadow-[0_18px_60px_rgba(36,36,36,0.05)]"
          data-preview-target="cover"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sage">Content Editor</p>
          <div className="mt-2 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-ink">청첩장 내용 수정</h2>
              <p className="mt-1 text-sm text-ink/55">수정한 내용은 미리보기에 바로 반영됩니다.</p>
            </div>
            <span className="w-fit rounded-md bg-[#f4f7f2] px-3 py-2 text-xs font-medium text-ink/60">
              {config.sectionOrder.length}개 화면 구성 중
            </span>
          </div>
        </div>

        <section
          className="grid gap-5 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6"
          data-preview-target="cover"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose">Design</p>
              <h2 className="mt-2 text-2xl font-semibold text-ink">템플릿과 폰트</h2>
              <p className="mt-2 text-sm leading-6 text-ink/60">
                템플릿을 누르는 즉시 미리보기에 반영됩니다. 폰트도 바로 바뀌어요.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                className="rounded-md border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:border-sage/40 hover:text-sage"
                href={previewUrl}
                rel="noreferrer"
                target="_blank"
              >
                전체 미리보기
              </a>
              {publicUrl ? (
                <a
                  className="rounded-md border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:border-rose/40 hover:text-rose"
                  href={publicUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  공개 페이지
                </a>
              ) : null}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {invitationTemplates.map((template) => {
              const isActive = config.templateId === template.id;
              return (
                <button
                  className={`overflow-hidden rounded-md border bg-[#fbfcfb] text-left transition ${
                    isActive ? "border-rose shadow-[0_14px_38px_rgba(179,91,99,0.12)]" : "border-ink/10 hover:border-ink/30"
                  }`}
                  key={template.id}
                  onClick={() => selectTemplate(template.id)}
                  type="button"
                >
                  <div className={`px-4 py-3 ${template.accentClass}`}>
                    <div className="px-1 py-3">
                      <p className="text-[10px] uppercase tracking-[0.24em] text-rose">
                        {config.copy.heroEyebrow}
                      </p>
                      <p className="mt-3 text-lg font-semibold text-ink">
                        {form.groomName || "신랑"} & {form.brideName || "신부"}
                      </p>
                      <div className="mt-3 grid grid-cols-3 gap-1">
                        {[0, 1, 2].map((index) => (
                          <div className="aspect-[3/4] rounded bg-[#f5f1ec]" key={index} />
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-sm font-semibold text-ink">{template.name}</p>
                    <p className="mt-2 text-sm leading-6 text-ink/60">{template.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {invitationFontPresets.map((fontPreset) => (
              <button
                className={`rounded-md border px-4 py-4 text-left transition ${
                  config.design.fontPreset === fontPreset
                    ? "border-sage bg-sage/10"
                    : "border-ink/10 bg-[#fbfcfb] hover:border-sage/35"
                }`}
                key={fontPreset}
                onClick={() =>
                  setConfig((current) => ({
                    ...current,
                    design: {
                      ...current.design,
                      fontPreset
                    }
                  }))
                }
                type="button"
              >
                <p className={`text-lg text-ink ${getFontPresetClass(fontPreset)}`}>
                  {fontPreset === "serif"
                    ? "클래식 세리프"
                    : fontPreset === "modern"
                      ? "깔끔한 산세리프"
                      : "로맨틱 세리프"}
                </p>
                <p className="mt-2 text-sm text-ink/55">
                  {fontPreset === "serif"
                    ? "차분하고 정돈된 느낌"
                    : fontPreset === "modern"
                      ? "선명하고 가벼운 느낌"
                      : "조금 더 부드럽고 감성적인 느낌"}
                </p>
              </button>
            ))}
          </div>
        </section>

        <section
          className="grid gap-5 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6"
          data-preview-target="cover"
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose">Cover</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">커버 연출</h2>
            <p className="mt-2 text-sm leading-6 text-ink/60">
              첫 사진을 중심으로 레터링 위치와 색감을 조정합니다. 미리보기에 바로 반영됩니다.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="레터링 문구"
              value={config.copy.heroEyebrow}
              onChange={(value) => updateCopy("heroEyebrow", value)}
            />
            <label className="grid gap-2 text-sm font-medium text-ink">
              레터링 색상
              <div className="grid grid-cols-[1fr_64px] overflow-hidden rounded-md border border-ink/12 bg-[#fbfcfb]">
                <input
                  className="bg-transparent px-4 py-3 text-sm outline-none"
                  onChange={(event) => updateDesign("heroAccentColor", event.target.value)}
                  value={config.design.heroAccentColor}
                />
                <input
                  aria-label="레터링 색상 선택"
                  className="h-full min-h-12 w-full cursor-pointer border-l border-ink/10 bg-transparent"
                  onChange={(event) => updateDesign("heroAccentColor", event.target.value)}
                  type="color"
                  value={config.design.heroAccentColor}
                />
              </div>
            </label>
            <label className="grid gap-2 text-sm font-medium text-ink">
              메인 텍스트 색상
              <div className="grid grid-cols-[1fr_64px] overflow-hidden rounded-md border border-ink/12 bg-[#fbfcfb]">
                <input
                  className="bg-transparent px-4 py-3 text-sm outline-none"
                  onChange={(event) => updateDesign("heroTextColor", event.target.value)}
                  value={config.design.heroTextColor}
                />
                <input
                  aria-label="메인 텍스트 색상 선택"
                  className="h-full min-h-12 w-full cursor-pointer border-l border-ink/10 bg-transparent"
                  onChange={(event) => updateDesign("heroTextColor", event.target.value)}
                  type="color"
                  value={config.design.heroTextColor}
                />
              </div>
            </label>
            <VisibilityToggle
              checked={config.design.autoFocus}
              label="자동 포커스"
              onChange={(value) => updateDesign("autoFocus", value)}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium text-ink">
              레터링 위치
              <input
                className="accent-sage"
                max={40}
                min={-40}
                onChange={(event) => updateDesign("heroOffsetY", Number(event.target.value))}
                type="range"
                value={config.design.heroOffsetY}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-ink">
              레터링 속도
              <input
                className="accent-sage"
                max={8}
                min={0.5}
                onChange={(event) => updateDesign("heroMotionSpeed", Number(event.target.value))}
                step={0.1}
                type="range"
                value={config.design.heroMotionSpeed}
              />
            </label>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium text-ink">
              본문 글자 크기
              <select
                className="rounded-md border border-ink/12 bg-[#fbfcfb] px-4 py-3 text-sm outline-none"
                onChange={(event) =>
                  updateDesign("fontScale", event.target.value as InvitationConfig["design"]["fontScale"])
                }
                value={config.design.fontScale}
              >
                <option value="normal">보통</option>
                <option value="large">크게</option>
                <option value="xlarge">더 크게</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium text-ink">
              배경 효과
              <select
                className="rounded-md border border-ink/12 bg-[#fbfcfb] px-4 py-3 text-sm outline-none"
                onChange={(event) => updateDesign("effect", event.target.value as InvitationConfig["design"]["effect"])}
                value={config.design.effect}
              >
                <option value="none">없음</option>
                <option value="petal">꽃잎</option>
                <option value="snow">눈</option>
              </select>
            </label>
            <VisibilityToggle
              checked={config.design.countdown}
              label="달력 아래 실시간 카운트다운"
              onChange={(value) => updateDesign("countdown", value)}
            />
          </div>
        </section>

        <section
          className="grid gap-5 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6"
          data-preview-target="intro"
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose">Visibility</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">표시 설정</h2>
            <p className="mt-2 text-sm leading-6 text-ink/60">
              기본 정보는 항상 표시됩니다. 나머지 항목은 미리보기와 공개 페이지에서 바로 숨기거나 다시 보일 수 있습니다.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <VisibilityToggle checked disabled label="신랑/신부 이름" />
            <VisibilityToggle checked disabled label="예식 일시" />
            <VisibilityToggle checked disabled label="예식 장소" />
            <VisibilityToggle
              checked={config.visibility.greeting}
              label="인사말"
              onChange={(value) => updateVisibility("greeting", value)}
            />
            <VisibilityToggle
              checked={config.visibility.calendar}
              label="달력·D-day"
              onChange={(value) => updateVisibility("calendar", value)}
            />
            <VisibilityToggle
              checked={config.visibility.gallery}
              label="사진 화면"
              onChange={(value) => updateVisibility("gallery", value)}
            />
            <VisibilityToggle
              checked={config.visibility.location}
              label="오시는 길"
              onChange={(value) => updateVisibility("location", value)}
            />
            <VisibilityToggle
              checked={config.visibility.venueGuide}
              label="홀/층/주차/식사 안내"
              onChange={(value) => updateVisibility("venueGuide", value)}
            />
            <VisibilityToggle
              checked={config.visibility.gift}
              label="마음 전하실 곳"
              onChange={(value) => updateVisibility("gift", value)}
            />
            <VisibilityToggle
              checked={config.visibility.rsvp}
              label="참석 여부"
              onChange={(value) => updateVisibility("rsvp", value)}
            />
            <VisibilityToggle
              checked={config.visibility.guestbook}
              label="방명록"
              onChange={(value) => updateVisibility("guestbook", value)}
            />
            <VisibilityToggle
              checked={config.visibility.contacts}
              label="연락처"
              onChange={(value) => updateVisibility("contacts", value)}
            />
            <VisibilityToggle
              checked={config.visibility.notice}
              label="안내 사항"
              onChange={(value) => updateVisibility("notice", value)}
            />
            <VisibilityToggle
              checked={config.rsvpPopup}
              label="열 때 참석 응답 안내 띄우기"
              onChange={(value) => setConfig((current) => ({ ...current, rsvpPopup: value }))}
            />
            <VisibilityToggle
              checked={config.rsvpShuttle}
              label="참석 응답에 셔틀버스 이용 질문"
              onChange={(value) => setConfig((current) => ({ ...current, rsvpShuttle: value }))}
            />
            <label className="flex items-center gap-2 rounded-md border border-ink/10 px-4 py-3 text-sm text-ink">
              <input
                checked={config.declineWreath}
                onChange={(event) =>
                  setConfig((current) => ({ ...current, declineWreath: event.target.checked }))
                }
                type="checkbox"
              />
              화환은 정중히 사양합니다
            </label>
            <label className="grid gap-2 text-sm font-medium text-ink md:col-span-2">
              배경음악 https 주소
              <input
                className="rounded-md border border-ink/12 bg-[#fbfcfb] px-4 py-3 text-sm outline-none"
                onChange={(event) =>
                  setConfig((current) => ({ ...current, bgmUrl: event.target.value }))
                }
                placeholder="https://"
                value={config.bgmUrl}
              />
            </label>
            <div className="grid gap-2 text-sm text-ink md:col-span-2">
              <label className="inline-flex w-fit cursor-pointer items-center rounded-md border border-ink/12 px-4 py-2 font-medium">
                {bgmStatus === "uploading" ? "음원 올리는 중…" : "mp3 파일 올리기 (10MB 이하)"}
                <input
                  accept="audio/mpeg,.mp3"
                  className="sr-only"
                  disabled={bgmStatus === "uploading"}
                  onChange={handleBgmFile}
                  type="file"
                />
              </label>
              {bgmStatus && bgmStatus !== "uploading" ? (
                <p className="text-xs text-ink/62" role="status">{bgmStatus}</p>
              ) : null}
            </div>
          </div>
        </section>

        <section
          className="grid gap-4 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6"
          data-preview-target="notice"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Notice</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">안내 사항</h2>
            <p className="mt-2 text-sm leading-6 text-ink/62">
              셔틀버스, 포토부스, 피로연처럼 하객이 미리 알면 좋은 내용을 최대 {NOTICE_MAX}개까지 적어 주세요.
            </p>
          </div>
          {config.notices.map((notice, index) => (
            <div className="grid gap-3 rounded-md border border-ink/10 p-4" key={notice.id}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">안내 {index + 1}</p>
                <button
                  className="text-sm text-rose"
                  onClick={() =>
                    setConfig((current) => ({
                      ...current,
                      notices: current.notices.filter((item) => item.id !== notice.id)
                    }))
                  }
                  type="button"
                >
                  삭제
                </button>
              </div>
              <Input label="제목" value={notice.title} onChange={(value) => updateNotice(notice.id, { title: value.slice(0, 40) })} />
              <Textarea label="내용" value={notice.body} onChange={(value) => updateNotice(notice.id, { body: value.slice(0, 500) })} />
            </div>
          ))}
          {config.notices.length < NOTICE_MAX ? (
            <div className="flex flex-wrap gap-2">
              {["셔틀버스", "포토부스", "피로연", "주차", "ATM", ""].map((title) => (
                <button
                  className="rounded-md border border-ink/12 px-3 py-2 text-sm text-ink"
                  key={title || "blank"}
                  onClick={() => addNotice(title)}
                  type="button"
                >
                  + {title || "직접 입력"}
                </button>
              ))}
            </div>
          ) : null}
        </section>

        <section className="grid gap-4 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6" data-preview-target="timeline">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Our Story</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">우리의 이야기</h2>
            <p className="mt-2 text-sm leading-6 text-ink/62">
              처음 만난 날, 첫 여행, 프러포즈처럼 두 사람의 순간을 최대 {TIMELINE_MAX}개까지 적어 주세요. 비우면 나오지 않아요.
            </p>
          </div>
          {config.timeline.map((item, index) => (
            <div className="grid gap-3 rounded-md border border-ink/10 p-4" key={item.id}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">이야기 {index + 1}</p>
                <button
                  className="text-sm text-rose"
                  onClick={() =>
                    setConfig((current) => ({ ...current, timeline: current.timeline.filter((entry) => entry.id !== item.id) }))
                  }
                  type="button"
                >
                  삭제
                </button>
              </div>
              <Input label="날짜 (예: 2019.03)" value={item.date} onChange={(value) => updateTimeline(item.id, { date: value.slice(0, 20) })} />
              <Input label="제목" value={item.title} onChange={(value) => updateTimeline(item.id, { title: value.slice(0, 40) })} />
              <Textarea label="내용" value={item.body} onChange={(value) => updateTimeline(item.id, { body: value.slice(0, 300) })} />
            </div>
          ))}
          {config.timeline.length < TIMELINE_MAX ? (
            <button
              className="w-fit rounded-md border border-ink/12 px-3 py-2 text-sm text-ink"
              onClick={() =>
                setConfig((current) => ({
                  ...current,
                  timeline: [...current.timeline, { id: createId("story"), date: "", title: "", body: "" }]
                }))
              }
              type="button"
            >
              + 이야기 추가
            </button>
          ) : null}
        </section>

        <section className="grid gap-4 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6" data-preview-target="interview">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Interview</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">두 사람의 인터뷰</h2>
            <p className="mt-2 text-sm leading-6 text-ink/62">질문과 답을 최대 {INTERVIEW_MAX}개까지 넣을 수 있어요. 질문이 비어 있으면 나오지 않아요.</p>
          </div>
          {config.interviews.map((item, index) => (
            <div className="grid gap-3 rounded-md border border-ink/10 p-4" key={item.id}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">질문 {index + 1}</p>
                <button
                  className="text-sm text-rose"
                  onClick={() =>
                    setConfig((current) => ({ ...current, interviews: current.interviews.filter((entry) => entry.id !== item.id) }))
                  }
                  type="button"
                >
                  삭제
                </button>
              </div>
              <Input label="질문" value={item.question} onChange={(value) => updateInterview(item.id, { question: value.slice(0, 100) })} />
              <Textarea label="답변" value={item.answer} onChange={(value) => updateInterview(item.id, { answer: value.slice(0, 1000) })} />
            </div>
          ))}
          {config.interviews.length < INTERVIEW_MAX ? (
            <div className="flex flex-wrap gap-2">
              {["서로의 첫인상은?", "결혼을 결심한 순간은?", "앞으로의 약속", ""].map((question) => (
                <button
                  className="rounded-md border border-ink/12 px-3 py-2 text-sm text-ink"
                  key={question || "blank"}
                  onClick={() =>
                    setConfig((current) => ({
                      ...current,
                      interviews: [...current.interviews, { id: createId("qa"), question, answer: "" }]
                    }))
                  }
                  type="button"
                >
                  + {question || "직접 입력"}
                </button>
              ))}
            </div>
          ) : null}
        </section>

        <section className="grid gap-4 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6" data-preview-target="video">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Video</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">유튜브 영상</h2>
            <p className="mt-2 text-sm leading-6 text-ink/62">식전 영상이나 웨딩 필름의 유튜브 주소를 넣으면 청첩장 안에서 바로 재생돼요.</p>
          </div>
          <Input
            label="유튜브 주소"
            value={config.videoUrl}
            onChange={(value) => setConfig((current) => ({ ...current, videoUrl: value.slice(0, 300) }))}
          />
          {config.videoUrl.trim() && !youtubeVideoId(config.videoUrl) ? (
            <p className="text-sm text-rose" role="alert">유튜브 영상 주소를 확인해 주세요. 예: https://youtu.be/영상아이디</p>
          ) : null}
        </section>

        <section className="grid gap-4 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Ending</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">마무리 사진과 문구</h2>
            <p className="mt-2 text-sm leading-6 text-ink/62">청첩장 맨 아래에 보입니다. 둘 다 비우면 나오지 않아요.</p>
          </div>
          <label className="grid gap-2 text-sm font-medium text-ink">
            마무리 사진
            <select
              className="rounded-md border border-ink/12 bg-[#fbfcfb] px-4 py-3 text-sm outline-none"
              onChange={(event) =>
                setConfig((current) => ({ ...current, ending: { ...current.ending, imageId: event.target.value } }))
              }
              value={config.ending.imageId}
            >
              <option value="">사진 없음</option>
              {gallery.map((item, index) => (
                <option key={item.id} value={item.id}>
                  {index + 1}번 사진 · {item.fileName}
                </option>
              ))}
            </select>
          </label>
          <Textarea
            label="마무리 문구"
            value={config.ending.message}
            onChange={(value) =>
              setConfig((current) => ({ ...current, ending: { ...current.ending, message: value.slice(0, 500) } }))
            }
          />
        </section>

        <section className="grid gap-4 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">After the wedding</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">예식 후 감사 페이지</h2>
            <p className="mt-2 text-sm leading-6 text-ink/62">
              예식 다음 날 0시(한국 시간)부터 같은 주소가 감사 페이지로 바뀝니다. 참석 응답, 계좌, 길찾기, 달력은 숨기고 사진과
              방명록은 그대로 보여 줘요.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-ink">
            <input
              checked={config.thanks.enabled}
              onChange={(event) =>
                setConfig((current) => ({ ...current, thanks: { ...current.thanks, enabled: event.target.checked } }))
              }
              type="checkbox"
            />
            예식 후 감사 페이지로 바꾸기
          </label>
          <label className="grid gap-2 text-sm font-medium text-ink">
            감사 인사 문구
            <textarea
              className="min-h-28 rounded-md border border-ink/12 bg-[#fbfcfb] px-4 py-3 text-sm outline-none"
              maxLength={1000}
              onChange={(event) =>
                setConfig((current) => ({ ...current, thanks: { ...current.thanks, message: event.target.value } }))
              }
              value={config.thanks.message}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink/70">
            <input checked={thanksPreview} onChange={(event) => setThanksPreview(event.target.checked)} type="checkbox" />
            미리보기를 감사 페이지로 보기
          </label>
        </section>

        <section className="grid gap-4 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose">Share</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">카카오톡 공유 카드</h2>
            <p className="mt-2 text-sm leading-6 text-ink/60">
              비워 두면 이름, 예식 일시·장소, 대표 사진으로 자동으로 만들어집니다. 링크를 직접 붙여 넣어도 같은 카드가 보입니다.
            </p>
          </div>
          <label className="grid gap-2 text-sm font-medium text-ink">
            공개 주소
            <div className="flex min-w-0 items-center rounded-md border border-ink/12 bg-[#fbfcfb] text-sm">
              <span className="shrink-0 pl-4 text-ink/45">/i/</span>
              <input
                autoCapitalize="none"
                className="min-w-0 flex-1 bg-transparent px-1 py-3 outline-none"
                onChange={(event) => setForm((current) => ({ ...current, publicSlug: event.target.value.toLowerCase() }))}
                spellCheck={false}
                value={form.publicSlug}
              />
            </div>
            <span className="text-xs font-normal text-ink/50">영문 소문자·숫자·하이픈 3~40자. 바꿔도 예전 주소로 들어오면 새 주소로 연결됩니다.</span>
          </label>
          <Input
            label="공유 제목"
            value={config.share.title}
            onChange={(value) => setConfig((current) => ({ ...current, share: { ...current.share, title: value } }))}
          />
          <Input
            label="공유 설명"
            value={config.share.description}
            onChange={(value) => setConfig((current) => ({ ...current, share: { ...current.share, description: value } }))}
          />
          <label className="grid gap-2 text-sm font-medium text-ink">
            공유 사진
            <select
              className="rounded-md border border-ink/12 bg-[#fbfcfb] px-4 py-3 text-sm outline-none"
              onChange={(event) =>
                setConfig((current) => ({ ...current, share: { ...current.share, imageId: event.target.value } }))
              }
              value={config.share.imageId}
            >
              <option value="">대표 사진 사용</option>
              {gallery.map((item, index) => (
                <option key={item.id} value={item.id}>
                  {index + 1}번 사진 · {item.fileName}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section
          className="grid gap-5 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6"
          data-preview-target="cover"
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose">Couple</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">기본 정보</h2>
          </div>
          <Input label="청첩장 제목" value={form.title} onChange={(value) => setForm((current) => ({ ...current, title: value }))} />
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="신랑 이름" value={form.groomName} onChange={(value) => setForm((current) => ({ ...current, groomName: value }))} />
            <Input label="신부 이름" value={form.brideName} onChange={(value) => setForm((current) => ({ ...current, brideName: value }))} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="신랑 아버지 성함" value={form.groomFatherName} onChange={(value) => setForm((current) => ({ ...current, groomFatherName: value }))} />
            <Input label="신랑 어머니 성함" value={form.groomMotherName} onChange={(value) => setForm((current) => ({ ...current, groomMotherName: value }))} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="신부 아버지 성함" value={form.brideFatherName} onChange={(value) => setForm((current) => ({ ...current, brideFatherName: value }))} />
            <Input label="신부 어머니 성함" value={form.brideMotherName} onChange={(value) => setForm((current) => ({ ...current, brideMotherName: value }))} />
          </div>
          <fieldset className="grid gap-2 text-sm text-ink">
            <legend className="mb-2 font-medium">고인 표기 (성함 앞에 국화 표시)</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {(
                [
                  ["groomFather", "신랑 아버지"],
                  ["groomMother", "신랑 어머니"],
                  ["brideFather", "신부 아버지"],
                  ["brideMother", "신부 어머니"]
                ] as const
              ).map(([key, label]) => (
                <label className="flex items-center gap-2" key={key}>
                  <input
                    checked={config.deceased[key]}
                    onChange={(event) =>
                      setConfig((current) => ({
                        ...current,
                        deceased: { ...current.deceased, [key]: event.target.checked }
                      }))
                    }
                    type="checkbox"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="grid gap-2 text-sm font-medium text-ink">
            예식 일시
            <input
              className="rounded-md border border-ink/12 bg-[#fbfcfb] px-4 py-3 text-sm outline-none transition focus:border-sage/60 focus:bg-white"
              onChange={(event) => setForm((current) => ({ ...current, eventDate: event.target.value }))}
              type="datetime-local"
              value={form.eventDate}
            />
          </label>
          <label className="grid gap-2 text-sm font-medium text-ink">
            소개 문구
            <textarea
              className="min-h-32 resize-y rounded-md border border-ink/12 bg-[#fbfcfb] px-4 py-3 text-sm leading-6 outline-none transition focus:border-sage/60 focus:bg-white"
              onChange={(event) => setForm((current) => ({ ...current, greeting: event.target.value }))}
              value={form.greeting}
            />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="신랑 연락처" value={form.contactPhoneGroom} onChange={(value) => updateContactPhone("contactPhoneGroom", value)} />
            <Input label="신부 연락처" value={form.contactPhoneBride} onChange={(value) => updateContactPhone("contactPhoneBride", value)} />
          </div>
        </section>

        <section
          className="grid gap-5 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6"
          data-preview-target="location"
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose">Venue</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">장소 검색과 예식 안내</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-[1fr_140px]">
            <Input label="장소 검색" value={placeQuery} onChange={setPlaceQuery} />
            <button
              className="mt-auto rounded-md bg-ink px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
              disabled={isSearchingPlaces}
              onClick={handlePlaceSearch}
              type="button"
            >
              {isSearchingPlaces ? "검색 중..." : "장소 찾기"}
            </button>
          </div>
          {placeSearchError ? <p className="text-sm text-rose">{placeSearchError}</p> : null}
          {isSearchingPlaces ? (
            <div className="grid gap-2 rounded-md border border-sage/20 bg-sage/10 p-3">
              <p className="text-xs font-medium text-sage">장소 후보를 찾고 있어요</p>
              <div className="h-1.5 overflow-hidden rounded-full bg-white">
                <div className="h-full w-1/3 animate-[soft-loading_1.15s_ease-in-out_infinite] rounded-full bg-sage/70" />
              </div>
              {selectedPlaceCoordinates ? (
                <div className="md:col-span-2">
                  <div className="overflow-hidden rounded-md border border-ink/10 bg-white p-2">
                    <KakaoMapEmbed
                      address={selectedPlace?.address}
                      lat={selectedPlaceCoordinates.lat}
                      lng={selectedPlaceCoordinates.lng}
                      title={selectedPlace?.name ?? "예식 장소"}
                    />
                  </div>
                  <p className="mt-2 text-xs leading-5 text-ink/45">
                    주소 검색 결과를 선택하면 여기에서 바로 지도를 확인할 수 있어요.
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
          {placeResults.length ? (
            <div className="grid gap-3">
              {placeResults.map((result) => (
                <button
                  className="rounded-md border border-ink/10 p-4 text-left hover:border-rose/40"
                  key={result.id}
                  onClick={() => applyPlace(result)}
                  type="button"
                >
                  <p className="font-medium text-ink">{result.name}</p>
                  <p className="mt-2 text-sm leading-6 text-ink/60">
                    {result.roadAddress || result.address}
                  </p>
                </button>
              ))}
            </div>
          ) : null}
          {selectedPlace ? (
            <div className="grid gap-4 rounded-md border border-sage/20 bg-sage/10 p-4 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose">
                  Selected Venue
                </p>
                <p className="mt-2 text-base font-semibold text-ink">{selectedPlace.name}</p>
                {selectedPlace.address ? (
                  <p className="mt-1 text-sm leading-6 text-ink/65">{selectedPlace.address}</p>
                ) : null}
                {selectedPlace.lat && selectedPlace.lng ? (
                  <p className="mt-2 text-xs text-ink/45">
                    지도는 공개 페이지와 미리보기에서 자동으로 표시됩니다.
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-ink/45">
                    장소 검색 결과를 선택하면 지도와 길찾기 버튼이 연결됩니다.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedPlace.placeUrl ? (
                  <a
                    className="rounded-md border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink"
                    href={selectedPlace.placeUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    지도보기
                  </a>
                ) : null}
                {selectedPlace.lat && selectedPlace.lng ? (
                  <a
                    className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-white"
                    href={`https://map.kakao.com/link/to/${encodeURIComponent(
                      selectedPlace.name
                    )},${selectedPlace.lat},${selectedPlace.lng}`}
                    rel="noreferrer"
                    target="_blank"
                  >
                    길찾기
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}
          <Input label="예식장명" value={form.venueName} onChange={(value) => setForm((current) => ({ ...current, venueName: value }))} />
          <Input label="주소" value={form.venueAddress} onChange={(value) => setForm((current) => ({ ...current, venueAddress: value }))} />
          <Input label="상세 안내" value={form.venueDetail} onChange={(value) => setForm((current) => ({ ...current, venueDetail: value }))} />
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="홀" value={config.venueGuide.hall} onChange={(value) => updateVenueGuide("hall", value)} />
            <Input label="층" value={config.venueGuide.floor} onChange={(value) => updateVenueGuide("floor", value)} />
            <Input label="주차 안내" value={config.venueGuide.parking} onChange={(value) => updateVenueGuide("parking", value)} />
            <Input label="식사 안내" value={config.venueGuide.meal} onChange={(value) => updateVenueGuide("meal", value)} />
          </div>
          <Textarea label="기타 안내" value={config.venueGuide.extra} onChange={(value) => updateVenueGuide("extra", value)} />
        </section>

        <section
          className="grid gap-5 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6"
          data-preview-target="gallery"
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose">Gallery</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">사진 표현 방식</h2>
            <p className="mt-2 text-sm leading-6 text-ink/55">
              선택하면 미리보기와 공개 페이지에 바로 반영됩니다.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {[
              {
                id: "slide",
                label: "슬라이드",
                description: "대표 사진을 크게 보여주고 나머지는 넘겨보는 방식"
              },
              {
                id: "full",
                label: "전체보기",
                description: "여러 장을 한눈에 볼 수 있는 정돈된 그리드"
              },
              {
                id: "animated",
                label: "애니메이션",
                description: "사진마다 살짝 다른 위치감을 주는 감성형 배치"
              }
            ].map((item) => (
              <button
                className={`rounded-md border p-4 text-left transition ${
                  config.galleryOptions.displayMode === item.id
                    ? "border-sage bg-sage/10 shadow-[0_14px_36px_rgba(102,125,104,0.12)]"
                    : "border-ink/10 bg-[#fbfcfb] hover:border-sage/35 hover:bg-white"
                }`}
                key={item.id}
                onClick={() =>
                  updateGalleryOption(
                    "displayMode",
                    item.id as InvitationConfig["galleryOptions"]["displayMode"]
                  )
                }
                type="button"
              >
                <span
                  className={`mb-3 inline-flex rounded-md px-2 py-1 text-[11px] font-semibold ${
                    config.galleryOptions.displayMode === item.id
                      ? "bg-white text-sage"
                      : "bg-[#f4f0eb] text-ink/48"
                  }`}
                >
                  {config.galleryOptions.displayMode === item.id ? "선택됨" : "옵션"}
                </span>
                <p className="font-medium text-ink">{item.label}</p>
                <p className="mt-2 text-xs leading-5 text-ink/50">{item.description}</p>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 rounded-md border border-ink/10 px-4 py-3 text-sm text-ink">
              <input
                checked={config.galleryOptions.enableZoom}
                onChange={(event) => updateGalleryOption("enableZoom", event.target.checked)}
                type="checkbox"
              />
              확대 가능
            </label>
            <label className="flex items-center gap-2 rounded-md border border-ink/10 px-4 py-3 text-sm text-ink">
              <input
                checked={config.galleryOptions.showSaveButton}
                onChange={(event) => updateGalleryOption("showSaveButton", event.target.checked)}
                type="checkbox"
              />
              저장 버튼 표시
            </label>
            <label className="inline-flex cursor-pointer rounded-md bg-ink px-5 py-3 text-sm font-medium text-white">
              사진 업로드
              <input
                accept="image/*"
                className="sr-only"
                multiple
                onChange={(event) => handleGalleryUpload(event.target.files)}
                type="file"
              />
            </label>
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-ink">
              등록된 사진 {gallery.length}장 · 최대 {GALLERY_MAX}장
            </p>
            <p className="text-xs text-ink/45">대표 이미지는 첫 화면과 미리보기에 사용됩니다.</p>
          </div>
          {galleryError ? <p className="text-sm text-rose">{galleryError}</p> : null}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {gallery.map((item, index) => {
              const isMainImage = config.galleryOptions.mainImageId
                ? config.galleryOptions.mainImageId === item.id
                : index === 0;

              return (
              <div
                className={`group relative aspect-[3/4] overflow-hidden rounded-md border bg-[#eef1ed] transition ${
                  isMainImage
                    ? "border-sage shadow-[0_18px_42px_rgba(102,125,104,0.18)] ring-2 ring-sage/15"
                    : "border-white/80 hover:border-sage/35"
                }`}
                key={item.id}
              >
                <Image alt={item.alt ?? item.fileName} className="object-cover" fill src={item.thumbSrc ?? item.src} unoptimized />
                {isMainImage ? (
                  <span className="absolute left-2 top-2 rounded-md bg-white/92 px-2 py-1 text-[11px] font-semibold text-sage shadow-sm">
                    대표
                  </span>
                ) : null}
                <div className="absolute inset-x-2 bottom-2 grid gap-1 opacity-0 transition group-hover:opacity-100">
                  <button
                    className="rounded-md bg-white/92 px-2 py-1.5 text-xs font-medium text-ink shadow-sm transition hover:bg-white"
                    onClick={() => setMainGalleryImage(item.id)}
                    type="button"
                  >
                    대표 이미지로 설정
                  </button>
                  <button
                    className="rounded-md bg-white/92 px-2 py-1.5 text-xs font-medium text-rose shadow-sm transition hover:bg-white"
                    onClick={() => removeGalleryImage(item.id)}
                    type="button"
                  >
                    삭제
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        </section>

        <section
          className="grid gap-5 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6"
          data-preview-target="intro"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose">Copy</p>
              <h2 className="mt-2 text-2xl font-semibold text-ink">문구와 화면 순서 바꾸기</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className="rounded-md border border-ink/15 px-4 py-2 text-sm"
                onClick={() =>
                  setConfig((current) => ({
                    ...current,
                    sectionOrder: getDefaultSectionOrder(current.templateId)
                  }))
                }
                type="button"
              >
                기본 화면 순서
              </button>
              <button
                className="rounded-md border border-ink/15 px-4 py-2 text-sm"
                onClick={() =>
                  setConfig((current) => ({
                    ...current,
                    sectionOrder: invitationSectionIds.slice()
                  }))
                }
                type="button"
              >
                전체 화면 순서
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Input label="상단 작은 문구" value={config.copy.heroEyebrow} onChange={(value) => updateCopy("heroEyebrow", value)} />
            <Input label="갤러리 제목" value={config.copy.galleryTitle} onChange={(value) => updateCopy("galleryTitle", value)} />
            <Input label="오시는 길 제목" value={config.copy.locationTitle} onChange={(value) => updateCopy("locationTitle", value)} />
            <Input label="마음 전하실 곳 제목" value={config.copy.giftTitle} onChange={(value) => updateCopy("giftTitle", value)} />
            <Input label="참석 여부 제목" value={config.copy.rsvpTitle} onChange={(value) => updateCopy("rsvpTitle", value)} />
            <Input label="방명록 제목" value={config.copy.guestbookTitle} onChange={(value) => updateCopy("guestbookTitle", value)} />
            <Input label="지도 버튼 문구" value={config.copy.mapButtonLabel} onChange={(value) => updateCopy("mapButtonLabel", value)} />
            <Input label="사진 저장 버튼 문구" value={config.copy.saveImageLabel} onChange={(value) => updateCopy("saveImageLabel", value)} />
          </div>

          <div className="grid gap-4">
            <Textarea label="상단 소개 문구" value={config.copy.heroDescription} onChange={(value) => updateCopy("heroDescription", value)} />
            <Textarea label="갤러리 설명" value={config.copy.galleryDescription} onChange={(value) => updateCopy("galleryDescription", value)} />
            <Textarea label="오시는 길 설명" value={config.copy.locationDescription} onChange={(value) => updateCopy("locationDescription", value)} />
            <Textarea label="마음 전하실 곳 설명" value={config.copy.giftDescription} onChange={(value) => updateCopy("giftDescription", value)} />
            <Textarea label="참석 여부 설명" value={config.copy.rsvpDescription} onChange={(value) => updateCopy("rsvpDescription", value)} />
            <Textarea label="방명록 설명" value={config.copy.guestbookDescription} onChange={(value) => updateCopy("guestbookDescription", value)} />
          </div>

          <div className="grid gap-3">
            {config.sectionOrder.map((sectionId, index) => (
              <div
                className={`flex cursor-grab items-center justify-between rounded-md border px-4 py-3 ${
                  draggingSectionId === sectionId ? "border-sage bg-sage/10" : "border-ink/10 bg-[#fbfcfb]"
                }`}
                draggable
                key={sectionId}
                onDragEnd={() => setDraggingSectionId(null)}
                onDragOver={(event) => event.preventDefault()}
                onDragStart={() => setDraggingSectionId(sectionId)}
                onDrop={() => moveSectionByDrag(sectionId)}
              >
                <div>
                  <p className="text-sm font-medium text-ink">{getSectionLabel(sectionId)}</p>
                  <p className="text-xs text-ink/50">화면 순서 {index + 1}</p>
                </div>
                <div className="text-xs text-ink/40">끌어서 순서 바꾸기</div>
              </div>
            ))}
          </div>
        </section>

        <section
          className="grid gap-5 rounded-md border border-ink/10 bg-white/95 p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6"
          data-preview-target="gift"
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose">Gift</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">계좌 정보</h2>
          </div>
          <div className="grid gap-3">
            {config.bankAccounts.map((account) => (
              <article
                className="grid gap-3 rounded-md border border-ink/10 bg-[#fbfcfb] p-3 md:grid-cols-[120px_1fr_1fr_1fr_72px]"
                key={account.id}
              >
                <input
                  className="rounded-md border border-ink/12 bg-white px-3 py-2 text-sm outline-none transition focus:border-sage/60"
                  onChange={(event) => updateBankAccount(account.id, { label: event.target.value })}
                  placeholder="구분"
                  value={account.label}
                />
                <input
                  className="rounded-md border border-ink/12 bg-white px-3 py-2 text-sm outline-none transition focus:border-sage/60"
                  onChange={(event) => updateBankAccount(account.id, { bankName: event.target.value })}
                  placeholder="은행명"
                  value={account.bankName}
                />
                <input
                  className="rounded-md border border-ink/12 bg-white px-3 py-2 text-sm outline-none transition focus:border-sage/60"
                  onChange={(event) =>
                    updateBankAccount(account.id, { accountNumber: event.target.value })
                  }
                  placeholder="계좌번호"
                  value={account.accountNumber}
                />
                <input
                  className="rounded-md border border-ink/12 bg-white px-3 py-2 text-sm outline-none transition focus:border-sage/60"
                  onChange={(event) => updateBankAccount(account.id, { holderName: event.target.value })}
                  placeholder="예금주"
                  value={account.holderName}
                />
                <button
                  className="rounded-md border border-rose/30 px-3 py-2 text-xs text-rose"
                  onClick={() => removeBankAccount(account.id)}
                  type="button"
                >
                  삭제
                </button>
              </article>
            ))}
          </div>
          <button
            className="w-fit rounded-md border border-ink/15 px-4 py-2 text-sm"
            onClick={addBankAccount}
            type="button"
          >
            계좌 추가
          </button>
        </section>

        <EditorUtilityPanel
          canRedo={future.length > 0}
          canUndo={history.length > 0}
          isDirty={isDirty}
          isPublished={Boolean(publicUrl)}
          lastSavedAt={lastSavedAt}
          onCopyPublicUrl={copyPublicUrl}
          onRedo={redoEdit}
          onUndo={undoEdit}
          preflightItems={preflightItems}
          publicUrl={publicUrl}
          requiredPreflightReady={requiredPreflightReady}
          visibleSectionCount={visibleSectionCount}
        />

        <section className="rounded-md border border-ink/10 bg-[#20221f] p-4 text-white shadow-[0_18px_60px_rgba(32,34,31,0.16)] sm:p-5">
          {state.error ? <p className="mb-3 text-sm text-[#f3b4ba]">{state.error}</p> : null}
          {state.message ? <p className="mb-3 text-sm text-[#bfd4c6]">{state.message}</p> : null}
          {pending ? (
            <div className="mb-3 rounded-md border border-white/10 bg-white/8 px-3 py-3">
              <p className="text-xs font-medium text-white/78">
                {submitIntent === "publish"
                  ? "공개 페이지를 준비하고 있어요"
                  : submitIntent === "unpublish"
                    ? "공개를 중단하고 있어요"
                    : "저장하고 있어요"}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/12">
                <div className="h-full w-1/3 animate-[soft-loading_1.15s_ease-in-out_infinite] rounded-full bg-[#d9b1a3]" />
              </div>
            </div>
          ) : null}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="text-sm leading-6 text-white/60">
              {publicUrl
                ? `공개 중입니다. 저장하면 바로 반영됩니다. ${publicUrl}`
                : "아직 공개 전입니다. 저장 후 공개를 눌러 주세요."}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className="rounded-md border border-white/18 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/8 disabled:opacity-60"
                disabled={pending}
                name="intent"
                onClick={() => setSubmitIntent("save")}
                type="submit"
                value="save"
              >
                {pending && submitIntent === "save" ? "저장 중..." : publicUrl ? "저장" : "초안 저장"}
              </button>
              {publicUrl ? null : (
              <button
                className="rounded-md bg-white px-5 py-3 text-sm font-medium text-ink transition hover:bg-[#f4eee9] disabled:opacity-60"
                disabled={pending || !requiredPreflightReady}
                name="intent"
                onClick={() => setSubmitIntent("publish")}
                type="submit"
                value="publish"
              >
                {pending && submitIntent === "publish" ? "공개 중..." : "저장 후 공개"}
              </button>
              )}
              {publicUrl ? (
                <button
                  className="rounded-md px-3 py-3 text-sm font-medium text-white/60 underline-offset-4 transition hover:text-white hover:underline disabled:opacity-60"
                  disabled={pending}
                  name="intent"
                  onClick={(event) => {
                    if (!window.confirm("공개를 중단하면 하객이 공개 링크로 청첩장을 볼 수 없습니다. 중단할까요?")) {
                      event.preventDefault();
                      return;
                    }
                    setSubmitIntent("unpublish");
                  }}
                  type="submit"
                  value="unpublish"
                >
                  {pending && submitIntent === "unpublish" ? "중단 중..." : "공개 중단"}
                </button>
              ) : null}
            </div>
          </div>
        </section>
      </div>

    </form>
  );
}

function EditorUtilityPanel({
  canRedo,
  canUndo,
  isDirty,
  isPublished,
  lastSavedAt,
  onCopyPublicUrl,
  onRedo,
  onUndo,
  preflightItems,
  publicUrl,
  requiredPreflightReady,
  visibleSectionCount
}: {
  canRedo: boolean;
  canUndo: boolean;
  isDirty: boolean;
  isPublished: boolean;
  lastSavedAt: Date | null;
  onCopyPublicUrl: () => void;
  onRedo: () => void;
  onUndo: () => void;
  preflightItems: Array<{ label: string; done: boolean; required: boolean }>;
  publicUrl: string | null;
  requiredPreflightReady: boolean;
  visibleSectionCount: number;
}) {
  const qrCodeUrl = publicUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(publicUrl)}`
    : null;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="rounded-md border border-ink/10 bg-white/95 p-4 shadow-[0_18px_60px_rgba(36,36,36,0.06)]">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose">Save</p>
        <h3 className="mt-2 text-lg font-semibold text-ink">
          {requiredPreflightReady ? "공개 준비가 거의 끝났어요" : "공개 전 확인이 필요해요"}
        </h3>
        <p className="mt-2 text-sm leading-6 text-ink/55">
          {isDirty
            ? isPublished
              ? "저장하지 않은 변경이 있습니다. 공개 중에는 저장을 눌러야 하객 화면에 반영됩니다."
              : "변경 내용을 곧 자동으로 저장합니다."
            : lastSavedAt
              ? `마지막 저장 ${formatSavedTime(lastSavedAt)}`
              : "저장된 상태입니다."}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            className="rounded-md border border-ink/10 px-3 py-2 text-sm font-medium text-ink transition enabled:hover:border-sage/40 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!canUndo}
            onClick={onUndo}
            type="button"
          >
            되돌리기
          </button>
          <button
            className="rounded-md border border-ink/10 px-3 py-2 text-sm font-medium text-ink transition enabled:hover:border-sage/40 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!canRedo}
            onClick={onRedo}
            type="button"
          >
            다시 실행
          </button>
        </div>
      </section>

      <section className="rounded-md border border-ink/10 bg-white/95 p-4 shadow-[0_18px_60px_rgba(36,36,36,0.05)]">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose">공개 전 확인</p>
        <div className="mt-4 grid gap-2">
          {preflightItems.map((item) => (
            <div
              className="flex items-center justify-between gap-3 rounded-md border border-ink/8 bg-[#fbfcfb] px-3 py-2 text-sm"
              key={item.label}
            >
              <span className="text-ink/70">{item.label}</span>
              <span
                className={`rounded-md px-2 py-1 text-xs font-medium ${
                  item.done ? "bg-sage/10 text-sage" : "bg-rose/10 text-rose"
                }`}
              >
                {item.done ? "완료" : item.required ? "필수" : "선택"}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs leading-5 text-ink/45">
          필수 정보는 숨길 수 없고, 선택 화면은 미리보기와 공개 페이지에 같은 규칙으로 반영됩니다.
        </p>
      </section>

      <section className="rounded-md border border-ink/10 bg-white/95 p-4 shadow-[0_18px_60px_rgba(36,36,36,0.05)]">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose">공유</p>
        <p className="mt-2 text-sm text-ink/55">표시 중인 화면 {visibleSectionCount}개</p>
        {publicUrl && qrCodeUrl ? (
          <div className="mt-4 grid gap-3">
            <div className="rounded-md border border-ink/8 bg-[#fbfcfb] p-3">
              <Image
                alt="청첩장 공개 링크 QR 코드"
                className="mx-auto"
                height={140}
                src={qrCodeUrl}
                unoptimized
                width={140}
              />
            </div>
            <button
              className="rounded-md bg-ink px-3 py-2.5 text-sm font-medium text-white"
              onClick={onCopyPublicUrl}
              type="button"
            >
              공개 URL 복사
            </button>
            <p className="text-xs leading-5 text-ink/50">
              링크를 카카오톡에 붙여 넣으면 이름, 날짜, 장소가 카드로 보입니다.
            </p>
          </div>
        ) : (
          <p className="mt-3 rounded-md bg-ink/5 px-3 py-3 text-sm leading-6 text-ink/55">
            저장 후 공개하면 URL 복사와 QR 코드가 활성화됩니다.
          </p>
        )}
      </section>
    </div>
  );
}

function Input({
  label,
  value,
  onChange
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-ink">
      {label}
      <input
        className="rounded-md border border-ink/12 bg-[#fbfcfb] px-4 py-3 text-sm outline-none transition focus:border-sage/60 focus:bg-white"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      />
    </label>
  );
}

function Textarea({
  label,
  value,
  onChange
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-ink">
      {label}
      <textarea
        className="min-h-28 resize-y rounded-md border border-ink/12 bg-[#fbfcfb] px-4 py-3 text-sm leading-6 outline-none transition focus:border-sage/60 focus:bg-white"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      />
    </label>
  );
}

function VisibilityToggle({
  checked,
  disabled,
  label,
  onChange
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange?: (value: boolean) => void;
}) {
  return (
    <label
      className={`flex items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm transition ${
        disabled ? "border-ink/10 bg-[#eef1ed] text-ink/45" : "border-ink/10 bg-[#fbfcfb] text-ink hover:border-sage/35"
      }`}
    >
      <span className="font-medium">{label}</span>
      <input
        checked={checked}
        className="h-4 w-4 rounded border-ink/20"
        disabled={disabled}
        onChange={(event) => onChange?.(event.target.checked)}
        type="checkbox"
      />
    </label>
  );
}

function getSectionLabel(sectionId: InvitationSectionId) {
  switch (sectionId) {
    case "intro":
      return "소개";
    case "calendar":
      return "달력·D-day";
    case "gallery":
      return "사진";
    case "location":
      return "오시는 길";
    case "contacts":
      return "연락처";
    case "gift":
      return "마음 전하실 곳";
    case "rsvp":
      return "참석 여부";
    case "notice":
      return "안내 사항";
    case "guestbook":
      return "방명록";
    case "timeline":
      return "우리의 이야기";
    case "interview":
      return "인터뷰";
    case "video":
      return "영상";
    default:
      return sectionId;
  }
}

function getFontPresetClass(fontPreset: InvitationConfig["design"]["fontPreset"]) {
  switch (fontPreset) {
    case "modern":
      return "font-sans";
    case "romantic":
      return "font-serif tracking-[0.02em]";
    default:
      return "font-serif";
  }
}

function formatSavedTime(date: Date) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

async function uploadGalleryPhoto(file: File): Promise<{ src: string; thumbSrc?: string }> {
  const [full, thumb] = await Promise.all([compressImageFile(file, 1280), compressImageFile(file, 480)]);
  const src = await uploadPhotoData(full);

  if (!src) {
    // 저장소가 없는 환경: 예전처럼 사진을 DB에 넣는다.
    return { src: full };
  }

  return { src, thumbSrc: (await uploadPhotoData(thumb)) ?? src };
}

async function uploadPhotoData(dataUrl: string) {
  const body = new FormData();
  body.set("file", new File([await (await fetch(dataUrl)).blob()], "photo.jpg", { type: "image/jpeg" }));
  const response = await fetch("/api/uploads/gallery", { method: "POST", body });

  if (response.status === 501) {
    return null;
  }

  const result = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !result.url) {
    throw new Error(result.error ?? "사진을 올리지 못했습니다.");
  }
  return result.url;
}

function compressImageFile(file: File, maxEdge: number) {
  return new Promise<string>((resolve, reject) => {
    const image = document.createElement("img");
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("사진을 변환하지 못했습니다."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      let quality = 0.72;
      let data = canvas.toDataURL("image/jpeg", quality);
      while (data.length > 380_000 && quality > 0.45) {
        quality -= 0.08;
        data = canvas.toDataURL("image/jpeg", quality);
      }
      URL.revokeObjectURL(objectUrl);
      if (data.length > 450_000) {
        reject(new Error("사진이 너무 큽니다. 더 작은 사진을 올려 주세요."));
        return;
      }
      resolve(data);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("사진을 열 수 없습니다."));
    };
    image.src = objectUrl;
  });
}

function getMapCoordinates(lat?: string | null, lng?: string | null) {
  const parsedLat = Number(lat);
  const parsedLng = Number(lng);

  if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
    return null;
  }

  return { lat: parsedLat, lng: parsedLng };
}
