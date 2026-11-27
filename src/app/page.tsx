"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, ChartNoAxesCombined, CircleCheck, Menu, Play, X } from "lucide-react";
import { useState } from "react";
import { LoginModal } from "@/components/LoginModal";
import PrepzoLogo from "@/components/PrepzoLogo";

const pathways = [
  ["01", "Learn", "Live lessons, recordings and clear notes — all in one study space."],
  ["02", "Practice", "Daily questions and timed tests build confidence before exam day."],
  ["03", "Improve", "See what needs attention and make every next session count."],
];

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  return (
    <main className="min-h-screen overflow-hidden bg-[#f7faf7] text-[#004933]">
      <header className="sticky top-0 z-50 border-b border-[#005c42]/10 bg-[#f7faf7]/95 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="inline-flex items-center py-1" aria-label="Prepzo home">
            <PrepzoLogo variant="dark" size="lg" />
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-bold text-[#266651] md:flex"><Link href="/explore-courses" className="text-[#005c42] hover:text-[#004933]">Explore courses</Link><a href="#how-it-works" className="hover:text-[#005c42]">How it works</a><a href="#for-everyone" className="hover:text-[#005c42]">For everyone</a><a href="#start" className="hover:text-[#005c42]">Get started</a></nav>
          <button onClick={() => setLoginOpen(true)} className="hidden rounded-full bg-[#005c42] px-5 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(0,92,66,.18)] transition hover:bg-[#004933] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a400] sm:block">Sign in</button>
          <button onClick={() => setMenuOpen(!menuOpen)} className="grid h-10 w-10 place-items-center rounded-xl text-[#005c42] hover:bg-[#e7f3ec] md:hidden" aria-label="Toggle navigation">{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
        {menuOpen && <nav className="border-t border-[#005c42]/10 px-5 py-4 md:hidden"><div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm font-bold text-[#266651]"><Link href="/explore-courses" onClick={() => setMenuOpen(false)} className="rounded-xl bg-[#fff7df] px-4 py-3 text-[#725000]">Explore courses</Link><a href="#how-it-works">How it works</a><a href="#for-everyone">For everyone</a><button onClick={() => setLoginOpen(true)} className="mt-1 rounded-xl bg-[#005c42] px-4 py-3 text-left text-white">Sign in to Prepzo</button></div></nav>}
      </header>
      <section className="relative mx-auto grid max-w-7xl gap-10 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:pb-28 lg:pt-20">
        <div className="absolute -left-20 top-0 h-80 w-80 rounded-full bg-[#e8a400]/10 blur-3xl" />
        <div className="relative"><p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#e8a400]/35 bg-[#fff8e5] px-4 py-2 text-xs font-extrabold uppercase tracking-[.14em] text-[#9b6800]"><span className="h-2 w-2 rounded-full bg-[#e8a400]" /> Smart prep, wherever you are</p><h1 className="max-w-3xl text-5xl font-black leading-[.98] tracking-[-.065em] text-[#004933] sm:text-6xl lg:text-7xl">Your next chapter begins with a <span className="text-[#e8a400]">better way</span> to prepare.</h1><p className="mt-7 max-w-xl text-lg leading-8 text-[#477663]">Prepzo gives students a clear learning path, while teachers, parents and administrators stay connected to what matters.</p><div className="mt-9 flex flex-wrap gap-3"><button onClick={() => setLoginOpen(true)} className="inline-flex items-center gap-2 rounded-full bg-[#005c42] px-6 py-3.5 font-bold text-white shadow-[0_12px_26px_rgba(0,92,66,.2)] transition hover:-translate-y-0.5 hover:bg-[#004933]">Start learning <ArrowRight size={18} /></button><a href="#how-it-works" className="inline-flex items-center gap-2 rounded-full border border-[#005c42]/20 bg-white px-6 py-3.5 font-bold text-[#005c42] transition hover:border-[#005c42] hover:bg-[#f0f8f3]"><Play size={17} fill="currentColor" /> Explore Prepzo</a></div></div>
        <div className="relative mx-auto w-full max-w-lg"><div className="absolute -right-12 -top-10 h-36 w-36 rounded-full bg-[#e8a400]/20 blur-2xl" /><div className="relative overflow-hidden rounded-[2.5rem] border-8 border-white shadow-[0_26px_70px_rgba(0,92,66,.18)]"><Image src="/prepzo-study-hero.png" alt="Student preparing with Prepzo" width={1536} height={1024} className="aspect-[4/3] w-full object-cover" priority /></div><div className="relative -mt-12 mx-5 rounded-2xl border border-[#005c42]/10 bg-white/95 p-4 text-center shadow-lg backdrop-blur"><p className="text-sm font-black text-[#005c42]">Focused today. Ready tomorrow.</p><p className="mt-1 text-sm text-[#477663]">Lessons · Practice · Performance</p></div></div>
      </section>
      <section id="how-it-works" className="border-y border-[#005c42]/10 bg-white py-16 sm:py-20"><div className="mx-auto max-w-7xl px-5 sm:px-8"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-[#b27800]">The Prepzo method</p><div className="mt-3 flex flex-col justify-between gap-5 md:flex-row md:items-end"><h2 className="max-w-xl text-4xl font-black leading-tight tracking-[-.05em] text-[#004933]">A study routine that feels simple and stays useful.</h2><p className="max-w-sm text-[#477663]">No distractions, no complicated setup. Just the tools your learning day needs.</p></div><div className="mt-12 grid gap-4 md:grid-cols-3">{pathways.map(([number, title, copy]) => <article key={number} className="rounded-3xl border border-[#005c42]/10 bg-[#f7faf7] p-7"><span className="text-sm font-black text-[#e8a400]">{number}</span><h3 className="mt-10 text-2xl font-black text-[#005c42]">{title}</h3><p className="mt-3 leading-7 text-[#477663]">{copy}</p></article>)}</div></div></section>
      <section id="for-everyone" className="mx-auto max-w-7xl px-5 py-20 sm:px-8"><div className="grid gap-5 lg:grid-cols-2"><div className="rounded-[2rem] bg-[#005c42] p-8 text-white sm:p-10"><BookOpen className="text-[#f8c84a]" size={30} /><h2 className="mt-10 text-4xl font-black tracking-[-.05em]">Made for the person doing the learning.</h2><p className="mt-4 max-w-md leading-7 text-white/70">Lessons, practice, tests and progress in one calm study space that works from any device.</p></div><div className="grid gap-5 sm:grid-cols-2"><article className="rounded-[2rem] bg-[#fff7df] p-7"><ChartNoAxesCombined className="text-[#b27800]" size={28} /><h3 className="mt-9 text-xl font-black text-[#695000]">Clear visibility</h3><p className="mt-2 text-sm leading-6 text-[#806719]">Teachers, parents and admins see the information relevant to them.</p></article><article className="rounded-[2rem] bg-[#eaf7ef] p-7"><CircleCheck className="text-[#005c42]" size={28} /><h3 className="mt-9 text-xl font-black text-[#005c42]">Useful progress</h3><p className="mt-2 text-sm leading-6 text-[#477663]">Turn every session into a practical next step.</p></article></div></div></section>
      <section className="border-y border-[#005c42]/10 bg-white py-16"><div className="mx-auto grid max-w-7xl gap-6 px-5 sm:grid-cols-3 sm:px-8"><div><p className="text-4xl font-black tracking-[-.06em] text-[#005c42]">Live</p><p className="mt-2 text-sm leading-6 text-[#477663]">Classes and learning support when students need it.</p></div><div><p className="text-4xl font-black tracking-[-.06em] text-[#005c42]">Daily</p><p className="mt-2 text-sm leading-6 text-[#477663]">Practice routines that make progress visible.</p></div><div><p className="text-4xl font-black tracking-[-.06em] text-[#005c42]">Shared</p><p className="mt-2 text-sm leading-6 text-[#477663]">The right view for families, educators and admins.</p></div></div></section>
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center"><div className="overflow-hidden rounded-[2rem] shadow-[0_24px_54px_rgba(0,92,66,.14)]"><Image src="/prepzo-learning-mentor.png" alt="Teacher guiding students in a Prepzo learning session" width={1536} height={1024} className="aspect-[4/3] w-full object-cover" /></div><div><p className="text-xs font-extrabold uppercase tracking-[.16em] text-[#b27800]">More than a course library</p><h2 className="mt-3 text-4xl font-black leading-tight tracking-[-.05em] text-[#004933]">Guidance when a student needs it. Visibility when a family needs it.</h2><p className="mt-5 max-w-xl leading-7 text-[#477663]">Prepzo connects the complete learning loop: educators teach and guide, students practise with purpose, parents understand progress, and administrators keep academics moving.</p><ul className="mt-7 space-y-3 text-sm font-bold text-[#005c42]"><li className="flex gap-3"><CircleCheck className="shrink-0 text-[#e8a400]" size={20} /> Live classes, recordings and study materials in one place</li><li className="flex gap-3"><CircleCheck className="shrink-0 text-[#e8a400]" size={20} /> Practice, tests and progress reporting designed for action</li><li className="flex gap-3"><CircleCheck className="shrink-0 text-[#e8a400]" size={20} /> Dedicated portals for every role — without the clutter</li></ul></div></section>
      <section className="bg-[#f0f8f3] py-20"><div className="mx-auto max-w-7xl px-5 sm:px-8"><div className="max-w-2xl"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-[#b27800]">Every learner has a support system</p><h2 className="mt-3 text-4xl font-black leading-tight tracking-[-.05em] text-[#004933]">One learning journey. The right experience for everyone around it.</h2></div><div className="mt-10 grid gap-5 md:grid-cols-3"><article className="overflow-hidden rounded-[2rem] bg-white shadow-sm"><Image src="/prepzo-student-success.png" alt="Prepzo student success" width={1024} height={1280} className="aspect-[4/3] w-full object-cover" /><div className="p-6"><p className="text-xs font-extrabold uppercase tracking-[.14em] text-[#b27800]">For students</p><h3 className="mt-2 text-xl font-black text-[#005c42]">A plan you can keep up with</h3><p className="mt-3 text-sm leading-6 text-[#477663]">Know what to learn next, practise with intent and review your progress without losing momentum.</p></div></article><article className="overflow-hidden rounded-[2rem] bg-white shadow-sm"><Image src="/prepzo-parent-progress.png" alt="Parent and student reviewing progress" width={1536} height={1024} className="aspect-[4/3] w-full object-cover" /><div className="p-6"><p className="text-xs font-extrabold uppercase tracking-[.14em] text-[#b27800]">For parents</p><h3 className="mt-2 text-xl font-black text-[#005c42]">Progress that is easy to understand</h3><p className="mt-3 text-sm leading-6 text-[#477663]">Stay informed on activity, results and the support your child is receiving—without micromanaging.</p></div></article><article className="overflow-hidden rounded-[2rem] bg-white shadow-sm"><Image src="/prepzo-live-class.png" alt="Prepzo live learning session" width={1536} height={1024} className="aspect-[4/3] w-full object-cover" /><div className="p-6"><p className="text-xs font-extrabold uppercase tracking-[.14em] text-[#b27800]">For educators</p><h3 className="mt-2 text-xl font-black text-[#005c42]">Teaching tools that stay out of the way</h3><p className="mt-3 text-sm leading-6 text-[#477663]">Run live sessions, share resources and identify where students need more guidance.</p></div></article></div></div></section>
      <section id="start" className="mx-5 mb-5 rounded-[2rem] bg-[#e8a400] px-6 py-14 text-center sm:mx-8 sm:px-10"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-[#725000]">Ready when you are</p><h2 className="mx-auto mt-3 max-w-2xl text-4xl font-black leading-tight tracking-[-.05em] text-[#004933]">Let&apos;s make preparation feel possible.</h2><p className="mx-auto mt-4 max-w-lg text-[#735718]">Build a routine, learn with the right support, and keep every person in the learning journey connected.</p><button onClick={() => setLoginOpen(true)} className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#005c42] px-6 py-3.5 font-bold text-white shadow-lg transition hover:bg-[#004933]">Sign in to Prepzo <ArrowRight size={18} /></button></section>
      <footer className="border-t border-[#005c42]/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-md">
              <PrepzoLogo variant="dark" size="md" />
              <p className="mt-3 text-xs leading-5 text-[#477663]">
                Unacademy tower, Ipil road number 2, Kota, Rajasthan
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-[#005c42]">
                <a href="tel:+919311623522" className="hover:underline">+91 93116 23522</a>
                <a href="tel:+918796339455" className="hover:underline">+91 87963 39455</a>
                <a href="mailto:contact@prepzo.com" className="hover:underline">contact@prepzo.com</a>
              </div>
            </div>
            <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-[#005c42]">
              <Link href="/contact" className="hover:underline">Contact us</Link>
              <Link href="/privacy-policy" className="hover:underline">Privacy policy</Link>
              <Link href="/terms-conditions" className="hover:underline">Terms &amp; conditions</Link>
              <Link href="/refund-cancellation" className="hover:underline">Refund policy</Link>
            </nav>
          </div>
          <div className="border-t border-[#005c42]/10 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#477663]">
            <span>© 2026 Prepzo · Smart prep, learn anytime anywhere</span>
            <span>Kota, Rajasthan</span>
          </div>
        </div>
      </footer>
      <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} />
    </main>
  );
}
