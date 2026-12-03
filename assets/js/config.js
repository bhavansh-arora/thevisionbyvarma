/* ==========================================================================
   The Vision by Varma — settings in one place
   ========================================================================== */
window.SITE_CONFIG = {
  /* WhatsApp number with country code, digits only (e.g. "91XXXXXXXXXX").
     While empty, "WhatsApp" buttons open the enquiry form instead. */
  whatsapp: "",

  /* Email for enquiries. While empty, the form falls back to WhatsApp. */
  email: "",

  /* Any endpoint that accepts a JSON POST (Formspree, Make.com, Zapier,
     a Google Apps Script web app...). While empty, enquiries are handed to
     WhatsApp or email, pre-filled, so nothing is lost. */
  formEndpoint: "",

  instagram: "https://www.instagram.com/thevisionby_varma/",

  /* Shown under the enquiry button */
  replyPromise: "You'll hear back about your date personally.",

  /* Dates already taken (YYYY-MM-DD). The date checker on every page reads
     these. THE DATES BELOW ARE EXAMPLES: replace them with the real calendar. */
  bookedDates: ["2027-01-22", "2027-02-11", "2027-02-12", "2027-11-19", "2027-12-03"],

  /* Dates with one team left (shown as "Limited") */
  limitedDates: ["2027-01-23", "2027-02-14", "2027-12-04"],

  /* The functions couples can pick in the planner and the enquiry form */
  events: [
    { id: "prewedding", label: "Pre-wedding shoot", note: "Before the wedding" },
    { id: "engagement", label: "Engagement", note: "Ring ceremony" },
    { id: "haldi", label: "Haldi", note: "Turmeric morning" },
    { id: "mehendi", label: "Mehendi", note: "Henna afternoon" },
    { id: "sangeet", label: "Sangeet", note: "Music & dance night" },
    { id: "wedding", label: "Wedding ceremony", note: "The muhurtham" },
    { id: "reception", label: "Reception", note: "The celebration" }
  ]
};
