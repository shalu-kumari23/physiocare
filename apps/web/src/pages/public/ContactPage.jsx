import { useState } from "react";
import { Clock, Mail, MapPin, Send } from "lucide-react";
import Alert from "../../components/common/Alert.jsx";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import Input from "../../components/common/Input.jsx";
import Textarea from "../../components/common/Textarea.jsx";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
          Contact PhysioCare
        </h1>
        <p className="max-w-2xl text-sm text-slate-600 sm:text-base">
          Have questions about booking home-visit physiotherapy or onboarding as
          a verified physiotherapist? Reach out below.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-5">
        <div className="space-y-4 md:col-span-2">
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Support Channels (Placeholder Info)
            </h2>
            <div className="space-y-3 text-sm text-slate-600">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-teal-600" />
                <div>
                  <p className="font-medium text-slate-900">Email</p>
                  <p>support@physiocare.example</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-teal-600" />
                <div>
                  <p className="font-medium text-slate-900">Office Location</p>
                  <p>Placeholder Operations Office (Development Preview)</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 text-teal-600" />
                <div>
                  <p className="font-medium text-slate-900">Support Hours</p>
                  <p>Monday – Saturday, 09:00 – 18:00 (Placeholder)</p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        <Card className="md:col-span-3">
          {submitted ? (
            <Alert type="success" title="Preview Inquiry Received">
              Thank you, {form.name || "visitor"}. This contact form is a
              frontend preview; no external email service is connected in Phase 4.
            </Alert>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Your Name"
                  required
                  placeholder="Enter your name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <Input
                  label="Email Address"
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <Input
                label="Subject"
                required
                placeholder="How can we help?"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
              <Textarea
                label="Message"
                rows={4}
                required
                placeholder="Share your question..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
              <Button type="submit">
                <Send className="h-4 w-4" />
                Send Message
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
