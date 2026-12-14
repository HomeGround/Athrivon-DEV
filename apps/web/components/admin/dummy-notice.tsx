import { Notice } from "./notice";

/** Marks a screen (or section) whose data is hard-coded because its API isn't available yet. */
export function DummyNotice({ children }: { children?: React.ReactNode }) {
  return (
    <Notice variant="warning" className="mb-6">
      <span className="font-semibold">Dummy data.</span>{" "}
      {children ?? "This screen is a placeholder — the API for it isn't available yet."}
    </Notice>
  );
}
