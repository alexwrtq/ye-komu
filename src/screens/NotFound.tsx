import { Link } from "@tanstack/react-router";
import { SearchX } from "lucide-react";
import { Glass } from "@/components/ui";

export function NotFound() {
  return (
    <Glass className="grid justify-items-center gap-3 !p-6 text-center">
      <SearchX size={32} className="text-accent" />
      <div className="text-[17px] font-semibold">Заявку не знайдено</div>
      <p className="text-[14px] text-ink-2">Можливо, її вже скасовано або вона з іншого пристрою.</p>
      <Link to="/" className="btn-primary mt-1 w-full">
        На головну
      </Link>
    </Glass>
  );
}
