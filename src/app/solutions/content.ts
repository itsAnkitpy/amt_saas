import type { Example } from "../industries";

export const solutions = {
  laboratories: {
    title: "Lab equipment management",
    heading: ["Track every", "lab instrument."],
    description: "Scan a QR label to find an instrument’s location, check its service history and pull up the latest calibration certificate.",
    features: [
      ["Instrument register", "Group centrifuges, balances and microscopes by category. Record the room and person responsible for each one."],
      ["Calibration reminders", "Schedule recurring calibration work and see which instruments are coming due or overdue."],
      ["Certificates on file", "Attach calibration certificates, invoices and service reports to each instrument."],
    ],
    scenario: "When was this microscope last serviced?",
    story: "A researcher needs the microscope in the imaging lab. Scan its label to check the asset tag, review the last service visit and find the matching certificate.",
    service: "Annual inspection", note: "Optics cleaned and focus mechanism checked.", interval: "Every 12 months",
    questions: [
      ["Can we keep our existing instrument numbers?", "Yes. Import your lab register as a CSV and keep your existing asset tags. Staff can also look up an instrument by its serial number."],
      ["Can we track calibration dates?", "Set a recurring maintenance schedule for calibration. When the work is complete, record the visit and attach the certificate as a PDF."],
      ["Can we start with just one lab?", "Yes. Start with a single room or instrument category, invite its custodians and add more equipment as your team grows."],
    ],
  },
  education: {
    title: "School and campus asset management",
    heading: ["Track assets", "across campus."],
    description: "Find shared projectors, classroom laptops and lab equipment across campus. See which room each item belongs to and who has it today.",
    features: [
      ["Room records", "Use a consistent building and room name on each record so staff can find equipment between classes."],
      ["Staff handovers", "Assign a shared device to a team member when it leaves the store and record its return."],
      ["Purchase records", "Keep the original invoice and warranty details with each projector, even when it changes rooms."],
    ],
    scenario: "Is the projector ready for the next lecture?",
    story: "Two lecture halls share a projector. The coordinator can check its recorded location and assignment, look up recent repairs and find the purchase invoice.",
    service: "Projector inspection", note: "Air filter replaced and lamp hours recorded.", interval: "Every 6 months",
    questions: [
      ["Can we import our school inventory?", "Yes. Export your spreadsheet as a CSV using the AssetLane template. Check the validation results before importing."],
      ["How do we organise multiple buildings?", "Use the location field for the building and room, then add custom fields such as department or funding year to each category."],
      ["Can staff check equipment out and back in?", "A manager can scan a QR label, assign the item to a workspace member and unassign it when it comes back. The assignment history stays with the item."],
    ],
  },
  healthcare: {
    title: "Healthcare equipment tracking",
    heading: ["Manage shared", "medical devices."],
    description: "Keep ward locations, equipment assignments and service records together. Give facilities teams a clear view of what needs attention.",
    features: [
      ["Ward inventory", "Record the ward, room and equipment tag for each monitor, wheelchair or infusion stand."],
      ["Service schedules", "Set recurring maintenance dates and review overdue work across the equipment register."],
      ["Service reports", "Keep vendor reports and warranty documents with the correct device, even after a transfer."],
    ],
    scenario: "Which monitor did the engineer service?",
    story: "Two monitors of the same model are in Ward 3. Scan the label on one to match the device to its own service notes and vendor report.",
    service: "Scheduled service", note: "Vendor visit recorded and service report attached.", interval: "Every 6 months",
    questions: [
      ["Does AssetLane track devices in real time?", "It shows the last location your team recorded. Staff can update the record when equipment moves between wards."],
      ["Do we need patient information?", "No. Use AssetLane for equipment records only. Keep patient information and clinical notes out of asset records and attachments."],
      ["Can we keep a history of vendor visits?", "Yes. Record completed maintenance with notes and costs, and attach the vendor’s PDF service report to the asset."],
    ],
  },
  it: {
    title: "IT asset management",
    heading: ["Know who has", "each device."],
    description: "Track laptops, phones and monitors from the first handover to the last return. Keep specifications, assignments and warranties in one workspace.",
    features: [
      ["Device inventory", "Import your device list and add fields for memory, processor or storage to the laptop category."],
      ["Employee handovers", "Scan a device to assign it to a teammate. Record the return before issuing it to someone new."],
      ["Warranty alerts", "See which devices are close to warranty expiry and find the supporting paperwork in the same record."],
    ],
    scenario: "Who has the design laptop?",
    story: "An employee is moving to another team. Check the assigned device and its specifications, then review any past repairs and the warranty card before the handover.",
    service: "Hardware check", note: "Battery replaced and charger inspected.", interval: "Every 12 months",
    questions: [
      ["Can we reuse our existing asset tags?", "Yes. Keep your tags when importing a CSV and use them to look up devices. You can also print QR labels from the asset records."],
      ["Can we track different specifications for different devices?", "Yes. Give laptops fields for processor and memory, and monitors fields for screen size and resolution."],
      ["What happens when someone returns a laptop?", "A manager can unassign the laptop from the scan screen. Previous assignments remain in its history when another teammate receives it."],
    ],
  },
  manufacturing: {
    title: "Manufacturing equipment maintenance",
    heading: ["Plan machine", "maintenance."],
    description: "Track machines and tools across the shop floor. Give maintenance teams one place to check service dates, record costs and find equipment manuals.",
    features: [
      ["Machine register", "Identify each machine by tag, workshop and specifications. Group tools and production equipment separately."],
      ["Recurring jobs", "Set a service interval for each machine. Follow work from the due list through completion."],
      ["Repair records", "Record service costs and technician notes with each job. Attach reports and manuals to the machine."],
    ],
    scenario: "What work has this mill had?",
    story: "A technician is taking over a service job in Workshop B. The machine’s label leads to its specifications, previous work and maintenance manual.",
    service: "Preventive maintenance", note: "Service visit completed and replacement parts logged.", interval: "Every 3 months",
    questions: [
      ["Can different machines have different schedules?", "Yes. Choose an interval and first due date for each machine. The dashboard highlights upcoming and overdue work."],
      ["Can we see what a repair cost?", "Record the cost when completing a job. The machine’s maintenance history shows that amount alongside the service notes."],
      ["Can technicians find manuals on the shop floor?", "Yes. Signed-in staff can scan the machine’s QR label in AssetLane on a phone and open the PDF attached to its record."],
    ],
  },
  media: {
    title: "Camera and production gear tracking",
    heading: ["Track gear", "across shoots."],
    description: "See who has each camera, lens and microphone. Check what’s in the studio and what’s out for repair before packing the next kit.",
    features: [
      ["Gear lists", "Give lenses, lights and cameras their own fields. Keep serial numbers and storage locations with each item."],
      ["Crew handovers", "Assign each piece of gear to a crew member as it leaves the studio and record its return."],
      ["Repair history", "Check recent service notes and costs before sending a camera out on another shoot."],
    ],
    scenario: "Can this camera go on the next shoot?",
    story: "A producer is putting together a kit. The camera record shows that it’s in maintenance, where it belongs and what happened at the last service.",
    service: "Camera service", note: "Sensor cleaned and shutter count recorded.", interval: "Every 6 months",
    questions: [
      ["Can we track lenses separately from camera bodies?", "Yes. Give each item its own tag and record. Add fields for lens mount and focal length in one category and sensor size in another."],
      ["Can we see which crew member has a camera?", "Assign gear to a workspace member when it leaves the studio. The record shows its current assignee and previous handovers."],
      ["Do we need dedicated scanners?", "No. Sign in on a phone and open the AssetLane scanner. You can also type the tag or serial number."],
    ],
  },
} as const satisfies Record<Example["slug"], {
  title: string;
  heading: [string, string];
  description: string;
  features: [string, string][];
  scenario: string;
  story: string;
  service: string;
  note: string;
  interval: string;
  questions: [string, string][];
}>;
