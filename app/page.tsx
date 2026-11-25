
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  HardHat,
  Lightbulb,
  Network,
  Target,
  Users,
  BriefcaseBusiness,
  Globe2,
} from "lucide-react";

import { AuthButton } from "@/components/auth-button";
import { MobileNavigation } from "@/components/public/mobile-navigation";
export const instant = false;
const departments = [
  {
    icon: Users,
    number: "01",
    title: "Human Resources",
    description:
      "Building a strong community through talent development and team management.",
  },
  {
    icon: Globe2,
    number: "02",
    title: "Marketing & Communication",
    description:
      "Developing the CTGC identity and connecting our community with the world.",
  },
  {
    icon: BriefcaseBusiness,
    number: "03",
    title: "Partnerships",
    description:
      "Creating meaningful collaborations with companies and institutions.",
  },
  {
    icon: Lightbulb,
    number: "04",
    title: "Projects & Innovation",
    description:
      "Turning engineering ideas into practical projects and innovative solutions.",
  },
  {
    icon: CalendarDays,
    number: "05",
    title: "Events",
    description:
      "Organizing professional events, conferences and community experiences.",
  },
  {
    icon: GraduationCap,
    number: "06",
    title: "Technical & Training",
    description:
      "Sharing technical knowledge and developing engineering skills.",
  },
];

const activities = [
  {
    icon: Building2,
    title: "Engineering projects",
    description:
      "Discover initiatives focused on civil engineering, construction and innovation.",
    tag: "PROJECTS",
  },
  {
    icon: CalendarDays,
    title: "Professional events",
    description:
      "Meet engineers, exchange ideas and participate in technical events.",
    tag: "EVENTS",
  },
  {
    icon: GraduationCap,
    title: "Training & development",
    description:
      "Develop your technical and professional skills through shared learning.",
    tag: "LEARNING",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-900">
      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102849] text-white">
              <Building2 size={25} />
            </div>

            <div>
              <div className="text-xl font-black tracking-[0.12em] text-[#102849]">
                CTGC
              </div>
              <div className="text-[9px] font-semibold tracking-[0.16em] text-slate-500">
                GÉNIE CIVIL
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 lg:flex">
            <Link href="#about" className="transition hover:text-blue-700">
              About
            </Link>
            <Link
              href="#departments"
              className="transition hover:text-blue-700"
            >
              Departments
            </Link>
            <Link
              href="#activities"
              className="transition hover:text-blue-700"
            >
              Activities
            </Link>
            <Link href="#join" className="transition hover:text-blue-700">
              Join CTGC
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            <div className="hidden text-xs font-semibold text-slate-500 sm:block">
              FR <span className="mx-1 text-slate-300">/</span> EN
              <span className="mx-1 text-slate-300">/</span> AR
            </div>

            <div className="hidden sm:block">
              <AuthButton />
            </div>

            <Link
              href="#join"
              className="hidden rounded-lg bg-[#102849] px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-900 sm:inline-flex"
            >
              Get involved <ArrowRight className="ml-2" size={16} />
            </Link>
          </div>
        </div>

        <MobileNavigation />
      </header>

      {/* Hero */}
      <section className="relative isolate bg-[#102849]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_30%,rgba(47,119,184,0.35),transparent_45%)]" />
        <div className="absolute -right-32 top-10 -z-10 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -right-20 top-20 -z-10 h-72 w-72 rounded-full border border-white/10" />

        <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 py-24 lg:grid-cols-2 lg:px-8 lg:py-32">
          <div>
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-blue-300/25 bg-blue-300/10 px-4 py-2 text-xs font-semibold tracking-wider text-blue-200">
              <span className="h-2 w-2 rounded-full bg-orange-400" />
              AN INDEPENDENT CIVIL ENGINEERING COMMUNITY
            </div>

            <h1 className="max-w-2xl text-5xl font-bold leading-[1.12] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Engineering
              <span className="block text-blue-300">the future.</span>
              Together.
            </h1>

            <p className="mt-8 max-w-xl text-lg leading-8 text-slate-300">
              Connecting civil engineering students, professionals and
              innovators through knowledge, collaboration and meaningful
              initiatives.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="#about"
                className="inline-flex items-center rounded-lg bg-white px-6 py-4 text-sm font-bold text-[#102849] transition hover:bg-blue-50"
              >
                Discover CTGC <ArrowRight className="ml-3" size={17} />
              </Link>

              <Link
                href="#join"
                className="inline-flex items-center rounded-lg border border-white/30 px-6 py-4 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Become a member
              </Link>
            </div>

            <div className="mt-14 flex items-center gap-3 text-sm text-slate-400">
              <CheckCircle2 size={17} className="text-blue-300" />
              Independent organization · Engineering community
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="relative aspect-[5/4] overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#254b73] via-[#19395d] to-[#0c1c32] p-8 shadow-2xl">
              <div className="absolute inset-0 opacity-30">
                <div className="absolute left-1/2 top-0 h-full w-px bg-white/20" />
                <div className="absolute left-0 top-1/2 h-px w-full bg-white/20" />
                <div className="absolute inset-8 border border-white/20" />
              </div>

              <div className="relative flex h-full flex-col justify-between">
                <div className="flex justify-between">
                  <span className="text-xs font-bold tracking-[0.25em] text-blue-200">
                    CTGC / 2026
                  </span>
                  <HardHat className="text-blue-200" size={27} />
                </div>

                <div className="mx-auto flex h-56 w-56 items-center justify-center rounded-full border border-blue-200/30 bg-blue-300/10">
                  <Building2
                    size={110}
                    strokeWidth={0.8}
                    className="text-white"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold tracking-[0.25em] text-blue-200">
                    KNOWLEDGE · INNOVATION · IMPACT
                  </p>
                  <p className="mt-3 text-2xl font-bold text-white">
                    Building connections.
                    <br />
                    Shaping tomorrow.
                  </p>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-6 -left-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-50 p-3 text-blue-800">
                  <Network size={25} />
                </div>
                <div>
                  <p className="font-bold text-slate-900">One community</p>
                  <p className="text-xs text-slate-500">
                    Many possibilities
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Intro strip */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-3 lg:px-8">
          <div className="flex items-center gap-4">
            <Target className="text-blue-800" size={27} />
            <div>
              <p className="font-bold">A shared vision</p>
              <p className="text-sm text-slate-500">
                Advancing civil engineering
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Users className="text-blue-800" size={27} />
            <div>
              <p className="font-bold">A connected community</p>
              <p className="text-sm text-slate-500">
                People and expertise
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Lightbulb className="text-blue-800" size={27} />
            <div>
              <p className="font-bold">A culture of innovation</p>
              <p className="text-sm text-slate-500">Ideas into action</p>
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="scroll-mt-24 py-24 lg:py-32">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-blue-700">
              WHO WE ARE
            </p>
            <h2 className="mt-5 max-w-xl text-4xl font-bold leading-tight tracking-tight text-[#102849] sm:text-5xl">
              More than a community. A platform for progress.
            </h2>
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-lg leading-8 text-slate-600">
              The Club Tunisien du Génie Civil (CTGC) is an independent
              organization dedicated to bringing together people who share
              an interest in civil engineering and its future.
            </p>

            <p className="mt-5 leading-8 text-slate-600">
              Through technical learning, professional exchange, partnerships
              and collaborative projects, we aim to create opportunities for
              development and contribute to a stronger engineering community.
            </p>

            <Link
              href="#departments"
              className="mt-8 inline-flex items-center font-bold text-blue-800 hover:text-blue-600"
            >
              Explore our organization{" "}
              <ArrowUpRight className="ml-2" size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Departments */}
      <section
        id="departments"
        className="scroll-mt-24 bg-slate-50 py-24 lg:py-32"
      >
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.25em] text-blue-700">
                OUR ORGANIZATION
              </p>
              <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#102849] sm:text-5xl">
                Six departments.
                <br />
                One direction.
              </h2>
            </div>

            <p className="max-w-md leading-7 text-slate-500">
              Each department contributes its expertise to the development
              and success of the CTGC community.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((department) => {
              const Icon = department.icon;

              return (
                <div
                  key={department.number}
                  className="group rounded-xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-lg bg-blue-50 p-3 text-blue-800 transition group-hover:bg-[#102849] group-hover:text-white">
                      <Icon size={25} />
                    </div>

                    <span className="text-sm font-bold text-slate-300">
                      {department.number}
                    </span>
                  </div>

                  <h3 className="mt-8 text-xl font-bold text-[#102849]">
                    {department.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-500">
                    {department.description}
                  </p>

                  <div className="mt-7 h-px w-full bg-slate-100" />

                  <span className="mt-5 inline-flex items-center text-xs font-bold tracking-wider text-blue-800">
                    EXPLORE <ArrowUpRight className="ml-2" size={15} />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Activities */}
      <section id="activities" className="scroll-mt-24 py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.25em] text-blue-700">
              WHAT WE DO
            </p>
            <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#102849] sm:text-5xl">
              Creating opportunities through action.
            </h2>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {activities.map((activity) => {
              const Icon = activity.icon;

              return (
                <article
                  key={activity.title}
                  className="rounded-xl border border-slate-200 p-8"
                >
                  <div className="flex items-center justify-between">
                    <Icon size={32} className="text-blue-800" />
                    <span className="text-[10px] font-bold tracking-[0.2em] text-slate-400">
                      {activity.tag}
                    </span>
                  </div>

                  <h3 className="mt-8 text-xl font-bold text-[#102849]">
                    {activity.title}
                  </h3>

                  <p className="mt-4 text-sm leading-7 text-slate-500">
                    {activity.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recruitment CTA */}
      <section id="join" className="scroll-mt-24 px-5 pb-24 lg:px-8 lg:pb-32">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-2xl bg-[#102849] px-8 py-16 text-center sm:px-16 lg:py-24">
          <p className="text-xs font-bold tracking-[0.25em] text-blue-300">
            BE PART OF THE COMMUNITY
          </p>

          <h2 className="mx-auto mt-6 max-w-3xl text-4xl font-bold leading-tight text-white sm:text-5xl">
            Your next opportunity starts with a connection.
          </h2>

          <p className="mx-auto mt-6 max-w-2xl leading-7 text-slate-300">
            Interested in civil engineering, innovation and professional
            development? Discover the CTGC community and take part in what
            comes next.
          </p>

          <Link
            href="/recruitment"
            className="mt-10 inline-flex items-center rounded-lg bg-white px-7 py-4 text-sm font-bold text-[#102849] transition hover:bg-blue-50"
          >
            Explore recruitment <ArrowRight className="ml-3" size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0b1c32] text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div className="lg:col-span-2">
            <Link href="/" className="text-3xl font-black tracking-[0.15em]">
              CTGC<span className="text-blue-400">.</span>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
              Club Tunisien du Génie Civil. An independent organization
              connecting people, knowledge and opportunities in civil
              engineering.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Explore</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
              <Link href="#about" className="hover:text-white">
                About CTGC
              </Link>
              <Link href="#departments" className="hover:text-white">
                Departments
              </Link>
              <Link href="#activities" className="hover:text-white">
                Activities
              </Link>
              <Link href="/recruitment" className="hover:text-white">
                Recruitment
              </Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold">Connect</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
              <Link href="/contact" className="hover:text-white">
                Contact us
              </Link>
              <Link href="/login" className="hover:text-white">
                Member login
              </Link>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row lg:px-8">
            <p>© 2026 CTGC. All rights reserved.</p>
            <p>Engineering the future. Together.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
