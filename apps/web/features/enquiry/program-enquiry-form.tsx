"use client";

import { ArrowLeft, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { sportOptions } from "@/lib/constants";
import { validateMobile } from "@/lib/utils";
import { submitProgramEnquiry } from "@/lib/api/enquiry";

const skillLevels = ["Beginner", "Intermediate", "Advanced", "Competitive"] as const;

interface EnquiryValues {
  fullName: string;
  mobile: string;
  email: string;
  sport: string;
  skillLevel: string;
  preferredLocation: string;
  message: string;
}

const emptyValues: EnquiryValues = {
  fullName: "",
  mobile: "",
  email: "",
  sport: "",
  skillLevel: "",
  preferredLocation: "",
  message: "",
};

type Status = "idle" | "submitting" | "submitted";

export function ProgramEnquiryForm() {
  const [values, setValues] = useState<EnquiryValues>(emptyValues);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  function updateField<K extends keyof EnquiryValues>(key: K, value: EnquiryValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!values.sport) {
      setError("Select the sport you're interested in");
      return;
    }
    if (!values.skillLevel) {
      setError("Select your current skill level");
      return;
    }
    const mobileError = validateMobile(values.mobile);
    if (mobileError) {
      setError(mobileError);
      return;
    }

    setError(null);
    setStatus("submitting");

    submitProgramEnquiry({
      fullName: values.fullName.trim(),
      mobile: values.mobile.trim(),
      email: values.email.trim(),
      sport: values.sport,
      skillLevel: values.skillLevel,
      preferredLocation: values.preferredLocation.trim(),
      message: values.message.trim() || null,
    })
      .then(() => setStatus("submitted"))
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Something went wrong — please try again");
        setStatus("idle");
      });
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-20 pt-28 md:pt-40">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back
      </Link>

      <h1 className="font-heading text-4xl font-bold tracking-wide text-foreground sm:text-5xl">
        Program Enquiry
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground sm:text-base">
        Tell us what you&apos;re looking for and our team will match you with the perfect program.
      </p>

      <Card className="mt-10 rounded-3xl p-8 text-left md:p-10">
        <CardContent className="px-0">
          {status === "submitted" ? (
            <div className="flex flex-col items-center gap-2 py-2 text-center">
              <CheckCircle2 className="size-10 text-green-500" />
              <p className="text-2xl font-semibold text-foreground">Enquiry Submitted!</p>
              <p className="max-w-sm text-base text-muted-foreground">
                Thank you! Our team will contact you within 24 hours with personalized program
                recommendations.
              </p>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="enquiry-name">Full Name</Label>
                  <Input
                    id="enquiry-name"
                    placeholder="Your name"
                    value={values.fullName}
                    onChange={(event) => updateField("fullName", event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="enquiry-mobile">Mobile Number</Label>
                  <Input
                    id="enquiry-mobile"
                    type="tel"
                    placeholder="+91 XXXXX XXXXX"
                    value={values.mobile}
                    onChange={(event) => updateField("mobile", event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="enquiry-email">Email Address</Label>
                <Input
                  id="enquiry-email"
                  type="email"
                  placeholder="you@example.com"
                  value={values.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Sport Interested In</Label>
                  <Select
                    value={values.sport}
                    onValueChange={(value) => updateField("sport", value ?? "")}
                  >
                    <SelectTrigger className="h-11 w-full justify-between">
                      <SelectValue placeholder="Select a sport" />
                    </SelectTrigger>
                    <SelectContent>
                      {sportOptions.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Current Skill Level</Label>
                  <Select
                    value={values.skillLevel}
                    onValueChange={(value) => updateField("skillLevel", value ?? "")}
                  >
                    <SelectTrigger className="h-11 w-full justify-between">
                      <SelectValue placeholder="Select level" />
                    </SelectTrigger>
                    <SelectContent>
                      {skillLevels.map((level) => (
                        <SelectItem key={level} value={level}>
                          {level}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="enquiry-location">Preferred Location</Label>
                <Input
                  id="enquiry-location"
                  placeholder="City, area or neighborhood"
                  value={values.preferredLocation}
                  onChange={(event) => updateField("preferredLocation", event.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="enquiry-message">Additional Message (optional)</Label>
                <Textarea
                  id="enquiry-message"
                  placeholder="Tell us more about your goals, schedule preferences, or any questions…"
                  className="min-h-24"
                  value={values.message}
                  onChange={(event) => updateField("message", event.target.value)}
                />
              </div>

              {error && <p className="text-xs font-medium text-destructive">{error}</p>}

              <Button
                type="submit"
                size="lg"
                className="h-11 w-full text-base"
                disabled={status === "submitting"}
              >
                {status === "submitting" ? "Submitting…" : "Submit Enquiry"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
