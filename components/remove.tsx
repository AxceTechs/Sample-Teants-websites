import { ActionForm, Submit } from "./forms";
export function Remove({ action, label }: { action: () => Promise<string>; label: string }) {
  return <ActionForm single action={action}><Submit quiet ask={`${label}? This cannot be undone.`}>{label}</Submit></ActionForm>;
}
