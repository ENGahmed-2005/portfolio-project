import Recruiter from "@/components/Recruiter";
import {recruiterMetadata} from "@/lib/seo";

export const metadata = recruiterMetadata("ar");
export default function Page() { return <Recruiter lang="ar" />; }
