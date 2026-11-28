import { requireUser } from "@/lib/auth";
import { NewClassroomForm } from "./new-classroom-form";

export const metadata = { title: "Nouvelle classe · Ancrage" };

export default async function NewClassroomPage() {
  await requireUser("TEACHER");
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-bold">Nouvelle classe</h1>
      <NewClassroomForm />
    </div>
  );
}
