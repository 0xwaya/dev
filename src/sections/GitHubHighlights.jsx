import { BsGithub } from "react-icons/bs";
import { HiOutlineArrowUpRight } from "react-icons/hi2";
import { github, profile } from "../data/profile";
import Reveal from "../components/ui/Reveal";

const figures = [
  { label: "Public repos", value: github.repos },
  { label: "Followers", value: github.followers },
];

const GitHubHighlights = () => (
  <section aria-labelledby="gh-title" className="container-page pb-6">
    <Reveal className="card p-6 sm:p-8">
      <p className="eyebrow inline-flex items-center gap-2">
        <BsGithub className="h-4 w-4" aria-hidden="true" /> GitHub
      </p>
      <h3 id="gh-title" className="mt-2 text-2xl font-semibold tracking-tight text-white">
        github.com/{profile.handle}
      </h3>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
        {github.bio} On GitHub since {github.joined}. Primary languages on public repositories:{" "}
        {github.languages.join(", ")}. Counts are public repos and followers from the GitHub user API, December 2026.
      </p>
      <dl className="mt-6 grid max-w-md grid-cols-2 gap-3">
        {figures.map((f) => (
          <div key={f.label} className="flex flex-col-reverse rounded-xl border border-line bg-white/[0.02] px-4 py-3">
            <dt className="text-xs text-muted">{f.label}</dt>
            <dd className="text-2xl font-semibold text-white">{f.value}</dd>
          </div>
        ))}
      </dl>
      <a href={profile.links.github.href} target="_blank" rel="noreferrer" className="btn-ghost mt-6">
        Open GitHub profile <HiOutlineArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </a>
    </Reveal>
  </section>
);

export default GitHubHighlights;
