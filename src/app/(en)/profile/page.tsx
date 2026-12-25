import { Home } from "@/components/Portfolio";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("en", "profile");
export default function Page() { return <Home lang="en" />; }
