// Live examples for every component page. Each demo() is rendered on its page, and its source,
// as written here, is the code shown under it (tools/build_docs.mjs reads it from this file).
// Constants defined at the top level are shown with the demos that use them.
import { useRef, useState, type ReactNode } from "react";
import {
  Accordion, Avatar, AvatarGroup, Badge, Band, Banner, BottomTabBar, Breadcrumbs, Button, Calendar, Card, ChartCard, Checkbox,
  Chip, CommandPalette, DatePicker, Drawer, EmptyState, ErrorState, FileUpload, Footer, HoldButton, Icon, IconButton, Kbd, Menu,
  Modal, OnboardingChecklist, Pagination, Popover, PricingCard, ProgressBar, ProgressRing, Radio, RadioGroup, SegmentedControl,
  Select, SelectionToolbar, Sidebar, Skeleton, Slider, Spinner, Stat, StepFlow, Steps, Switch, Table, Tabs, TaskFlow, TextField,
  ThemeSwitch, Timeline, Tooltip, TopBar, useCommandK, useToast, type Column, type Stage,
  Aurora, GlowBorder, Grain, GradientText, GridPattern, Hero, Magnetic, Marquee, Particles, Reveal, RollingNumber, ScrambleText,
  ScrollProgress, Spotlight, SpotlightCard, SpotlightGroup, TextReveal, TiltCard, WordCycle,
  ClickSpark, ShinyText, Typewriter, DotField, FlowLines, LightRays, MeshGradient,
  AnimatedList, BentoCard, BentoGrid, CardStack, Carousel, DeviceFrame, Dock, Terminal,
  MaskReveal, ScrollZoom, ShrinkHeader, SnapSections, StackingCards,
  BarList, DonutChart, LineChart, Sparkline, NumberField, OtpField, TagField, DateRangePicker,
  BeamDiagram, BeamNode, CompareSlider, ExpandableCard, SuccessReceipt, WalletStack,
} from "../packages/react/src/index.js";

export interface Demo { title: string; render: () => ReactNode; frame: boolean }
export const DEMOS: Record<string, Demo[]> = {};
/** frame: the component is fixed to the viewport, so its preview pins it inside the box instead. */
function demo(name: string, title: string, render: () => ReactNode, frame = false) {
  (DEMOS[name] ||= []).push({ title, render, frame });
}

/* -------------------------------------------------------------- Controls */

demo("Button", "Variants", () => (
  <>
    <Button>Save changes</Button>
    <Button variant="secondary">Preview</Button>
    <Button variant="ghost">Cancel</Button>
    <Button variant="danger">Delete</Button>
  </>
));
demo("Button", "Sizes and icons", () => (
  <>
    <Button size="sm" icon={<Icon name="plus" size="sm" />}>New</Button>
    <Button size="md" icon={<Icon name="printer" />}>Print labels</Button>
    <Button size="lg" icon={<Icon name="arrow-right" />}>Continue</Button>
  </>
));
demo("Button", "Loading and disabled", () => {
  const [saving, setSaving] = useState(false);
  const save = () => {
    setSaving(true);
    setTimeout(() => setSaving(false), 1500);
  };
  return (
    <>
      <Button loading={saving} onClick={save}>Save changes</Button>
      <Button disabled>Publish</Button>
    </>
  );
});

demo("IconButton", "Variants and sizes", () => (
  <>
    <IconButton label="Edit" variant="secondary"><Icon name="pencil" /></IconButton>
    <IconButton label="More actions" variant="ghost"><Icon name="ellipsis" /></IconButton>
    <IconButton label="Delete" variant="danger"><Icon name="trash-2" /></IconButton>
    <IconButton label="Close" variant="ghost" size="sm"><Icon name="x" size="sm" /></IconButton>
  </>
));

demo("HoldButton", "Hold to delete", () => {
  const [deleted, setDeleted] = useState(false);
  return deleted ? (
    <Button variant="secondary" onClick={() => setDeleted(false)}>Undo</Button>
  ) : (
    <HoldButton variant="danger" hint="Hold to delete the order" onConfirm={() => setDeleted(true)}>Hold to delete</HoldButton>
  );
});

demo("TextField", "Label, hint and live feedback", () => (
  <div className="docs-stack">
    <TextField label="Email" type="email" hint="We send the receipt here." validate={(v) => (/^\S+@\S+\.\S+$/.test(v) ? undefined : "Enter an email like name@example.com")} okMessage="Looks right" />
    <TextField label="Notes for the driver" multiline hint="Optional" />
  </div>
));
demo("TextField", "States", () => (
  <div className="docs-stack">
    <TextField label="Order number" defaultValue="WB-20931" readOnly />
    <TextField label="Postcode" defaultValue="56003" error="That postcode is 5 digits; Indian postcodes have 6." />
    <TextField label="Company" disabled placeholder="Set by your admin" />
  </div>
));

demo("Select", "Native select", () => (
  <Select
    label="Carrier"
    hint="Rates update when you change it."
    defaultValue="blue"
    options={[
      { value: "blue", label: "Blue Dart" },
      { value: "dtdc", label: "DTDC" },
      { value: "post", label: "India Post" },
      { value: "own", label: "Own fleet", disabled: true },
    ]}
  />
));

demo("Switch", "On and off", () => (
  <div className="docs-stack">
    <Switch label="Email me when a parcel is delivered" defaultChecked />
    <Switch label="Weekend pickups" />
    <Switch label="Cash on delivery" disabled />
  </div>
));

demo("Checkbox", "Checked, unchecked and disabled", () => (
  <div className="docs-stack">
    <Checkbox label="Insure this parcel" defaultChecked />
    <Checkbox label="Ask for a signature" />
    <Checkbox label="Fragile (set by the warehouse)" disabled defaultChecked />
  </div>
));

demo("Radio", "On its own", () => (
  <div className="docs-stack" role="radiogroup" aria-label="Speed">
    <Radio name="speed" label="Standard, 3 to 5 days" defaultChecked />
    <Radio name="speed" label="Express, next day" />
  </div>
));

demo("RadioGroup", "A group with a legend", () => {
  const [speed, setSpeed] = useState("standard");
  return (
    <RadioGroup
      legend="Delivery speed"
      value={speed}
      onValueChange={setSpeed}
      options={[
        { value: "standard", label: "Standard, 3 to 5 days" },
        { value: "express", label: "Express, next day" },
        { value: "same", label: "Same day (metros only)", disabled: true },
      ]}
    />
  );
});

demo("Tabs", "Sliding highlight", () => (
  <Tabs
    label="Order details"
    items={[
      { id: "summary", label: "Summary", content: <p>3 parcels, 4.2 kg, leaving Bengaluru today.</p> },
      { id: "tracking", label: "Tracking", content: <p>Picked up at 10:42. Next scan at the Hosur hub.</p> },
      { id: "billing", label: "Billing", content: <p>Paid by card ending 4242.</p> },
      { id: "returns", label: "Returns", content: <p>No returns.</p>, disabled: true },
    ]}
  />
));

demo("SegmentedControl", "Two to five options", () => (
  <SegmentedControl
    label="Period"
    defaultValue="week"
    options={[
      { value: "day", label: "Day" },
      { value: "week", label: "Week" },
      { value: "month", label: "Month" },
    ]}
  />
));

demo("BottomTabBar", "Phone navigation", () => (
  <BottomTabBar
    items={[
      { label: "Home", href: "#home", icon: <Icon name="house" />, current: true },
      { label: "Orders", href: "#orders", icon: <Icon name="package" />, count: 3 },
      { label: "Track", href: "#track", icon: <Icon name="map-pin" /> },
      { label: "Account", href: "#account", icon: <Icon name="user" /> },
    ]}
  />
), true);

demo("Slider", "Value in words", () => (
  <Slider label="Pickup window" min={15} max={120} step={15} defaultValue={45} formatValue={(v) => `${v} minutes`} />
));

demo("FileUpload", "Dropzone with a size limit", () => (
  <FileUpload label="Invoices" description="PDF or PNG, up to 2 MB each" accept=".pdf,.png" multiple maxSize={2 * 1024 * 1024} />
));

demo("Spinner", "Inside a control or on its own", () => (
  <>
    <Spinner label="Loading rates" />
    <Button loading>Saving</Button>
  </>
));

/* ------------------------------------------------------------ Navigation */

demo("TopBar", "Brand, links and actions", () => (
  <TopBar
    brand={<a href="#top" className="docs-demo-brand">Waybill</a>}
    links={[
      { label: "Ship", href: "#ship", current: true },
      { label: "Track", href: "#track" },
      { label: "Pricing", href: "#pricing" },
    ]}
    actions={<><Button variant="ghost">Sign in</Button><Button>Book a pickup</Button></>}
    menuExtras={<><ThemeSwitch /><Button>Book a pickup</Button></>}
  />
));

demo("Sidebar", "Groups, icons and counts", () => (
  <Sidebar
    groups={[
      {
        items: [
          { label: "Overview", href: "#overview", icon: <Icon name="layout-dashboard" />, current: true },
          { label: "Orders", href: "#orders", icon: <Icon name="package" />, count: 12 },
          { label: "Returns", href: "#returns", icon: <Icon name="undo-2" /> },
        ],
      },
      {
        heading: "Account",
        items: [
          { label: "Billing", href: "#billing", icon: <Icon name="credit-card" /> },
          { label: "Settings", href: "#settings", icon: <Icon name="settings" /> },
        ],
      },
    ]}
  />
));

demo("Breadcrumbs", "Where you are", () => (
  <Breadcrumbs items={[{ label: "Orders", href: "#orders" }, { label: "WB-20931", href: "#order" }, { label: "Edit address" }]} />
));

demo("Pagination", "Pages and a summary", () => {
  const [page, setPage] = useState(3);
  return <Pagination page={page} pageSize={20} total={312} noun="orders" onPageChange={setPage} />;
});

demo("Footer", "Columns and legal line", () => (
  <Footer
    brand={<strong>Waybill</strong>}
    blurb="Shipping for small shops, from pickup to proof of delivery."
    columns={[
      { heading: "Product", links: [{ label: "Pricing", href: "#pricing" }, { label: "Tracking", href: "#track" }] },
      { heading: "Company", links: [{ label: "About", href: "#about" }, { label: "Careers", href: "#careers" }] },
    ]}
    legal="© 2026 Waybill"
  />
));

demo("useCommandK", "Open anything with ⌘K", () => {
  const [open, setOpen] = useState(false);
  useCommandK(() => setOpen(true));
  return (
    <>
      <p>Press <Kbd>⌘</Kbd> <Kbd>K</Kbd> or <Kbd>Ctrl</Kbd> <Kbd>K</Kbd>.</p>
      <CommandPalette
        open={open}
        onClose={() => setOpen(false)}
        commands={[
          { id: "new", label: "New shipment", group: "Actions", shortcut: "N", run: () => setOpen(false) },
          { id: "track", label: "Track a parcel", group: "Actions", run: () => setOpen(false) },
        ]}
      />
    </>
  );
});

/* -------------------------------------------------------------- Overlays */

demo("Modal", "Confirm before a change", () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>Change address</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Change the delivery address?"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Keep it</Button><Button onClick={() => setOpen(false)}>Change address</Button></>}
      >
        <p>The parcel is already at the Hosur hub, so it will arrive a day later.</p>
      </Modal>
    </>
  );
});

demo("Drawer", "Details beside the list", () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>Open order WB-20931</Button>
      <Drawer open={open} onClose={() => setOpen(false)} title="Order WB-20931" footer={<Button onClick={() => setOpen(false)}>Done</Button>}>
        <p>3 parcels to Kolkata. Picked up today at 10:42.</p>
      </Drawer>
    </>
  );
});

demo("Menu", "Actions with a destructive last item", () => (
  <Menu
    label="Order actions"
    trigger={<Button variant="secondary" icon={<Icon name="ellipsis" />}>Actions</Button>}
    items={[
      { label: "Edit", icon: <Icon name="pencil" />, shortcut: "E", onSelect: () => {} },
      { label: "Duplicate", icon: <Icon name="copy" />, onSelect: () => {} },
      { label: "Print label", icon: <Icon name="printer" />, onSelect: () => {} },
      { label: "Cancel order", icon: <Icon name="trash-2" />, danger: true, onSelect: () => {} },
    ]}
  />
));

demo("Tooltip", "Name an icon", () => (
  <Tooltip content="Print labels">
    <IconButton label="Print labels" variant="secondary"><Icon name="printer" /></IconButton>
  </Tooltip>
));

demo("Popover", "A small form", () => (
  <Popover trigger={<Button variant="secondary" icon={<Icon name="filter" />}>Filter</Button>} title="Filter orders">
    <div className="docs-stack">
      <Checkbox label="Delivered" defaultChecked />
      <Checkbox label="In transit" defaultChecked />
      <Checkbox label="Returned" />
    </div>
  </Popover>
));

demo("CommandPalette", "Search and run", () => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button variant="secondary" icon={<Icon name="search" />} onClick={() => setOpen(true)}>Search</Button>
      <CommandPalette
        open={open}
        onClose={close}
        placeholder="Search orders and actions…"
        commands={[
          { id: "new", label: "New shipment", group: "Actions", shortcut: "N", run: close },
          { id: "pickup", label: "Book a pickup", group: "Actions", keywords: ["collect"], run: close },
          { id: "wb-20931", label: "WB-20931 to Kolkata", group: "Orders", run: close },
          { id: "wb-20930", label: "WB-20930 to Pune", group: "Orders", run: close },
        ]}
      />
    </>
  );
});

/* --------------------------------------------------------------- Content */

demo("Card", "Plain and as a link", () => (
  <div className="docs-grid-2">
    <Card>
      <h3 className="docs-h4">Pickup booked</h3>
      <p className="docs-muted">Tomorrow between 10 and 12.</p>
    </Card>
    <Card href="#order">
      <h3 className="docs-h4">WB-20931</h3>
      <p className="docs-muted">3 parcels to Kolkata. Open the order.</p>
    </Card>
  </div>
));

demo("Stat", "Counts up, with the change", () => (
  <div className="docs-grid-3">
    <Card><Stat label="Parcels this week" value={1284} change={12} changeLabel="12% vs last week" /></Card>
    <Card><Stat label="On time" value={96.4} format={(v) => `${v.toFixed(1)}%`} change={1.2} changeLabel="1.2 points" /></Card>
    <Card><Stat label="Returns" value={38} change={9} changeLabel="9% vs last week" upIsBad /></Card>
  </div>
));

demo("ChartCard", "Says the finding", () => (
  <ChartCard
    title="Express overtook standard in March"
    categories={["Jan", "Feb", "Mar", "Apr"]}
    series={[
      { name: "Standard", values: [420, 450, 430, 440] },
      { name: "Express", values: [300, 380, 470, 520] },
    ]}
  />
));

const ORDERS = [
  { id: "WB-20931", city: "Kolkata", parcels: 3, status: "In transit" },
  { id: "WB-20930", city: "Pune", parcels: 1, status: "Delivered" },
  { id: "WB-20929", city: "Chennai", parcels: 5, status: "Delivered" },
];
const ORDER_COLUMNS: Column<(typeof ORDERS)[number]>[] = [
  { key: "id", header: "Order", sortable: true },
  { key: "city", header: "To", sortable: true },
  { key: "parcels", header: "Parcels", numeric: true, sortable: true },
  { key: "status", header: "Status", render: (o) => <Badge tone={o.status === "Delivered" ? "success" : "primary"}>{o.status}</Badge> },
];
demo("Table", "Sortable, with a caption", () => (
  <Table caption="Recent orders" columns={ORDER_COLUMNS} rows={ORDERS} rowKey={(o) => o.id} />
));
demo("Table", "Loading and empty", () => (
  <div className="docs-stack">
    <Table caption="Orders, loading" columns={ORDER_COLUMNS} rows={[]} rowKey={(o) => o.id} loading />
    <Table caption="Returns" columns={ORDER_COLUMNS} rows={[]} rowKey={(o) => o.id} empty="No returns this month." />
  </div>
));

demo("Avatar", "Sizes, photo and status", () => (
  <>
    <Avatar name="Asha Rao" size={24} />
    <Avatar name="Vikram Das" size={32} online />
    <Avatar name="Meera Iyer" size={40} />
  </>
));

demo("AvatarGroup", "Overflow count", () => (
  <AvatarGroup people={[{ name: "Asha Rao" }, { name: "Vikram Das" }, { name: "Meera Iyer" }, { name: "Kabir Sen" }, { name: "Nila Roy" }, { name: "Om Paul" }]} max={4} />
));

demo("Accordion", "Questions", () => (
  <Accordion
    items={[
      { id: "pickup", title: "When does the driver come?", content: "In the window you picked, and they call 15 minutes before.", defaultOpen: true },
      { id: "weight", title: "What if my parcel weighs more?", content: "We charge the difference after the hub weighs it, and show you the scan." },
      { id: "cancel", title: "Can I cancel a pickup?", content: "Yes, for free until the driver is on the way." },
    ]}
  />
));

demo("PricingCard", "One recommended plan", () => (
  <div className="docs-grid-2">
    <PricingCard name="Starter" price="₹0" period="/month" description="For a few parcels a week." features={["Pay per parcel", "Tracking page", "Email support"]} action={<Button variant="secondary">Start free</Button>} />
    <PricingCard name="Shop" price="₹1,499" period="/month" description="For shops shipping every day." features={["20% off every parcel", "Daily pickups", "Returns portal"]} action={<Button>Choose Shop</Button>} recommended badge="Most picked" />
  </div>
));

demo("Chip", "Filters", () => {
  const [on, setOn] = useState(["Delivered"]);
  const toggle = (label: string) => setOn((list) => (list.includes(label) ? list.filter((x) => x !== label) : [...list, label]));
  return (
    <>
      {["In transit", "Delivered", "Returned"].map((label) => (
        <Chip key={label} label={label} selected={on.includes(label)} onToggle={() => toggle(label)} />
      ))}
    </>
  );
});
demo("Chip", "Removable tags", () => {
  const [tags, setTags] = useState(["Fragile", "Keep upright", "Gift"]);
  return (
    <>
      {tags.map((t) => <Chip key={t} label={t} onRemove={() => setTags(tags.filter((x) => x !== t))} />)}
    </>
  );
});

demo("ProgressBar", "Tones and values", () => (
  <div className="docs-stack">
    <ProgressBar label="Uploading invoices" value={64} />
    <ProgressBar label="Onboarding" value={3} max={5} valueText="3 of 5 steps" tone="success" />
    <ProgressBar label="Storage" value={92} tone="warning" />
    <ProgressBar label="Checking addresses" />
  </div>
));

demo("Banner", "Tones", () => (
  <div className="docs-stack">
    <Banner tone="info" title="Pickups move on Sunday">Drivers come after 2 PM on 21 December.</Banner>
    <Banner tone="success" title="Address saved">Next pickups use the new address.</Banner>
    <Banner tone="warning" title="2 parcels are over 10 kg" action={<Button size="sm" variant="secondary">Review</Button>}>They go by surface freight and take a day longer.</Banner>
    <Banner tone="danger" title="Card declined" onDismiss={() => {}}>Try another card or contact your bank.</Banner>
  </div>
));

demo("Badge", "Tones", () => (
  <>
    <Badge>Draft</Badge>
    <Badge tone="primary">In transit</Badge>
    <Badge tone="accent">New</Badge>
    <Badge tone="success">Delivered</Badge>
    <Badge tone="warning">Delayed</Badge>
    <Badge tone="danger">Lost</Badge>
  </>
));

demo("Kbd", "Shortcuts", () => (
  <p>Search with <Kbd>⌘</Kbd> <Kbd>K</Kbd>, close with <Kbd>Esc</Kbd>.</p>
));

demo("Band", "One message in a brand fill", () => (
  <div className="docs-stack">
    <Band title="Ship your first parcel today" text="Book a pickup in two minutes; pay when it's collected." action={<Button variant="secondary">Book a pickup</Button>} />
    <Band tone="accent" title="20% off express until Sunday" />
  </div>
));

/* -------------------------------------------------------------- Feedback */

demo("ToastProvider", "Show a toast", () => {
  const toast = useToast();
  return (
    <>
      <Button variant="secondary" onClick={() => toast({ message: "Label printed", tone: "success" })}>Print label</Button>
      <Button variant="secondary" onClick={() => toast({ message: "Order archived", action: { label: "Undo", onClick: () => {} } })}>Archive</Button>
      <Button variant="secondary" onClick={() => toast({ message: "Couldn't reach the printer", tone: "danger" })}>Fail</Button>
    </>
  );
});

demo("Skeleton", "Then the content", () => {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="docs-stack">
      <Button variant="secondary" size="sm" onClick={() => setLoaded(!loaded)}>{loaded ? "Show loading" : "Finish loading"}</Button>
      {loaded ? <p>3 parcels to Kolkata, picked up today at 10:42.</p> : <Skeleton title lines={2} label="Loading the order" />}
    </div>
  );
});

demo("EmptyState", "Says what will appear", () => (
  <EmptyState title="Your orders will show here" icon={<Icon name="package" size="lg" />} action={<Button>Book a pickup</Button>}>
    Book a pickup and the parcels appear as soon as they're scanned.
  </EmptyState>
));

demo("ErrorState", "With a retry", () => (
  <ErrorState title="We couldn't load your orders" onRetry={() => {}}>
    The connection dropped. Your orders are safe; try again.
  </ErrorState>
));

demo("SelectionToolbar", "Actions for what's selected", () => {
  const [count, setCount] = useState(3);
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setCount(3)}>Select 3 orders</Button>
      <SelectionToolbar count={count} noun="orders" onClear={() => setCount(0)}>
        <Button size="sm" variant="secondary" icon={<Icon name="printer" size="sm" />}>Print labels</Button>
        <Button size="sm" variant="danger">Cancel</Button>
      </SelectionToolbar>
    </>
  );
}, true);

demo("ThemeSwitch", "Light, dark or system", () => <ThemeSwitch />);

/* ----------------------------------------------------------------- Dates */

demo("Calendar", "Pick a day", () => {
  const [day, setDay] = useState<Date | null>(null);
  return (
    <div className="docs-stack">
      <Calendar value={day} onValueChange={setDay} isDisabled={(d) => d.getDay() === 0} />
      <p className="docs-muted">{day ? `Pickup on ${day.toDateString()}` : "Sundays are closed."}</p>
    </div>
  );
});

demo("DatePicker", "Type it or pick it", () => (
  <DatePicker label="Pickup date" hint="Type it in your usual format, or open the calendar." locale="en-IN" />
));

demo("DateRangePicker", "With a comparison period", () => (
  <DateRangePicker label="Report dates" defaultCompare hint="Pick two days, or a preset. Nothing changes until Apply." locale="en-IN" />
));

/* ----------------------------------------------------------------- Flows */

const SHIPPING = [{ label: "Booked" }, { label: "Picked up" }, { label: "In transit" }, { label: "Delivered" }];
demo("Steps", "Animated", () => <Steps steps={SHIPPING} current={2} playIn />);
demo("Steps", "Vertical, with descriptions", () => (
  <Steps
    orientation="vertical"
    current={1}
    steps={[
      { label: "Packed", description: "Today, 09:10" },
      { label: "Picked up", description: "Expected by 12:00" },
      { label: "Delivered", description: "Thursday" },
    ]}
  />
));

demo("Timeline", "An order's history", () => (
  <Timeline
    label="Order WB-20931"
    events={[
      { id: "out", title: "Out for delivery", time: "2026-12-18T09:00", timeLabel: "Thursday, by 18:00", expected: true },
      { id: "hub", title: "Arrived at the Kolkata hub", time: "2026-12-17T21:14", timeLabel: "Yesterday, 21:14" },
      { id: "left", title: "Left Bengaluru", time: "2026-12-16T15:02", timeLabel: "16 Dec, 15:02", detail: "By air, flight 6E 512" },
      { id: "picked", title: "Picked up", time: "2026-12-16T10:42", timeLabel: "16 Dec, 10:42" },
    ]}
  />
));

demo("StepFlow", "A three-step wizard", () => {
  const [done, setDone] = useState(false);
  if (done) return <Banner tone="success" title="Pickup booked">The driver comes tomorrow between 10 and 12.</Banner>;
  return (
    <StepFlow
      finishLabel="Book pickup"
      onFinish={() => setDone(true)}
      steps={[
        { label: "Parcel", title: "What are you sending?", content: <TextField label="Weight in kg" type="number" defaultValue="2" /> },
        { label: "Address", title: "Where does it go?", content: <TextField label="Postcode" defaultValue="700019" /> },
        { label: "Pickup", title: "When should we collect it?", content: <SegmentedControl label="Window" defaultValue="am" options={[{ value: "am", label: "10 to 12" }, { value: "pm", label: "2 to 4" }]} /> },
      ]}
    />
  );
});

demo("OnboardingChecklist", "Getting set up", () => {
  const [done, setDone] = useState(["account"]);
  const finish = (id: string) => setDone((d) => [...d, id]);
  return (
    <OnboardingChecklist
      title="Get your first parcel out"
      summary="About 5 minutes left"
      tasks={[
        { id: "account", title: "Create your account", done: done.includes("account") },
        { id: "address", title: "Add a pickup address", why: "So drivers know where to come.", done: done.includes("address"), action: <Button size="sm" onClick={() => finish("address")}>Add address</Button> },
        { id: "book", title: "Book a pickup", done: done.includes("book"), action: <Button size="sm" variant="secondary" onClick={() => finish("book")}>Book</Button> },
      ]}
    />
  );
});

demo("ProgressRing", "Sizes and tones", () => (
  <>
    <ProgressRing value={2} max={5} size="sm" valueText="2 of 5 tasks done" />
    <ProgressRing value={64} />
    <ProgressRing value={92} size="lg" tone="danger" valueText="92% of storage used" />
  </>
));

demo("TaskFlow", "A process running live", () => {
  const [stages, setStages] = useState<Stage[]>([
    { id: "read", title: "Read the file", status: "done", detail: "Took 2 s" },
    { id: "check", title: "Check addresses", status: "failed", error: "4 rows have no postcode." },
    { id: "book", title: "Book pickups", status: "waiting" },
  ]);
  const retry = (id: string) =>
    setStages((s) => s.map((x) => (x.id === id ? { ...x, status: "done", detail: "Took 3 s", error: undefined } : x.id === "book" ? { ...x, status: "running", detail: "Booking 12 of 40" } : x)));
  return <TaskFlow label="Importing orders" stages={stages} onRetry={retry} />;
});

/* ----------------------------------------------------------------- Icons */

demo("Icon", "Three sizes", () => (
  <>
    <Icon name="truck" size="sm" />
    <Icon name="truck" />
    <Icon name="truck" size="lg" />
  </>
));
demo("Icon", "Beside text, or carrying meaning", () => (
  <>
    <Button icon={<Icon name="download" />}>Download invoice</Button>
    <Icon name="triangle-alert" label="Delayed" />
  </>
));

/* --------------------------------------------------------------- Effects */

demo("TextReveal", "Words rise in", () => (
  <TextReveal as="h2" text="Ship every order the day it comes in" highlight="every order" className="docs-fx-title" />
));
demo("TextReveal", "Letters, blurred in", () => <TextReveal as="h2" text="Waybill" by="char" variant="blur" className="docs-fx-title" />);
demo("TextReveal", "Plays each time it scrolls in", () => <TextReveal text="Labels, rates and tracking in one place." variant="fade" repeat />);

demo("ScrambleText", "On view", () => <ScrambleText text="ORDER WB-20418" />);
demo("ScrambleText", "On hover", () => (
  <Button variant="secondary">
    <ScrambleText text="Track parcel" trigger="hover" />
  </Button>
));

demo("GradientText", "Drifting", () => (
  <h2 className="docs-fx-title">
    Labels for <GradientText>every carrier</GradientText>
  </h2>
));
demo("GradientText", "Still, in two colours", () => (
  <h2 className="docs-fx-title">
    <GradientText colors={["success", "chart-2"]} animate={false}>
      Delivered
    </GradientText>
  </h2>
));

demo("RollingNumber", "Rolls in on view", () => {
  const [value, setValue] = useState(12840);
  return (
    <div className="docs-stack">
      <div className="docs-fx-title">
        <RollingNumber value={value} /> orders shipped
      </div>
      <Button variant="secondary" onClick={() => setValue((v) => v + 137)}>
        Ship a batch
      </Button>
    </div>
  );
});
demo("RollingNumber", "With a unit", () => <RollingNumber value={98.6} format={(n) => `${n.toFixed(1)}%`} />);

demo("WordCycle", "In a headline", () => (
  <h2 className="docs-fx-title">
    Shipping for <WordCycle words={["shops", "brands", "makers"]} />
  </h2>
));

demo("Aurora", "Behind a hero", () => (
  <div className="docs-fx-stage">
    <Aurora />
    <h2 className="docs-fx-title">Orders in, labels out</h2>
  </div>
));
demo("Aurora", "Bold, in other roles", () => (
  <div className="docs-fx-stage">
    <Aurora colors={["chart-2", "chart-4", "success"]} intensity="bold" />
    <h2 className="docs-fx-title">Every parcel, tracked</h2>
  </div>
));

demo("GridPattern", "Lines, with a glow under the pointer", () => (
  <div className="docs-fx-stage">
    <GridPattern spotlight />
    <h2 className="docs-fx-title">Move the pointer over me</h2>
  </div>
));
demo("GridPattern", "Dots, faded at the bottom", () => (
  <div className="docs-fx-stage">
    <GridPattern variant="dots" size={20} fade="bottom" />
    <h2 className="docs-fx-title">One dashboard for every carrier</h2>
  </div>
));

demo("Spotlight", "Follows the pointer", () => (
  <div className="docs-fx-stage">
    <Spotlight />
    <h2 className="docs-fx-title">Move the pointer over me</h2>
  </div>
));

demo("Grain", "Over an aurora", () => (
  <div className="docs-fx-stage">
    <Aurora intensity="bold" />
    <Grain opacity={0.12} />
    <h2 className="docs-fx-title">Less plastic, more paper</h2>
  </div>
));

demo("Particles", "Joined dots that lean from the pointer", () => (
  <div className="docs-fx-stage">
    <Particles />
    <h2 className="docs-fx-title">Every route, live</h2>
  </div>
));

demo("TiltCard", "Leans towards the pointer", () => (
  <div className="docs-grid-2">
    <TiltCard>
      <Card>
        <h3 className="docs-h4">Print labels</h3>
        <p className="docs-muted">All carriers, one click.</p>
      </Card>
    </TiltCard>
    <TiltCard max={14} glare={false}>
      <Card>
        <h3 className="docs-h4">Track parcels</h3>
        <p className="docs-muted">Live from pickup to door.</p>
      </Card>
    </TiltCard>
  </div>
));

demo("SpotlightCard", "On its own", () => (
  <SpotlightCard>
    <h3 className="docs-h4">Rates</h3>
    <p className="docs-muted">Compare every carrier at checkout.</p>
  </SpotlightCard>
));

demo("SpotlightGroup", "The light carries across", () => (
  <SpotlightGroup>
    <SpotlightCard>
      <Icon name="printer" />
      <h3 className="docs-h4">Labels</h3>
      <p className="docs-muted">Print a day's labels at once.</p>
    </SpotlightCard>
    <SpotlightCard>
      <Icon name="truck" />
      <h3 className="docs-h4">Pickups</h3>
      <p className="docs-muted">Booked with the carrier for you.</p>
    </SpotlightCard>
    <SpotlightCard>
      <Icon name="map-pin" />
      <h3 className="docs-h4">Tracking</h3>
      <p className="docs-muted">One page your customers can follow.</p>
    </SpotlightCard>
  </SpotlightGroup>
));

demo("Magnetic", "Around the main action", () => (
  <Magnetic>
    <Button size="lg" icon={<Icon name="arrow-right" />}>
      Start shipping
    </Button>
  </Magnetic>
));

demo("GlowBorder", "On the recommended plan", () => (
  <GlowBorder>
    <Card>
      <h3 className="docs-h4">Growth</h3>
      <p className="docs-muted">Unlimited labels and live tracking.</p>
      <Button>Choose Growth</Button>
    </Card>
  </GlowBorder>
));

demo("Reveal", "Children one after another", () => (
  <Reveal stagger={90} className="docs-grid-3">
    <Card>
        <h3 className="docs-h4">Import</h3>
        <p className="docs-muted">From your shop, every 5 minutes.</p>
      </Card>
    <Card>
        <h3 className="docs-h4">Pick a rate</h3>
        <p className="docs-muted">The cheapest that arrives on time.</p>
      </Card>
    <Card>
        <h3 className="docs-h4">Print</h3>
        <p className="docs-muted">One click for the whole day.</p>
      </Card>
  </Reveal>
));
demo("Reveal", "Scale in, every time", () => (
  <Reveal variant="scale" repeat>
    <Badge tone="success">Delivered</Badge>
  </Reveal>
));
demo("Reveal", "Tilt in, for a gallery", () => (
  <Reveal variant="tilt" stagger={110} repeat className="docs-grid-3">
    {SHOTS.map((shot) => (
      <div key={shot.name} className="docs-shot" style={{ background: shot.fill }}>
        {shot.name}
      </div>
    ))}
  </Reveal>
));
demo("Reveal", "Blur in, to guide the eye", () => (
  <Reveal variant="blur" repeat>
    <h2 className="docs-fx-title">Labels in one click</h2>
  </Reveal>
));

demo("Marquee", "Shops that use Waybill", () => (
  <Marquee label="Shops that use Waybill">
    {["Northwind", "Acme Goods", "Lumen", "Field & Co", "Parcelry", "Oakline", "Tidewater"].map((n) => (
      <span key={n} className="docs-h4">
        {n}
      </span>
    ))}
  </Marquee>
));
demo("Marquee", "Chips, the other way", () => (
  <Marquee label="Carriers" direction="right" speed={24} controls={false}>
    {["DHL", "UPS", "FedEx", "Royal Mail", "DPD", "USPS"].map((n) => (
      <Chip key={n} label={n} />
    ))}
  </Marquee>
));

demo("ScrollProgress", "Inside a scrolling panel", () => {
  const panel = useRef<HTMLDivElement>(null);
  return (
    <div className="docs-fx-stage">
      <ScrollProgress target={panel} />
      <div ref={panel} className="docs-scroll">
        {Array.from({ length: 12 }, (_, i) => (
          <p key={i}>Order WB-{20400 + i} is on its way.</p>
        ))}
      </div>
    </div>
  );
});

demo("Hero", "Centred, on an aurora", () => (
  <Hero
    eyebrow="New: live tracking pages"
    title="Ship every order the day it comes in"
    highlight="every order"
    description="Labels, rates and tracking for every carrier, in one place."
    actions={
      <>
        <Button size="lg">Start free</Button>
        <Button size="lg" variant="secondary">
          Book a demo
        </Button>
      </>
    }
  />
));
demo("Hero", "With a product picture, on a grid", () => (
  <Hero
    background="grid"
    title="Your shipping, on one screen"
    highlight="one screen"
    description="See every order, label and parcel as it moves."
    actions={<Button>See it live</Button>}
    visual={
      <TiltCard>
        <Card>
          <h3 className="docs-h4">Today</h3>
          <p className="docs-fx-title">
            <RollingNumber value={312} /> orders shipped
          </p>
        </Card>
      </TiltCard>
    }
  />
));

demo("Hero", "On a mesh gradient", () => (
  <Hero
    background="mesh"
    eyebrow={<ShinyText>New: returns that run themselves</ShinyText>}
    title="Every parcel, every carrier, one place"
    highlight="one place"
    description="Waybill prints the labels, books the pickups and answers where's my order."
    actions={<Button size="lg">Start free</Button>}
  />
));

demo("ShinyText", "On an eyebrow", () => (
  <Badge>
    <ShinyText>New: live tracking pages</ShinyText>
  </Badge>
));
demo("ShinyText", "On a heading, in another role", () => (
  <h2 className="docs-fx-title">
    <ShinyText color="chart-3" duration={4}>Delivered on time</ShinyText>
  </h2>
));

demo("Typewriter", "In a headline", () => (
  <h2 className="docs-fx-title">
    Waybill handles <Typewriter phrases={["labels", "returns", "tracking emails"]} />
  </h2>
));

demo("ClickSpark", "Round a main action", () => (
  <ClickSpark>
    <Button icon={<Icon name="printer" />}>Print 24 labels</Button>
  </ClickSpark>
));
demo("ClickSpark", "Bigger, in another role", () => (
  <ClickSpark color="chart-3" count={12} size={28}>
    <Button variant="secondary">Mark as delivered</Button>
  </ClickSpark>
));

/* ------------------------------------------------------------ Backgrounds */

demo("MeshGradient", "Behind a hero", () => (
  <div className="docs-fx-stage docs-fx-tall">
    <MeshGradient />
    <h2 className="docs-fx-title">Orders in, labels out</h2>
  </div>
));
demo("MeshGradient", "Bold, in three roles", () => (
  <div className="docs-fx-stage docs-fx-tall">
    <MeshGradient colors={["chart-2", "chart-4", "primary"]} softness={0.1} warp={1.3} />
    <h2 className="docs-fx-title">Every parcel, tracked</h2>
  </div>
));

demo("LightRays", "On a dark band", () => (
  <div className="docs-fx-stage docs-fx-tall" data-theme="dark">
    <LightRays color="primary" intensity={0.8} />
    <h2 className="docs-fx-title">Ship tonight</h2>
  </div>
));
demo("LightRays", "From the corner, over the page", () => (
  <div className="docs-fx-stage docs-fx-tall">
    <LightRays color="chart-3" origin="top-left" intensity={0.45} />
    <h2 className="docs-fx-title">Bright, not loud</h2>
  </div>
));

demo("FlowLines", "Lines that follow the pointer", () => (
  <div className="docs-fx-stage docs-fx-tall">
    <FlowLines />
    <h2 className="docs-fx-title">Every shop, in sync</h2>
  </div>
));
demo("FlowLines", "Fewer, wider, on a dark band", () => (
  <div className="docs-fx-stage docs-fx-tall" data-theme="dark">
    <FlowLines colors={["accent", "chart-3"]} lines={8} width={2} amplitude={0.18} />
    <h2 className="docs-fx-title">From cart to doorstep</h2>
  </div>
));

demo("DotField", "Glows under the pointer, ripples on a click", () => (
  <div className="docs-fx-stage docs-fx-tall">
    <DotField />
    <h2 className="docs-fx-title">Click anywhere</h2>
  </div>
));

/* --------------------------------------------------------------- Showcase */

const DOCK_ITEMS = [
  { label: "Orders", icon: <Icon name="package" />, active: true },
  { label: "Labels", icon: <Icon name="printer" /> },
  { label: "Pickups", icon: <Icon name="truck" /> },
  { label: "Tracking", icon: <Icon name="map-pin" /> },
  { label: "Returns", icon: <Icon name="rotate-ccw" /> },
  { label: "Reports", icon: <Icon name="chart-column" /> },
  { label: "Settings", icon: <Icon name="settings" /> },
];

demo("Dock", "Swells under the pointer", () => <Dock items={DOCK_ITEMS} label="Waybill" />);
demo("Dock", "Smaller, swelling more", () => <Dock items={DOCK_ITEMS.slice(0, 4)} size={40} magnify={2} label="Quick actions" />);

demo("BentoGrid", "Features of mixed sizes", () => (
  <BentoGrid>
    <BentoCard
      size="lg"
      href="#rates"
      title="The cheapest rate that still arrives on time"
      description="Every carrier you connect, checked against the date you promised at checkout."
      visual={<ChartCard title="Saved this month" categories={["W1", "W2", "W3", "W4"]} series={[{ name: "Saved", values: [84, 132, 118, 176] }]} format={(v) => `$${v}`} />}
    />
    <BentoCard icon={<Icon name="printer" />} href="#labels" title="One click, every label" description="Print the whole day's batch at once." />
    <BentoCard icon={<Icon name="rotate-ccw" />} href="#returns" title="Returns without email" description="Customers print their own label." />
    <BentoCard
      size="wide"
      href="#tracking"
      title="Tracking that sounds like you"
      description="One page for every carrier, in your colours and your words."
      visual={
        <div className="docs-bento-pills">
          <Badge tone="success">Delivered</Badge>
          <Badge tone="primary">Out for delivery</Badge>
          <Badge>In transit</Badge>
        </div>
      }
    />
    <BentoCard icon={<Icon name="zap" />} title="Pickups booked for you" description="Booked with the carrier as soon as labels print." />
  </BentoGrid>
));

const STORIES = [
  { shop: "Oakline Goods", quote: "We used to lose an afternoon a week to labels. Now it's ten minutes.", who: "Mara, founder" },
  { shop: "Lumen Candles", quote: "Returns went from a dozen emails each to none at all.", who: "Theo, operations" },
  { shop: "Field & Fern", quote: "The tracking page is the first one customers have ever complimented.", who: "Ines, support" },
  { shop: "Copper Kettle", quote: "Picking the cheapest on-time carrier paid for Waybill in a month.", who: "Sam, finance" },
];

demo("Carousel", "One at a time", () => (
  <Carousel label="Customer stories">
    {STORIES.map((s) => (
      <Card key={s.shop}>
        <p className="docs-quote">“{s.quote}”</p>
        <p className="docs-muted">
          {s.who}, {s.shop}
        </p>
      </Card>
    ))}
  </Carousel>
));
demo("Carousel", "Two in view, playing on its own", () => (
  <Carousel label="More customer stories" perView={2} autoplay={4000}>
    {STORIES.map((s) => (
      <Card key={s.shop}>
        <h3 className="docs-h4">{s.shop}</h3>
        <p className="docs-muted">{s.quote}</p>
      </Card>
    ))}
  </Carousel>
));

demo("CardStack", "Flick through", () => (
  <CardStack label="What customers say">
    {STORIES.map((s) => (
      <Card key={s.shop}>
        <h3 className="docs-h4">{s.shop}</h3>
        <p className="docs-quote">“{s.quote}”</p>
        <p className="docs-muted">{s.who}</p>
      </Card>
    ))}
  </CardStack>
));

const EVENTS = [
  { icon: "package", title: "Order #4482 came in", meta: "Shopify, just now" },
  { icon: "printer", title: "24 labels printed", meta: "Royal Mail, 1 min ago" },
  { icon: "truck", title: "Pickup booked for 4 pm", meta: "Evri, 2 min ago" },
  { icon: "circle-check", title: "Order #4471 delivered", meta: "DPD, 5 min ago" },
  { icon: "rotate-ccw", title: "Return received, refund sent", meta: "Order #4466, 8 min ago" },
] as const;

demo("AnimatedList", "A feed that fills in", () => (
  <div className="docs-stack">
    <AnimatedList
      label="Activity"
      items={EVENTS.map((e) => (
        <div className="docs-note">
          <Icon name={e.icon} />
          <div>
            <strong>{e.title}</strong>
            <span className="docs-muted">{e.meta}</span>
          </div>
        </div>
      ))}
    />
  </div>
));
demo("AnimatedList", "Rows added live", () => {
  const [rows, setRows] = useState(["Order #4490 came in"]);
  return (
    <div className="docs-stack">
      <Button variant="secondary" onClick={() => setRows((list) => [...list, `Order #${4490 + list.length} came in`])}>
        Add an order
      </Button>
      <AnimatedList label="New orders" items={rows.map((text) => <div className="docs-note">{text}</div>)} />
    </div>
  );
});

demo("Terminal", "Install and first run", () => (
  <div className="docs-stack docs-wide">
    <Terminal
      title="~/shop"
      lines={[
        "$ npm install @waybill/cli",
        { text: "added 1 package in 2s", kind: "muted" },
        "$ waybill print --today",
        "Found 24 orders ready to ship",
        "Picking the cheapest on-time carrier for each…",
        { text: "✓ 24 labels printed, pickup booked for 4 pm", kind: "success" },
      ]}
    />
  </div>
));

demo("DeviceFrame", "A browser", () => (
  <div className="docs-stack docs-wide">
    <DeviceFrame url="waybill.app/orders">
      <div className="docs-device-demo">
        <Stat label="To ship" value={142} />
        <Stat label="Printed" value={118} />
        <Stat label="Saved" value={212} format={(v) => `$${Math.round(v)}`} />
      </div>
    </DeviceFrame>
  </div>
));
demo("DeviceFrame", "A phone", () => (
  <DeviceFrame variant="phone">
    <div className="docs-device-phone">
      <p className="docs-muted">Order #4482</p>
      <h3 className="docs-h4">Out for delivery</h3>
      <Steps steps={[{ label: "Booked" }, { label: "Picked up" }, { label: "Out" }, { label: "Here" }]} current={2} orientation="vertical" />
    </div>
  </DeviceFrame>
));

demo("BentoCard", "One card, linked", () => (
  <BentoGrid>
    <BentoCard
      size="wide"
      icon={<Icon name="package" />}
      title="Returns in two taps"
      description="Customers print a label from the tracking page. You approve it from your phone."
      href="#"
    />
    <BentoCard icon={<Icon name="bell" />} title="Quiet alerts" description="Only the parcels that need you." />
  </BentoGrid>
));

/* ----------------------------------------------------------------- Scroll */

const SHOTS = [
  { name: "Dashboard", fill: "linear-gradient(135deg, var(--color-primary), var(--color-chart-3))" },
  { name: "Labels", fill: "linear-gradient(135deg, var(--color-chart-3), var(--color-accent))" },
  { name: "Tracking", fill: "linear-gradient(135deg, var(--color-chart-2), var(--color-primary))" },
];

demo("ScrollZoom", "A hero that settles into a card", () => (
  <div className="docs-fx-stage docs-fx-tall">
    <div className="docs-scroll docs-scroll-flush">
      <ScrollZoom
        caption={
          <>
            <h2 className="docs-fx-title">Every order, one screen</h2>
            <Button>Start free</Button>
          </>
        }
      >
        <div className="docs-shot" style={{ background: SHOTS[0].fill }} />
      </ScrollZoom>
      <p className="docs-scroll-after">Keep scrolling: the page carries on under the card.</p>
    </div>
  </div>
));

demo("StackingCards", "Steps that pile up", () => (
  <div className="docs-fx-stage docs-fx-tall">
    <div className="docs-scroll">
      <StackingCards label="How Waybill works" top={8}>
        {["Import your orders", "Pick the best rate", "Print every label", "Track to the door"].map((step, i) => (
          <Card key={step}>
            <Badge tone="accent">Step {i + 1}</Badge>
            <h3 className="docs-h4">{step}</h3>
            <p className="docs-muted">Each card pins below the last one, and the cards under it step back.</p>
          </Card>
        ))}
      </StackingCards>
      <p className="docs-scroll-after">That's the whole flow.</p>
    </div>
  </div>
));

demo("ShrinkHeader", "A big title that keeps its place", () => (
  <div className="docs-fx-stage docs-fx-tall">
    <div className="docs-scroll docs-scroll-flush">
      <ShrinkHeader
        eyebrow={<Breadcrumbs items={[{ label: "Home", href: "#" }, { label: "Orders" }]} />}
        title="Orders"
        description="Everything that came in today, newest first."
        actions={<Button size="sm">New order</Button>}
      />
      <div className="docs-stack docs-scroll-after">
        {Array.from({ length: 14 }, (_, i) => (
          <p key={i}>Order WB-{20400 + i} is ready to ship.</p>
        ))}
      </div>
    </div>
  </div>
));

demo("SnapSections", "Onboarding in three stops", () => (
  <SnapSections label="Getting started" height="320px" className="docs-snap">
    <div className="docs-stack">
      <h2 className="docs-fx-title">Connect your shop</h2>
      <p className="docs-muted">Orders come in every five minutes.</p>
    </div>
    <div className="docs-stack">
      <h2 className="docs-fx-title">Pick your carriers</h2>
      <p className="docs-muted">We compare rates on every parcel.</p>
    </div>
    <div className="docs-stack">
      <h2 className="docs-fx-title">Print your first label</h2>
      <Button>Print a test label</Button>
    </div>
  </SnapSections>
));

demo("MaskReveal", "Portfolio shots, from different sides", () => (
  <div className="docs-grid-3">
    {(["bottom", "left", "center"] as const).map((from, i) => (
      <MaskReveal key={from} from={from} delay={i * 120} repeat>
        <div className="docs-shot" style={{ background: SHOTS[i].fill }}>
          From {from}
        </div>
      </MaskReveal>
    ))}
  </div>
));

/* ---------------------------------------------------------------- Charts */

demo("Sparkline", "Beside a number", () => (
  <div className="docs-grid-3">
    <Card>
      <Stat label="Orders" value={1284} change={12} changeLabel="12% vs last week" />
      <Sparkline values={[620, 700, 680, 820, 760, 940, 1284]} label="Orders, last 7 weeks" area />
    </Card>
    <Card>
      <Stat label="Returns" value={38} change={9} changeLabel="9% vs last week" upIsBad />
      <Sparkline values={[22, 30, 26, 31, 35, 33, 38]} label="Returns, last 7 weeks" tone="danger" />
    </Card>
  </div>
));

demo("LineChart", "Says the finding, reads each point", () => (
  <LineChart
    title="Orders doubled in December"
    categories={["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}
    series={[
      { name: "Orders", values: [1180, 1240, 1310, 1420, 1690, 2480] },
      { name: "Returns", values: [90, 96, 102, 110, 130, 170] },
    ]}
    area
    peak
  />
));

demo("DonutChart", "Parts of a whole", () => (
  <DonutChart
    title="Most parcels go by Delhivery"
    totalLabel="Parcels"
    data={[
      { name: "Delhivery", value: 540 },
      { name: "Blue Dart", value: 310 },
      { name: "India Post", value: 190 },
      { name: "Ekart", value: 120 },
    ]}
  />
));

demo("BarList", "A ranking", () => (
  <div className="docs-stack">
    <BarList
      label="Orders by shop"
      items={[
        { name: "Shopify", value: 1284 },
        { name: "Amazon", value: 912 },
        { name: "Etsy", value: 340 },
        { name: "Instagram DMs", value: 118 },
      ]}
    />
  </div>
));

/* ---------------------------------------------------------------- Inputs */

demo("OtpField", "A texted code", () => {
  const [done, setDone] = useState("");
  return (
    <div className="docs-stack">
      <OtpField label="Enter the code we texted you" hint="It has 6 digits." onComplete={setDone} />
      <p className="docs-muted">{done ? `Checking ${done}...` : "Paste works too."}</p>
    </div>
  );
});
demo("OtpField", "With an error", () => (
  <div className="docs-stack">
    <OtpField label="Code" length={4} defaultValue="1234" error="That code has expired. Send a new one." />
  </div>
));

demo("TagField", "Labels for an order", () => (
  <div className="docs-stack">
    <TagField label="Labels" defaultValue={["fragile", "gift"]} suggestions={["express", "fragile", "gift", "oversize", "return"]} max={6} />
  </div>
));

demo("NumberField", "Quantity and price", () => (
  <div className="docs-stack">
    <NumberField label="Parcels" defaultValue={2} min={1} max={50} hint="Up to 50 per pickup." />
    <NumberField label="Declared value" defaultValue={1499} step={50} min={0} locale="en-IN" formatOptions={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }} />
  </div>
));

/* ---------------------------------------------------------- Interactions */

demo("BeamDiagram", "How orders flow", () => (
  <BeamDiagram
    summary="Orders from Shopify, Amazon and Etsy flow into Waybill, which sends them to Delhivery and Blue Dart."
    beams={[
      { from: "shopify", to: "waybill" },
      { from: "amazon", to: "waybill" },
      { from: "etsy", to: "waybill" },
      { from: "waybill", to: "delhivery" },
      { from: "waybill", to: "bluedart" },
    ]}
  >
    <div className="docs-beams">
      <div className="docs-beams-col">
        <BeamNode id="shopify" label="Shopify"><Icon name="store" /></BeamNode>
        <BeamNode id="amazon" label="Amazon"><Icon name="package" /></BeamNode>
        <BeamNode id="etsy" label="Etsy"><Icon name="globe" /></BeamNode>
      </div>
      <BeamNode id="waybill" label="Waybill" size="lg"><Icon name="truck" /></BeamNode>
      <div className="docs-beams-col">
        <BeamNode id="delhivery" label="Delhivery"><Icon name="map-pin" /></BeamNode>
        <BeamNode id="bluedart" label="Blue Dart"><Icon name="zap" /></BeamNode>
      </div>
    </div>
  </BeamDiagram>
));
demo("BeamNode", "A node on its own", () => (
  <BeamDiagram summary="Waybill." beams={[]}>
    <BeamNode id="solo" label="Waybill" size="lg"><Icon name="truck" /></BeamNode>
  </BeamDiagram>
));

demo("CompareSlider", "Old and new label", () => (
  <div className="docs-stack">
    <CompareSlider
      label="Old and new shipping label"
      beforeLabel="Old"
      afterLabel="New"
      before={<div className="docs-shot" style={{ background: "var(--color-surface-sunken)", color: "var(--color-text-muted)" }}>Old label</div>}
      after={<div className="docs-shot" style={{ background: SHOTS[0].fill }}>New label</div>}
    />
  </div>
));

demo("ExpandableCard", "Grows into its details", () => (
  <div className="docs-grid-3">
    {SHOTS.map((shot) => (
      <ExpandableCard
        key={shot.name}
        title={shot.name}
        summary={`What the ${shot.name.toLowerCase()} screen does.`}
        media={<div className="docs-shot" style={{ background: shot.fill }} />}
        footer={<Button>Open {shot.name.toLowerCase()}</Button>}
      >
        <p>Each card grows from where it sits into a dialog, and shrinks back into its place when closed. Esc or the dimmed page closes it.</p>
      </ExpandableCard>
    ))}
  </div>
));

demo("WalletStack", "Pick how to pay", () => {
  const [card, setCard] = useState("upi");
  return (
    <div className="docs-stack">
      <WalletStack
        label="Pay with"
        value={card}
        onValueChange={setCard}
        cards={[
          { id: "upi", name: "UPI", detail: "Linked bank", color: 1 },
          { id: "visa", name: "Everyday", last4: "4242", color: 3 },
          { id: "amex", name: "Travel", last4: "1005", color: 4 },
        ]}
      />
      <p className="docs-muted">Paying with {card === "upi" ? "UPI" : card === "visa" ? "Everyday" : "Travel"}.</p>
    </div>
  );
});

demo("SuccessReceipt", "After a payment", () => (
  <SuccessReceipt
    title="Payment sent"
    amount={2480}
    format={(n) => "₹" + Math.round(n).toLocaleString("en-IN")}
    lines={[
      { label: "To", value: "Delhivery" },
      { label: "For", value: "24 pickups, December" },
      { label: "Reference", value: "WB-20931" },
    ]}
    actions={
      <>
        <Button variant="secondary">Download</Button>
        <Button>Done</Button>
      </>
    }
  />
));
