/* Jobline sample data. Everything here is synthetic and generated deterministically
   from a fixed seed, so every load (and every screenshot) shows the same numbers. */
(function () {
  "use strict";
  function prng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const R = prng(4821);
  const pick = (arr, r = R) => arr[Math.floor(r() * arr.length)];
  const int = (lo, hi, r = R) => lo + Math.floor(r() * (hi - lo + 1));

  // The app runs on a fixed clock so the schedule's "now" line and relative dates stay stable.
  const NOW = new Date(2026, 11, 2, 10, 40); // Wed Dec 2 2026, 10:40

  const people = [
    { id: "dh", name: "Dana Halvorsen", role: "Operations manager", tone: 1 },
    { id: "mo", name: "Marcus Okafor", role: "Project manager", tone: 2 },
    { id: "ls", name: "Lena Sorensen", role: "Project manager", tone: 3 },
    { id: "rv", name: "Ray Vang", role: "Lead installer", tone: 1 },
    { id: "tk", name: "Tom Kowalski", role: "HVAC technician", tone: 4 },
    { id: "jn", name: "Jenna Nguyen", role: "HVAC technician", tone: 2 },
    { id: "ab", name: "Abdi Hassan", role: "Service technician", tone: 5 },
    { id: "ce", name: "Carlos Estrada", role: "Service technician", tone: 3 },
    { id: "kb", name: "Kari Berg", role: "Master plumber", tone: 4 },
    { id: "dm", name: "Devon Miller", role: "Plumber", tone: 1 },
    { id: "sp", name: "Sam Pederson", role: "Pipefitter", tone: 5 },
    { id: "eh", name: "Erik Holm", role: "Boiler technician", tone: 2 },
    { id: "nj", name: "Nadia Johansson", role: "Controls technician", tone: 3 },
    { id: "pl", name: "Pete Lindgren", role: "Apprentice", tone: 4 },
    { id: "gw", name: "Grace Whitfield", role: "Dispatcher", tone: 5 },
    { id: "bt", name: "Brooke Tran", role: "Accounts receivable", tone: 1 },
  ];
  people.forEach((p) => { p.initials = p.name.split(" ").map((w) => w[0]).join(""); });
  const P = Object.fromEntries(people.map((p) => [p.id, p]));

  const crews = [
    { id: "rt1", name: "Rooftop 1", short: "Rooftop 1", lead: "rv", members: ["rv", "tk", "pl"], tone: 1, focus: "HVAC install" },
    { id: "svn", name: "Service North", short: "Svc North", lead: "ab", members: ["ab", "jn"], tone: 2, focus: "HVAC service" },
    { id: "svs", name: "Service South", short: "Svc South", lead: "ce", members: ["ce", "tk"], tone: 3, focus: "HVAC service" },
    { id: "plb", name: "Plumbing 1", short: "Plumbing 1", lead: "kb", members: ["kb", "dm", "sp"], tone: 4, focus: "Plumbing" },
    { id: "hyd", name: "Boiler & Hydronics", short: "Hydronics", lead: "eh", members: ["eh", "sp", "nj"], tone: 5, focus: "Boilers, controls" },
  ];
  const C = Object.fromEntries(crews.map((c) => [c.id, c]));

  const STATUSES = [
    { id: "lead", label: "Lead", cls: "" },
    { id: "scheduled", label: "Scheduled", cls: "info" },
    { id: "progress", label: "In progress", cls: "ok" },
    { id: "parts", label: "Waiting on parts", cls: "warn" },
    { id: "invoiced", label: "Invoiced", cls: "alt" },
    { id: "closed", label: "Closed", cls: "dim" },
  ];
  const TRADES = ["HVAC", "Plumbing", "Boiler", "Controls", "Refrigeration"];

  const customers = [
    { name: "Lakeview Clinic", city: "Edina", street: "4410 France Ave S", contact: "Marisol Vega" },
    { name: "Northgate High School", city: "Roseville", street: "1200 County Rd C W", contact: "Brian Fisk" },
    { name: "Riverside Lofts HOA", city: "Minneapolis", street: "222 2nd St SE", contact: "Alicia Moreno" },
    { name: "Harbor Office Partners", city: "St. Paul", street: "380 Jackson St", contact: "Greg Lund" },
    { name: "Cedar Ridge Senior Living", city: "Maplewood", street: "1785 Beam Ave", contact: "Patricia Olson" },
    { name: "Oakdale Public Library", city: "Oakdale", street: "1010 Heron Ave N", contact: "Ken Yamada" },
    { name: "Midway Brewing Co.", city: "St. Paul", street: "1567 University Ave W", contact: "Josh Bauer" },
    { name: "Lindqvist Dental Group", city: "Bloomington", street: "8120 Penn Ave S", contact: "Dr. Ingrid Lindqvist" },
    { name: "Prairie Foods DC", city: "Shakopee", street: "2700 Valley Industrial Blvd", contact: "Rob Schultz" },
    { name: "Union Depot Lofts", city: "St. Paul", street: "214 4th St E", contact: "Hannah Price" },
    { name: "St. Croix Credit Union", city: "Woodbury", street: "7650 Hudson Rd", contact: "Mike Arndt" },
    { name: "Hennepin Ave Retail Center", city: "Minneapolis", street: "1300 Hennepin Ave", contact: "Tara Quinn" },
  ];
  const CU = Object.fromEntries(customers.map((c) => [c.name, c]));

  // [customer, scope, trade, status, crew, value]
  const SEED = [
    ["Lakeview Clinic", "RTU replacement", "HVAC", "progress", "rt1", 186400],
    ["Northgate High School", "boiler retrofit", "Boiler", "progress", "hyd", 412750],
    ["Riverside Lofts HOA", "domestic water heater swap", "Plumbing", "scheduled", "plb", 38900],
    ["Harbor Office Partners", "VAV controls upgrade", "Controls", "progress", "hyd", 94200],
    ["Cedar Ridge Senior Living", "make-up air unit install", "HVAC", "scheduled", "rt1", 71300],
    ["Oakdale Public Library", "chiller preventive maintenance", "HVAC", "invoiced", "svn", 6850],
    ["Midway Brewing Co.", "glycol chiller repair", "Refrigeration", "progress", "svs", 18600],
    ["Lindqvist Dental Group", "medical gas line extension", "Plumbing", "lead", "plb", 24300],
    ["Prairie Foods DC", "walk-in freezer compressor", "Refrigeration", "invoiced", "svs", 21450],
    ["Union Depot Lofts", "backflow preventer testing", "Plumbing", "closed", "plb", 3200],
    ["St. Croix Credit Union", "split system replacement", "HVAC", "lead", "svn", 32800],
    ["Hennepin Ave Retail Center", "grease interceptor replacement", "Plumbing", "scheduled", "plb", 46500],
  ];
  const SCOPES = {
    HVAC: ["RTU replacement", "economizer repair", "ductwork rebalancing", "furnace replacement", "split system install", "heat pump conversion", "exhaust fan replacement", "seasonal startup"],
    Plumbing: ["water heater replacement", "sewer line jetting", "fixture upgrade", "booster pump repair", "PRV replacement", "storm drain repair", "restroom remodel rough-in"],
    Boiler: ["boiler tune-up", "burner replacement", "condensate pump repair", "hydronic loop flush", "expansion tank swap"],
    Controls: ["BAS front-end upgrade", "thermostat retrofit", "sensor calibration", "trend logging setup"],
    Refrigeration: ["walk-in cooler repair", "ice machine install", "condenser coil cleaning", "refrigerant leak repair"],
  };
  const tradeCrew = { HVAC: ["rt1", "svn", "svs"], Plumbing: ["plb"], Boiler: ["hyd"], Controls: ["hyd"], Refrigeration: ["svs", "svn"] };
  const statusBag = ["lead", "lead", "scheduled", "scheduled", "scheduled", "progress", "progress", "progress", "invoiced", "invoiced", "closed", "closed", "closed"];

  const day = (offset) => { const d = new Date(NOW); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + offset); return d; };
  const jobs = [];
  for (let i = 0; i < 48; i++) {
    let cust, scope, trade, status, crew, value;
    if (i < SEED.length) [cust, scope, trade, status, crew, value] = SEED[i];
    else {
      trade = pick(["HVAC", "HVAC", "HVAC", "Plumbing", "Plumbing", "Boiler", "Controls", "Refrigeration"]);
      cust = pick(customers).name; scope = pick(SCOPES[trade]); status = pick(statusBag); crew = pick(tradeCrew[trade]);
      value = Math.round((trade === "Controls" ? int(8, 60) : int(2, 140)) * 1000 + int(0, 9) * 100 - 50) + 50;
    }
    const startOff = { lead: int(10, 40), scheduled: int(1, 18), progress: -int(2, 30), parts: -int(3, 20), invoiced: -int(15, 45), closed: -int(30, 80) }[status];
    const dur = int(2, 26);
    const progress = { lead: 0, scheduled: 0, progress: int(18, 88), parts: int(30, 70), invoiced: 100, closed: 100 }[status];
    const pm = i % 3 === 0 ? "ls" : "mo";
    const c = C[crew];
    const site = CU[cust];
    const name = cust.replace(" Partners", "").replace(" HOA", "") + " " + scope;
    jobs.push({
      id: "J-" + (1042 + i * 3 + (i % 2)), name, customer: cust, site: site.street + ", " + site.city + ", MN",
      contact: site.contact, trade, status, crew, techs: c.members.slice(0, 2 + (i % 2)), pm,
      start: day(startOff), due: day(startOff + dur), value, progress,
      priority: i % 7 === 0 ? "High" : i % 3 === 0 ? "Low" : "Normal",
      po: "PO-" + (55210 + i * 17),
    });
  }
  // A couple of jobs are overdue so the "Overdue" state shows up in the table.
  jobs[3].due = day(-2); jobs[6].due = day(-1);
  jobs[0].start = day(-9); jobs[0].due = day(6); jobs[0].progress = 64;

  // 12 weeks of billing, ending this week.
  const weeks = [];
  const RB = prng(77);
  for (let w = 11; w >= 0; w--) {
    const d = day(-2 - w * 7);
    const billed = Math.round(68000 + RB() * 42000 + (11 - w) * 1900);
    const collected = Math.round(billed * (0.72 + RB() * 0.22));
    weeks.push({ label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), billed, collected });
  }
  const crewHours = [
    { crew: "rt1", hours: 151 }, { crew: "svn", hours: 118 }, { crew: "svs", hours: 132 },
    { crew: "plb", hours: 164 }, { crew: "hyd", hours: 139 },
  ];

  const activity = [
    { who: "kb", what: "closed work order", obj: "WO-8817 · Union Depot backflow test", ago: "12 min ago", icon: "circle-check" },
    { who: "bt", what: "sent invoice", obj: "INV-2291 to Oakdale Public Library · $6,850", ago: "38 min ago", icon: "receipt" },
    { who: "rv", what: "uploaded 6 photos to", obj: "Lakeview Clinic RTU replacement", ago: "1 hr ago", icon: "image" },
    { who: "mo", what: "approved change order", obj: "CO-14 · Northgate HS added zone valves · +$8,420", ago: "2 hr ago", icon: "file-pen" },
    { who: "gw", what: "rescheduled", obj: "Cedar Ridge MAU install to Dec 7", ago: "3 hr ago", icon: "calendar-clock" },
    { who: "nj", what: "passed inspection on", obj: "Harbor Office VAV controls · City of St. Paul", ago: "Yesterday", icon: "shield-check" },
  ];

  // Today's dispatch board for the dashboard.
  const today = [
    { job: jobs[0].id, time: "7:00 – 3:30", crew: "rt1", task: "Set new RTU-2 by crane, reconnect gas + power", progress: 64 },
    { job: jobs[1].id, time: "7:30 – 4:00", crew: "hyd", task: "Pipe boiler B-2 primary loop", progress: 41 },
    { job: jobs[3].id, time: "8:00 – 12:00", crew: "hyd", task: "Commission VAV boxes, floors 3–4", progress: 78 },
    { job: jobs[6].id, time: "9:00 – 1:00", crew: "svs", task: "Replace glycol pump seal, pressure test", progress: 25 },
    { job: jobs[4].id, time: "10:00 – 2:00", crew: "rt1", task: "Pre-install site walk with GC, verify curb size", progress: 10 },
    { job: jobs[2].id, time: "1:00 – 5:00", crew: "plb", task: "Drain and remove 100-gal heaters", progress: 0 },
  ];

  // Week schedule: dayIndex 0 = Monday.
  const RS = prng(913);
  const evTitles = ["RTU-2 crane lift", "Boiler B-2 piping", "VAV commissioning", "Glycol pump seal", "Heater demo", "PM visit", "Backflow tests", "Service call", "Startup + balance", "Leak search", "Gas piping", "Inspection walk", "Controls checkout", "Drain jetting", "Coil cleaning"];
  // Two non-overlapping tracks per day, so at most two visits share a time slot.
  function weekEvents(offset) {
    const r = prng(913 + offset * 31);
    const evs = [];
    for (let d = 0; d < 5; d++) {
      let k = 0;
      for (let t = 0; t < 2; t++) {
        let h = 7 + t * 0.5 + Math.floor(r() * 3) * 0.5;
        while (h < 15.5) {
          const len = [1.5, 2, 2.5, 3, 3.5][Math.floor(r() * 5)];
          const c = crews[(d * 2 + t + k * 2 + offset) % crews.length];
          const j = jobs[(d * 5 + k * 3 + t + offset * 7) % 24];
          evs.push({ day: d, start: h, end: Math.min(h + len, 18), crew: c.id, title: pick(evTitles, r), job: j.id, where: CU[j.customer].city });
          h += len + 0.5 + Math.floor(r() * 2) * 0.5; k++;
        }
      }
    }
    return evs;
  }
  void RS;

  const conversations = [
    { id: "c1", name: "Rooftop 1", kind: "crew", crew: "rt1", unread: 2, last: "Crane is set up, lifting RTU-2 at 9:15.", ago: "9:02", messages: [
      { who: "rv", t: "6:48 AM", text: "Morning. Crane company confirmed for 8:30 at Lakeview. Street closure permit is on the dash." },
      { who: "dh", t: "6:55 AM", text: "Thanks Ray. Marisol at the clinic asked that we keep the north entrance clear for patients until 10." },
      { who: "tk", t: "7:31 AM", text: "Old unit is disconnected and capped. Gas valve tagged out." },
      { who: "rv", t: "9:02 AM", text: "Crane is set up, lifting RTU-2 at 9:15.", attach: "rtu2-curb-adapter.jpg" },
    ] },
    { id: "c2", name: "Marisol Vega", kind: "customer", org: "Lakeview Clinic", unread: 1, last: "Will the lobby have heat by Thursday?", ago: "8:40", messages: [
      { who: "x", t: "Yesterday", text: "Hi Dana, quick question about the schedule this week." },
      { who: "dh", t: "Yesterday", text: "Of course. The new unit goes in Wednesday, startup and balancing Thursday morning." },
      { who: "x", t: "8:40 AM", text: "Will the lobby have heat by Thursday? We have temporary heaters but they trip the breaker." },
    ] },
    { id: "c3", name: "Kari Berg", kind: "person", who: "kb", unread: 0, last: "Backflow reports uploaded for Union Depot.", ago: "Tue", messages: [
      { who: "kb", t: "Tue 3:12 PM", text: "Backflow reports uploaded for Union Depot. All six assemblies passed." },
      { who: "dh", t: "Tue 3:20 PM", text: "Great. I'll have Brooke send the invoice." },
    ] },
    { id: "c4", name: "Northgate HS project", kind: "crew", crew: "hyd", unread: 0, last: "Submittal for zone valves approved by the engineer.", ago: "Mon", messages: [
      { who: "mo", t: "Mon 10:05 AM", text: "Submittal for zone valves approved by the engineer. Ordering today, 2 week lead." },
      { who: "eh", t: "Mon 10:22 AM", text: "We can keep piping the primary loop in the meantime." },
    ] },
    { id: "c5", name: "Brooke Tran", kind: "person", who: "bt", unread: 0, last: "Prairie Foods paid INV-2284 in full.", ago: "Nov 27", messages: [
      { who: "bt", t: "Nov 27", text: "Prairie Foods paid INV-2284 in full. Retainage on the freezer job releases in January." },
    ] },
  ];

  const notifications = [
    { icon: "triangle-alert", tone: "warn", text: "Permit BLD-26-04417 expires in 5 days", sub: "Cedar Ridge MAU install", ago: "20 min" },
    { icon: "message-square", tone: "info", text: "Marisol Vega replied", sub: "Lakeview Clinic", ago: "2 hr" },
    { icon: "circle-check", tone: "ok", text: "Inspection passed", sub: "Harbor Office VAV controls", ago: "Yesterday" },
    { icon: "receipt", tone: "risk", text: "INV-2270 is 30 days past due", sub: "Hennepin Ave Retail Center · $12,480", ago: "Mon" },
  ];

  window.JOBLINE = { prng, NOW, people, P, crews, C, STATUSES, TRADES, customers, CU, jobs, weeks, crewHours, activity, today, weekEvents, conversations, notifications };
})();
