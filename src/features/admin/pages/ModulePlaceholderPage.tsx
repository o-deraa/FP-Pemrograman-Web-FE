import { AdminPageHeader } from "../components/AdminPageHeader";
import { StatePanel } from "../components/states";

interface ModulePlaceholderPageProps {
  title: string;
  description: string;
}

/**
 * Honest placeholder for admin modules that are not built yet (D2–D8).
 * It shows no data, so nothing can be mistaken for a live API response.
 */
export function ModulePlaceholderPage({ title, description }: ModulePlaceholderPageProps) {
  return (
    <>
      <AdminPageHeader title={title} description={description} />
      <StatePanel role="status" title="Modul sedang dikembangkan" icon="🛠">
        Halaman ini belum terhubung ke API dan belum menampilkan data apa pun.
      </StatePanel>
    </>
  );
}
