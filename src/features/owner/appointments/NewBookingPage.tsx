import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useCreateAppointment } from "@/hooks/useAppointments";
import { usePets } from "@/hooks/usePets";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NewBookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const providerId = searchParams.get("provider") || "";
  const providerType = searchParams.get("type") || "vet";
  const { data: pets } = usePets();
  const createAppointment = useCreateAppointment();
  const form = useForm<any>({ defaultValues: { petId: "", scheduledAt: "", durationMinutes: 30, notes: "" } });

  const onSubmit = async (values: any) => {
    try {
      await createAppointment.mutateAsync({
        petId: values.petId,
        providerId,
        providerType,
        serviceType: providerType === "vet" ? "consultation" : "service",
        // datetime-local has no timezone; the API needs a full ISO timestamp
        scheduledAt: new Date(values.scheduledAt).toISOString(),
        durationMinutes: Number(values.durationMinutes),
        notes: values.notes,
      });
      navigate("/owner/appointments");
    } catch {
      // Error shown via createAppointment.error
    }
  };

  if (!providerId) {
    return (
      <div className="space-y-4 p-6">
        <h1 className="text-2xl font-bold text-foreground">New Booking</h1>
        <p className="text-sm text-muted-foreground">Choose who you want to book first.</p>
        <div className="flex flex-wrap gap-3">
          <Link to="/owner/find-vet"><Button>Find a vet</Button></Link>
          <Link to="/owner/find-worker"><Button variant="outline">Find a pet buddy</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-6">
      <h1 className="text-2xl font-bold text-foreground">New Booking</h1>
      <select aria-label="Pet" required className="rounded-md border px-3 py-2" {...form.register("petId")}>
        <option value="">Select pet</option>
        {(pets || []).map((pet: any) => <option key={pet.id} value={pet.id}>{pet.name}</option>)}
      </select>
      <Input aria-label="Date and time" type="datetime-local" required {...form.register("scheduledAt")} />
      <Input aria-label="Duration in minutes" type="number" min={1} required {...form.register("durationMinutes", { valueAsNumber: true })} />
      <Input aria-label="Notes" placeholder="Notes" {...form.register("notes")} />
      {createAppointment.error && (
        <p role="alert" className="text-sm text-destructive">{createAppointment.error.message}</p>
      )}
      <Button type="submit" disabled={createAppointment.isPending}>Book</Button>
    </form>
  );
}
