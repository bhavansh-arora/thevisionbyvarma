/* ==========================================================================
   Varma Photography — settings in one place
   ========================================================================== */
window.SITE_CONFIG = {
  /* WhatsApp number with country code, digits only (e.g. "447XXXXXXXXX").
     While empty, enquiries open an Instagram DM instead (see below). */
  whatsapp: "",

  /* Email for enquiries (optional) */
  email: "",

  /* Any endpoint that accepts a JSON POST (Formspree, Make.com, Zapier,
     a Google Apps Script web app...). While empty, enquiries are handed to
     WhatsApp, email or an Instagram DM, pre-written, so nothing is lost. */
  formEndpoint: "",

  instagram: "https://www.instagram.com/thevisionby_varma/",
  instagramDM: "https://ig.me/m/thevisionby_varma",

  /* Shown under the enquiry button */
  replyPromise: "You'll hear back about your date personally.",

  /* Dates already taken (YYYY-MM-DD). The date checker on every page reads
     these. THE DATES BELOW ARE EXAMPLES: replace them with the real calendar. */
  bookedDates: ["2027-05-22", "2027-06-12", "2027-06-19", "2027-07-24", "2027-08-14"],

  /* Dates with limited availability */
  limitedDates: ["2027-05-29", "2027-07-31", "2027-08-21"],

  /* What people can book (from the Instagram bio, highlights and recent posts) */
  events: [
    { id: "wedding", label: "Wedding day", note: "Tamil weddings & more", img: "assets/img/w-couple-720.webp", pos: "50% 45%" },
    { id: "prewedding", label: "Pre-wedding shoot", note: "London as your backdrop", img: "assets/img/pw-night-480.webp", pos: "50% 50%" },
    { id: "proposal", label: "Proposal", note: "The question, caught on camera", img: "assets/img/pr-kneel-960.webp", pos: "50% 62%" },
    { id: "engagement", label: "Engagement", note: "The ring, the families", img: "assets/img/w-hands-720.webp", pos: "50% 50%" },
    { id: "bridetobe", label: "Bride to be", note: "Her moment before the day", img: "assets/img/b-veil-1280.webp", pos: "50% 40%" },
    { id: "graduation", label: "Graduation", note: "Ceremony & portraits", img: "assets/img/g-hall-720.webp", pos: "50% 50%" },
    { id: "model", label: "Model / portrait shoot", note: "Portfolio & fashion", img: "assets/img/a-walk-720.webp", pos: "50% 55%" }
  ]
};
