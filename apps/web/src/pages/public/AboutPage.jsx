import { Link } from "react-router-dom";
import { HeartHandshake, Lock, ShieldCheck, Stethoscope } from "lucide-react";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-4">
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
          About PhysioCare
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-slate-600">
          PhysioCare is a home-visit physiotherapy service marketplace built to
          make musculoskeletal, post-surgical, and rehabilitative care easier to
          discover and schedule safely from home.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-3">
          <ShieldCheck className="h-7 w-7 text-teal-600" />
          <h2 className="text-lg font-semibold text-slate-900">
            Admin-Verified Practitioners
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Physiotherapists register with their professional qualifications and
            registration details, which undergo admin review before they can
            publish services or receive home-visit appointments.
          </p>
        </Card>

        <Card className="space-y-3">
          <Lock className="h-7 w-7 text-sky-600" />
          <h2 className="text-lg font-semibold text-slate-900">
            Role-Based Privacy Protection
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Patient profiles and care histories are protected by strict
            ownership rules and role-based access control so sensitive details
            are never exposed publicly.
          </p>
        </Card>

        <Card className="space-y-3">
          <Stethoscope className="h-7 w-7 text-teal-600" />
          <h2 className="text-lg font-semibold text-slate-900">
            Clear Service & Pricing Transparency
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Patients see service duration, specialty category, and session fees
            upfront, with pricing snapshots preserved at booking time.
          </p>
        </Card>

        <Card className="space-y-3">
          <HeartHandshake className="h-7 w-7 text-sky-600" />
          <h2 className="text-lg font-semibold text-slate-900">
            Reliable Scheduling Engine
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Timezone-aware availability windows, buffer intervals, blocked
            periods, and atomic booking conflict checks keep appointments
            dependable for both patients and physiotherapists.
          </p>
        </Card>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4 bg-teal-50/50 border-teal-200">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            Ready to explore PhysioCare?
          </h3>
          <p className="text-sm text-slate-600">
            Create a patient or physiotherapist account to get started.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/services">
            <Button variant="outline">Browse Services</Button>
          </Link>
          <Link to="/register">
            <Button>Get Started</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
