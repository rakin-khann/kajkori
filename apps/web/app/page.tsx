import AppShell from "../components/app-shell";
import HeroBanner from "../components/hero-banner";
import PostComposer from "../components/post-composer";
import Feed from "../components/feed";
import RightRail from "../components/right-rail";

export default function HomePage() {
  return (
    <AppShell rail={<RightRail />}>
      <HeroBanner />
      <PostComposer />
      <Feed />
    </AppShell>
  );
}
