export default function InvitationEditorLoading() {
  return (
    <main className="min-h-screen bg-[#f5f7f4] px-4 py-8 sm:px-6 lg:py-10">
      <section className="mx-auto max-w-[1540px]">
        <div className="mb-5 h-5 w-40 rounded-md bg-ink/8" />
        <div className="grid gap-6 lg:grid-cols-[minmax(340px,4fr)_minmax(0,6fr)] lg:items-start">
          <div className="order-2 rounded-md border border-ink/10 bg-[#f7f2ed] p-3 lg:order-1">
            <div className="mx-auto h-[420px] w-full max-w-[430px] rounded-md bg-ink/8" />
          </div>
          <div className="order-1 rounded-md border border-ink/10 bg-white p-5 lg:order-2">
            <div className="h-3 w-20 rounded-md bg-rose/15" />
            <div className="mt-4 h-8 w-36 rounded-md bg-ink/8" />
            <div className="mt-5 h-28 rounded-md border border-dashed border-sage/40 bg-[#f7faf6]" />
          </div>
        </div>
      </section>
    </main>
  );
}
