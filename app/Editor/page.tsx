import TiptapEditor from "./Components/TiptapEditor";

export default function Home() {
  return (
    // remove 'p-24', 'flex-col', 'max-w-5xl' etc.
    // Just force the main container to be full height and width.
    <main className="h-screen w-full overflow-hidden">
      <TiptapEditor />
    </main>
  );
}
