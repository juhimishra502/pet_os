import { Link } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { usePets } from "@/hooks/usePets";
import { useAppointments } from "@/hooks/useAppointments";
import { apiFetch } from "@/lib/api";

const DAY = 24 * 60 * 60 * 1000;

/** Care items recorded for a pet, split by what the owner still has to do. */
function summarizeCare(records: any[]) {
  const now = Date.now();
  const open = records.filter((r) => r.status !== "done" && r.dateDue);
  return {
    total: records.length,
    done: records.filter((r) => r.status === "done").length,
    overdue: open.filter((r) => new Date(r.dateDue).getTime() < now).length,
    dueSoon: open.filter((r) => { const t = new Date(r.dateDue).getTime(); return t >= now && t < now + 30 * DAY; }).length,
  };
}

const PET_EMOJI: Record<string, string> = { dog: "🐕", cat: "🐈", bird: "🦜", hamster: "🐹", other: "🐾" };
const GRADIENT_CARDS = [
  "bg-gradient-to-br from-[#2d1b69] to-[#4c1d95]",
  "bg-gradient-to-br from-[#064e3b] to-[#065f46]",
  "bg-gradient-to-br from-[#7c2d12] to-[#9a3412]",
  "bg-gradient-to-br from-[#1e3a5f] to-[#1e40af]",
];

export function OwnerDashboard() {
  const { data: pets = [], isLoading } = usePets();
  const firstPet = pets[0];

  const { data: appointmentData, isLoading: apptLoading, isError: apptError } = useAppointments({ upcoming: true });
  const upcoming = (appointmentData?.appointments ?? []).filter(
    (a: any) => new Date(a.scheduledAt).getTime() > Date.now() && !["cancelled", "completed"].includes(a.status)
  );

  const recordQueries = useQueries({
    queries: pets.map((pet: any) => ({
      queryKey: ["pets", pet.id, "health-records"],
      queryFn: () => apiFetch<any[]>(`/pets/${pet.id}/health-records`),
    })),
  });
  const records: any[] = recordQueries.flatMap((q) => q.data ?? []);
  const care = summarizeCare(records);
  // Say so while loading or after a failure, instead of showing zeros as if they were facts.
  const careState = recordQueries.some((q) => q.isLoading) ? "loading" : recordQueries.some((q) => q.isError) ? "error" : "ok";
  const carePercent = care.total > 0 ? Math.round((care.done / care.total) * 100) : 0;
  const timeline = records
    .filter((r) => r.dateDue)
    .sort((a, b) => Math.abs(new Date(a.dateDue).getTime() - Date.now()) - Math.abs(new Date(b.dateDue).getTime() - Date.now()))
    .slice(0, 4);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gradient-to-br from-[#0d0d2b] via-[#1a0a30] to-[#0a1628]">
        <div className="text-center">
          <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-[#8b5cf6] border-t-transparent"></div>
          <p className="text-gray-300">Loading your pets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a14] text-white">
      {/* 1. WELCOME BANNER */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0d0d2b] via-[#1a0a30] to-[#0a1628] px-8 py-8">
        <div className="pointer-events-none absolute inset-0" style={{
          backgroundImage: "radial-gradient(circle at 80% 50%, rgba(139, 92, 246, 0.1) 0%, transparent 50%)",
        }}></div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold">
              Welcome back, <span className="text-gradient">{firstPet ? "Pet Parent" : "there"}</span> 👋
            </h1>
            <p className="mt-2 text-gray-400">
              {pets.length > 0
                ? `You have ${pets.length} pet${pets.length > 1 ? "s" : ""} registered. ${careState === "ok" ? `${care.done} of ${care.total} care items done.` : careState === "loading" ? "Loading care items…" : "Care items could not be loaded."}`
                : "Register your first pet to get started."}
            </p>
            {pets.length === 0 && (
              <Link to="/owner/pets/add/pet-type" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#8b5cf6] to-[#7c3aed] px-6 py-3 text-sm font-medium text-white">
                🐾 Register Your Pet
              </Link>
            )}
          </div>
          {firstPet && (
            <div className="flex items-center gap-4">
              <div className="rounded-2xl bg-[#111128]/80 border border-[#1a1a3e] backdrop-blur p-4 flex items-center gap-4">
                <img src={firstPet.photoUrl || "/images/hero/dog-hero.jpg"} alt={firstPet.name} className="h-16 w-16 rounded-full border-2 border-[#8b5cf6] object-cover" />
                <div>
                  <p className="text-xs text-gray-400">ACTIVE PET</p>
                  <h3 className="font-display font-bold">{firstPet.name}</h3>
                  <p className="text-xs text-gray-400">{firstPet.breed || firstPet.type}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-8 px-8 py-12">
        {/* 2. MY PETS ROW */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold">My Pets</h2>
            <Link to="/owner/pets" className="text-sm text-[#a78bfa] hover:text-[#c4b5fd]">
              View All →
            </Link>
          </div>

          <div className="flex gap-3.5 overflow-x-auto pb-2">
            {pets.map((pet: any) => {
              return (
                <Link key={pet.id} to={`/owner/pets/${pet.id}`}>
                  <div className="relative min-w-[150px] rounded-2xl bg-[#111128] border border-[#1a1a3e] p-3.5 text-center transition-all hover:border-[#8b5cf6]/50">
                    {/* Pet photo */}
                    <div className="mb-3 flex justify-center">
                      {pet.photoUrl ? (
                        <img src={pet.photoUrl} alt={pet.name} className="h-[72px] w-[72px] rounded-full object-cover border-2 border-[#1a1a3e]" />
                      ) : (
                        <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#1a1a3e]">
                          <span className="text-3xl">{PET_EMOJI[pet.type] || "🐾"}</span>
                        </div>
                      )}
                    </div>

                    {/* Name */}
                    <div className="mb-1">
                      <p className="font-semibold text-white">{pet.name} ✓</p>
                    </div>

                    {/* Breed */}
                    <p className="text-xs text-gray-400 mb-3">{pet.breed || pet.type}</p>

                    {/* PID code */}
                    <p className="font-mono text-xs bg-[#0a0a14] text-gray-400 rounded px-2 py-1">
                      PID-{pet.id.slice(0, 8).toUpperCase()}
                    </p>
                  </div>
                </Link>
              );
            })}

            {/* Add New Pet */}
            <Link to="/owner/pets/add/pet-type">
              <div className="min-w-[150px] rounded-2xl border-2 border-dashed border-[#1a1a3e] bg-[#111128] p-3.5 text-center flex flex-col items-center justify-center transition-all hover:border-[#8b5cf6]/50">
                <Plus className="h-6 w-6 text-[#a78bfa] mb-2" />
                <p className="text-xs font-medium text-gray-400">Add New Pet</p>
              </div>
            </Link>
          </div>
        </div>

        {/* 3. OVERVIEW STATS */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: "🐾", label: "Total Pets", value: `${pets.length}` },
            { icon: "💉", label: "Care Items Done", value: careState === "ok" ? `${care.done}/${care.total}` : "—" },
            { icon: "📅", label: "Appointments", value: apptLoading || apptError ? "—" : `${upcoming.length}`, detail: "Upcoming" },
            { icon: "🔔", label: "Overdue Care", value: careState === "ok" ? `${care.overdue}` : "—", detail: "Past due date" },
          ].map((stat, idx) => (
            <div key={idx} className="rounded-2xl bg-[#111128] border border-[#1a1a3e] p-4.5">
              <p className="text-2xl mb-2">{stat.icon}</p>
              <p className="text-gray-400 text-sm mb-1">{stat.label}</p>
              <p className="font-display text-2xl font-bold text-white">{stat.value}</p>
              {stat.detail && <p className="text-xs text-gray-400 mt-1">{stat.detail}</p>}
            </div>
          ))}
        </div>

        {/* 4. THREE-COLUMN GRID */}
        <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
          {/* Column 1: Health Timeline */}
          <div className="rounded-2xl bg-[#111128] border border-[#1a1a3e] p-5">
            <h3 className="font-display text-lg font-bold mb-5">Health Timeline</h3>

            <div className="space-y-4">
              {timeline.length === 0 && <p className="text-sm text-gray-400">{careState === "ok" ? "No care items yet." : careState === "loading" ? "Loading…" : "Care items could not be loaded. Try refreshing."}</p>}
              {timeline.map((record) => {
                const item = {
                  name: record.name,
                  status: record.status === "done" ? "done" : new Date(record.dateDue).getTime() < Date.now() ? "overdue" : "upcoming",
                };
                const colors = {
                  done: "bg-green-500",
                  overdue: "bg-red-500",
                  upcoming: "bg-amber-500",
                };
                return (
                  <div key={record.id} className="flex gap-3">
                    <div className={`h-2 w-2 rounded-full ${colors[item.status as keyof typeof colors]} mt-2 flex-shrink-0`}></div>
                    <p className="text-sm text-gray-300">{item.name} <span className="text-gray-400">({item.status})</span></p>
                  </div>
                );
              })}
            </div>

            {firstPet && (
              <Link to={`/owner/pets/${firstPet.id}/health`} className="mt-5 inline-block text-sm text-[#a78bfa] hover:text-[#c4b5fd]">
                View Full Timeline →
              </Link>
            )}
          </div>

          {/* Column 2: Care progress */}
          <div className="rounded-2xl bg-[#111128] border border-[#1a1a3e] p-5">
            <h3 className="font-display text-lg font-bold mb-5">Care Progress</h3>

            <div className="flex flex-col items-center mb-6">
              {/* Donut Chart */}
              <div className="relative h-[140px] w-[140px]">
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `conic-gradient(#22c55e 0% ${carePercent}%, #1a1a3e ${carePercent}% 100%)`,
                  }}
                ></div>
                <div className="absolute inset-4 rounded-full bg-[#0a0a14] flex flex-col items-center justify-center">
                  <p className="font-display text-2xl font-bold text-green-400">{carePercent}%</p>
                  <p className="text-xs text-gray-400">Done</p>
                </div>
              </div>
            </div>

            {/* Metrics grid */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: "✅", label: "Done", value: care.done },
                { icon: "⏰", label: "Overdue", value: care.overdue },
                { icon: "📅", label: "Due in 30 days", value: care.dueSoon },
                { icon: "📋", label: "Total", value: care.total },
              ].map((metric, idx) => (
                <div key={idx} className="rounded-lg bg-[#0a0a14] p-3 text-center">
                  <p className="text-lg mb-1">{metric.icon}</p>
                  <p className="text-xs text-gray-400">{metric.label}</p>
                  <p className="font-semibold text-white text-sm">{metric.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Column 3: Upcoming Appointments */}
          <div className="rounded-2xl bg-[#111128] border border-[#1a1a3e] p-5">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-lg font-bold">Appointments</h3>
              <Link to="/owner/appointments" className="text-xs text-[#a78bfa] hover:text-[#c4b5fd]">
                View All ›
              </Link>
            </div>

            <div className="space-y-3 mb-5">
              {apptLoading && <p className="text-sm text-gray-400">Loading…</p>}
              {apptError && <p className="text-sm text-gray-400">Appointments could not be loaded. Try refreshing.</p>}
              {!apptLoading && !apptError && upcoming.length === 0 && (
                <p className="text-sm text-gray-400">
                  No upcoming appointments. <Link to="/owner/find-vet" className="text-[#a78bfa] underline underline-offset-2 hover:text-[#c4b5fd]">Find a vet</Link>
                </p>
              )}
              {upcoming.slice(0, 2).map((apt: any) => (
                <div key={apt.id} className="flex gap-3 rounded-lg bg-[#0a0a14] p-3">
                  <div className="flex-shrink-0">
                    <p className="font-display font-bold text-gray-400">{new Date(apt.scheduledAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">{apt.pet?.name}</p>
                    <p className="text-xs text-gray-400">{apt.serviceType} · {new Date(apt.scheduledAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</p>
                  </div>
                </div>
              ))}
            </div>

            {care.dueSoon > 0 && (
              <div className="rounded-lg bg-yellow-500/10 border border-yellow-500/30 p-3">
                <p className="text-xs font-medium text-yellow-400">💉 {care.dueSoon} care item{care.dueSoon > 1 ? "s" : ""} due in the next 30 days</p>
              </div>
            )}
          </div>
        </div>

        {/* 5. DIGITAL PET ID CARDS */}
        <div>
          <h3 className="font-display text-2xl font-bold mb-5">Digital Pet ID Cards</h3>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {pets.slice(0, 4).map((pet: any, idx: number) => (
              <div key={pet.id} className={`${GRADIENT_CARDS[idx % GRADIENT_CARDS.length]} rounded-2xl p-6 relative overflow-hidden`}>
                {/* Watermark emoji */}
                <div className="absolute bottom-2 right-4 text-4xl opacity-30">{PET_EMOJI[pet.type] || "🐾"}</div>

                {/* Content */}
                <div className="relative z-10">
                  <p className="text-xs text-white/50 mb-3 uppercase tracking-wider">PET ID</p>
                  <p className="font-mono text-2xl font-bold text-white mb-6">PID-{pet.id.slice(0, 8).toUpperCase()}</p>

                  <div className="flex gap-3 items-center">
                    {pet.photoUrl ? (
                      <img src={pet.photoUrl} alt={pet.name} className="h-10 w-10 rounded-full object-cover" />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-white/20 flex items-center justify-center">
                        <span>{PET_EMOJI[pet.type] || "🐾"}</span>
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-white text-sm">{pet.name}</p>
                      <p className="text-xs text-white/70">{pet.breed || pet.type}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6. QUICK ACTIONS */}
        <div>
          <h3 className="font-display text-2xl font-bold mb-5">Quick Actions</h3>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: "🐾", label: "Add a Pet", href: "/owner/pets/add" },
              { icon: "📋", label: "Add Health Record", href: firstPet ? `/owner/pets/${firstPet.id}/medical` : "/owner/pets/add" },
              { icon: "📅", label: "Book Appointment", href: "/owner/appointments" },
              { icon: "🩺", label: "Find a Vet", href: "/owner/find-vet" },
            ].map((action, idx) => (
              <Link key={idx} to={action.href}>
                <div className="rounded-2xl bg-[#111128] border border-[#1a1a3e] p-5 text-center transition-all hover:border-[#8b5cf6]/50 cursor-pointer">
                  <p className="text-3xl mb-3">{action.icon}</p>
                  <p className="font-medium text-white text-sm">{action.label}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* 7. TRUST BAR */}
        <div className="grid gap-1 grid-cols-1 md:grid-cols-3">
          {[
            { icon: "🔒", label: "Secure & Private" },
            { icon: "📱", label: "Easy Access" },
            { icon: "🩺", label: "Share with Vet" },
          ].map((item, idx) => (
            <div key={idx} className={`rounded-lg bg-[#111128] border border-[#1a1a3e] p-4 text-center ${idx < 2 ? "border-r-transparent md:border-r-[#1a1a3e]" : ""}`}>
              <p className="text-2xl mb-2">{item.icon}</p>
              <p className="text-sm text-gray-300">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
