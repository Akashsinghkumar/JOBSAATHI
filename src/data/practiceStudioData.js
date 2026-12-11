export const PRACTICE_STUDIO_DATA = {
  title: "Placement Readiness • Practice Set 01",
  durationMinutes: 45,
  sections: [
    {
      name: "Quantitative Aptitude",
      subtitle: "Numerical reasoning",
      instructions: "Calculate accurately using the given data. A basic calculator is available for practice.",
      passage:
        "A campus placement team reviewed its monthly operations. It received 240 applications: 60 from computer science, 72 from electronics, 48 from mechanical engineering, and 60 from other disciplines. Of the 240 applicants, 96 qualified for the next round. The team planned to interview 24 candidates each day.\n\nUse the information when a question refers to the placement scenario. For independent questions, use only the details in that question."
    },
    {
      name: "Logical Reasoning",
      subtitle: "Pattern & deduction",
      instructions: "Identify the pattern or conclusion supported by the information. Do not assume facts that are not provided.",
      passage:
        "Logic practice measures how you interpret relationships, recognize patterns and draw valid conclusions. In ordering problems, read every condition before deciding. A conclusion must follow from the statements, not from outside knowledge.\n\nFor sequence questions, consider differences, multiplication and alternating patterns."
    },
    {
      name: "Verbal Ability",
      subtitle: "Reading & communication",
      instructions: "Read the passage for questions 21–25. For questions 26–30, use standard English usage.",
      passage:
        "A small software team replaced its long weekly status meeting with a short daily check-in. Each member shared what they had completed, what they planned next, and any obstacles. The team also maintained a shared task board, so updates remained accessible to colleagues working remotely.\n\nAfter a month, the team found that decisions were made more quickly and fewer tasks were duplicated. However, the daily meetings were useful only when participants arrived prepared. The manager encouraged team members to raise complex issues separately instead of extending the check-in. The goal was not to eliminate discussion, but to make communication more focused and transparent."
    },
    {
      name: "Technical Fundamentals",
      subtitle: "Programming & databases",
      instructions: "Choose the best answer based on general software engineering fundamentals. These are independent practice questions, not an employer's actual assessment.",
      passage:
        "Technical preparation covers data structures, programming concepts, SQL, networking and secure development. Pay attention to what each question asks: some evaluate definitions, while others evaluate time complexity or practical engineering choices.\n\nReference: Arrays store indexed elements; queues use first-in-first-out ordering; stacks use last-in-first-out ordering. SQL queries retrieve and modify structured records."
    }
  ],
  questions: [
    { id: 1, section: 0, prompt: "What percentage of all applicants qualified for the next round?", options: ["25%", "35%", "40%", "45%"], answer: 2, explanation: "96 ÷ 240 × 100 = 40%." },
    { id: 2, section: 0, prompt: "How many interview days are needed for all 96 qualified candidates?", options: ["3 days", "4 days", "5 days", "6 days"], answer: 1, explanation: "96 ÷ 24 = 4 days." },
    { id: 3, section: 0, prompt: "What fraction of applicants came from electronics?", options: ["1/5", "1/4", "3/10", "2/5"], answer: 2, explanation: "72/240 = 3/10." },
    { id: 4, section: 0, prompt: "If applications increase by 15% from 240, what is the new total?", options: ["252", "264", "276", "288"], answer: 2, explanation: "240 × 1.15 = 276." },
    { id: 5, section: 0, prompt: "A product costs ₹800 and is sold for ₹960. What is the profit percentage?", options: ["16%", "18%", "20%", "25%"], answer: 2, explanation: "Profit is ₹160. 160/800 × 100 = 20%." },
    { id: 6, section: 0, prompt: "A train travels 180 km in 3 hours. What is its average speed?", options: ["45 km/h", "60 km/h", "75 km/h", "90 km/h"], answer: 1, explanation: "Speed = distance ÷ time = 60 km/h." },
    { id: 7, section: 0, prompt: "The average of 12, 18, 20 and 30 is:", options: ["18", "19", "20", "22"], answer: 2, explanation: "(12 + 18 + 20 + 30)/4 = 20." },
    { id: 8, section: 0, prompt: "Two numbers are in the ratio 3:5 and their sum is 64. The smaller number is:", options: ["16", "24", "32", "40"], answer: 1, explanation: "64 × 3/8 = 24." },
    { id: 9, section: 0, prompt: "Simple interest on ₹5,000 at 8% per year for 2 years is:", options: ["₹400", "₹600", "₹800", "₹1,000"], answer: 2, explanation: "5000 × 0.08 × 2 = ₹800." },
    { id: 10, section: 0, prompt: "A job can be completed by 6 workers in 12 days. At equal productivity, 9 workers take:", options: ["6 days", "8 days", "9 days", "18 days"], answer: 1, explanation: "Total work = 72 worker-days; 72/9 = 8 days." },
    { id: 11, section: 1, prompt: "Find the next number: 3, 6, 12, 24, …", options: ["30", "36", "48", "60"], answer: 2, explanation: "Each term doubles; 24 × 2 = 48." },
    { id: 12, section: 1, prompt: "All analysts use spreadsheets. Meera is an analyst. What must be true?", options: ["Meera uses spreadsheets", "Meera is a manager", "All spreadsheet users are analysts", "Meera never uses spreadsheets"], answer: 0, explanation: "The first statement applies to every analyst." },
    { id: 13, section: 1, prompt: "If CAT is coded as DBU, how is DOG coded using the same rule?", options: ["EPH", "FPI", "CNG", "EOG"], answer: 0, explanation: "Shift each letter forward by one: D→E, O→P, G→H." },
    { id: 14, section: 1, prompt: "A is taller than B. B is taller than C. Who is shortest?", options: ["A", "B", "C", "Cannot determine"], answer: 2, explanation: "A > B > C, so C is shortest." },
    { id: 15, section: 1, prompt: "Choose the odd one out.", options: ["Triangle", "Square", "Circle", "Rectangle"], answer: 2, explanation: "A circle has no straight sides; the others are polygons." },
    { id: 16, section: 1, prompt: "Find the missing term: 2, 5, 10, 17, 26, …", options: ["35", "36", "37", "39"], answer: 2, explanation: "Terms are n² + 1; next is 6² + 1 = 37." },
    { id: 17, section: 1, prompt: "Riya faces north and turns right, then right again. Which direction does she face?", options: ["North", "East", "South", "West"], answer: 2, explanation: "North → east → south." },
    { id: 18, section: 1, prompt: "No interns are supervisors. All supervisors have training. Which conclusion is certain?", options: ["No interns have training", "All trained people supervise", "No supervisor is an intern", "All interns supervise"], answer: 2, explanation: "The first statement rules out overlap." },
    { id: 19, section: 1, prompt: "Book is to reading as fork is to:", options: ["Writing", "Eating", "Drawing", "Running"], answer: 1, explanation: "A fork is used for eating, like a book is used for reading." },
    { id: 20, section: 1, prompt: "If today is Monday, what day will it be 17 days later?", options: ["Tuesday", "Wednesday", "Thursday", "Friday"], answer: 2, explanation: "17 mod 7 = 3; three days after Monday is Thursday." },
    { id: 21, section: 2, prompt: "What is the central idea of the passage?", options: ["Remote work should be banned", "Focused daily updates can improve teamwork", "All meetings should be eliminated", "Managers should assign every task"], answer: 1, explanation: "The passage describes improvements from focused daily communication." },
    { id: 22, section: 2, prompt: "Why did the team maintain a shared task board?", options: ["To replace all employees", "To make updates accessible", "To measure salaries", "To hide project decisions"], answer: 1, explanation: "The board made updates accessible to remote colleagues." },
    { id: 23, section: 2, prompt: "What condition made the daily meetings useful?", options: ["Participants arrived prepared", "Meetings lasted an hour", "No one spoke", "Only managers attended"], answer: 0, explanation: "The passage explicitly identifies preparation as important." },
    { id: 24, section: 2, prompt: "How should complex issues be handled?", options: ["Ignored entirely", "Discussed in separate conversations", "Added to every check-in", "Assigned randomly"], answer: 1, explanation: "The manager encouraged separate discussion of complex issues." },
    { id: 25, section: 2, prompt: "What does 'transparent' most nearly mean in this passage?", options: ["Unclear", "Visible and open", "Fragile", "Expensive"], answer: 1, explanation: "Transparent communication means open and accessible communication." },
    { id: 26, section: 2, prompt: "Choose the grammatically correct sentence.", options: ["She have completed the task.", "She has completed the task.", "She completing the task.", "She has complete the task."], answer: 1, explanation: "The singular subject takes 'has' and the past participle 'completed'." },
    { id: 27, section: 2, prompt: "Choose the synonym of 'reliable'.", options: ["Dependable", "Uncertain", "Careless", "Temporary"], answer: 0, explanation: "Reliable means dependable." },
    { id: 28, section: 2, prompt: "Choose the correct word: The meeting was postponed ___ Friday.", options: ["at", "in", "until", "by with"], answer: 2, explanation: "'Until Friday' naturally describes the postponed date." },
    { id: 29, section: 2, prompt: "Choose the professional email opening.", options: ["Hey, send it now.", "Dear Hiring Team,", "Give me job.", "What up?"], answer: 1, explanation: "Dear Hiring Team is a polite professional greeting." },
    { id: 30, section: 2, prompt: "Which sentence is clearest and most concise?", options: ["Due to the fact that it rained, we cancelled.", "We cancelled because it rained.", "The cancellation was an occurrence.", "Rain was a factor causing an event."], answer: 1, explanation: "The sentence states cause and action directly." },
    { id: 31, section: 3, prompt: "Which data structure uses FIFO ordering?", options: ["Stack", "Queue", "Tree", "Set"], answer: 1, explanation: "FIFO means first in, first out, which describes queues." },
    { id: 32, section: 3, prompt: "What is the time complexity of binary search on a sorted array?", options: ["O(1)", "O(n)", "O(log n)", "O(n²)"], answer: 2, explanation: "Each step halves the remaining search space." },
    { id: 33, section: 3, prompt: "Which SQL command retrieves rows from a table?", options: ["INSERT", "UPDATE", "SELECT", "DELETE"], answer: 2, explanation: "SELECT retrieves data." },
    { id: 34, section: 3, prompt: "What is a primary key used for?", options: ["Identify a row uniquely", "Store only text", "Encrypt a table", "Sort every table automatically"], answer: 0, explanation: "A primary key uniquely identifies records." },
    { id: 35, section: 3, prompt: "Which HTTP method is typically used to retrieve a resource?", options: ["POST", "GET", "PATCH", "DELETE"], answer: 1, explanation: "GET requests retrieval of a representation." },
    { id: 36, section: 3, prompt: "What does encapsulation primarily achieve in OOP?", options: ["Combining data and behavior with controlled access", "Removing all functions", "Duplicating code", "Disabling inheritance always"], answer: 0, explanation: "Encapsulation controls access to internal state and behavior." },
    { id: 37, section: 3, prompt: "Which of these is a safer way to store user passwords?", options: ["Plain text", "Reversible Base64", "Salted password hash using Argon2id", "In the URL"], answer: 2, explanation: "A password hashing algorithm with a unique salt is designed for password storage." },
    { id: 38, section: 3, prompt: "What is the purpose of a unit test?", options: ["Check a small unit of code in isolation", "Deploy software to every server", "Replace documentation", "Design a logo"], answer: 0, explanation: "Unit tests validate individual components or functions." },
    { id: 39, section: 3, prompt: "Which Git command creates a local copy of a remote repository?", options: ["git clone", "git status", "git diff", "git log"], answer: 0, explanation: "git clone copies a repository locally." },
    { id: 40, section: 3, prompt: "What is the main benefit of a database index?", options: ["Faster lookups for suitable queries", "Guaranteed smaller storage", "No need for backups", "Automatic password encryption"], answer: 0, explanation: "Indexes can accelerate matching queries, with storage and write overhead." }
  ]
};

export function evaluateCalculatorExpression(expr) {
  const a = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/\s/g, "");
  let i = 0;
  if (a.length > 100 || a.length === 0) throw new Error("Invalid expression");
  function num() {
    if (a[i] === "+" || a[i] === "-") {
      const sign = a[i++] === "-" ? -1 : 1;
      return sign * num();
    }
    if (a[i] === "(") {
      i++;
      const v = sum();
      if (a[i++] !== ")") throw new Error("Mismatched paren");
      return v;
    }
    const m = a.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/);
    if (!m) throw new Error("Expected number");
    i += m[0].length;
    return Number(m[0]);
  }
  function product() {
    let v = num();
    while (a[i] === "*" || a[i] === "/") {
      const op = a[i++];
      const n = num();
      v = op === "*" ? v * n : v / n;
    }
    return v;
  }
  function sum() {
    let v = product();
    while (a[i] === "+" || a[i] === "-") {
      const op = a[i++];
      const n = product();
      v = op === "+" ? v + n : v - n;
    }
    return v;
  }
  const r = sum();
  if (i !== a.length || !Number.isFinite(r)) throw new Error("Invalid result");
  return String(Number(r.toPrecision(12)));
}
