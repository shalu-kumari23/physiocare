import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Home,
  Quote,
  Search,
  ShieldCheck,
  Stethoscope
} from "lucide-react";
import ServiceCard from "../../components/cards/ServiceCard.jsx";
import TherapistCard from "../../components/cards/TherapistCard.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import Spinner from "../../components/common/Spinner.jsx";
import { listPublicServices } from "../../services/service.service.js";
import { listPublicTherapists } from "../../services/therapist.service.js";

const HOW_IT_WORKS = [
  {
    step: "01",
    icon: Search,
    title: "Discover Verified Specialists",
    description:
      "Browse active physiotherapy services and compare qualifications, specialties, and transparent session pricing."
  },
  {
    step: "02",
    icon: CalendarCheck2,
    title: "Pick a Real-Time Slot",
    description:
      "Select a date and timezone to view live, conflict-free appointment slots calculated directly from therapist availability."
  },
  {
    step: "03",
    icon: Home,
    title: "Receive Care at Home",
    description:
      "Track your appointment from request through confirmation, therapist arrival, and session completion."
  }
];

const PLATFORM_BENEFITS = [
  {
    icon: ShieldCheck,
    title: "Admin-Verified Credentials",
    description:
      "Every physiotherapist undergoes administrative credential verification before publishing services or accepting bookings."
  },
  {
    icon: Clock,
    title: "Conflict-Free Scheduling",
    description:
      "Availability rules, buffer times, blocked dates, and atomic booking locks prevent double bookings."
  },
  {
    icon: Stethoscope,
    title: "Transparent Service Pricing",
    description:
      "Review session duration, specialty focus, and fees upfront before requesting a home visit."
  },
  {
    icon: CheckCircle2,
    title: "Dedicated Role Dashboards",
    description:
      "Tailored portals for patients, physiotherapists, and administrators keep every workflow clear."
  }
];

const SAMPLE_TESTIMONIALS = [
  {
    name: "Sample Patient A",
    context: "Post-Surgical Knee Recovery (Demo Example)",
    quote:
      "Being able to see verified qualifications and real open time slots made scheduling home physiotherapy straightforward."
  },
  {
    name: "Sample Patient B",
    context: "Lumbar Mobility Care (Demo Example)",
    quote:
      "Clear session pricing and status updates from request to completion gave our family peace of mind."
  },
  {
    name: "Sample Therapist C",
    context: "Orthopedic Physiotherapist (Demo Example)",
    quote:
      "Managing weekly windows, buffer times, and blocked dates in one place keeps my home-visit calendar organized."
  }
];

export default function HomePage() {
  const [services, setServices] = useState([]);
  const [therapists, setTherapists] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadFeatured() {
      try {
        const [svcData, therapistData] = await Promise.all([
          listPublicServices({ limit: 3 }),
          listPublicTherapists({ limit: 3 })
        ]);
        if (!active) return;
        setServices(svcData.services || []);
        setTherapists(therapistData.therapists || []);
      } catch {
        // Keep public home page resilient even when API is offline.
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="min-w-0 space-y-6">
            <span className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800">
              <ShieldCheck className="h-4 w-4" />
              On-Demand Home-Visit Physiotherapy Marketplace
            </span>

            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Verified physiotherapy care, delivered to your{" "}
              <span className="text-teal-600">home.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              PhysioCare connects patients with admin-verified physiotherapists.
              Explore specialized services, check real-time availability, and
              book structured home-visit appointments with confidence.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/services">
                <Button size="lg">
                  Explore Services
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/therapists">
                <Button variant="outline" size="lg">
                  Find Verified Therapists
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="ghost" size="lg">
                  Join as a Therapist
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="border-teal-100 bg-teal-50/40">
              <ShieldCheck className="h-8 w-8 text-teal-600" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Credential Verified
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Only admin-approved physiotherapists can publish services and
                accept home visits.
              </p>
            </Card>
            <Card className="border-sky-100 bg-sky-50/40">
              <CalendarCheck2 className="h-8 w-8 text-sky-600" />
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Timezone-Aware Slots
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Live slot computation accounts for service duration, buffer
                time, and blocked dates.
              </p>
            </Card>
            <Card className="sm:col-span-2">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                  <Home className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    End-to-End Visit Tracking
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Follow each appointment cleanly from{" "}
                    <span className="font-medium text-slate-800">requested</span>{" "}
                    and{" "}
                    <span className="font-medium text-slate-800">confirmed</span>{" "}
                    through{" "}
                    <span className="font-medium text-slate-800">en route</span>,{" "}
                    <span className="font-medium text-slate-800">in progress</span>,
                    and{" "}
                    <span className="font-medium text-slate-800">completed</span>.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Featured Services */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Featured Physiotherapy Services
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Active services published by verified PhysioCare practitioners.
            </p>
          </div>
          <Link to="/services" className="text-sm font-semibold text-teal-600 hover:text-teal-700">
            View all services →
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <Spinner label="Loading featured services..." />
          ) : services.length === 0 ? (
            <Card className="text-center text-sm text-slate-500">
              No active services are published yet. Verified therapists can publish
              services from their dashboard.
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <ServiceCard key={service._id} service={service} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              How PhysioCare Works
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              From finding a verified specialist to tracking your home-visit
              session.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="space-y-3 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-2xl font-bold text-slate-200">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Therapists */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Featured Verified Therapists
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Admin-verified physiotherapists with active home-visit services.
            </p>
          </div>
          <Link to="/therapists" className="text-sm font-semibold text-teal-600 hover:text-teal-700">
            Browse all therapists →
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <Spinner label="Loading verified therapists..." />
          ) : therapists.length === 0 ? (
            <Card className="text-center text-sm text-slate-500">
              Verified therapists with published services will appear here once
              onboarded.
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {therapists.map((therapist) => (
                <TherapistCard key={therapist._id} therapist={therapist} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Built for Trust, Safety & Clarity
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Designed around healthcare privacy, role-based access control, and
              reliable appointment scheduling.
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_BENEFITS.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div key={benefit.title} className="space-y-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {benefit.title}
                  </h3>
                  <p className="text-sm text-slate-600">{benefit.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sample / Demo Testimonials */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Platform Experience Highlights
            </h2>
            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-amber-700">
              Sample / Demo Testimonials — Illustrative UI placeholders only
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {SAMPLE_TESTIMONIALS.map((item) => (
            <Card key={item.name} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <Quote className="h-6 w-6 text-teal-600" />
                <p className="text-sm leading-relaxed text-slate-600">
                  “{item.quote}”
                </p>
              </div>
              <div className="border-t border-slate-100 pt-3">
                <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                <p className="text-xs text-slate-500">{item.context}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
