"use client";

import Link from "next/link";
import { Mail, MessageCircle, Phone, MapPin } from "lucide-react";
import { SiteFooter } from "@/components/home/SiteFooter";
import { SiteHeader } from "@/components/home/SiteHeader";

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-[#F4F8F6] text-ink">
      <SiteHeader />

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
        <h1 className="max-w-2xl text-[2.25rem] sm:text-5xl font-semibold tracking-tight text-ink">
          Contact Prepzo
        </h1>
        <p className="mt-5 max-w-xl text-base sm:text-lg leading-8 text-gray-600">
          Whether you need help getting started, have a course query, or want to visit our center, our team is ready to assist.
        </p>

        {/* Contact Cards Grid */}
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Call Us */}
          <div className="rounded-3xl border border-primary/10 bg-white p-6 shadow-sm transition hover:shadow-md flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-[#fff8e5] flex items-center justify-center text-accent-700">
                <Phone size={24} />
              </div>
              <h2 className="mt-5 text-lg font-black text-primary-700">Call us</h2>
              <p className="mt-1 text-xs text-gray-600">Direct lines for admissions & support.</p>
            </div>
            <div className="mt-5 space-y-1">
              <a href="tel:+919311623522" className="block font-bold text-sm text-primary hover:underline">
                +91 93116 23522
              </a>
              <a href="tel:+918796339455" className="block font-bold text-sm text-primary hover:underline">
                +91 87963 39455
              </a>
            </div>
          </div>

          {/* WhatsApp */}
          <div className="rounded-3xl border border-primary/10 bg-white p-6 shadow-sm transition hover:shadow-md flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-[#e7f6ee] flex items-center justify-center text-primary">
                <MessageCircle size={24} />
              </div>
              <h2 className="mt-5 text-lg font-black text-primary-700">WhatsApp</h2>
              <p className="mt-1 text-xs text-gray-600">Instant chat with our counselor.</p>
            </div>
            <div className="mt-5 space-y-1">
              <a
                href="https://wa.me/919311623522"
                target="_blank"
                rel="noreferrer"
                className="block font-bold text-sm text-primary hover:underline"
              >
                +91 93116 23522
              </a>
              <a
                href="https://wa.me/918796339455"
                target="_blank"
                rel="noreferrer"
                className="block font-bold text-sm text-primary hover:underline"
              >
                +91 87963 39455
              </a>
            </div>
          </div>

          {/* Email */}
          <a
            href="mailto:contact@prepzo.com"
            className="rounded-3xl border border-primary/10 bg-white p-6 shadow-sm transition hover:shadow-md flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-[#fff8e5] flex items-center justify-center text-accent-700">
                <Mail size={24} />
              </div>
              <h2 className="mt-5 text-lg font-black text-primary-700">Email us</h2>
              <p className="mt-1 text-xs text-gray-600">For general queries and documentation.</p>
            </div>
            <div className="mt-5">
              <span className="block font-bold text-sm text-primary">contact@prepzo.com</span>
            </div>
          </a>

          {/* Office Address */}
          <div className="rounded-3xl border border-primary/10 bg-white p-6 shadow-sm transition hover:shadow-md flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-[#e7f6ee] flex items-center justify-center text-primary">
                <MapPin size={24} />
              </div>
              <h2 className="mt-5 text-lg font-black text-primary-700">Our Center</h2>
              <p className="mt-1 text-xs text-gray-600">Visit our offline learning center.</p>
            </div>
            <div className="mt-5">
              <p className="font-bold text-xs leading-5 text-primary-700">
                Unacademy tower, Ipil road number 2, Kota, Rajasthan
              </p>
            </div>
          </div>
        </div>

        {/* Learning Portal CTA Banner */}
        <div className="mt-12 rounded-3xl bg-primary p-8 text-white sm:p-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <h2 className="text-2xl font-black">Already a Prepzo learner?</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">
              For lesson access, attendance, fees or live-class support, sign in so your request reaches your batch mentor directly.
            </p>
          </div>
          <Link
            href="/?login=true"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-white px-6 py-3.5 font-semibold text-primary-700 transition-colors hover:bg-primary-50"
          >
            Sign in to Prepzo
          </Link>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}

