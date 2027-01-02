import { Camera, Factory, GraduationCap, HeartPulse, Laptop, Microscope } from "lucide-react";

export const examples = [
  {
    slug: "it", industry: "IT & Technology", icon: Laptop, name: "Design laptop", tag: "IT-0042", status: "Assigned",
    location: "Design studio", field: "Memory", value: "32 GB", document: "Warranty card",
    summary: "Keep hardware specifications and warranty documents with each laptop as it changes hands.",
  },
  {
    slug: "laboratories", industry: "Labs & Research", icon: Microscope, name: "Optical microscope", tag: "LAB-018", status: "Available",
    location: "Imaging lab", field: "Magnification", value: "40–1000×", document: "Calibration certificate",
    summary: "Keep calibration certificates and service history with each instrument, even when it moves between labs.",
  },
  {
    slug: "media", industry: "Media & Creative", icon: Camera, name: "Mirrorless camera", tag: "CAM-012", status: "Maintenance",
    location: "Studio A", field: "Sensor size", value: "Full frame", document: "Camera manual",
    summary: "Check which cameras are available for the next shoot and who last took each one out.",
  },
  {
    slug: "healthcare", industry: "Healthcare", icon: HeartPulse, name: "Patient monitor", tag: "MED-032", status: "Available",
    location: "Ward 3", field: "Service interval", value: "6 months", document: "Service report",
    summary: "Find equipment by ward and keep service reports and recurring maintenance together.",
  },
  {
    slug: "manufacturing", industry: "Manufacturing", icon: Factory, name: "CNC mill", tag: "MFG-105", status: "Maintenance",
    location: "Workshop B", field: "Spindle speed", value: "8,000 rpm", document: "Maintenance manual",
    summary: "See which machines are being serviced and keep a record of work completed and costs.",
  },
  {
    slug: "education", industry: "Education", icon: GraduationCap, name: "Projector", tag: "EDU-021", status: "Available",
    location: "Lecture hall", field: "Brightness", value: "4,000 lm", document: "Purchase invoice",
    summary: "Organise shared classroom equipment by room and keep the purchase record close at hand.",
  },
] as const;

export type Example = typeof examples[number];
