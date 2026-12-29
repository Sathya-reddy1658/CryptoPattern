import { brand } from "@/config/brand";

// Setup placeholder. The frontend session replaces this page.
export default function Home() {
  return (
    <main>
      <h1>{brand.name}</h1>
    </main>
  );
}
