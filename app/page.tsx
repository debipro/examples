import { redirect } from "next/navigation";
import manifest from "@/examples.json";

export default function Home() {
  redirect(manifest.examples[0].url);
}
