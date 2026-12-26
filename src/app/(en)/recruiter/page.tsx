import Recruiter from "@/components/Recruiter";
import {recruiterMetadata} from "@/lib/seo";

export const metadata = recruiterMetadata("en");
export default function Page() { return <Recruiter lang="en" />; }
