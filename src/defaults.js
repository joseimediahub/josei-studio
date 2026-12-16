// Lists, message wording and system numbers copied from the jOsei Management System sheet (Settings tab).
// The live copy is kept in the database (Settings in the app); these are the starting values.
export const LISTS = {
 "Services": [
  "Photography",
  "Videography",
  "Reels / Content",
  "Wedding",
  "Family",
  "Portrait",
  "Studio",
  "Baptism / Christening / Naming",
  "Islamic / Suuna Ceremony",
  "Event Coverage",
  "NGO Documentation",
  "Corporate",
  "Drone",
  "Live Streaming",
  "Graphic Design",
  "Motion Graphics",
  "Photo Framing",
  "Social Media Management",
  "Product Shoot",
  "Training / Media Academy",
  "Equipment Rental",
  "Other"
 ],
 "Event Types": [
  "Wedding",
  "Engagement",
  "Birthday",
  "Baptism / Christening",
  "Naming Ceremony",
  "Suuna Ceremony",
  "Funeral / Memorial",
  "Graduation",
  "Conference / Workshop",
  "Meeting",
  "Church Event",
  "NGO Field Visit",
  "Corporate Event",
  "Studio Session",
  "Outdoor Session",
  "Product / Content Shoot",
  "Training Class",
  "Other"
 ],
 "Booking Status": [
  "New Enquiry",
  "Quote Sent",
  "Awaiting Deposit",
  "Confirmed",
  "Rescheduled",
  "Completed",
  "Cancelled",
  "Lost"
 ],
 "Job Status": [
  "New Booking",
  "Confirmed",
  "Shoot Scheduled",
  "In Production",
  "Editing",
  "Ready for Delivery",
  "Delivered",
  "Closed",
  "Cancelled"
 ],
 "Lead Stages": ["New Lead", "Contact Pending", "Contacted", "Interested", "Quotation Sent", "Awaiting Response", "Follow-Up Required", "Booking Confirmed", "Deposit Paid", "Job Completed", "Lost Lead"],
 "Task Types": [
  "Photography",
  "Videography",
  "Photo Backup",
  "Photo Selection",
  "Photo Editing",
  "Photo Retouching",
  "Video Backup",
  "Video Editing",
  "Reel Editing",
  "Album Design",
  "Graphic Design",
  "Client Review",
  "Final Export",
  "Gallery Upload",
  "Upload to Drive",
  "Delivery",
  "Frame Production",
  "Photobook Production",
  "Client Follow-up",
  "Equipment Preparation",
  "Studio Cleaning",
  "Social Media Posting",
  "Admin Task",
  "Other"
 ],
 "Task Status": [
  "Assigned",
  "Acknowledged",
  "In Progress",
  "Paused",
  "Awaiting Approval",
  "Needs Correction",
  "Completed",
  "Cancelled"
 ],
 "Priority": [
  "Low",
  "Normal",
  "High",
  "Urgent"
 ],
 "Payment Methods": [
  "MoMo",
  "Bank Transfer",
  "Cash",
  "Card",
  "Other"
 ],
 "Expense Categories": [
  "Transport",
  "Fuel",
  "Accommodation",
  "Food",
  "Printing",
  "Data / Internet",
  "Equipment",
  "Freelance",
  "Staff",
  "Frames",
  "Photobooks",
  "Props",
  "Other"
 ],
 "Client Types": [
  "Individual",
  "Corporate",
  "NGO",
  "Church",
  "School",
  "Event",
  "Government",
  "Other"
 ],
 "Contact Methods": [
  "WhatsApp",
  "Phone Call",
  "SMS",
  "Email",
  "In Person"
 ],
 "Lead Sources": [
  "Referral",
  "Repeat Client",
  "Walk-in",
  "WhatsApp",
  "Facebook",
  "Instagram",
  "TikTok",
  "Google",
  "Website",
  "Radio / Flyer",
  "Other"
 ],
 "Follow-up Reasons": [
  "Quote follow-up",
  "Payment follow-up",
  "Delivery follow-up",
  "Feedback / Review request",
  "Birthday message",
  "Anniversary message",
  "New service promotion",
  "Repeat booking",
  "Corporate follow-up",
  "NGO follow-up",
  "Other"
 ],
 "Follow-up Status": [
  "Open",
  "Done",
  "No Response",
  "Rescheduled",
  "Cancelled"
 ],
 "Occasions": [
  "Birthday",
  "Wedding Anniversary",
  "Company Anniversary",
  "Child's Birthday",
  "Family Birthday",
  "Ordination Anniversary",
  "Graduation",
  "Memorial",
  "Business Renewal",
  "Other"
 ],
 "Equipment Categories": [
  "Camera",
  "Lens",
  "Drone",
  "Memory Card",
  "Battery",
  "Charger",
  "Tripod",
  "Light Stand",
  "Studio Light",
  "Flash",
  "Microphone",
  "Audio",
  "Gimbal",
  "Monitor",
  "Livestreaming",
  "HDMI Cable",
  "Hard Drive / SSD",
  "Power Bank",
  "Lighting",
  "Accessories",
  "Other"
 ],
 "Condition": [
  "Excellent",
  "Good",
  "Fair",
  "Damaged",
  "Needs Repair",
  "Out of Service"
 ],
 "Equipment Use": [
  "Job",
  "Rental to Client",
  "Staff Use",
  "Repair / Service"
 ],
 "Staff Roles": [
  "Creative Director",
  "Studio Manager",
  "Photographer",
  "Videographer",
  "Drone Pilot",
  "Editor",
  "Graphic Designer",
  "Social Media Manager",
  "Assistant",
  "Intern",
  "Finance/Admin",
  "Secretary"
 ],
 "Access Levels": [
  "Admin",
  "Secretary",
  "Staff"
 ],
 "Yes / No": [
  "Yes",
  "No"
 ],
 "Active / Inactive": [
  "Active",
  "Inactive"
 ],
 "Appointment Types": [
  "Client Meeting",
  "Consultation",
  "Studio Session",
  "Site Visit",
  "Staff Meeting",
  "Academy Class",
  "Equipment Pickup",
  "Other"
 ],
 "Appointment Status": [
  "Scheduled",
  "Done",
  "Cancelled",
  "Rescheduled"
 ],
 "Document Types": [
  "Quotation",
  "Invoice",
  "Receipt"
 ]
};

/* Day-of greetings sent by SMS at 8am (same text as in studio-public; Settings can change them). */
export const GREET = {
  Birthday: 'Happy birthday, {name}! From all of us at {studio}, we wish you joy, good health and many beautiful moments this year.',
  'Wedding Anniversary': 'Happy wedding anniversary, {name}! Wishing you many more years of love and laughter. From all of us at {studio}.',
  'Family Birthday': 'Hello {name}, please help us wish {who} a very happy birthday today! From all of us at {studio}.',
  "Child's Birthday": 'Hello {name}, happy birthday to {who}! Wishing them joy, good health and a wonderful year ahead. From all of us at {studio}.',
  'Company Anniversary': 'Congratulations on another great year, {name}! We are proud to work with you. From all of us at {studio}.',
  'Ordination Anniversary': 'Happy ordination anniversary, {name}! Thank you for your service. May God continue to bless your ministry. From all of us at {studio}.',
  Graduation: 'Congratulations on your graduation anniversary, {name}! From all of us at {studio}.',
  Memorial: 'Dear {name}, we remember with you today. Our thoughts and prayers are with you and your family. From all of us at {studio}.',
  Other: 'Hello {name}, we remember that today is a special day for you{what}. Wishing you a beautiful day! From all of us at {studio}.',
  bmonth: 'Hello {name}, it is your birthday month! Celebrate it with a birthday photo shoot at {studio}. {offer} Call or WhatsApp {phone} to book your date.',
};

export const MESSAGES = {
 "Birthday": {
  "action": "Send birthday message (offer a birthday portrait session)",
  "text": "Happy Birthday {name}! From all of us at jOsei Media Hub, we wish you a wonderful year full of joy, good health and beautiful moments. Thank you for being part of our story."
 },
 "Wedding Anniversary": {
  "action": "Send anniversary message / offer an anniversary shoot",
  "text": "Happy Anniversary {name}! It was an honour to be part of your special day. We wish you many more years of love. If you would like an anniversary or family shoot, we would love to capture this new chapter."
 },
 "Company Anniversary": {
  "action": "Congratulate / offer anniversary event coverage",
  "text": "Congratulations {name} on another great year! jOsei Media Hub is proud to work with you. We are available for your celebrations, documentation, photography and video."
 },
 "Child's Birthday": {
  "action": "Offer a child birthday shoot or party coverage",
  "text": "Hello {name}, your little one has a birthday coming up! We would love to capture the celebration or a special birthday portrait. Reply to book a date with jOsei Media Hub."
 },
 "Family Birthday": {
  "action": "Wish their loved one a happy birthday (offer a family shoot)",
  "text": "Hello {name}, please help us wish {who} a very happy birthday! From all of us at jOsei Media Hub, may the new year bring joy and good health. If you would like a birthday or family shoot, we would love to capture it."
 },
 "Ordination Anniversary": {
  "action": "Congratulate on the ordination anniversary",
  "text": "Happy ordination anniversary, {name}! Thank you for your service. May God continue to bless your ministry. From all of us at jOsei Media Hub."
 },
 "Graduation": {
  "action": "Congratulate / offer a graduation portrait session",
  "text": "Congratulations {name} on the graduation! Let jOsei Media Hub capture this proud moment with a graduation portrait session."
 },
 "Memorial": {
  "action": "Send a thoughtful remembrance message (no selling)",
  "text": "Dear {name}, we remember with you today. Our thoughts and prayers are with you and your family. From all of us at jOsei Media Hub."
 },
 "Business Renewal": {
  "action": "Remind about renewal / offer support",
  "text": "Hello {name}, a quick reminder from jOsei Media Hub that your renewal date is coming up. Let us know how we can support you."
 },
 "Quote follow-up": {
  "action": "Follow up on the quote",
  "text": "Hello {name}, this is jOsei Media Hub following up on the quote we sent you. Do you have any questions, or shall we go ahead and reserve your date?"
 },
 "Payment follow-up": {
  "action": "Remind about the balance",
  "text": "Hello {name}, this is a gentle reminder from jOsei Media Hub about the balance on your booking. You can pay by MoMo to {momo}. Thank you!"
 },
 "Delivery follow-up": {
  "action": "Confirm the client received everything",
  "text": "Hello {name}, your files from jOsei Media Hub are ready. Please confirm you have received everything and let us know if you need anything else."
 },
 "Feedback / Review request": {
  "action": "Ask for feedback or a review",
  "text": "Hello {name}, thank you for choosing jOsei Media Hub! We would really appreciate a short review or feedback on your experience. It helps us serve you better."
 },
 "Birthday message": {
  "action": "Send birthday message",
  "text": "Happy Birthday {name}! From all of us at jOsei Media Hub, we wish you a wonderful year full of joy and beautiful moments."
 },
 "Anniversary message": {
  "action": "Send anniversary message",
  "text": "Happy Anniversary {name}! Wishing you many more years of love and happiness. From all of us at jOsei Media Hub."
 },
 "New service promotion": {
  "action": "Share a new package or offer",
  "text": "Hello {name}, jOsei Media Hub has something new for you! Reply to hear about our latest packages and offers."
 },
 "Repeat booking": {
  "action": "Invite them back",
  "text": "Hello {name}, it has been a while! We would love to work with you again. Do you have any event, family moment or project coming up that we can capture?"
 },
 "Corporate follow-up": {
  "action": "Offer event coverage, documentation, annual report photos, video",
  "text": "Hello {name}, jOsei Media Hub is available for your upcoming events, documentation, annual report photography and video production. Can we schedule a quick chat?"
 },
 "NGO follow-up": {
  "action": "Offer field documentation, photos, video and reports",
  "text": "Hello {name}, jOsei Media Hub would love to support your next project with field documentation, photography, video and reports. Do you have activities coming up?"
 },
 "Other": {
  "action": "Send a friendly message",
  "text": "Hello {name}, warm greetings from jOsei Media Hub."
 },
 "General": {
  "action": "Send a friendly check-in",
  "text": "Hello {name}, warm greetings from jOsei Media Hub. How can we help you today?"
 }
};

export const SYSTEM = {
  depositPct: 0.7,        // default deposit
  countryCode: '233',     // WhatsApp country code
  specialDays: 30,        // birthdays / anniversaries shown this many days ahead
  notContacted: 90,       // 'not contacted' after this many days
  vipAt: 5000,            // VIP when total paid reaches (GHS)
  dueSoon: 3,             // 'due soon' warning (days)
  quoteDays: 14,          // how long a quote link stays open to accept (days)
  bookFrom: 8,            // booking page: first start time offered (hour, 24h clock)
  bookTo: 17,             // booking page: last start time offered (hour)
  slotMins: 60,           // booking page: minutes between start times
  maxPerDay: 0,           // shoots per day before the booking page says "fully booked" (0 = never)
  turnaround: 14,         // default delivery turnaround (days)
  express48: 100,         // express editing add-on (GHS)
  express24: 200,
  signOff: 'From the jOsei Media Team',
};

/* ---------- contract and questionnaire starters (George edits these under Settings) ---------- */
// Placeholders in {braces} are filled from the booking when a contract is made for a job.
export const CONTRACT_TEMPLATES = [
  {
    id: 'ct-standard', name: 'Photography & video agreement',
    body: `This agreement is between {business} ("the Studio") and {client} ("the Client") for {service}{package_line}.

Date of the event / shoot: {date}
Location: {location}
Booking reference: {code}

1. Fee and payment
The total fee is {total}. A deposit of {deposit} confirms the date; the date is not held until the deposit is received. The balance of {balance} is due as set out on the invoice and before the final photos and videos are delivered. Payments may be made by Mobile Money or bank transfer, quoting the booking reference.

2. Cancellation and changes
The deposit is not refundable if the Client cancels. If the date moves, the Studio will try to cover the new date; the deposit is carried over once. If the Studio cannot attend because of illness or an emergency, it will send another qualified photographer or refund all money paid.

3. Coverage and delivery
The Studio will cover the agreed hours and deliver edited photos and videos within the turnaround on the booking. Raw (unedited) files are not part of the package. Photos are delivered in an online gallery; the Client should download and keep their own copies.

4. Use of photos
The Client may print and share the photos for personal use. The Studio keeps the copyright and may use a selection on its portfolio and social media unless the Client says otherwise in writing.

5. Responsibilities
The Client will tell the Studio of any venue rules and make sure the team can work and eat during long events. The Studio is not responsible for shots missed because of venue rules, late starts or guests blocking the view.

By signing below, both sides agree to these terms.`,
  },
];
// Question types: text, long, date, choice (pick one), multi (pick any), yesno, phone, email
export const QUESTIONNAIRES = [
  {
    id: 'qn-event', name: 'Event details', intro: 'A few details so we can plan your day well. It takes about 3 minutes.',
    fields: [
      { q: 'Names of the couple / celebrant(s)', type: 'text', req: true },
      { q: 'Main contact on the day (name and phone)', type: 'text', req: true },
      { q: 'Programme start time and venue(s)', type: 'long', req: true },
      { q: 'Dress code / colours of the day', type: 'text' },
      { q: 'Which moments matter most to you?', type: 'multi', opts: 'Getting ready, Church / ceremony, Family photos, Couple shoot, Reception, Dancing, Speeches' },
      { q: 'Family photo list (who must be in the group photos)', type: 'long' },
      { q: 'Anything we should avoid or be careful about?', type: 'long' },
      { q: 'May we post some of your photos online?', type: 'yesno' },
    ],
  },
];
