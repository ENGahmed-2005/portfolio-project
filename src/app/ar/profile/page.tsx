import { Home } from "@/components/Portfolio";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("ar", "profile");
export default function Page() { return <Home lang="ar" />; }
