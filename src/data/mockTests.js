export const MOCK_TESTS = {
  TCS: {
    title: "TCS Software Engineer Practice Test",
    subject: "Core Programming, OOPs & SQL",
    rewardSkill: "Java",
    questions: [
      {
        id: 1,
        question: "Which of the following is NOT a core OOPs concept in Java?",
        options: [
          "Inheritance (varna/prakriti pattern)",
          "Encapsulation (data hiding)",
          "Compilation (javac processing)",
          "Polymorphism (overloading/overriding)"
        ],
        correct: 2,
        explanation: "Compilation is a build phase process performed by javac. Object-Oriented features include Inheritance, Encapsulation, Polymorphism, and Abstraction."
      },
      {
        id: 2,
        question: "SQL query mein WHERE and HAVING clauses mein primary difference kya hai?",
        options: [
          "Dono bilkul same hain syntax and performance mein.",
          "WHERE rows filter karta hai before grouping, HAVING groups filter karta hai after GROUP BY.",
          "HAVING rows filter karta hai, WHERE groups filter karta hai.",
          "HAVING runtime queries pe works, WHERE index queries pe works."
        ],
        correct: 1,
        explanation: "Sahi jawab! WHERE clause is used to filter rows before any groupings are applied. HAVING is used strictly on aggregated groups created by GROUP BY."
      },
      {
        id: 3,
        question: "What is the time complexity of searching an element in a sorted array using Binary Search?",
        options: [
          "O(N)",
          "O(N log N)",
          "O(log N)",
          "O(1)"
        ],
        correct: 2,
        explanation: "Binary search divides the search space in half at each iteration, resulting in a logarithmic time complexity of O(log N)."
      },
      {
        id: 4,
        question: "Java mein string literal (e.g., String s = 'Hello') kahaan store hota hai?",
        options: [
          "Stack Memory",
          "String Constant Pool (Heap)",
          "Garbage Collector Directory",
          "Thread Local Register"
        ],
        correct: 1,
        explanation: "String pool memory inside the Heap segment stores string literals to avoid duplicate allocations (JVM Optimization)."
      },
      {
        id: 5,
        question: "Git version control system mein local updates commit hone se pehle kis stage pe rehte hain?",
        options: [
          "Remote Repository",
          "Staging Area (Index)",
          "Git Push buffer",
          "Detached HEAD workspace"
        ],
        correct: 1,
        explanation: "Pehle files staging area (`git add`) pe jaati hain, aur uske baad committed state (`git commit`) pe save ki jaati hain."
      }
    ]
  },
  Amazon: {
    title: "Amazon SDE-1 Coding & Architecture Test",
    subject: "DSA, Cloud Infrastructure & Systems",
    rewardSkill: "System Design",
    questions: [
      {
        id: 1,
        question: "Which data structure is most suitable for implementing a Priority Queue with O(log N) insertion and extraction?",
        options: [
          "Doubly Linked List",
          "Binary Heap",
          "Hash Table with linear probing",
          "Circular Array buffer"
        ],
        correct: 1,
        explanation: "A Binary Heap (Min-Heap / Max-Heap) keeps key elements prioritized at the root, making both add and poll operations O(log N)."
      },
      {
        id: 2,
        question: "High traffic scalability achieve karne ke liye, server load dynamic spread karne wale module ko kya bolte hain?",
        options: [
          "Reverse DNS Server",
          "Web Caching Daemon",
          "Load Balancer",
          "AWS Cloud Gateway"
        ],
        correct: 2,
        explanation: "Load Balancers act as traffic cops, distributing user web requests across multiple application servers so no single machine is overloaded."
      },
      {
        id: 3,
        question: "Amazon AWS Cloud infrastructure mein S3 and EC2 buckets/instances kya display karte hain?",
        options: [
          "Dono stateless object storage databases hain.",
          "EC2 runs virtual servers (compute), and S3 is object storage (storage).",
          "EC2 elastic cache storage database engine hai, S3 static engine hai.",
          "S3 runs lambda compute programs, EC2 controls storage storage blocks."
        ],
        correct: 1,
        explanation: "Elastic Compute Cloud (EC2) provides virtual servers in the cloud, while Simple Storage Service (S3) provides scalable cloud object storage."
      },
      {
        id: 4,
        question: "DBMS transactions mein 'I' in ACID properties stand for what?",
        options: [
          "Integrity",
          "Isolation",
          "Indexation",
          "Iterability"
        ],
        correct: 1,
        explanation: "Isolation ensures that concurrent execution of transactions leaves the database in the same state as if they were executed sequentially."
      },
      {
        id: 5,
        question: "What is the average time complexity of inserting a key in a Hash Map?",
        options: [
          "O(1)",
          "O(log N)",
          "O(N)",
          "O(N^2)"
        ],
        correct: 0,
        explanation: "Due to array index computing via hash functions, the average time complexity for both put/get in a HashMap is O(1) constant time."
      }
    ]
  },
  Deloitte: {
    title: "Deloitte Technology Analyst Analytics Test",
    subject: "SQL Queries, Excel & Analytics tools",
    rewardSkill: "Power BI",
    questions: [
      {
        id: 1,
        question: "In Excel/Power BI, what does the VLOOKUP or XLOOKUP function do?",
        options: [
          "Merges multiple worksheet files into a single master sheet.",
          "Searches for a value in a column/table and returns a corresponding value from another column.",
          "Validates mathematical averages across columns.",
          "Hides gridlines and locking cell structures from edits."
        ],
        correct: 1,
        explanation: "Lookup functions scan a range of rows to locate a specific identifier (like an ID) and return matching details from the same row."
      },
      {
        id: 2,
        question: "Aggregated reports check karte waqt null entries replace karne ke primary SQL function ko kya bolte hain?",
        options: [
          "SELECT REPLACE()",
          "COALESCE() or ISNULL()",
          "NULLIFY()",
          "MERGE_ROWS()"
        ],
        correct: 1,
        explanation: "COALESCE(column, fallback) evaluates arguments in order and returns the first non-null value, replacing empty database results gracefully."
      },
      {
        id: 3,
        question: "Data Analytics cycles mein 'Data Cleaning' (Wrangling) ka kya meaning hai?",
        options: [
          "Server capacity and storage clusters optimize karna.",
          "Formatting inputs, removing duplicates, and handling missing values.",
          "Creating high-level client visuals and summary graphs.",
          "Deleting database rows older than 6 months."
        ],
        correct: 1,
        explanation: "Data cleaning is the phase where corrupt, duplicate, incorrectly formatted, or missing data records are rectified or removed before modeling."
      },
      {
        id: 4,
        question: "Which chart is best suited to show trends in business metrics over a continuous time period?",
        options: [
          "Pie Chart",
          "Scatter Plot",
          "Line Chart",
          "Radar Visual"
        ],
        correct: 2,
        explanation: "Line charts connect points over time intervals, making them the standard choice to visualize trend progressions."
      },
      {
        id: 5,
        question: "Power BI query transformations execute karne wale back-end program logic engine ko kya bolte hain?",
        options: [
          "Power Query (M Language)",
          "VBA Macro Engine",
          "Excel Solver Logic",
          "SQL Server Agent"
        ],
        correct: 0,
        explanation: "Power Query uses the functional 'M' language to transform, clean, and load source datasets inside Power BI dashboards."
      }
    ]
  }
};
