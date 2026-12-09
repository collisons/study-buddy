/* =============================================================================
   STUDY TOOLS — SITE CONFIG
   This is the ONLY file you edit to add a new study tool or subject.
   Everything on the home page (filter tiles + tool list) is built from this.

   HOW TO ADD A TOOL
   -----------------
   1. Save the tool's .html file under  tools/<subject>/<name>.html
      e.g.  tools/math/fractions.html
   2. Add an entry to the matching subject's "tools" array below.
   3. Commit & push (or drag the folder to your host). Done.

   FIELD REFERENCE (per tool)
   --------------------------
   title    Shown to the student. Keep it short.               (required)
   topic    Groups tools within a subject. e.g. "Vocabulary".  (required)
   file     Path to the HTML file, relative to the site root.  (required)
   date     "YYYY-MM-DD" — when you added it. Used for sorting. (required)
   status   "done" to move it into the Done section (test finished). Omit for active. (optional)
   note     One short line describing what it drills.           (optional)

   FIELD REFERENCE (per subject)
   -----------------------------
   id       url-safe id for the subject; also used in tool file paths (required)
   name     Shown as the subject heading. e.g. "Math".          (required)
   blurb    One line under the subject name.                    (optional)
   accent   A hex color for this subject's spine/tab.           (optional)
   ============================================================================= */

window.STUDY_SITE = {
  // Shown in the header of the home page.
  siteTitle: "Study Buddy",
  siteTagline: "A home for the study tools we build through the year.",

  subjects: [
    {
      id: "spanish",
      name: "Spanish",
      blurb: "Vocabulary, numbers, and everyday phrases.",
      accent: "#c9573c",
      tools: [
        {
          title: "Vocab List 1A",
          topic: "Activities & Opinions",
          file: "tools/spanish/chapter-1a-vocab.html",
          date: "2026-12-04",
          note: "Flashcards → Match → Some help → From scratch. Activity verbs (bailar, nadar…) and opinion phrases (me gusta, prefiero, a mí también…)."
        },
        {
          title: "Unit 1 Quiz Review",
          topic: "Vocab, Numbers, Months & Weather",
          file: "tools/spanish/unit1-quiz.html",
          date: "2026-09-25",
          note: "Match → Some help → From scratch, with word-by-word mastery tracking. Covers greetings, classroom objects, calendar phrases, body parts, numbers 1–100, telling time, months, seasons, and weather."
        }
      ]
    },
    {
      id: "science",
      name: "Science",
      blurb: "Chemistry practice.",
      accent: "#5aa9a0",
      tools: [
        {
          title: "Balancing Equations",
          topic: "Chemistry",
          file: "tools/science/balancing-equations.html",
          date: "2026-12-08",
          note: "Put a number in front of each compound. 10 brand-new problems every round, in Medium and Hard, with an optional live atom count."
        }
      ]
    },
    {
      id: "history",
      name: "History",
      blurb: "Empires, trade, and culture.",
      accent: "#4c7a5a",
      tools: [
        {
          title: "West Africa Study Guide",
          topic: "West African Empires",
          file: "tools/history/west-africa.html",
          date: "2026-11-25",
          status: "done",
          note: "Flashcards and write-in for Ghana, Mali, trans-Saharan trade, Islam, griots, and West African climates."
        }
      ]
    }
  ]
};
