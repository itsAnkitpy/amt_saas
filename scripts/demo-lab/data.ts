import { addCalendarDays, addCalendarMonths, getTodayStart } from "@/lib/dates";

export const staff = [
    ["Meera", "Sethi", "Quality assurance", "ADMIN"],
    ["Rohan", "Batra", "Instrumentation", "MANAGER"],
    ["Naina", "Gill", "Analytical sciences", "USER"],
    ["Arjun", "Kapoor", "Microscopy", "USER"],
    ["Tara", "Joshi", "Laboratory operations", "USER"],
] as const;

const groups = ["Analytical instruments", "Microscopy", "Lab equipment", "Cold storage", "IT and power"];
// Name, model, group, room, INR, age in months, custodian (staff index), next job in days.
const inventory = [
    ["Refrigerated centrifuge", "Orbit CR-18", 2, "Separation Lab 104", 345000, 38, 1, -3],
    ["HPLC system", "Aster LC-420", 0, "Analytical Lab 201", 1860000, 44, 2, -6],
    ["Laboratory autoclave", "Triton AV-75", 2, "Utilities 103", 248000, 32, null, -1],
    ["Biochemistry analyser", "Helio BX-400", 0, "Analytical Lab 201", 1590000, 26, 2, 5],
    ["Analytical balance", "Meridian AB-220", 0, "Weighing Room 202", 98500, 18, 0, 1],
    ["UV-visible spectrophotometer", "Aster UV-260", 0, "Optics Lab 204", 485000, 23, null, 2],
    ["Digital pH meter", "Delta PH-710", 0, "Weighing Room 202", 32600, 14, 4, 3],
    ["Temperature data logger", "Polar DL-80", 3, "Cold Room 105", 18400, 9, 0, 6],
    ["Fluorescence microscope", "Vista FL-600", 1, "Imaging Suite 205", 975000, 29, 3, 43],
    ["Ultra-low temperature freezer", "Polar ULT-480", 3, "Cold Room 105", 885000, 36, null, 88],
    ["PCR thermal cycler", "Summit TC-96", 2, "Research Lab 101", 425000, 21, 4, 65],
    ["Compound microscope", "Vista CX-40", 1, "Imaging Suite 205", 112000, 16, 3, 32],
    ["Deep freezer", "Polar DF-320", 3, "Cold Room 105", 178000, 30, null, 102],
    ["Laboratory refrigerator", "Polar LR-400", 3, "Cold Room 105", 126000, 12, 4, 44],
    ["Inverted microscope", "Vista IX-80", 1, "Imaging Suite 205", 572000, 7, 3, 116],
    ["Benchtop centrifuge", "Orbit C-12", 2, "Separation Lab 104", 82500, 22, null, 56],
    ["Water purification unit", "Cascade Pure-15", 2, "Utilities 103", 315000, 46, 1, 176],
    ["Microplate reader", "Helio MR-96", 0, "Analytical Lab 201", 632000, 8, null, 95],
    ["Precision balance", "Meridian PB-600", 0, "Weighing Room 202", 48200, 27, null, 51],
    ["Stereo microscope", "Vista SZ-10", 1, "Imaging Suite 205", 98500, 13, null, 79],
    ["Online UPS 10 kVA", "GridSafe X10", 4, "Electrical Room", 192000, 52, null, 9],
    ["Image analysis workstation", "Vector Pro W5", 4, "Imaging Suite 205", 162000, 11, 3, null],
    ["Quality review laptop", "Vector Air 14", 4, "Quality Office", 78000, 12, 0, null],
    ["Barcode label printer", "Pinnacle T42", 4, "Stores", 24400, 6, 4, null],
    ["Data acquisition workstation", "Vector Pro W3", 4, "Analytical Lab 201", 127000, 19, 2, null],
] as const;

const history = new Map([
    [1, { cost: 7200, note: "Speed and temperature checks recorded. Display readings within the service tolerance." }],
    [2, { cost: 18500, note: "Replaced the worn seal kit and checked for leaks. No further repairs recorded." }],
    [9, { cost: 8900, note: "Optics cleaned and stage travel checked. Returned to the imaging team." }],
    [17, { cost: 12600, note: "Filter cartridge replaced and service counter reset. Visit closed by facilities." }],
]);

export function inventoryAt(now: Date) {
    const today = getTodayStart(now);
    return inventory.map(([name, model, group, room, price, age, owner, days], index) => {
        const number = index + 1;
        const tag = "PRL-" + String(number).padStart(3, "0");
        const purchaseDate = addCalendarMonths(today, -age);
        const warrantyEnd = number === 6 ? addCalendarDays(today, 12) : number === 23 ? addCalendarDays(today, 21)
            : addCalendarMonths(purchaseDate, 24);
        const calibration = number === 1 || (number >= 4 && number <= 8) || number === 19;
        return {
            name, model, category: groups[group], location: "Chandigarh / " + room, price, owner,
            tag, serial: model.split(" ")[1] + "-" + purchaseDate.getUTCFullYear() + "-" + (7130 + number),
            purchaseDate, warrantyEnd, calibration, interval: calibration && number !== 1 ? 12 : 6,
            due: days === null ? null : addCalendarDays(today, days), previous: history.get(number),
            condition: number === 21 ? "POOR" : age >= 36 ? "FAIR" : age <= 12 ? "EXCELLENT" : "GOOD",
            inService: number === 21, invoice: [1, 4, 23].includes(number),
        } as const;
    });
}
